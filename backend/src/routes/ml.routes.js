const express = require("express");
const router = express.Router();
const { getMLStatus, getMLMetadata } = require("../controllers/ml.controller");

router.get("/status", getMLStatus);
router.get("/metadata", getMLMetadata);

module.exports = router;

