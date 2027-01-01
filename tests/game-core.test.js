import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { GAME_CONFIG } from "../src/config.js";
import { LEVELS, generateAbcQuestion } from "../src/data/abc-levels.js";
import { generateLevelMaze, findPath } from "../src/maze-gen.js";
import { createProfile, loadState, setResumeScene, addHallOfFameEntry, STORAGE_KEY } from "../src/storage.js";
import { computeAbcRaceState, WRONG_ANSWER_PENALTY_PCT } from "../src/screens/abc-chase-screen.js";

function makeMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test("same-origin isolation guard: unique storageKey, cachePrefix, and manifest id", () => {
  assert.equal(GAME_CONFIG.storageKey, "abc_game_state_v1");
  assert.equal(STORAGE_KEY, "abc_game_state_v1");
  assert.equal(GAME_CONFIG.cachePrefix, "abc-pwa-");
  const manifest = JSON.parse(fs.readFileSync(path.resolve("manifest.webmanifest"), "utf8"));
  assert.equal(manifest.id, "/abc-123-dash/");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  const sw = fs.readFileSync(path.resolve("sw.js"), "utf8");
  assert.ok(sw.includes('const CACHE_PREFIX = "abc-pwa-"'));
  assert.ok(sw.includes("k.startsWith(CACHE_PREFIX)"));
});

test("all 7 ABC & 123 worlds have valid mazes, BFS reachability, and 10+ quips", () => {
  assert.equal(LEVELS.length, 7);
  for (const lvl of LEVELS) {
    const maze = generateLevelMaze(lvl, 12345);
    const pathToExit = findPath(maze.grid, maze.w, maze.h, maze.start.x, maze.start.y, maze.exit.x, maze.exit.y);
    assert.ok(pathToExit && pathToExit.length > 0, `Exit unreachable in ${lvl.id}`);
    for (const m of [...lvl.monsters, lvl.boss]) {
      assert.ok(m.quips.length >= 10, `${m.name} needs >= 10 quips`);
      assert.ok(m.defeatQuips.length >= 4, `${m.name} needs >= 4 defeatQuips`);
    }
    for (let i = 0; i < 8; i++) {
      const q = generateAbcQuestion(lvl.id);
      assert.ok(q.prompt && q.spoken && q.answer, `Missing fields in ${lvl.id}`);
      assert.ok(q.choices.includes(q.answer), `Answer ${q.answer} missing from choices in ${lvl.id}`);
      assert.equal(new Set(q.choices).size, q.choices.length, `Duplicate choices in ${lvl.id}`);
    }
  }
});

test("profile creation, resumeScene persistence, and Hall of Fame sorting", () => {
  const mem = makeMemStorage();
  const { profile } = createProfile("Leona", "leona", mem, 4242);
  assert.equal(profile.name, "Leona");
  setResumeScene({ screen: "maze", profileId: profile.id, levelId: "nursery" }, mem);
  const loaded = loadState(mem);
  assert.equal(loaded.resumeScene.screen, "maze");
  addHallOfFameEntry({ name: "Leona", heroId: "leona", stars: 15, levelReached: 7, levelName: "Alphabet Castle", outcome: "victory" }, mem);
  addHallOfFameEntry({ name: "Boaz", heroId: "boaz", stars: 22, levelReached: 7, levelName: "Alphabet Castle", outcome: "victory" }, mem);
  const hof = loadState(mem).hallOfFame;
  assert.equal(hof[0].name, "Boaz");
  assert.equal(hof[0].stars, 22);
});

test("letter and number matching levels show real picture/counting icons without giving away the answer on screen", () => {
  for (const id of ["nursery", "toybox", "playground", "forest"]) {
    for (let i = 0; i < 20; i++) {
      const q = generateAbcQuestion(id);
      assert.ok(q.visual && !q.visual.includes("🔤") && !q.visual.includes("🔢"), `Should show real picture/counting icons in ${id}, got: ${q.visual}`);
      const ansRe = new RegExp(`\\b${q.answer}\\b`, "i");
      assert.equal(ansRe.test(q.prompt), false, `Prompt "${q.prompt}" should not give away "${q.answer}" in ${id}`);
      assert.equal(ansRe.test(q.visual), false, `Visual "${q.visual}" should not give away "${q.answer}" in ${id}`);
    }
  }
});

test("wrong answers advance the monster closer and can catch the player", () => {
  const base = computeAbcRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: 0 });
  const after1 = computeAbcRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: WRONG_ANSWER_PENALTY_PCT });
  const after3 = computeAbcRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: WRONG_ANSWER_PENALTY_PCT * 3 });
  assert.ok(after1.rawChaser > base.rawChaser, "1 wrong answer must move monster closer");
  assert.equal(after1.caught, false);
  assert.equal(after3.caught, true);
});

test("level 7 castle uses repeat-prevention bag for missing sequences", () => {
  let prevVisual = null;
  for (let i = 0; i < 30; i++) {
    const q = generateAbcQuestion("castle");
    assert.notEqual(q.visual, prevVisual, `Back-to-back duplicate sequence in castle: ${q.visual}`);
    prevVisual = q.visual;
  }
});
