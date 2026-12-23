import { expect, test } from '@playwright/test';
import { readSave, watchErrors } from './helpers';

// shortcut: 噪声过滤基于本机 headless Chromium 实测,换环境跑若误报需复核这里的正则。
const ENV_NOISE = [
  /favicon/i,
  /speechSynthesis/i,
  /AudioContext/i,
  /Autoplay is only allowed/i,
];

test('页面启动:标题、顶栏、首屏内容与首次引导弹窗', async ({ page }) => {
  const { errors } = watchErrors(page, ENV_NOISE);

  await page.goto('/');
  await expect(page).toHaveTitle(/羊城特训营/);
  await expect(page.locator('#app')).toBeVisible();

  // 全新存档应先弹「干员编队」引导
  await expect(page.locator('[data-action="confirm-operator-setup"]')).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-action="confirm-operator-setup"]').click();
  await page.locator('[data-action="pick-starter-pack"]').first().click();

  // 顶栏与首屏关键入口(按可见文字)
  await expect(page.getByText('三角洲特训营')).toBeVisible();
  await expect(page.getByText('年级档案库')).toBeVisible();
  await expect(page.getByText('三角洲战术行动')).toBeVisible();
  await expect(page.getByText('一年级同步特训')).toBeVisible();
  await expect(page.getByText('已解锁').first()).toBeVisible();

  // 小队海报按角色可达(4 个「查看干员」按钮)
  await expect(page.getByRole('button', { name: /查看干员/ })).toHaveCount(4);

  // 新档已落盘
  const save = await readSave(page);
  expect(save?.progress?.coins).toBeGreaterThan(0);

  expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
});
