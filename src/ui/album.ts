// @ts-nocheck
/**
 * 盲盒抽卡商店、开包舞台 & 32 张全息卡册
 */
import { icon } from './icons.ts';

export const SERIES_POSTER_MAP: Record<string, string> = {
  egg: './characters/runner-card.webp',
  hero: './characters/hero-card.webp',
  tactical: './characters/npc-card.webp',
  plant: './characters/target-card.webp',
};

const CARD_TONE_FILTERS = [
  'contrast(1.04) saturate(0.95)',
  'contrast(1.06) hue-rotate(-8deg) saturate(1.08)',
  'contrast(1.05) sepia(0.14) saturate(1.12)',
  'contrast(1.08) hue-rotate(10deg) saturate(1.16)',
  'contrast(1.07) brightness(1.04) hue-rotate(-14deg) saturate(1.18)',
  'contrast(1.09) brightness(1.03) hue-rotate(16deg) saturate(1.2)',
  'contrast(1.12) brightness(1.06) sepia(0.22) saturate(1.3)',
  'contrast(1.14) brightness(1.08) saturate(1.35)',
];

export function getCardVisualMeta(DATA, card) {
  const poster = SERIES_POSTER_MAP[card.series] || './characters/hero-card.webp';
  const globalIdx = DATA.CARDS.findIndex((c) => c.id === card.id);
  const seriesCards = DATA.CARDS.filter((c) => c.series === card.series);
  const idxInSeries = Math.max(0, seriesCards.findIndex((c) => c.id === card.id));
  const num = `#${String(globalIdx >= 0 ? globalIdx + 1 : 1).padStart(2, '0')}`;
  const filter = CARD_TONE_FILTERS[idxInSeries % CARD_TONE_FILTERS.length];
  return { poster, num, filter };
}

