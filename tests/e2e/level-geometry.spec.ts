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
  await page.waitForTimeout(900);
}

test('FLOAT climbs the tall wall in 2-2 while holding right against it', async ({ page }) => {
  await startLevel(page, '4');
  await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    scene.player.body.reset(44 * 32 + 8, 14 * 32);
  });
  await page.waitForTimeout(400);
  await page.keyboard.press('e');
  await page.waitForTimeout(250);
  await page.keyboard.press('4');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(250);
  await page.keyboard.down('Space');
  await page.waitForFunction(
    () =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').player.x > 46.5 * 32,
    null,
    { timeout: 10_000 },
  );
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
});

test('jumping over a checkpoint still saves it', async ({ page }) => {
  await startLevel(page, '3');
  await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    const checkpoint = scene.groups.checkpoints.getChildren()[0];
    scene.player.body.reset(checkpoint.x, 11 * 32);
  });
  await page.waitForTimeout(80);
  const spawnX = await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    scene.killPlayer('pit');
    return new Promise<number>((resolve) =>
      setTimeout(
        () =>
          resolve((window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').player.x),
        1500,
      ),
    );
  });
  expect(Math.round(spawnX / 32)).toBeGreaterThan(27);
});

test('jumping high over the goal still finishes the level', async ({ page }) => {
  await startLevel(page, '1');
  await page.evaluate(() => {
    const scene = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, 5 * 32);
  });
  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );
});

test('the hero cannot walk off the left end of the map', async ({ page }) => {
  await startLevel(page, '1');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowLeft');
  const hero = await page.evaluate(() => {
    const { player } = (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game');
    return { left: player.body.left as number, dead: player.dead as boolean };
  });
  expect(hero.left).toBeGreaterThanOrEqual(0);
  expect(hero.dead).toBe(false);
});
