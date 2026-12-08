import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: {
          scene: { getScenes: (active: boolean) => Array<{ scene: { key: string } }> };
        };
      }
    ).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene) => scene.scene.key);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function bootToLevelSelect(page: Page): Promise<void> {
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToLevelSelect(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

test('U then Right+Enter starts 1-2', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  await page.keyboard.press('U');
  await page.waitForTimeout(500);

  const cardCount = await page.evaluate(() => {
    const game = (
      window as { __DECODIFY__?: { scene: { getScene: (key: string) => { cards?: unknown[] } } } }
    ).__DECODIFY__;
    return game?.scene.getScene('LevelSelect')?.cards?.length ?? -1;
  });
  expect(cardCount).toBe(5);

  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const levelId = await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: { scene: { getScene: (key: string) => { levelDef?: { id: string } } } };
      }
    ).__DECODIFY__;
    return game?.scene.getScene('Game')?.levelDef?.id ?? null;
  });
  expect(levelId).toBe('1-2');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Level Select stays correct after three visits', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToTitle(page);

  const counts: number[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    expect(await activeScenes(page)).toContain('LevelSelect');
    counts.push(
      await page.evaluate(() => {
        const game = (
          window as {
            __DECODIFY__?: { scene: { getScene: (key: string) => { cards?: unknown[] } } };
          }
        ).__DECODIFY__;
        return game?.scene.getScene('LevelSelect')?.cards?.length ?? -1;
      }),
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect(await activeScenes(page)).toContain('Title');
  }

  expect(new Set(counts).size).toBe(1);
  expect(counts[0]).toBeGreaterThan(0);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('D then Z starts the second level after U', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  await page.keyboard.press('U');
  await page.waitForTimeout(500);
  await page.keyboard.press('d');
  await page.waitForTimeout(100);
  await page.keyboard.press('z');
  await page.waitForTimeout(700);

  const levelId = await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: { scene: { getScene: (key: string) => { levelDef?: { id: string } } } };
      }
    ).__DECODIFY__;
    return game?.scene.getScene('Game')?.levelDef?.id ?? null;
  });
  expect(levelId).toBe('1-2');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('spring launches without holding jump', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const rise = await page.evaluate(async () => {
    const game = (
      window as {
        __DECODIFY__?: {
          scene: {
            getScene: (key: string) => {
              player: {
                body: {
                  reset: (x: number, y: number) => void;
                  setVelocityY: (v: number) => void;
                  velocity: { y: number };
                };
                y: number;
              };
              groups: { springs: { getChildren: () => Array<{ x: number; y: number }> } };
            };
          };
        };
      }
    ).__DECODIFY__;
    const scene = game!.scene.getScene('Game');
    const spring = scene.groups.springs.getChildren()[0];
    const startY = spring.y - 40;
    scene.player.body.reset(spring.x, startY);
    scene.player.body.setVelocityY(120);
    const peak = { y: startY };
    await new Promise<void>((resolve) => {
      // Watch until the hero falls again, not for a fixed time: a busy machine
      // runs the game slower than the wall clock.
      const start = performance.now();
      let launched = false;
      const tick = () => {
        peak.y = Math.min(peak.y, scene.player.y);
        const vy = scene.player.body.velocity.y;
        if (vy < -100) launched = true;
        if ((launched && vy > 0) || performance.now() - start > 10_000) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    return startY - peak.y;
  });

  expect(rise).toBeGreaterThan(200);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Down drops through a one-way platform', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  // Place above the 1-1 platform (tile 28, row 12), wait to land, then hold Down
  await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: {
          scene: {
            getScene: (key: string) => {
              player: { body: { reset: (x: number, y: number) => void } };
              level: { tileToWorld: (x: number, y: number) => { x: number; y: number } };
            };
          };
        };
      }
    ).__DECODIFY__;
    const scene = game!.scene.getScene('Game');
    const pos = scene.level.tileToWorld(28, 12);
    scene.player.body.reset(pos.x, pos.y - 48);
  });

  await page.waitForTimeout(500);
  const beforeY = await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: { scene: { getScene: (key: string) => { player: { y: number } } } };
      }
    ).__DECODIFY__;
    return game!.scene.getScene('Game').player.y;
  });

  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(600);
  await page.keyboard.up('ArrowDown');

  const afterY = await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: { scene: { getScene: (key: string) => { player: { y: number } } } };
      }
    ).__DECODIFY__;
    return game!.scene.getScene('Game').player.y;
  });

  expect(afterY - beforeY).toBeGreaterThan(40);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('R does not farm coins', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const game = (
        window as {
          __DECODIFY__?: {
            scene: {
              getScene: (key: string) => {
                player: { body: { reset: (x: number, y: number) => void } };
                groups: {
                  coins: { getChildren: () => Array<{ x: number; y: number; active: boolean }> };
                };
              };
            };
          };
        }
      ).__DECODIFY__;
      const scene = game!.scene.getScene('Game');
      const coin = scene.groups.coins.getChildren().find((c) => c.active);
      if (coin) scene.player.body.reset(coin.x, coin.y);
    });
    await page.waitForTimeout(250);
    await page.keyboard.press('r');
    await page.waitForTimeout(700);
  }

  const hudCoins = await page.evaluate(() => {
    const scene = (
      window as {
        __DECODIFY__: {
          scene: { getScene: (k: string) => { children: { list: Array<{ text?: string }> } } };
        };
      }
    ).__DECODIFY__.scene.getScene('Hud');
    const texts = scene.children.list.filter((obj) => typeof obj.text === 'string') as Array<{
      text: string;
    }>;
    const coinLabel = texts.find((t) => /^\d+$/.test(t.text));
    return coinLabel?.text ?? 'missing';
  });

  expect(hudCoins).toBe('0');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('R during the final death does not revive', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const scene = (
        window as {
          __DECODIFY__: {
            scene: { getScene: (key: string) => { killPlayer: (cause: string) => void } };
          };
        }
      ).__DECODIFY__.scene.getScene('Game');
      scene.killPlayer('pit');
    });
    if (i === 2) break;
    // A kill during the respawn is ignored, so wait for the new hero.
    await page.waitForFunction(
      (lives) => {
        const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
        const scene = game.scene.getScene('Game');
        const hearts = game.scene.getScene('Hud').livesText?.text ?? '';
        return !scene.dying && !scene.player.dead && hearts.split('♥').length - 1 === lives;
      },
      2 - i,
      { timeout: 10_000 },
    );
    await page.waitForTimeout(100);
  }

  await page.keyboard.press('r');
  await page.waitForFunction(
    () =>
      (
        window as { __DECODIFY__?: { scene: { isActive: (k: string) => boolean } } }
      ).__DECODIFY__?.scene.isActive('Result'),
    null,
    { timeout: 10_000 },
  );

  expect(errors, errors.join('\n')).toEqual([]);
});
