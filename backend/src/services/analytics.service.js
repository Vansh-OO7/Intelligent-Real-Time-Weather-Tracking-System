const Sensor = require("../models/sensor.model");

/**
 * Parses time range string into milliseconds and bucket interval
 */
const parseRange = (range = "24h") => {
    switch (range) {
        case "7d":
            return {
                durationMs: 7 * 24 * 60 * 60 * 1000,
                interval: "6h",
                label: "Past 7 Days"
            };
        case "30d":
            return {
                durationMs: 30 * 24 * 60 * 60 * 1000,
                interval: "1d",
                label: "Past 30 Days"
            };
        case "24h":
        default:
            return {
                durationMs: 24 * 60 * 60 * 1000,
                interval: "1h",
                label: "Past 24 Hours"
            };
    }
};

/**
 * Computes aggregated statistics and time-series series for analytics
 */
const getNodeAnalytics = async (nodeId, range = "24h") => {
    const { durationMs, label } = parseRange(range);
    const startDate = new Date(Date.now() - durationMs);

    // 1. Fetch raw bounded records (sorted chronologically)
    const records = await Sensor.find({
        nodeId,
        timestamp: { $gte: startDate }
    })
        .sort({ timestamp: 1 })
        .lean();

    if (!records || records.length === 0) {
        return {
            nodeId,
            range,
            label,
            totalRecords: 0,
            summary: null,
            timeSeries: [],
            health: {
                packetCount: 0,
                status: "no_data",
                message: `No readings recorded in the ${label.toLowerCase()}`
            }
        };
    }

    // 2. Compute aggregate statistics (min, max, avg)
    let minTemp = Infinity, maxTemp = -Infinity, sumTemp = 0;
    let minHum = Infinity, maxHum = -Infinity, sumHum = 0;
    let minPress = Infinity, maxPress = -Infinity, sumPress = 0;
    let minGas = Infinity, maxGas = -Infinity, sumGas = 0;

    for (const r of records) {
        const t = Number(r.temperature);
        const h = Number(r.humidity);
        const p = Number(r.pressure);
        const g = Number(r.gasResistance);

        if (!isNaN(t)) { minTemp = Math.min(minTemp, t); maxTemp = Math.max(maxTemp, t); sumTemp += t; }
        if (!isNaN(h)) { minHum = Math.min(minHum, h); maxHum = Math.max(maxHum, h); sumHum += h; }
        if (!isNaN(p)) { minPress = Math.min(minPress, p); maxPress = Math.max(maxPress, p); sumPress += p; }
        if (!isNaN(g)) { minGas = Math.min(minGas, g); maxGas = Math.max(maxGas, g); sumGas += g; }
    }

    const n = records.length;
    const summary = {
        temperature: { min: round2(minTemp), max: round2(maxTemp), avg: round2(sumTemp / n), unit: "°C" },
        humidity: { min: round2(minHum), max: round2(maxHum), avg: round2(sumHum / n), unit: "%" },
        pressure: { min: round2(minPress), max: round2(maxPress), avg: round2(sumPress / n), unit: "hPa" },
        gasResistance: { min: round2(minGas), max: round2(maxGas), avg: round2(sumGas / n), unit: "Ω" }
    };

    // 3. Downsample / bucket for clean charting
    // For 24h: hourly points; for 7d: 6-hourly; for 30d: daily
    const bucketMs = range === "30d" ? 24 * 3600 * 1000 : (range === "7d" ? 6 * 3600 * 1000 : 3600 * 1000);
    const bucketMap = new Map();

    for (const r of records) {
        const time = new Date(r.timestamp).getTime();
        const bucketKey = Math.floor(time / bucketMs) * bucketMs;

        if (!bucketMap.has(bucketKey)) {
            bucketMap.set(bucketKey, { temps: [], hums: [], presses: [], gases: [] });
        }
        const b = bucketMap.get(bucketKey);
        if (!isNaN(r.temperature)) b.temps.push(r.temperature);
        if (!isNaN(r.humidity)) b.hums.push(r.humidity);
        if (!isNaN(r.pressure)) b.presses.push(r.pressure);
        if (!isNaN(r.gasResistance)) b.gases.push(r.gasResistance);
    }

    const timeSeries = [];
    for (const [key, b] of bucketMap.entries()) {
        const avg = arr => arr.length ? round2(arr.reduce((a, c) => a + c, 0) / arr.length) : null;
        timeSeries.push({
            timestamp: new Date(key).toISOString(),
            temperature: avg(b.temps),
            humidity: avg(b.hums),
            pressure: avg(b.presses),
            gasResistance: avg(b.gases),
            samples: b.temps.length
        });
    }

    timeSeries.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // 4. Data availability & health
    const earliest = new Date(records[0].timestamp);
    const latest = new Date(records[records.length - 1].timestamp);
    const timeSpanHours = (latest - earliest) / (3600 * 1000);

    return {
        nodeId,
        range,
        label,
        totalRecords: n,
        timeSpanHours: round2(timeSpanHours),
        earliestRecord: earliest.toISOString(),
        latestRecord: latest.toISOString(),
        summary,
        timeSeries,
        health: {
            packetCount: n,
            status: n > 10 ? "healthy" : "low_data",
            message: `Recorded ${n} sensor packets across ${timeSeries.length} time intervals.`
        }
    };
};

const round2 = (val) => (val === Infinity || val === -Infinity || isNaN(val)) ? null : Math.round(val * 100) / 100;

module.exports = {
    getNodeAnalytics
};

