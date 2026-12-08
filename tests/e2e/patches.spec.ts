import { expect, test, type Page } from '@playwright/test';

async function startLevel(page: Page, digit: string): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() =>
    Boolean((window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__?.isBooted),
  );
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(400);
  await page.keyboard.press(digit);
  await page.waitForTimeout(1200);
}

async function typeCommand(page: Page, text: string): Promise<void> {
  await page.keyboard.press('e');
  await page.waitForTimeout(300);
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
}

/** World-space hitbox and drawn size of the hero, plus hack state. */
function heroState(page: Page) {
  return page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const { body } = scene.player;
    return {
      patch: scene.hack.system.patch as string | null,
      ram: scene.hack.system.ram as number,
      scale: scene.player.scaleY as number,
      width: Math.round(body.width),
      height: Math.round(body.height),
      bottom: Math.round(body.bottom),
      onFloor: body.blocked.down as boolean,
    };
  });
}

test('make me giant grows the drawing but not the hitbox, then expires', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await startLevel(page, '1');
  const before = await heroState(page);
  await typeCommand(page, 'make me giant');
  const giant = await heroState(page);

  expect(giant.patch).toBe('hero.big');
  expect(giant.scale).toBeGreaterThan(1.5);
  expect(giant.onFloor).toBe(true);
  expect([giant.width, giant.height, giant.bottom]).toEqual([
    before.width,
    before.height,
    before.bottom,
  ]);

  await expect.poll(async () => (await heroState(page)).patch, { timeout: 12_000 }).toBeNull();
  await expect.poll(async () => (await heroState(page)).scale).toBeCloseTo(1, 1);
  expect((await heroState(page)).bottom).toBe(before.bottom);
  expect(errors).toEqual([]);
});

test('landing squash never changes the hitbox', async ({ page }) => {
  await startLevel(page, '1');
  await page.keyboard.press('Space');
  const sizes = await page.evaluate(async () => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const seen = new Set<string>();
    const record = () =>
      seen.add(`${Math.round(scene.player.body.width)}x${Math.round(scene.player.body.height)}`);
    scene.events.on('postupdate', record);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    scene.events.off('postupdate', record);
    return [...seen];
  });
  expect(sizes).toEqual(['16x24']);
});

test('a giant hero defeats an enemy by touching it', async ({ page }) => {
  await startLevel(page, '1');
  await typeCommand(page, 'make me giant');
  const result = await page.evaluate(async () => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren()[0];
    scene.player.body.reset(enemy.x - 12, enemy.y);
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { enemyAlive: enemy.alive as boolean, heroDead: scene.player.dead as boolean };
  });
  expect(result).toEqual({ enemyAlive: false, heroDead: false });
});

test('a two-step program runs both steps or neither', async ({ page }) => {
  await startLevel(page, '1');
  await typeCommand(page, 'slow the enemies and float');
  const both = await page.evaluate(() => {
    const { system } = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').hack;
    return { patch: system.patch, float: system.isActive('float') };
  });
  expect(both).toEqual({ patch: 'enemies.slow', float: true });

  const refused = await page.evaluate(() => {
    const { hack } = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    while (hack.system.ram > 1) hack.system.execute('float', false);
    const ram = hack.system.ram;
    const result = hack.runProgram(['freeze', 'disarm']);
    return { result, spent: ram - hack.system.ram, froze: hack.system.isActive('freeze') };
  });
  expect(refused).toEqual({ result: { ok: false, reason: 'ram' }, spent: 0, froze: false });
});
