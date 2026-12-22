// @ts-nocheck
/**
 * 盲盒抽卡商店、开包舞台 & 32 张全息卡册
 */
export function createAlbumViews(ctx) {
  const {
    DATA, CARDS_MOD, RARITY_META, esc, cardById, seriesById, ownedCardCount,
    renderNpcForView, getPackSession, getAlbumFilter,
  } = ctx;

  function renderCollectibleCard(card, count, opts) {
    const o = opts || {};
    const rMeta = RARITY_META[card.rarity] || RARITY_META.R;
    const isOwned = count > 0;
    const holo = isOwned && (card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR');
    return `
      <div class="tgc-card rarity-${card.rarity} ${isOwned ? 'owned' : 'locked'} ${holo ? 'holo' : ''} ${o.compact ? 'compact' : ''}"
           ${isOwned ? `data-action="inspect-card" data-card="${card.id}"` : ''}>
        <div class="tgc-inner">
          <div class="tgc-top">
            <span class="rarity-pill r-${card.rarity}">${rMeta.label}</span>
            ${isOwned && count > 1 ? `<span class="tgc-count">×${count}</span>` : ''}
            ${o.isNew ? `<span class="new-badge">NEW</span>` : ''}
          </div>
          <div class="tgc-art">${isOwned ? CARDS_MOD.renderCardArt(card.id) : CARDS_MOD.renderLockedArt(card.rarity)}</div>
          <div class="tgc-name">${isOwned ? esc(card.name) : '???'}</div>
          ${o.refund > 0 ? `<div class="dup-chip">重复转化 +${o.refund} 币</div>` : ''}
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
            <div class="pack-stage-title">${ser.icon} ${esc(ser.name)}</div>
            <button class="foil-pack ${getPackSession().stage === 'ripping' ? 'ripping' : 'shaking'}" style="background:${ser.packColor};" data-action="rip-pack">
              <div class="foil-tear-line"></div>
              <div class="foil-sheen"></div>
              <div class="foil-icon">${ser.icon}</div>
              <div class="foil-name">${esc(ser.short)}</div>
              <div class="foil-sub">${getPackSession().result.drawCount === 5 ? '五连豪华包 · 保底 SR+' : '单抽盲盒包'}</div>
              <div class="foil-hint">${getPackSession().stage === 'ripping' ? '✨ 正在撕开…' : '👆 点我撕开盲盒！'}</div>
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
            <span class="flip-back-icon">${ser.icon}</span>
            <span class="flip-back-txt">点我翻开</span>
            <span class="rarity-pill r-${res.rarity}" style="margin-top:6px;">${RARITY_META[res.rarity].label} 光芒</span>
          </div>
          <div class="flip-front">${renderCollectibleCard(res.card, res.countAfter, { isNew: res.isNew, refund: res.refund })}</div>
        </div>
      </div>`).join('');
  
    return `
      <div class="overlay-backdrop pack-backdrop">
        <div class="pack-reveal-box">
          <h2>🎉 ${esc(ser.name)} · 开箱惊喜</h2>
          <div class="reveal-grid ${results.length === 1 ? 'single' : 'five'}">${flipCardsHtml}</div>
          ${allFlipped && getPackSession().result.totalRefund > 0 ? `<div class="refund-summary">重复卡牌已自动转化为 <b>+${getPackSession().result.totalRefund} 闯关币</b>！</div>` : ''}
          <div class="btn-row">
            ${!allFlipped ? `<button class="btn-primary" data-action="flip-all">全部翻开 ✨</button>` : ''}
            <button class="btn-primary" data-action="close-pack-to-album">看看我的卡册</button>
            <button class="btn-secondary" data-action="close-pack">继续抽包</button>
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
      const can1 = p.coins >= eco.singlePackCost;
      const can5 = p.coins >= eco.fivePackCost;
      return `
        <div class="pack-card">
          <div class="pack-art" style="background:${ser.packColor};"><div class="pack-art-sheen"></div><span class="pack-art-icon">${ser.icon}</span><span class="pack-art-badge">${sOwned}/${sCards.length}</span></div>
          <div class="pack-info">
            <div class="pack-title">${esc(ser.name)}</div>
            <div class="pack-desc">${esc(ser.desc)}</div>
            <div class="pack-odds">R 60% · SR 28% · SSR 9% · UR 3%</div>
            <div class="pack-btns">
              <button class="btn-draw-one ${can1 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="1" ${can1 ? '' : 'disabled'}>单抽 🪙${eco.singlePackCost}</button>
              <button class="btn-draw-five ${can5 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="5" ${can5 ? '' : 'disabled'}>五连 🪙${eco.fivePackCost} <span>必出SR+</span></button>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button><div class="reward-tabs"><button class="rtab active" data-action="open-gacha">🎁 盲盒抽卡</button><button class="rtab" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      ${renderNpcForView(state, 'compact', 'gacha')}
      <section class="wallet-bar"><div><div class="wallet-label">我的闯关币余额</div><div class="wallet-coins">🪙 ${p.coins}</div></div><div class="wallet-tips"><span>3★ +60币 · 12题 +15 · 16题 +35 · 首通 +40</span><span>重复返币：R+10 / SR+25 / SSR+60 / UR+120</span></div></section>
      <div class="pack-list">${seriesHtml}</div>`;
  }
  
  function renderAlbumPage(state) {
    const p = state.progress;
    const owned = ownedCardCount(p);
    const filtered = DATA.CARDS.filter((c) => getAlbumFilter() === 'all' || c.series === getAlbumFilter());
    const tabs = [{ id: 'all', label: `全部 (${DATA.CARDS.length})` }, ...DATA.CARD_SERIES.map((s) => ({ id: s.id, label: `${s.icon} ${s.short}` }))]
      .map((t) => `<button class="subj-tab ${getAlbumFilter() === t.id ? 'active' : ''}" data-action="filter-album" data-filter="${t.id}">${esc(t.label)}</button>`).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button><div class="reward-tabs"><button class="rtab" data-action="open-gacha">🎁 盲盒抽卡</button><button class="rtab active" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      <div class="subj-tabs">${tabs}</div>
      <div class="album-grid">${filtered.map((c) => renderCollectibleCard(c, p.cards[c.id] || 0, { compact: true })).join('')}</div>`;
  }
  

  return { renderCollectibleCard, renderPackOpeningStage, renderGachaPage, renderAlbumPage };
}
