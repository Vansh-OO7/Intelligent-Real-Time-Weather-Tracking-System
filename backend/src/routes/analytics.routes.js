const express = require("express");
const router = express.Router();
const { getNodeAnalytics } = require("../controllers/analytics.controller");

router.get("/:nodeId", getNodeAnalytics);

module.exports = router;

