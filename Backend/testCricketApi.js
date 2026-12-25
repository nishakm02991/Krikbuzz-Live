
require("dotenv").config();

async function testLiveMatches() {
  try {
    const response = await fetch(
      "https://api.bigballsdata.com/v1/cricket/matches?status=live&limit=100",
      {
        headers: {
          Authorization: `Bearer ${process.env.CRICKET_API_KEY}`,
        },
      }
    );

    const result = await response.json();

    console.log("HTTP Status:", response.status);
    console.log("API Metadata:", result.meta);

    if (!response.ok) {
      console.log("API Error:", result);
      return;
    }

    const matches = result.data || [];

    console.log("\n===== LIVE MATCH TEST =====");
    console.log("Live matches returned:", matches.length);

    matches.forEach((match, index) => {
      console.log(`\n${index + 1}. ${match.home?.name} vs ${match.away?.name}`);
      console.log("ID:", match.id);
      console.log("Status:", match.status);
      console.log("Score:", match.score || "Not available");
    });
  } catch (error) {
    console.log("Error:", error.message);
  }
}

testLiveMatches();
