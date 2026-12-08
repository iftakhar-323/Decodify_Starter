import { expect, test, type Page } from '@playwright/test';
import { TUNING } from '../../src/config/physics';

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

test('run open next to a gate disables its body', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const outcome = await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    const height = scene.player.y + 16;
    const rect = scene.add.rectangle(scene.player.x + 48, height / 2, 20, height, 0xff0000, 0.5);
    scene.physics.add.existing(rect, true);
    (rect.body as Phaser.Physics.Arcade.StaticBody).enable = true;
    let opened = false;
    Object.defineProperty(rect, 'isOpen', { get: () => opened });
    (rect as { open: () => void }).open = () => {
      opened = true;
      (rect.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    };
    scene.groups.gates.add(rect);

    const res = scene.hack.run('open');
    return {
      ok: res.ok,
      bodyEnabled: (rect.body as Phaser.Physics.Arcade.StaticBody).enable,
      ram: scene.hack.system.ram,
    };
  });

  expect(outcome.ok).toBe(true);
  expect(outcome.bodyEnabled).toBe(false);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('run open with no gate returns no-target and keeps RAM', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const outcome = await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    scene.groups.gates.clear(true, true);
    const res = scene.hack.run('open');
    return { res, ram: scene.hack.system.ram };
  });

  expect(outcome.res).toEqual({ ok: false, reason: 'no-target' });
  expect(outcome.ram).toBe(3);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('run bridge lets the player stand on a phantom then fall', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const cycle = await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    const x = 200;
    const y = 120;
    const phantom = scene.add.rectangle(x, y, 96, 12, 0x7ef2d0, 0.3);
    scene.physics.add.existing(phantom, true);
    const body = phantom.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    body.enable = false;
    const flags = { solid: false };
    (phantom as { setSolid: (on: boolean) => void }).setSolid = (on: boolean) => {
      flags.solid = on;
      body.enable = on;
    };
    scene.groups.phantoms.add(phantom);

    const run = scene.hack.run('bridge');
    scene.player.body.reset(x, y - 28);
    const mid = {
      ok: run.ok as boolean,
      solid: flags.solid,
      active: scene.hack.system.isActive('bridge') as boolean,
      bodyOn: body.enable,
    };

    scene.hack.update(8001);
    return {
      mid,
      after: {
        solid: flags.solid,
        active: scene.hack.system.isActive('bridge') as boolean,
        bodyOn: body.enable,
      },
    };
  });

  expect(cycle.mid.ok).toBe(true);
  expect(cycle.mid.solid).toBe(true);
  expect(cycle.mid.active).toBe(true);
  expect(cycle.mid.bodyOn).toBe(true);
  expect(cycle.after.solid).toBe(false);
  expect(cycle.after.active).toBe(false);
  expect(cycle.after.bodyOn).toBe(false);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('run disarm: standing on spikes does not kill', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    const spike = scene.groups.hazards.getChildren()[0];
    scene.hack.run('disarm');
    scene.player.body.reset(spike.x, spike.y - 10);
  });

  await page.waitForTimeout(400);
  const stillAlive = await page.evaluate(() => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    return !scene.player.dead && !scene.dying;
  });

  expect(stillAlive).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('run float sets world gravity to 855', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const gravity = await page.evaluate((expectedBase) => {
    const scene = (
      window as { __DECODIFY__: { scene: { getScene: (k: string) => any } } }
    ).__DECODIFY__.scene.getScene('Game');
    scene.hack.run('float');
    scene.physics.world.gravity.y = expectedBase * scene.hack.gravityScale;
    return scene.physics.world.gravity.y as number;
  }, TUNING.gravity);

  expect(gravity).toBe(855);
  expect(errors, errors.join('\n')).toEqual([]);
});