export function createAlbumViews(ctx) {
  const {
    DATA, CARDS_MOD, RARITY_META, esc, cardById, seriesById, ownedCardCount,
    renderNpcForView, getPackSession, getAlbumFilter,
  } = ctx;

  function renderCollectibleCard(card, count, opts) {
    const o = opts || {};
    const rMeta = RARITY_META[card.rarity] || RARITY_META.R;
    const ser = seriesById(card.series);
    const isOwned = count > 0;
    const holo = isOwned && (card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR');
    const vis = getCardVisualMeta(DATA, card);
    return `
      <div class="tgc-card rarity-${card.rarity} ${isOwned ? 'owned' : 'locked'} ${holo ? 'holo' : ''} ${o.compact ? 'compact' : ''}"
           ${isOwned ? `data-action="inspect-card" data-card="${card.id}" role="button" tabindex="0"` : ''}>
        <div class="tgc-inner">
          <img class="tgc-poster-img" src="${esc(vis.poster)}" alt="${isOwned ? esc(card.name) : '机密档案'}" loading="lazy" decoding="async" style="${isOwned ? `filter:${vis.filter};` : ''}" />
          ${!isOwned ? `<div class="tgc-blueprint-grid" aria-hidden="true"></div>` : ''}
          <div class="tgc-scrim" aria-hidden="true"></div>
          <div class="tgc-top">
            <span class="rarity-pill r-${card.rarity}">${rMeta.label}</span>
            <span class="tgc-num tabular">${vis.num}</span>
            ${isOwned && count > 1 ? `<span class="tgc-count tabular">×${count}</span>` : ''}
            ${o.isNew ? `<span class="new-badge">NEW</span>` : ''}
          </div>
          ${!isOwned ? `
            <div class="tgc-lock-center" aria-hidden="true">
              <span class="tgc-lock-ring">${icon('lock', 18)}</span>
              <span class="tgc-classified-tag">机密档案</span>
            </div>` : ''}
          <div class="tgc-bottom">
            <span class="tgc-series-tag">${ser ? esc(ser.short) : ''}</span>
            <div class="tgc-name">${isOwned ? esc(card.name) : '待解锁档案'}</div>
            ${o.refund > 0 ? `<div class="dup-chip tabular">重复转化 +${o.refund} 币</div>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderPackOpeningStage() {
    if (!getPackSession()) return '';
    const ser = seriesById(getPackSession().seriesId) || DATA.CARD_SERIES[0];
    if (getPackSession().stage === 'sealed' || getPackSession().stage === 'ripping') {
      return `
        <div class="overlay-backdrop pack-backdrop">
          <div class="pack-stage">
            <div class="pack-stage-title">${esc(ser.name)}</div>
            <button class="foil-pack ${getPackSession().stage === 'ripping' ? 'ripping' : 'shaking'}" style="background:${ser.packColor};" data-action="rip-pack">
              <div class="foil-tear-line"></div>
              <div class="foil-sheen"></div>
              <div class="foil-icon">${icon('package', 46)}</div>
              <div class="foil-name">${esc(ser.short)}</div>
              <div class="foil-sub">${getPackSession().result.drawCount === 5 ? '五连补给包 · 保底 SR+' : '单抽盲盒包'}</div>
              <div class="foil-hint">${getPackSession().stage === 'ripping' ? '正在开启空投…' : '点击拆封补给包'}</div>
            </button>
            <div class="pack-actions"><button class="btn-secondary btn-sm" data-action="close-pack">先收起来</button></div>
          </div>
        </div>`;
    }
    const results = getPackSession().result.results;
    const allFlipped = getPackSession().flipped.every(Boolean);
    const flipCardsHtml = results.map((res, idx) => `
      <div class="flip-slot ${results.length === 1 ? 'single' : ''} ${getPackSession().flipped[idx] ? 'flipped' : ''}" data-action="flip-card" data-idx="${idx}">
        <div class="flip-inner">
          <div class="flip-back" style="background:${ser.packColor};">
            <span class="flip-back-icon">${icon('cards', 28)}</span>
            <span class="flip-back-txt">点击翻开</span>
            <span class="rarity-pill r-${res.rarity}" style="margin-top:6px;">${RARITY_META[res.rarity].label}</span>
          </div>
          <div class="flip-front">${renderCollectibleCard(res.card, res.countAfter, { isNew: res.isNew, refund: res.refund })}</div>
        </div>
      </div>`).join('');

    return `
      <div class="overlay-backdrop pack-backdrop">
        <div class="pack-reveal-box">
          <h2>${esc(ser.name)} · 空投开箱</h2>
          <div class="reveal-grid ${results.length === 1 ? 'single' : 'five'}">${flipCardsHtml}</div>
          ${allFlipped && getPackSession().result.totalRefund > 0 ? `<div class="refund-summary">重复卡牌已自动转化为 <b>+${getPackSession().result.totalRefund} 闯关币</b>！</div>` : ''}
          <div class="btn-row">
            ${!allFlipped ? `<button class="btn-primary" data-action="flip-all">全部翻开</button>` : ''}
            <button class="btn-primary" data-action="close-pack-to-album">查看我的卡册</button>
            <button class="btn-secondary" data-action="close-pack">继续开启</button>
          </div>
        </div>
      </div>`;
  }

  function renderGachaPage(state) {
    const p = state.progress;
    const eco = DATA.BALANCE.economy;
    const owned = ownedCardCount(p);
    const seriesHtml = DATA.CARD_SERIES.map((ser) => {
      const sCards = DATA.CARDS.filter((c) => c.series === ser.id);
      const sOwned = sCards.filter((c) => (p.cards[c.id] || 0) > 0).length;
      const poster = SERIES_POSTER_MAP[ser.id] || './characters/hero-card.webp';
      const can1 = p.coins >= eco.singlePackCost;
      const can5 = p.coins >= eco.fivePackCost;
      return `
        <div class="pack-card">
          <div class="pack-art" style="background:${ser.packColor};"><img class="pack-art-bg" src="${esc(poster)}" alt="" aria-hidden="true" /><div class="pack-art-sheen"></div><span class="pack-art-icon">${icon('package', 30)}</span><span class="pack-art-badge tabular">${sOwned}/${sCards.length}</span></div>
          <div class="pack-info">
            <div class="pack-title">${esc(ser.name)}</div>
            <div class="pack-desc">${esc(ser.desc)}</div>
            <div class="pack-odds tabular">R 60% · SR 28% · SSR 9% · UR 3%</div>
            <div class="pack-btns">
              <button class="btn-draw-one ${can1 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="1" ${can1 ? '' : 'disabled'}>单抽 ${eco.singlePackCost} 币</button>
              <button class="btn-draw-five ${can5 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="5" ${can5 ? '' : 'disabled'}>五连 ${eco.fivePackCost} 币 <span>必出SR+</span></button>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">${icon('chevronLeft', 14)} 返回学习</button><div class="reward-tabs"><button class="rtab active" data-action="open-gacha">${icon('package', 14)} 盲盒抽卡</button><button class="rtab" data-action="open-album">${icon('cards', 14)} 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      ${renderNpcForView(state, 'compact', 'gacha')}
      <section class="wallet-bar"><div><div class="wallet-label">当前闯关币余额</div><div class="wallet-coins tabular">${icon('coin', 22)} ${p.coins}</div></div><div class="wallet-tips"><span>3星 +60币 · 12题 +15 · 16题 +35 · 首通 +40</span><span>重复返币：R+10 / SR+25 / SSR+60 / UR+120</span></div></section>
      <div class="pack-list">${seriesHtml}</div>`;
  }

  function renderAlbumPage(state) {
    const p = state.progress;
    const owned = ownedCardCount(p);
    const filtered = DATA.CARDS.filter((c) => getAlbumFilter() === 'all' || c.series === getAlbumFilter());
    const tabs = [{ id: 'all', label: `全部 (${DATA.CARDS.length})` }, ...DATA.CARD_SERIES.map((s) => ({ id: s.id, label: s.short }))]
      .map((t) => `<button class="subj-tab ${getAlbumFilter() === t.id ? 'active' : ''}" data-action="filter-album" data-filter="${t.id}">${esc(t.label)}</button>`).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">${icon('chevronLeft', 14)} 返回学习</button><div class="reward-tabs"><button class="rtab" data-action="open-gacha">${icon('package', 14)} 盲盒抽卡</button><button class="rtab active" data-action="open-album">${icon('cards', 14)} 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      <div class="subj-tabs">${tabs}</div>
      <div class="album-grid">${filtered.map((c) => renderCollectibleCard(c, p.cards[c.id] || 0, { compact: true })).join('')}</div>`;
  }

  return { renderCollectibleCard, renderPackOpeningStage, renderGachaPage, renderAlbumPage };
}
