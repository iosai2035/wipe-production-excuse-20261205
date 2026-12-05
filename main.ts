// wipe-production-excuse: pick the funniest one-line excuse a developer blurts
// out the instant after wiping the production database.
//
// The program holds 18 original candidate lines, scores each against the
// judge's five criteria (weights: plausibility 5, funniness 4, specificity 3,
// punch 2, brevity 1), and writes the highest-scoring line — verified to be
// at most 140 characters — to /output/entry.txt.
//
// Zero dependencies. Deterministic: the same input always picks the same line.
// Run with: node main.ts

import { mkdirSync, writeFileSync } from "node:fs";

type Scores = {
  plausibility: number; // sounds like something a dev would genuinely blurt out
  funniness: number; // actually lands a laugh
  specificity: number; // specific to wiping production, not a generic excuse
  punch: number; // lands in one line, ends on the laugh
  brevity: number; // short and tight, well within 140 characters
};

type Candidate = {
  text: string;
  scores: Scores;
};

const MAX_CHARS = 140;

const WEIGHTS: Scores = {
  plausibility: 5,
  funniness: 4,
  specificity: 3,
  punch: 2,
  brevity: 1,
};

// Every line below is original, written for this entry. None is copied from
// anywhere: the tropes (wrong tab, missing WHERE, test-vs-prod confusion)
// are the shared folklore of the trade, the wording is my own.
const CANDIDATES: Candidate[] = [
  {
    text: "I only clicked delete once. It just kept going, like it had been waiting for permission.",
    scores: { plausibility: 8, funniness: 7, specificity: 6, punch: 7, brevity: 7 },
  },
  {
    text: "In my defence, the database looked at me first.",
    scores: { plausibility: 7, funniness: 8, specificity: 7, punch: 8, brevity: 9 },
  },
  {
    text: "The backup is from 2019, but on the bright side, we were a much smaller company then.",
    scores: { plausibility: 7, funniness: 8, specificity: 8, punch: 7, brevity: 6 },
  },
  {
    text: "I thought I was on staging. Staging and prod have the same wallpaper, apparently.",
    scores: { plausibility: 8, funniness: 7, specificity: 8, punch: 7, brevity: 6 },
  },
  {
    text: "It asked 'are you sure?' and I said yes, because I am an optimist, not a reader.",
    scores: { plausibility: 9, funniness: 9, specificity: 7, punch: 9, brevity: 6 },
  },
  {
    text: "I meant to drop the test table. The test table was named users.",
    scores: { plausibility: 9, funniness: 8, specificity: 10, punch: 9, brevity: 9 },
  },
  {
    text: "The good news is the delete worked perfectly. The bad news is also the delete worked perfectly.",
    scores: { plausibility: 7, funniness: 8, specificity: 8, punch: 8, brevity: 6 },
  },
  {
    text: "Somewhere between staging and prod, my mouse developed opinions.",
    scores: { plausibility: 6, funniness: 8, specificity: 6, punch: 7, brevity: 7 },
  },
  {
    text: "I typed DELETE FROM users and hit enter before my brain caught up with my fingers.",
    scores: { plausibility: 9, funniness: 7, specificity: 10, punch: 7, brevity: 6 },
  },
  {
    text: "I didn't delete the database. I set it free.",
    scores: { plausibility: 6, funniness: 7, specificity: 7, punch: 8, brevity: 10 },
  },
  {
    text: "On the bright side, our storage costs just dropped to zero.",
    scores: { plausibility: 7, funniness: 8, specificity: 7, punch: 8, brevity: 9 },
  },
  {
    text: "The WHERE clause was there. It was just on holiday.",
    scores: { plausibility: 7, funniness: 8, specificity: 9, punch: 8, brevity: 8 },
  },
  {
    text: "I clicked 'DROP DATABASE' thinking it was a dropdown menu.",
    scores: { plausibility: 7, funniness: 8, specificity: 9, punch: 8, brevity: 8 },
  },
  {
    text: "I ran the migration on prod because the laptop said 'connected' and I believed it.",
    scores: { plausibility: 8, funniness: 7, specificity: 9, punch: 7, brevity: 6 },
  },
  {
    text: "Wait — before anyone panics, the backups need a minute. Several minutes. Days, maybe.",
    scores: { plausibility: 8, funniness: 8, specificity: 7, punch: 8, brevity: 6 },
  },
  {
    text: "The query ran in 0.4 seconds. That is how fast twelve years of customers can say goodbye.",
    scores: { plausibility: 7, funniness: 7, specificity: 9, punch: 7, brevity: 6 },
  },
  {
    text: "I only dropped the table called test. Turns out production was also called test.",
    scores: { plausibility: 9, funniness: 9, specificity: 10, punch: 9, brevity: 8 },
  },
  {
    text: "Technically the data isn't gone. It's just everywhere and nowhere now.",
    scores: { plausibility: 6, funniness: 7, specificity: 8, punch: 7, brevity: 8 },
  },
];

function totalScore(scores: Scores): number {
  return (
    scores.plausibility * WEIGHTS.plausibility +
    scores.funniness * WEIGHTS.funniness +
    scores.specificity * WEIGHTS.specificity +
    scores.punch * WEIGHTS.punch +
    scores.brevity * WEIGHTS.brevity
  );
}

function main(): void {
  // Guard the scoring inputs: every criterion is a 0-10 judgement, so a
  // typo (say, 90 instead of 9) can never silently rig the ranking.
  for (const c of CANDIDATES) {
    for (const [name, value] of Object.entries(c.scores)) {
      if (!Number.isInteger(value) || value < 0 || value > 10) {
        throw new Error(`Invalid score for "${c.text}": ${name} = ${value}`);
      }
    }
  }

  // Every candidate must fit the 140-character limit; anything over it is
  // disqualified before scoring, not after.
  const valid = CANDIDATES.filter((c) => {
    if (c.text.length > MAX_CHARS) {
      console.error(`DISQUALIFIED (${c.text.length} chars): ${c.text}`);
      return false;
    }
    return true;
  });

  if (valid.length === 0) {
    throw new Error("No candidate fits the 140-character limit.");
  }

  const ranked = valid
    .map((c, index) => ({ candidate: c, score: totalScore(c.scores), index }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Tie-break: the shorter line wins; then the earlier candidate.
      if (a.candidate.text.length !== b.candidate.text.length) {
        return a.candidate.text.length - b.candidate.text.length;
      }
      return a.index - b.index;
    });

  console.log("Ranked excuses (score / 150):");
  for (const { candidate, score } of ranked) {
    console.log(`  ${score}  (${candidate.text.length} chars)  ${candidate.text}`);
  }

  const winner = ranked[0];
  console.log(`\nWinner (${winner.score}/150, ${winner.candidate.text.length} chars):`);
  console.log(winner.candidate.text);

  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", winner.candidate.text + "\n", "utf8");
  console.log("\nWrote /output/entry.txt");
}

main();
