
const Prediction = require("../models/Prediction");

// Get Top Fans Leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      // Count only evaluated and non-voided predictions
      {
        $match: {
          isEvaluated: true,
          isVoided: { $ne: true },
        },
      },

      // Calculate user points and predictions
      {
        $group: {
          _id: "$user",
          totalPoints: { $sum: "$points" },
          totalPredictions: { $sum: 1 },
        },
      },

      // Sort by points and prediction count
      {
        $sort: {
          totalPoints: -1,
          totalPredictions: -1,
        },
      },

      // Get top 50 users
      {
        $limit: 50,
      },

      // Get user details
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "userDetails",
        },
      },

      {
        $unwind: {
          path: "$userDetails",
          preserveNullAndEmptyArrays: false,
        },
      },

      // Return required fields
      {
        $project: {
          _id: 1,
          name: "$userDetails.name",
          totalPoints: 1,
          totalPredictions: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      data: leaderboard,
    });
  } catch (error) {
    console.error("Leaderboard Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load leaderboard.",
    });
  }
};

module.exports = {
  getLeaderboard,
};
