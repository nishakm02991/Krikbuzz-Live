
const Ball = require("../models/Ball");

const generateScorecard = async (matchId, innings = 1) => {
  if (![1, 2].includes(Number(innings))) {
    throw new Error("Invalid innings number.");
  }

  const balls = await Ball.find({
    match: matchId,
    innings: Number(innings),
  }).sort({ sequenceNumber: 1 });

  const battingStats = {};
  const bowlingStats = {};

  const extras = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    total: 0,
  };

  const fallOfWickets = [];

  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;

  const initializeBatter = (name) => {
    if (!battingStats[name]) {
      battingStats[name] = {
        name,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissal: null,
        strikeRate: 0,
      };
    }

    return battingStats[name];
  };

  const initializeBowler = (name) => {
    if (!bowlingStats[name]) {
      bowlingStats[name] = {
        name,
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
        overs: "0.0",
        economy: 0,
      };
    }

    return bowlingStats[name];
  };

  for (const ball of balls) {
    const batsman = ball.batsman;
    const bowler = ball.bowler;

    const runs = Number(ball.runs) || 0;
    const extraRuns = Number(ball.extras) || 0;
    const extraType = ball.extraType || "NONE";

    const isWide = extraType === "WIDE";
    const isNoBall = extraType === "NO_BALL";
    const isBye = extraType === "BYE";
    const isLegBye = extraType === "LEG_BYE";

    const isLegal = !isWide && !isNoBall;

    const batter = initializeBatter(batsman);
    const bowlerStats = initializeBowler(bowler);

    // Total innings runs
    totalRuns += runs + extraRuns;

    // Extras breakdown
    if (isWide) {
      extras.wides += extraRuns;
    } else if (isNoBall) {
      extras.noBalls += extraRuns;
    } else if (isBye) {
      extras.byes += extraRuns;
    } else if (isLegBye) {
      extras.legByes += extraRuns;
    }

    extras.total += extraRuns;

    // Legal deliveries
    if (isLegal) {
      legalBalls += 1;
      bowlerStats.legalBalls += 1;
    }

    // Balls faced
    // Wide is not counted; no-ball is counted.
    if (!isWide) {
      batter.ballsFaced += 1;
    }

    // Batter runs and boundaries
    if (!isBye && !isLegBye) {
      batter.runs += runs;

      if (runs === 4) {
        batter.fours += 1;
      }

      if (runs === 6) {
        batter.sixes += 1;
      }
    }

    // Bowler conceded runs
    // Byes and leg-byes are not charged to the bowler.
    let bowlerRuns = runs;

    if (isWide || isNoBall) {
      bowlerRuns += extraRuns;
    }

    bowlerStats.runsConceded += bowlerRuns;

    // Wicket handling
    if (ball.isWicket) {
      totalWickets += 1;

      const wicketType = String(
        ball.wicketType || ""
      ).toUpperCase();

      const nonBowlerWickets = [
        "RUN_OUT",
        "RETIRED_HURT",
        "RETIRED_OUT",
        "OBSTRUCTING_THE_FIELD",
        "HIT_THE_BALL_TWICE",
      ];

      const bowlerGetsWicket =
        !nonBowlerWickets.includes(wicketType) &&
        !isNoBall;

      if (bowlerGetsWicket) {
        bowlerStats.wickets += 1;
      }

      // Run-out may involve a non-striker.
      // The current Ball schema does not store dismissedBatsman.
      if (wicketType !== "RUN_OUT") {
        batter.isOut = true;
        batter.dismissal = wicketType || "OUT";
      }

      const completedOvers = Math.floor(legalBalls / 6);
      const remainingBalls = legalBalls % 6;

      fallOfWickets.push({
        wicket: totalWickets,
        score: totalRuns,
        batsman:
          wicketType === "RUN_OUT" ? null : batsman,
        wicketType: wicketType || "OUT",
        overs: `${completedOvers}.${remainingBalls}`,
      });
    }
  }

  // Batting scorecard
  const batting = Object.values(battingStats).map(
    (batter) => ({
      ...batter,
      strikeRate:
        batter.ballsFaced > 0
          ? Number(
              (
                (batter.runs / batter.ballsFaced) *
                100
              ).toFixed(2)
            )
          : 0,
    })
  );

  // Bowling scorecard
  const bowling = Object.values(bowlingStats).map(
    (bowler) => ({
      ...bowler,
      overs: `${Math.floor(bowler.legalBalls / 6)}.${
        bowler.legalBalls % 6
      }`,
      economy:
        bowler.legalBalls > 0
          ? Number(
              (
                (bowler.runsConceded * 6) /
                bowler.legalBalls
              ).toFixed(2)
            )
          : 0,
    })
  );

  const totalOvers =
    `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate =
    legalBalls > 0
      ? Number(
          ((totalRuns * 6) / legalBalls).toFixed(2)
        )
      : 0;

  return {
    innings: Number(innings),
    totalBalls: balls.length,
    legalBalls,
    totalRuns,
    totalWickets,
    totalOvers,
    runRate,
    batting,
    bowling,
    extras,
    fallOfWickets,
  };
};

module.exports = {
  generateScorecard,
};
