const mlService = require("../services/ml.service");

const getMLStatus = async (req, res) => {
    try {
        const status = await mlService.getMLStatus();
        res.status(200).json({ success: true, data: status });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const getMLMetadata = async (req, res) => {
    try {
        const metadata = await mlService.getMLMetadata();
        res.status(200).json({ success: true, data: metadata });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const getLatestForecast = async (req, res) => {
    try {
        const { nodeId } = req.params;
        const { source } = req.query;
        const forecast = await mlService.getLatestForecast(nodeId, source);
        if (!forecast) {
            return res.status(200).json({
                success: true,
                data: null,
                message: `No forecast yet for node ${nodeId}. A forecast can be generated.`
            });
        }
        res.status(200).json({ success: true, data: forecast });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const getLatestSimulationForecast = async (req, res) => {
    try {
        const { pointId } = req.params;
        const forecast = await mlService.getLatestSimulationForecast(pointId);
        if (!forecast) {
            return res.status(200).json({
                success: true,
                data: null,
                message: "No historical dataset simulation forecast available yet. Run seed script to generate one."
            });
        }
        res.status(200).json({ success: true, data: forecast });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const ingestForecast = async (req, res) => {
    try {
        const io = req.app.get("io");
        const saved = await mlService.saveIngestedForecast(req.body, io);
        res.status(201).json({
            success: true,
            message: "Forecast ingested successfully",
            data: saved
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

const triggerForecastGeneration = async (req, res) => {
    try {
        const { nodeId } = req.params;
        const io = req.app.get("io");
        const result = await mlService.generateForecast(nodeId, io);
        res.status(200).json({ success: true, data: result });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

module.exports = {
    getMLStatus,
    getMLMetadata,
    getLatestForecast,
    getLatestSimulationForecast,
    ingestForecast,
    triggerForecastGeneration
};

