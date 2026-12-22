/**
 * 三角洲特训营 · 求生剧情战役核心模块
 * 单一事实源：干员特长、3 章主线 + Boss、4 个支线补给考、物资消耗、武器弹药伤害与结算门控。
 * 纯函数设计，无 DOM 依赖，便于 Node 单测与存档无损迁移。
 */

export type OperatorId = 'hero' | 'runner' | 'npc';
export type SupplyKind = 'ration' | 'water' | 'medkit' | 'flare';
export type ChapterId = 'ch1' | 'ch2' | 'ch3';
export type SideMissionId = 'side_food_water' | 'side_medical' | 'side_armory' | 'side_beacon';
export type MissionType = 'chapter_exam' | 'chapter_boss' | 'side';
export type StarterPackKind = 'ration' | 'water' | 'medkit';

/** 知识节拍：主线考核的最小教学单元，绑定 1A 的具体单元，题目只从绑定范围内出。 */
export interface ChapterBeat {
  id: string;
  label: string;
  unitIds: string[];
  questions: number;
}

export interface ActiveMission {
  type: MissionType;
  id: string; // 'ch1' | 'ch2' | 'ch3' | 'side_food_water' | ...
  chapterId?: ChapterId;
  title: string;
  subtitle: string;
  subject: 'cn' | 'math' | 'en' | 'mix';
  // 出题范围由任务定义携带（学期 + 可选单元白名单 + 节拍），引擎优先按此抽题
  semester?: '1A' | '1B' | 'all';
  beats?: ChapterBeat[];
  scopeUnitIds?: string[];
  questionCount: number;
  requiredCorrect: number;
  bossName?: string;
  bossImg?: string;
  bossHp?: number;
  bossMaxHp?: number;
  bossPhase?: 1 | 2;
  ammoUsed?: number;
  flareUsed?: boolean;
  loot: MissionLoot;
}

export interface MissionLoot {
  rations?: number;
  waters?: number;
  medkits?: number;
  ammo?: number;
  flares?: number;
  coins?: number;
  weaponUpgrade?: boolean;
  clearBadge?: string;
}

export interface CampaignState {
  selectedOperator: OperatorId;
  setupDone: boolean;
  // 开局补给三选一（口粮/水壶/医药箱）；老档已 setupDone 的按 'none' 视为已选过
  starterChoice?: StarterPackKind | 'none';
  hp: number;
  maxHp: number;
  hunger: number;
  water: number;
  shield: number;
  ammo: number;
  weaponLv: 1 | 2 | 3;
  rations: number;
  waters: number;
  medkits: number;
  flares: number;
  unlockedChapter: 1 | 2 | 3 | 4;
  chaptersCleared: string[];
  chapterStagePassed: Record<string, boolean>;
  activeMission: ActiveMission | null;
  sideMissionsCleared: number;
}

export interface OperatorPerk {
  id: OperatorId;
  name: string;
  callsign: string;
  title: string;
  perkTag: string;
  perkDesc: string;
  accent: string;
  portraitFile: string;
  cardFile: string;
  starterBonusShield: number;
  bossDmgReduction: number;
  burstBonusSec: number;
  comboDmgBonus: number;
  starterExtraMedkits: number;
}

export interface ChapterDef {
  id: ChapterId;
  order: 1 | 2 | 3;
  code: string;
  title: string;
  gradeTone: 'dusk' | 'radar' | 'night';
  subject: 'cn' | 'math' | 'en' | 'mix';
  semester: '1A' | '1B' | 'all';
  // 有节拍 = 章考按「每个知识点最终答对过」判定；无节拍的章本次仍按题数及格线
  beats?: ChapterBeat[];
  brief: string;
  examTitle: string;
  examQuestions: number;
  examRequired: number;
  bossName: string;
  bossCallsign: string;
  bossImg: string;
  bossCardImg: string;
  bossHp: number;
  bossQuestions: number;
  bossLoot: MissionLoot;
}

