const Sensor = require("../models/sensor.model");
const Forecast = require("../models/forecast.model");

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 4000;
const FORECAST_DEBOUNCE_MS = 15 * 60 * 1000; // 15 minutes debounce between auto-forecast runs

const lastAutoForecastRun = new Map();

/**
 * Safe fetch wrapper with configurable timeout
 */
const safeFetch = async (url, options = {}) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || REQUEST_TIMEOUT_MS);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        return res;
    } finally {
        clearTimeout(timeout);
    }
};

/**
 * Fetch health & status from the Python ML service
 */
const getMLStatus = async () => {
    try {
        const res = await safeFetch(`${ML_SERVICE_URL}/api/ml/status`, { timeout: 2500 });
        if (!res.ok) {
            return {
                status: "degraded",
                serviceAvailable: false,
                statusCode: res.status,
                url: ML_SERVICE_URL,
                message: `ML service returned HTTP ${res.status}`
            };
        }
        const data = await res.json();
        return {
            ...data,
            serviceAvailable: true,
            url: ML_SERVICE_URL
        };
    } catch (err) {
        return {
            status: "offline",
            serviceAvailable: false,
            url: ML_SERVICE_URL,
            error: err.name === "AbortError" ? "Request timed out" : err.message,
            message: "Python ML inference service is not reachable"
        };
    }
};

/**
 * Fetch training metadata from the Python ML service
 */
const getMLMetadata = async () => {
    try {
        const res = await safeFetch(`${ML_SERVICE_URL}/api/ml/metadata`, { timeout: 2500 });
        if (!res.ok) {
            throw new Error(`ML service returned HTTP ${res.status}`);
        }
        return await res.json();
    } catch (err) {
        return {
            error: err.name === "AbortError" ? "Request timed out" : err.message,
            metadataAvailable: false
        };
    }
};

/**
 * Get the latest persisted forecast for a node
 */
const getLatestForecast = async (nodeId, source = null) => {
    const filter = { nodeId };
    if (source) filter.source = source;
    return await Forecast.findOne(filter).sort({ generatedAt: -1 }).lean();
};

/**
 * Get the latest simulation forecast from historical dataset
 */
const getLatestSimulationForecast = async (pointId = null) => {
    const filter = { source: "historical_dataset" };
    if (pointId !== null && pointId !== undefined && pointId !== "") {
        filter.gridPointId = Number(pointId);
    }
    return await Forecast.findOne(filter).sort({ generatedAt: -1 }).lean();
};

/**
 * Ingest and persist a structured forecast (e.g. from historical dataset seeder)
 */
const saveIngestedForecast = async (payload, io = null) => {
    if (!payload || !payload.predictions) {
        throw new Error("Invalid forecast payload: missing predictions");
    }

    const {
        source = "historical_dataset",
        nodeId = "GRID_00",
        gridPointId = 0,
        coordinates = null,
        forecastTime,
        status = "success",
        message = null,
        currentObservations = null,
        predictions,
        metadata = null,
        requiredHours = 24,
        availableHours = 0
    } = payload;

    const forecastDoc = await Forecast.create({
        source,
        nodeId,
        gridPointId: gridPointId !== undefined && gridPointId !== null ? Number(gridPointId) : null,
        coordinates: coordinates ? {
            lat: Number(coordinates.lat),
            lon: Number(coordinates.lon),
            elevation_m: coordinates.elevation_m !== undefined ? Number(coordinates.elevation_m) : null
        } : null,
        generatedAt: new Date(),
        forecastTime: forecastTime ? new Date(forecastTime) : new Date(),
        status,
        message,
        currentObservations: currentObservations ? {
            temperature: Number(currentObservations.temperature),
            humidity: Number(currentObservations.humidity),
            pressure: Number(currentObservations.pressure),
            dewPoint: Number(currentObservations.dewPoint || currentObservations.dew_point)
        } : null,
        predictions,
        metadata,
        requiredHours,
        availableHours
    });

    const savedForecast = forecastDoc.toObject();

    if (io) {
        io.emit("forecastUpdate", savedForecast);
    }

    return savedForecast;
};

