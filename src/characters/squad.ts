import type { NpcExpression } from '../types/index.ts';
import { getSkin, type SkinSlot } from '../storage/skins.ts';

export type SquadRole = 'hero' | 'runner' | 'target' | 'npc';

export interface SquadMemberMeta {
  role: SquadRole;
  name: string;
  callsign: string;
  title: string;
  specialty: string;
  desc: string;
  accent: string;
  accent2: string;
  portraitFile: string;
  cardFile: string;
  code: string;
}

export const SQUAD_EXPRESSIONS: NpcExpression[] = ['idle', 'hype', 'shock', 'laugh', 'proud'];

export const SQUAD_MEMBERS: Record<SquadRole, SquadMemberMeta> = {
  hero: {
    role: 'hero',
    name: '苍鹰',
    callsign: 'KESTREL',
    title: '先锋队长',
    specialty: '目标锁定 · 正面突破',
    desc: '佩戴琥珀战术目镜与钛金护肩，带领小队突破每一道知识防线。',
    accent: '#F59E0B',
    accent2: '#10B981',
    portraitFile: './characters/hero.webp',
    cardFile: './characters/hero-card.webp',
    code: 'OP-01',
  },
  runner: {
    role: 'runner',
    name: '疾风',
    callsign: 'SWIFT',
    title: '突击尖兵',
    specialty: '三线切道 · 高速突防',
    desc: '流线型翡翠扫描头盔配推进背包，三线战术突防第一速。',
    accent: '#10B981',
    accent2: '#F59E0B',
    portraitFile: './characters/runner.webp',
    cardFile: './characters/runner-card.webp',
    code: 'OP-02',
  },
  target: {
    role: 'target',
    name: '铁隼',
    callsign: 'IRONHAWK',
    title: '巡逻侦察靶机',
    specialty: '低空悬停 · 拦截靶标',
    desc: '六边形装甲机身配双侧涵道旋翼，雷达拦截行动核心靶标。',
    accent: '#F59E0B',
    accent2: '#EF4444',
    portraitFile: './characters/target.webp',
    cardFile: './characters/target-card.webp',
    code: 'OP-03',
  },
  npc: {
    role: 'npc',
    name: '云雀',
    callsign: 'LARK',
    title: '战术情报官',
    specialty: '全域雷达 · 语音领航',
    desc: '全程无线电陪练，随时播报任务情报、解题技巧与高光连击。',
    accent: '#10B981',
    accent2: '#F59E0B',
    portraitFile: './characters/npc.webp',
    cardFile: './characters/npc-card.webp',
    code: 'OP-04',
  },
};

export const SQUAD_LIST: SquadMemberMeta[] = [
  SQUAD_MEMBERS.hero,
  SQUAD_MEMBERS.runner,
  SQUAD_MEMBERS.target,
  SQUAD_MEMBERS.npc,
];

