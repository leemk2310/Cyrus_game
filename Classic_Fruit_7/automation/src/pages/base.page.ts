import type { Locator, Page } from '@playwright/test';

export interface RelativePoint {
  /** Horizontal position as a fraction of the game canvas width (0..1). */
  fx: number;
  /** Vertical position as a fraction of the game canvas height (0..1). */
  fy: number;
}

export interface RelativeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The game is rendered by PixiJS in a single <canvas>. Canvas controls have no DOM nodes,
 * so they are addressed by positions relative to the canvas, which keeps the same aspect
 * ratio (810:1440) on mobile and desktop.
 */
export class BasePage {
  readonly canvas: Locator;

  constructor(readonly page: Page) {
    this.canvas = page.locator('#game-container canvas');
  }

  async tap(point: RelativePoint): Promise<void> {
    const box = await this.canvasBox();
    await this.page.mouse.click(box.x + box.width * point.fx, box.y + box.height * point.fy);
  }

  /** Average luminance (0..255) of a 3x3 px area of the rendered page at a canvas-relative point. */
  async luminanceAt(point: RelativePoint): Promise<number> {
    const { r, g, b } = await this.colorAt(point);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  /** Average RGB of a 3x3 px area of the rendered page at a canvas-relative point. */
  async colorAt(point: RelativePoint): Promise<{ r: number; g: number; b: number }> {
    const box = await this.canvasBox();
    const shot = await this.page.screenshot({
      clip: { x: box.x + box.width * point.fx - 1, y: box.y + box.height * point.fy - 1, width: 3, height: 3 },
      scale: 'css',
    });
    return this.page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const sum = { r: 0, g: 0, b: 0 };
      for (let i = 0; i < d.length; i += 4) {
        sum.r += d[i];
        sum.g += d[i + 1];
        sum.b += d[i + 2];
      }
      const n = d.length / 4;
      return { r: sum.r / n, g: sum.g / n, b: sum.b / n };
    }, shot.toString('base64'));
  }

  /** Absolute clip rectangle (page px) for a canvas-relative region, used by visual assertions. */
  async clipOf(region: RelativeRect): Promise<RelativeRect> {
    const box = await this.canvasBox();
    return {
      x: box.x + box.width * region.x,
      y: box.y + box.height * region.y,
      width: box.width * region.width,
      height: box.height * region.height,
    };
  }

  private async canvasBox() {
    const box = await this.canvas.boundingBox();
    if (!box) throw new Error('Game canvas is not visible');
    return box;
  }
}
