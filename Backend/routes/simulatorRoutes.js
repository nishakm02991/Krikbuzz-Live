
const express = require("express");

const {
  startAutoSimulation,
  pauseAutoSimulation,
  resumeAutoSimulation,
  stopAutoSimulation,
  getAutoSimulationStatus,
} = require("../controllers/simulatorController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All Simulator Controls are Admin Only
router.use(protect, authorizeRoles("ADMIN"));

// Start Simulation
router.post("/:matchId/start", startAutoSimulation);

// Pause Simulation
router.post("/:matchId/pause", pauseAutoSimulation);

// Resume Simulation
router.post("/:matchId/resume", resumeAutoSimulation);

// Stop Simulation
router.post("/:matchId/stop", stopAutoSimulation);

// Get Simulation Status
router.get("/:matchId/status", getAutoSimulationStatus);

module.exports = router;
