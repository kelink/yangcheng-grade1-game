// @ts-nocheck
/**
 * 《羊城超能特训营 · 知识大乱斗》v7 NPC 任务提示系统与课前原理简报模块
 * - 4 位原创主题适配纯矢量 SVG NPC × 5 种表情（零 emoji）
 * - 覆盖全部 5 大专项小游戏 + 3 款全新 2D/3D 街机大挑战课前简报！
 */
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const EXPRESSIONS = ['idle', 'hype', 'shock', 'laugh', 'proud'];

// ==================== 1. 四大主题 NPC 档案 ====================
const NPC_PROFILES = {
  titan: {
    id: 'titan',
    name: '星际播音鹅·阿强',
    shortName: '播音鹅阿强',
    role: '宇宙主线官',
    accent: '#a855f7',
    accent2: '#38bdf8',
    bg: '#1c123a',
  },
  delta: {
    id: 'delta',
    name: '情报菜鸟·小墩墩',
    shortName: '菜鸟小墩墩',
    role: '特战播报员',
    accent: '#10b981',
    accent2: '#fbbf24',
    bg: '#0c241d',
  },
  eggy: {
    id: 'eggy',
    name: '滑坡裁判蛋·圆溜溜',
    shortName: '裁判圆溜溜',
    role: '赛道解说员',
    accent: '#f472b6',
    accent2: '#fde047',
    bg: '#2c122e',
  },
  pvz: {
    id: 'pvz',
    name: '加班向日葵·阳阳子',
    shortName: '向日葵阳阳子',
    role: '草坪值班长',
    accent: '#84cc16',
    accent2: '#facc15',
    bg: '#18290d',
  },
};

function getNpcProfile(themeId) {
  return NPC_PROFILES[themeId] || NPC_PROFILES.titan;
}

// ==================== 2. 4×5 纯矢量 SVG NPC 头像（零 emoji） ====================
function renderEyes(cx, cy, spread, expr, style) {
  const lx = cx - spread;
  const rx = cx + spread;
  const s = style || {};
  const pupilColor = s.pupil || '#0f172a';
  const white = s.white || '#ffffff';

  if (expr === 'laugh') {
    return `
      <path d="M ${lx - 5.5} ${cy + 1} Q ${lx} ${cy - 5.5} ${lx + 5.5} ${cy + 1}" fill="none" stroke="${pupilColor}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M ${rx - 5.5} ${cy + 1} Q ${rx} ${cy - 5.5} ${rx + 5.5} ${cy + 1}" fill="none" stroke="${pupilColor}" stroke-width="2.6" stroke-linecap="round"/>
    `;
  }
  if (expr === 'shock') {
    return `
      <circle cx="${lx}" cy="${cy}" r="6.2" fill="${white}" stroke="${pupilColor}" stroke-width="1.8"/>
      <circle cx="${rx}" cy="${cy}" r="6.2" fill="${white}" stroke="${pupilColor}" stroke-width="1.8"/>
      <circle cx="${lx}" cy="${cy}" r="2.2" fill="${pupilColor}"/>
      <circle cx="${rx}" cy="${cy}" r="2.2" fill="${pupilColor}"/>
      <circle cx="${lx + 1.5}" cy="${cy - 1.5}" r="1" fill="${white}"/>
      <circle cx="${rx + 1.5}" cy="${cy - 1.5}" r="1" fill="${white}"/>
    `;
  }
  if (expr === 'hype') {
    return `
      <polygon points="${lx},${cy - 5.5} ${lx + 1.8},${cy - 1.6} ${lx + 5.8},${cy - 1.2} ${lx + 2.6},${cy + 1.5} ${lx + 3.6},${cy + 5.5} ${lx},${cy + 3.2} ${lx - 3.6},${cy + 5.5} ${lx - 2.6},${cy + 1.5} ${lx - 5.8},${cy - 1.2} ${lx - 1.8},${cy - 1.6}" fill="#fde047" stroke="${pupilColor}" stroke-width="1.1"/>
      <polygon points="${rx},${cy - 5.5} ${rx + 1.8},${cy - 1.6} ${rx + 5.8},${cy - 1.2} ${rx + 2.6},${cy + 1.5} ${rx + 3.6},${cy + 5.5} ${rx},${cy + 3.2} ${rx - 3.6},${cy + 5.5} ${rx - 2.6},${cy + 1.5} ${rx - 5.8},${cy - 1.2} ${rx - 1.8},${cy - 1.6}" fill="#fde047" stroke="${pupilColor}" stroke-width="1.1"/>
    `;
  }
  if (expr === 'proud') {
    return `
      <ellipse cx="${lx}" cy="${cy}" rx="5" ry="3.8" fill="${white}" stroke="${pupilColor}" stroke-width="1.4"/>
      <ellipse cx="${rx}" cy="${cy}" rx="5" ry="3.8" fill="${white}" stroke="${pupilColor}" stroke-width="1.4"/>
      <circle cx="${lx + 0.5}" cy="${cy + 0.4}" r="2.2" fill="${pupilColor}"/>
      <circle cx="${rx + 0.5}" cy="${cy + 0.4}" r="2.2" fill="${pupilColor}"/>
      <path d="M ${lx - 5.5} ${cy - 2} L ${lx + 5.5} ${cy - 3.4}" stroke="${pupilColor}" stroke-width="2" stroke-linecap="round"/>
      <path d="M ${rx - 5.5} ${cy - 3.4} L ${rx + 5.5} ${cy - 2}" stroke="${pupilColor}" stroke-width="2" stroke-linecap="round"/>
    `;
  }
  // idle
  return `
    <circle cx="${lx}" cy="${cy}" r="5.2" fill="${white}" stroke="${pupilColor}" stroke-width="1.3"/>
    <circle cx="${rx}" cy="${cy}" r="5.2" fill="${white}" stroke="${pupilColor}" stroke-width="1.3"/>
    <circle cx="${lx + 0.8}" cy="${cy + 0.4}" r="2.8" fill="${pupilColor}"/>
    <circle cx="${rx + 0.8}" cy="${cy + 0.4}" r="2.8" fill="${pupilColor}"/>
    <circle cx="${lx + 2}" cy="${cy - 1.2}" r="1.2" fill="${white}"/>
    <circle cx="${rx + 2}" cy="${cy - 1.2}" r="1.2" fill="${white}"/>
  `;
}

function renderMouth(cx, cy, expr, color) {
  const c = color || '#7c2d12';
  if (expr === 'hype') {
    return `<path d="M ${cx - 6.5} ${cy - 1} Q ${cx} ${cy + 9} ${cx + 6.5} ${cy - 1} Z" fill="#fb7185" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  if (expr === 'shock') {
    return `<ellipse cx="${cx}" cy="${cy + 2.5}" rx="4.2" ry="5.2" fill="#be123c" stroke="${c}" stroke-width="1.5"/>`;
  }
  if (expr === 'laugh') {
    return `<path d="M ${cx - 7.5} ${cy - 1} Q ${cx} ${cy + 8.5} ${cx + 7.5} ${cy - 1} Z" fill="#f43f5e" stroke="${c}" stroke-width="1.6"/><path d="M ${cx - 4.5} ${cy + 0.4} Q ${cx} ${cy + 3.5} ${cx + 4.5} ${cy + 0.4}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
  }
  if (expr === 'proud') {
    return `<path d="M ${cx - 5.5} ${cy + 2} Q ${cx + 1.5} ${cy + 6} ${cx + 7} ${cy - 1.5}" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round"/>`;
  }
  return `<path d="M ${cx - 4.5} ${cy} Q ${cx} ${cy + 4.8} ${cx + 4.5} ${cy}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`;
}

