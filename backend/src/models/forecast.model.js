const mongoose = require("mongoose");

const forecastSchema = new mongoose.Schema({
    nodeId: {
        type: String,
        required: true,
        index: true
    },
    source: {
        type: String,
        enum: ["sensor", "historical_dataset"],
        default: "sensor",
        index: true
    },
    gridPointId: {
        type: Number,
        index: true
    },
    coordinates: {
        lat: Number,
        lon: Number,
        elevation_m: Number
    },
    generatedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    forecastTime: {
        type: Date
    },
    status: {
        type: String,
        enum: ["success", "insufficient_history", "error"],
        default: "success"
    },
    message: {
        type: String
    },
    currentObservations: {
        temperature: Number,
        humidity: Number,
        pressure: Number,
        dewPoint: Number
    },
    predictions: {
        temperature: {
            "1h": { delta: Number, value: Number, target_time: Date, unit: String },
            "3h": { delta: Number, value: Number, target_time: Date, unit: String },
            "6h": { delta: Number, value: Number, target_time: Date, unit: String }
        },
        humidity: {
            "1h": { delta: Number, value: Number, target_time: Date, unit: String },
            "3h": { delta: Number, value: Number, target_time: Date, unit: String },
            "6h": { delta: Number, value: Number, target_time: Date, unit: String }
        },
        pressure: {
            "1h": { delta: Number, value: Number, target_time: Date, unit: String },
            "3h": { delta: Number, value: Number, target_time: Date, unit: String },
            "6h": { delta: Number, value: Number, target_time: Date, unit: String }
        },
        rain: {
            "1h": { probability: Number, raw_probability: Number, threshold_mm: Number, window: String },
            "3h": { probability: Number, raw_probability: Number, threshold_mm: Number, window: String }
        }
    },
    metadata: {
        model_version: String,
        trained_at: String,
        features_count: Number,
        climatology_point_id: Number
    },
    requiredHours: Number,
    availableHours: Number
});

forecastSchema.index({ nodeId: 1, generatedAt: -1 });
forecastSchema.index({ source: 1, gridPointId: 1, generatedAt: -1 });
forecastSchema.index({ source: 1, generatedAt: -1 });

module.exports = mongoose.model("Forecast", forecastSchema);

