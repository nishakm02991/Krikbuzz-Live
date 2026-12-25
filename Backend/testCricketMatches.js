
require("dotenv").config();

const matchIds = [
  "9c827edc-9889-4598-bd46-fc9b082690ac",
  "420574e8-1ca1-40fe-baa1-a93bc5fc9a1d",
  "4185139f-5478-4d78-9184-15464929e681",
  "0ef44d73-5ea0-407a-aa41-8023f7fee8f1",
];

async function testMatchStates() {
  for (const matchId of matchIds) {
    try {
      console.log("\n==============================");
      console.log("MATCH ID:", matchId);

      const response = await fetch(
        `https://api.bigballsdata.com/v1/cricket/matches/${matchId}/state`,
        {
          headers: {
            Authorization: `Bearer ${process.env.CRICKET_API_KEY}`,
          },
        }
      );

      const result = await response.json();

      console.log("HTTP Status:", response.status);
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.log("Error:", error.message);
    }
  }
}

testMatchStates();
