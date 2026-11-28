const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema({
    nodeId: {
        type: String,
        required: true,
        index: true
    },
    type: {
        type: String,
        required: true,
        enum: [
            "HIGH_TEMPERATURE",
            "LOW_TEMPERATURE",
            "HIGH_HUMIDITY",
            "LOW_HUMIDITY",
            "RAPID_PRESSURE_DROP",
            "HIGH_RAIN_PROBABILITY",
            "AIR_QUALITY_WARNING",
            "SENSOR_OFFLINE"
        ]
    },
    severity: {
        type: String,
        required: true,
        enum: ["critical", "warning", "info"],
        default: "warning"
    },
    message: {
        type: String,
        required: true
    },
    metric: {
        type: String
    },
    threshold: {
        type: Number
    },
    currentValue: {
        type: Number
    },
    unit: {
        type: String
    },
    acknowledged: {
        type: Boolean,
        default: false,
        index: true
    },
    acknowledgedAt: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    }
});

alertSchema.index({ nodeId: 1, createdAt: -1 });
alertSchema.index({ acknowledged: 1, createdAt: -1 });

module.exports = mongoose.model("Alert", alertSchema);

