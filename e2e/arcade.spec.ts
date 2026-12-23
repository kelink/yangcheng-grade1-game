import { expect, Page, test } from '@playwright/test';
import { expectCanvasRendering, startFresh, watchErrors } from './helpers';

const ENV_NOISE = [/favicon/i, /speechSynthesis/i, /AudioContext/i, /Autoplay is only allowed/i];

const GAMES: Array<{ id: string; name: string }> = [
  { id: 'eggy_runner', name: '疾速突防行动' },
  { id: 'plant_blaster', name: '防空雷达拦截' },
  { id: 'neon_rush_3d', name: '星门空投撤离' },
];

async function enterArcadeGame(page: Page, gameId: string) {
  await page.locator('[data-action="open-arcade"]').click();
  await expect(page.getByText('2D / 3D 战术街机大厅')).toBeVisible();
  await page.locator(`[data-action="arcade-pick"][data-game="${gameId}"]`).click();
  // 简报页 CTA 与专项操练共用 drill-start(接任务出击)
  await page.locator('[data-action="drill-start"]').click();
  // 玩法语音介绍在 headless 下可能没有 TTS 回调,点「跳过语音」保证进入倒计时
  const skip = page.locator('[data-action="arcade-skip-intro"]');
  if (await skip.isVisible({ timeout: 8_000 }).catch(() => false)) await skip.click();
}

for (const game of GAMES) {
  test(`街机:${game.name} 画布有画面且持续渲染`, async ({ page }) => {
    const { errors } = watchErrors(page, ENV_NOISE);

    await startFresh(page);
    await enterArcadeGame(page, game.id);

    // 倒计时 3 秒 + 引擎懒加载启动
    await expectCanvasRendering(page, '#arcade-canvas-frame canvas');

    // 游戏循环真的在跑:HUD 出现当前题目文本
    await expect
      .poll(async () => (await page.locator('#arcade-q-text').textContent())?.trim() || '', {
        timeout: 25_000,
        message: '题目横幅一直没有出题',
      })
      .not.toBe('正在准备题目…');

    // 切道按钮响应(点击后无异常即可,画面变化已由两帧对比证明)
    await page.locator('[data-action="arcade-lane"][data-lane="0"]').click();

    // 撤出游戏回大厅,再返回终端
    await page.locator('[data-action="arcade-exit"]').click();
    await expect(page.getByText('2D / 3D 战术街机大厅')).toBeVisible();
    await page.locator('[data-action="arcade-close"]').click();
    await expect(page.getByText('年级档案库')).toBeVisible();

    expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
  });
}