function renderNpcAvatar(themeId, expression, uidSuffix) {
  const th = NPC_PROFILES[themeId] ? themeId : 'titan';
  const expr = EXPRESSIONS.includes(expression) ? expression : 'idle';
  const uid = `npc_${th}_${expr}_${String(uidSuffix || '0').replace(/[^a-zA-Z0-9_]/g, '')}`;

  if (th === 'titan') {
    // 星际播音鹅·阿强（紫青迷你太空头盔 + 呆毛天线 + 星星徽章 + 大眼睛）
    const beakOpen = expr === 'hype' || expr === 'laugh' ? 3.5 : expr === 'shock' ? 4.5 : 0;
    const beakSvg = `
      <path d="M 33 43 Q 40 39 47 43 Q 40 ${49 + beakOpen} 33 43 Z" fill="#fb923c" stroke="#9a3412" stroke-width="1.6" stroke-linejoin="round"/>
      ${beakOpen > 0 ? `<ellipse cx="40" cy="45" rx="3.4" ry="${beakOpen * 0.65}" fill="#be123c"/>` : ''}
    `;
    const sparkle = expr === 'hype' || expr === 'proud'
      ? `<polygon points="65,16 66.8,20 71,20.5 67.8,23 68.7,27 65,24.8 61.3,27 62.2,23 59,20.5 63.2,20" fill="#fde047"/>`
      : '';
    return `<svg class="npc-avatar-svg expr-${expr}" viewBox="0 0 80 80" width="56" height="56" role="img" aria-label="星际播音鹅·阿强">
      <defs>
        <radialGradient id="${uid}_bg" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stop-color="#4c1d95"/><stop offset="100%" stop-color="#0f172a"/>
        </radialGradient>
        <linearGradient id="${uid}_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#a855f7"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="url(#${uid}_rim)" stroke-width="3"/>
      <path d="M 40 16 Q 44 6 52 9" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="52.5" cy="9.5" r="3.4" fill="#fde047" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="40" cy="40" r="24" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2.4"/>
      <ellipse cx="40" cy="47" rx="17" ry="18" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.6"/>
      <path d="M 27 25 Q 34 19 42 25" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
      <circle cx="29" cy="45" r="3.6" fill="#fda4af" opacity="0.72"/>
      <circle cx="51" cy="45" r="3.6" fill="#fda4af" opacity="0.72"/>
      ${renderEyes(40, 38, 8.2, expr)}
      ${beakSvg}
      <path d="M 21 63 Q 40 54 59 63 L 57 73 Q 40 77 23 73 Z" fill="#6366f1" stroke="#312e81" stroke-width="1.6"/>
      <polygon points="40,61 41.6,64.8 45.7,65.2 42.6,67.8 43.5,71.8 40,69.6 36.5,71.8 37.4,67.8 34.3,65.2 38.4,64.8" fill="#fde047"/>
      ${sparkle}
    </svg>`;
  }

  if (th === 'delta') {
    // 情报菜鸟·小墩墩（超大战术护目镜 + 歪戴耳麦 + 调皮笑容 + 雷达小徽章）
    const goggleGlow = expr === 'hype' || expr === 'proud' ? '#fde047' : expr === 'shock' ? '#fb7185' : '#34d399';
    return `<svg class="npc-avatar-svg expr-${expr}" viewBox="0 0 80 80" width="56" height="56" role="img" aria-label="情报菜鸟·小墩墩">
      <defs>
        <radialGradient id="${uid}_bg" cx="40%" cy="25%" r="80%">
          <stop offset="0%" stop-color="#064e3b"/><stop offset="100%" stop-color="#022c22"/>
        </radialGradient>
        <linearGradient id="${uid}_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#10b981"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="url(#${uid}_rim)" stroke-width="3"/>
      <path d="M 19 42 Q 19 19 40 19 Q 61 19 61 42" fill="none" stroke="#334155" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="14" y="34" width="8" height="16" rx="4" fill="#10b981" stroke="#064e3b" stroke-width="1.5"/>
      <rect x="58" y="34" width="8" height="16" rx="4" fill="#10b981" stroke="#064e3b" stroke-width="1.5"/>
      <ellipse cx="40" cy="44" rx="19" ry="18" fill="#fde68a" stroke="#b45309" stroke-width="1.6"/>
      <path d="M 22 33 Q 40 19 58 33 L 56 26 Q 40 14 24 26 Z" fill="#1f2937" stroke="#0f172a" stroke-width="1.2"/>
      <rect x="21" y="23" width="17" height="11" rx="5" fill="#0f172a" stroke="${goggleGlow}" stroke-width="2.2"/>
      <rect x="42" y="23" width="17" height="11" rx="5" fill="#0f172a" stroke="${goggleGlow}" stroke-width="2.2"/>
      <line x1="38" y1="28.5" x2="42" y2="28.5" stroke="${goggleGlow}" stroke-width="2.2"/>
      <line x1="25" y1="26" x2="30" y2="26" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
      <line x1="46" y1="26" x2="51" y2="26" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
      <circle cx="27" cy="48" r="3.4" fill="#fb7185" opacity="0.48"/>
      <circle cx="53" cy="48" r="3.4" fill="#fb7185" opacity="0.48"/>
      ${renderEyes(40, 42, 8.2, expr)}
      ${renderMouth(40, 50, expr, '#78350f')}
      <path d="M 19 46 Q 27 57 38 55" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="38.5" cy="55" r="2.6" fill="#0f172a" stroke="#fbbf24" stroke-width="1.2"/>
      <circle cx="55" cy="64" r="6" fill="#064e3b" stroke="#34d399" stroke-width="1.6"/>
      <path d="M 55 64 L 59 60" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="55" cy="64" r="1.4" fill="#fde047"/>
    </svg>`;
  }

  if (th === 'eggy') {
    // 滑坡裁判蛋·圆溜溜（霓虹护目墨镜 + 迷你哨子 + Q弹呆毛）
    const visorColor = expr === 'hype' ? '#fde047' : expr === 'shock' ? '#38bdf8' : expr === 'laugh' ? '#fb7185' : '#22d3ee';
    return `<svg class="npc-avatar-svg expr-${expr}" viewBox="0 0 80 80" width="56" height="56" role="img" aria-label="滑坡裁判蛋·圆溜溜">
      <defs>
        <radialGradient id="${uid}_bg" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stop-color="#831843"/><stop offset="100%" stop-color="#1e1b4b"/>
        </radialGradient>
        <linearGradient id="${uid}_egg" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="55%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="#f472b6" stroke-width="3"/>
      <path d="M 38 17 Q 34 8 42 7 Q 47 7 44 16" fill="#f472b6" stroke="#9d174d" stroke-width="1.4"/>
      <ellipse cx="40" cy="44" rx="22" ry="25" fill="url(#${uid}_egg)" stroke="#b45309" stroke-width="1.8"/>
      <path d="M 21 30 Q 40 24 59 30 L 57 38 Q 40 34 23 38 Z" fill="#1e293b" stroke="${visorColor}" stroke-width="2"/>
      <line x1="25" y1="31.5" x2="36" y2="30" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
      <circle cx="26" cy="49" r="4" fill="#f472b6" opacity="0.5"/>
      <circle cx="54" cy="49" r="4" fill="#f472b6" opacity="0.5"/>
      ${renderEyes(40, 44, 8.6, expr)}
      ${renderMouth(40, 52, expr, '#9a3412')}
      <path d="M 27 64 L 40 69 L 53 64" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="37" y="65" width="9" height="6" rx="3" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>
      <circle cx="47" cy="68" r="2.2" fill="#e2e8f0" stroke="#334155" stroke-width="1.1"/>
      ${expr === 'hype' || expr === 'laugh' ? `<path d="M 60 22 L 66 18 M 62 27 L 69 26" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>` : ''}
    </svg>`;
  }

  // pvz: 加班向日葵·阳阳子（酷炫阳光花瓣头 + 时尚墨镜 + 迷你条纹领带！）
  const petalAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  const petals = petalAngles.map((deg, idx) =>
    `<ellipse cx="40" cy="14" rx="5.2" ry="9" fill="${idx % 2 === 0 ? '#facc15' : '#fbbf24'}" stroke="#a16207" stroke-width="1" transform="rotate(${deg} 40 39)"/>`
  ).join('');
  const glasses = expr === 'shock'
    ? `<g><rect x="24" y="34" width="13" height="8" rx="2.5" fill="#0f172a" opacity="0.28" stroke="#0f172a" stroke-width="1.8"/><rect x="43" y="34" width="13" height="8" rx="2.5" fill="#0f172a" opacity="0.28" stroke="#0f172a" stroke-width="1.8"/></g>`
    : `<g><rect x="23" y="31" width="14.5" height="9.5" rx="3" fill="#0f172a" stroke="#84cc16" stroke-width="1.4"/><rect x="42.5" y="31" width="14.5" height="9.5" rx="3" fill="#0f172a" stroke="#84cc16" stroke-width="1.4"/><line x1="37.5" y1="35" x2="42.5" y2="35" stroke="#0f172a" stroke-width="2.4"/><line x1="26" y1="34" x2="31" y2="34" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/><line x1="45.5" y1="34" x2="50.5" y2="34" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/></g>`;

  return `<svg class="npc-avatar-svg expr-${expr}" viewBox="0 0 80 80" width="56" height="56" role="img" aria-label="加班向日葵·阳阳子">
    <defs>
      <radialGradient id="${uid}_bg" cx="35%" cy="25%" r="80%">
        <stop offset="0%" stop-color="#365314"/><stop offset="100%" stop-color="#0a1608"/>
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="37" fill="url(#${uid}_bg)" stroke="#84cc16" stroke-width="3"/>
    ${petals}
    <rect x="36" y="55" width="8" height="20" rx="3" fill="#22c55e" stroke="#14532d" stroke-width="1.4"/>
    <polygon points="40,56 35.5,61 40,72 44.5,61" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.1"/>
    <line x1="37.5" y1="62" x2="42.5" y2="62" stroke="#fde047" stroke-width="1.5"/>
    <line x1="38.2" y1="66" x2="41.8" y2="66" stroke="#fde047" stroke-width="1.5"/>
    <circle cx="40" cy="39" r="18" fill="#fef08a" stroke="#a16207" stroke-width="1.8"/>
    ${expr === 'shock' ? renderEyes(40, 38, 8.2, 'shock') : ''}
    ${glasses}
    ${expr === 'hype' || expr === 'laugh' ? `<circle cx="26" cy="44" r="3.2" fill="#fb7185" opacity="0.58"/><circle cx="54" cy="44" r="3.2" fill="#fb7185" opacity="0.58"/>` : ''}
    ${renderMouth(40, 46, expr, '#713f12')}
  </svg>`;
}

