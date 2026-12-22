// @ts-nocheck
/**
 * 教学 SVG 插画库（100% 迁移自 v6.0.0，纯矢量零外部图片）
 */
function svgMascot() {
  return `<svg viewBox="0 0 120 120" class="hero-mascot" aria-label="羊城苍穹领航员">
    <defs>
      <radialGradient id="hmGlow" cx="50%" cy="45%" r="52%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0"/></radialGradient>
      <linearGradient id="hmArmor" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="50%" stop-color="#2563eb"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="#0b1228" stroke="#38bdf8" stroke-width="3"/>
    <circle cx="60" cy="60" r="50" fill="url(#hmGlow)"/>
    <path d="M22 46 L42 38 L36 74 L14 82 Z" fill="#dc2626" opacity="0.88"/>
    <path d="M40 70 L80 70 L88 100 L32 100 Z" fill="url(#hmArmor)" stroke="#7dd3fc" stroke-width="2"/>
    <circle cx="60" cy="84" r="9" fill="#e0f2fe" stroke="#38bdf8" stroke-width="3"/>
    <circle cx="60" cy="48" r="24" fill="#e2e8f0" stroke="#7dd3fc" stroke-width="2.5"/>
    <path d="M36 44 L60 22 L84 44 Z" fill="#1e3a8a" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="44" y="45" width="32" height="10" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
    <circle cx="53" cy="50" r="3" fill="#e0f2fe"/><circle cx="67" cy="50" r="3" fill="#e0f2fe"/>
    <circle cx="60" cy="24" r="5" fill="#fbbf24"/>
  </svg>`;
}

function svgClock(hour, minute) {
  const hAngle = ((hour % 12) + minute / 60) * 30;
  const mAngle = minute * 6;
  let ticks = '';
  for (let i = 1; i <= 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    ticks += `<text x="${(70 + Math.cos(a) * 46).toFixed(1)}" y="${(74 + Math.sin(a) * 46).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#5e4730">${i}</text>`;
  }
  return `<svg viewBox="0 0 140 140" width="144" height="144" aria-label="钟表">
    <circle cx="70" cy="70" r="62" fill="#fff6e2" stroke="#e5534b" stroke-width="6"/>
    <circle cx="70" cy="70" r="56" fill="#fff" stroke="#f0d9b8" stroke-width="2"/>
    ${ticks}
    <g transform="rotate(${hAngle} 70 70)"><line x1="70" y1="70" x2="70" y2="39" stroke="#e5534b" stroke-width="6.5" stroke-linecap="round"/></g>
    <g transform="rotate(${mAngle} 70 70)"><line x1="70" y1="70" x2="70" y2="26" stroke="#2c7be5" stroke-width="4.5" stroke-linecap="round"/></g>
    <circle cx="70" cy="70" r="5.5" fill="#2b2118"/>
  </svg>`;
}

function svgShape3D(id) {
  if (id === 'cube') return `<svg viewBox="0 0 140 120" width="140" height="120"><polygon points="40,40 90,40 90,90 40,90" fill="#ffd97d" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/><polygon points="40,40 62,22 112,22 90,40" fill="#fff0b8" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/><polygon points="90,40 112,22 112,72 90,90" fill="#e6b64c" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/></svg>`;
  if (id === 'cuboid') return `<svg viewBox="0 0 160 120" width="156" height="118"><polygon points="20,46 112,46 112,92 20,92" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/><polygon points="20,46 48,26 140,26 112,46" fill="#d3ecff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/><polygon points="112,46 140,26 140,72 112,92" fill="#63a8e5" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/></svg>`;
  if (id === 'cylinder') return `<svg viewBox="0 0 140 120" width="136" height="116"><path d="M36,30 L36,88 A34,14 0 0,0 104,88 L104,30 Z" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="3" stroke-linejoin="round"/><ellipse cx="70" cy="30" rx="34" ry="14" fill="#c9f7e3" stroke="#1b7f5e" stroke-width="3"/></svg>`;
  return `<svg viewBox="0 0 140 120" width="136" height="116"><defs><radialGradient id="bGrad" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#ffd5d2"/><stop offset="60%" stop-color="#e5534b"/><stop offset="100%" stop-color="#a82c26"/></radialGradient></defs><circle cx="70" cy="60" r="42" fill="url(#bGrad)" stroke="#9e2a25" stroke-width="3"/><ellipse cx="55" cy="42" rx="11" ry="6" fill="rgba(255,255,255,0.45)" transform="rotate(-28 55 42)"/></svg>`;
}

