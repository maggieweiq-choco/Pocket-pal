// Grid pathfinding for click-to-move.
// Breadth-first search on the room's tile grid: simple, and plenty fast for 20 x 11 tiles.

export type Tile = [col: number, row: number];

export class WalkGrid {
  private blocked: boolean[][];

  constructor(public readonly cols: number, public readonly rows: number) {
    this.blocked = Array.from({ length: rows }, () => Array(cols).fill(false));
  }

  block(col: number, row: number): void {
    if (this.inside(col, row)) this.blocked[row][col] = true;
  }

  inside(col: number, row: number): boolean {
    return col >= 0 && row >= 0 && col < this.cols && row < this.rows;
  }

  isWalkable(col: number, row: number): boolean {
    return this.inside(col, row) && !this.blocked[row][col];
  }

  /**
   * Shortest 4-direction path from start to goal (both included).
   * Returns null when the goal can't be reached.
   */
  findPath(start: Tile, goal: Tile): Tile[] | null {
    if (!this.isWalkable(goal[0], goal[1])) return null;
    const key = (c: number, r: number) => r * this.cols + c;
    const cameFrom = new Map<number, number>();
    const startKey = key(start[0], start[1]);
    const goalKey = key(goal[0], goal[1]);
    cameFrom.set(startKey, -1);
    const queue: Tile[] = [start];
    const dirs: Tile[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length) {
      const [c, r] = queue.shift()!;
      if (key(c, r) === goalKey) break;
      for (const [dc, dr] of dirs) {
        const nc = c + dc;
        const nr = r + dr;
        const nk = key(nc, nr);
        if (!this.isWalkable(nc, nr) || cameFrom.has(nk)) continue;
        cameFrom.set(nk, key(c, r));
        queue.push([nc, nr]);
      }
    }
    if (!cameFrom.has(goalKey)) return null;

    const path: Tile[] = [];
    for (let k = goalKey; k !== -1; k = cameFrom.get(k)!) {
      path.unshift([k % this.cols, Math.floor(k / this.cols)]);
    }
    return path;
  }
}
