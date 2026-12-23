import { expect, test } from '@playwright/test';
import { startFresh, watchErrors } from './helpers';

const ENV_NOISE = [/favicon/i, /speechSynthesis/i, /AudioContext/i, /Autoplay is only allowed/i];

test('卡册:从顶栏打开「我的卡册」,可见卡牌网格并可切筛选、返回', async ({ page }) => {
  const { errors } = watchErrors(page, ENV_NOISE);

  await startFresh(page);
  await page.locator('[data-action="open-album"]').click();

  // 卡册页:标签页、筛选 tab、未解锁卡占位
  await expect(page.getByText(/我的卡册/).first()).toBeVisible();
  await expect(page.getByText(/全部 \(\d+\)/)).toBeVisible();
  await expect(page.getByText('待解锁档案').first()).toBeVisible();
  await expect(page.getByText('返回学习')).toBeVisible();

  // 切一个系列筛选,再切回全部
  const tabs = page.locator('[data-action="filter-album"]');
  await tabs.nth(1).click();
  await tabs.first().click();
  await expect(page.getByText('待解锁档案').first()).toBeVisible();

  await page.locator('[data-action="close-overlay"]').click();
  await expect(page.getByText('年级档案库')).toBeVisible();

  expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
});
