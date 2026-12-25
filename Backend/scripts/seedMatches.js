
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Match = require("../models/Match");

dotenv.config();

const seedMatches = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully!");

    const demoMatches = [
      {
        teamA: { name: "India", shortName: "IND" },
        teamB: { name: "Australia", shortName: "AUS" },
        matchType: "T20",
        venue: "Demo Cricket Stadium",
        status: "SCHEDULED",
      },
      {
        teamA: { name: "England", shortName: "ENG" },
        teamB: { name: "South Africa", shortName: "SA" },
        matchType: "ODI",
        venue: "International Cricket Ground",
        status: "SCHEDULED",
      },
      {
        teamA: { name: "Pakistan", shortName: "PAK" },
        teamB: { name: "New Zealand", shortName: "NZ" },
        matchType: "T20",
        venue: "National Cricket Stadium",
        status: "SCHEDULED",
      },
    ];

    console.log("\nChecking demo matches...\n");

    for (const data of demoMatches) {
      const existingMatch = await Match.findOne({
        "teamA.shortName": data.teamA.shortName,
        "teamB.shortName": data.teamB.shortName,
        status: { $in: ["SCHEDULED", "LIVE"] },
      });

      if (existingMatch) {
        console.log(
          `${data.teamA.shortName} vs ${data.teamB.shortName} already exists | ID: ${existingMatch._id}`
        );
        continue;
      }

      const newMatch = await Match.create(data);

      console.log(
        `${data.teamA.shortName} vs ${data.teamB.shortName} created | ID: ${newMatch._id}`
      );
    }

    console.log("\nDemo match seeding completed successfully!");
  } catch (error) {
    console.error("Seed Matches Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedMatches();