function escAttr(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeUid(raw: string | undefined, role: string, expr = 'idle'): string {
  const clean = String(raw || '0').replace(/[^a-zA-Z0-9_]/g, '');
  return `sq_${role}_${expr}_${clean}`;
}

export function getSquadMember(role: SquadRole): SquadMemberMeta {
  return SQUAD_MEMBERS[role] || SQUAD_MEMBERS.hero;
}

export function getCharacterPortraitUrl(role: SquadRole): string {
  if (role === 'hero' || role === 'runner' || role === 'target') {
    const custom = getSkin(role as SkinSlot);
    if (custom) return custom;
  }
  return SQUAD_MEMBERS[role].portraitFile;
}

export function getCharacterCardUrl(role: SquadRole): string {
  if (role === 'hero' || role === 'runner' || role === 'target') {
    const custom = getSkin(role as SkinSlot);
    if (custom) return custom;
  }
  return SQUAD_MEMBERS[role].cardFile;
}

function renderLarkEyes(expr: NpcExpression): string {
  if (expr === 'laugh') {
    return `
      <path d="M27.5 41.5 Q32.5 36.2 37.5 41.5" fill="none" stroke="#1E293B" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M42.5 41.5 Q47.5 36.2 52.5 41.5" fill="none" stroke="#1E293B" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  if (expr === 'shock') {
    return `
      <circle cx="32.5" cy="40.5" r="4.8" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
      <circle cx="47.5" cy="40.5" r="4.8" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
      <circle cx="32.5" cy="40.5" r="2" fill="#0F172A"/>
      <circle cx="47.5" cy="40.5" r="2" fill="#0F172A"/>
      <circle cx="33.8" cy="39.2" r="0.9" fill="#FFFFFF"/>
      <circle cx="48.8" cy="39.2" r="0.9" fill="#FFFFFF"/>`;
  }
  if (expr === 'hype') {
    return `
      <polygon points="32.5,35.5 34.1,38.8 37.8,39.2 35.1,41.6 35.9,45.2 32.5,43.3 29.1,45.2 29.9,41.6 27.2,39.2 30.9,38.8" fill="#FDE047" stroke="#92400E" stroke-width="1"/>
      <polygon points="47.5,35.5 49.1,38.8 52.8,39.2 50.1,41.6 50.9,45.2 47.5,43.3 44.1,45.2 44.9,41.6 42.2,39.2 45.9,38.8" fill="#FDE047" stroke="#92400E" stroke-width="1"/>`;
  }
  if (expr === 'proud') {
    return `
      <ellipse cx="32.5" cy="40.8" rx="4.4" ry="3.4" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.3"/>
      <ellipse cx="47.5" cy="40.8" rx="4.4" ry="3.4" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.3"/>
      <circle cx="33" cy="41.1" r="2.1" fill="#78350F"/>
      <circle cx="48" cy="41.1" r="2.1" fill="#78350F"/>
      <circle cx="33.8" cy="40" r="0.9" fill="#FFFFFF"/>
      <circle cx="48.8" cy="40" r="0.9" fill="#FFFFFF"/>
      <path d="M27 36.8 L37.5 35.5" stroke="#1E293B" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M42.5 35.5 L53 36.8" stroke="#1E293B" stroke-width="1.9" stroke-linecap="round"/>`;
  }
  return `
    <ellipse cx="32.5" cy="40.8" rx="4.3" ry="4.6" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.3"/>
    <ellipse cx="47.5" cy="40.8" rx="4.3" ry="4.6" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.3"/>
    <circle cx="33.1" cy="41.2" r="2.5" fill="#78350F"/>
    <circle cx="48.1" cy="41.2" r="2.5" fill="#78350F"/>
    <circle cx="34" cy="39.6" r="1.1" fill="#FFFFFF"/>
    <circle cx="49" cy="39.6" r="1.1" fill="#FFFFFF"/>`;
}

function renderLarkMouth(expr: NpcExpression): string {
  if (expr === 'hype') {
    return `<path d="M34.5 49 Q40 56.5 45.5 49 Z" fill="#FB7185" stroke="#7C2D12" stroke-width="1.3" stroke-linejoin="round"/>`;
  }
  if (expr === 'shock') {
    return `<ellipse cx="40" cy="51.2" rx="3.4" ry="4.2" fill="#BE123C" stroke="#7C2D12" stroke-width="1.3"/>`;
  }
  if (expr === 'laugh') {
    return `<path d="M33.5 48.8 Q40 56.2 46.5 48.8 Z" fill="#F43F5E" stroke="#7C2D12" stroke-width="1.3"/>
      <path d="M36 50.2 Q40 52.8 44 50.2" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>`;
  }
  if (expr === 'proud') {
    return `<path d="M35 50.5 Q40.5 53.8 46.2 48.2" fill="none" stroke="#7C2D12" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  return `<path d="M35.5 49.5 Q40 53.5 44.5 49.5" fill="none" stroke="#7C2D12" stroke-width="1.8" stroke-linecap="round"/>`;
}

/**
 * Crisp cel-shaded layered vector fallback portraits for all 4 Delta squad characters.
 * Readable at both 48px HUD icons and 160px showcase frames. Zero emojis.
 */
export function renderSquadAvatarSvg(
  role: SquadRole,
  opts?: { expression?: NpcExpression; uid?: string; size?: number; className?: string }
): string {
  const expr: NpcExpression =
    opts?.expression && SQUAD_EXPRESSIONS.includes(opts.expression) ? opts.expression : 'idle';
  const uid = safeUid(opts?.uid, role, expr);
  const size = opts?.size || 80;
  const cls = escAttr(opts?.className || 'squad-avatar-svg');

  if (role === 'hero') {
    // 苍鹰 KESTREL — 先锋队长
    return `<svg class="${cls}" viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="苍鹰 KESTREL">
      <defs>
        <radialGradient id="${uid}_bg" cx="48%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#1A2C2A"/><stop offset="100%" stop-color="#080B0F"/>
        </radialGradient>
        <linearGradient id="${uid}_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FDE68A"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#10B981"/>
        </linearGradient>
        <linearGradient id="${uid}_visor" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FEF3C7"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#D97706"/>
        </linearGradient>
        <linearGradient id="${uid}_armor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="url(#${uid}_rim)" stroke-width="2.6"/>
      <polygon points="10,74 18,54 32,48 48,48 62,54 70,74" fill="url(#${uid}_armor)" stroke="#080B0F" stroke-width="2"/>
      <polygon points="15,56 27,50 28,62 14,66" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.5"/>
      <polygon points="65,56 53,50 52,62 66,66" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.5"/>
      <path d="M29 52 L40 60 L51 52" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="40,61 44,65 40,69 36,65" fill="#F59E0B" stroke="#080B0F" stroke-width="1.2"/>
      <path d="M26 37 Q26 20 40 20 Q54 20 54 37 L53 48 Q40 56 27 48 Z" fill="#FCD9B6" stroke="#1E293B" stroke-width="1.7"/>
      <path d="M21 31 L25 18 L34 22 L41 11 L47 21 L56 17 L59 31 L54 26 L44 27 L40 22 L32 27 L25 26 Z" fill="#334155" stroke="#0F172A" stroke-width="1.7" stroke-linejoin="round"/>
      <polygon points="22,29 58,29 54,37 26,37" fill="url(#${uid}_visor)" stroke="#0F172A" stroke-width="1.7"/>
      <line x1="27" y1="31.5" x2="39" y2="31.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
      <circle cx="33" cy="42.5" r="2.2" fill="#0F172A"/>
      <circle cx="47" cy="42.5" r="2.2" fill="#0F172A"/>
      <circle cx="33.8" cy="41.8" r="0.8" fill="#FFFFFF"/>
      <circle cx="47.8" cy="41.8" r="0.8" fill="#FFFFFF"/>
      <path d="M34.5 49 Q41 52.5 47 47.8" fill="none" stroke="#7C2D12" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`;
  }

  if (role === 'runner') {
    // 疾风 SWIFT — 突击尖兵
    return `<svg class="${cls}" viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="疾风 SWIFT">
      <defs>
        <radialGradient id="${uid}_bg" cx="46%" cy="32%" r="74%">
          <stop offset="0%" stop-color="#0C2E24"/><stop offset="100%" stop-color="#080B0F"/>
        </radialGradient>
        <linearGradient id="${uid}_strip" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#059669"/><stop offset="50%" stop-color="#6EE7B7"/><stop offset="100%" stop-color="#10B981"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="#10B981" stroke-width="2.6"/>
      <path d="M30 48 Q16 42 7 47 Q17 50 28 53 Z" fill="#10B981" stroke="#064E3B" stroke-width="1.3"/>
      <path d="M32 51 Q18 51 11 58 Q22 57 32 55 Z" fill="#34D399" stroke="#064E3B" stroke-width="1.2"/>
      <path d="M18 72 L25 53 L56 50 L62 72 Z" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.9"/>
      <path d="M29 53 L52 51 L48 64 L32 65 Z" fill="#1E293B"/>
      <line x1="25" y1="59" x2="55" y2="57" stroke="#10B981" stroke-width="2"/>
      <polygon points="15,58 22,55 18,67" fill="#F59E0B"/>
      <g transform="rotate(6 42 35)">
        <ellipse cx="42" cy="36" rx="18" ry="17" fill="#334155" stroke="#0F172A" stroke-width="2"/>
        <path d="M29 36 Q42 30 55 36 L53 48 Q42 54 31 48 Z" fill="#FCD9B6" stroke="#0F172A" stroke-width="1.5"/>
        <rect x="27" y="25" width="30" height="5.5" rx="2.7" fill="url(#${uid}_strip)" stroke="#064E3B" stroke-width="1"/>
        <circle cx="38" cy="40.5" r="2.2" fill="#0F172A"/>
        <circle cx="48" cy="40.5" r="2.2" fill="#0F172A"/>
        <circle cx="38.8" cy="39.8" r="0.8" fill="#FFFFFF"/>
        <circle cx="48.8" cy="39.8" r="0.8" fill="#FFFFFF"/>
        <path d="M38 46 Q43.5 49.5 49 45.2" fill="none" stroke="#7C2D12" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="22" y="34" width="6" height="10" rx="3" fill="#1E293B" stroke="#10B981" stroke-width="1.4"/>
      </g>
    </svg>`;
  }

  if (role === 'target') {
    // 铁隼 IRONHAWK — 巡逻侦察靶机
    return `<svg class="${cls}" viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="铁隼 IRONHAWK">
      <defs>
        <radialGradient id="${uid}_bg" cx="50%" cy="46%" r="68%">
          <stop offset="0%" stop-color="#221A10"/><stop offset="100%" stop-color="#080B0F"/>
        </radialGradient>
        <radialGradient id="${uid}_eye" cx="42%" cy="38%" r="58%">
          <stop offset="0%" stop-color="#FEF3C7"/><stop offset="45%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/>
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="#F59E0B" stroke-width="2.6"/>
      <ellipse cx="14" cy="41" rx="9" ry="5.2" fill="#334155" stroke="#0F172A" stroke-width="1.7"/>
      <ellipse cx="14" cy="44" rx="7" ry="2.2" fill="#F59E0B" opacity="0.65"/>
      <ellipse cx="66" cy="41" rx="9" ry="5.2" fill="#334155" stroke="#0F172A" stroke-width="1.7"/>
      <ellipse cx="66" cy="44" rx="7" ry="2.2" fill="#F59E0B" opacity="0.65"/>
      <line x1="33" y1="21" x2="33" y2="14" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/>
      <line x1="47" y1="21" x2="47" y2="14" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/>
      <polygon points="28,21 52,21 59,29 59,51 52,59 28,59 21,51 21,29" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
      <polygon points="31,26 49,26 54,32 54,48 49,54 31,54 26,48 26,32" fill="#1E293B" stroke="#CBD5E1" stroke-width="1.5"/>
      <line x1="25" y1="25" x2="30" y2="21" stroke="#F59E0B" stroke-width="2.4"/>
      <line x1="50" y1="21" x2="55" y2="25" stroke="#F59E0B" stroke-width="2.4"/>
      <line x1="25" y1="55" x2="30" y2="59" stroke="#F59E0B" stroke-width="2.4"/>
      <line x1="50" y1="59" x2="55" y2="55" stroke="#F59E0B" stroke-width="2.4"/>
      <circle cx="40" cy="40" r="10.5" fill="url(#${uid}_eye)" stroke="#0F172A" stroke-width="2"/>
      <circle cx="40" cy="40" r="4.5" fill="#78350F" opacity="0.45"/>
      <circle cx="37" cy="36.5" r="2.6" fill="#FFFFFF" opacity="0.72"/>
      <circle cx="29" cy="40" r="1.8" fill="#10B981"/>
      <circle cx="51" cy="40" r="1.8" fill="#10B981"/>
    </svg>`;
  }

  // npc: 云雀 LARK — 战术情报官 (5 distinct expressions)
  const rimCol = expr === 'hype' || expr === 'proud' ? '#FDE68A' : expr === 'shock' ? '#EF4444' : '#10B981';
  return `<svg class="${cls} expr-${expr}" viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="云雀 LARK">
    <defs>
      <radialGradient id="${uid}_bg" cx="46%" cy="32%" r="74%">
        <stop offset="0%" stop-color="#0B2E26"/><stop offset="100%" stop-color="#080B0F"/>
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="${rimCol}" stroke-width="2.6"/>
    <path d="M18 46 Q18 18 40 17 Q62 18 62 46 Q62 56 54 57 L26 57 Q18 56 18 46 Z" fill="#1E293B" stroke="#0F172A" stroke-width="1.8"/>
    <path d="M22 72 L27 56 L53 56 L58 72 Z" fill="#334155" stroke="#0F172A" stroke-width="1.8"/>
    <path d="M31 56 Q40 62 49 56 L47 64 Q40 68 33 64 Z" fill="#10B981" stroke="#064E3B" stroke-width="1.3"/>
    <polygon points="48,62 52,65 48,68 44,65" fill="#F59E0B"/>
    <path d="M20 39 Q20 18 40 18 Q60 18 60 39" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="40" cy="42" rx="15" ry="15.5" fill="#FCD9B6" stroke="#1E293B" stroke-width="1.5"/>
    <path d="M24 35 Q30 22 40 23 Q50 22 56 35 L52 31 Q44 33 38 27 Q32 33 24 35 Z" fill="#243447" stroke="#0F172A" stroke-width="1.3"/>
    <polygon points="47,26 53,23 51,29" fill="#10B981" stroke="#064E3B" stroke-width="1"/>
    <rect x="25.5" y="36" width="13.5" height="9" rx="3" fill="rgba(245,158,11,0.16)" stroke="#F59E0B" stroke-width="1.6"/>
    <rect x="41" y="36" width="13.5" height="9" rx="3" fill="rgba(245,158,11,0.16)" stroke="#F59E0B" stroke-width="1.6"/>
    <line x1="39" y1="40.5" x2="41" y2="40.5" stroke="#F59E0B" stroke-width="1.6"/>
    <circle cx="28" cy="46.5" r="2.6" fill="#FB7185" opacity="0.45"/>
    <circle cx="52" cy="46.5" r="2.6" fill="#FB7185" opacity="0.45"/>
    ${renderLarkEyes(expr)}
    ${renderLarkMouth(expr)}
    <rect x="14" y="34" width="7" height="14" rx="3.5" fill="#1E293B" stroke="#10B981" stroke-width="1.7"/>
    <rect x="59" y="34" width="7" height="14" rx="3.5" fill="#1E293B" stroke="#10B981" stroke-width="1.7"/>
    <path d="M60 45 Q55 54 45 52" fill="none" stroke="#94A3B8" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="44" cy="52" r="2" fill="#0F172A" stroke="#10B981" stroke-width="1.1"/>
  </svg>`;
}

/**
 * Renders a framed squad portrait preferring the local generated ./characters/<role>.webp
 * (or custom uploaded skin) with seamless instant fallback to the cel-shaded SVG below.
 */
export function renderSquadPortraitHtml(
  role: SquadRole,
  opts?: {
    size?: number;
    expression?: NpcExpression;
    uid?: string;
    shape?: 'circle' | 'chamfer';
    className?: string;
    alt?: string;
  }
): string {
  const member = getSquadMember(role);
  const size = opts?.size || 56;
  const shape = opts?.shape || 'circle';
  const expr = opts?.expression || 'idle';
  const src = getCharacterPortraitUrl(role);
  const alt = escAttr(opts?.alt || `${member.name} ${member.callsign}`);
  const cls = escAttr(`squad-portrait shape-${shape} role-${role} expr-${expr} ${opts?.className || ''}`.trim());
  const svg = renderSquadAvatarSvg(role, {
    expression: expr,
    uid: opts?.uid,
    size,
    className: 'squad-portrait-svg',
  });

  return `<span class="${cls}" style="width:${size}px;height:${size}px;--sq-accent:${member.accent};" data-squad-role="${role}">
    ${svg}
    <img class="squad-portrait-img" src="${escAttr(src)}" alt="${alt}" width="${size}" height="${size}" loading="eager" decoding="async" onerror="this.remove()" />
  </span>`;
}