/**
 * Generate a forecast for a node by gathering history and querying the ML service
 */
const generateForecast = async (nodeId, io = null) => {
    // 1. Gather historical sensor readings for this node (up to 48 hours back)
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const records = await Sensor.find({
        nodeId,
        timestamp: { $gte: fortyEightHoursAgo }
    })
        .sort({ timestamp: 1 })
        .limit(2000)
        .lean();

    if (!records || records.length === 0) {
        // Fallback: check if any records exist at all for this node
        const anyRecords = await Sensor.find({ nodeId })
            .sort({ timestamp: 1 })
            .limit(100)
            .lean();

        if (!anyRecords || anyRecords.length === 0) {
            return {
                status: "no_data",
                nodeId,
                message: `No sensor observations recorded for node ${nodeId}`
            };
        }
    }

    const sensorList = records.length > 0 ? records : await Sensor.find({ nodeId }).sort({ timestamp: 1 }).limit(100).lean();

    // 2. Prepare payload for ML service
    const series = sensorList.map(r => ({
        ts: (r.timestamp instanceof Date ? r.timestamp : new Date(r.timestamp)).toISOString(),
        temperature: Number(r.temperature),
        humidity: Number(r.humidity),
        pressure: Number(r.pressure)
    }));

    // 3. Query Python ML service
    try {
        const res = await safeFetch(`${ML_SERVICE_URL}/api/ml/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                node_id: nodeId,
                point_id: 0,
                resample_hourly: true,
                series
            }),
            timeout: 8000
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`ML Service responded with HTTP ${res.status}: ${errText}`);
        }

        const mlResult = await res.json();

        // 4. Persist forecast result
        const forecastDoc = await Forecast.create({
            nodeId,
            generatedAt: new Date(),
            forecastTime: mlResult.forecast_time ? new Date(mlResult.forecast_time) : new Date(),
            status: mlResult.status,
            message: mlResult.message,
            currentObservations: mlResult.current_observations ? {
                temperature: mlResult.current_observations.temperature,
                humidity: mlResult.current_observations.humidity,
                pressure: mlResult.current_observations.pressure,
                dewPoint: mlResult.current_observations.dew_point
            } : null,
            predictions: mlResult.predictions || null,
            metadata: mlResult.metadata || null,
            requiredHours: mlResult.required_hours,
            availableHours: mlResult.available_hours
        });

        const savedForecast = forecastDoc.toObject();

        // 5. Emit real-time forecast update via Socket.IO
        if (io) {
            io.emit("forecastUpdate", savedForecast);
        }

        lastAutoForecastRun.set(nodeId, Date.now());
        return savedForecast;

    } catch (err) {
        console.warn(`[ML Service] Prediction failed for node ${nodeId}:`, err.message);
        return {
            status: "ml_unavailable",
            nodeId,
            message: `ML inference service is temporarily unavailable: ${err.message}`
        };
    }
};

/**
 * Trigger background forecast generation with debounce
 */
const triggerAutoForecast = (nodeId, io = null) => {
    const lastRun = lastAutoForecastRun.get(nodeId) || 0;
    if (Date.now() - lastRun < FORECAST_DEBOUNCE_MS) {
        return; // debounce active
    }

    lastAutoForecastRun.set(nodeId, Date.now());

    // Run asynchronously without blocking caller
    setImmediate(async () => {
        try {
            await generateForecast(nodeId, io);
        } catch (err) {
            console.error(`[AutoForecast] Error generating forecast for ${nodeId}:`, err.message);
        }
    });
};

module.exports = {
    getMLStatus,
    getMLMetadata,
    getLatestForecast,
    getLatestSimulationForecast,
    saveIngestedForecast,
    generateForecast,
    triggerAutoForecast
};

