import { constants, copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export const topics = ["Cybersecurity", "Networking", "Linux", "Cloud", "Web3"];
export const difficulties = ["Beginner", "Intermediate", "Advanced"];

function match(value: unknown, choices: string[]) {
  if (typeof value !== "string") return;
  return choices.find((choice) => choice.toLowerCase() === value.trim().toLowerCase());
}

export function getChallenge(rawArgs: string, path = "data/challenges.json") {
  let args;
  try {
    args = JSON.parse(rawArgs);
  } catch {
    return { ok: false, error: "Invalid JSON arguments" };
  }
  const topic = match(args?.topic, topics);
  const difficulty = match(args?.difficulty, difficulties);
  if (!topic) return { ok: false, error: `Choose a topic from ${topics.join(", ")}` };
  if (!difficulty) return { ok: false, error: `Choose a difficulty from ${difficulties.join(", ")}` };

  try {
    mkdirSync(dirname(path), { recursive: true });
    try {
      copyFileSync(new URL("./challenges.json", import.meta.url), path, constants.COPYFILE_EXCL);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }
    const rows = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(rows)) return { ok: false, error: "Expected an array of challenges" };
    const challenge = rows.find((row) => row?.topic === topic && row.difficulty === difficulty);
    if (!challenge) return { ok: false, error: `No ${difficulty} challenge found for ${topic}` };
    const fields = ["id", "title", "objective", "practicalExercise", "duration", "expectedOutcome"];
    if (!fields.every((key) => typeof challenge[key] === "string" && challenge[key].trim())) {
      return { ok: false, error: "Incomplete challenge record" };
    }
    return { ok: true, challenge };
  } catch (err) {
    return { ok: false, error: err instanceof SyntaxError ? "Invalid challenge database JSON" : "Cannot create or read challenge database" };
  }
}
