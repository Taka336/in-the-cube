import { stages } from "./js/levels.js";
import { Game } from "./js/game.js";
import { step, directionAt } from "./js/rules.js";
import { createView } from "./js/view.js";

const $ = (selector) => document.querySelector(selector);
const game = new Game(stages);
const digits = (n) => String(n).padStart(2, "0");
const panel = $("#panel");
const arrows = [...document.querySelectorAll("[data-dir]")];
let yaw = 0;
let moving = false;
let timer;
let view;
try {
  view = createView($("canvas"), (angle) => {
    yaw = angle;
    update();
  });
} catch (error) {
  $("#notice").textContent = "WebGL 2 対応のブラウザで開いてください";
  throw error;
}

// Original navigation order, with depth increasing from front to back.
function updateMap() {
  const map = $("#map");
  const n = game.stage.grid.length;
  const coordinates = ([x, y, z]) => [y, n - 1 - z, x];
  const here = coordinates(game.position);
  const goal = coordinates(game.stage.goal);
  const axes = ["高さ", "奥行", "左右"];
  map.style.gridTemplateColumns = `auto repeat(${n}, 1fr)`;
  map.replaceChildren();
  const descriptions = axes.map((axis, i) => {
    const label = document.createElement("span");
    label.textContent = axis;
    map.append(label);
    for (let j = 0; j < n; j++) {
      const cell = document.createElement("div");
      if (j === here[i]) cell.classList.add("here");
      if (j === goal[i]) cell.innerHTML = '<svg><use href="#flag" /></svg>';
      map.append(cell);
    }
    return `${axis}は現在地${here[i] + 1}、旗${goal[i] + 1}`;
  });
  map.setAttribute("aria-label", descriptions.join("。"));
}

function update() {
  $("#number").textContent = digits(game.index + 1);
  $("#count").textContent = digits(game.history.length);
  $("#undo").disabled = !game.history.length || game.won;
  for (const button of arrows) {
    const dir = directionAt(Number(button.dataset.dir), yaw);
    button.dataset.open = String(
      step(game.stage.grid, game.position, dir).length > 0,
    );
  }
}

function start(index) {
  panel.close();
  moving = false;
  $("#notice").textContent = "";
  game.start(index);
  updateMap();
  view.load(game.stage);
}

function show(section, tag, title) {
  for (const item of panel.querySelectorAll("section"))
    item.hidden = item.id !== section;
  $("#tag").textContent = tag;
  $("#heading").textContent = title;
  $("#close").hidden = section === "result";
  if (!panel.open) panel.showModal();
  $("#" + section + " button").focus();
}

function menu() {
  if (moving) return;
  const list = $("#list");
  list.replaceChildren();
  stages.forEach(({ grid }, index) => {
    const button = document.createElement("button");
    button.setAttribute("aria-current", index === game.index);
    button.textContent = "STAGE " + digits(index + 1);
    const detail = document.createElement("span");
    detail.textContent =
      (game.completed.has(index) ? "✓  " : "") +
      grid.length +
      " × " +
      grid.length +
      " × " +
      grid.length;
    button.append(detail);
    button.onclick = () => start(index);
    list.append(button);
  });
  show("list", "IN THE CUBE", "ステージ選択");
  list.children[game.index].focus();
}

function finish() {
  const all = game.completed.size === stages.length;
  const last = game.index === stages.length - 1;
  $("#score").textContent =
    "ステージ " +
    digits(game.index + 1) +
    " を " +
    game.history.length +
    " 手でクリア！";
  $("#next").textContent = last
    ? all
      ? "最初のステージへ"
      : "未クリアのステージへ"
    : "次のステージへ";
  $("#next").onclick = () =>
    start(
      last
        ? all
          ? 0
          : stages.findIndex((_, i) => !game.completed.has(i))
        : game.index + 1,
    );
  show(
    "result",
    all ? "ALL CLEAR" : "STAGE CLEAR",
    all ? "全ステージクリア！" : "旗に到着！",
  );
}

function move(input) {
  if (moving || game.won || panel.open) return;
  const path = game.move(directionAt(input, yaw));
  clearTimeout(timer);
  $("#notice").textContent = "";
  if (!path.length) {
    $("#notice").textContent = "この方向には進めません";
    timer = setTimeout(() => ($("#notice").textContent = ""), 950);
    return;
  }
  moving = true;
  updateMap();
  update();
  view.move(path, () => {
    moving = false;
    if (game.won) finish();
  });
}

function undo() {
  if (moving || game.won) return;
  game.undo();
  updateMap();
  view.place(game.position);
  update();
}

function closePanel() {
  if (game.won) finish();
  else panel.close();
}

function guide() {
  if (!moving) show("guide", "HOW TO PLAY", "遊び方");
}

// Touch immediately after an orbit gesture can suppress a synthesized click.
for (const button of arrows) {
  const input = Number(button.dataset.dir);
  button.onpointerdown = (event) => {
    if (event.pointerType === "touch" && event.isPrimary) move(input);
  };
  button.onclick = (event) => {
    if (event.pointerType !== "touch") move(input);
  };
}
$("#stages").onclick = menu;
$("#choose").onclick = menu;
$("#retry").onclick = $("#again").onclick = () => start(game.index);
$("#home").onclick = view.home;
$("#undo").onclick = undo;
$("#instructions").onclick = guide;
$("#play").onclick = $("#close").onclick = closePanel;
panel.oncancel = (e) => {
  e.preventDefault();
  closePanel();
};

const keys = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const d = keys.indexOf(event.key);
  if (panel.open) {
    if (d !== -1 && !$("#list").hidden) {
      event.preventDefault();
      const choices = [...$("#list").children];
      const delta = d === 0 || d === 3 ? -1 : 1;
      choices[
        (choices.indexOf(document.activeElement) + delta + choices.length) %
          choices.length
      ].focus();
    }
    return;
  }
  if (d !== -1) {
    event.preventDefault();
    move(d);
    return;
  }
  switch (event.key.toLowerCase()) {
    case "r":
      start(game.index);
      break;
    case "z":
      undo();
      break;
    case "q":
      view.rotate(-Math.PI / 2, 0);
      break;
    case "e":
      view.rotate(Math.PI / 2, 0);
      break;
    case "escape":
      event.preventDefault();
      menu();
      break;
    case "?":
      guide();
      break;
  }
});
start(0);
