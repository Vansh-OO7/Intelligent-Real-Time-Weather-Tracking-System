const reportService = require("../services/report.service");

const getNodeReport = async (req, res) => {
    try {
        const { nodeId } = req.params;
        const { range } = req.query;
        const report = await reportService.generateNodeReport(nodeId, range);
        res.status(200).json({ success: true, data: report });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const getModelEvaluation = async (req, res) => {
    try {
        const evalReport = reportService.getModelEvaluationReport();
        res.status(200).json({ success: true, data: evalReport });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const exportCsv = async (req, res) => {
    try {
        const { nodeId } = req.params;
        const { limit } = req.query;
        const csv = await reportService.exportSensorCsv(nodeId, limit);
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename="sensor_data_${nodeId}.csv"`);
        res.status(200).send(csv);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

module.exports = {
    getNodeReport,
    getModelEvaluation,
    exportCsv
};

