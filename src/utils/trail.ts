interface Point {
  timeMs: number;
  x: number;
  y: number;
}

/** Phaser-free delayed path buffer used by the Tracer. */
export class Trail {
  private points: Point[] = [];

  constructor(private delayMs: number) {}

  push(timeMs: number, x: number, y: number): void {
    this.points.push({ timeMs, x, y });
    const cutoff = timeMs - this.delayMs - 500;
    while (this.points.length > 0 && this.points[0]!.timeMs < cutoff) {
      this.points.shift();
    }
  }

  sample(timeMs: number): { x: number; y: number } | null {
    const target = timeMs - this.delayMs;
    let latest: Point | null = null;
    for (const point of this.points) {
      if (point.timeMs <= target) latest = point;
      else break;
    }
    return latest ? { x: latest.x, y: latest.y } : null;
  }

  clear(): void {
    this.points = [];
  }
}
