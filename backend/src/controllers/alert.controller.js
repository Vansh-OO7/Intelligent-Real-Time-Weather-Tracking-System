const alertService = require("../services/alert.service");

const getAlerts = async (req, res) => {
    try {
        const { nodeId, severity, acknowledged, limit } = req.query;
        const alerts = await alertService.getAlerts({ nodeId, severity, acknowledged, limit });
        res.status(200).json({ success: true, count: alerts.length, data: alerts });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const acknowledgeAlert = async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await alertService.acknowledgeAlert(id);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Alert not found" });
        }
        res.status(200).json({ success: true, data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

const getAlertSummary = async (req, res) => {
    try {
        const { nodeId } = req.query;
        const summary = await alertService.getAlertSummary(nodeId);
        res.status(200).json({ success: true, data: summary });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

module.exports = {
    getAlerts,
    acknowledgeAlert,
    getAlertSummary
};

