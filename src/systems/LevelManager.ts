import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { tileKeysFor } from '@/config/theme';
import { createEntity } from '@/core/Registry';
import { TEX } from '@/core/textures';
import { levelHeight, levelWidth, kindForChar } from '@/data/legend';
import { Spring } from '@/entities/Spring';
import { Spikes } from '@/entities/Spikes';
import { tileCenter } from '@/utils/math';
import type { GameScene } from '@/scenes/GameScene';
import type { Goal } from '@/entities/Goal';
import { gameState } from '@/systems/GameState';
import type { LevelDef, TileKind } from '@/types';

/**
 * Turns a level definition into a playable world.
 *
 * Responsibilities:
 *  - draw tiles
 *  - build *merged* static bodies for solid and one-way runs
 *  - place objects through the entity registry
 *  - answer `isSolidAt()` for enemies and other systems
 *
 * It knows nothing about the player, HUD, or scoring.
 */
export class LevelManager {
  readonly tileSize: number;
  readonly widthTiles: number;
  readonly heightTiles: number;
  readonly widthPx: number;
  readonly heightPx: number;

  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  readonly oneways: Phaser.Physics.Arcade.StaticGroup;

  goal?: Goal;

  private solidGrid = new Set<string>();
  private spawned: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: GameScene,
    private def: LevelDef,
  ) {
    this.tileSize = def.tileSize ?? GAME.TILE_SIZE;
    this.widthTiles = levelWidth(def);
    this.heightTiles = levelHeight(def);
    this.widthPx = this.widthTiles * this.tileSize;
    this.heightPx = this.heightTiles * this.tileSize;

    this.solids = scene.physics.add.staticGroup();
    this.oneways = scene.physics.add.staticGroup();
  }

  build(): void {
    this.buildTiles();
    this.shadePits();
    this.buildBodies();
    this.spawnObjects();

    // Walls at both ends of the map only: pits and tall jumps stay open.
    this.scene.physics.world.setBounds(0, 0, this.widthPx, this.heightPx, true, true, false, false);
  }

  /** Tile coordinates -> centre of that tile, in pixels. */
  tileToWorld(tx: number, ty: number): { x: number; y: number } {
    return { x: tileCenter(tx, this.tileSize), y: tileCenter(ty, this.tileSize) };
  }

  /** Is the tile under this world position solid? Used for ledge detection. */
  isSolidAt(px: number, py: number): boolean {
    const col = Math.floor(px / this.tileSize);
    const row = Math.floor(py / this.tileSize);
    return this.solidGrid.has(`${col},${row}`);
  }

  private kindAt(x: number, y: number): TileKind | null {
    const row = this.def.map[y];
    if (!row) return null;
    const char = row[x] ?? '.';
    return kindForChar(this.def, char);
  }

  private buildTiles(): void {
    for (let y = 0; y < this.heightTiles; y++) {
      for (let x = 0; x < this.widthTiles; x++) {
        const kind = this.kindAt(x, y);
        if (!kind) continue;

        const px = tileCenter(x, this.tileSize);
        const py = tileCenter(y, this.tileSize);

        switch (kind) {
          case 'solid': {
            this.solidGrid.add(`${x},${y}`);
            const exposedTop = this.kindAt(x, y - 1) !== 'solid';
            const tiles = tileKeysFor(this.def.theme);
            this.scene.add.image(px, py, exposedTop ? tiles.top : tiles.body).setDepth(DEPTH.tiles);
            break;
          }
          case 'oneway':
            this.scene.add.image(px, py, TEX.tileOneway).setDepth(DEPTH.oneway);
            break;
          case 'spike':
            this.spawned.push(new Spikes(this.scene, px, py));
            break;
          case 'spring':
            this.spawned.push(new Spring(this.scene, px, py));
            break;
        }
      }
    }
  }

  /** Darken gaps in the floor, so they never look like ground behind the tiles. */
  private shadePits(): void {
    const bottom = this.heightTiles - 1;
    const surface = (x: number): number => {
      let y = bottom;
      while (y > 0 && this.kindAt(x, y - 1) === 'solid') y -= 1;
      return y;
    };

    for (let x = 0; x < this.widthTiles; x++) {
      if (this.kindAt(x, bottom) === 'solid') continue;
      const start = x;
      while (x + 1 < this.widthTiles && this.kindAt(x + 1, bottom) !== 'solid') x += 1;
      // Start at the lower edge of the pit, so shade never floats above ground.
      const edges = [start - 1, x + 1].filter((c) => c >= 0 && c < this.widthTiles).map(surface);
      const top = (edges.length > 0 ? Math.max(...edges) : bottom) * this.tileSize;
      this.scene.add
        .image(start * this.tileSize, top, TEX.pit)
        .setOrigin(0)
        .setDisplaySize((x - start + 1) * this.tileSize, Math.max(this.heightPx, GAME.HEIGHT) - top)
        .setDepth(DEPTH.tiles - 1);
    }
  }

  /**
   * One body per contiguous run of tiles, not one per tile. Fewer bodies means
   * fewer collision checks and no "catching" on seams between tiles.
   *
   * Solid runs with the same columns in consecutive rows become one tall body.
   * Otherwise a hero pushing against a wall while rising bumps their head on
   * the seam between two rows, and tall walls cannot be climbed.
   */
  private buildBodies(): void {
    let open: Array<{ start: number; end: number; top: number }> = [];

    for (let y = 0; y <= this.heightTiles; y++) {
      const runs = this.runsInRow(y, 'solid');
      const next: typeof open = [];
      for (const run of runs) {
        const above = open.find((r) => r.start === run.start && r.end === run.end);
        next.push({ ...run, top: above?.top ?? y });
      }
      for (const run of open) {
        const continues = runs.some((r) => r.start === run.start && r.end === run.end);
        if (!continues) this.solids.add(this.makeBody(run.start, run.end, run.top, y));
      }
      open = next;

      for (const run of this.runsInRow(y, 'oneway')) {
        const rect = this.makeBody(run.start, run.end, y, y + 1);
        // Only the top face collides: jump up through it, stand on top.
        const body = rect.body as Phaser.Physics.Arcade.StaticBody;
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
        this.oneways.add(rect);
      }
    }
  }

  /** Contiguous columns of one tile kind; `end` is exclusive. */
  private runsInRow(y: number, kind: TileKind): Array<{ start: number; end: number }> {
    const runs: Array<{ start: number; end: number }> = [];
    let start = -1;
    for (let x = 0; x <= this.widthTiles; x++) {
      const matches = x < this.widthTiles && this.kindAt(x, y) === kind;
      if (matches && start < 0) start = x;
      if (!matches && start >= 0) {
        runs.push({ start, end: x });
        start = -1;
      }
    }
    return runs;
  }

  /** Static body covering columns [x0, x1) and rows [y0, y1). */
  private makeBody(x0: number, x1: number, y0: number, y1: number): Phaser.GameObjects.Rectangle {
    const width = (x1 - x0) * this.tileSize;
    const height = (y1 - y0) * this.tileSize;
    const cx = x0 * this.tileSize + width / 2;
    const cy = y0 * this.tileSize + height / 2;
    const rect = this.scene.add.rectangle(cx, cy, width, height, 0x000000, 0);
    this.scene.physics.add.existing(rect, true);
    return rect;
  }

  private spawnObjects(): void {
    const objects = this.def.objects ?? [];
    for (let i = 0; i < objects.length; i++) {
      const spec = objects[i]!;
      const keepConsumed = spec.type === 'checkpoint';
      if (gameState.isConsumed(i) && !keepConsumed) continue;

      const world = {
        ...spec,
        x: tileCenter(spec.x, this.tileSize),
        y: tileCenter(spec.y, this.tileSize),
        specIndex: i,
      };

      const object = createEntity(this.scene, world);
      if (!object) continue;
      object.setData('specIndex', i);
      this.spawned.push(object);

      if (spec.type === 'goal') this.goal = object as Goal;
    }
  }
}
