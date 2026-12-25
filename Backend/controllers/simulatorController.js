
const {
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  getSimulationStatus,
} = require("../services/autoSimulatorService");

// Start Automatic Simulation
const startAutoSimulation = async (req, res) => {
  try {
    const result = await startSimulation(req.params.matchId);

    return res.status(200).json({
      success: true,
      message: "Automatic simulation started!",
      simulation: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Pause Automatic Simulation
const pauseAutoSimulation = (req, res) => {
  try {
    const result = pauseSimulation(req.params.matchId);

    return res.status(200).json({
      success: true,
      message: "Simulation paused successfully!",
      simulation: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Resume Automatic Simulation
const resumeAutoSimulation = (req, res) => {
  try {
    const result = resumeSimulation(req.params.matchId);

    return res.status(200).json({
      success: true,
      message: "Simulation resumed successfully!",
      simulation: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Stop Automatic Simulation
const stopAutoSimulation = (req, res) => {
  try {
    const result = stopSimulation(req.params.matchId);

    return res.status(200).json({
      success: true,
      message: "Simulation stopped successfully!",
      simulation: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Simulation Status
const getAutoSimulationStatus = (req, res) => {
  const result = getSimulationStatus(req.params.matchId);

  return res.status(200).json({
    success: true,
    simulation: result,
  });
};

module.exports = {
  startAutoSimulation,
  pauseAutoSimulation,
  resumeAutoSimulation,
  stopAutoSimulation,
  getAutoSimulationStatus,
};
