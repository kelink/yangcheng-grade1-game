import type { CampaignState } from '../campaign/campaign.ts';

export type Semester = '1A' | '1B';
export type Subject = 'cn' | 'math' | 'en';
export type BattleTheme = 'delta' | 'titan' | 'eggy' | 'pvz';
export type NpcExpression = 'idle' | 'hype' | 'shock' | 'laugh' | 'proud';
export type Difficulty = 'easy' | 'normal' | 'challenge';
export type PracticeLength = 8 | 12 | 16;
export type Rarity = 'R' | 'SR' | 'SSR' | 'UR';
export type MiniGameMode =
  | 'blend'
  | 'trace_cn'
  | 'math_lab'
  | 'speak_en'
  | 'trace_en'
  | 'eggy_runner'
  | 'plant_blaster'
  | 'neon_rush_3d';

export type ArcadeRunMode = 'quiz' | 'burst';

export interface AudioSettings {
  zhVoiceURI: string;
  enVoiceURI: string;
  speed: 'slow' | 'normal' | 'brisk';
  sfxOn: boolean;
  speechOn: boolean;
  bgmOn: boolean;
  praiseVoiceOn: boolean;
  npcEnabled: boolean;
  reduceMotion?: boolean;
  shakeStrength?: number;
  reduceFlash?: boolean;
}

export interface UnitStats {
  runs: number;
  bestAccuracy: number;
  stars: number;
}

export interface HistoryEntry {
  at?: string;
  date?: string;
  mode?: string;
  unitId?: string | null;
  subject?: Subject | 'all';
  correct?: number;
  total?: number;
  accuracy?: number;
  stars?: number;
  coins?: number;
  arcadeGame?: string;
  tier?: string;
  [key: string]: unknown;
}

export interface ArcadeStats {
  runs: number;
  bestScore: number;
  bestCombo: number;
  bestTier: string;
  totalCoins: number;
}

export interface SaveDataV7 {
  totalStars: number;
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  bySubject: Record<Subject, { answered: number; correct: number }>;
  unitStats: Record<string, UnitStats>;
  firstClearedUnits: Record<string, boolean>;
  badges: string[];
  history: HistoryEntry[];
  weakSpots: unknown[];
  today: { date: string; answered: number; correct: number };
  grade: number;
  semester: Semester;
  subject: Subject;
  difficulty: Difficulty;
  practiceLength: PracticeLength;
  battleTheme: BattleTheme;
  coins: number;
  cards: Record<string, number>;
  arcadeStats: Record<string, ArcadeStats>;
  campaign?: CampaignState;
  soundOn: boolean;
  speechOn: boolean;
  audioSettings: AudioSettings;
  saveVersion?: number;
  [key: string]: unknown;
}

export interface GradeMeta {
  id: number;
  label: string;
  sub: string;
  icon: string;
  unlocked: boolean;
  accent: string;
}

export interface SemesterMeta {
  id: Semester;
  label: string;
  short: string;
  icon: string;
  desc: string;
}

export interface SubjectMeta {
  id: Subject;
  name: string;
  textbook: string;
  icon: string;
  tagline: string;
  theme: string;
  accent: string;
}

export interface BattleThemeMeta {
  id: BattleTheme;
  name: string;
  short: string;
  tagline: string;
  heroName: string;
  bossName: string;
  ultimateName: string;
  seriesId: string;
  icon: string;
  accent: string;
  accent2: string;
  bgTint: string;
  borderGlow: string;
  previewLine: string;
}

export interface Unit {
  id: string;
  grade?: number;
  semester: Semester;
  subject: Subject;
  order: number;
  title: string;
  shortTitle?: string;
  icon?: string;
  desc?: string;
  textbookRef?: string;
  isExtra?: boolean;
  tags?: string[];
  [key: string]: unknown;
}

export interface Question {
  id?: string;
  key?: string;
  subject: Subject;
  unitId?: string;
  unitLabel?: string;
  kind: string;
  tag?: string;
  prompt: string;
  display?: string;
  sub?: string;
  hint?: string;
  explain?: string;
  options: Array<string | number>;
  answer: string | number;
  speakText?: string;
  speakLang?: string;
  visual?: Record<string, unknown>;
  mathAnim?: Record<string, unknown>;
  trace?: Record<string, unknown>;
  blend?: Record<string, unknown>;
  speak?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface NpcProfile {
  id: BattleTheme;
  name: string;
  shortName: string;
  role: string;
  accent: string;
  accent2: string;
  bg: string;
}

export interface MiniGameBriefing {
  id: string;
  title: string;
  shortTitle?: string;
  icon?: string;
  tag: string;
  accent: string;
  principle: {
    heading: string;
    points: string[];
  };
  method: {
    heading: string;
    steps: string[];
  };
  goal: string;
  diagramType: string;
}

export interface CardSeriesMeta {
  id: string;
  name: string;
  short: string;
  icon: string;
  desc: string;
  accent: string;
  bgGrad?: string;
}

export interface CardMeta {
  id: string;
  series: string;
  name: string;
  rarity: Rarity;
  desc?: string;
  badge?: string;
  tag?: string;
  [key: string]: unknown;
}

export interface RankTier {
  min: number;
  tier: string;
  label: string;
  color: string;
}
