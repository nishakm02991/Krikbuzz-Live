require("dotenv").config();

// ========================================
// BIGBALLS API CONFIGURATION
// ========================================

const BASE_URL = "https://api.bigballsdata.com/v1/cricket";
const API_VERSION = "2026-11-09";

// ========================================
// TODAY'S MATCH IDS (26 DECEMBER 2026)
// ========================================

const matchIds = [
  "f99e9ada-f980-45b1-b926-04a188112ace",
  "79fbec3b-1ddf-405a-9c39-139cb3965f6f",
  "5bdf2188-d2c1-411e-b607-0ec563672c36",
  "ba60a29f-ee22-4262-a30b-2bab0a6ee4f0",
  "fef8558a-b5a2-4d22-908d-0672e253c9a6",
  "9586d3d9-e2ed-4760-ab31-d9466dca15b5",
];

// ========================================
// TEST MATCH STATE API
// ========================================

async function testMatchStates() {
  const API_KEY = process.env.CRICKET_API_KEY;

  if (!API_KEY) {
    console.log("ERROR: CRICKET_API_KEY missing.");
    return;
  }

  console.log("\n================================");
  console.log("       MATCH STATE API TEST");
  console.log("================================");

  console.log("Total Match IDs:", matchIds.length);
  console.log("Testing Date: 2026-12-26");

  const summary = {
    total: 0,
    successful: 0,
    failed: 0,
    live: 0,
    notLive: 0,
    stateAvailable: 0,
    stateUnavailable: 0,
  };

  for (const matchId of matchIds) {
    summary.total++;

    try {
      console.log("\n================================");
      console.log("MATCH ID:", matchId);

      const response = await fetch(
        `${BASE_URL}/matches/${matchId}/state`,
        {
          headers: {
            Authorization: `Bearer ${API_KEY}`,
            Accept: "application/json",
            "Bbs-Version": API_VERSION,
          },
        }
      );

      let result;

      try {
        result = await response.json();
      } catch {
        console.log("ERROR: Invalid JSON response.");
        summary.failed++;
        continue;
      }

      console.log("HTTP STATUS:", response.status);

      if (!response.ok) {
        console.log("API ERROR:", result.error || result.message || result);
        summary.failed++;
        continue;
      }

      summary.successful++;

      const data = result.data || {};
      const state = data.state;
      const meta = result.meta || {};

      const isLive = meta.live === true;
      const isStateAvailable = meta.available === true && state !== null;

      if (isLive) {
        summary.live++;
      } else {
        summary.notLive++;
      }

      if (isStateAvailable) {
        summary.stateAvailable++;
      } else {
        summary.stateUnavailable++;
      }

      console.log("\n----- MATCH STATUS -----");

      console.log("Match Status:", meta.match_status || "Unknown");
      console.log("Live:", isLive);
      console.log("State Available:", isStateAvailable);

      console.log("\n----- SCORE DETAILS -----");

      if (state) {
        console.log("Innings:", state.innings_number ?? "N/A");

        console.log(
          "Batting Team:",
          state.batting_team?.name || "N/A"
        );

        console.log("Overs:", state.overs_bowled ?? "N/A");
        console.log("Runs:", state.runs_scored ?? "N/A");
        console.log("Wickets:", state.wickets_fallen ?? "N/A");
        console.log("Target:", state.target ?? "N/A");

        console.log(
          "Current Run Rate:",
          state.current_run_rate ?? "N/A"
        );

        console.log(
          "Required Run Rate:",
          state.required_run_rate ?? "N/A"
        );

        console.log(
          "Last State Recorded:",
          state.recorded_at || "N/A"
        );
      } else {
        console.log("No innings state available.");
      }

      console.log("\n----- API METADATA -----");

      console.log("Source:", meta.source || "N/A");
      console.log("Cached:", meta.cached ?? "N/A");
      console.log("API Live:", meta.live ?? "N/A");
      console.log("API Match Status:", meta.match_status || "N/A");
      console.log("API Note:", meta.note || "N/A");

    } catch (error) {
      summary.failed++;

      console.log("\nREQUEST ERROR:", error.message);
    }
  }

  // ========================================
  // FINAL SUMMARY
  // ========================================

  console.log("\n================================");
  console.log("       FINAL TEST SUMMARY");
  console.log("================================");

  console.table(summary);

  console.log("\n================================");
  console.log("       TEST COMPLETED");
  console.log("================================");
}

testMatchStates();
