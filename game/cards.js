/**
 * 《羊城超能特训营 · 知识大乱斗》v5 盲盒卡册原创矢量插画库
 * 4 大原创系列 × 8 张 = 32 张全内联 SVG（无任何外部图片/版权素材）
 * - egg: 潮流蛋仔盲盒（霓虹派对赛博潮玩蛋）
 * - hero: 灭霸紫晶英雄包（几何剪影与发光胸口能量核心）
 * - tactical: 三角洲战术包（正向科技感探索装备，无暴力元素）
 * - plant: 草坪防线道具包（赛博植物炮台与阳光核芯，零版权素材）
 */
(function (root) {
  'use strict';

  const ART = {
    // ==================== Q萌派对系列 (egg) ====================
    egg_r1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="活力小蛋仔">
      <defs>
        <linearGradient id="bg_er1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4b8"/><stop offset="100%" stop-color="#ffd08a"/></linearGradient>
        <radialGradient id="body_er1" cx="38%" cy="30%" r="68%"><stop offset="0%" stop-color="#fffbe6"/><stop offset="70%" stop-color="#ffe066"/><stop offset="100%" stop-color="#f5a623"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_er1)"/>
      <circle cx="34" cy="40" r="10" fill="#fff" opacity="0.55"/><circle cx="148" cy="52" r="14" fill="#fff" opacity="0.45"/><circle cx="136" cy="156" r="8" fill="#ff9f43" opacity="0.3"/>
      <ellipse cx="90" cy="166" rx="44" ry="11" fill="#d99126" opacity="0.25"/>
      <ellipse cx="52" cy="116" rx="13" ry="20" fill="#ffda6b" stroke="#b96d08" stroke-width="3.5" transform="rotate(-32 52 116)"/>
      <ellipse cx="128" cy="108" rx="13" ry="21" fill="#ffda6b" stroke="#b96d08" stroke-width="3.5" transform="rotate(42 128 108)"/>
      <path d="M90 36 C126 36, 140 82, 136 122 C133 152, 114 166, 90 166 C66 166, 47 152, 44 122 C40 82, 54 36, 90 36Z" fill="url(#body_er1)" stroke="#b96d08" stroke-width="4"/>
      <path d="M47 80 Q90 62 133 80 L132 94 Q90 78 48 94 Z" fill="#e5534b" stroke="#9e2a25" stroke-width="2.5"/>
      <circle cx="90" cy="76" r="9" fill="#ffd166" stroke="#9e2a25" stroke-width="2.5"/>
      <polygon points="90,70 92,75 97,75 93,78 94,82 90,79 86,82 87,78 83,75 88,75" fill="#e5534b"/>
      <ellipse cx="70" cy="116" rx="9" ry="5.5" fill="#ff8fab" opacity="0.65"/>
      <ellipse cx="110" cy="116" rx="9" ry="5.5" fill="#ff8fab" opacity="0.65"/>
      <circle cx="76" cy="106" r="5.5" fill="#2b2118"/><circle cx="78" cy="104" r="2" fill="#fff"/>
      <circle cx="104" cy="106" r="5.5" fill="#2b2118"/><circle cx="106" cy="104" r="2" fill="#fff"/>
      <path d="M81 119 Q90 128 99 119" fill="none" stroke="#8a4d09" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="72" cy="164" rx="14" ry="8" fill="#f58634" stroke="#b96d08" stroke-width="3"/>
      <ellipse cx="108" cy="164" rx="14" ry="8" fill="#f58634" stroke="#b96d08" stroke-width="3"/>
      <polygon points="146,72 149,81 158,84 149,87 146,96 143,87 134,84 143,81" fill="#fff"/>
    </svg>`,

    egg_r2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="草莓奶盖蛋">
      <defs>
        <linearGradient id="bg_er2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe5ee"/><stop offset="100%" stop-color="#ffc2d4"/></linearGradient>
        <radialGradient id="body_er2" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#fff"/><stop offset="75%" stop-color="#ffe8ec"/><stop offset="100%" stop-color="#ffccd8"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_er2)"/>
      <circle cx="32" cy="150" r="12" fill="#fff" opacity="0.5"/><circle cx="150" cy="40" r="16" fill="#fff" opacity="0.5"/>
      <ellipse cx="90" cy="166" rx="44" ry="10" fill="#d96b8c" opacity="0.24"/>
      <path d="M90 38 C126 38, 138 82, 135 122 C132 152, 114 166, 90 166 C66 166, 48 152, 45 122 C42 82, 54 38, 90 38Z" fill="url(#body_er2)" stroke="#c25274" stroke-width="4"/>
      <path d="M48 86 C50 52, 68 38, 90 38 C112 38, 130 52, 132 86 C125 95, 116 82, 108 93 C100 102, 90 83, 82 94 C72 103, 62 84, 48 86Z" fill="#ff7aa2" stroke="#c25274" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="90" cy="36" r="11" fill="#e5383b" stroke="#9e1b24" stroke-width="2.5"/>
      <path d="M84 28 Q90 20 96 28 Q90 30 84 28Z" fill="#38b000"/>
      <rect x="66" y="58" width="10" height="4" rx="2" fill="#ffd166" transform="rotate(-22 71 60)"/>
      <rect x="104" y="56" width="10" height="4" rx="2" fill="#72efdd" transform="rotate(25 109 58)"/>
      <rect x="82" y="70" width="9" height="4" rx="2" fill="#fff" transform="rotate(12 86 72)"/>
      <circle cx="75" cy="112" r="5" fill="#2b2118"/><circle cx="77" cy="110" r="1.8" fill="#fff"/>
      <circle cx="105" cy="112" r="5" fill="#2b2118"/><circle cx="107" cy="110" r="1.8" fill="#fff"/>
      <ellipse cx="66" cy="122" rx="8" ry="5" fill="#ff7aa2" opacity="0.55"/>
      <ellipse cx="114" cy="122" rx="8" ry="5" fill="#ff7aa2" opacity="0.55"/>
      <path d="M82 124 Q90 132 98 124" fill="none" stroke="#a63e5c" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="72" cy="164" rx="13" ry="7.5" fill="#ff8fab" stroke="#c25274" stroke-width="3"/>
      <ellipse cx="108" cy="164" rx="13" ry="7.5" fill="#ff8fab" stroke="#c25274" stroke-width="3"/>
    </svg>`,

    egg_r3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="早茶虾饺蛋">
      <defs>
        <linearGradient id="bg_er3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff0d9"/><stop offset="100%" stop-color="#f7cfa0"/></linearGradient>
        <radialGradient id="body_er3" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#fffaf0"/><stop offset="72%" stop-color="#ffe5d0"/><stop offset="100%" stop-color="#f7b98f"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_er3)"/>
      <path d="M62 42 Q56 26 66 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      <path d="M90 38 Q84 20 94 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      <path d="M118 42 Q112 26 122 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      <ellipse cx="90" cy="167" rx="46" ry="10" fill="#a86f34" opacity="0.24"/>
      <path d="M90 50 C124 50, 138 88, 135 124 C132 152, 114 166, 90 166 C66 166, 48 152, 45 124 C42 88, 56 50, 90 50Z" fill="url(#body_er3)" stroke="#9e5a28" stroke-width="4"/>
      <ellipse cx="90" cy="58" rx="42" ry="14" fill="#e9c48c" stroke="#8a5a26" stroke-width="3.5"/>
      <path d="M52 58 L56 42 Q90 32 124 42 L128 58 Q90 68 52 58Z" fill="#f3d5a5" stroke="#8a5a26" stroke-width="3.5"/>
      <line x1="60" y1="50" x2="120" y2="50" stroke="#b57f3d" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M72 110 Q78 102 84 110" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round"/>
      <path d="M96 110 Q102 102 108 110" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="66" cy="122" rx="8" ry="5" fill="#ff7f7f" opacity="0.6"/>
      <ellipse cx="114" cy="122" rx="8" ry="5" fill="#ff7f7f" opacity="0.6"/>
      <path d="M84 123 Q90 130 96 123" fill="none" stroke="#8a4c22" stroke-width="3" stroke-linecap="round"/>
      <circle cx="90" cy="144" r="10" fill="#1e9e75" opacity="0.9"/>
      <text x="90" y="148" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">茶</text>
      <ellipse cx="72" cy="164" rx="13" ry="7.5" fill="#e58c52" stroke="#8a5a26" stroke-width="3"/>
      <ellipse cx="108" cy="164" rx="13" ry="7.5" fill="#e58c52" stroke="#8a5a26" stroke-width="3"/>
    </svg>`,

    egg_sr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="滑板闪电蛋">
      <defs>
        <linearGradient id="bg_esr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c2f5ff"/><stop offset="60%" stop-color="#a2d2ff"/><stop offset="100%" stop-color="#cdb4db"/></linearGradient>
        <radialGradient id="body_esr1" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#e3fffb"/><stop offset="70%" stop-color="#48cae4"/><stop offset="100%" stop-color="#0096c7"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_esr1)"/>
      <polygon points="34,38 46,38 40,56 50,56 32,80 38,60 28,60" fill="#ffe066" stroke="#c98500" stroke-width="2"/>
      <polygon points="146,32 156,32 150,48 158,48 142,68 148,51 139,51" fill="#ffe066" stroke="#c98500" stroke-width="2"/>
      <g transform="rotate(-8 90 156)">
        <rect x="36" y="150" width="108" height="16" rx="8" fill="#ff5d8f" stroke="#7c2046" stroke-width="3.5"/>
        <circle cx="56" cy="171" r="8" fill="#ffe066" stroke="#5e3a00" stroke-width="3"/>
        <circle cx="124" cy="171" r="8" fill="#ffe066" stroke="#5e3a00" stroke-width="3"/>
        <rect x="52" y="155" width="76" height="5" rx="2.5" fill="#fff" opacity="0.5"/>
      </g>
      <path d="M90 36 C125 36, 138 78, 135 116 C132 142, 114 156, 90 156 C66 156, 48 142, 45 116 C42 78, 55 36, 90 36Z" fill="url(#body_esr1)" stroke="#0b4f6c" stroke-width="4"/>
      <path d="M56 88 L124 88 L122 104 Q108 112 94 100 L86 100 Q72 112 58 104 Z" fill="#1d2d44" stroke="#0b132b" stroke-width="3"/>
      <path d="M62 93 L74 93 L66 102 Z" fill="#72efdd" opacity="0.75"/>
      <path d="M98 93 L110 93 L102 102 Z" fill="#72efdd" opacity="0.75"/>
      <path d="M80 122 Q92 130 103 118" fill="none" stroke="#073b4c" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M90 36 L82 18 L96 28 L104 16 L102 36 Z" fill="#ffe066" stroke="#c98500" stroke-width="2.5"/>
    </svg>`,

    egg_sr2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="星夜画家蛋">
      <defs>
        <linearGradient id="bg_esr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3c096c"/><stop offset="55%" stop-color="#7b2cbf"/><stop offset="100%" stop-color="#c77dff"/></linearGradient>
        <radialGradient id="body_esr2" cx="40%" cy="32%" r="68%"><stop offset="0%" stop-color="#fff"/><stop offset="70%" stop-color="#f2e6ff"/><stop offset="100%" stop-color="#d8b4fe"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_esr2)"/>
      <circle cx="34" cy="40" r="3" fill="#ffe066"/><circle cx="152" cy="48" r="3.5" fill="#fff"/><circle cx="42" cy="146" r="2.5" fill="#72efdd"/><circle cx="146" cy="136" r="3" fill="#ffe066"/>
      <path d="M90 46 C125 46, 138 86, 135 124 C132 152, 114 166, 90 166 C66 166, 48 152, 45 124 C42 86, 55 46, 90 46Z" fill="url(#body_esr2)" stroke="#4c1d95" stroke-width="4"/>
      <ellipse cx="86" cy="46" rx="44" ry="18" fill="#5b21b6" stroke="#2e1065" stroke-width="3.5" transform="rotate(-10 86 46)"/>
      <circle cx="80" cy="28" r="5" fill="#ffe066" stroke="#2e1065" stroke-width="2"/>
      <circle cx="75" cy="108" r="5.5" fill="#2b2118"/><circle cx="77" cy="106" r="2" fill="#fff"/>
      <circle cx="105" cy="108" r="5.5" fill="#2b2118"/><circle cx="107" cy="106" r="2" fill="#fff"/>
      <path d="M82 122 Q90 130 98 122" fill="none" stroke="#4c1d95" stroke-width="3.2" stroke-linecap="round"/>
      <g transform="rotate(24 140 120)">
        <rect x="134" y="88" width="9" height="62" rx="4" fill="#d4a373" stroke="#582f0e" stroke-width="2.5"/>
        <path d="M132 88 Q138.5 64 145 88 Z" fill="#ffd166" stroke="#b96d08" stroke-width="2.5"/>
      </g>
      <circle cx="144" cy="68" r="5" fill="#72efdd" opacity="0.9"/>
      <ellipse cx="72" cy="164" rx="13" ry="7.5" fill="#a855f7" stroke="#4c1d95" stroke-width="3"/>
      <ellipse cx="108" cy="164" rx="13" ry="7.5" fill="#a855f7" stroke="#4c1d95" stroke-width="3"/>
    </svg>`,

    egg_sr3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="派对DJ蛋">
      <defs>
        <linearGradient id="bg_esr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff9f1c"/><stop offset="55%" stop-color="#ff595e"/><stop offset="100%" stop-color="#6a4c93"/></linearGradient>
        <radialGradient id="body_esr3" cx="38%" cy="32%" r="68%"><stop offset="0%" stop-color="#fff8e8"/><stop offset="72%" stop-color="#ffbf69"/><stop offset="100%" stop-color="#ff7f50"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_esr3)"/>
      <rect x="20" y="150" width="8" height="26" rx="3" fill="#ffe066" opacity="0.8"/>
      <rect x="32" y="138" width="8" height="38" rx="3" fill="#72efdd" opacity="0.8"/>
      <rect x="140" y="142" width="8" height="34" rx="3" fill="#ffe066" opacity="0.8"/>
      <rect x="152" y="128" width="8" height="48" rx="3" fill="#72efdd" opacity="0.8"/>
      <path d="M48 92 C48 44, 132 44, 132 92" fill="none" stroke="#1d3557" stroke-width="10" stroke-linecap="round"/>
      <path d="M90 42 C124 42, 138 82, 135 122 C132 152, 114 166, 90 166 C66 166, 48 152, 45 122 C42 82, 56 42, 90 42Z" fill="url(#body_esr3)" stroke="#8c2d19" stroke-width="4"/>
      <rect x="32" y="84" width="22" height="38" rx="9" fill="#00f5d4" stroke="#1d3557" stroke-width="3.5"/>
      <rect x="126" y="84" width="22" height="38" rx="9" fill="#00f5d4" stroke="#1d3557" stroke-width="3.5"/>
      <path d="M68 106 L82 110 L68 114" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M112 106 L98 110 L112 114" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M78 126 Q90 138 102 126 Z" fill="#fff" stroke="#8c2d19" stroke-width="2.5"/>
      <ellipse cx="72" cy="164" rx="13" ry="7.5" fill="#1d3557"/>
      <ellipse cx="108" cy="164" rx="13" ry="7.5" fill="#1d3557"/>
    </svg>`,

    egg_ssr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="皇冠金蛋仔">
      <defs>
        <linearGradient id="bg_essr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff3b0"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
        <radialGradient id="body_essr1" cx="35%" cy="28%" r="70%"><stop offset="0%" stop-color="#ffffd9"/><stop offset="55%" stop-color="#ffd60a"/><stop offset="100%" stop-color="#d97706"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_essr1)"/>
      <g opacity="0.28" fill="#fff"><polygon points="90,100 10,20 38,6"/><polygon points="90,100 170,20 142,6"/><polygon points="90,100 180,100 180,72"/><polygon points="90,100 0,100 0,72"/></g>
      <path d="M52 126 Q34 150 42 172 Q90 182 138 172 Q146 150 128 126 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="3.2" stroke-linejoin="round"/>
      <ellipse cx="72" cy="170" rx="13" ry="7" fill="#f59e0b" stroke="#92400e" stroke-width="2.8"/>
      <ellipse cx="108" cy="170" rx="13" ry="7" fill="#f59e0b" stroke="#92400e" stroke-width="2.8"/>
      <polygon points="58,56 64,28 80,46 90,22 100,46 116,28 122,56" fill="#fff0a6" stroke="#b45309" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="90" cy="40" r="5" fill="#e63946"/><circle cx="68" cy="46" r="3.5" fill="#3a86ff"/><circle cx="112" cy="46" r="3.5" fill="#3a86ff"/>
      <path d="M90 50 C128 50, 140 90, 136 126 C133 154, 114 166, 90 166 C66 166, 47 154, 44 126 C40 90, 52 50, 90 50Z" fill="url(#body_essr1)" stroke="#92400e" stroke-width="4"/>
      <path d="M52 136 Q90 150 128 136" fill="none" stroke="#fff0a6" stroke-width="5" stroke-linecap="round"/>
      <circle cx="90" cy="143" r="6" fill="#e63946" stroke="#fff0a6" stroke-width="2"/>
      <path d="M62 72 Q76 58 96 62" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
      <circle cx="75" cy="108" r="6" fill="#451a03"/><circle cx="77" cy="105.5" r="2.2" fill="#fff"/>
      <circle cx="105" cy="108" r="6" fill="#451a03"/><circle cx="107" cy="105.5" r="2.2" fill="#fff"/>
      <path d="M80 122 Q90 131 100 122" fill="none" stroke="#78350f" stroke-width="3.8" stroke-linecap="round"/>
      <polygon points="32,74 35,83 44,86 35,89 32,98 29,89 20,86 29,83" fill="#fff"/>
      <polygon points="150,104 152,111 159,113 152,115 150,122 148,115 141,113 148,111" fill="#fff"/>
    </svg>`,

    egg_ur1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="彩虹极光蛋皇">
      <defs>
        <linearGradient id="bg_eur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#240046"/><stop offset="50%" stop-color="#3c096c"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
        <linearGradient id="prism_eur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b9d"/><stop offset="28%" stop-color="#ffd166"/><stop offset="58%" stop-color="#06d6a0"/><stop offset="100%" stop-color="#4cc9f0"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_eur1)"/>
      <ellipse cx="90" cy="100" rx="68" ry="68" fill="none" stroke="url(#prism_eur1)" stroke-width="3" opacity="0.55" stroke-dasharray="10,6"/>
      <ellipse cx="90" cy="30" rx="34" ry="8" fill="none" stroke="#ffe066" stroke-width="4"/>
      <path d="M46 108 L14 82 L28 118 L18 134 L50 132 Z" fill="url(#prism_eur1)" stroke="#fff" stroke-width="2"/>
      <path d="M134 108 L166 82 L152 118 L162 134 L130 132 Z" fill="url(#prism_eur1)" stroke="#fff" stroke-width="2"/>
      <path d="M90 44 C128 44, 140 86, 136 124 C133 154, 114 168, 90 168 C66 168, 47 154, 44 124 C40 86, 52 44, 90 44Z" fill="url(#prism_eur1)" stroke="#fff" stroke-width="4"/>
      <path d="M90 54 C118 54, 128 88, 126 118 C124 142, 108 154, 90 154 C72 154, 56 142, 54 118 C52 88, 62 54, 90 54Z" fill="#fff" opacity="0.32"/>
      <circle cx="75" cy="108" r="6.5" fill="#1e1b4b"/><circle cx="77" cy="105" r="2.5" fill="#fff"/>
      <circle cx="105" cy="108" r="6.5" fill="#1e1b4b"/><circle cx="107" cy="105" r="2.5" fill="#fff"/>
      <path d="M80 124 Q90 134 100 124" fill="none" stroke="#1e1b4b" stroke-width="3.8" stroke-linecap="round"/>
      <polygon points="90,62 96,74 108,76 99,84 101,96 90,90 79,96 81,84 72,76 84,74" fill="#fff" opacity="0.9"/>
      <polygon points="34,42 37,50 45,53 37,56 34,64 31,56 23,53 31,50" fill="#ffe066"/>
      <polygon points="148,148 151,156 159,159 151,162 148,170 145,162 137,159 145,156" fill="#72efdd"/>
    </svg>`,

    // ==================== 光之英雄系列 (hero) ====================
    hero_r1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="晨光守卫">
      <defs>
        <linearGradient id="bg_hr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f2b5b"/><stop offset="100%" stop-color="#2c7be5"/></linearGradient>
        <radialGradient id="core_hr1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff"/><stop offset="50%" stop-color="#72efdd"/><stop offset="100%" stop-color="#0096c7"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hr1)"/>
      <circle cx="90" cy="108" r="66" fill="#72efdd" opacity="0.14"/>
      <path d="M52 178 L60 112 L90 98 L120 112 L128 178 Z" fill="#e2e8f0" stroke="#1e3a8a" stroke-width="3.5"/>
      <path d="M62 114 L90 132 L118 114 L112 152 L90 162 L68 152 Z" fill="#3b82f6"/>
      <ellipse cx="90" cy="68" rx="26" ry="30" fill="#f1f5f9" stroke="#1e3a8a" stroke-width="3.5"/>
      <polygon points="86,28 94,28 92,50 88,50" fill="#cbd5e1" stroke="#1e3a8a" stroke-width="2.5"/>
      <polygon points="70,68 85,73 84,78 68,74" fill="#ffe066"/>
      <polygon points="110,68 95,73 96,78 112,74" fill="#ffe066"/>
      <circle cx="90" cy="128" r="13" fill="url(#core_hr1)" stroke="#fff" stroke-width="3"/>
      <circle cx="90" cy="128" r="5" fill="#fff"/>
    </svg>`,

    hero_r2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="疾风飞羽">
      <defs>
        <linearGradient id="bg_hr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#064e3b"/><stop offset="100%" stop-color="#10b981"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hr2)"/>
      <polygon points="90,118 18,74 36,120 90,134" fill="#a7f3d0" opacity="0.7"/>
      <polygon points="90,118 162,74 144,120 90,134" fill="#a7f3d0" opacity="0.7"/>
      <path d="M54 178 L62 110 L90 96 L118 110 L126 178 Z" fill="#ecfdf5" stroke="#065f46" stroke-width="3.5"/>
      <path d="M62 112 L90 132 L118 112 L108 158 L90 166 L72 158 Z" fill="#059669"/>
      <polygon points="90,34 114,62 108,92 90,100 72,92 66,62" fill="#f8fafc" stroke="#065f46" stroke-width="3.5"/>
      <polygon points="72,68 108,68 102,77 78,77" fill="#34d399"/>
      <polygon points="90,114 103,128 90,142 77,128" fill="#ffe066" stroke="#fff" stroke-width="3"/>
    </svg>`,

    hero_r3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="赤焰勇者">
      <defs>
        <linearGradient id="bg_hr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7f1d1d"/><stop offset="100%" stop-color="#ef4444"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hr3)"/>
      <circle cx="90" cy="108" r="64" fill="#fde68a" opacity="0.16"/>
      <path d="M50 178 L58 110 L90 98 L122 110 L130 178 Z" fill="#f8fafc" stroke="#7f1d1d" stroke-width="3.5"/>
      <path d="M58 112 L90 130 L122 112 L114 156 L90 164 L66 156 Z" fill="#dc2626"/>
      <ellipse cx="90" cy="68" rx="25" ry="29" fill="#f8fafc" stroke="#7f1d1d" stroke-width="3.5"/>
      <path d="M74 44 L90 22 L106 44 L98 54 L82 54 Z" fill="#fbbf24" stroke="#7f1d1d" stroke-width="2.5"/>
      <polygon points="71,69 86,74 84,79 70,75" fill="#fef08a"/>
      <polygon points="109,69 94,74 96,79 110,75" fill="#fef08a"/>
      <circle cx="90" cy="129" r="13" fill="#fef08a" stroke="#fff" stroke-width="3"/>
      <circle cx="90" cy="129" r="6" fill="#ef4444"/>
    </svg>`,

    hero_sr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="星芒雷霆">
      <defs>
        <linearGradient id="bg_hsr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#5b21b6"/><stop offset="100%" stop-color="#a855f7"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hsr1)"/>
      <polyline points="22,38 48,72 34,82 62,118" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
      <polyline points="158,34 134,68 148,78 118,116" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
      <path d="M46 178 L58 108 L90 96 L122 108 L134 178 Z" fill="#e2e8f0" stroke="#312e81" stroke-width="3.5"/>
      <path d="M58 110 L90 128 L122 110 L114 156 L90 166 L66 156 Z" fill="#7c3aed"/>
      <polygon points="90,26 116,58 108,92 90,102 72,92 64,58" fill="#f8fafc" stroke="#312e81" stroke-width="3.5"/>
      <polygon points="64,56 44,30 78,44" fill="#fde047" stroke="#312e81" stroke-width="2.5"/>
      <polygon points="116,56 136,30 102,44" fill="#fde047" stroke="#312e81" stroke-width="2.5"/>
      <polygon points="71,69 86,74 84,80 69,75" fill="#72efdd"/>
      <polygon points="109,69 94,74 96,80 111,75" fill="#72efdd"/>
      <polygon points="90,114 106,128 90,144 74,128" fill="#fde047" stroke="#fff" stroke-width="3"/>
    </svg>`,

    hero_sr2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="潮汐波光">
      <defs>
        <linearGradient id="bg_hsr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#023e8a"/><stop offset="55%" stop-color="#0096c7"/><stop offset="100%" stop-color="#90e0ef"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hsr2)"/>
      <ellipse cx="90" cy="126" rx="70" ry="22" fill="none" stroke="#caf0f8" stroke-width="4" opacity="0.65" transform="rotate(-12 90 126)"/>
      <ellipse cx="90" cy="134" rx="58" ry="18" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.55" transform="rotate(14 90 134)"/>
      <path d="M52 178 L60 110 L90 98 L120 110 L128 178 Z" fill="#f0f9ff" stroke="#0369a1" stroke-width="3.5"/>
      <path d="M62 114 L90 132 L118 114 L110 154 L90 164 L70 154 Z" fill="#0284c7"/>
      <ellipse cx="90" cy="68" rx="25" ry="28" fill="#f0f9ff" stroke="#0369a1" stroke-width="3.5"/>
      <path d="M84 36 C90 18, 96 18, 96 42" fill="#38bdf8" stroke="#0369a1" stroke-width="2.5"/>
      <rect x="70" y="67" width="40" height="10" rx="5" fill="#72efdd"/>
      <circle cx="90" cy="128" r="14" fill="#38bdf8" stroke="#fff" stroke-width="3"/>
      <circle cx="90" cy="128" r="6" fill="#fff"/>
    </svg>`,

    hero_sr3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="木棉赤光">
      <defs>
        <linearGradient id="bg_hsr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9a3412"/><stop offset="55%" stop-color="#e5534b"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hsr3)"/>
      <g transform="translate(90 116)">
        <ellipse cx="0" cy="-36" rx="14" ry="26" fill="#ffe4e6" opacity="0.38"/>
        <ellipse cx="34" cy="-11" rx="14" ry="26" fill="#ffe4e6" opacity="0.38" transform="rotate(72 34 -11)"/>
        <ellipse cx="21" cy="29" rx="14" ry="26" fill="#ffe4e6" opacity="0.38" transform="rotate(144 21 29)"/>
        <ellipse cx="-21" cy="29" rx="14" ry="26" fill="#ffe4e6" opacity="0.38" transform="rotate(216 -21 29)"/>
        <ellipse cx="-34" cy="-11" rx="14" ry="26" fill="#ffe4e6" opacity="0.38" transform="rotate(288 -34 -11)"/>
      </g>
      <path d="M50 178 L58 110 L90 98 L122 110 L130 178 Z" fill="#fff7ed" stroke="#9a3412" stroke-width="3.5"/>
      <path d="M58 112 L90 132 L122 112 L114 156 L90 166 L66 156 Z" fill="#e5534b"/>
      <ellipse cx="90" cy="68" rx="25" ry="28" fill="#fff7ed" stroke="#9a3412" stroke-width="3.5"/>
      <path d="M68 48 L90 22 L112 48 L98 56 L82 56 Z" fill="#fcd34d" stroke="#9a3412" stroke-width="2.5"/>
      <polygon points="71,69 86,74 84,79 69,75" fill="#fef08a"/>
      <polygon points="109,69 94,74 96,79 111,75" fill="#fef08a"/>
      <circle cx="90" cy="129" r="13" fill="#fcd34d" stroke="#fff" stroke-width="3"/>
      <circle cx="90" cy="129" r="6" fill="#e5534b"/>
    </svg>`,

    hero_ssr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="曜金破晓者">
      <defs>
        <linearGradient id="bg_hssr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="50%" stop-color="#b45309"/><stop offset="100%" stop-color="#fde047"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hssr1)"/>
      <polygon points="90,118 10,58 26,102 18,128 90,136" fill="#fef08a" stroke="#fff" stroke-width="2"/>
      <polygon points="90,118 170,58 154,102 162,128 90,136" fill="#fef08a" stroke="#fff" stroke-width="2"/>
      <circle cx="90" cy="84" r="46" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.55"/>
      <path d="M48 178 L58 108 L90 96 L122 108 L132 178 Z" fill="#fffbeb" stroke="#92400e" stroke-width="3.5"/>
      <path d="M58 112 L90 130 L122 112 L114 158 L90 168 L66 158 Z" fill="#f59e0b"/>
      <polygon points="90,26 116,58 108,94 90,102 72,94 64,58" fill="#fffbeb" stroke="#92400e" stroke-width="3.5"/>
      <polygon points="74,46 90,16 106,46 90,56" fill="#facc15" stroke="#fff" stroke-width="2"/>
      <polygon points="70,69 86,74 84,79 68,75" fill="#fff"/>
      <polygon points="110,69 94,74 96,79 112,75" fill="#fff"/>
      <polygon points="90,112 106,128 90,146 74,128" fill="#fff" stroke="#f59e0b" stroke-width="3"/>
    </svg>`,

    hero_ur1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="极光银河尊">
      <defs>
        <linearGradient id="bg_hur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="50%" stop-color="#312e81"/><stop offset="100%" stop-color="#701a75"/></linearGradient>
        <linearGradient id="prism_hur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="35%" stop-color="#c084fc"/><stop offset="70%" stop-color="#f472b6"/><stop offset="100%" stop-color="#fde047"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_hur1)"/>
      <circle cx="90" cy="100" r="70" fill="none" stroke="url(#prism_hur1)" stroke-width="3.5" opacity="0.75"/>
      <ellipse cx="90" cy="100" rx="76" ry="22" fill="none" stroke="#fff" stroke-width="2" opacity="0.55" transform="rotate(-18 90 100)"/>
      <polygon points="90,114 14,50 34,98 18,136 90,138" fill="url(#prism_hur1)" opacity="0.88" stroke="#fff" stroke-width="1.8"/>
      <polygon points="90,114 166,50 146,98 162,136 90,138" fill="url(#prism_hur1)" opacity="0.88" stroke="#fff" stroke-width="1.8"/>
      <path d="M50 178 L58 108 L90 96 L122 108 L130 178 Z" fill="#f8fafc" stroke="url(#prism_hur1)" stroke-width="4"/>
      <path d="M60 112 L90 132 L120 112 L112 158 L90 168 L68 158 Z" fill="url(#prism_hur1)"/>
      <polygon points="90,26 116,58 108,94 90,102 72,94 64,58" fill="#f8fafc" stroke="#fff" stroke-width="3"/>
      <polygon points="78,44 90,14 102,44 90,54" fill="url(#prism_hur1)" stroke="#fff" stroke-width="2"/>
      <polygon points="70,69 86,74 84,80 68,75" fill="#72efdd"/>
      <polygon points="110,69 94,74 96,80 112,75" fill="#72efdd"/>
      <polygon points="90,112 106,128 90,146 74,128" fill="#fff" stroke="#38bdf8" stroke-width="3"/>
    </svg>`,

    // ==================== 战术先锋道具系列 (tactical，纯正向科技装备) ====================
    tac_r1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="夜视探索镜">
      <defs>
        <linearGradient id="bg_tr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#134e4a"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tr1)"/>
      <path d="M22 92 L158 92" stroke="#475569" stroke-width="14" stroke-linecap="round"/>
      <rect x="26" y="70" width="128" height="60" rx="22" fill="#334155" stroke="#94a3b8" stroke-width="4"/>
      <circle cx="66" cy="100" r="21" fill="#06b6d4" stroke="#e2e8f0" stroke-width="4"/>
      <circle cx="114" cy="100" r="21" fill="#06b6d4" stroke="#e2e8f0" stroke-width="4"/>
      <circle cx="66" cy="100" r="10" fill="#a5f3fc"/>
      <circle cx="114" cy="100" r="10" fill="#a5f3fc"/>
      <path d="M56 90 L70 90 L60 104 Z" fill="#fff" opacity="0.65"/>
      <path d="M104 90 L118 90 L108 104 Z" fill="#fff" opacity="0.65"/>
      <circle cx="90" cy="84" r="4" fill="#4ade80"/>
      <rect x="52" y="150" width="76" height="8" rx="4" fill="#22d3ee" opacity="0.4"/>
    </svg>`,

    tac_r2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="侦察迷你机">
      <defs>
        <linearGradient id="bg_tr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f2942"/><stop offset="100%" stop-color="#1e40af"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tr2)"/>
      <line x1="40" y1="74" x2="140" y2="126" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
      <line x1="140" y1="74" x2="40" y2="126" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="40" cy="70" rx="22" ry="6" fill="#72efdd" opacity="0.75"/>
      <ellipse cx="140" cy="70" rx="22" ry="6" fill="#72efdd" opacity="0.75"/>
      <ellipse cx="40" cy="130" rx="22" ry="6" fill="#72efdd" opacity="0.75"/>
      <ellipse cx="140" cy="130" rx="22" ry="6" fill="#72efdd" opacity="0.75"/>
      <rect x="64" y="80" width="52" height="40" rx="14" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>
      <circle cx="90" cy="100" r="12" fill="#0ea5e9" stroke="#0f172a" stroke-width="3"/>
      <circle cx="93" cy="97" r="4" fill="#fff"/>
      <circle cx="74" cy="90" r="3" fill="#4ade80"/>
      <circle cx="106" cy="90" r="3" fill="#fbbf24"/>
    </svg>`,

    tac_r3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="加密对讲机">
      <defs>
        <linearGradient id="bg_tr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f766e"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tr3)"/>
      <path d="M108 32 Q128 24 136 44" fill="none" stroke="#5eead4" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M114 22 Q142 12 150 40" fill="none" stroke="#5eead4" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
      <rect x="98" y="32" width="10" height="42" rx="5" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="58" y="66" width="64" height="106" rx="14" fill="#f59e0b" stroke="#451a03" stroke-width="4"/>
      <rect x="68" y="80" width="44" height="30" rx="6" fill="#0f172a" stroke="#451a03" stroke-width="2.5"/>
      <path d="M74 96 L82 96 L86 88 L92 102 L97 92 L106 96" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="70" y1="126" x2="110" y2="126" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <line x1="70" y1="138" x2="110" y2="138" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <line x1="70" y1="150" x2="110" y2="150" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <circle cx="72" cy="73" r="3" fill="#4ade80"/>
    </svg>`,

    tac_sr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="黄金通行卡">
      <defs>
        <linearGradient id="bg_tsr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#7c2d12"/></linearGradient>
        <linearGradient id="gold_tsr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tsr1)"/>
      <g transform="rotate(-14 90 100)">
        <rect x="28" y="60" width="124" height="80" rx="14" fill="url(#gold_tsr1)" stroke="#fff" stroke-width="3.5"/>
        <rect x="28" y="76" width="124" height="14" fill="#1e293b" opacity="0.8"/>
        <rect x="44" y="102" width="24" height="20" rx="4" fill="#fffbeb" stroke="#92400e" stroke-width="2"/>
        <line x1="56" y1="102" x2="56" y2="122" stroke="#92400e" stroke-width="1.5"/>
        <line x1="44" y1="112" x2="68" y2="112" stroke="#92400e" stroke-width="1.5"/>
        <polygon points="122,98 126,108 136,110 128,116 130,126 122,120 114,126 116,116 108,110 118,108" fill="#fff"/>
        <rect x="44" y="128" width="52" height="4" rx="2" fill="#fff" opacity="0.65"/>
      </g>
      <polygon points="140,38 143,47 152,50 143,53 140,62 137,53 128,50 137,47" fill="#fef08a"/>
    </svg>`,

    tac_sr2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="霓虹补给箱">
      <defs>
        <linearGradient id="bg_tsr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#115e59"/><stop offset="100%" stop-color="#0891b2"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tsr2)"/>
      <rect x="34" y="72" width="112" height="74" rx="14" fill="#1e293b" stroke="#2dd4bf" stroke-width="4"/>
      <path d="M36 96 L144 96" stroke="#2dd4bf" stroke-width="4"/>
      <rect x="74" y="88" width="32" height="16" rx="5" fill="#fbbf24" stroke="#fff" stroke-width="2.5"/>
      <path d="M62 72 L62 58 Q90 48 118 58 L118 72" fill="none" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
      <rect x="48" y="114" width="24" height="18" rx="4" fill="#0f766e" stroke="#5eead4" stroke-width="2"/>
      <rect x="108" y="114" width="24" height="18" rx="4" fill="#0f766e" stroke="#5eead4" stroke-width="2"/>
      <rect x="84" y="114" width="12" height="18" rx="4" fill="#4ade80"/>
      <ellipse cx="90" cy="158" rx="54" ry="8" fill="#2dd4bf" opacity="0.3"/>
    </svg>`,

    tac_sr3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="全息罗盘仪">
      <defs>
        <linearGradient id="bg_tsr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#172554"/><stop offset="55%" stop-color="#4338ca"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tsr3)"/>
      <circle cx="90" cy="100" r="56" fill="#0f172a" stroke="#38bdf8" stroke-width="5"/>
      <circle cx="90" cy="100" r="46" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="6,6"/>
      <polygon points="90,52 102,100 90,94 78,100" fill="#fb7185"/>
      <polygon points="90,148 102,100 90,106 78,100" fill="#38bdf8"/>
      <circle cx="90" cy="100" r="7" fill="#fff"/>
      <text x="90" y="64" text-anchor="middle" font-size="11" font-weight="900" fill="#fef08a">N</text>
      <circle cx="90" cy="100" r="64" fill="none" stroke="#67e8f9" stroke-width="2" opacity="0.45"/>
    </svg>`,

    tac_ssr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="先锋荣耀章">
      <defs>
        <linearGradient id="bg_tssr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="50%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tssr1)"/>
      <polygon points="90,102 18,64 32,96 20,118 90,124" fill="#fde047" stroke="#92400e" stroke-width="2.5"/>
      <polygon points="90,102 162,64 148,96 160,118 90,124" fill="#fde047" stroke="#92400e" stroke-width="2.5"/>
      <polygon points="90,44 128,68 122,126 90,158 58,126 52,68" fill="#1e3a8a" stroke="#fde047" stroke-width="5"/>
      <polygon points="90,62 114,78 110,120 90,142 70,120 66,78" fill="#2563eb" stroke="#fff" stroke-width="2.5"/>
      <polygon points="90,74 97,94 118,94 101,106 108,126 90,114 72,126 79,106 62,94 83,94" fill="#fde047" stroke="#92400e" stroke-width="2"/>
    </svg>`,

    tac_ur1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="钻石核心匣">
      <defs>
        <linearGradient id="bg_tur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090d16"/><stop offset="50%" stop-color="#134e4a"/><stop offset="100%" stop-color="#581c87"/></linearGradient>
        <linearGradient id="dia_tur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="30%" stop-color="#67e8f9"/><stop offset="65%" stop-color="#c084fc"/><stop offset="100%" stop-color="#f472b6"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_tur1)"/>
      <circle cx="90" cy="100" r="68" fill="none" stroke="url(#dia_tur1)" stroke-width="3" opacity="0.6" stroke-dasharray="12,6"/>
      <polygon points="90,34 140,62 140,138 90,166 40,138 40,62" fill="none" stroke="#94a3b8" stroke-width="4.5"/>
      <polygon points="90,48 128,96 90,152 52,96" fill="url(#dia_tur1)" stroke="#fff" stroke-width="3.5"/>
      <polygon points="90,48 110,96 90,104 70,96" fill="#fff" opacity="0.55"/>
      <polygon points="70,96 110,96 90,152" fill="#06b6d4" opacity="0.32"/>
      <line x1="52" y1="96" x2="128" y2="96" stroke="#fff" stroke-width="2" opacity="0.75"/>
      <polygon points="34,46 37,54 45,57 37,60 34,68 31,60 23,57 31,54" fill="#fde047"/>
      <polygon points="148,142 151,150 159,153 151,156 148,164 145,156 137,153 145,150" fill="#67e8f9"/>
    </svg>`,

    // ==================== 草坪防线道具系列 (plant，原创赛博植物防线) ====================
    plant_r1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="机甲豌豆">
      <defs>
        <linearGradient id="bg_pr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#052e16"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
        <radialGradient id="pea_pr1" cx="35%" cy="32%" r="65%"><stop offset="0%" stop-color="#bbf7d0"/><stop offset="60%" stop-color="#22c55e"/><stop offset="100%" stop-color="#14532d"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_pr1)"/>
      <circle cx="90" cy="100" r="64" fill="#4ade80" opacity="0.1"/>
      <ellipse cx="64" cy="166" rx="28" ry="10" fill="#16a34a" stroke="#bbf7d0" stroke-width="2" transform="rotate(-14 64 166)"/>
      <ellipse cx="116" cy="166" rx="28" ry="10" fill="#16a34a" stroke="#bbf7d0" stroke-width="2" transform="rotate(14 116 166)"/>
      <path d="M84 166 Q80 132 88 106 L98 106 Q94 134 98 166 Z" fill="#15803d" stroke="#86efac" stroke-width="2.5"/>
      <circle cx="84" cy="86" r="34" fill="url(#pea_pr1)" stroke="#86efac" stroke-width="3.5"/>
      <rect x="104" y="69" width="44" height="32" rx="10" fill="#14532d" stroke="#4ade80" stroke-width="3.5"/>
      <ellipse cx="146" cy="85" rx="9" ry="15" fill="#052e16" stroke="#a3e635" stroke-width="3"/>
      <circle cx="146" cy="85" r="5" fill="#a3e635"/>
      <circle cx="72" cy="76" r="6" fill="#052e16"/><circle cx="74" cy="74" r="2.2" fill="#86efac"/>
      <circle cx="96" cy="76" r="6" fill="#052e16"/><circle cx="98" cy="74" r="2.2" fill="#86efac"/>
      <path d="M56 64 Q42 46 34 56 Q44 74 58 72 Z" fill="#4ade80" stroke="#bbf7d0" stroke-width="2"/>
      <circle cx="164" cy="85" r="7" fill="#d9f99d" stroke="#22c55e" stroke-width="2.5"/>
    </svg>`,

    plant_r2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="极寒冰晶射手">
      <defs>
        <linearGradient id="bg_pr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#082f49"/><stop offset="100%" stop-color="#0284c7"/></linearGradient>
        <radialGradient id="ice_pr2" cx="35%" cy="32%" r="65%"><stop offset="0%" stop-color="#f0f9ff"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0369a1"/></radialGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_pr2)"/>
      <polygon points="32,40 36,48 44,50 36,52 32,60 28,52 20,50 28,48" fill="#bae6fd"/>
      <polygon points="150,36 153,42 159,44 153,46 150,52 147,46 141,44 147,42" fill="#e0f2fe"/>
      <ellipse cx="64" cy="166" rx="26" ry="9" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="2" transform="rotate(-12 64 166)"/>
      <ellipse cx="116" cy="166" rx="26" ry="9" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="2" transform="rotate(12 116 166)"/>
      <rect x="85" y="106" width="12" height="60" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
      <polygon points="56,64 36,42 52,72" fill="#bae6fd" stroke="#fff" stroke-width="1.5"/>
      <polygon points="62,56 50,30 70,56" fill="#7dd3fc" stroke="#fff" stroke-width="1.5"/>
      <circle cx="84" cy="86" r="34" fill="url(#ice_pr2)" stroke="#e0f2fe" stroke-width="3.5"/>
      <rect x="104" y="69" width="42" height="32" rx="10" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="3.5"/>
      <ellipse cx="144" cy="85" rx="8" ry="14" fill="#082f49" stroke="#e0f2fe" stroke-width="3"/>
      <circle cx="163" cy="85" r="7" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/>
      <polygon points="74,72 80,76 74,80 68,76" fill="#fff"/>
      <polygon points="96,72 102,76 96,80 90,76" fill="#fff"/>
    </svg>`,

    plant_r3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="合金坚果盾">
      <defs>
        <linearGradient id="bg_pr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#451a03"/></linearGradient>
        <linearGradient id="nut_pr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="45%" stop-color="#b45309"/><stop offset="100%" stop-color="#451a03"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_pr3)"/>
      <path d="M90 36 C126 36, 140 76, 138 118 C136 154, 118 168, 90 168 C62 168, 44 154, 42 118 C40 76, 54 36, 90 36Z" fill="url(#nut_pr3)" stroke="#94a3b8" stroke-width="5"/>
      <path d="M52 102 L128 102 M56 138 L124 138" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="10,6" opacity="0.65"/>
      <rect x="64" y="72" width="52" height="16" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
      <circle cx="78" cy="80" r="4" fill="#38bdf8"/><circle cx="102" cy="80" r="4" fill="#38bdf8"/>
      <path d="M76 118 Q90 124 104 118" fill="none" stroke="#fef3c7" stroke-width="4" stroke-linecap="round"/>
      <polygon points="90,48 99,56 90,64 81,56" fill="#fde047" stroke="#fff" stroke-width="1.5"/>
      <ellipse cx="90" cy="172" rx="46" ry="8" fill="#000" opacity="0.32"/>
    </svg>`,

    plant_sr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="聚变向日葵">
      <defs>
        <linearGradient id="bg_psr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="55%" stop-color="#b45309"/><stop offset="100%" stop-color="#14532d"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_psr1)"/>
      <circle cx="90" cy="86" r="64" fill="#fde047" opacity="0.16"/>
      <ellipse cx="64" cy="166" rx="26" ry="9" fill="#22c55e" stroke="#bbf7d0" stroke-width="2" transform="rotate(-14 64 166)"/>
      <ellipse cx="116" cy="166" rx="26" ry="9" fill="#22c55e" stroke="#bbf7d0" stroke-width="2" transform="rotate(14 116 166)"/>
      <rect x="84" y="114" width="12" height="52" rx="5" fill="#16a34a" stroke="#86efac" stroke-width="2"/>
      <g transform="translate(90 86)">
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fde047" stroke="#b45309" stroke-width="2"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fbbf24" stroke="#b45309" stroke-width="2" transform="rotate(45)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fde047" stroke="#b45309" stroke-width="2" transform="rotate(90)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fbbf24" stroke="#b45309" stroke-width="2" transform="rotate(135)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fde047" stroke="#b45309" stroke-width="2" transform="rotate(180)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fbbf24" stroke="#b45309" stroke-width="2" transform="rotate(225)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fde047" stroke="#b45309" stroke-width="2" transform="rotate(270)"/>
        <ellipse cx="0" cy="-42" rx="11" ry="20" fill="#fbbf24" stroke="#b45309" stroke-width="2" transform="rotate(315)"/>
        <circle cx="0" cy="0" r="28" fill="#78350f" stroke="#fef08a" stroke-width="3.5"/>
        <circle cx="-10" cy="-5" r="4.5" fill="#fef08a"/><circle cx="10" cy="-5" r="4.5" fill="#fef08a"/>
        <path d="M-11 8 Q0 18 11 8" fill="none" stroke="#fef08a" stroke-width="3.5" stroke-linecap="round"/>
      </g>
    </svg>`,

    plant_sr2: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="磁暴电磁菇">
      <defs>
        <linearGradient id="bg_psr2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="60%" stop-color="#581c87"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_psr2)"/>
      <circle cx="90" cy="84" r="62" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="10,7" opacity="0.65"/>
      <circle cx="90" cy="84" r="48" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6,6" opacity="0.6"/>
      <path d="M74 114 L78 164 L102 164 L106 114 Z" fill="#e2e8f0" stroke="#4c1d95" stroke-width="3"/>
      <path d="M40 110 C40 48, 140 48, 140 110 Z" fill="#7e22ce" stroke="#e9d5ff" stroke-width="3.5"/>
      <path d="M56 72 C56 44, 124 44, 124 72" fill="none" stroke="#38bdf8" stroke-width="4"/>
      <circle cx="90" cy="82" r="14" fill="#38bdf8" stroke="#fff" stroke-width="3"/>
      <circle cx="90" cy="82" r="6" fill="#fff"/>
      <polyline points="26,76 42,84 34,94 48,100" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
      <polyline points="154,76 138,84 146,94 132,100" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
      <rect x="82" y="132" width="16" height="5" rx="2" fill="#7e22ce"/>
    </svg>`,

    plant_sr3: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="闪电芦苇">
      <defs>
        <linearGradient id="bg_psr3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#065f46"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_psr3)"/>
      <polyline points="122,56 150,40 140,68 166,58 136,92" fill="none" stroke="#fde047" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="56,64 26,48 38,76 16,70 46,98" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M84 170 L84 96 M96 170 L96 106" stroke="#22c55e" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="70" cy="158" rx="24" ry="8" fill="#16a34a" transform="rotate(-18 70 158)"/>
      <ellipse cx="110" cy="158" rx="24" ry="8" fill="#16a34a" transform="rotate(18 110 158)"/>
      <rect x="74" y="42" width="32" height="56" rx="16" fill="#0ea5e9" stroke="#fef08a" stroke-width="3.5"/>
      <circle cx="90" cy="56" r="10" fill="#fde047" stroke="#fff" stroke-width="2.5"/>
      <circle cx="82" cy="78" r="4" fill="#0f172a"/><circle cx="98" cy="78" r="4" fill="#0f172a"/>
      <path d="M84 86 L96 86" stroke="#fef08a" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,

    plant_ssr1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="量子玉米炮">
      <defs>
        <linearGradient id="bg_pssr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="50%" stop-color="#b45309"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
        <linearGradient id="corn_pssr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#eab308"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_pssr1)"/>
      <rect x="28" y="136" width="124" height="22" rx="10" fill="#334155" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="54" cy="158" r="12" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      <circle cx="126" cy="158" r="12" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      <g transform="rotate(-24 90 104)">
        <rect x="34" y="76" width="114" height="46" rx="22" fill="url(#corn_pssr1)" stroke="#fff" stroke-width="3.5"/>
        <line x1="60" y1="78" x2="60" y2="120" stroke="#a16207" stroke-width="2"/>
        <line x1="84" y1="78" x2="84" y2="120" stroke="#a16207" stroke-width="2"/>
        <line x1="108" y1="78" x2="108" y2="120" stroke="#a16207" stroke-width="2"/>
        <ellipse cx="144" cy="99" rx="9" ry="18" fill="#fef08a" stroke="#f97316" stroke-width="3"/>
      </g>
      <path d="M52 126 Q90 104 128 128 L120 142 Q90 132 60 142 Z" fill="#16a34a" stroke="#bbf7d0" stroke-width="2.5"/>
      <polygon points="148,44 152,54 162,58 152,62 148,72 144,62 134,58 144,54" fill="#fef08a"/>
    </svg>`,

    plant_ur1: () => `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="时空太阳神">
      <defs>
        <linearGradient id="bg_pur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="45%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#065f46"/></linearGradient>
        <linearGradient id="sun_pur1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#22c55e"/></linearGradient>
      </defs>
      <rect width="180" height="200" rx="18" fill="url(#bg_pur1)"/>
      <circle cx="90" cy="94" r="70" fill="none" stroke="url(#sun_pur1)" stroke-width="3.5" stroke-dasharray="12,6" opacity="0.8"/>
      <ellipse cx="90" cy="94" rx="76" ry="20" fill="none" stroke="#fde047" stroke-width="2.5" opacity="0.65" transform="rotate(-16 90 94)"/>
      <g transform="translate(90 94)">
        <polygon points="0,-60 12,-28 0,-18 -12,-28" fill="#fef08a"/>
        <polygon points="0,60 12,28 0,18 -12,28" fill="#34d399"/>
        <polygon points="-60,0 -28,-12 -18,0 -28,12" fill="#fde047"/>
        <polygon points="60,0 28,-12 18,0 28,12" fill="#fde047"/>
        <polygon points="-42,-42 -16,-24 -24,-16" fill="#38bdf8"/>
        <polygon points="42,-42 16,-24 24,-16" fill="#f472b6"/>
        <polygon points="-42,42 -16,24 -24,16" fill="#f472b6"/>
        <polygon points="42,42 16,24 24,16" fill="#38bdf8"/>
        <circle cx="0" cy="0" r="32" fill="url(#sun_pur1)" stroke="#fff" stroke-width="3.5"/>
        <polygon points="0,-16 14,0 0,16 -14,0" fill="#fff"/>
      </g>
      <polygon points="34,36 37,44 45,47 37,50 34,58 31,50 23,47 31,44" fill="#fef08a"/>
      <polygon points="148,148 151,156 159,159 151,162 148,170 145,162 137,159 145,156" fill="#34d399"/>
    </svg>`,
  };

  function renderCardArt(cardId) {
    const fn = ART[cardId];
    return fn ? fn() : `<svg viewBox="0 0 180 200"><rect width="180" height="200" rx="18" fill="#e2e8f0"/><text x="90" y="112" text-anchor="middle" font-size="48">🎁</text></svg>`;
  }

  function renderLockedArt(rarity) {
    const stroke = rarity === 'UR' ? '#c084fc' : rarity === 'SSR' ? '#f59e0b' : rarity === 'SR' ? '#8b5cf6' : '#60a5fa';
    return `<svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg" aria-label="未解锁卡片">
      <rect width="180" height="200" rx="18" fill="#2b2118" opacity="0.9"/>
      <circle cx="90" cy="96" r="46" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="8,6" opacity="0.55"/>
      <text x="90" y="114" text-anchor="middle" font-size="56" font-weight="900" fill="${stroke}" opacity="0.8">?</text>
      <text x="90" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#cbd5e1">等待解锁</text>
    </svg>`;
  }

  const API = { renderCardArt, renderLockedArt };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_CARDS = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
