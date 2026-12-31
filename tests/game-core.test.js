import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { GAME_CONFIG } from "../src/config.js";
import { LEVELS, generateAbcQuestion } from "../src/data/abc-levels.js";
import { generateLevelMaze, findPath } from "../src/maze-gen.js";
import { createProfile, loadState, setResumeScene, addHallOfFameEntry, STORAGE_KEY } from "../src/storage.js";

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
