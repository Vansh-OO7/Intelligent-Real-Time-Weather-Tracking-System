const analyticsService = require("../services/analytics.service");

const getNodeAnalytics = async (req, res) => {
    try {
        const { nodeId } = req.params;
        const { range } = req.query; // 24h, 7d, 30d
        const analytics = await analyticsService.getNodeAnalytics(nodeId, range);
        res.status(200).json({ success: true, data: analytics });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

module.exports = {
    getNodeAnalytics
};