// ==================== 3. NPC 俏皮/抖音风/无厘头台词库 ====================
// 规则：干净健康、零脏话、零伤人、零答案剧透！
const NPC_DIALOGUES = {
  nav: {
    grade: [
      { text: '叮！系统检测到你大脑闲着发霉，派发今日主线任务：把一年级拿下！奖励嘛…先画个大饼，抽盲盒真香～', badge: '主线任务', expr: 'hype' },
      { text: '家人们谁懂啊，本 NPC 蹲草丛等了一整天，就等你点一年级上号开冲！', badge: '主线任务', expr: 'idle' },
      { text: '紧急播报：知识盲盒库存告急！速选一年级开局搬砖，赢币开包不要客气！', badge: '空投播报', expr: 'shock' },
      { text: '嘘，别告诉作业本，我偷偷把学习改成打怪升级啦！快选一年级领装备！', badge: '主线任务', expr: 'laugh' },
    ],
    semester: [
      { text: '左边上学期，右边下学期！本 NPC 掐指一算，你今天的手气适合大杀四方！', badge: '主线任务', expr: 'proud' },
      { text: '选择困难症发作？闭眼蒙一个……开玩笑的，挑你最想通关的那个学期冲！', badge: '支线提示', expr: 'laugh' },
      { text: '报告队长！上下学期传送门已充能 100%，请问先空降哪一片大陆？', badge: '主线任务', expr: 'hype' },
    ],
    subject: [
      { text: '语数英三巨头已上线！挑一个先拿捏，剩下的排队等咱们收拾！', badge: '主线任务', expr: 'hype' },
      { text: '语文练嘴皮、数学开外挂、英语飙洋文——你今天想激活哪颗超能力芯片？', badge: '任务简报', expr: 'proud' },
      { text: '本 NPC 刚泡好枸杞茶，就等你选个科目开表演啦！', badge: '主线任务', expr: 'idle' },
    ],
    units: [
      { text: '点亮任意单元，先看【原理】再学【方法】，最后直接拿捏 Boss！拒绝瞎蒙，靠脑子赢超帅！', badge: '任务清单', expr: 'proud' },
      { text: '偷偷告诉你：选 12 题或 16 题强化模式，额外闯关币直接发到手软！', badge: '情报速递', expr: 'laugh' },
      { text: '上方专项小游戏藏着秘籍！想先热个身的话，点进去本 NPC 给你开小灶！', badge: '支线任务', expr: 'hype' },
    ],
  },

  lesson: {
    principle: [
      { text: '先别急着莽！高手过招都先看【原理】这一关——搞懂“为啥”，后面题全成送分童子！', badge: '原理速递', expr: 'proud' },
      { text: '叮！本 NPC 已把知识点熬成浓汤，趁热喝一口，待会打怪伤害翻倍！', badge: '原理速递', expr: 'hype' },
      { text: '这页只有十几秒，看完你就能懂出题老师的小算盘，嘻嘻～', badge: '原理速递', expr: 'laugh' },
    ],
    method: [
      { text: '原理懂了？来！把这 3 步秘籍塞进小口袋，待会进战场直接抄“合法近道”！', badge: '方法秘籍', expr: 'hype' },
      { text: '点亮每张方法卡，就像给装备打上闪光附魔！准备好了就喊一声冲呀！', badge: '方法秘籍', expr: 'proud' },
      { text: '记住口诀不迷路，比背着书包满山跑省力多啦！', badge: '方法秘籍', expr: 'laugh' },
    ],
  },

  briefing: {
    cn_blend: [
      { text: '支线任务刷新：把声母和韵母拉来“撞一下”，它们一碰就会蹦出读音，超解压！', badge: '支线简报', expr: 'hype' },
      { text: '欢迎光临拼音碰碰车工坊！先看原理再撞车，读不准算本 NPC 的假发输！', badge: '支线简报', expr: 'laugh' },
    ],
    cn_trace: [
      { text: '田字格已铺好！快伸出你平时抓零食最灵活的魔法手指，给本 NPC 露一手！', badge: '支线简报', expr: 'hype' },
      { text: '支线任务：让汉字住进田字格的正中间！别歪到邻居阳台上去哦～', badge: '支线简报', expr: 'laugh' },
    ],
    math_lab: [
      { text: '欢迎来到【物理外挂】实验室！看完 7 大动画，数字在你眼里会排着队跳舞！', badge: '支线简报', expr: 'proud' },
      { text: '数学不是死算！先跟动画看懂套路，待会别人掰手指你已经点下一题了～', badge: '支线简报', expr: 'hype' },
    ],
    en_speak: [
      { text: '话筒递给你！大声飙一句英语，哪怕带点广式口音，本 NPC 也第一个给你狂拍彩虹屁！', badge: '支线简报', expr: 'hype' },
      { text: '不怕念歪，就怕不敢开口！跟着外教示范嘟嘟嘴，直接变身班级口语小网红！', badge: '支线简报', expr: 'laugh' },
    ],
    en_trace: [
      { text: '四线三格 VIP 座位已就位！帮英文字母找准自己的楼层，千万别爬上屋顶掉下来～', badge: '支线简报', expr: 'proud' },
      { text: '手指就位！写出最丝滑的英文字母，让本 NPC 截图发个宇宙朋友圈！', badge: '支线简报', expr: 'laugh' },
    ],
  },

  // 任务提示：绝不剧透答案！
  hint: {
    cn_pinyin: [
      { text: '标调口诀急救包：有 a 找 a，没 a 找 o/e，i、u 并列标在后面！眼睛擦亮点～', badge: '方法提示', expr: 'idle' },
      { text: '声调帽别戴歪啦！先读一遍心里听听声调是平、升、拐弯还是往下掉～', badge: '任务提示', expr: 'proud' },
    ],
    cn_blend: [
      { text: '先点声母再点韵母，然后猛点「拼一拼」！听清声音再挑答案，稳稳拿下！', badge: '任务提示', expr: 'hype' },
      { text: '前音轻短后音重，两音相连猛一碰！耳朵竖成小天线听仔细咯～', badge: '方法提示', expr: 'idle' },
    ],
    cn_trace: [
      { text: '田字格已铺好！快伸出你平时抓零食最灵活的魔法手指，给本 NPC 露一手！', badge: '任务提示', expr: 'hype' },
      { text: '跟着浅灰范字慢慢描，横平竖直稳如泰山，写完记得点下方发射能量！', badge: '方法提示', expr: 'proud' },
    ],
    cn_unit: [
      { text: '先默读题干抓关键词！哪个选项读起来最顺嘴、意思最搭，答案多半就是它～', badge: '任务提示', expr: 'idle' },
      { text: '别急着秒点，左右四个选项逐个过一遍安检，坏冒牌货马上露馅！', badge: '方法提示', expr: 'proud' },
    ],
    math_make10: [
      { text: '本 NPC 偷瞄了出题老师草稿纸…咳，风太大吹糊了！提示：先找大数差几满十～', badge: '方法提示', expr: 'laugh' },
      { text: '快点右边的草莓飞进蒸笼凑满 10！满十以后剩下的加起来，光速出答案！', badge: '任务提示', expr: 'hype' },
    ],
    math_break10: [
      { text: '大数太胖减不动？先把它拆出“一整笼 10”，用 10 减去减数，再加散落的个位数！', badge: '方法提示', expr: 'proud' },
      { text: '不会的话偷偷点【动画讲一讲】，本 NPC 给你把蒸笼劈开演示一遍～', badge: '情报提示', expr: 'laugh' },
    ],
    math_bonds: [
      { text: '想象两只零食碗：知道总数和左碗，数数还差几个才能装满右碗～', badge: '方法提示', expr: 'idle' },
      { text: '分与合就像双胞胎，把右边藏起来的数凑回左边试试看！', badge: '任务提示', expr: 'proud' },
    ],
    math_frog: [
      { text: '把小青蛙叫出来：加法往右蹦，减法往左蹦，数准跳了几下，千万别多蹦一格！', badge: '方法提示', expr: 'hype' },
      { text: '小心别被起跳点绕晕啦——先站稳第一个数，再数要蹦多少格！', badge: '任务提示', expr: 'idle' },
    ],
    math_abacus: [
      { text: '数位规矩记心头：十位住“几个十”，个位住“几个一”；个位满十记得往左进 1！', badge: '方法提示', expr: 'proud' },
      { text: '对齐数位最稳妥，十位管十位、个位管个位，别串门哦！', badge: '任务提示', expr: 'idle' },
    ],
    math_shape: [
      { text: '摸摸大脑里的积木：圆滚滚爱乱跑？还是方方正正有尖角？特征一眼认出来！', badge: '方法提示', expr: 'idle' },
      { text: '数一数有几条直边、几个尖角，别被歪着放的图形骗到啦～', badge: '任务提示', expr: 'laugh' },
    ],
    math_shop: [
      { text: '掏出你的小老板计算器：找零就用【付款减去标价】，合计就把两件加起来！', badge: '方法提示', expr: 'proud' },
      { text: '叮！购物街 NPC 上线，算清楚找多少钱，别多付给老板啦～', badge: '任务提示', expr: 'laugh' },
    ],
    math_compare: [
      { text: '鳄鱼大嘴永远朝向更大的那个数！先看数位多不多，一样多再比高位！', badge: '方法提示', expr: 'hype' },
      { text: '左边大还是右边大？贪吃鳄鱼替你张大嘴，别指反方向咯！', badge: '任务提示', expr: 'laugh' },
    ],
    math_clock: [
      { text: '短胖是时针、长瘦是分针！先盯分针指哪儿（12 是整点、6 是半点），再看时针！', badge: '方法提示', expr: 'proud' },
      { text: '半点时时针悄悄躲在两个数字中间，挑小的那个读就准啦！', badge: '任务提示', expr: 'idle' },
    ],
    math_position: [
      { text: '先找准“参照物是谁”！想象自己站进去，它的左边右边、上面下面马上就清楚了！', badge: '方法提示', expr: 'idle' },
      { text: '别急着乱指，小手举起来在空中比划一下上下左右，稳得一批！', badge: '任务提示', expr: 'laugh' },
    ],
    math_general: [
      { text: '稳住别慌，咱先读清符号是加还是减！需要帮忙就点【动画讲一讲】充波电！', badge: '任务提示', expr: 'idle' },
      { text: '出题老师正趴在窗边偷看呢，给他来个丝滑正确操作吓一跳！', badge: '任务提示', expr: 'laugh' },
    ],
    en_listen: [
      { text: '点【再读】把耳朵凑近点！抓住开头和结尾的发音，答案立马跳出来～', badge: '方法提示', expr: 'hype' },
      { text: '小雷达开到最大！听清那个单词的节奏，别被长得像的捣蛋鬼唬住！', badge: '任务提示', expr: 'idle' },
    ],
    en_speak: [
      { text: '先听一遍示范，再按下麦克风大声读出来！自信的声音自带 100 分滤镜！', badge: '任务提示', expr: 'hype' },
      { text: '敢张嘴就是全场最靓的崽！读得越大声，Boss 血条抖得越厉害！', badge: '任务提示', expr: 'laugh' },
    ],
    en_trace: [
      { text: '四线三格 VIP 座位！看清字母占哪几格，对齐第三条红基线写超帅～', badge: '方法提示', expr: 'proud' },
      { text: '魔法手指启动！照着范字稳稳滑过去，写完点按钮发射能量！', badge: '任务提示', expr: 'hype' },
    ],
    en_dialogue: [
      { text: '想象自己是动漫主角正在跟同学聊天！先读中文场景，再选最礼貌最搭的那句！', badge: '方法提示', expr: 'laugh' },
      { text: '先听懂对方在问什么，再把最合适的回话甩过去，稳稳拿分！', badge: '任务提示', expr: 'idle' },
    ],
    en_missing_letter: [
      { text: '把单词轻声读出来！缺口处发出什么音，就请对应的字母小兵站进去～', badge: '方法提示', expr: 'proud' },
      { text: '给空位挨个试装字母，读起来最顺耳的那个就是正品！', badge: '任务提示', expr: 'idle' },
    ],
    en_balloon: [
      { text: '点【再读】听发音，把对应的中英文气球戳破！注意别看花眼啦～', badge: '任务提示', expr: 'hype' },
      { text: '这个词天天见面！想一想它长什么样，稳稳出手戳中靶心！', badge: '方法提示', expr: 'idle' },
    ],
    en_prep: [
      { text: '盯紧图里小东西跟家具的关系：是贴在表面、藏在里面、躲在底下还是靠在旁边？回忆方位小口诀～', badge: '方法提示', expr: 'proud' },
      { text: '小眼睛放大两倍！先看小物件在哪个方向，再默念对应的英语方位词，别被调皮选项骗了！', badge: '任务提示', expr: 'laugh' },
    ],
  },

  correct: [
    { text: '家人们谁懂啊，这题刚出场就被你秒成渣渣！你的脑子是不是偷偷连了 WiFi 7？', badge: '高光播报', expr: 'hype' },
    { text: '漂亮！这一击比我老板改 PPT 的速度还快！', badge: '高光播报', expr: 'laugh' },
    { text: '稳得像焊在地面上的电饭煲！继续保持这个手感！', badge: '战况播报', expr: 'proud' },
    { text: '好家伙，对面血条当场蒸发一截，我都替他心疼两秒！', badge: '战况播报', expr: 'laugh' },
    { text: '教科书级操作！本 NPC 已经掏出小本本抄你作业啦！', badge: '高光播报', expr: 'hype' },
  ],

  combo2: [
    { text: '双连击达成！手感开始发烫了，屏幕都要被你戳冒烟啦！', badge: '连击播报', expr: 'hype' },
    { text: '二连斩！本 NPC 刚刚把爆米花都吓掉了两颗！', badge: '连击播报', expr: 'laugh' },
  ],

  combo3: [
    { text: '灭建国刚发微信问本 NPC：能不能让你先让他两招？我说不行，我娃手热着呢！', badge: '三连高能', expr: 'proud' },
    { text: '三连暴击！这波操作建议直接申报宇宙非物质文化遗产！', badge: '三连高能', expr: 'hype' },
    { text: '对面已经被打得开始怀疑人生了，快趁热再补一刀！', badge: '三连高能', expr: 'laugh' },
  ],

  combo5: [
    { text: '五连神操作！你是把百科全书拌着奶茶喝进肚子里了吗？封神了！', badge: '超神播报', expr: 'hype' },
    { text: '【全服广播】发现野生学霸一枚！Boss 连夜扛着火车跑路啦！', badge: '超神播报', expr: 'shock' },
    { text: '救命！光效太闪本 NPC 墨镜都裂了，这脑回路简直 5G 满格！', badge: '超神播报', expr: 'laugh' },
  ],

  wrong: [
    { text: '哎呀手滑啦！绝对是屏幕涂了花生油，不是你不会！看一眼原理充波电，反手一个绝杀！', badge: '战术鼓励', expr: 'laugh' },
    { text: '没关系没关系！刚才只是热身踩了个香蕉皮，记住这招待会再遇它直接秒！', badge: '战术鼓励', expr: 'idle' },
    { text: '差一点点就捅破窗户纸啦！本 NPC 给你把这题装进回炉箱，等会咱连本带利赢回来！', badge: '战术鼓励', expr: 'proud' },
    { text: '哇，这题长得太阴险连我都要揉揉眼！看懂解析就是白捡一个新技能！', badge: '战术鼓励', expr: 'shock' },
  ],

  lastQuestion: [
    { text: '【高能预警】Boss 血条只剩 1% 啦！轻轻一戳就能领空投盲盒！', badge: '高能预警', expr: 'shock' },
    { text: '决胜局响铃！最后这一题拿下，全场 MVP 宝座直接刻上你的大名！', badge: '高能预警', expr: 'hype' },
  ],

  traceReady: [
    { text: '字写得有点帅呀！快戳下面发光按钮，让这一笔变成大招飞出去！', badge: '蓄力完成', expr: 'hype' },
    { text: '收笔漂亮！本 NPC 已经开始帮你准备鼓掌了，快发射能量吧！', badge: '蓄力完成', expr: 'proud' },
  ],

  speakDone: [
    { text: '哇这发音太丝滑了，耳朵都被你唱怀孕…不对，听酥啦！', badge: '口语高光', expr: 'hype' },
    { text: '大声开麦就是帅！给你颁个【全场最敢说】小金牌！', badge: '口语高光', expr: 'proud' },
  ],

  victory: [
    { text: '任务圆满完成！本 NPC 感动得差点把假发摘下来给你鼓掌！', badge: '通关庆典', expr: 'laugh' },
    { text: '全体起立！今天这战绩发朋友圈，连隔壁班猫主子都要给你点赞！', badge: '通关庆典', expr: 'hype' },
    { text: '漂亮收官！快去领空投盲盒吧，希望你一发入魂开出传说闪卡！', badge: '空投播报', expr: 'proud' },
  ],

  gachaOpen: [
    { text: '盲盒摊开张！先搓搓小手吹口仙气，听说微笑抽卡出 UR 概率精神翻倍～', badge: '空投播报', expr: 'hype' },
    { text: '叮！全息卡包列队等待翻牌！本 NPC 已经提前准备好羡慕的表情了！', badge: '空投播报', expr: 'laugh' },
  ],
};

