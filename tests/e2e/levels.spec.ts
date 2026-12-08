import { expect, test, type Page } from '@playwright/test';

const LEVEL_IDS = ['1-1', '1-2', '2-1', '2-2', '2-3'];

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    if (message.type() === 'warning' && message.text().includes('[registry]')) {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

test('every authored level boots without registry warnings', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.waitForFunction(() =>
    Boolean((window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__?.isBooted),
  );
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('U');
  await page.waitForTimeout(500);

  for (const id of LEVEL_IDS) {
    await page.evaluate((levelId) => {
      const game = (
        window as { __DECODIFY__: { scene: { start: (k: string, data: object) => void } } }
      ).__DECODIFY__;
      game.scene.start('Game', { levelId, respawn: false });
    }, id);
    await page.waitForTimeout(1000);
    const active = await page.evaluate(
      () =>
        (
          window as {
            __DECODIFY__: {
              scene: {
                isActive: (k: string) => boolean;
                getScene: (k: string) => { levelDef?: { id: string } };
              };
            };
          }
        ).__DECODIFY__.scene.getScene('Game').levelDef?.id ?? null,
    );
    expect(active).toBe(id);
  }

  expect(errors, errors.join('\n')).toEqual([]);
});
