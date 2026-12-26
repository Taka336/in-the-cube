import { same, step } from "./rules.js";

export class Game {
  constructor(stages) {
    this.stages = stages;
    this.completed = new Set();
    this.start(0);
  }

  start(index) {
    this.index = index;
    this.stage = this.stages[index];
    this.position = this.stage.start;
    this.history = [];
    this.won = false;
  }

  move(direction) {
    if (this.won) return [];
    const path = step(this.stage.grid, this.position, direction);
    if (path.length) {
      this.history.push(this.position);
      this.position = path.at(-1);
      this.won = same(this.position, this.stage.goal);
      if (this.won) this.completed.add(this.index);
    }
    return path;
  }

  undo() {
    if (this.history.length && !this.won) this.position = this.history.pop();
  }
}
