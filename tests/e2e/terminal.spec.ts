import { expect, test, type Page } from '@playwright/test';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function bootToLevel(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() =>
    Boolean((window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__?.isBooted),
  );
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__?: { scene: { getScenes: (a: boolean) => Array<{ scene: { key: string } }> } };
      }
    ).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((s) => s.scene.key);
  });
}

test('E opens terminal without typing e, and pauses Game', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.press('e');
  await page.waitForTimeout(200);

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Terminal');
  const paused = await page.evaluate(() =>
    (
      window as { __DECODIFY__: { scene: { isPaused: (k: string) => boolean } } }
    ).__DECODIFY__.scene.isPaused('Game'),
  );
  expect(paused).toBe(true);

  const value = await page.locator('input[aria-label="Hack command"]').inputValue();
  expect(value).toBe('');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('typing rpm space does not restart or pause', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(150);

  const input = page.locator('input[aria-label="Hack command"]');
  await input.type('rpm ');
  await page.waitForTimeout(100);

  const scenes = await activeScenes(page);
  expect(scenes).not.toContain('Pause');
  expect(scenes).toContain('Terminal');
  expect(await input.inputValue()).toBe('rpm ');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('build a floor Enter runs bridge and closes terminal', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(150);

  const input = page.locator('input[aria-label="Hack command"]');
  await input.type('build a floor');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);

  const state = await page.evaluate(() => {
    const game = (
      window as {
        __DECODIFY__: {
          scene: {
            isActive: (k: string) => boolean;
            isPaused: (k: string) => boolean;
            getScene: (k: string) => any;
          };
        };
      }
    ).__DECODIFY__;
    return {
      terminal: game.scene.isActive('Terminal'),
      gamePaused: game.scene.isPaused('Game'),
      bridge: game.scene.getScene('Game').hack.system.isActive('bridge'),
    };
  });
  expect(state.terminal).toBe(false);
  expect(state.gamePaused).toBe(false);
  expect(state.bridge).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('live preview highlights BRIDGE while typing', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(150);

  await page.locator('input[aria-label="Hack command"]').type('build a fl');
  await page.waitForTimeout(100);

  const highlighted = await page.evaluate(() => {
    const term = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Terminal');
    return term?.previewOp ?? null;
  });
  expect(highlighted).toBe('bridge');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('E then 1 activates freeze', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(150);
  await page.keyboard.press('1');
  await page.waitForTimeout(300);

  const freeze = await page.evaluate(() => {
    const game = (window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } })
      .__DECODIFY__;
    return game.scene.getScene('Game').hack.system.isActive('freeze');
  });
  expect(freeze).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('releasing movement while terminal open does not stick', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('d');
  await page.waitForTimeout(100);
  await page.keyboard.press('e');
  await page.waitForTimeout(100);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  const vx = await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    return scene.player.body.velocity.x as number;
  });
  expect(Math.abs(vx)).toBeLessThan(1);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('Esc closes terminal without opening Pause', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  const scenes = await activeScenes(page);
  expect(scenes).not.toContain('Terminal');
  expect(scenes).not.toContain('Pause');
  expect(scenes).toContain('Game');
  expect(errors, errors.join('\n')).toEqual([]);
});
