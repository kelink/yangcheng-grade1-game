import {
  CAMPAIGN_OPERATOR_LIST,
  CHAPTERS,
  ITEM_ASSETS,
  SIDE_MISSIONS,
  WEAPON_TIERS,
  getOperatorPerk,
  renderAmmoIconSvg,
  type CampaignState,
  type MissionLoot,
  type MissionResolution,
  type OperatorId,
  type ActiveMission,
  type StarterPackKind,
} from '../campaign/campaign.ts';
import { esc } from './dom.ts';
import { icon } from './icons.ts';

function renderLootChips(loot: MissionLoot, upgradedWeapon = false): string {
  const chips: string[] = [];
  if (loot.rations) {
    chips.push(`<span class="loot-chip"><img src="${ITEM_ASSETS.ration}" alt="干粮" />干粮 ×${loot.rations}</span>`);
  }
  if (loot.waters) {
    chips.push(`<span class="loot-chip"><img src="${ITEM_ASSETS.water}" alt="水壶" />水壶 ×${loot.waters}</span>`);
  }
  if (loot.medkits) {
    chips.push(`<span class="loot-chip"><img src="${ITEM_ASSETS.medkit}" alt="医药箱" />医药箱 ×${loot.medkits}</span>`);
  }
  if (loot.ammo) {
    chips.push(`<span class="loot-chip">${renderAmmoIconSvg(20)}弹匣 ×${loot.ammo}</span>`);
  }
  if (loot.flares) {
    chips.push(`<span class="loot-chip"><img src="${ITEM_ASSETS.flare}" alt="信号弹" />信号弹 ×${loot.flares}</span>`);
  }
  if (upgradedWeapon) {
    chips.push(`<span class="loot-chip is-upgrade">${icon('rocket', 14)}武器等级提升！</span>`);
  }
  if (loot.coins) {
    chips.push(`<span class="loot-chip is-coin">${icon('coin', 14)}+${loot.coins} 币</span>`);
  }
  return chips.join('');
}

/**
 * 首页战术物资栏 + 3 章主线战役板 + 4 张支线补给任务卡
 */
