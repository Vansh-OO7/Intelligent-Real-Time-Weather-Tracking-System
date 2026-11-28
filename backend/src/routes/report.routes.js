const express = require("express");
const router = express.Router();
const { getNodeReport, getModelEvaluation, exportCsv } = require("../controllers/report.controller");

router.get("/evaluation", getModelEvaluation);
router.get("/:nodeId", getNodeReport);
router.get("/:nodeId/export.csv", exportCsv);

module.exports = router;