export interface SideMissionDef {
  id: SideMissionId;
  title: string;
  code: string;
  iconImg: string; // webp path or 'ammo'
  subject: 'cn' | 'math' | 'en' | 'mix';
  semester: '1A' | '1B' | 'all';
  questions: number;
  required: number;
  desc: string;
  lootLabel: string;
  loot: MissionLoot;
}

export const ITEM_ASSETS = {
  ration: './items/ration.webp',
  water: './items/water.webp',
  medkit: './items/medkit.webp',
  flare: './items/flare.webp',
} as const;

export const WEAPON_TIERS: Record<1 | 2 | 3, { name: string; mult: number; short: string }> = {
  1: { name: '标准脉冲枪', mult: 1.0, short: '脉冲枪 Lv.1' },
  2: { name: '重型电磁步枪', mult: 1.3, short: '电磁步枪 Lv.2' },
  3: { name: '苍穹离子卡宾', mult: 1.6, short: '离子卡宾 Lv.3' },
};

export const CAMPAIGN_OPERATORS: Record<OperatorId, OperatorPerk> = {
  hero: {
    id: 'hero',
    name: '苍鹰',
    callsign: 'KESTREL',
    title: '先锋队长',
    perkTag: '稳健护盾',
    perkDesc: '开局护盾 +1 · Boss 战基础减伤 -5',
    accent: '#F59E0B',
    portraitFile: './characters/hero.webp',
    cardFile: './characters/hero-card.webp',
    starterBonusShield: 1,
    bossDmgReduction: 5,
    burstBonusSec: 0,
    comboDmgBonus: 0,
    starterExtraMedkits: 0,
  },
  runner: {
    id: 'runner',
    name: '疾风',
    callsign: 'SWIFT',
    title: '突击尖兵',
    perkTag: '疾速行动',
    perkDesc: '10s 突击奖励 +2s · 连击伤害 +6',
    accent: '#10B981',
    portraitFile: './characters/runner.webp',
    cardFile: './characters/runner-card.webp',
    starterBonusShield: 0,
    bossDmgReduction: 0,
    burstBonusSec: 2,
    comboDmgBonus: 6,
    starterExtraMedkits: 0,
  },
  npc: {
    id: 'npc',
    name: '云雀',
    callsign: 'LARK',
    title: '情报支援',
    perkTag: '医疗补给',
    perkDesc: '初始医药箱 +1 · 缺药开考补 1 箱',
    accent: '#34D399',
    portraitFile: './characters/npc.webp',
    cardFile: './characters/npc-card.webp',
    starterBonusShield: 0,
    bossDmgReduction: 0,
    burstBonusSec: 0,
    comboDmgBonus: 0,
    starterExtraMedkits: 1,
  },
};