export function renderCampaignHomeSection(campaign: CampaignState): string {
  const op = getOperatorPerk(campaign.selectedOperator);
  const wTier = WEAPON_TIERS[campaign.weaponLv] || WEAPON_TIERS[1];
  const hpPct = Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100);
  const isAllCleared = campaign.unlockedChapter >= 4 || campaign.chaptersCleared.includes('ch3');

  const chaptersHtml = CHAPTERS.map((ch) => {
    const unlocked = campaign.unlockedChapter >= ch.order;
    const examPassed = Boolean(campaign.chapterStagePassed[ch.id]);
    const cleared = campaign.chaptersCleared.includes(ch.id);

    let statusCls = 'is-locked';
    let statusLabel = '未解锁';
    let actionHtml = `<button type="button" class="btn-ch-locked" disabled>${icon('lock', 13)} 完成上一章解锁</button>`;

    if (cleared) {
      statusCls = 'is-cleared';
      statusLabel = '已通关';
      actionHtml = `
        <button type="button" class="btn-ch-action is-ghost" data-action="start-chapter-boss" data-chapter="${ch.id}">
          ${icon('refresh', 13)} 再战 ${esc(ch.bossName)}
        </button>`;
    } else if (unlocked && examPassed) {
      statusCls = 'is-boss-ready';
      statusLabel = '② Boss 已解锁';
      actionHtml = `
        <button type="button" class="btn-ch-action is-boss" data-action="start-chapter-boss" data-chapter="${ch.id}">
          ${icon('crosshair', 14)} 挑战 ${esc(ch.bossName)}
        </button>`;
    } else if (unlocked) {
      statusCls = 'is-active';
      statusLabel = '① 待考核';
      const examLabel = ch.beats && ch.beats.length
        ? `知识点考核 ${ch.beats.reduce((n, b) => n + b.questions, 0)} 题（每点答对才过）`
        : `考核 ${ch.examQuestions} 题（每点答对才过）`;
      actionHtml = `
        <button type="button" class="btn-ch-action is-primary" data-action="start-chapter-exam" data-chapter="${ch.id}">
          ${icon('play', 13)} ${examLabel}
        </button>`;
    }

    const subjLabel = ch.subject === 'cn' ? '语文 · 拼音识字' : ch.subject === 'math' ? '数学 · 口算坐标' : '英语 · 听读综合';

    return `
      <article class="campaign-chapter-card tone-${ch.gradeTone} ${statusCls}">
        <div class="ccc-head">
          <span class="ccc-code">${esc(ch.code)}</span>
          <span class="ccc-status">${esc(statusLabel)}</span>
        </div>
        <div class="ccc-body">
          <div class="ccc-thumb">
            <img src="${esc(ch.bossImg)}" alt="${esc(ch.bossName)}" loading="eager" decoding="sync" />
          </div>
          <div class="ccc-info">
            <h3 class="ccc-title">${esc(ch.title)}</h3>
            <div class="ccc-meta">${esc(subjLabel)} · <span class="tabular" style="white-space:nowrap;">Boss ${ch.bossHp}HP</span></div>
            <p class="ccc-brief">${esc(ch.brief)}</p>
          </div>
        </div>
        <div class="ccc-loot-row">
          <span class="ccc-loot-lbl">通关掉落</span>
          ${renderLootChips(ch.bossLoot)}
        </div>
        <div class="ccc-foot">${actionHtml}</div>
      </article>`;
  }).join('');

  const sideHtml = SIDE_MISSIONS.map((sm) => {
    const thumb = sm.iconImg === 'ammo'
      ? `<span class="smc-ammo-wrap">${renderAmmoIconSvg(40)}</span>`
      : `<img src="${esc(sm.iconImg)}" alt="${esc(sm.title)}" loading="eager" decoding="sync" />`;
    return `
      <article class="side-mission-card">
        <div class="smc-top">
          <div class="smc-thumb">${thumb}</div>
          <div class="smc-head">
            <span class="smc-code">${esc(sm.code)}</span>
            <h4 class="smc-title">${esc(sm.title)}</h4>
            <div class="smc-req">考 ${sm.questions} 题 · 答对 ≥${sm.required} 题</div>
          </div>
        </div>
        <div class="smc-loot">${esc(sm.lootLabel)}</div>
        <button type="button" class="smc-btn" data-action="start-side-mission" data-side="${sm.id}">
          ${icon('crosshair', 13)} 出击拿物资
        </button>
      </article>`;
  }).join('');

  return `
    <section class="loadout-panel" aria-label="干员物资背包与状态">
      <div class="loadout-top">
        <div class="loadout-op">
          <img class="loadout-op-img" src="${esc(op.portraitFile)}" alt="${esc(op.name)}" />
          <div class="loadout-op-copy">
            <div class="loadout-op-row">
              <strong>${esc(op.name)}</strong>
              <span class="loadout-call">${esc(op.callsign)}</span>
              <span class="loadout-perk">${esc(op.perkTag)}</span>
            </div>
            <div class="loadout-weapon tabular">${esc(wTier.short)} · 护盾 ${campaign.shield}/3</div>
          </div>
        </div>
        <button type="button" class="btn-switch-op" data-action="open-operator-picker">
          ${icon('layers', 13)} 更换干员/背包
        </button>
      </div>

      <div class="loadout-bars tabular">
        <div class="lbar">
          <span class="lbar-lbl">HP</span>
          <span class="lbar-track"><i class="lbar-fill is-hp" style="width:${hpPct}%"></i></span>
          <span class="lbar-val">${campaign.hp}</span>
        </div>
        <div class="lbar">
          <span class="lbar-lbl">饱食</span>
          <span class="lbar-track"><i class="lbar-fill is-hunger" style="width:${campaign.hunger}%"></i></span>
          <span class="lbar-val">${campaign.hunger}</span>
        </div>
        <div class="lbar">
          <span class="lbar-lbl">水分</span>
          <span class="lbar-track"><i class="lbar-fill is-water" style="width:${campaign.water}%"></i></span>
          <span class="lbar-val">${campaign.water}</span>
        </div>
      </div>

      <div class="loadout-items-strip" role="group" aria-label="随身物资快捷使用">
        <button type="button" class="inv-slot ${campaign.rations <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="ration" title="点击食用战术干粮（饱食+35）">
          <img src="${ITEM_ASSETS.ration}" alt="战术干粮" />
          <span class="inv-name">干粮</span>
          <span class="inv-cnt tabular">×${campaign.rations}</span>
        </button>
        <button type="button" class="inv-slot ${campaign.waters <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="water" title="点击饮用净化水（水分+35）">
          <img src="${ITEM_ASSETS.water}" alt="净化水壶" />
          <span class="inv-name">水壶</span>
          <span class="inv-cnt tabular">×${campaign.waters}</span>
        </button>
        <button type="button" class="inv-slot ${campaign.medkits <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="medkit" title="点击使用急救医药箱（HP+40, 护盾+1）">
          <img src="${ITEM_ASSETS.medkit}" alt="急救医药箱" />
          <span class="inv-name">医药箱</span>
          <span class="inv-cnt tabular">×${campaign.medkits}</span>
        </button>
        <div class="inv-slot is-passive ${campaign.ammo <= 0 ? 'is-empty' : ''}" title="能量弹匣：答对自动消耗提升伤害，耗尽仍可用备用手枪">
          ${renderAmmoIconSvg(34)}
          <span class="inv-name">弹匣</span>
          <span class="inv-cnt tabular">×${campaign.ammo}</span>
        </div>
        <button type="button" class="inv-slot is-flare ${campaign.flares <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="flare" title="发射救援信号弹（战斗内还可排除 1 个错项！）">
          <img src="${ITEM_ASSETS.flare}" alt="救援信号弹" />
          <span class="inv-name">信号弹</span>
          <span class="inv-cnt tabular">×${campaign.flares}</span>
        </button>
      </div>
    </section>

    <section class="campaign-board" aria-label="求生剧情战役板">
      <div class="cb-head">
        <div>
          <span class="step-badge">CAMPAIGN // STORYLINE</span>
          <h2>求生剧情主线（${isAllCleared ? '全章已撤离' : `${Math.min(3, campaign.chaptersCleared.length)}/3 已通关`}）</h2>
        </div>
        <span class="cb-rule">考核通过 → 解锁 Boss 与物资</span>
      </div>
      <div class="chapter-progress-rail" aria-hidden="true">
        ${CHAPTERS.map((ch) => {
          const cleared = campaign.chaptersCleared.includes(ch.id);
          const ready = campaign.unlockedChapter >= ch.order;
          return `<div class="cpr-node ${cleared ? 'is-done' : ready ? 'is-cur' : ''}"><span>${esc(ch.code)}</span></div>`;
        }).join('<span class="cpr-line"></span>')}
      </div>
      <div class="campaign-chapters-grid">${chaptersHtml}</div>

      <div class="cb-subhead">
        <span class="step-badge is-side">SUPPLY RUNS</span>
        <strong>支线补给任务（必须考过才发放物资）</strong>
        <span class="cb-side-count tabular">已完 ${campaign.sideMissionsCleared} 次</span>
      </div>
      <div class="side-missions-grid">${sideHtml}</div>
    </section>
  `;
}

