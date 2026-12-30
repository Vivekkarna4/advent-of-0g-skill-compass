import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { difficulties, getChallenge, topics } from "../src/lib/challenges.js";

const database = () => join(mkdtempSync(join(tmpdir(), "quest-")), "data", "challenges.json");
const args = '{"topic":" linux ","difficulty":" beginner "}';

test("all 15 combinations return complete challenges with distinct IDs", () => {
  const path = database();
  const ids = new Set();
  for (const topic of topics) {
    for (const difficulty of difficulties) {
      const result = getChallenge(JSON.stringify({ topic, difficulty }), path);
      assert.equal(result.ok, true);
      assert.equal(result.challenge.topic, topic);
      assert.equal(result.challenge.difficulty, difficulty);
      ids.add(result.challenge.id);
    }
  }
  assert.equal(ids.size, 15);
  assert.equal(JSON.parse(readFileSync(path, "utf8")).length, 15);
});

test("rejects invalid arguments", () => {
  const path = database();
  for (const input of ["{", "null", "{}", args.replace("linux", "unknown"), args.replace("beginner", "expert")]) {
    assert.equal(getChallenge(input, path).ok, false);
  }
});

test("reads local edits and preserves missing or damaged records", () => {
  const path = database();
  const { challenge } = getChallenge(args, path);
  challenge.title = "Local exercise";
  writeFileSync(path, JSON.stringify([challenge]));
  assert.deepEqual(getChallenge(args, path).challenge, challenge);
  for (const content of ["[]", "{", "{}", '[{"topic":"Linux","difficulty":"Beginner"}]']) {
    writeFileSync(path, content);
    assert.equal(getChallenge(args, path).ok, false);
    assert.equal(readFileSync(path, "utf8"), content);
  }
});
