import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const v = (...coords) => new T.Vector3(...coords);
const paint = (color) => new T.MeshStandardMaterial({ color, roughness: 0.42 });
const lit = (color) => new T.MeshBasicMaterial({ color });
const box = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 2, r);

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function wire(parent, geometry, color, opacity) {
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  parent.add(lines);
  return lines;
}

// A radial pool of light anchors each marker to the cell below it.
function beacon(parent, color) {
  const disc = new T.CircleGeometry(0.48, 48);
  const tint = new T.Color(color);
  const colors = [];
  for (let i = 0; i < disc.attributes.position.count; i++) {
    colors.push(tint.r, tint.g, tint.b, i === 0 ? 0.95 : 0);
  }
  disc.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  const light = add(
    parent,
    disc,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    -0.471,
  );
  light.rotation.x = -Math.PI / 2;
}

function ring(parent, radius, color, height) {
  beacon(parent, color);
  const mesh = add(
    parent,
    new T.RingGeometry(radius - 0.04, radius, 56),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    0,
    height,
  );
  mesh.rotation.x = -Math.PI / 2;
}

// Ground rings, visor and pennant have their own unlit colors in deep tunnels.
function robot(parent) {
  const body = new T.Group();
  parent.add(body);
  const white = paint(0xf5fbff);
  const navy = paint(0x101a42);
  const cyan = lit(0x52fff2);
  ring(body, 0.39, 0x44ffea, -0.475);
  add(body, box(0.44, 0.33, 0.34, 0.1), white, 0, -0.175);
  add(body, box(0.64, 0.46, 0.49, 0.15), white, 0, 0.155);
  add(body, box(0.55, 0.29, 0.16, 0.075), navy, 0, 0.15, 0.187);
  for (const side of [-1, 1]) {
    add(body, box(0.068, 0.126, 0.045, 0.02), cyan, 0.119 * side, 0.16, 0.274);
    add(body, box(0.145, 0.235, 0.21, 0.067), white, 0.295 * side, -0.15);
    add(body, box(0.17, 0.133, 0.26, 0.055), navy, 0.126 * side, -0.38);
  }
  add(body, box(0.13, 0.065, 0.04, 0.02), cyan, 0, -0.15, 0.17);
  return body;
}

function flag(parent) {
  const goal = new T.Group();
  parent.add(goal);
  ring(goal, 0.4, 0xffce45, -0.475);
  add(
    goal,
    new T.CylinderGeometry(0.17, 0.23, 0.1, 32),
    paint(0xff9720),
    0,
    -0.435,
  );
  add(
    goal,
    new T.CylinderGeometry(0.028, 0.035, 0.84, 12),
    lit(0xfff2bd),
    -0.12,
    -0.015,
  );
  add(goal, new T.SphereGeometry(0.052, 12, 8), lit(0xffee8c), -0.12, 0.42);
  const fabric = new T.PlaneGeometry(0.58, 0.38, 18, 1);
  const pos = fabric.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / 0.58 + 0.5;
    pos.setXYZ(
      i,
      t * 0.58,
      pos.getY(i) * (1 - 0.48 * t) + 0.034 * Math.sin(t * 6),
      0.066 * Math.sin(t * 7),
    );
  }
  fabric.computeVertexNormals();
  const cloth = new T.MeshStandardMaterial({
    color: 0xffbb18,
    emissive: 0xf86900,
    emissiveIntensity: 0.58,
    side: T.DoubleSide,
  });
  add(goal, fabric, cloth, -0.12, 0.16);
  return goal;
}

