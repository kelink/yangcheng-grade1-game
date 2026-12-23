import { expect, Page } from '@playwright/test';
import zlib from 'node:zlib';

export const SAVE_KEY = 'yangcheng_grade1_save_v7';

/** 收集未捕获页面异常与 console 错误;ignorePatterns 过滤已知 headless 环境噪声。 */
export function watchErrors(page: Page, ignorePatterns: RegExp[] = []) {
  const errors: string[] = [];
  const ignored: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (ignorePatterns.some((re) => re.test(text))) {
      ignored.push(text);
      return;
    }
    errors.push(`console: ${text}`);
  });
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText || ''})`));
  return { errors, ignored };
}

export interface SaveSnapshot {
  seed?: number;
  phase?: string;
  progress?: {
    coins?: number;
    totalStars?: number;
    totalAnswered?: number;
    [key: string]: unknown;
  };
  activeRun?: {
    index: number;
    deck: Array<{
      id: string;
      kind?: string;
      answer?: string;
      interactive?: boolean;
      options?: Array<{ value: string; label: string }>;
      prompt?: string;
    }>;
    lastFeedback?: { correct: boolean; answer?: string; chosen?: string };
    [key: string]: unknown;
  } | null;
}

export function readSave(page: Page): Promise<SaveSnapshot | null> {
  return page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) || 'null') as SaveSnapshot | null,
    SAVE_KEY
  );
}

/** 首次进入会弹「干员编队」+「出发补给三选一」两个引导弹窗,老档不会再弹。 */
export async function completeOnboarding(page: Page) {
  const opConfirm = page.locator('[data-action="confirm-operator-setup"]');
  if (await opConfirm.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await opConfirm.click();
  }
  const starter = page.locator('[data-action="pick-starter-pack"]').first();
  if (await starter.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await starter.click();
  }
}

export async function startFresh(page: Page) {
  await page.goto('/');
  await expect(page.locator('#app')).toBeVisible();
  await completeOnboarding(page);
  await expect(page.getByText('年级档案库')).toBeVisible();
}

// ==================== 课程导航 ====================

export async function gotoCourseUnits(page: Page, subject: 'cn' | 'math' | 'en') {
  await page.getByText('一年级同步特训').click();
  await expect(page.getByText('选择上 / 下学期')).toBeVisible();
  await page.locator('[data-action="pick-sem"][data-sem="1A"]').click();
  await expect(page.getByText(/选择科目/)).toBeVisible();
  await page.locator(`[data-action="pick-subj"][data-subj="${subject}"]`).click();
  await expect(page.locator('[data-action="open-unit-lesson"]').first()).toBeVisible();
}

/** 进入第一单元三阶教学,原理→方法→开始闯关,返回时答题界面已渲染。 */
export async function startFirstUnitPractice(page: Page) {
  await page.locator('[data-action="open-unit-lesson"]').first().click();
  await expect(page.getByText(/原理舱：/)).toBeVisible();
  await page.locator('[data-action="lesson-to-method"]').click();
  await expect(page.getByText(/通关方法：/)).toBeVisible();
  await page.locator('[data-action="lesson-start-practice"]').click();
  await expect(page.locator('[data-action="next"], [data-action="answer"], #trace-canvas').first()).toBeVisible({
    timeout: 20_000,
  });
}

// ==================== 答题(从存档读题,不修改游戏状态) ====================

async function currentQuestion(page: Page) {
  const save = await readSave(page);
  const run = save?.activeRun;
  if (!run || !Array.isArray(run.deck)) throw new Error('答题前未找到进行中的 run 存档');
  const q = run.deck[run.index];
  if (!q) throw new Error(`deck[${run.index}] 不存在`);
  return q;
}

/** 在画布上画一笔让「写好了」按钮可用(田字格/四线三格临摹题)。 */
async function drawOnTraceCanvas(page: Page) {
  const canvas = page.locator('#trace-canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.65, { steps: 10 });
  await page.mouse.up();
}

/**
 * 答一题:'correct' 按存档里的 answer 点选项;'wrong' 点一个错误选项。
 * 互动题(临摹/口语)无法答错,自动按通过处理并返回 'interactive-passed'。
 */
export async function answerOneQuestion(
  page: Page,
  want: 'correct' | 'wrong'
): Promise<'correct' | 'wrong' | 'interactive-passed'> {
  const q = await currentQuestion(page);

  if (q.interactive || q.kind === 'cn_trace' || q.kind === 'en_trace' || q.kind === 'en_speak') {
    if (q.kind === 'en_speak') {
      await page.locator('[data-action="speak-self-pass"]').click();
    } else {
      await drawOnTraceCanvas(page);
      await expect(page.locator('[data-action="trace-done"]')).toBeEnabled({ timeout: 10_000 });
      await page.locator('[data-action="trace-done"]').click();
    }
    return 'interactive-passed';
  }

  const options = q.options || [];
  const answerSet = new Set(options.map((o) => String(o.value)));
  if (!options.length || !answerSet.has(String(q.answer))) {
    throw new Error(`题目 ${q.id}(${q.kind})选项与答案不匹配,无法答题`);
  }
  const wantValue =
    want === 'correct'
      ? String(q.answer)
      : options.map((o) => String(o.value)).find((v) => v !== String(q.answer))!;

  // 用 data-value 逐个比对再点,避免中文/括号做属性选择器转义
  const buttons = page.locator('[data-action="answer"]:not([disabled])');
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    if ((await buttons.nth(i).getAttribute('data-value')) === wantValue) {
      await buttons.nth(i).click();
      break;
    }
  }

  await expect
    .poll(async () => (await readSave(page))?.activeRun?.lastFeedback?.correct, { timeout: 10_000 })
    .toBe(want === 'correct');
  return want;
}

/** 断言出现答题反馈并点击「下一题/下一回合」。 */
export async function expectFeedbackAndNext(page: Page, correct: boolean) {
  const next = page.locator('[data-action="next"]');
  await expect(next).toBeVisible({ timeout: 10_000 });
  if (correct) {
    // 答对才会出现「出击爽玩 10 秒」按钮
    await expect(page.locator('[data-action="start-burst"]')).toBeVisible();
  } else {
    await expect(page.locator('[data-action="start-burst"]')).toHaveCount(0);
    await expect(page.getByText(/正确答案是/)).toBeVisible();
  }
  await next.click();
}

// ==================== 画布像素校验 ====================

function pngDecodeRGBA(buf: Buffer): { width: number; height: number; data: Buffer; channels: number } {
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('不是 PNG 数据');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  const interlace = buf[28];
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 0 ? 1 : -1;
  if (bitDepth !== 8 || interlace !== 0 || channels < 0) {
    throw new Error(`暂不支持的 PNG(bit=${bitDepth}, color=${colorType}, interlace=${interlace})`);
  }
  const idatParts: Buffer[] = [];
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') idatParts.push(buf.subarray(off + 8, off + 8 + len));
    if (type === 'IEND') break;
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const line = raw.subarray(pos, pos + stride);
    pos += stride;
    const cur = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v: number;
      switch (filter) {
        case 0: v = line[x]; break;
        case 1: v = line[x] + a; break;
        case 2: v = line[x] + b; break;
        case 3: v = line[x] + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = line[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: throw new Error(`PNG filter ${filter} 未知`);
      }
      cur[x] = v & 0xff;
    }
    cur.copy(out, y * stride);
    prev = cur;
  }
  return { width, height, data: out, channels };
}

/** 均匀采样画布,统计不同颜色数,用于证明「有画面」而非纯色底。 */
export function distinctColors(png: Buffer, grid = 48): number {
  const { width, height, data, channels } = pngDecodeRGBA(png);
  const colors = new Set<number>();
  const stepX = Math.max(1, Math.floor(width / grid));
  const stepY = Math.max(1, Math.floor(height / grid));
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const i = (y * width + x) * channels;
      colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    }
  }
  return colors.size;
}

/** 断言街机画布:存在、非纯色、且两帧之间有动画。 */
export async function expectCanvasRendering(page: Page, selector: string) {
  const canvas = page.locator(selector);
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  const first = await canvas.screenshot();
  expect(distinctColors(first), '画布颜色数过少,疑似空白/黑屏').toBeGreaterThanOrEqual(12);
  await page.waitForTimeout(1_200);
  const second = await canvas.screenshot();
  expect(second.equals(first), '两帧完全相同,游戏画面疑似未运行').toBe(false);
}
