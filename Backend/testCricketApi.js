
require("dotenv").config();

// ========================================
// INDIA DATE
// ========================================

function getIndiaDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  return `${values.year}-${values.month}-${values.day}`;
}

// ========================================
// NORMALIZE MATCH STATUS
// ========================================

function normalizeMatchStatus(status) {
  const value = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");

  const liveStatuses = [
    "live",
    "in_progress",
    "in progress",
    "ongoing",
    "1st innings",
    "2nd innings",
    "innings_break",
    "innings break",
  ];

  const completedStatuses = [
    "completed",
    "complete",
    "finished",
    "finish",
    "result",
    "ended",
    "abandoned",
    "no_result",
    "no result",
    "cancelled",
    "canceled",
  ];

  const upcomingStatuses = [
    "scheduled",
    "not_started",
    "not started",
    "upcoming",
    "fixture",
    "delayed",
    "postponed",
  ];

  if (liveStatuses.includes(value)) return "live";
  if (completedStatuses.includes(value)) return "completed";
  if (upcomingStatuses.includes(value)) return "upcoming";

  return "unknown";
}

// ========================================
// TEST CRICKET MATCHES API
// ========================================

async function testCricketMatches() {
  try {
    const API_KEY = process.env.CRICKET_API_KEY;

    if (!API_KEY) {
      console.log("ERROR: CRICKET_API_KEY missing.");
      return;
    }

    const date = getIndiaDate();

    const url =
      `https://api.bigballsdata.com/v1/cricket/matches?date=${date}&limit=200`;

    console.log("Fetching cricket matches...");
    console.log("Requested India Date:", date);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        Accept: "application/json",
        "Bbs-Version": "2026-11-09",
      },
    });

    let result;

    try {
      result = await response.json();
    } catch {
      console.log("ERROR: Invalid JSON response from API.");
      return;
    }

    console.log("\nHTTP Status:", response.status);
    console.log("API Metadata:", result.meta || "Not available");

    if (!response.ok) {
      console.log("\nAPI Error:", result.error || result.message || result);
      return;
    }

    const matches = Array.isArray(result.data)
      ? result.data
      : [];

    console.log("\n================================");
    console.log("       CRICKET MATCH TEST");
    console.log("================================");

    console.log("Total Matches:", matches.length);

    if (matches.length === 0) {
      console.log("\nNo matches found for this date.");
      return;
    }

    const originalStatusCounts = {};
    const normalizedStatusCounts = {
      live: 0,
      upcoming: 0,
      completed: 0,
      unknown: 0,
    };

    console.log("\n===== ALL MATCHES =====");

    matches.forEach((match, index) => {
      const originalStatus = String(
        match.status || "missing"
      ).trim().toLowerCase();

      const normalizedStatus = normalizeMatchStatus(
        match.status
      );

      originalStatusCounts[originalStatus] =
        (originalStatusCounts[originalStatus] || 0) + 1;

      normalizedStatusCounts[normalizedStatus] += 1;

      console.log(`\nMatch ${index + 1}`);

      console.log(
        "Teams:",
        `${match.home?.name || "Unknown"} vs ${match.away?.name || "Unknown"}`
      );

      console.log("ID:", match.id || "Not available");
      console.log("Original Status:", originalStatus);
      console.log("Normalized Status:", normalizedStatus);
      console.log("Kickoff:", match.kickoff_utc || "Not available");
      console.log("Score:", match.score || "Not available");

      console.log(
        "League:",
        match.league?.name || match.league || "Not available"
      );
    });

    // ========================================
    // ORIGINAL STATUS SUMMARY
    // ========================================

    console.log("\n================================");
    console.log("       ORIGINAL STATUS SUMMARY");
    console.log("================================");

    console.table(originalStatusCounts);

    // ========================================
    // NORMALIZED STATUS SUMMARY
    // ========================================

    console.log("\n================================");
    console.log("      NORMALIZED STATUS SUMMARY");
    console.log("================================");

    console.table(normalizedStatusCounts);

    // ========================================
    // LIVE MATCHES
    // ========================================

    const liveMatches = matches.filter(
      (match) =>
        normalizeMatchStatus(match.status) === "live"
    );

    console.log("\n===== LIVE MATCH SUMMARY =====");
    console.log("Live Matches Found:", liveMatches.length);

    if (liveMatches.length > 0) {
      liveMatches.forEach((match, index) => {
        console.log(`\nLive Match ${index + 1}`);

        console.log(
          `${match.home?.name || "Unknown"} vs ${match.away?.name || "Unknown"}`
        );

        console.log("ID:", match.id);
        console.log("Status:", match.status);
        console.log("Score:", match.score || "Not available");
      });
    } else {
      console.log("No live matches returned by the API for this date.");
    }

    // ========================================
    // UPCOMING MATCHES
    // ========================================

    const upcomingMatches = matches.filter(
      (match) =>
        normalizeMatchStatus(match.status) === "upcoming"
    );

    console.log("\nUpcoming Matches:", upcomingMatches.length);

    // ========================================
    // COMPLETED MATCHES
    // ========================================

    const completedMatches = matches.filter(
      (match) =>
        normalizeMatchStatus(match.status) === "completed"
    );

    console.log("Completed Matches:", completedMatches.length);

    // ========================================
    // UNKNOWN STATUSES
    // ========================================

    const unknownMatches = matches.filter(
      (match) =>
        normalizeMatchStatus(match.status) === "unknown"
    );

    if (unknownMatches.length > 0) {
      console.log("\n===== UNKNOWN MATCH STATUSES =====");

      unknownMatches.forEach((match) => {
        console.log({
          id: match.id,
          teams: `${match.home?.name || "Unknown"} vs ${match.away?.name || "Unknown"}`,
          status: match.status || "missing",
        });
      });
    }

    // ========================================
    // FIRST MATCH SAMPLE
    // ========================================

    console.log("\n===== FIRST MATCH FULL DATA =====");

    console.log(
      JSON.stringify(matches[0], null, 2)
    );

    console.log("\n================================");
    console.log("       TEST COMPLETED");
    console.log("================================");

  } catch (error) {
    console.log("\nTest Error:", error.message);
  }
}

testCricketMatches();
