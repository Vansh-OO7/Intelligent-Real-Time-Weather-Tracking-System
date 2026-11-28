const Alert = require("../models/alert.model");

// Alert cooldown: do not repeat the same alert type for a node within 30 minutes
const ALERT_COOLDOWN_MS = 30 * 60 * 1000;

// Configurable threshold defaults
const THRESHOLDS = {
    HIGH_TEMP_CRITICAL: 42.0, // °C
    HIGH_TEMP_WARNING: 38.0,  // °C
    LOW_TEMP_WARNING: 5.0,    // °C
    HIGH_HUMIDITY_WARNING: 85.0, // %
    LOW_HUMIDITY_WARNING: 20.0,  // %
    LOW_GAS_RESISTANCE_WARNING: 10000.0, // Ohms (VOC / smoke presence indicator)
};

/**
 * Evaluates rules against live sensor data and emits alerts if thresholds are crossed
 */
const checkSensorAlerts = async (sensorData, io = null) => {
    if (!sensorData || !sensorData.nodeId) return [];

    const { nodeId, temperature, humidity, pressure, gasResistance } = sensorData;
    const candidates = [];

    // Temperature checks
    if (temperature >= THRESHOLDS.HIGH_TEMP_CRITICAL) {
        candidates.push({
            nodeId,
            type: "HIGH_TEMPERATURE",
            severity: "critical",
            message: `Critical high temperature detected: ${temperature.toFixed(1)}°C (threshold: ${THRESHOLDS.HIGH_TEMP_CRITICAL}°C)`,
            metric: "temperature",
            threshold: THRESHOLDS.HIGH_TEMP_CRITICAL,
            currentValue: temperature,
            unit: "°C"
        });
    } else if (temperature >= THRESHOLDS.HIGH_TEMP_WARNING) {
        candidates.push({
            nodeId,
            type: "HIGH_TEMPERATURE",
            severity: "warning",
            message: `High temperature warning: ${temperature.toFixed(1)}°C (threshold: ${THRESHOLDS.HIGH_TEMP_WARNING}°C)`,
            metric: "temperature",
            threshold: THRESHOLDS.HIGH_TEMP_WARNING,
            currentValue: temperature,
            unit: "°C"
        });
    } else if (temperature <= THRESHOLDS.LOW_TEMP_WARNING) {
        candidates.push({
            nodeId,
            type: "LOW_TEMPERATURE",
            severity: "warning",
            message: `Low temperature warning: ${temperature.toFixed(1)}°C (threshold: ${THRESHOLDS.LOW_TEMP_WARNING}°C)`,
            metric: "temperature",
            threshold: THRESHOLDS.LOW_TEMP_WARNING,
            currentValue: temperature,
            unit: "°C"
        });
    }

    // Humidity checks
    if (humidity >= THRESHOLDS.HIGH_HUMIDITY_WARNING) {
        candidates.push({
            nodeId,
            type: "HIGH_HUMIDITY",
            severity: "warning",
            message: `High relative humidity: ${humidity.toFixed(1)}% (threshold: ${THRESHOLDS.HIGH_HUMIDITY_WARNING}%)`,
            metric: "humidity",
            threshold: THRESHOLDS.HIGH_HUMIDITY_WARNING,
            currentValue: humidity,
            unit: "%"
        });
    } else if (humidity <= THRESHOLDS.LOW_HUMIDITY_WARNING) {
        candidates.push({
            nodeId,
            type: "LOW_HUMIDITY",
            severity: "warning",
            message: `Very low humidity: ${humidity.toFixed(1)}% (threshold: ${THRESHOLDS.LOW_HUMIDITY_WARNING}%)`,
            metric: "humidity",
            threshold: THRESHOLDS.LOW_HUMIDITY_WARNING,
            currentValue: humidity,
            unit: "%"
        });
    }

    // Air Quality / Gas Resistance check
    if (gasResistance && gasResistance < THRESHOLDS.LOW_GAS_RESISTANCE_WARNING) {
        candidates.push({
            nodeId,
            type: "AIR_QUALITY_WARNING",
            severity: "warning",
            message: `Gas resistance drop detected (${(gasResistance / 1000).toFixed(1)} kΩ): potential airborne pollutants or smoke`,
            metric: "gasResistance",
            threshold: THRESHOLDS.LOW_GAS_RESISTANCE_WARNING,
            currentValue: gasResistance,
            unit: "Ω"
        });
    }

    const createdAlerts = [];
    const cooldownCutoff = new Date(Date.now() - ALERT_COOLDOWN_MS);

    for (const cand of candidates) {
        // Deduplicate against recent alerts of the same type for this node
        const existing = await Alert.findOne({
            nodeId: cand.nodeId,
            type: cand.type,
            createdAt: { $gte: cooldownCutoff }
        });

        if (!existing) {
            const saved = await Alert.create(cand);
            createdAlerts.push(saved);
            if (io) {
                io.emit("newAlert", saved.toObject());
            }
        }
    }

    return createdAlerts;
};

/**
 * Get alerts with optional filtering
 */
const getAlerts = async ({ nodeId, severity, acknowledged, limit = 50 }) => {
    const filter = {};
    if (nodeId) filter.nodeId = nodeId;
    if (severity) filter.severity = severity;
    if (acknowledged !== undefined && acknowledged !== null && acknowledged !== "") {
        filter.acknowledged = acknowledged === "true" || acknowledged === true;
    }

    const alerts = await Alert.find(filter)
        .sort({ createdAt: -1 })
        .limit(Math.min(Number(limit) || 50, 200))
        .lean();

    return alerts;
};

/**
 * Acknowledge an alert
 */
const acknowledgeAlert = async (alertId) => {
    return await Alert.findByIdAndUpdate(
        alertId,
        { acknowledged: true, acknowledgedAt: new Date() },
        { new: true }
    ).lean();
};

/**
 * Get alert counts summary
 */
const getAlertSummary = async (nodeId = null) => {
    const match = nodeId ? { nodeId } : {};
    const [total, unack, critical] = await Promise.all([
        Alert.countDocuments(match),
        Alert.countDocuments({ ...match, acknowledged: false }),
        Alert.countDocuments({ ...match, severity: "critical", acknowledged: false })
    ]);
    return { total, unacknowledged: unack, activeCritical: critical };
};

module.exports = {
    checkSensorAlerts,
    getAlerts,
    acknowledgeAlert,
    getAlertSummary,
    THRESHOLDS
};

