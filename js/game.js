/* Gold Miner Idle - GAME
   Main loop, digging, boss logic. */
const Game = (function () {
  'use strict';
  const C = CONFIG;
  const E = Economy;

  const S = {
    state: null,
    particles: [],
    texts: [],
    shake: 0,
    dynCd: 0,
    lastFrame: 0,
    running: false,
    speed: 1,
    offlineInfo: null,
    listeners: {}
  };

  function on(evt, cb) {
    (S.listeners[evt] = S.listeners[evt] || []).push(cb);
  }

  function emit(evt, data) {
    (S.listeners[evt] || []).forEach(function (cb) { cb(data); });
  }

  function blankTool() { return { t: 0, l: 0 }; }

  function newState() {
    const now = Date.now();
    const st = {
      v: C.VERSION,
      created: now,
      lastSeen: now,
      playTime: 0,
      gold: new BigNumber(0, 0),
      diamonds: new BigNumber(C.START_DIAMONDS, 0),
      world: C.START_WORLD,
      progress: {},
      workers: {},
      tools: {},
      buildings: {},
      resources: {},
      fragments: {},
      bosses: {},
      relics: {},
      friends: {},
      skins: {},
      achievements: [],
      gatePaid: {},
      firstRock: {},
      stats: { taps: 0, crits: 0, gold: new BigNumber(0, 0), bossKills: 0, bestDps: new BigNumber(0, 0) },
      settings: { quality: 'high', vibration: true },
      boss: null
    };
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      st.workers[w] = [0, 0, 0, 0, 0, 0];
      st.tools[w] = [];
      for (let i = 0; i < C.TOOL_LINES.length; i++) st.tools[w].push(blankTool());
      st.buildings[w] = 0;
      st.resources[w] = 0;
      st.fragments[w] = 0;
      st.progress[w] = { level: 1, hp: E.rockHp(w, 1) };
      st.skins[w] = {};
    }
    st.friends[C.START_WORLD] = true;
    return st;
  }

  function state() { return S.state; }

  function progress(w) { return S.state.progress[w]; }

  function isBossFight() {
    return !!(S.state.boss && S.state.boss.active);
  }

  function isBossLevel() {
    return S.state.progress[S.state.world].level >= C.BOSS_LEVEL;
  }

  function bossDefeated(w) {
    return !!S.state.bosses[w];
  }

  /* ---------- Rock / boss ---------- */

  function startBoss() {
    const w = S.state.world;
    if (bossDefeated(w)) return;
    S.state.boss = {
      active: true,
      hp: E.bossHp(w),
      maxHp: E.bossHp(w),
      timeLeft: E.bossTimeLimit(S.state),
      maxTime: E.bossTimeLimit(S.state),
      shieldUntil: 0,
      nextShield: C.BOSS.shield.interval,
      nextDive: C.BOSS.dive.interval
    };
    S.dynCd = 0;
    emit('bossStart');
  }

  function currentHp() {
    if (isBossFight()) return S.state.boss.hp;
    const p = progress(S.state.world);
    return p.hp;
  }

  function currentMaxHp() {
    if (isBossFight()) return S.state.boss.maxHp;
    return E.rockHp(S.state.world, progress(S.state.world).level);
  }

  function bossShielded() {
    if (!isBossFight()) return false;
    return Date.now() < S.state.boss.shieldUntil;
  }

  function damageMultiplier() {
    let mult = 1;
    if (isBossFight()) {
      if (bossShielded()) mult *= C.BOSS.shield.damageMult;
      mult *= E.bossDamageMult(S.state);
    }
    return mult;
  }

  /* Returns the damage that was applied */
  function applyDamage(dmg) {
    let applied = dmg.mul(damageMultiplier());
    if (!isFinite(applied.m) || applied.isZero()) return new BigNumber(0, 0);

    if (isBossFight()) {
      const b = S.state.boss;
      b.hp = b.hp.sub(applied);
      if (b.hp.m <= 0) {
        b.hp = new BigNumber(0, 0);
        defeatBoss();
      }
    } else if (isBossLevel() && !bossDefeated(S.state.world)) {
      /* boss is waiting to start: no damage */
      return new BigNumber(0, 0);
    } else if (bossDefeated(S.state.world) && isBossLevel()) {
      return new BigNumber(0, 0);
    } else {
      const p = progress(S.state.world);
      p.hp = p.hp.sub(applied);
      if (p.hp.m <= 0) {
        p.hp = new BigNumber(0, 0);
        breakRock();
      }
    }
    return applied;
  }

  function addGold(amount) {
    if (!amount || amount.isZero()) return;
    S.state.gold = S.state.gold.add(amount);
    S.state.stats.gold = S.state.stats.gold.add(amount);
  }

  function breakRock() {
    const st = S.state;
    const w = st.world;
    const p = progress(w);
    const lvl = p.level;
    let res = E.rockResource(w, lvl, false);
    /* world 1 building perk: first rock of the run gives double resource */
    if (w === 1 && st.buildings[1] >= 25 && !st.firstRock[1]) {
      res *= 2;
      st.firstRock[1] = true;
    }
    st.resources[w] = (st.resources[w] || 0) + res;
    if (lvl < C.BOSS_LEVEL) {
      p.level += 1;
      p.hp = E.rockHp(w, p.level);
      if (p.level >= C.BOSS_LEVEL) {
        startBoss();
      }
    }
    emit('rockBreak', { resource: res, level: p.level });
  }

  function defeatBoss() {
    const st = S.state;
    const w = st.world;
    if (!isBossFight()) return;
    if (st.boss.repeat) {
      bossRepeatReward();
      return;
    }
    st.diamonds = st.diamonds.add(E.bossDiamonds(w, true));
    st.fragments[w] = (st.fragments[w] || 0) + C.BOSS.firstFragments;
    st.bosses[w] = true;
    st.stats.bossKills += 1;
    st.relics[w] = true;
    st.boss = null;
    emit('bossDefeat', { world: w });
  }

  function retryBoss() {
    const w = S.state.world;
    if (!bossDefeated(w)) {
      startBoss();
      return;
    }
    /* repeat kill: 1 diamond, 1 fragment */
    S.state.boss = {
      active: true,
      hp: E.bossHp(w),
      maxHp: E.bossHp(w),
      timeLeft: E.bossTimeLimit(S.state),
      maxTime: E.bossTimeLimit(S.state),
      shieldUntil: 0,
      nextShield: C.BOSS.shield.interval,
      nextDive: C.BOSS.dive.interval,
      repeat: true
    };
    emit('bossStart');
  }

  function bossTimerEnd() {
    const st = S.state;
    if (!isBossFight()) return;
    if (st.boss.repeat) {
      st.boss = null;
      emit('bossFail', { repeat: true });
      return;
    }
    const b = st.boss;
    b.active = false;
    b.hp = b.maxHp;
    emit('bossFail', {});
  }

  function bossRepeatReward() {
    const st = S.state;
    const w = st.world;
    st.diamonds = st.diamonds.add(E.bossDiamonds(w, false));
    st.fragments[w] = (st.fragments[w] || 0) + C.BOSS.repeatFragments;
    st.stats.bossKills += 1;
    st.boss = null;
    emit('bossRepeated', { world: w });
  }

  /* ---------- Actions ---------- */

  function tap(x, y) {
    const st = S.state;
    if (!st) return;
    if (st.boss && st.boss.active === false) return;
    if (!st.boss && isBossLevel() && !bossDefeated(st.world)) {
      startBoss();
    }
    if (bossDefeated(st.world) && !isBossFight()) return;

    st.stats.taps += 1;
    const base = E.touchPower(st);
    const crit = Math.random() < E.critChance(st);
    let dmg = base;
    if (crit) {
      dmg = dmg.mul(E.critMult(st));
      st.stats.crits += 1;
    }
    const applied = applyDamage(dmg);
    addGold(applied);

    /* valuable gem */
    if (Math.random() < E.jewelChance(st)) {
      const bonus = applied.mul(C.TOOL_EFFECT.lamp.jewelMult);
      addGold(bonus);
      spawnText(x, y - 26, '+' + bonus.format(), '#ffd84a', 20);
    }

    if (crit) {
      spawnText(x, y - 52, C.TEXT.crit + ' +' + applied.format(), '#ffb020', 22);
      burst(x, y, 14, '#ffcc33');
      S.shake = C.UI.shakePixels;
    } else {
      spawnText(x, y - 20, '+' + applied.format(), '#fff3c4', 16);
      burst(x, y, 8);
    }
    vibrate(12);
    emit('tap', { crit: crit });
  }

  function useDynamite() {
    if (S.dynCd > 0) return false;
    const st = S.state;
    if (bossDefeated(st.world) && !isBossFight()) return false;
    if (!isBossFight() && isBossLevel()) return false;
    const dmg = E.dynamiteDamage(st);
    const applied = applyDamage(dmg);
    addGold(applied);
    S.dynCd = E.dynamiteCooldown(st);
    S.shake = C.UI.shakePixels;
    burst(rockCenter().x, rockCenter().y, 24, '#ff9640');
    spawnText(rockCenter().x, rockCenter().y - 40, '+' + applied.format(), '#ff9640', 22);
    vibrate(30);
    emit('dynamite');
    return true;
  }

  function buyWorker(idx, amount) {
    const st = S.state;
    const w = st.world;
    let bought = 0;
    if (amount === 'max') {
      amount = E.maxWorkerBuy(w, idx, st.workers[w][idx], st.gold);
      if (amount <= 0) return 0;
    }
    for (let i = 0; i < amount; i++) {
      const owned = st.workers[w][idx];
      if (owned >= C.MAX_WORKERS_PER_TYPE) break;
      const cost = E.workerCost(w, idx, owned, 1);
      if (st.gold.lt(cost)) break;
      st.gold = st.gold.sub(cost);
      st.workers[w][idx] = owned + 1;
      bought++;
    }
    if (bought) emit('buy');
    return bought;
  }

  function buyTool(w, lineIdx, amount) {
    const st = S.state;
    const tool = E.toolState(st, w, lineIdx);
    const b = E.bonuses(st, w);
    let bought = 0;
    const count = amount === 'max' ? 999 : amount;
    for (let i = 0; i < count; i++) {
      if (tool.l >= C.LEVELS_PER_TIER) break;
      const cost = E.toolUpgradeCost(w, lineIdx, tool, b.toolDiscount);
      if (st.gold.lt(cost)) break;
      st.gold = st.gold.sub(cost);
      tool.l += 1;
      bought++;
    }
    if (bought) emit('buy');
    return bought;
  }

  function maxToolBuy(w, lineIdx) {
    const st = S.state;
    const tool = E.toolState(st, w, lineIdx);
    const b = E.bonuses(st, w);
    const gold = st.gold;
    let count = 0;
    for (let i = 0; i < C.LEVELS_PER_TIER - tool.l; i++) {
      const cost = E.toolUpgradeCost(w, lineIdx, { t: tool.t, l: tool.l + i }, b.toolDiscount);
      if (gold.lt(cost)) break;
      count++;
    }
    return count;
  }

  function ascendTool(w, lineIdx) {
    const st = S.state;
    const tool = E.toolState(st, w, lineIdx);
    if (tool.l < C.LEVELS_PER_TIER || tool.t >= C.MAX_TIER) return false;
    const req = E.ascensionRequirement(w, tool.t + 1);
    if (!req) return false;
    if (st.gold.lt(req.gold)) return false;
    if ((st.resources[w] || 0) < req.resource) return false;
    if ((st.fragments[w] || 0) < req.fragments) return false;
    if (st.diamonds.lt(req.diamonds)) return false;

    st.gold = st.gold.sub(req.gold);
    st.resources[w] -= req.resource;
    st.fragments[w] -= req.fragments;
    if (req.diamonds) st.diamonds = st.diamonds.sub(req.diamonds);
    tool.t += 1;
    tool.l = 0;
    emit('ascend', { world: w, line: lineIdx, tier: tool.t });
    return true;
  }

  function buyBuilding() {
    const st = S.state;
    const w = st.world;
    const lvl = st.buildings[w] || 0;
    if (lvl >= C.BUILDING.maxLevel) return false;
    const cost = E.unit(w).mul(C.BUILDING.baseCost).mul(Math.pow(C.BUILDING.growth, lvl));
    if (st.gold.lt(cost)) return false;
    st.gold = st.gold.sub(cost);
    st.buildings[w] = lvl + 1;
    emit('buy');
    return true;
  }

  function payGate() {
    const st = S.state;
    const w = st.world;
    if (w + 1 > C.WORLD_COUNT) return false;
    if (!st.bosses[w]) return false;
    const cost = E.worldGateCost(w + 1);
    if (st.gold.lt(cost)) return false;
    st.gold = st.gold.sub(cost);
    st.gatePaid[w] = true;
    st.friends[w + 1] = true;
    emit('worldUnlocked', { world: w + 1 });
    switchWorld(w + 1);
    return true;
  }

  function canSwitch(w) {
    const st = S.state;
    if (w === st.world) return true;
    if (w === 1) return true;
    return !!st.gatePaid[w - 1];
  }

  function switchWorld(w) {
    const st = S.state;
    if (!canSwitch(w)) return false;
    if (isBossFight()) return false;
    st.world = w;
    if (!st.progress[w]) st.progress[w] = { level: 1, hp: E.rockHp(w, 1) };
    if (st.progress[w].hp && st.progress[w].hp.isZero() && !st.bosses[w]) {
      st.progress[w].hp = E.rockHp(w, st.progress[w].level);
    }
    if (!st.friends[w]) st.friends[w] = true;
    emit('worldChange', { world: w });
    return true;
  }

  /* ---------- Tick ---------- */

  function tick(now) {
    if (!S.running) return;
    const st = S.state;
    if (!st) return;
    if (!S.lastFrame) S.lastFrame = now;
    let dt = (now - S.lastFrame) / 1000;
    S.lastFrame = now;
    if (dt < 0) dt = 0;
    if (dt > 0.5) dt = 0.5;
    dt *= S.speed;

    st.playTime += dt;

    const dps = E.totalDps(st);
    if (!dps.isZero()) {
      const dmg = dps.mul(dt);
      const applied = applyDamage(dmg);
      addGold(applied);
      if (dps.gt(st.stats.bestDps)) st.stats.bestDps = dps;
    }

    if (isBossFight()) {
      const b = st.boss;
      b.timeLeft -= dt;
      if (b.timeLeft <= 0) {
        b.timeLeft = 0;
        bossTimerEnd();
      } else {
        const w = st.world;
        const world = E.worldData(w);
        if (world.boss.mechanic === 'shield') {
          b.nextShield -= dt;
          if (b.nextShield <= 0) {
            b.nextShield = C.BOSS.shield.interval;
            b.shieldUntil = Date.now() + C.BOSS.shield.duration * 1000;
            emit('bossShield');
          }
        }
        if (world.boss.mechanic === 'dive') {
          b.nextDive -= dt;
          if (b.nextDive <= 0) {
            const lampLevel = E.toolLevelTotal(E.toolState(st, w, 1));
            const extra = lampLevel >= C.BOSS.dive.delayPerLampLevels ? C.BOSS.dive.delay : 0;
            b.nextDive = C.BOSS.dive.interval + extra;
            const heal = b.maxHp.mul(C.BOSS.dive.healPct);
            b.hp = BigNumber.min(b.maxHp, b.hp.add(heal));
            emit('bossDive');
          }
        }
      }
    }

    if (S.dynCd > 0) S.dynCd = Math.max(0, S.dynCd - dt);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 30);

    updateParticles(dt);
    emit('tickUpdate', dt);
  }

  function loop(now) {
    tick(now);
    requestAnimationFrame(loop);
  }

  function start() {
    S.running = true;
    S.lastFrame = 0;
    requestAnimationFrame(loop);
  }

  /* ---------- Particles ---------- */

  function maxParticles() {
    const q = (S.state && S.state.settings.quality) || 'high';
    return C.UI.particlesByQuality[q] || C.UI.maxParticles;
  }

  function burst(x, y, count, color) {
    const limit = maxParticles();
    const n = Math.min(count, limit - S.particles.length);
    const world = E.worldData(S.state.world);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 180;
      S.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        life: 0.5 + Math.random() * 0.6,
        maxLife: 1.1,
        size: 2 + Math.random() * 3,
        color: color || world.colors.accent
      });
    }
  }

  function spawnText(x, y, text, color, size) {
    S.texts.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 16, life: 0.9, maxLife: 0.9 });
    if (S.texts.length > 40) S.texts.shift();
  }

  function updateParticles(dt) {
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const p = S.particles[i];
      p.life -= dt;
      if (p.life <= 0) { S.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.vx *= 0.99;
    }
    for (let i = S.texts.length - 1; i >= 0; i--) {
      const t = S.texts[i];
      t.life -= dt;
      if (t.life <= 0) { S.texts.splice(i, 1); continue; }
      t.y -= 46 * dt;
    }
  }

  function rockCenter() {
    const el = typeof document !== 'undefined' ? document.getElementById('rockCanvas') : null;
    if (!el) return { x: 180, y: 260 };
    return { x: el.clientWidth / 2, y: el.clientHeight * 0.52 };
  }

  function vibrate(ms) {
    if (!S.state || !S.state.settings.vibration) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- Offline ---------- */

  function computeOffline() {
    const st = S.state;
    const now = Date.now();
    if (!st.lastSeen || now <= st.lastSeen) { S.offlineInfo = null; return; }
    const seconds = (now - st.lastSeen) / 1000;
    if (seconds < C.OFFLINE.minSeconds) { S.offlineInfo = null; return; }
    const p = E.offlineParams(st);
    const hours = Math.min(seconds / 3600, p.hours);
    const gain = E.totalDps(st).mul(p.pct).mul(hours * 3600);
    S.offlineInfo = { seconds: seconds, hours: hours, gain: gain, pct: p.pct };
  }

  function claimOffline(double) {
    if (!S.offlineInfo) return false;
    let gain = S.offlineInfo.gain;
    if (double) {
      if (S.state.diamonds.lt(C.DIAMONDS.timeSand)) return false;
      S.state.diamonds = S.state.diamonds.sub(C.DIAMONDS.timeSand);
      gain = gain.mul(C.OFFLINE.timeSandMult);
    }
    addGold(gain);
    S.offlineInfo = null;
    emit('offlineClaimed');
    return true;
  }

  function setSpeed(v) {
    S.speed = v;
  }

  return {
    S: S,
    on: on,
    emit: emit,
    newState: newState,
    state: state,
    start: start,
    tick: tick,
    tap: tap,
    useDynamite: useDynamite,
    buyWorker: buyWorker,
    buyTool: buyTool,
    maxToolBuy: maxToolBuy,
    ascendTool: ascendTool,
    buyBuilding: buyBuilding,
    payGate: payGate,
    canSwitch: canSwitch,
    switchWorld: switchWorld,
    retryBoss: retryBoss,
    bossRepeatReward: bossRepeatReward,
    startBoss: startBoss,
    bossShielded: bossShielded,
    currentHp: currentHp,
    currentMaxHp: currentMaxHp,
    isBossFight: isBossFight,
    isBossLevel: isBossLevel,
    bossDefeated: bossDefeated,
    computeOffline: computeOffline,
    claimOffline: claimOffline,
    setSpeed: setSpeed,
    burst: burst,
    spawnText: spawnText,
    rockCenter: rockCenter,
    progress: progress
  };
})();