/**
 * 首次启动 / 随时可开的「干员编队 & 初始物资」选择器弹窗
 */
export function renderOperatorPickerModal(campaign: CampaignState, draftOp: OperatorId): string {
  const opCards = CAMPAIGN_OPERATOR_LIST.map((op) => {
    const selected = draftOp === op.id;
    return `
      <button type="button" class="op-pick-card ${selected ? 'is-selected' : ''}" data-action="pick-operator-draft" data-op="${op.id}" style="--op-accent:${op.accent};">
        <img class="op-pick-img" src="${esc(op.cardFile)}" alt="${esc(op.name)} ${esc(op.callsign)}" />
        <span class="op-pick-trim"></span>
        ${selected ? `<span class="op-pick-check">${icon('check', 14)} 已选</span>` : ''}
        <span class="op-pick-scrim">
          <span class="op-pick-call">${esc(op.callsign)} · ${esc(op.title)}</span>
          <span class="op-pick-name">${esc(op.name)}</span>
          <span class="op-pick-perk-tag">${esc(op.perkTag)}</span>
          <span class="op-pick-perk-desc">${esc(op.perkDesc)}</span>
        </span>
      </button>`;
  }).join('');

  const activeDraft = getOperatorPerk(draftOp);
  const startMedkits = campaign.setupDone ? campaign.medkits : 1 + activeDraft.starterExtraMedkits;
  const startShield = campaign.setupDone ? campaign.shield : activeDraft.starterBonusShield;

  return `
    <div class="overlay-backdrop" data-action="close-operator-picker-bg">
      <div class="modal-box op-picker-modal" role="dialog" aria-modal="true" aria-label="选择干员与初始物资">
        <div class="drill-head">
          <div>
            <span class="step-badge">LOADOUT // DEPLOY</span>
            <h2>选择出战干员与战术物资</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-operator-picker" aria-label="稍后再选">${icon('close', 15)}</button>
        </div>
        <p class="op-picker-sub">不同干员拥有专属战场特长。通过主线与支线考核即可持续补充口粮、水壶、医药箱、弹匣与信号弹！</p>
        <div class="op-picker-grid">${opCards}</div>
        <div class="starter-pack-preview">
          <span class="spp-lbl">出发物资包：</span>
          <span class="spp-item"><img src="${ITEM_ASSETS.ration}" alt="干粮" />干粮 ×${campaign.rations}</span>
          <span class="spp-item"><img src="${ITEM_ASSETS.water}" alt="水壶" />水壶 ×${campaign.waters}</span>
          <span class="spp-item"><img src="${ITEM_ASSETS.medkit}" alt="医药箱" />医药箱 ×${startMedkits}</span>
          <span class="spp-item">${renderAmmoIconSvg(18)}弹匣 ×${campaign.ammo}</span>
          <span class="spp-item"><img src="${ITEM_ASSETS.flare}" alt="信号弹" />信号弹 ×${campaign.flares}</span>
          ${startShield > 0 ? `<span class="spp-item is-shield">${icon('shield', 13)}护盾 ×${startShield}</span>` : ''}
        </div>
        <div class="op-picker-actions">
          <button type="button" class="btn-secondary btn-sm" data-action="close-operator-picker">稍后</button>
          <button type="button" class="btn-primary" data-action="confirm-operator-setup" data-op="${draftOp}">
            ${icon('crosshair', 15)} 确认编队，开始行动
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * 战斗界面下方实时物资操作条（干粮 / 水壶 / 医药箱 / 呼唤救援）
 */
export function renderCombatSupplyBar(campaign: CampaignState, mission: ActiveMission | null, canEliminate: boolean, flareHint: string, answering = false): string {
  const hpPct = Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100);
  const ammoLabel = campaign.ammo > 0 ? `弹匣 ×${campaign.ammo}` : '备用手枪';
  const isBoss = mission?.type === 'chapter_boss';
  const isP2 = isBoss && mission?.bossPhase === 2 && (mission.bossHp ?? 0) > 0;

  return `
    <div class="combat-supply-dock${answering ? ' is-answering' : ''}" role="region" aria-label="实时战术补给栏">
      <div class="csd-row">
        <div class="csd-status tabular">
          <span class="csd-chip is-hp">HP <b>${campaign.hp}</b></span>
          <span class="csd-chip">盾 <b>${campaign.shield}</b></span>
          <span class="csd-chip">饱 <b>${campaign.hunger}</b></span>
          <span class="csd-chip">水 <b>${campaign.water}</b></span>
          <span class="csd-chip is-ammo">${renderAmmoIconSvg(14)}<b>${ammoLabel}</b></span>
        </div>
        <div class="csd-actions">
          <button type="button" class="csd-btn ${campaign.rations <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="ration" title="吃干粮（饱食+35）">
            <img src="${ITEM_ASSETS.ration}" alt="干粮" loading="eager" decoding="sync" />
            <span class="csd-lbl">干粮</span>
            <b class="tabular">×${campaign.rations}</b>
          </button>
          <button type="button" class="csd-btn ${campaign.waters <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="water" title="喝水（水分+35）">
            <img src="${ITEM_ASSETS.water}" alt="水壶" loading="eager" decoding="sync" />
            <span class="csd-lbl">喝水</span>
            <b class="tabular">×${campaign.waters}</b>
          </button>
          <button type="button" class="csd-btn ${campaign.medkits <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="medkit" title="医药箱（HP+40, 盾+1）">
            <img src="${ITEM_ASSETS.medkit}" alt="医药箱" loading="eager" decoding="sync" />
            <span class="csd-lbl">医药</span>
            <b class="tabular">×${campaign.medkits}</b>
          </button>
          <button type="button" class="csd-btn is-flare ${campaign.flares <= 0 ? 'is-empty' : ''}" data-action="use-supply" data-supply="flare" title="呼唤救援（HP+45, 排除1错项）" ${campaign.flares <= 0 ? '' : `data-can-elim="${canEliminate ? '1' : '0'}"`}>
            <img src="${ITEM_ASSETS.flare}" alt="信号弹" loading="eager" decoding="sync" />
            <span class="csd-lbl">救援</span>
            <b class="tabular">×${campaign.flares}</b>
          </button>
        </div>
      </div>
      <div class="csd-hp-bar" aria-hidden="true"><i style="width:${hpPct}%"></i></div>
    </div>
    ${isP2 ? `<div class="boss-phase-banner" role="alert">${icon('shield', 14)} <strong>阶段 II 警报：</strong>${esc(mission.bossName)} 启动应急护盾，继续精准打击！</div>` : ''}
    ${flareHint ? `<div class="flare-hint-banner" role="status"><img src="${ITEM_ASSETS.flare}" alt="救援" loading="eager" decoding="sync" /><span><strong>云雀空投提示：</strong>${esc(flareHint)}</span></div>` : ''}
    ${campaign.hp <= 0 ? `
      <div class="emergency-retreat-banner" role="alert">
        <div>
          <strong>${icon('shield', 15)} 紧急撤退 · 需补给</strong>
          <div class="erb-sub">生命值已归零，可立即启用战地应急复苏（恢复至 40 HP）或前往战地医疗站答题补药。</div>
        </div>
        <div class="erb-actions">
          <button type="button" class="btn-primary btn-sm" data-action="mission-revive">免费复苏至 40 HP</button>
          <button type="button" class="btn-secondary btn-sm" data-action="mission-jump-medical">去战地医疗站</button>
        </div>
      </div>` : ''}
  `;
}

/**
 * 主线/Boss/支线考核结算卡（通过掉物资，失败零物资）
 */
export function renderMissionResultCard(
  mission: ActiveMission | null,
  res: MissionResolution,
  campaign: CampaignState,
  correct: number,
  total: number
): string {
  if (!mission || !res) return '';
  if (res.passed) {
    const isFinalWin = mission.type === 'chapter_boss' && mission.chapterId === 'ch3';
    const nextCta = res.unlockedBossChapterId
      ? `<button type="button" class="btn-primary" data-action="start-chapter-boss" data-chapter="${res.unlockedBossChapterId}">${icon('crosshair', 15)} 立即挑战大 Boss！</button>`
      : res.unlockedNextChapter && res.unlockedNextChapter <= 3
        ? `<button type="button" class="btn-primary" data-action="start-chapter-exam" data-chapter="ch${res.unlockedNextChapter}">${icon('chevronRight', 15)} 前往第 ${res.unlockedNextChapter} 章</button>`
        : `<button type="button" class="btn-primary" data-action="go-home">${icon('check', 15)} 返回指挥大厅</button>`;
    return `
      <div class="mission-result-card is-pass ${isFinalWin ? 'is-final' : ''}">
        <div class="mrc-badge">${isFinalWin ? 'MISSION COMPLETE · 全线撤离成功' : '考核通过 · 战利品空投已送达'}</div>
        <div class="mrc-score tabular">成绩：<strong>${correct}/${total}</strong></div>
        <p class="mrc-text">${esc(res.summaryText)}</p>
        <div class="mrc-loot-grid">
          ${renderLootChips(res.lootGranted, res.upgradedWeapon)}
        </div>
        <div class="mrc-weapon tabular">当前武器：${esc((WEAPON_TIERS[campaign.weaponLv] || WEAPON_TIERS[1]).name)} · 弹匣 ×${campaign.ammo}</div>
        <div class="mrc-actions">
          ${nextCta}
          ${res.unlockedBossChapterId || (res.unlockedNextChapter && res.unlockedNextChapter <= 3) ? `<button type="button" class="btn-secondary" data-action="go-home">返回特训营</button>` : ''}
        </div>
      </div>`;
  }

  const beatsHtml = res.beatStatus && res.beatStatus.length
    ? `<div class="mrc-loot-grid">${res.beatStatus.map((b) => `<span class="loot-chip ${b.cleared ? 'is-coin' : 'is-fail-beat'}">${b.cleared ? '✓ 已考过' : '✗ 未答对'} · ${esc(b.label)}</span>`).join('')}</div>`
    : '';
  return `
    <div class="mission-result-card is-fail">
      <div class="mrc-badge is-fail">未通过 · 未发放物资</div>
      <div class="mrc-score tabular">本次成绩：<strong>${correct}/${total}</strong>${res.beatStatus ? '（每个知识点都要最终答对）' : `（需 ${mission.requiredCorrect} 题通过）`}</div>
      ${beatsHtml}
      <p class="mrc-text">${esc(res.summaryText)}</p>
      <div class="mrc-hint">云雀提示：别灰心！可以先去刷支线补充医药箱和弹药，或者再考一次直接拿下！</div>
      <div class="mrc-actions">
        <button type="button" class="btn-primary" data-action="campaign-retry-mission" data-mtype="${esc(mission.type)}" data-mid="${esc(mission.chapterId || mission.id)}">${icon('refresh', 15)} 再考一次</button>
        <button type="button" class="btn-secondary" data-action="mission-jump-medical">先刷支线补血/补弹</button>
        <button type="button" class="btn-ghost btn-sm" data-action="go-home">返回首页</button>
      </div>
    </div>`;
}

/**
 * 开局编队确认后的「出发补给三选一」弹窗（只做最小版：口粮 / 水壶 / 医药箱 各一个礼包）
 */
export function renderStarterPackModal(): string {
  const packs: Array<{ kind: StarterPackKind; name: string; desc: string; img: string; accent: string }> = [
    { kind: 'ration', name: '口粮包', desc: '战术干粮 ×2（饱食 +35/次）', img: ITEM_ASSETS.ration, accent: '#F59E0B' },
    { kind: 'water', name: '净水包', desc: '净化水壶 ×2（水分 +35/次）', img: ITEM_ASSETS.water, accent: '#38BDF8' },
    { kind: 'medkit', name: '医疗包', desc: '急救医药箱 ×1（HP+40 · 护盾+1）', img: ITEM_ASSETS.medkit, accent: '#10B981' },
  ];
  const cards = packs
    .map(
      (p) => `
      <button type="button" class="op-pick-card is-starter" data-action="pick-starter-pack" data-kind="${p.kind}" style="--op-accent:${p.accent};">
        <img class="op-pick-img" src="${esc(p.img)}" alt="${esc(p.name)}" />
        <span class="op-pick-trim"></span>
        <span class="op-pick-scrim">
          <span class="op-pick-name">${esc(p.name)}</span>
          <span class="op-pick-perk-desc">${esc(p.desc)}</span>
        </span>
      </button>`
    )
    .join('');
  return `
    <div class="overlay-backdrop">
      <div class="modal-box op-picker-modal" role="dialog" aria-modal="true" aria-label="选择出发补给">
        <div class="drill-head">
          <div>
            <span class="step-badge">LOADOUT // SUPPLY</span>
            <h2>选择你的出发补给</h2>
          </div>
        </div>
        <p class="op-picker-sub">小队只带得动一样多出来的补给，选一个装进背包！（之后通过主线与支线考核可持续补充全部物资）</p>
        <div class="op-picker-grid">${cards}</div>
      </div>
    </div>`;
}
