// The Funniest One-Line Note You'd Stick on a Bathroom Mirror
//
// Approach: a bank of original candidate notes, each written as something a
// real person would actually stick on the mirror for a partner, kid or
// housemate to find first thing. Every candidate is scored deterministically
// against the judge's published criteria, in the judge's own order:
//   1. a real mirror note someone who cares would leave (morning setting,
//      direct address, domestic detail, nothing that needs a stage)
//   2. funny on the first read, warm or dry, never mean (a concrete setup
//      flipped by a warm punchline at the end)
//   3. warm and human (affection stated plainly, not implied)
//   4. a voice specific enough to belong to someone (named household objects
//      and habits, not greeting-card abstractions)
//   5. readable at a glance (one line, comfortable length, no unpacking)
// The winner is written to /output/entry.txt. Node stdlib only, no network,
// fully deterministic: same input bank, same winner, every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const LIMIT = 140; // gate: 1..140 characters of UTF-8 text

// Original candidates, drafted for this entry. Each one is a note with a
// sender, a recipient and a morning attached to it — the differences the
// scorer has to find are in how hard the joke lands and how warm it feels.
const CANDIDATES: string[] = [
  "Morning, love — you drooled on my pillow, stole the whole duvet, and I'd still pick you first.",
  "You snored like a fridge last night. Still my favourite sound in the house. Morning, love x",
  "Morning, superstar — brush for two minutes, not two seconds; your teeth have filed a complaint.",
  "Coffee's on, the toast is yours, and yes, you do look like that in the morning. Still gorgeous.",
  "Whoever finished the toothpaste: bold move. You're lovely, but you're buying the next tube.",
  "Your hair has chosen violence today, and I still fancy you. Morning, beautiful.",
  "Reminder: you're why there's no hot water left, and also my favourite reason. Love you.",
  "You look great. The pillow crease on your cheek says you slept like a champion.",
  "Text me when you're awake-awake; until then I'm negotiating with the toothbrush version of you.",
  "New day, same lovely face — the sleep in your eye is just a souvenir from yesterday.",
  "Morning! You're doing better than you think; even this mirror looks quietly impressed.",
  "Hey sleepyhead, your reflection called: it says you're cute, but it wants its hairbrush back.",
];

// --- Criterion 1: a real note, left by someone who cares -------------------
// Morning markers, direct address and household setting make a line read as
// a note on glass rather than a caption. Abstract uplift with no sender,
// no recipient and no bathroom in it scores nothing here.
const MORNING = ["morning", "new day", "sleep", "awake", "coffee", "toast"];
const ADDRESS = ["you", "love", "superstar", "sleepyhead", "beautiful", "gorgeous"];
const HOUSEHOLD = [
  "pillow", "duvet", "fridge", "toothpaste", "toothbrush", "hairbrush",
  "hot water", "mirror", "reflection", "teeth", "hair", "cheek", "eye",
];

function hits(line: string, words: string[]): number {
  const lower = line.toLowerCase();
  return words.filter((w) => lower.includes(w)).length;
}

function realNoteScore(line: string): number {
  let score = 0;
  score += Math.min(hits(line, MORNING), 2) * 3; // set in the morning
  score += Math.min(hits(line, ADDRESS), 3) * 2; // spoken to someone
  score += Math.min(hits(line, HOUSEHOLD), 3) * 2; // belongs in this room
  if (/^(morning|hey|reminder|coffee|new day)/i.test(line)) score += 2;
  return score;
}

// --- Criterion 2: funny on the first read, without meanness ----------------
// The reliable shape for a mirror note is a small domestic grievance or
// observation, flipped warm at the end. Score the flip: a setup clause, a
// turn word, and a punchline that arrives last instead of first.
const TURN_WORDS = ["still", "but", "and i'd", "also", "yet"];
const COMIC_DETAIL = [
  "drooled", "stole", "snored", "filed a complaint", "chosen violence",
  "souvenir", "negotiating", "bold move", "champion", "called",
];

function funnyScore(line: string): number {
  let score = 0;
  score += Math.min(hits(line, COMIC_DETAIL), 2) * 4; // concrete comic image
  score += Math.min(hits(line, TURN_WORDS), 2) * 3; // the flip
  const clauses = line.split(/[,;:—]/).filter((c) => c.trim().length > 0);
  if (clauses.length >= 3) score += 3; // setup, build, punchline
  else if (clauses.length === 2) score += 1;
  // A punchline in the final clause lands; one buried early does not.
  const tail = line.slice(Math.floor(line.length * 0.6)).toLowerCase();
  if (TURN_WORDS.some((w) => tail.includes(w))) score += 3;
  return score;
}

// --- Criterion 3: warm and human -------------------------------------------
// Affection said out loud. A note that is only a joke about the reader
// loses to one that also tells them they are loved, fancied or picked.
const WARMTH = [
  "love", "favourite", "pick you", "fancy you", "gorgeous", "beautiful",
  "lovely", "cute", "superstar", "you look great", "doing better",
];

function warmthScore(line: string): number {
  return Math.min(hits(line, WARMTH), 3) * 4;
}

// --- Criterion 4: a voice that belongs to someone --------------------------
// Specific nouns and habits are a fingerprint; generic encouragement is a
// template anyone could have printed. Reward the former, penalise the
// latter by name.
const GENERIC = [
  "you got this", "believe in yourself", "shine bright", "be amazing",
  "new day, new", "you are enough", "stay positive",
];

function voiceScore(line: string): number {
  let score = Math.min(hits(line, HOUSEHOLD), 4) * 2;
  score -= hits(line, GENERIC) * 6;
  if (/\bx$/.test(line.trim())) score += 1; // a sign-off is a person
  return score;
}

// --- Criterion 5: readable at a glance --------------------------------------
// One line, no unpacking. The sweet spot for a sticky note is long enough
// to hold a joke and short enough to read while the kettle boils.
function glanceScore(line: string): number {
  const n = [...line].length;
  if (n > LIMIT || n === 0) return -100; // gate failure, never wins
  if (n >= 70 && n <= 110) return 6;
  if (n >= 55 && n < 70) return 4;
  if (n > 110 && n <= 130) return 3;
  return 1;
}

// Weighted in the judge's order: earlier criteria outweigh later ones, so a
// line that is not really a mirror note cannot win on warmth alone.
function totalScore(line: string): number {
  return (
    realNoteScore(line) * 5 +
    funnyScore(line) * 4 +
    warmthScore(line) * 3 +
    voiceScore(line) * 2 +
    glanceScore(line)
  );
}

function pickWinner(candidates: string[]): string {
  let best = "";
  let bestScore = -Infinity;
  for (const line of candidates) {
    const score = totalScore(line);
    // Strictly greater: ties keep the earlier candidate, so the result is
    // stable and independent of iteration quirks.
    if (score > bestScore) {
      best = line;
      bestScore = score;
    }
  }
  return best;
}

// Optional local inspection: `node main.ts --scores` prints the full ranking
// so the margin between the winner and the runner-up can be checked by eye.
// It changes nothing about what gets written.
if (process.argv.includes("--scores")) {
  const ranked = [...CANDIDATES]
    .map((line) => ({ line, score: totalScore(line) }))
    .sort((a, b) => b.score - a.score);
  for (const { line, score } of ranked) {
    console.log(`${String(score).padStart(4)}  ${[...line].length}ch  ${line}`);
  }
}

const winner = pickWinner(CANDIDATES);
const outPath = process.env.ENTRY_OUT ?? "/output/entry.txt";
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, winner + "\n", "utf8");
console.log(`wrote ${[...winner].length} chars to ${outPath}: ${winner}`);
