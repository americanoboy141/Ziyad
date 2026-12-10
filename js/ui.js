/* Gold Miner Idle - UI
   Screens, tabs, canvas drawing, modals. */
const UI = (function () {
  'use strict';
  const C = CONFIG;
  const E = Economy;
  const T = C.TEXT;

  const U = {
    els: {},
    tab: 'workers',
    buy: 1,
    canvas: null,
    ctx: null,
    dpr: 1,
    lastTop: 0,
    lastPanel: 0,
    modalOpen: false,
    toastTimer: 0,
    resetStage: 0
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtHours(seconds) {
    const h = seconds / 3600;
    if (h >= 100) return h.toFixed(0);
    return h.toFixed(1);
  }

  function cache() {
    U.els = {
      gold: document.getElementById('goldVal'),
      dps: document.getElementById('dpsVal'),
      dia: document.getElementById('diaVal'),
      world: document.getElementById('worldVal'),
      time: document.getElementById('timeVal'),
      completion: document.getElementById('completionVal'),
      hpFill: document.getElementById('hpFill'),
      hpText: document.getElementById('hpText'),
      bossWrap: document.getElementById('bossBar'),
      bossFill: document.getElementById('bossFill'),
      bossTime: document.getElementById('bossTime'),
      bossName: document.getElementById('bossName'),
      panel: document.getElementById('panel'),
      toast: document.getElementById('toast'),
      modal: document.getElementById('modal'),
      modalBox: document.getElementById('modalBox'),
      dynamite: document.getElementById('dynamiteBtn'),
      eventBanner: document.getElementById('eventBanner'),
      eventName: document.getElementById('eventName'),
      eventText: document.getElementById('eventText'),
      eventTime: document.getElementById('eventTime'),
      bossAction: document.getElementById('bossActionBtn')
    };
    U.canvas = document.getElementById('rockCanvas');
    U.ctx = U.canvas.getContext('2d');
  }

  /* ---------------- Canvas ---------------- */

  function resizeCanvas() {
    const rect = U.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (U.canvas.width !== w || U.canvas.height !== h) {
      U.canvas.width = w;
      U.canvas.height = h;
      U.dpr = dpr;
    }
  }

  function rockPoints(seed, radius) {
    const pts = [];
    const n = 13;
    let s = seed;
    function rnd() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = radius * (0.78 + rnd() * 0.34);
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.92 });
    }
    return pts;
  }

  function drawRockShape(ctx, cx, cy, radius, world, isBoss, hpRatio) {
    const st = Game.state();
    const seed = isBoss ? world.id * 77 + 13 : world.id * 31 + Math.floor(st.progress[world.id] ? st.progress[world.id].level : 1) * 7;
    const pts = rockPoints(seed, radius);
    ctx.save();
    ctx.translate(cx, cy);

    const g = ctx.createLinearGradient(-radius, -radius, radius, radius);
    g.addColorStop(0, world.colors.rock1);
    g.addColorStop(1, world.colors.rock2);
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();

    /* stone facets */
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.6, -radius * 0.2);
    ctx.lineTo(radius * 0.2, -radius * 0.72);
    ctx.lineTo(radius * 0.65, -radius * 0.05);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.globalAlpha = 1;

    /* cracks grow while HP drops */
    const cracks = Math.floor((1 - hpRatio) * 5);
    ctx.strokeStyle = 'rgba(20,12,8,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < cracks; i++) {
      const angle = (i * 2.1) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * 0.1, Math.sin(angle) * radius * 0.1);
      ctx.lineTo(Math.cos(angle) * radius * 0.45, Math.sin(angle) * radius * 0.45);
      ctx.lineTo(Math.cos(angle + 0.35) * radius * 0.8, Math.sin(angle + 0.35) * radius * 0.8);
      ctx.stroke();
    }

    /* eyes for a boss */
    if (isBoss) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.beginPath();
      ctx.arc(-radius * 0.28, -radius * 0.1, radius * 0.1, 0, Math.PI * 2);
      ctx.arc(radius * 0.3, -radius * 0.12, radius * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a4a';
      ctx.beginPath();
      ctx.arc(-radius * 0.28, -radius * 0.12, radius * 0.04, 0, Math.PI * 2);
      ctx.arc(radius * 0.3, -radius * 0.14, radius * 0.04, 0, Math.PI * 2);
      ctx.fill();
      if (Game.bossShielded()) {
        ctx.strokeStyle = 'rgba(120,220,255,0.85)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#7fdcff';
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }

  function draw() {
    const st = Game.state();
    if (!st || !U.ctx) return;
    resizeCanvas();
    const ctx = U.ctx;
    const dpr = U.dpr;
    const W = U.canvas.width / dpr;
    const H = U.canvas.height / dpr;
    const world = E.worldData(st.world);
    const quality = st.settings.quality;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    /* background */
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, world.colors.bg1);
    bg.addColorStop(1, world.colors.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* dust */
    if (quality !== 'low') {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 18; i++) {
        const x = ((i * 137.5) % W);
        const y = ((i * 79.3) % (H * 0.55));
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    const cx = W / 2;
    const cy = H * 0.52;
    const radius = Math.min(W, H) * 0.31;
    let shakeX = 0, shakeY = 0;
    if (Game.S.shake > 0) {
      shakeX = (Math.random() - 0.5) * Game.S.shake;
      shakeY = (Math.random() - 0.5) * Game.S.shake;
    }

    /* ground shadow */
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx, cy + radius * 1.02, radius * 0.95, radius * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    const isBoss = Game.isBossFight();
    const hp = Game.currentHp();
    const maxHp = Game.currentMaxHp();
    const ratio = maxHp.isZero() ? 0 : Math.max(0, Math.min(1, hp.div(maxHp).toNumber()));

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawRockShape(ctx, cx, cy, radius, world, isBoss, ratio);
    ctx.restore();

    /* particles */
    for (let i = 0; i < Game.S.particles.length; i++) {
      const p = Game.S.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x + shakeX, p.y + shakeY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* floating numbers */
    for (let i = 0; i < Game.S.texts.length; i++) {
      const t = Game.S.texts[i];
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.color;
      ctx.font = '700 ' + t.size + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    /* idle hint */
    if (!isBoss && st.stats.taps < 5 && !Game.bossDefeated(st.world)) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T.clickToMine, cx, H - 12);
    }
  }

  /* ---------------- Top bar ---------------- */

  function updateTop(force) {
    const st = Game.state();
    if (!st) return;
    const now = performance.now();
    if (!force && now - U.lastTop < C.UI.dpsUpdateMs) return;
    U.lastTop = now;
    const world = E.worldData(st.world);
    const p = st.progress[st.world];
    U.els.gold.textContent = st.gold.format();
    U.els.dps.textContent = E.totalDps(st).format() + '/san';
    U.els.dia.textContent = st.diamonds.format();
    const boss = Game.isBossFight();
    U.els.world.textContent = world.name + ' · ' + T.level + ' ' + p.level + (boss ? ' · ' + T.boss : '');
    U.els.time.textContent = T.playTime + ': ' + fmtHours(st.playTime) + ' ' + T.hours;
    U.els.completion.textContent = T.completion + ': ' + E.completion(st).pct.toFixed(1) + '%';

    /* hp bar */
    const hp = Game.currentHp();
    const maxHp = Game.currentMaxHp();
    const ratio = maxHp.isZero() ? 0 : Math.max(0, Math.min(1, hp.div(maxHp).toNumber()));
    U.els.hpFill.style.width = (ratio * 100).toFixed(2) + '%';
    if (!boss && Game.bossDefeated(st.world)) {
      U.els.hpFill.style.width = '0%';
      U.els.hpText.textContent = T.bossDefeated;
    } else {
      U.els.hpText.textContent = hp.format() + ' / ' + maxHp.format();
    }

    if (boss) {
      const b = st.boss;
      U.els.bossWrap.classList.remove('hidden');
      U.els.bossName.textContent = world.boss.name;
      U.els.bossTime.textContent = Math.max(0, b.timeLeft).toFixed(0) + 's';
      U.els.bossFill.style.width = Math.max(0, (b.timeLeft / b.maxTime) * 100).toFixed(1) + '%';
    } else {
      U.els.bossWrap.classList.add('hidden');
    }

    const dynReady = Game.S.dynCd <= 0;
    U.els.dynamite.textContent = T.dynamite + (dynReady ? ' · ' + T.ready : ' · ' + Math.ceil(Game.S.dynCd) + 's');
    U.els.dynamite.classList.toggle('disabled', !dynReady);

    updateEventBanner();

    /* boss mechanic action button (gas / freeze) */
    const mech = boss ? Game.bossMechanic() : null;
    const showAction = !!boss && Game.mechActive() && (mech === 'gas' || mech === 'freeze');
    U.els.bossAction.classList.toggle('hidden', !showAction);
    if (showAction) U.els.bossAction.textContent = mech === 'gas' ? T.gasClear : T.freezeBreak;
  }

  function updateEventBanner() {
    if (!U.els.eventBanner) return;
    if (typeof Events === 'undefined' || !Events.active()) {
      U.els.eventBanner.classList.add('hidden');
      return;
    }
    const ev = Events.active();
    U.els.eventName.textContent = ev.name;
    U.els.eventText.textContent = ev.text;
    U.els.eventTime.textContent = Math.ceil(Events.remaining()) + 's';
    U.els.eventBanner.classList.remove('hidden');
  }

  /* ---------------- Toast + modal ---------------- */

  function toast(msg) {
    U.els.toast.textContent = msg;
    U.els.toast.classList.add('show');
    clearTimeout(U.toastTimer);
    U.toastTimer = setTimeout(function () { U.els.toast.classList.remove('show'); }, C.UI.toastMs);
  }

  function modal(title, body, buttons) {
    U.els.modalBox.innerHTML =
      '<h2>' + esc(title) + '</h2>' +
      '<div class="modal-body">' + body + '</div>' +
      '<div class="modal-actions">' + (buttons || []).map(function (b, i) {
        return '<button class="modal-btn ' + (b.primary ? 'primary' : '') + '" data-modal="' + i + '">' + esc(b.label) + '</button>';
      }).join('') + '</div>';
    U.els.modal.classList.add('show');
    U.modalOpen = true;
    U.els.modal.querySelectorAll('[data-modal]').forEach(function (el) {
      el.onclick = function () {
        const idx = Number(el.getAttribute('data-modal'));
        closeModal();
        const b = (buttons || [])[idx];
        if (b && b.action) b.action();
      };
    });
  }

  function closeModal() {
    U.els.modal.classList.remove('show');
    U.modalOpen = false;
  }

  /* ---------------- Panel ---------------- */

  function buySelector() {
    return '<div class="buy-row">' + C.BUY_OPTIONS.map(function (o) {
      const label = o === 'MAX' ? 'MAX' : 'x' + o;
      return '<button class="chip' + (U.buy === o ? ' active' : '') + '" data-act="buyamount" data-v="' + o + '">' + label + '</button>';
    }).join('') + '</div>';
  }

  function workerRows() {
    const st = Game.state();
    const w = st.world;
    const world = E.worldData(w);
    const b = E.bonuses(st, w);
    let html = '<div class="section-title">' + esc(world.name) + ' · ' + esc(T.tabs.workers) + '</div>';
    html += buySelector();
    for (let i = 0; i < C.WORKER_TYPES.length; i++) {
      const owned = st.workers[w][i] || 0;
      const maxed = owned >= C.MAX_WORKERS_PER_TYPE;
      const amount = U.buy === 'MAX' ? 'max' : U.buy;
      let cost = new BigNumber(0, 0);
      let affordable = false;
      if (amount === 'max') {
        const m = E.maxWorkerBuy(w, i, owned, st.gold);
        if (m > 0) { cost = E.workerCost(w, i, owned, m); affordable = true; }
      } else {
        cost = E.workerCost(w, i, owned, amount);
        affordable = st.gold.gte(cost);
      }
      const inc = E.workerIncome(w, i, owned, b.worker - 1);
      const next = E.nextMilestone(owned);
      const hint = next ? next + T.toMilestone + ' ' + (next - owned) + ' ' + T.milestoneNear : '';
      html += '<div class="row">' +
        '<div class="row-main">' +
        '<div class="row-title">' + esc(world.workers[i]) + ' <span class="owned">x' + owned + '</span></div>' +
        '<div class="row-sub">' + inc.format() + '/san' + (hint ? ' · <span class="hint">' + esc(hint) + '</span>' : '') + '</div>' +
        '</div>' +
        '<button class="buy-btn' + (affordable && !maxed ? '' : ' off') + '" data-act="worker" data-i="' + i + '">' +
        (maxed ? 'MAX' : '<span class="cost">' + cost.format() + '</span><span class="label">' + T.buy + '</span>') +
        '</button>' +
        '</div>';
    }
    return html;
  }

  function toolEffectText(st, w, i) {
    const tool = E.toolState(st, w, i);
    const L = E.toolLevelTotal(tool);
    const e = C.TOOL_EFFECT;
    switch (C.TOOL_LINES[i].id) {
      case 'pickaxe': return 'Toxunuş gücü: ' + E.touchPower(st).format();
      case 'lamp': return 'Qiymətli daş: ' + (E.jewelChance(st) * 100).toFixed(1) + '%';
      case 'glove': return 'Kritik: ' + (E.critChance(st) * 100).toFixed(1) + '% · x' + E.critMult(st).toFixed(2);
      case 'cart': {
        const o = E.offlineParams(st);
        return 'Offline: ' + (o.pct * 100).toFixed(0) + '% · ' + o.hours.toFixed(1) + ' ' + T.hours;
      }
      case 'dynamite': return 'Zərər: ' + E.dynamiteDamage(st).format() + ' · ' + E.dynamiteCooldown(st).toFixed(1) + 's';
      case 'armor': return 'Boss vaxtı: ' + E.bossTimeLimit(st).toFixed(0) + 's · zərər +' + (L * e.armor.perLevelDamage * 100).toFixed(0) + '%';
      default: return '';
    }
  }

  function toolRows() {
    const st = Game.state();
    const w = st.world;
    const world = E.worldData(w);
    const b = E.bonuses(st, w);
    let html = '<div class="section-title">' + esc(world.name) + ' · ' + esc(T.tabs.tools) + '</div>';
    html += buySelector();
    for (let i = 0; i < C.TOOL_LINES.length; i++) {
      const tool = E.toolState(st, w, i);
      const maxedTier = tool.t >= C.MAX_TIER;
      const ready = tool.l >= C.LEVELS_PER_TIER;
      let cost = E.toolUpgradeCost(w, i, tool, b.toolDiscount);
      let affordable = st.gold.gte(cost);
      let buyLabel = '<span class="cost">' + cost.format() + '</span><span class="label">' + T.buy + '</span>';
      if (U.buy === 'MAX') {
        const m = Game.maxToolBuy(w, i);
        if (m > 0) {
          cost = E.toolUpgradeCost(w, i, tool, b.toolDiscount);
          affordable = true;
          buyLabel = '<span class="cost">' + cost.format() + '</span><span class="label">x' + m + '</span>';
        } else {
          affordable = false;
        }
      }
      html += '<div class="row tool-row">' +
        '<div class="row-main">' +
        '<div class="row-title">' + esc(world.tools[i]) + ' <span class="tier">' + esc(C.TOOL_TIERS[tool.t]) + '</span></div>' +
        '<div class="row-sub">' + T.level + ' ' + tool.l + '/' + C.LEVELS_PER_TIER + ' · ' + esc(toolEffectText(st, w, i)) + '</div>' +
        '</div>' +
        (ready && !maxedTier ? '<button class="buy-btn ascend" data-act="ascend" data-i="' + i + '">' + T.ascension + '</button>'
          : '<button class="buy-btn' + (affordable && !maxedTier ? '' : ' off') + '" data-act="tool" data-i="' + i + '">' + (maxedTier && ready ? 'MAX' : buyLabel) + '</button>') +
        '</div>';
      if (ready && !maxedTier) {
        const req = E.ascensionRequirement(w, tool.t + 1);
        html += '<div class="ascend-req">' + req.resource + ' ' + T.resShort + ' · ' + req.gold.format() + ' · ' +
          (req.fragments ? req.fragments + ' ' + T.fragmentsShort + ' · ' : '') +
          (req.diamonds ? req.diamonds + ' ' + T.diamondsShort : '') + '</div>';
      }
    }
    return html;
  }

  function buildingRows() {
    const st = Game.state();
    const w = st.world;
    const world = E.worldData(w);
    const lvl = st.buildings[w] || 0;
    const cost = E.unit(w).mul(C.BUILDING.baseCost).mul(Math.pow(C.BUILDING.growth, lvl));
    const maxed = lvl >= C.BUILDING.maxLevel;
    const affordable = st.gold.gte(cost);
    const bonus = Math.min(lvl * C.BUILDING.perLevelBonus, C.BUILDING.maxLevel * C.BUILDING.perLevelBonus);
    let html = '<div class="section-title">' + esc(world.building.name) + '</div>';
    html += '<div class="card">' +
      '<div class="card-line"><span>' + T.level + '</span><b>' + lvl + ' / ' + C.BUILDING.maxLevel + '</b></div>' +
      '<div class="card-line"><span>' + T.tabs.workers + ' bonusu</span><b>+' + (bonus * 100).toFixed(0) + '%</b></div>' +
      '<div class="perk' + (lvl >= 25 ? ' on' : '') + '">25: ' + esc(world.building.perk25) + '</div>' +
      '<div class="perk' + (lvl >= 50 ? ' on' : '') + '">50: ' + esc(world.building.perk50) + '</div>' +
      '<button class="wide-btn' + (affordable && !maxed ? '' : ' off') + '" data-act="building">' +
      (maxed ? 'MAX' : T.buy + ' · ' + cost.format()) + '</button>' +
      '</div>';
    html += '<div class="card">' +
      '<div class="card-line"><span>' + T.resource + ' (' + esc(world.name) + ')</span><b>' + (st.resources[w] || 0) + '</b></div>' +
      '<div class="card-line"><span>' + T.fragments + '</span><b>' + (st.fragments[w] || 0) + '</b></div>' +
      '<div class="card-line"><span>' + T.relic + '</span><b>' + (st.relics[w] ? esc(world.relic.name) : '—') + '</b></div>' +
      '</div>';
    return html;
  }

  function worldRows() {
    const st = Game.state();
    let html = '<div class="section-title">' + T.tabs.worlds + '</div>';
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      const world = E.worldData(w);
      const unlocked = Game.canSwitch(w);
      const current = st.world === w;
      const p = st.progress[w];
      const done = !!st.bosses[w];
      const gateCost = E.worldGateCost(w);
      let status = T.locked;
      if (current) status = T.play;
      else if (unlocked) status = T.unlocked;
      html += '<div class="world-card' + (current ? ' current' : '') + (unlocked ? '' : ' locked') + '">' +
        '<div class="world-top"><b>' + w + '. ' + esc(world.name) + '</b><span>' + C.TARGET_HOURS[w - 1] + ' ' + T.hours + '</span></div>' +
        '<div class="world-sub">' + status + ' · ' + T.level + ' ' + (p ? p.level : 1) +
        (done ? ' · ' + T.bossDefeated : '') + '</div>';
      if (w > 1 && !unlocked) {
        const prev = w - 1;
        const prevDone = !!st.bosses[prev];
        html += '<div class="world-gate">' + (prevDone
          ? '<button class="wide-btn' + (st.gold.gte(gateCost) ? '' : ' off') + '" data-act="gate" data-w="' + w + '">' + T.payGate + ' · ' + gateCost.format() + '</button>'
          : '<div class="lock-note">' + T.locked + ': ' + E.worldData(prev).boss.name + '</div>') + '</div>';
      } else if (!current) {
        html += '<button class="wide-btn" data-act="world" data-w="' + w + '">' + T.go + '</button>';
      }
      if (current) {
        if (Game.isBossFight()) {
          html += '<div class="lock-note">' + esc(world.boss.text) + '</div>';
        } else if (Game.bossDefeated(w)) {
          html += '<button class="wide-btn" data-act="retry">' + T.bossRetry + '</button>' +
            '<div class="note">' + esc(world.relic.name) + ' · ' + esc(world.relic.text) + '</div>';
          if (w >= C.WORLD_COUNT) {
            html += '<div class="note">Final boss tamamlandı. Təbriklər!</div>';
          }
        }
      }
      html += '</div>';
    }
    return html;
  }

  function prestigeCard() {
    const info = Game.prestigeInfo();
    let html = '<div class="section-title">' + T.prestige + '</div><div class="card">' +
      '<div class="card-line"><span>' + T.prestigeDepth + '</span><b>' + info.depth + '</b></div>' +
      '<div class="card-line"><span>' + T.prestigeBonus + '</span><b>+' + Math.round(info.mult * 100) + '%</b></div>';
    if (info.unlocked) {
      html += '<div class="card-line"><span>' + T.prestigeGain + '</span><b>+' + info.gain + '</b></div>' +
        '<button class="wide-btn prestige" data-act="prestige">' + T.prestige + '</button>' +
        '<div class="note">' + esc(T.prestigeConfirm) + '</div>';
    } else {
      html += '<div class="note">' + esc(T.prestigeLocked) + '</div>';
    }
    return html + '</div>';
  }

  function achievementRows() {
    const st = Game.state();
    let html = '<div class="section-title">' + T.achievements + '</div><div class="card">' +
      '<div class="card-line"><span>' + T.achProgress + '</span><b>' + st.achievements.length + ' / ' + C.ACHIEVEMENTS.length + '</b></div>' +
      '<div class="card-line"><span>' + T.achReward + '</span><b>' + T.diamonds + '</b></div>' +
      '</div>';
    for (let i = 0; i < C.ACHIEVEMENTS.length; i++) {
      const a = C.ACHIEVEMENTS[i];
      const got = st.achievements.indexOf(a.id) >= 0;
      let pct = 0;
      if (!got) pct = Math.max(0, Math.min(100, (Game.achValue(a) / a.target) * 100));
      html += '<div class="ach-row' + (got ? ' done' : '') + '">' +
        '<div class="ach-main">' +
        '<div class="ach-name">' + esc(a.name) + '</div>' +
        '<div class="ach-desc">' + esc(a.desc) + '</div>' +
        (got ? '<div class="ach-desc ach-ok">' + T.achDone + '</div>'
          : '<div class="ach-bar"><div class="ach-fill" style="width:' + pct.toFixed(0) + '%"></div></div>') +
        '</div>' +
        '<div class="ach-reward">' + (got ? '✓' : '+' + a.reward) + '</div>' +
        '</div>';
    }
    return html;
  }

  function menuRows() {
    const st = Game.state();
    const comp = E.completion(st);
    let html = prestigeCard();
    html += '<div class="section-title">' + T.stats + '</div><div class="card">' +
      '<div class="card-line"><span>' + T.totalTime + '</span><b>' + fmtHours(st.playTime) + ' ' + T.hours + '</b></div>' +
      '<div class="card-line"><span>' + T.taps + '</span><b>' + st.stats.taps + '</b></div>' +
      '<div class="card-line"><span>' + T.crits + '</span><b>' + st.stats.crits + '</b></div>' +
      '<div class="card-line"><span>' + T.goldEarned + '</span><b>' + st.stats.gold.format() + '</b></div>' +
      '<div class="card-line"><span>' + T.bossKills + '</span><b>' + st.stats.bossKills + '</b></div>' +
      '<div class="card-line"><span>' + T.bestDps + '</span><b>' + st.stats.bestDps.format() + '/san</b></div>' +
      '<div class="card-line"><span>' + T.completion + '</span><b>' + comp.pct.toFixed(1) + '%</b></div>' +
      '</div>';

    html += '<div class="section-title">' + T.settings + '</div><div class="card">' +
      '<div class="card-line"><span>' + T.quality + '</span></div>' +
      '<div class="buy-row">' +
      ['low', 'medium', 'high'].map(function (q) {
        return '<button class="chip' + (st.settings.quality === q ? ' active' : '') + '" data-act="quality" data-v="' + q + '">' + T[q] + '</button>';
      }).join('') + '</div>' +
      '<div class="card-line"><span>' + T.vibration + '</span>' +
      '<button class="chip' + (st.settings.vibration ? ' active' : '') + '" data-act="vibration">' + (st.settings.vibration ? 'Açıq' : 'Bağlı') + '</button></div>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-line"><span>' + T.exportSave + '</span></div>' +
      '<textarea id="exportBox" class="save-box" readonly>' + esc(Save.exportCode()) + '</textarea>' +
      '<button class="wide-btn" data-act="copy">' + T.copy + '</button>' +
      '<div class="card-line"><span>' + T.importSave + '</span></div>' +
      '<textarea id="importBox" class="save-box" placeholder="' + esc(T.importPlaceholder) + '"></textarea>' +
      '<button class="wide-btn" data-act="import">' + T.importSave + '</button>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-line"><span>' + T.reset + '</span></div>' +
      '<button class="wide-btn danger" data-act="reset">' + T.reset + '</button>' +
      '</div>';

    html += achievementRows();
    html += '<div class="version">' + T.version + ' ' + C.VERSION + '</div>';
    return html;
  }

  function renderPanel() {
    const st = Game.state();
    if (!st || U.modalOpen) return;
    let html = '';
    if (U.tab === 'workers') html = workerRows();
    else if (U.tab === 'tools') html = toolRows();
    else if (U.tab === 'building') html = buildingRows();
    else if (U.tab === 'worlds') html = worldRows();
    else html = menuRows();
    const scroll = U.els.panel.scrollTop;
    U.els.panel.innerHTML = html;
    if (U.tab !== 'menu') U.els.panel.scrollTop = scroll;
  }

  /* ---------------- Events ---------------- */

  function onCanvasTap(ev) {
    ev.preventDefault();
    const rect = U.canvas.getBoundingClientRect();
    let x, y;
    if (ev.touches && ev.touches[0]) {
      x = ev.touches[0].clientX - rect.left;
      y = ev.touches[0].clientY - rect.top;
    } else if (ev.changedTouches && ev.changedTouches[0]) {
      x = ev.changedTouches[0].clientX - rect.left;
      y = ev.changedTouches[0].clientY - rect.top;
    } else {
      x = ev.clientX - rect.left;
      y = ev.clientY - rect.top;
    }
    Game.tap(x, y);
    updateTop(true);
    renderPanel();
  }

  function handleAction(el) {
    const st = Game.state();
    const act = el.getAttribute('data-act');
    if (!act) return;
    if (act === 'buyamount') {
      const v = el.getAttribute('data-v');
      U.buy = v === 'MAX' ? 'MAX' : Number(v);
      renderPanel();
      return;
    }
    if (act === 'worker') {
      const i = Number(el.getAttribute('data-i'));
      const amount = U.buy === 'MAX' ? 'max' : U.buy;
      const bought = Game.buyWorker(i, amount);
      if (!bought) toast(T.notEnough);
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'tool') {
      const i = Number(el.getAttribute('data-i'));
      const amount = U.buy === 'MAX' ? Game.maxToolBuy(st.world, i) : U.buy;
      const bought = Game.buyTool(st.world, i, amount);
      if (!bought) toast(T.notEnough);
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'ascend') {
      const i = Number(el.getAttribute('data-i'));
      const ok = Game.ascendTool(st.world, i);
      toast(ok ? 'Dərəcə yüksəldi!' : 'Tələblər çatmır');
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'building') {
      const ok = Game.buyBuilding();
      if (!ok) toast(T.notEnough);
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'world') {
      const w = Number(el.getAttribute('data-w'));
      if (Game.switchWorld(w)) {
        U.tab = 'workers';
        setActiveTab('workers');
        updateTop(true);
        renderPanel();
      }
      return;
    }
    if (act === 'gate') {
      const w = Number(el.getAttribute('data-w'));
      if (Game.canSwitch(w)) {
        Game.switchWorld(w);
        U.tab = 'workers';
        setActiveTab('workers');
        updateTop(true);
        renderPanel();
        return;
      }
      if (!Game.payGate()) toast(T.notEnough);
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'retry') {
      Game.retryBoss();
      updateTop(true);
      renderPanel();
      return;
    }
    if (act === 'quality') {
      st.settings.quality = el.getAttribute('data-v');
      Save.save(Date.now());
      renderPanel();
      return;
    }
    if (act === 'vibration') {
      st.settings.vibration = !st.settings.vibration;
      Save.save(Date.now());
      renderPanel();
      return;
    }
    if (act === 'copy') {
      const box = document.getElementById('exportBox');
      if (box) {
        box.select();
        try {
          document.execCommand('copy');
          toast(T.copy + ' ✓');
        } catch (e) {
          toast(T.copy);
        }
      }
      return;
    }
    if (act === 'import') {
      const box = document.getElementById('importBox');
      if (!box || !box.value.trim()) return;
      try {
        const loaded = Save.importCode(box.value);
        Game.S.state = loaded;
        Game.S.lastFrame = 0;
        Save.save(Date.now());
        toast(T.loaded);
        updateTop(true);
        renderPanel();
      } catch (e) {
        toast(T.badCode);
      }
      return;
    }
    if (act === 'prestige') {
      const info = Game.prestigeInfo();
      if (!info.unlocked) { toast(T.prestigeLocked); return; }
      modal(T.prestige,
        '<p>' + esc(T.prestigeConfirm) + '</p><p>' + esc(T.prestigeGain) + ': <b>+' + info.gain + '</b></p>',
        [
          {
            label: T.prestige, primary: true, action: function () {
              Game.doPrestige();
              toast(T.prestige + ' ✓');
              saveAndRefresh();
            }
          },
          { label: T.close }
        ]);
      return;
    }
    if (act === 'reset') {
      if (U.resetStage !== 1) {
        U.resetStage = 1;
        modal(T.reset, '<p>' + esc(T.resetConfirm) + '</p>', [
          { label: T.reset, action: function () { U.resetStage = 2; askSecondReset(); } },
          { label: T.close, primary: true }
        ]);
      }
      return;
    }
  }

  function askSecondReset() {
    modal(T.reset, '<p>' + esc(T.resetConfirm2) + '</p>', [
      {
        label: T.reset, action: function () {
          Save.reset();
          Game.S.state = Game.newState();
          saveAndRefresh();
          toast(T.reset);
        }
      },
      { label: T.close, primary: true }
    ]);
  }

  function saveAndRefresh() {
    Save.save(Date.now());
    updateTop(true);
    renderPanel();
  }

  function setActiveTab(tab) {
    U.tab = tab;
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
  }

  function bind() {
    document.getElementById('tabs').addEventListener('click', function (e) {
      const btn = e.target.closest('.tab');
      if (!btn) return;
      setActiveTab(btn.getAttribute('data-tab'));
      renderPanel();
    });

    U.els.panel.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      handleAction(btn);
    });

    U.canvas.addEventListener('pointerdown', onCanvasTap);
    U.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    U.els.dynamite.addEventListener('click', function () {
      if (!Game.useDynamite()) toast(T.cooldown);
      updateTop(true);
    });

    U.els.bossAction.addEventListener('click', function () {
      Game.clearBossMech();
      updateTop(true);
    });

    Game.on('eventStart', function (data) {
      const ev = data.event;
      toast(ev.name + ': ' + ev.text + (data.instant ? ' ✓' : ''));
      updateTop(true);
    });
    Game.on('eventEnd', function () { updateTop(true); });
    Game.on('achievement', function (data) {
      toast(data.ach.name + ' ✓ +' + data.ach.reward + ' ' + T.diamonds);
      updateTop(true);
    });
    Game.on('bossMech', function (data) {
      if (data.mechanic === 'freeze') toast(T.bossFrozen);
    });
    Game.on('prestige', function (data) {
      toast(T.prestige + ' ✓ +' + data.gain + ' ' + T.prestigeDepth);
      updateTop(true);
      renderPanel();
    });

    Game.on('bossStart', function () {
      updateTop(true);
      renderPanel();
      const st = Game.state();
      toast(E.worldData(st.world).boss.name + ' gəldi!');
    });
    Game.on('bossFail', function () {
      updateTop(true);
      renderPanel();
      modal(T.bossFail, '<p>' + esc(E.worldData(Game.state().world).boss.text) + '</p>', [
        { label: T.close, primary: true }
      ]);
    });
    Game.on('bossDefeat', function (data) {
      updateTop(true);
      renderPanel();
      const w = E.worldData(data.world);
      modal(T.bossWin,
        '<p><b>' + esc(w.boss.name) + '</b> yenildi.</p>' +
        '<p>' + esc(w.relic.name) + ' · ' + esc(w.relic.text) + '</p>' +
        '<p>' + esc(T.diamonds) + ': +' + E.bossDiamonds(data.world, true) + ' · ' + esc(T.fragments) + ': +' + C.BOSS.firstFragments + '</p>',
        [{ label: T.close, primary: true }]);
    });
    Game.on('bossRepeated', function () {
      updateTop(true);
      renderPanel();
      toast(T.bossWin + ' +' + C.BOSS.repeatFragments + ' ' + T.fragmentsShort);
    });
    Game.on('ascend', function () {
      updateTop(true);
      renderPanel();
    });
    Game.on('worldUnlocked', function (data) {
      const w = E.worldData(data.world);
      modal(w.name, '<p>' + esc(C.HISTORY['world' + data.world]) + '</p>', [{ label: T.close, primary: true }]);
    });

    window.addEventListener('resize', function () { resizeCanvas(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) Save.save(Date.now());
    });
    window.addEventListener('pagehide', function () { Save.save(Date.now()); });
  }

  /* ---------------- Init ---------------- */

  function showOffline() {
    const info = Game.S.offlineInfo;
    if (!info) return;
    const st = Game.state();
    const canDouble = st.diamonds.gte(C.DIAMONDS.timeSand);
    modal(T.offlineTitle,
      '<p>' + info.hours.toFixed(1) + ' ' + T.hours + ' ' + esc(T.offlineBody) + ' <b>' + info.gain.format() + '</b> ' + esc(T.offlineGain) + '.</p>',
      [
        { label: T.close, action: function () { Game.claimOffline(false); updateTop(true); } },
        { label: T.timeSand + ' (' + C.DIAMONDS.timeSand + ' ' + T.diamonds + ')', primary: canDouble, action: function () { if (!Game.claimOffline(true)) Game.claimOffline(false); updateTop(true); } }
      ]);
  }

  function init() {
    cache();
    bind();
    const loaded = Save.load();
    Game.S.state = loaded || Game.newState();
    if (typeof Events !== 'undefined') Events.reset();
    Game.computeOffline();
    Game.checkAchievements();
    resizeCanvas();
    updateTop(true);
    renderPanel();
    Game.start();
    Game.on('tickUpdate', function () {
      draw();
      updateTop(false);
      const now = performance.now();
      if (now - U.lastPanel > C.UI.panelRefreshMs) {
        U.lastPanel = now;
        if (!U.modalOpen && U.tab !== 'menu') renderPanel();
      }
    });
    setInterval(function () { Save.save(Date.now()); }, C.SAVE_INTERVAL_MS);
    showOffline();
  }

  return { init: init, toast: toast, modal: modal, closeModal: closeModal };
})();

if (typeof document !== 'undefined') {
  window.addEventListener('DOMContentLoaded', function () { UI.init(); });
}
