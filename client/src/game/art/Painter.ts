// A tiny pixel-art "brush" used to draw placeholder sprites in code.
// Every call works in whole pixels so the art stays crisp when zoomed.

export class Painter {
  constructor(private ctx: CanvasRenderingContext2D) {
    ctx.imageSmoothingEnabled = false;
  }

  /** Filled rectangle. */
  rect(x: number, y: number, w: number, h: number, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
    return this;
  }

  /** One pixel. */
  px(x: number, y: number, color: string): this {
    return this.rect(x, y, 1, 1, color);
  }

  /** Many single pixels of one color: [[x, y], ...]. */
  pxs(points: Array<[number, number]>, color: string): this {
    for (const [x, y] of points) this.px(x, y, color);
    return this;
  }

  /** Filled rectangle with a 1px outline. */
  box(x: number, y: number, w: number, h: number, fill: string, outline: string): this {
    this.rect(x, y, w, h, outline);
    if (w > 2 && h > 2) this.rect(x + 1, y + 1, w - 2, h - 2, fill);
    return this;
  }

  /** Same as box() but with the 4 corner pixels cut off (looks rounder). */
  roundBox(x: number, y: number, w: number, h: number, fill: string, outline: string): this {
    this.box(x, y, w, h, fill, outline);
    this.ctx.clearRect(x, y, 1, 1);
    this.ctx.clearRect(x + w - 1, y, 1, 1);
    this.ctx.clearRect(x, y + h - 1, 1, 1);
    this.ctx.clearRect(x + w - 1, y + h - 1, 1, 1);
    return this;
  }

  /** Filled pixel circle (or ellipse when rx != ry). */
  disc(cx: number, cy: number, rx: number, color: string, ry = rx): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(x, y, color);
      }
    }
    return this;
  }

  /**
   * Draw from a text map. Each character is one pixel;
   * '.' is transparent and other characters are looked up in `palette`.
   */
  map(rows: string[], palette: Record<string, string>, ox = 0, oy = 0): this {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === '.' || ch === ' ') return;
        const color = palette[ch];
        if (!color) throw new Error(`Painter.map: no color for "${ch}"`);
        this.px(ox + x, oy + y, color);
      });
    });
    return this;
  }

  /** Semi-transparent drawing (0..1) for the callback's duration. */
  alpha(a: number, draw: () => void): this {
    const prev = this.ctx.globalAlpha;
    this.ctx.globalAlpha = a;
    draw();
    this.ctx.globalAlpha = prev;
    return this;
  }
}
