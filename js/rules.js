// Coordinates are [x, y, z]. Layers run bottom to top, rows back to front.
export const directions = [
  [0, 0, -1],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
];

export function directionAt(key, yaw) {
  const quarter = Math.round(yaw / (Math.PI / 2));
  return (((key - quarter) % 4) + 4) % 4;
}

export function open(grid, [x, y, z]) {
  return grid[y]?.[z]?.[x] === 0;
}

export function same(a, b) {
  return a.every((v, i) => v === b[i]);
}

// Return the waypoints so that rendering never has to decide collisions.
export function step(grid, [x, y, z], direction) {
  const [dx, , dz] = directions[direction];
  const path = [];
  if (!open(grid, [x + dx, y, z + dz])) {
    if (!open(grid, [x, y + 1, z]) || !open(grid, [x + dx, y + 1, z + dz]))
      return [];
    path.push([x, ++y, z]);
  }
  x += dx;
  z += dz;
  path.push([x, y, z]);
  while (open(grid, [x, y - 1, z])) path.push([x, --y, z]);
  return path;
}
