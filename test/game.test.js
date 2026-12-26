import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../js/game.js";
import { stages } from "../js/levels.js";
import { directionAt, open, step, same } from "../js/rules.js";

function route(stage) {
  const queue = [[stage.start, []]];
  const seen = new Set();
  for (const [pos, moves] of queue) {
    if (same(pos, stage.goal)) return moves;
    if (seen.has(pos.join())) continue;
    seen.add(pos.join());
    for (const d of [0, 1, 2, 3]) {
      const end = step(stage.grid, pos, d).at(-1);
      if (end) queue.push([end, [...moves, d]]);
    }
  }
}

for (const [index, stage] of stages.entries()) {
  test("ステージ " + (index + 1) + " はスタートから旗まで到達できる", () => {
    const { grid, start, goal } = stage;
    for (const layer of grid) {
      assert.equal(layer.length, grid.length);
      for (const row of layer) {
        assert.equal(row.length, grid.length);
        assert.ok(row.every((v) => v === 0 || v === 1));
      }
    }
    assert.ok(open(grid, start) && open(grid, goal));
    const steps = route(stage);
    assert.ok(steps?.length);
    const game = new Game(stages);
    game.start(index);
    for (const d of steps) {
      assert.equal(game.won, false);
      game.move(d);
    }
    assert.ok(game.won && game.completed.has(index));
    assert.deepEqual(game.move(0), []);
    game.start(index);
    assert.equal(game.history.length, 0);
    assert.equal(game.won, false);
    assert.ok(game.completed.has(index));
  });
}

test("一段だけ登り、落下後も一手で戻れる", () => {
  const game = new Game(stages);
  assert.deepEqual(game.move(2), []);
  assert.equal(game.history.length, 0);
  assert.deepEqual(game.move(3), [
    [1, 1, 2],
    [0, 1, 2],
  ]);
  assert.deepEqual(game.move(1), [
    [1, 1, 2],
    [1, 0, 2],
  ]);
  game.undo();
  assert.deepEqual(game.position, [0, 1, 2]);
  game.start(1);
  assert.deepEqual(game.move(3), []); // ceiling blocks ascent
  assert.deepEqual(step(stages[1].grid, [0, 1, 0], 1), [[1, 1, 0]]);
  assert.deepEqual(step(stages[1].grid, [0, 2, 1], 0), [
    [0, 2, 0],
    [0, 1, 0],
  ]);
});

test("視点に応じて前後左右を変換する", () => {
  for (const [angle, expected] of [
    [0, 0],
    [90, 3],
    [-90, 1],
    [180, 2],
    [720, 0],
  ]) {
    assert.equal(directionAt(0, (angle * Math.PI) / 180), expected);
  }
});

test("通過したマスではなく、着地したマスでクリアを判定する", () => {
  const grid = Array.from({ length: 3 }, () =>
    Array.from({ length: 3 }, () => [0, 0, 0]),
  );
  grid[1][0][0] = 1;
  const game = new Game([{ grid, start: [0, 2, 0], goal: [1, 0, 0] }]);
  assert.deepEqual(game.move(1), [
    [1, 2, 0],
    [1, 1, 0],
    [1, 0, 0],
  ]);
  assert.ok(game.won);
});