function mapQuestionToHintKey(q) {
  if (!q) return 'math_general';
  const k = String(q.kind || '');
  if (k === 'cn_pinyin_tone') return 'cn_pinyin';
  if (k === 'cn_blend') return 'cn_blend';
  if (k === 'cn_trace') return 'cn_trace';
  if (k.startsWith('cn_')) return 'cn_unit';

  if (k === 'make10') return 'math_make10';
  if (k === 'sub20') return 'math_break10';
  if (k === 'bond5' || k === 'missing10') return 'math_bonds';
  if (k === 'add5' || k === 'sub5' || k === 'add10' || k === 'sub10' || k === 'ten_plus') return 'math_frog';
  if (k === 'placevalue' || k === 'column100' || k === 'mental100' || k === 'mental100_carry' || k === 'neighbor100') return 'math_abacus';
  if (k === 'shape2d' || k === 'shape3d') return 'math_shape';
  if (k === 'shop' || k === 'shop_sum') return 'math_shop';
  if (k === 'compare') return 'math_compare';
  if (k === 'clock') return 'math_clock';
  if (k === 'position') return 'math_position';

  if (k === 'en_listen_pick') return 'en_listen';
  if (k === 'en_speak') return 'en_speak';
  if (k === 'en_trace') return 'en_trace';
  if (k === 'en_dialogue' || k === 'en_phrase') return 'en_dialogue';
  if (k === 'en_missing_letter') return 'en_missing_letter';
  if (k === 'en_prep') return 'en_prep';
  if (k === 'en_balloon_en' || k === 'en_balloon_zh') return 'en_balloon';

  if (q.subject === 'cn') return 'cn_unit';
  if (q.subject === 'en') return 'en_balloon';
  return 'math_general';
}

