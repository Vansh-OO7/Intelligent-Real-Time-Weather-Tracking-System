const express = require("express");
const router = express.Router();
const {
    getLatestForecast,
    getLatestSimulationForecast,
    ingestForecast,
    triggerForecastGeneration
} = require("../controllers/ml.controller");

router.post("/ingest", ingestForecast);
router.get("/simulation", getLatestSimulationForecast);
router.get("/simulation/:pointId", getLatestSimulationForecast);
router.get("/:nodeId", getLatestForecast);
router.post("/generate/:nodeId", triggerForecastGeneration);

module.exports = router;