export const CAMPAIGN_OPERATOR_LIST: OperatorPerk[] = [
  CAMPAIGN_OPERATORS.hero,
  CAMPAIGN_OPERATORS.runner,
  CAMPAIGN_OPERATORS.npc,
];

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'ch1',
    order: 1,
    code: 'CH-01',
    title: '沙城前哨突防',
    gradeTone: 'dusk',
    subject: 'cn',
    semester: '1A',
    // 三个知识节拍：每节拍绑定 1A 的一个单元，题目只从本节拍单元里出，全部最终答对才解锁 Boss
    beats: [
      { id: 'b1', label: '识字暗号', unitIds: ['cn_1a_u1'], questions: 2 },
      { id: 'b2', label: '韵母频率', unitIds: ['cn_1a_u2'], questions: 2 },
      { id: 'b3', label: '声母关卡', unitIds: ['cn_1a_u3'], questions: 2 },
    ],
    brief: '破译加密电台口令，穿越黄昏前哨。先通过拼音识字考核，再拦截铁隼指挥机！',
    examTitle: '电台口令考核',
    examQuestions: 6,
    examRequired: 4,
    bossName: '铁隼指挥机',
    bossCallsign: 'IRONHAWK-CMD',
    bossImg: './characters/target.webp',
    bossCardImg: './characters/target-card.webp',
    bossHp: 120,
    bossQuestions: 7,
    bossLoot: { rations: 1, waters: 1, medkits: 1, ammo: 4, coins: 30 },
  },
  {
    id: 'ch2',
    order: 2,
    code: 'CH-02',
    title: '补给站与雷达阵列',
    gradeTone: 'radar',
    subject: 'math',
    semester: '1A',
    brief: '风暴中校准补给重量与防空坐标。拿下数学考核后，摧毁重装堡垒塔！',
    examTitle: '坐标校准考核',
    examQuestions: 6,
    examRequired: 4,
    bossName: '重装堡垒塔',
    bossCallsign: 'BASTION-MK2',
    bossImg: './characters/boss.webp',
    bossCardImg: './characters/boss-card.webp',
    bossHp: 160,
    bossQuestions: 7,
    bossLoot: { medkits: 1, ammo: 6, flares: 1, coins: 45 },
  },
  {
    id: 'ch3',
    order: 3,
    code: 'CH-03',
    title: '暗夜空投撤离',
    gradeTone: 'night',
    subject: 'en',
    semester: '1A',
    brief: '回应国际空投救援频道，迎战赤穹母舰指挥机，完成全线撤离！',
    examTitle: '国际频道考核',
    examQuestions: 6,
    examRequired: 5,
    bossName: '赤穹母舰指挥机',
    bossCallsign: 'CRIMSON-CORE',
    bossImg: './characters/boss.webp',
    bossCardImg: './characters/boss-card.webp',
    bossHp: 200,
    bossQuestions: 8,
    bossLoot: { flares: 1, medkits: 2, coins: 80, clearBadge: 'campaign_hero' },
  },
];

export const SIDE_MISSIONS: SideMissionDef[] = [
  {
    id: 'side_food_water',
    title: '粮水搜集战',
    code: 'SUP-01',
    iconImg: ITEM_ASSETS.ration,
    subject: 'cn',
    semester: '1A',
    questions: 3,
    required: 2,
    desc: '语文小考 3 题答对 2 题，解锁野战口粮与净化水壶。',
    lootLabel: '干粮 ×2 · 水壶 ×2 · 12 币',
    loot: { rations: 2, waters: 2, coins: 12 },
  },
  {
    id: 'side_medical',
    title: '战地医疗站',
    code: 'SUP-02',
    iconImg: ITEM_ASSETS.medkit,
    subject: 'math',
    semester: '1A',
    questions: 3,
    required: 2,
    desc: '数学速算 3 题答对 2 题，领取前线急救医药箱。',
    lootLabel: '医药箱 ×2 · 12 币',
    loot: { medkits: 2, coins: 12 },
  },
  {
    id: 'side_armory',
    title: '军械补给库',
    code: 'SUP-03',
    iconImg: 'ammo',
    subject: 'mix',
    semester: '1A',
    questions: 4,
    required: 3,
    desc: '综合挑战 4 题答对 3 题，补充弹匣并升级武器！',
    lootLabel: '弹匣 ×6 · 武器升级 · 15 币',
    loot: { ammo: 6, weaponUpgrade: true, coins: 15 },
  },
  {
    id: 'side_beacon',
    title: '紧急信号塔',
    code: 'SUP-04',
    iconImg: ITEM_ASSETS.flare,
    subject: 'en',
    semester: '1A',
    questions: 3,
    required: 2,
    desc: '英语听读 3 题答对 2 题，获取空投救援信号弹。',
    lootLabel: '信号弹 ×1 · 15 币',
    loot: { flares: 1, coins: 15 },
  },
];

export function getChapterDef(id: string): ChapterDef | null {
  return CHAPTERS.find((c) => c.id === id) || null;
}

export function getSideMissionDef(id: string): SideMissionDef | null {
  return SIDE_MISSIONS.find((s) => s.id === id) || null;
}