function boundary(group, n) {
  const h = n / 2;
  const shell = new T.BoxGeometry(n, n, n);
  wire(group, new T.EdgesGeometry(shell), 0xaacfff, 0.7);
  add(
    group,
    shell,
    new T.MeshBasicMaterial({
      color: 0x689dff,
      transparent: true,
      opacity: 0.055,
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  const points = [];
  for (let i = 1; i < n; i++) {
    const k = i - h;
    for (const side of [-h, h]) {
      points.push(
        v(k, side, -h),
        v(k, side, h),
        v(-h, side, k),
        v(h, side, k),
        v(side, k, -h),
        v(side, k, h),
        v(side, -h, k),
        v(side, h, k),
        v(k, -h, side),
        v(k, h, side),
        v(-h, k, side),
        v(h, k, side),
      );
    }
  }
  wire(group, new T.BufferGeometry().setFromPoints(points), 0x9dcaff, 0.18);
  const node = new T.SphereGeometry((0.024 * n) / 3, 8, 6);
  const ice = lit(0xd5f5ff);
  for (const x of [-h, h])
    for (const y of [-h, h])
      for (const z of [-h, h]) add(group, node, ice, x, y, z);
  add(
    group,
    new T.BoxGeometry(n + 0.04, 0.055, n + 0.04),
    paint(0x243774),
    0,
    -h - 0.04,
  );
  const floor = new T.GridHelper(n, n, 0x799fff, 0x799fff);
  floor.position.y = -h - 0.009;
  group.add(floor);
}

function dispose(group) {
  const resources = new Set(group.userData.materials);
  group.traverse((o) => {
    if (o.geometry) resources.add(o.geometry);
    if (o.material) resources.add(o.material);
  });
  for (const resource of resources) resource.dispose();
  group.clear();
}

export function createView(canvas, onRotate) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 80);
  const world = new T.Group();
  scene.add(world, new T.HemisphereLight(0xe3ecff, 0x7562c9, 1.85));
  const key = new T.DirectionalLight(0xfffaff, 2.15);
  key.position.set(-3, 8, 4);
  const rim = new T.DirectionalLight(0x77cdff, 1.55);
  rim.position.set(2, 2, -6);
  scene.add(key, rim);
  let n, player, goal, center, blocks, yaw, pitch, animation;
  const ray = new T.Ray();
  const up = v(0, 1, 0);
  const offset = (p) => v(...p).subScalar(center);

  function paintScene() {
    const direction = v().setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw);
    camera.position.copy(direction).multiplyScalar(18);
    camera.lookAt(0, 0, 0);
    player.quaternion.setFromAxisAngle(up, yaw);
    goal.quaternion.copy(player.quaternion);
    // Look through intervening walls without removing the floor under either piece.
    ray.direction.copy(direction);
    for (const block of blocks) {
      const inWay = [player, goal].some((piece) => {
        ray.origin.copy(piece.position);
        return ray.intersectsBox(block.bounds);
      });
      block.mesh.material = inWay ? block.ghost : block.solid;
      block.outline.material.opacity = inWay ? 0.19 : 0.45;
    }
    renderer.render(scene, camera);
  }

  function resize() {
    if (!n) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const span = (n * 1.84) / Math.min(w, h);
    camera.left = (-w * span) / 2;
    camera.right = (w * span) / 2;
    camera.top = (h * span) / 2;
    camera.bottom = (-h * span) / 2;
    camera.updateProjectionMatrix();
    paintScene();
  }

  function initialAngles() {
    yaw = 0.49;
    pitch = 0.47;
  }

  function home() {
    initialAngles();
    paintScene();
    onRotate(yaw);
  }

  function load(stage) {
    cancelAnimationFrame(animation);
    dispose(world);
    n = stage.grid.length;
    center = (n - 1) / 2;
    blocks = [];
    boundary(world, n);
    const tile = box(0.965, 0.965, 0.965, 0.055);
    // Darker lower edges give each cell depth without a shadow-map pass.
    const shades = [];
    for (let i = 0; i < tile.attributes.position.count; i++) {
      const t = tile.attributes.position.getY(i) + 0.5;
      shades.push(0.4 + 0.6 * t, 0.48 + 0.52 * t, 0.78 + 0.22 * t);
    }
    tile.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
    const edges = new T.EdgesGeometry(new T.BoxGeometry(0.916, 0.916, 0.916));
    const ghost = new T.MeshBasicMaterial({
      color: 0x8badff,
      opacity: 0.085,
      transparent: true,
      depthWrite: false,
    });
    const solids = [0x6a93ff, 0x847bea, 0x708dfa, 0x856bea, 0x7297e9].map(
      (color) =>
        new T.MeshStandardMaterial({
          color,
          vertexColors: true,
          roughness: 0.44,
        }),
    );
    for (let y = 0; y < n; y++)
      for (let z = 0; z < n; z++)
        for (let x = 0; x < n; x++) {
          if (!stage.grid[y][z][x]) continue;
          const solid = solids[y % solids.length];
          const mesh = add(
            world,
            tile,
            solid,
            x - center,
            y - center,
            z - center,
          );
          const outline = wire(mesh, edges, 0xb4ccff, 0.42);
          const bounds = new T.Box3().setFromCenterAndSize(
            mesh.position,
            v(1.34, 1.34, 1.34),
          );
          blocks.push({ mesh, outline, bounds, solid, ghost });
        }
    // Include shared materials in disposal even when every block is solid.
    world.userData.materials = [ghost, ...solids];
    player = robot(world);
    goal = flag(world);
    player.position.copy(offset(stage.start));
    goal.position.copy(offset(stage.goal));
    initialAngles();
    resize();
    onRotate(yaw);
  }

  function move(path, done) {
    const points = [player.position.clone(), ...path.map(offset)];
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 125;
    const start = performance.now();
    function tick(time) {
      const t = duration ? Math.max(0, (time - start) / duration) : path.length;
      if (t >= path.length) {
        player.position.copy(points.at(-1));
        paintScene();
        done();
        return;
      }
      const i = Math.floor(t),
        f = t - i;
      player.position.lerpVectors(
        points[i],
        points[i + 1],
        f * f * (3 - 2 * f),
      );
      paintScene();
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function rotate(dx, dy) {
    yaw += dx;
    pitch = T.MathUtils.clamp(pitch + dy, 0.08, 1.48);
    paintScene();
    onRotate(yaw);
  }
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag?.pointerId) return;
    rotate(
      (drag.clientX - e.clientX) * 0.012,
      (e.clientY - drag.clientY) * 0.009,
    );
    drag = e;
  };
  canvas.onlostpointercapture = (e) => {
    if (drag?.pointerId === e.pointerId) drag = null;
  };
  new ResizeObserver(resize).observe(canvas);
  return {
    load,
    move,
    home,
    rotate,
    place(position) {
      cancelAnimationFrame(animation);
      player.position.copy(offset(position));
      paintScene();
    },
  };
}
