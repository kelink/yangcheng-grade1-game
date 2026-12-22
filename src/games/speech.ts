import type { ArcadeQuestion, ArcadeHudSnapshot, ArcadeResult } from './types.ts';

/** Short prompts that read the visible choices and explain the real arcade scoring rules. */
export function arcadeQuestionSpeech(question: ArcadeQuestion, isFirst = false): string {
  const intro = isFirst
    ? '小队员，先听题，再轻点写着正确答案的卡片。答对会加分、连对还能连击；答错不扣分，护盾会帮你挡一下。'
    : '';
  const options = question.choices
    .map((choice, index) => '第' + ['一', '二', '三'][index] + '张卡片，' + choice)
    .join('。');
  return intro + question.prompt + '。' + options + '。请轻点正确答案的卡片。';
}

export function arcadeFeedbackSpeech(snapshot: ArcadeHudSnapshot, previousScore: number): string {
  if (snapshot.statusTone === 'good') {
    const gained = Math.max(0, snapshot.score - previousScore);
    return '答对啦！加' + gained + '分，现在一共' + snapshot.score + '分。';
  }
  if (snapshot.statusTone === 'bad') {
    return '没关系，错选不扣分，护盾帮你挡住了。正确答案是' + (snapshot.question?.answer || '这一张卡片') + '。';
  }
  return '';
}

export function arcadeResultSpeech(result: ArcadeResult): string {
  return '这一局完成啦！答对' + result.correct + '题，得到' + result.score + '分。';
}
