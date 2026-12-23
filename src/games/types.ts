import type { ArcadeRunMode, BattleTheme, NpcExpression, Subject } from '../types/index.ts';

export type ArcadeGameId = 'eggy_runner' | 'plant_blaster' | 'neon_rush_3d';

export interface ArcadeQuestion {
  id: string;
  subject: Subject;
  unitId: string;
  unitLabel: string;
  kind: string;
  prompt: string;
  display?: string;
  hint: string;
  explain: string;
  choices: [string, string, string];
  correctIndex: 0 | 1 | 2;
  answer: string;
  speakText?: string;
  speakLang?: string;
}

export interface ArcadeGameMeta {
  id: ArcadeGameId;
  engine: 'Phaser 3' | 'Three.js';
  dimension: '2D' | '3D';
  title: string;
  shortTitle: string;
  subtitle: string;
  themeId: BattleTheme;
  accent: string;
  accent2: string;
  icon: string;
  controlsHint: string;
  badge: string;
  roundLength: number;
}

export interface ArcadeHudSnapshot {
  mode?: ArcadeRunMode;
  timeLeftSec?: number;
  durationSec?: number;
  hits?: number;
  index: number;
  total: number;
  score: number;
  combo: number;
  maxCombo: number;
  correct: number;
  wrong: number;
  shield: number;
  maxShield: number;
  question: ArcadeQuestion | null;
  // 本局判定为答错时孩子实际选中的卡片序号，供答题卡红/绿高亮使用
  pickedIndex?: 0 | 1 | 2;
  statusText: string;
  statusTone: 'neutral' | 'good' | 'bad' | 'hype';
  speedLabel?: string;
  specialCharge?: number;
  specialReady?: boolean;
  specialLabel?: string;
}

export interface ArcadeResult {
  mode?: ArcadeRunMode;
  hits?: number;
  gameId: ArcadeGameId;
  score: number;
  correct: number;
  wrong: number;
  total: number;
  accuracy: number;
  maxCombo: number;
  tier: 'SSS' | 'SS' | 'S' | 'A' | 'B';
  tierLabel: string;
  tierColor: string;
  starsEarned: number;
  coinsEarned: number;
  durationSec: number;
  aborted?: boolean;
  subject: Subject | 'mix';
  unitId: string | null;
  unitLabel: string;
}

export interface ArcadeCallbacks {
  onHudUpdate: (snapshot: ArcadeHudSnapshot) => void;
  onNpcReact: (expr: NpcExpression, line: string, badge?: string) => void;
  onSfx: (
    event:
      | 'lane'
      | 'fire'
      | 'gate_ok'
      | 'gate_bad'
      | 'crystal'
      | 'boost'
      | 'shield'
      | 'combo'
      | 'finish',
    combo?: number
  ) => void;
  onSpeak?: (text: string, lang?: string) => void;
  onComplete: (result: ArcadeResult) => void;
  onError?: (err: Error) => void;
}

export interface ArcadeLaunchOptions {
  mode?: ArcadeRunMode;
  durationSec?: number;
  container: HTMLElement;
  questions: ArcadeQuestion[];
  themeId: BattleTheme;
  subject: Subject | 'mix';
  unitId: string | null;
  unitLabel: string;
  accessibility?: {
    reduceMotion?: boolean;
    shakeStrength?: number;
    reduceFlash?: boolean;
  };
  callbacks: ArcadeCallbacks;
}

export interface ArcadeController {
  destroy: () => void;
  setLane?: (lane: 0 | 1 | 2) => void;
  moveLane?: (delta: -1 | 1) => void;
  fire?: () => void;
  triggerSpecial?: () => void;
  finishNow?: () => void;
  pause?: () => void;
  resume?: () => void;
}
