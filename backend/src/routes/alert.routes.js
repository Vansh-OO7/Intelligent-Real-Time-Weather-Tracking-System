const express = require("express");
const router = express.Router();
const { getAlerts, acknowledgeAlert, getAlertSummary } = require("../controllers/alert.controller");

router.get("/", getAlerts);
router.get("/summary", getAlertSummary);
router.post("/:id/ack", acknowledgeAlert);

module.exports = router;