function pickLine(category, subKey, idx) {
  let pool = null;
  if (category === 'nav') pool = NPC_DIALOGUES.nav[subKey] || NPC_DIALOGUES.nav.grade;
  else if (category === 'lesson') pool = NPC_DIALOGUES.lesson[subKey] || NPC_DIALOGUES.lesson.principle;
  else if (category === 'briefing') pool = NPC_DIALOGUES.briefing[subKey] || NPC_DIALOGUES.briefing.math_lab;
  else if (category === 'hint') pool = NPC_DIALOGUES.hint[subKey] || NPC_DIALOGUES.hint.math_general;
  else if (category === 'combo') {
    const s = Number(subKey) || 2;
    pool = s >= 5 ? NPC_DIALOGUES.combo5 : s >= 3 ? NPC_DIALOGUES.combo3 : NPC_DIALOGUES.combo2;
  } else if (Array.isArray(NPC_DIALOGUES[category])) {
    pool = NPC_DIALOGUES[category];
  }
  if (!pool || !pool.length) pool = NPC_DIALOGUES.nav.grade;
  const n = typeof idx === 'number' && !Number.isNaN(idx) ? Math.abs(Math.floor(idx)) : 0;
  const item = pool[n % pool.length];
  return {
    text: item.text,
    badge: item.badge || '主线任务',
    expr: EXPRESSIONS.includes(item.expr) ? item.expr : 'idle',
    poolSize: pool.length,
  };
}