function svgShape2D(id) {
  if (id === 'rect') return `<svg viewBox="0 0 160 110" width="156" height="106"><rect x="18" y="24" width="124" height="64" rx="4" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="4"/></svg>`;
  if (id === 'square') return `<svg viewBox="0 0 120 110" width="120" height="106"><rect x="24" y="18" width="72" height="72" rx="4" fill="#ffd97d" stroke="#b97b1e" stroke-width="4"/></svg>`;
  if (id === 'triangle') return `<svg viewBox="0 0 140 110" width="136" height="106"><polygon points="70,14 122,94 18,94" fill="#ffa8a1" stroke="#c53b34" stroke-width="4" stroke-linejoin="round"/></svg>`;
  if (id === 'circle') return `<svg viewBox="0 0 120 110" width="120" height="106"><circle cx="60" cy="55" r="40" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="4"/></svg>`;
  return `<svg viewBox="0 0 160 110" width="156" height="106"><polygon points="44,24 142,24 116,88 18,88" fill="#d5b8ff" stroke="#6c3fb3" stroke-width="4" stroke-linejoin="round"/></svg>`;
}

function svgCroc() {
  return `<svg viewBox="0 0 80 56" class="compare-croc" aria-hidden="true"><path d="M6,28 L66,6 L54,28 L66,50 Z" fill="#32b67a" stroke="#176e47" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="18" r="4.5" fill="#fff"/><circle cx="32" cy="18" r="2.2" fill="#1b2b20"/><path d="M44,19 L49,25 L54,16 M44,37 L49,31 L54,40" fill="none" stroke="#fff" stroke-width="2.5"/></svg>`;
}

function svgMathPosition(scene) {
  if (scene === '上') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#e9f6ff"/><rect x="88" y="68" width="24" height="50" fill="#9c6b3b"/><circle cx="100" cy="64" r="34" fill="#52b788"/><text x="100" y="28" text-anchor="middle" font-size="26">🐦</text></svg>`;
  if (scene === '下') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#fff6e6"/><rect x="44" y="54" width="112" height="14" rx="4" fill="#d09c60"/><rect x="52" y="68" width="10" height="50" fill="#b07c44"/><rect x="138" y="68" width="10" height="50" fill="#b07c44"/><text x="100" y="106" text-anchor="middle" font-size="28">🐱</text></svg>`;
  return `<svg viewBox="0 0 220 120" width="220" height="120"><rect x="0" y="0" width="220" height="120" rx="14" fill="#fff7e6"/><text x="48" y="72" text-anchor="middle" font-size="36" opacity="${scene === '左' ? '1' : '0.35'}">🫖</text><text x="110" y="74" text-anchor="middle" font-size="40">🥟</text><text x="172" y="72" text-anchor="middle" font-size="36" opacity="${scene === '右' ? '1' : '0.35'}">🥧</text><text x="48" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">茶壶</text><text x="110" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蒸笼</text><text x="172" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蛋挞</text></svg>`;
}

function svgRoomPrep(scene) {
  if (scene === 'in') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="64" y="54" width="72" height="58" rx="6" fill="#d9a566" stroke="#8f6330" stroke-width="3"/><text x="100" y="88" text-anchor="middle" font-size="30">🐱</text><rect x="60" y="74" width="80" height="40" rx="4" fill="#e6b87d" stroke="#8f6330" stroke-width="3" opacity="0.9"/></svg>`;
  if (scene === 'on') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="44" y="64" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/><rect x="52" y="78" width="10" height="40" fill="#a8763e"/><rect x="138" y="78" width="10" height="40" fill="#a8763e"/><text x="100" y="58" text-anchor="middle" font-size="32">📘</text></svg>`;
  if (scene === 'under') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="44" y="48" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/><rect x="52" y="62" width="10" height="54" fill="#a8763e"/><rect x="138" y="62" width="10" height="54" fill="#a8763e"/><text x="100" y="106" text-anchor="middle" font-size="30">⚽</text></svg>`;
  return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><text x="122" y="64" text-anchor="middle" font-size="34">🎒</text><rect x="66" y="46" width="58" height="68" rx="6" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3"/><rect x="58" y="88" width="74" height="12" rx="4" fill="#63a8e5" stroke="#2b6cb0" stroke-width="2.5"/></svg>`;
}


export { svgMascot, svgClock, svgShape3D, svgShape2D, svgCroc, svgMathPosition, svgRoomPrep };
