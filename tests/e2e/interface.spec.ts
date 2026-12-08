import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});

test.afterEach(() => {
  expect(errors, errors.join('\n')).toEqual([]);
});

async function waitScene(page: Page, key: string): Promise<void> {
  await page.waitForFunction(
    (k) => (window as { __DECODIFY__?: any }).__DECODIFY__?.scene.isActive(k),
    key,
  );
  await page.waitForTimeout(150);
}

async function boot(page: Page): Promise<void> {
  await page.goto('/');
  await waitScene(page, 'Title');
}

async function play(page: Page): Promise<void> {
  await page.keyboard.press('Enter');
  await waitScene(page, 'LevelSelect');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Game');
}

function inGame<T>(page: Page, read: string): Promise<T> {
  return page.evaluate(
    (code) =>
      new Function('s', `return ${code}`)(
        (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game'),
      ),
    read,
  );
}

const line = 'input[aria-label="Hack command"]';

test('pause settings work with the keyboard only and are saved', async ({ page }) => {
  await boot(page);
  await play(page);
  await page.keyboard.press('Escape');
  await waitScene(page, 'Pause');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Settings');
  await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('decodify.settings.v1') ?? '{}')),
    )
    .toMatchObject({ music: 6, speed: 90 });
  await page.keyboard.press('Escape');
  await waitScene(page, 'Pause');
  await page.keyboard.press('Escape');
  await waitScene(page, 'Game');
});

test('a rebound hack key opens the terminal and the old one does not', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('decodify.keys.v1', '{"hack":"KeyF"}'));
  await boot(page);
  await play(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(200);
  await expect(page.locator(line)).toHaveCount(0);
  await page.keyboard.press('f');
  await expect(page.locator(line)).toHaveValue('');
});

test('the controls screen captures a new key', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Settings');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Controls');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  await page.keyboard.press('j');
  await page.waitForTimeout(100);
  const keys = await page.evaluate(() => localStorage.getItem('decodify.keys.v1'));
  expect(JSON.parse(keys ?? '{}').left).toBe('KeyJ');
});

test('Tab completes and Up recalls the last command', async ({ page }) => {
  await boot(page);
  await play(page);
  await page.keyboard.press('e');
  await page.locator(line).pressSequentially('make');
  await page.keyboard.press('Tab');
  await expect(page.locator(line)).toHaveValue('make me giant');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Game');
  expect(await inGame(page, 's.hack.system.patch')).toBe('hero.big');

  await page.keyboard.press('e');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator(line)).toHaveValue('make me giant');
});

test('a plain sentence works with the AI switched off', async ({ page }) => {
  await boot(page);
  await play(page);
  await page.keyboard.press('e');
  await page.locator(line).pressSequentially('those monsters scare me');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Game');
  expect(await inGame(page, 's.hack.system.isActive("freeze")')).toBe(true);
});

test('game speed slows the hero down', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('decodify.settings.v1', '{"speed":60}'));
  await boot(page);
  await play(page);
  // Compare with the engine's own frame time: wall time is wrong on a busy machine.
  const ratio = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
        const scene = game.scene.getScene('Game');
        const before = scene.time.now;
        let real = 0;
        let frames = 0;
        const count = (_time: number, delta: number): void => {
          real += delta;
          frames += 1;
          if (frames < 30) return;
          game.events.off('poststep', count);
          resolve((scene.time.now - before) / real);
        };
        game.events.on('poststep', count);
      }),
  );
  expect(ratio).toBeCloseTo(0.6, 1);
});

test('no damage mode ignores spikes and enemies', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('decodify.settings.v1', '{"invincible":true}'),
  );
  await boot(page);
  await play(page);
  await inGame(page, 's.player.body.reset(31.5 * 32, 13 * 32)');
  await page.waitForTimeout(900);
  expect(await inGame(page, '({ dying: s.dying, x: Math.round(s.player.x / 32) })')).toMatchObject({
    dying: false,
  });
});

test('a gamepad can start, jump, hack and pause', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = { connected: true, axes: [0, 0], buttons: [] as Array<{ pressed: boolean }> };
    for (let i = 0; i < 17; i++) pad.buttons.push({ pressed: false });
    Object.assign(window, { pad });
    navigator.getGamepads = () => [pad as unknown as Gamepad];
  });
  const tap = async (index: number): Promise<void> => {
    const set = (on: boolean) =>
      page.evaluate(([i, p]) => ((window as any).pad.buttons[i as number].pressed = p), [
        index,
        on,
      ] as const);
    await set(true);
    await page.waitForTimeout(120);
    await set(false);
    await page.waitForTimeout(120);
  };
  await boot(page);
  await tap(0);
  await waitScene(page, 'LevelSelect');
  await tap(0);
  await waitScene(page, 'Game');
  await page.waitForFunction(
    () =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').player.body.blocked
        .down,
  );
  await page.evaluate(() => ((window as any).pad.buttons[0].pressed = true));
  await page.waitForFunction(
    () =>
      (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Game').player.body.velocity
        .y < -50,
  );
  await page.evaluate(() => ((window as any).pad.buttons[0].pressed = false));
  await page.waitForTimeout(200);
  await tap(2);
  await waitScene(page, 'Terminal');
  await tap(15);
  await expect(page.locator(line)).toHaveValue('freeze');
  await tap(0);
  await waitScene(page, 'Game');
  expect(await inGame(page, 's.hack.system.isActive("freeze")')).toBe(true);
  await tap(9);
  await waitScene(page, 'Pause');
});

for (const key of ['Enter', 'Space', 'z', 'w', 'ArrowUp']) {
  test(`${key} starts from the title screen and from level select`, async ({ page }) => {
    await boot(page);
    await page.waitForTimeout(600);
    await page.keyboard.press(key);
    await waitScene(page, 'LevelSelect');
    await page.waitForTimeout(300);
    await page.keyboard.press(key);
    await waitScene(page, 'Game');
  });
}

for (const size of [
  { width: 1920, height: 937 },
  { width: 900, height: 900 },
]) {
  test(`the canvas is centred at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await boot(page);
    const box = await page.locator('canvas').boundingBox();
    if (!box) throw new Error('no canvas');
    expect(Math.abs(box.x * 2 + box.width - size.width)).toBeLessThan(3);
    expect(Math.abs(box.y * 2 + box.height - size.height)).toBeLessThan(3);
  });
}

test('several key presses in one frame each count once', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await waitScene(page, 'Settings');
  const index = await page.evaluate(() => {
    const send = (type: string): void => {
      const event = new KeyboardEvent(type, { code: 'ArrowDown', key: 'ArrowDown', bubbles: true });
      Object.defineProperty(event, 'keyCode', { value: 40 });
      // Real events never share a timestamp; synthetic ones in a tight loop can.
      const stamp = (counter += 1);
      Object.defineProperty(event, 'timeStamp', { value: stamp });
      window.dispatchEvent(event);
    };
    let counter = 0;
    for (let i = 0; i < 3; i++) {
      send('keydown');
      send('keyup');
    }
    return (window as { __DECODIFY__?: any }).__DECODIFY__.scene.getScene('Settings').menu.index;
  });
  expect(index).toBe(3);
});