export function getOperatorPerk(id: string | undefined): OperatorPerk {
  if (id === 'runner' || id === 'npc' || id === 'hero') return CAMPAIGN_OPERATORS[id];
  return CAMPAIGN_OPERATORS.hero;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export function createDefaultCampaign(operator: OperatorId = 'hero'): CampaignState {
  const perk = getOperatorPerk(operator);
  return {
    selectedOperator: perk.id,
    setupDone: false,
    hp: 100,
    maxHp: 100,
    hunger: 85,
    water: 85,
    shield: clamp(perk.starterBonusShield, 0, 3),
    ammo: 4,
    weaponLv: 1,
    rations: 1,
    waters: 1,
    medkits: 1 + perk.starterExtraMedkits,
    flares: 1,
    unlockedChapter: 1,
    chaptersCleared: [],
    chapterStagePassed: {},
    activeMission: null,
    sideMissionsCleared: 0,
  };
}

export function normalizeCampaign(raw: unknown): CampaignState {
  const base = createDefaultCampaign('hero');
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CampaignState>;
  const op: OperatorId =
    r.selectedOperator === 'runner' || r.selectedOperator === 'npc' || r.selectedOperator === 'hero'
      ? r.selectedOperator
      : 'hero';
  const maxHp = typeof r.maxHp === 'number' && r.maxHp >= 60 ? clamp(r.maxHp, 60, 200) : 100;
  const weaponLv: 1 | 2 | 3 = r.weaponLv === 3 ? 3 : r.weaponLv === 2 ? 2 : 1;
  const unlockedRaw = Number(r.unlockedChapter);
  const unlockedChapter: 1 | 2 | 3 | 4 =
    unlockedRaw >= 4 ? 4 : unlockedRaw === 3 ? 3 : unlockedRaw === 2 ? 2 : 1;
  const starterRaw = r.starterChoice;
  const starterChoice: CampaignState['starterChoice'] =
    starterRaw === 'ration' || starterRaw === 'water' || starterRaw === 'medkit'
      ? starterRaw
      : Boolean(r.setupDone)
        ? 'none' // 老档（无三选一时代完成编队）视为已选过，直接续玩不弹窗
        : undefined;
  return {
    selectedOperator: op,
    setupDone: Boolean(r.setupDone),
    starterChoice,
    hp: typeof r.hp === 'number' && Number.isFinite(r.hp) ? clamp(r.hp, 0, maxHp) : maxHp,
    maxHp,
    hunger: typeof r.hunger === 'number' && Number.isFinite(r.hunger) ? clamp(r.hunger, 0, 100) : 85,
    water: typeof r.water === 'number' && Number.isFinite(r.water) ? clamp(r.water, 0, 100) : 85,
    shield: typeof r.shield === 'number' && Number.isFinite(r.shield) ? clamp(r.shield, 0, 3) : getOperatorPerk(op).starterBonusShield,
    ammo: typeof r.ammo === 'number' && Number.isFinite(r.ammo) ? Math.max(0, Math.round(r.ammo)) : 4,
    weaponLv,
    rations: typeof r.rations === 'number' && Number.isFinite(r.rations) ? Math.max(0, Math.round(r.rations)) : 1,
    waters: typeof r.waters === 'number' && Number.isFinite(r.waters) ? Math.max(0, Math.round(r.waters)) : 1,
    medkits: typeof r.medkits === 'number' && Number.isFinite(r.medkits) ? Math.max(0, Math.round(r.medkits)) : 1,
    flares: typeof r.flares === 'number' && Number.isFinite(r.flares) ? Math.max(0, Math.round(r.flares)) : 1,
    unlockedChapter,
    chaptersCleared: Array.isArray(r.chaptersCleared) ? r.chaptersCleared.filter((c) => typeof c === 'string') : [],
    chapterStagePassed:
      r.chapterStagePassed && typeof r.chapterStagePassed === 'object' && !Array.isArray(r.chapterStagePassed)
        ? Object.fromEntries(Object.entries(r.chapterStagePassed).map(([k, v]) => [k, Boolean(v)]))
        : {},
    activeMission: null, // transient runs are cleared on cold restore
    sideMissionsCleared:
      typeof r.sideMissionsCleared === 'number' && Number.isFinite(r.sideMissionsCleared)
        ? Math.max(0, Math.round(r.sideMissionsCleared))
        : 0,
  };
}

export function applyOperatorSelection(state: CampaignState, op: OperatorId, markDone = true): CampaignState {
  const prevPerk = getOperatorPerk(state.selectedOperator);
  const nextPerk = getOperatorPerk(op);
  const next: CampaignState = {
    ...state,
    selectedOperator: nextPerk.id,
    setupDone: markDone ? true : state.setupDone,
  };
  // Apply starter perk deltas cleanly only on first setup confirmation
  if (!state.setupDone && markDone) {
    next.shield = clamp(nextPerk.starterBonusShield, 0, 3);
    next.medkits = Math.max(next.medkits, 1 + nextPerk.starterExtraMedkits);
    next.flares = Math.max(next.flares, 1);
  } else if (prevPerk.id !== nextPerk.id && nextPerk.id === 'hero' && next.shield === 0) {
    next.shield = 1;
  }
  return next;
}

export function buildActiveMissionForExam(chapterId: ChapterId): ActiveMission {
  const ch = getChapterDef(chapterId)!;
  const beats = ch.beats && ch.beats.length ? ch.beats.map((b) => ({ ...b, unitIds: b.unitIds.slice() })) : undefined;
  return {
    type: 'chapter_exam',
    id: ch.id,
    chapterId: ch.id,
    title: `${ch.code} · ${ch.examTitle}`,
    subtitle: ch.title,
    subject: ch.subject,
    semester: ch.semester,
    beats,
    scopeUnitIds: beats ? Array.from(new Set(beats.flatMap((b) => b.unitIds))) : undefined,
    questionCount: beats ? beats.reduce((n, b) => n + b.questions, 0) : ch.examQuestions,
    requiredCorrect: ch.examRequired,
    loot: { coins: 15 },
  };
}

export function buildActiveMissionForBoss(chapterId: ChapterId): ActiveMission {
  const ch = getChapterDef(chapterId)!;
  return {
    type: 'chapter_boss',
    id: `${ch.id}_boss`,
    chapterId: ch.id,
    title: `${ch.code} · 拦截 ${ch.bossName}`,
    subtitle: ch.title,
    subject: ch.subject === 'en' ? 'mix' : ch.subject,
    semester: ch.semester,
    // 有节拍的章：Boss 题源同样锁进本章知识点单元
    scopeUnitIds: ch.beats && ch.beats.length ? Array.from(new Set(ch.beats.flatMap((b) => b.unitIds))) : undefined,
    questionCount: ch.bossQuestions,
    requiredCorrect: Math.ceil(ch.bossQuestions * 0.5),
    bossName: ch.bossName,
    bossImg: ch.bossImg,
    bossHp: ch.bossHp,
    bossMaxHp: ch.bossHp,
    bossPhase: 1,
    ammoUsed: 0,
    loot: { ...ch.bossLoot },
  };
}

export function buildActiveMissionForSide(sideId: SideMissionId): ActiveMission {
  const sm = getSideMissionDef(sideId)!;
  return {
    type: 'side',
    id: sm.id,
    title: `${sm.code} · ${sm.title}`,
    subtitle: sm.lootLabel,
    subject: sm.subject,
    semester: sm.semester,
    questionCount: sm.questions,
    requiredCorrect: sm.required,
    loot: { ...sm.loot },
  };
}

/**
 * 情报支援「云雀」特长：每次主线考试/Boss 开考如果急救箱耗尽，自动免费补充 1 个。
 */
export function applyMissionStartPerk(state: CampaignState): { campaign: CampaignState; note: string } {
  const perk = getOperatorPerk(state.selectedOperator);
  if (perk.id === 'npc' && state.medkits < 1) {
    return {
      campaign: { ...state, medkits: state.medkits + 1 },
      note: '云雀特长：战前应急补给 +1 急救医药箱',
    };
  }
  return { campaign: state, note: '' };
}

export function useSupply(
  state: CampaignState,
  kind: SupplyKind
): { ok: boolean; reason?: string; campaign: CampaignState; label: string; effect: string; triggersRescue?: boolean } {
  const next = { ...state };
  if (kind === 'ration') {
    if (next.rations <= 0) return { ok: false, reason: 'empty', campaign: state, label: '干粮已用尽', effect: '前往「粮水搜集战」答题获取' };
    next.rations -= 1;
    next.hunger = clamp(next.hunger + 35, 0, 100);
    return { ok: true, campaign: next, label: '已食用战术干粮', effect: '饱食度 +35' };
  }
  if (kind === 'water') {
    if (next.waters <= 0) return { ok: false, reason: 'empty', campaign: state, label: '净化水已用尽', effect: '前往「粮水搜集战」答题获取' };
    next.waters -= 1;
    next.water = clamp(next.water + 35, 0, 100);
    return { ok: true, campaign: next, label: '已饮用净化水壶', effect: '水分 +35' };
  }
  if (kind === 'medkit') {
    if (next.medkits <= 0) return { ok: false, reason: 'empty', campaign: state, label: '医药箱已用尽', effect: '前往「战地医疗站」答题获取' };
    next.medkits -= 1;
    next.hp = clamp(next.hp + 40, 0, next.maxHp);
    next.shield = clamp(next.shield + 1, 0, 3);
    return { ok: true, campaign: next, label: '已启用急救医药箱', effect: '生命 +40 · 护盾 +1' };
  }
  // flare: 呼唤救援
  if (next.flares <= 0) return { ok: false, reason: 'empty', campaign: state, label: '信号弹已用尽', effect: '前往「紧急信号塔」答题获取' };
  next.flares -= 1;
  next.hp = clamp(next.hp + 45, 0, next.maxHp);
  next.hunger = clamp(next.hunger + 15, 0, 100);
  next.water = clamp(next.water + 15, 0, 100);
  return {
    ok: true,
    campaign: next,
    label: '空投救援信号已发射！',
    effect: '生命 +45 · 饱食/水分 +15 · 排除 1 个错项',
    triggersRescue: true,
  };
}

export function computeShotDamage(
  state: CampaignState,
  streak: number
): { damage: number; usedAmmo: boolean; weaponName: string; comboBonus: number } {
  const tier = WEAPON_TIERS[state.weaponLv] || WEAPON_TIERS[1];
  const perk = getOperatorPerk(state.selectedOperator);
  const usedAmmo = state.ammo > 0;
  const base = usedAmmo ? 32 : 18;
  const comboBonus = streak >= 2 ? perk.comboDmgBonus : 0;
  const damage = Math.round(base * tier.mult) + comboBonus;
  return {
    damage,
    usedAmmo,
    weaponName: usedAmmo ? tier.name : '备用脉冲手枪',
    comboBonus,
  };
}

export function computeIncomingDamage(
  state: CampaignState,
  isBoss: boolean
): { campaign: CampaignState; hpLost: number; shieldBlocked: boolean } {
  const next = { ...state };
  if (next.shield > 0) {
    next.shield -= 1;
    return { campaign: next, hpLost: 0, shieldBlocked: true };
  }
  const perk = getOperatorPerk(next.selectedOperator);
  const raw = isBoss ? Math.max(8, 20 - perk.bossDmgReduction) : 15;
  const prevHp = next.hp;
  next.hp = Math.max(0, next.hp - raw);
  return { campaign: next, hpLost: prevHp - next.hp, shieldBlocked: false };
}

export function getBossPhase(bossHp: number, bossMaxHp: number): 1 | 2 {
  if (bossMaxHp <= 0) return 1;
  return bossHp > 0 && bossHp <= bossMaxHp * 0.5 ? 2 : 1;
}

export function getBurstBonusSec(state: CampaignState): number {
  return getOperatorPerk(state.selectedOperator).burstBonusSec;
}

export function reviveFromZero(state: CampaignState): CampaignState {
  return { ...state, hp: Math.min(state.maxHp, Math.max(state.hp, 40)) };
}

export interface MissionResolution {
  passed: boolean;
  campaign: CampaignState;
  coinsEarned: number;
  lootGranted: MissionLoot;
  upgradedWeapon: boolean;
  unlockedBossChapterId?: ChapterId;
  unlockedNextChapter?: number;
  summaryText: string;
  // 节拍章考用：每个知识点是否最终答对过（无节拍任务为 null）
  beatStatus?: Array<{ label: string; cleared: boolean }> | null;
}

export function resolveMissionOutcome(
  state: CampaignState,
  mission: ActiveMission,
  correct: number,
  total: number,
  bossDefeated = false,
  // 引擎按节拍/槽位算好的「每个知识点最终答对过」结果；null = 老式按题数及格线
  beatCleared: Record<string, boolean> | null = null,
  allSlotsOk: boolean | null = null
): MissionResolution {
  const isBeatExam = mission.type === 'chapter_exam' && Boolean(mission.beats && mission.beats.length);
  const passed =
    mission.type === 'chapter_boss'
      ? Boolean(bossDefeated)
      : isBeatExam && beatCleared
        ? mission.beats!.every((b) => beatCleared[b.id] === true)
        : allSlotsOk !== null
          ? allSlotsOk
          : correct >= mission.requiredCorrect;
  const beatStatus = isBeatExam && beatCleared
    ? mission.beats!.map((b) => ({ label: b.label, cleared: beatCleared[b.id] === true }))
    : null;

  // Gentle survival pressure on mission completion (never harsh, floored at 0)
  const next: CampaignState = {
    ...state,
    hunger: clamp(state.hunger - 12, 0, 100),
    water: clamp(state.water - 12, 0, 100),
    chapterStagePassed: { ...state.chapterStagePassed },
    chaptersCleared: state.chaptersCleared.slice(),
    activeMission: null,
  };

  if (!passed) {
    const pendingBeats = beatStatus ? beatStatus.filter((b) => !b.cleared).map((b) => `「${b.label}」`).join('') : '';
    const summaryText =
      mission.type === 'chapter_boss'
        ? `Boss 还剩 ${mission.bossHp ?? 0} HP！去军械库补充弹药或升级武器再来挑战！`
        : isBeatExam
          ? `知识点${pendingBeats || '还没'}全部答对，未获得物资，听完讲解再战同类暗号！`
          : `本次答对 ${correct}/${total} 题（需 ${mission.requiredCorrect} 题通过），未获得物资，复习一下再考一次吧！`;
    return {
      passed: false,
      campaign: next,
      coinsEarned: 0,
      lootGranted: {},
      upgradedWeapon: false,
      summaryText,
      beatStatus,
    };
  }

  const loot: MissionLoot = { ...mission.loot };
  if (loot.rations) next.rations += loot.rations;
  if (loot.waters) next.waters += loot.waters;
  if (loot.medkits) next.medkits += loot.medkits;
  if (loot.ammo) next.ammo += loot.ammo;
  if (loot.flares) next.flares += loot.flares;

  let upgradedWeapon = false;
  if (loot.weaponUpgrade && next.weaponLv < 3) {
    next.weaponLv = (next.weaponLv + 1) as 1 | 2 | 3;
    upgradedWeapon = true;
  }

  const coinsEarned = loot.coins || 0;
  let unlockedBossChapterId: ChapterId | undefined;
  let unlockedNextChapter: number | undefined;
  let summaryText = '';

  if (mission.type === 'chapter_exam' && mission.chapterId) {
    next.chapterStagePassed[mission.chapterId] = true;
    unlockedBossChapterId = mission.chapterId;
    const ch = getChapterDef(mission.chapterId);
    summaryText = beatStatus
      ? `全部知识点考过（${beatStatus.length}/${beatStatus.length}）！已解锁 ${ch ? ch.bossName : '章节 Boss'} 拦截战！`
      : `考核通过（${correct}/${total}）！已解锁 ${ch ? ch.bossName : '章节 Boss'} 拦截战！`;
  } else if (mission.type === 'chapter_boss' && mission.chapterId) {
    if (!next.chaptersCleared.includes(mission.chapterId)) {
      next.chaptersCleared.push(mission.chapterId);
    }
    const ch = getChapterDef(mission.chapterId);
    if (ch) {
      const nextUnlock = Math.min(4, ch.order + 1) as 1 | 2 | 3 | 4;
      if (nextUnlock > next.unlockedChapter) {
        next.unlockedChapter = nextUnlock;
        unlockedNextChapter = nextUnlock;
      }
      summaryText = ch.order === 3
        ? '赤穹母舰已被彻底击破！小队成功乘空投撤离！'
        : `击破 ${ch.bossName}！战利品已入库，下一章已解锁！`;
    }
  } else {
    next.sideMissionsCleared += 1;
    summaryText = `补给考核通过（${correct}/${total}）！物资已安全空投至背包！`;
  }

  return {
    passed: true,
    campaign: next,
    coinsEarned,
    lootGranted: loot,
    upgradedWeapon,
    unlockedBossChapterId,
    unlockedNextChapter,
    summaryText,
    beatStatus,
  };
}

/** 开局补给三选一：只在首次编队确认后发放一次，重复调用不叠加（'none'=老档占位，可被真实选择覆盖一次）。 */
export function applyStarterPack(state: CampaignState, kind: StarterPackKind): CampaignState {
  if (state.starterChoice && state.starterChoice !== 'none') return state;
  const next = { ...state };
  if (kind === 'ration') next.rations = state.rations + 2;
  else if (kind === 'water') next.waters = state.waters + 2;
  else next.medkits = state.medkits + 1;
  next.starterChoice = kind;
  return next;
}

/**
 * 确定性挑选 1 个错误选项索引，用于「呼唤救援」信号弹排除错项。
 */
export function pickEliminationIndex(
  options: Array<{ value: string | number }>,
  answer: string | number,
  alreadyEliminated: number[] = []
): number {
  const wrongIndices = options
    .map((o, i) => ({ val: String(o.value), i }))
    .filter(({ val, i }) => val !== String(answer) && !alreadyEliminated.includes(i));
  if (!wrongIndices.length) return -1;
  return wrongIndices[0].i;
}

/**
 * 写实拉丝枪铁 / 琥珀 / 翡翠战术弹匣与脉冲卡宾 SVG 图标（零 Emoji）。
 */
export function renderAmmoIconSvg(size = 28): string {
  return `<svg class="ammo-svg-icon" viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="能量弹匣">
    <defs>
      <linearGradient id="am_body" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="48%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#0B1119"/>
      </linearGradient>
      <linearGradient id="am_core" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="55%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
      <linearGradient id="am_rail" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="6" fill="#0B1016" stroke="rgba(245,158,11,0.38)" stroke-width="1.2"/>
    <path d="M17 8h15l2 5v20l-5 8H19l-5-10V13z" fill="url(#am_body)" stroke="#64748B" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="17" y="13" width="14" height="3" rx="1" fill="url(#am_rail)"/>
    <rect x="19" y="19" width="10" height="3.2" rx="1" fill="url(#am_core)"/>
    <rect x="19" y="24.2" width="10" height="3.2" rx="1" fill="url(#am_core)" opacity="0.9"/>
    <rect x="19" y="29.4" width="10" height="3.2" rx="1" fill="#10B981"/>
    <line x1="20" y1="36.5" x2="28" y2="36.5" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="33.5" cy="14" r="1.7" fill="#10B981"/>
    <path d="M14 21h-2.5v8H14" fill="none" stroke="#94A3B8" stroke-width="1.4"/>
  </svg>`;
}
