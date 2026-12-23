import { expect, test } from '@playwright/test';
import {
  answerOneQuestion,
  expectFeedbackAndNext,
  gotoCourseUnits,
  readSave,
  startFirstUnitPractice,
  startFresh,
  watchErrors,
} from './helpers';

const ENV_NOISE = [/favicon/i, /speechSynthesis/i, /AudioContext/i, /Autoplay is only allowed/i];

test('刷新页面后进度保留,可继续未完成战局', async ({ page }) => {
  const { errors } = watchErrors(page, ENV_NOISE);

  await startFresh(page);
  await gotoCourseUnits(page, 'math');
  await page.locator('[data-action="set-length"][data-len="8"]').click();
  await startFirstUnitPractice(page);

  const r = await answerOneQuestion(page, 'correct');
  await expectFeedbackAndNext(page, r !== 'wrong');

  const before = await readSave(page);
  expect(before?.progress?.totalAnswered).toBeGreaterThanOrEqual(1);
  expect(before?.progress?.totalStars).toBeGreaterThan(0);

  await page.reload();
  await expect(page.locator('#app')).toBeVisible();

  // 引导弹窗不应再出现,首页应显示「继续上次」与未完成战局横幅
  await expect(page.locator('[data-action="confirm-operator-setup"]')).toHaveCount(0);
  await expect(page.getByText('继续上次：')).toBeVisible();
  await expect(page.getByText('检测到未完成战局')).toBeVisible();

  const after = await readSave(page);
  expect(after?.progress?.totalAnswered).toBe(before?.progress?.totalAnswered);
  expect(after?.progress?.totalStars).toBe(before?.progress?.totalStars);

  // 继续闯关:回到答题界面
  await page.locator('[data-action="resume-saved"]').click();
  await expect(page.locator('[data-action="next"], [data-action="answer"], #trace-canvas').first()).toBeVisible();

  expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
});