// ==================== 4. 五大专项小游戏课前「原理 + 方法」简报 ====================
const MINI_GAME_BRIEFINGS = {
  cn_blend: {
    id: 'cn_blend',
    title: '拼音拼读工坊',
    icon: '🔤',
    questBadge: '支线任务已刷新',
    principle: {
      title: '声母 + 韵母 + 声调 = 完整音节',
      summary: '每个汉字的拼音就像两节动车：前面的【声母】负责轻短起步，后面的【韵母+声调】负责响亮拉长；两音快速碰撞，就合成了一个音节！',
      diagramType: 'cn_blend',
      formula: '声母（轻短） + 介母（可选） + 韵母声调（重长） → 音节',
    },
    method: {
      title: '三步碰碰车拼读法',
      steps: [
        '① 先轻点声母，读得又轻又短（如 b，不要拖出“bō”）',
        '② 再点韵母看声调帽，读准声调高低起伏（如 ā 一声平平）',
        '③ 点「拼一拼」猛撞在一起，一口气连读出整个汉字音节！',
      ],
      mnemonic: '口诀：前音轻短后音重，两音相连猛一碰！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到拼音拼读工坊！原理是声母轻短起步，韵母带声调响亮拉长，碰撞就合成音节。方法很简单：一点声母，二看声调，三猛一碰连读！准备好了就点懂了开冲！',
  },
  cn_trace: {
    id: 'cn_trace',
    title: '田字格写字练习',
    icon: '✍️',
    questBadge: '支线任务已刷新',
    principle: {
      title: '田字格横中线 + 竖中线 = 汉字坐标',
      summary: '田字格把方框分成均匀四块，中间的十字虚线能帮你锁住重心：横平竖直、居中不偏，写出来的汉字才会站得笔直又漂亮！',
      diagramType: 'cn_trace',
      formula: '先横后竖 · 先撇后捺 · 从上到下 · 从左到右',
    },
    method: {
      title: '三步稳手临摹法',
      steps: [
        '① 先看上方拼音和总笔画数，心里过一遍先写哪一笔',
        '② 手指贴着浅灰范字慢慢描，重要笔画尽量贴近十字中线',
        '③ 写歪了点「撤销」，写完后点击「隐藏范字」挑战盲写！',
      ],
      mnemonic: '口诀：头顶留白脚踩稳，重心稳在十字心！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到田字格写字练习！原理是利用横中线和竖中线锁定汉字重心，不歪不斜。方法：一看笔画顺序，二贴范字慢描，三写歪可撤销还能关范字挑战！准备好了就开冲！',
  },
  math_lab: {
    id: 'math_lab',
    title: '数学原理动画实验室',
    icon: '🎬',
    questBadge: '支线任务已刷新',
    principle: {
      title: '把抽象数字变成“看得见的积木与动作”',
      summary: '一年级数学核心是【十进制】和【数形结合】：不管是凑十法、破十法、数轴跳格子还是满十进一，底层全都在玩“凑成 10”和“拆分搬家”！',
      diagramType: 'math_lab',
      formula: '看懂 10 的分合 → 拆补搬家 → 一眼心算秒出答案',
    },
    method: {
      title: '三步动画破题法',
      steps: [
        '① 先切换顶部 7 大主题，看第 1 步“怎么拆、怎么站位”',
        '② 再点「播放/下一步」盯紧移动过程（飞入、拿走、进位）',
        '③ 最后遮住答案在心里先喊出结果，再核对一步到位！',
      ],
      mnemonic: '口诀：先看动图懂道理，再动手算快如风！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到数学原理动画实验室！原理是把抽象数字变成看得见的凑十、拆分和进位动画。方法：一选主题看站位，二点下一步盯移动，三抢先口算再核对！准备好了就开冲！',
  },
  en_speak: {
    id: 'en_speak',
    title: '英语口语跟读角',
    icon: '🎤',
    questBadge: '支线任务已刷新',
    principle: {
      title: '先“输入听音”再“输出张嘴”，耳朵带动嘴巴',
      summary: '学英语口语就像学唱新歌：先用耳朵把节奏、重音和尾音记进脑袋，再大声模仿出来，口腔肌肉记住发声位置就越来越地道！',
      diagramType: 'en_speak',
      formula: '听原音抓重音 → 慢速听细节 → 自信大声跟读',
    },
    method: {
      title: '三步魔性跟读法',
      steps: [
        '① 先点【正常】听整词节奏，听不清再点【慢速】拆开听',
        '② 嘴巴张大跟着轻读 2 遍，注意结尾音不要吞掉',
        '③ 点【开始跟读】大声说出单词或句子，敢说就是满分！',
      ],
      mnemonic: '口诀：多听两遍抓重音，张大嘴巴不害羞！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到英语口语跟读角！原理是耳朵先记住重音和节奏，再带动嘴巴模仿。方法：一听正常再听慢速，二跟着轻读两遍，三点麦克风自信大声读出来！准备好了就开冲！',
  },
  en_trace: {
    id: 'en_trace',
    title: '英语四线三格写字',
    icon: '✍️',
    questBadge: '支线任务已刷新',
    principle: {
      title: '四条线组成三间格：上格、中格、下格',
      summary: '每个英文字母都有专属楼层！小写主体稳稳坐在中格，有高尾巴的（如 b/d/h/l）伸上格，有长尾巴的（如 g/p/y）垂下格，所有字母都要踩紧第三条红基线。',
      diagramType: 'en_trace',
      formula: '顶线(蓝) · 中线(虚) · 基线(红·必踩) · 底线(蓝)',
    },
    method: {
      title: '三步格线定位法',
      steps: [
        '① 先看范字占了哪几格（大写占上+中两格，大多数小写只占中格）',
        '② 每一笔落脚都要贴紧红色第三条基线，不要漂浮在空中',
        '③ 写完点朗读听一遍单词，顺手练出“音+形”双重记忆！',
      ],
      mnemonic: '口诀：上格高、中格胖、下格长尾巴，红线踩得稳当当！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到英语四线三格写字！原理是四条线分成上中下三格，每个字母都有专属楼层，脚要踩紧第三条红基线。方法：一看占格，二踩红线描范字，三边写边读！准备好了就开冲！',
  },
};

function getMiniGameBriefing(drillType) {
  return MINI_GAME_BRIEFINGS[drillType] || null;
}

function renderBriefingDiagramHtml(diagramType) {
  if (diagramType === 'cn_blend') {
    return `<div class="npc-brief-diag diag-blend">
      <span class="bd-chip init">b 声母</span>
      <span class="bd-op">+</span>
      <span class="bd-chip final">ā 韵母+调</span>
      <span class="bd-op">→</span>
      <span class="bd-chip res">bā 八</span>
    </div>`;
  }
  if (diagramType === 'cn_trace') {
    return `<div class="npc-brief-diag diag-tianzige">
      <div class="mini-tz">
        <span class="mini-tz-h"></span>
        <span class="mini-tz-v"></span>
        <span class="mini-tz-char">日</span>
      </div>
      <div class="mini-tz-notes">
        <span>• 横中线居中</span>
        <span>• 竖中线对齐</span>
        <span>• 四周留小边</span>
      </div>
    </div>`;
  }
  if (diagramType === 'math_lab') {
    return `<div class="npc-brief-diag diag-math">
      <span class="bd-chip math-a">9</span>
      <span class="bd-op">+</span>
      <span class="bd-chip math-b">4</span>
      <span class="bd-op">→</span>
      <span class="bd-chip math-ten">10 + 3</span>
      <span class="bd-op">=</span>
      <span class="bd-chip res">13</span>
    </div>`;
  }
  if (diagramType === 'en_speak') {
    return `<div class="npc-brief-diag diag-speak">
      <span class="bd-chip init">1. 听节奏</span>
      <span class="bd-op">→</span>
      <span class="bd-chip final">2. 慢跟读</span>
      <span class="bd-op">→</span>
      <span class="bd-chip res">3. 大声说</span>
    </div>`;
  }
  if (diagramType === 'en_trace') {
    return `<div class="npc-brief-diag diag-fourline">
      <div class="mini-fl">
        <span class="fl top">上格</span>
        <span class="fl mid">中格</span>
        <span class="fl base">红基线</span>
        <span class="fl bot">下格</span>
        <span class="mini-fl-word">Aa · g</span>
      </div>
    </div>`;
  }
  return '';
}

// ==================== 5. 紧凑型 RPG NPC 任务提示栏 HTML ====================
function renderNpcBarHtml(opts) {
  const o = opts || {};
  const profile = getNpcProfile(o.themeId || 'delta');
  const expr = EXPRESSIONS.includes(o.expr) ? o.expr : 'idle';
  const badge = o.badge || profile.role;
  const text = o.text || '';
  const collapsed = Boolean(o.collapsed);
  const uid = o.uid || 'main';
  const variant = o.variant || 'bar'; // 'bar' | 'compact' | 'brief'
  const avatarSize = collapsed ? 36 : (variant === 'compact' ? 46 : 52);

  const avatarSvg = renderNpcAvatar(profile.id, expr, uid).replace(
    'width="56" height="56"',
    `width="${avatarSize}" height="${avatarSize}"`
  );

  if (collapsed) {
    return `
      <aside class="npc-bar collapsed" data-npc-theme="${esc(profile.id)}" aria-label="NPC 任务提示（已收起）">
        <button type="button" class="npc-mini-expand" data-action="npc-collapse" title="展开 NPC 任务提示">
          <span class="npc-mini-av">${avatarSvg}</span>
          <span class="npc-name-chip">${esc(profile.shortName)}</span>
          <span class="npc-badge">${esc(badge)}</span>
          <span class="npc-teaser">${esc(text)}</span>
          <span class="npc-chevron">▸ 展开</span>
        </button>
      </aside>
    `;
  }

  return `
    <aside class="npc-bar variant-${esc(variant)} expr-${esc(expr)}" data-npc-theme="${esc(profile.id)}" style="--npc-accent:${profile.accent};--npc-accent2:${profile.accent2};" aria-label="NPC 任务提示">
      <button type="button" class="npc-avatar-btn" data-action="npc-shuffle" title="点我换一句台词和表情！" aria-label="点击切换 NPC 台词">
        ${avatarSvg}
      </button>
      <div class="npc-bubble-col">
        <div class="npc-meta-row">
          <span class="npc-name-chip">${esc(profile.name)}</span>
          <span class="npc-badge ${o.badgeCls || ''}">${esc(badge)}</span>
          <div class="npc-tools">
            <button type="button" class="npc-tool-btn" data-action="npc-speak" title="朗读 NPC 提示" aria-label="朗读提示"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.25"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.6a9 9 0 0 1 0 12.8"/></svg></button>
            <button type="button" class="npc-tool-btn" data-action="npc-shuffle" title="换一句俏皮台词" aria-label="换一句">↻</button>
            ${o.hideCollapse ? '' : `<button type="button" class="npc-tool-btn" data-action="npc-collapse" title="收起 NPC 栏" aria-label="收起">▾</button>`}
          </div>
        </div>
        <div class="npc-bubble-text ${o.animate ? 'npc-typewriter' : ''}" data-npc-text="1">${esc(text)}</div>
      </div>
    </aside>
  `;
}

// ==================== 6. 专项小游戏「① 原理 → ② 方法 → ③ 开玩！」简报卡 HTML ====================
function renderBriefingCardHtml(drillType, opts) {
  const brief = getMiniGameBriefing(drillType);
  if (!brief) return '';
  const o = opts || {};
  const hook = pickLine('briefing', drillType, o.shuffleIdx || 0);
  const npcBar = renderNpcBarHtml({
    themeId: o.themeId,
    expr: hook.expr,
    badge: brief.questBadge,
    text: hook.text,
    variant: 'brief',
    hideCollapse: true,
    animate: Boolean(o.animate),
    uid: `brief_${drillType}`,
  });

  const stepsHtml = brief.method.steps.map((s, i) => `
    <div class="brief-step-row">
      <span class="brief-step-num">${i + 1}</span>
      <span class="brief-step-txt">${esc(s.replace(/^[①②③④⑤]\s*/, ''))}</span>
    </div>
  `).join('');

  return `
    <div class="npc-brief-card">
      ${npcBar}
      <div class="brief-section brief-principle">
        <div class="brief-sec-head">
          <span class="brief-sec-pill p1">01 · 教学原理</span>
          <strong>${esc(brief.principle.title)}</strong>
        </div>
        <p class="brief-sec-body">${esc(brief.principle.summary)}</p>
        ${renderBriefingDiagramHtml(brief.principle.diagramType)}
        <div class="brief-formula">${esc(brief.principle.formula)}</div>
      </div>
      <div class="brief-section brief-method">
        <div class="brief-sec-head">
          <span class="brief-sec-pill p2">02 · 解题/练习方法</span>
          <strong>${esc(brief.method.title)}</strong>
        </div>
        <div class="brief-steps-list">${stepsHtml}</div>
        <div class="brief-mnemonic">口诀：${esc(brief.method.mnemonic)}</div>
      </div>
      <div class="brief-cta-row">
        <button type="button" class="btn-ghost btn-sm brief-skip-btn" data-action="drill-skip">老手跳过</button>
        <button type="button" class="btn-primary brief-go-btn" data-action="drill-start">${esc(brief.ctaText)}</button>
      </div>
    </div>
  `;
}

// ==================== v7 新增：3 款 2D/3D 街机大挑战课前简报 ====================
Object.assign(MINI_GAME_BRIEFINGS, {
  eggy_runner: {
    id: 'eggy_runner',
    icon: 'RUN',
    questBadge: '2D 突防任务',
    title: '三角洲 · 高速战术突防',
    ctaText: '接任务出击（2D 突防）',
    speakText: '高速战术突防开始！看清顶部题目，提前切道撞破正确装甲数据门！',
    principle: {
      title: '眼脑同步 · 快速判断',
      summary: '战术跑道前方出现 3 扇装甲数据门，只有一个是正确答案！先读题锁定坐标，再切道突防。',
      diagramType: 'eggy_runner',
      formula: '看顶部题目 → 锁定正确门 → 切道突防连击',
    },
    method: {
      title: '突防三步法',
      steps: [
        '先读顶部题干（可点喇叭听读音）',
        '点击赛道 / 滑屏 / 按 ← → 或 A D 切换车道',
        '撞破正确门触发连击加速，撞错也不扣星！',
      ],
      mnemonic: '眼盯题、手切道、连击加速得分高！',
    },
  },
  plant_blaster: {
    id: 'plant_blaster',
    icon: 'RADAR',
    questBadge: '2D 拦截任务',
    title: '三角洲 · 防空雷达拦截阵',
    ctaText: '接任务出击（2D 雷达）',
    speakText: '防空雷达拦截阵已就绪！直接点击正确雷达靶标就能激光锁定开火！',
    principle: {
      title: '看题瞄准 · 雷达锁定',
      summary: '3 个装甲靶标携带不同答案逼近防线，激光瞄准正确的那一个开火拦截！',
      diagramType: 'plant_blaster',
      formula: '读懂题干 → 点中正确靶标 → 触发高精度拦截',
    },
    method: {
      title: '拦截三步法',
      steps: [
        '看清顶部题目，找出唯一的正确靶标',
        '直接点/轻触该靶标（或按键盘 1 / 2 / 3）开炮',
        '三连击以上触发全扇区锁定加速！',
      ],
      mnemonic: '先看题、再锁定、一发入魂拿战功！',
    },
  },
  neon_rush_3d: {
    id: 'neon_rush_3d',
    icon: 'BH3D',
    questBadge: '3D 星门任务',
    title: '星际穿越 · 卡冈图雅星门冲刺',
    ctaText: '接任务出击（3D 黑洞）',
    speakText: '卡冈图雅航道已激活！左右滑屏或按方向键驾驶领航艇穿越正确星门！',
    principle: {
      title: '3D 空间视角 · 轨道决策',
      summary: '驾驶永恒号领航艇在轨道滑行道向卡冈图雅黑洞疾驰，左右倾斜穿越正确暗曜石星门！',
      diagramType: 'neon_rush_3d',
      formula: '盯紧 3D 星门 → 滑屏/按钮切道 → 穿门触发曲速推进',
    },
    method: {
      title: '航行三步法',
      steps: [
        '紧盯顶部题目与前方 3 扇 3D 星门文字',
        '左右滑屏 / 点底部 01 02 03 / 按 ← → 切车道',
        '穿对星门触发引力弹弓加速与棱镜碎裂！',
      ],
      mnemonic: '看远门、早变道、引力弹弓拿 SSS！',
    },
  },
});

Object.assign(NPC_DIALOGUES.briefing, {
  eggy_runner: [
    { expr: 'hype', text: '赛道灯全亮啦！看准顶部题目再变道，别闭眼冲啊！' },
    { expr: 'proud', text: '三扇发光门里只有一扇是真爱，稳住方向盘冲鸭！' },
    { expr: 'laugh', text: '撞对加速冒火光，撞错弹一下不疼，上号开飙！' },
  ],
  plant_blaster: [
    { expr: 'hype', text: '量子豌豆炮已上膛！点中正确答案靶就能一发入魂！' },
    { expr: 'idle', text: '草坪值班长播报：靶子靠得越近越紧张，看准再开炮！' },
    { expr: 'proud', text: '三连命中直接爆金光，阳光核芯拿到手软！' },
  ],
  neon_rush_3d: [
    { expr: 'hype', text: '3D 曲速公路已开机！飞船油门焊死，看准光门穿过去！' },
    { expr: 'proud', text: '立体全息门立起来啦！左滑右滑切车道，顺手吃水晶！' },
    { expr: 'laugh', text: '系好安全带，穿对光门直接给你开超空间视角！' },
  ],
});

// Extend diagram renderer with clean SVG previews for the 3 arcade games
const _origRenderBriefingDiagram = renderBriefingDiagramHtml;
function renderArcadeDiagramHtml(diagramType) {
  if (diagramType === 'eggy_runner') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="战术突防示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#080B0F" stroke="#F59E0B" stroke-width="1.4"/>
      <path d="M 88 8 L 62 58 M 172 8 L 198 58" stroke="#10B981" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 3"/>
      <rect x="34" y="14" width="46" height="22" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <rect x="107" y="12" width="46" height="24" rx="2" fill="#064E3B" stroke="#10B981" stroke-width="2"/>
      <rect x="180" y="14" width="46" height="22" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <text x="57" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#94A3B8">01</text>
      <text x="130" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#10B981">OK</text>
      <text x="203" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#94A3B8">03</text>
      <polygon points="130,40 120,56 140,56" fill="#161D26" stroke="#F59E0B" stroke-width="1.8"/>
    </svg>`;
  }
  if (diagramType === 'plant_blaster') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="雷达拦截示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#07120E" stroke="#10B981" stroke-width="1.4"/>
      <circle cx="130" cy="54" r="38" fill="none" stroke="#10B981" stroke-opacity="0.25" stroke-width="1"/>
      <rect x="44" y="12" width="36" height="18" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <rect x="112" y="10" width="36" height="20" rx="2" fill="#064E3B" stroke="#F59E0B" stroke-width="2"/>
      <rect x="180" y="12" width="36" height="18" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <text x="130" y="24" text-anchor="middle" font-size="10" font-weight="900" fill="#FDE68A">LOCK</text>
      <line x1="130" y1="45" x2="130" y2="30" stroke="#F59E0B" stroke-width="2" stroke-dasharray="3 3"/>
      <rect x="116" y="46" width="28" height="10" rx="2" fill="#161D26" stroke="#10B981" stroke-width="1.5"/>
    </svg>`;
  }
  if (diagramType === 'neon_rush_3d') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="卡冈图雅星门示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#04060A" stroke="#F59E0B" stroke-width="1.4"/>
      <circle cx="130" cy="18" r="7" fill="#000" stroke="#FDE68A" stroke-width="1.5"/>
      <line x1="108" y1="18" x2="152" y2="18" stroke="#F59E0B" stroke-width="2"/>
      <path d="M 130 18 L 28 58 M 130 18 L 232 58" stroke="#94A3B8" stroke-opacity="0.32" stroke-width="1.2"/>
      <rect x="52" y="26" width="40" height="18" rx="2" fill="#0D1219" stroke="#64748B" stroke-width="1.2"/>
      <rect x="110" y="25" width="40" height="20" rx="2" fill="#0D1219" stroke="#F59E0B" stroke-width="2"/>
      <rect x="168" y="26" width="40" height="18" rx="2" fill="#0D1219" stroke="#64748B" stroke-width="1.2"/>
      <text x="130" y="38" text-anchor="middle" font-size="10" font-weight="900" fill="#FDE68A">3D</text>
      <polygon points="130,47 119,58 141,58" fill="#E2E8F0" stroke="#F59E0B" stroke-width="1.3"/>
    </svg>`;
  }
  return _origRenderBriefingDiagram(diagramType);
}

function renderBriefingCardHtmlV7(drillType, opts) {
  const html = renderBriefingCardHtml(drillType, opts);
  if (drillType === 'eggy_runner' || drillType === 'plant_blaster' || drillType === 'neon_rush_3d') {
    const diagram = renderArcadeDiagramHtml(drillType);
    // Replace empty diagram slot right after <p class="brief-sec-body">...</p>
    return html.replace(/(<p class="brief-sec-body">[\s\S]*?<\/p>)/, `$1\n        <div class="brief-diagram">${diagram}</div>`);
  }
  return html;
}

export {
  EXPRESSIONS,
  NPC_PROFILES,
  NPC_DIALOGUES,
  MINI_GAME_BRIEFINGS,
  getNpcProfile,
  renderNpcAvatar,
  mapQuestionToHintKey,
  pickLine,
  getMiniGameBriefing,
  renderArcadeDiagramHtml as renderBriefingDiagramHtml,
  renderNpcBarHtml,
  renderBriefingCardHtmlV7 as renderBriefingCardHtml,
};

export const NPC_API = {
  EXPRESSIONS,
  NPC_PROFILES,
  NPC_DIALOGUES,
  MINI_GAME_BRIEFINGS,
  getNpcProfile,
  renderNpcAvatar,
  mapQuestionToHintKey,
  pickLine,
  getMiniGameBriefing,
  renderBriefingDiagramHtml: renderArcadeDiagramHtml,
  renderNpcBarHtml,
  renderBriefingCardHtml: renderBriefingCardHtmlV7,
};

export default NPC_API;
