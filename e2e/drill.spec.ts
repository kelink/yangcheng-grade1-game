import { expect, test } from '@playwright/test';
import { gotoCourseUnits, startFresh, watchErrors } from './helpers';

const ENV_NOISE = [/favicon/i, /speechSynthesis/i, /AudioContext/i, /Autoplay is only allowed/i];

test('专项练习:打开语文「拼音拼读工坊」并完成一次拼读操作', async ({ page }) => {
  const { errors } = watchErrors(page, ENV_NOISE);

  await startFresh(page);
  await gotoCourseUnits(page, 'cn');

  await page.locator('[data-action="open-drill"][data-drill="cn_blend"]').click();
  // 操练简报页 → 开始操练
  const startBtn = page.locator('[data-action="drill-start"]');
  await expect(startBtn).toBeVisible({ timeout: 10_000 });
  await startBtn.click();

  // 拼读舞台:声母/韵母能量块可见,先点两块再点击「拼一拼！」
  await expect(page.locator('[data-action="blend-tap"][data-part="initial"]')).toBeVisible();
  await page.locator('[data-action="blend-tap"][data-part="initial"]').click();
  await page.locator('[data-action="blend-tap"][data-part="final"]').click();
  await page.locator('[data-action="blend-collide"]').click();

  // 碰撞完成后按钮文案变为「再拼一次！」,并出现拼读结果提示
  await expect(page.getByText(/再拼一次/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/听发音|（.*）/).first()).toBeVisible();

  // 退出操练回到单元列表
  await page.locator('[data-action="close-drill"]').click();
  await expect(page.locator('[data-action="open-unit-lesson"]').first()).toBeVisible();

  expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
});
