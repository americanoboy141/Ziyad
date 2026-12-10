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
    listeners: {},
    achTimer: 0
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
      maxWorld: C.START_WORLD,
      prestige: { count: 0, depth: 0, core: 0, coreCount: 0 },
      skinUse: {},
      daily: { day: '', quests: [], base: {} },
      shopDay: '',
      sandStock: C.SHOP.sandStock,
      timeSand: 0,
      stats: {
        taps: 0, crits: 0, gold: new BigNumber(0, 0), bossKills: 0, bestDps: new BigNumber(0, 0),
        rocks: 0, ascensions: 0, eventsDone: 0, diamondsEarned: 0
      },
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
      st.skinUse[w] = 0;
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

  /* ---------- Random events ---------- */

  function evMods() {
    if (typeof Events === 'undefined') {
      return { gold: 1, touch: 1, resource: 1, dps: 1, autoTap: 0, crit: 0 };
    }
    return Events.mods();
  }

  /* ---------- Boss mechanics ---------- */

  function bossMechanic() {
    if (!isBossFight()) return null;
    return E.worldData(S.state.world).boss.mechanic;
  }

  function mechActive() {
    return isBossFight() && S.state.boss.mechLeft > 0;
  }

  function bossFrozen() {
    return mechActive() && bossMechanic() === 'freeze';
  }

  function mechDef() {
    return C.BOSS.mechanics[bossMechanic()] || null;
  }

  function finalPhase() {
    if (!isBossFight() || bossMechanic() !== 'final') return 0;
    const b = S.state.boss;
    const m = C.BOSS.mechanics.final;
    const ratio = b.maxHp.isZero() ? 0 : b.hp.div(b.maxHp).toNumber();
    if (ratio > m.phase2) return 1;
    if (ratio > m.phase3) return 2;
    return 3;
  }

  /* Boss parts: spider legs and kraken tentacles */
  function aliveParts(b) {
    if (!b || !b.parts) return 0;
    let n = 0;
    for (let i = 0; i < b.parts.length; i++) if (b.parts[i].m > 0) n += 1;
    return n;
  }

  function regrowParts(b) {
    if (!b.parts) return;
    const def = C.BOSS.mechanics[bossMechanic()];
    if (!def) return;
    const hp = b.maxHp.mul(def.partHpPct);
    for (let i = 0; i < b.parts.length; i++) b.parts[i] = hp;
    emit('bossParts', { mechanic: bossMechanic(), left: b.parts.length });
  }

  function initBossParts(b, w) {
    const def = C.BOSS.mechanics[E.worldData(w).boss.mechanic];
    b.parts = null;
    b.legsDown = 0;
    b.partRegrow = 0;
    b.normalLeft = 0;
    b.gravCd = 0;
    if (!def || !def.parts) return;
    const hp = b.maxHp.mul(def.partHpPct);
    b.parts = [];
    for (let i = 0; i < def.parts; i++) b.parts.push(hp);
  }

  function hitParts(b, kind, dmg) {
    if (!b.parts) return;
    const def = C.BOSS.mechanics[kind];
    if (kind === 'legs' && b.legsDown > 0) return;
    for (let i = 0; i < b.parts.length; i++) {
      if (b.parts[i].m <= 0) continue;
      b.parts[i] = b.parts[i].sub(dmg);
      if (b.parts[i].m <= 0) {
        b.parts[i] = new BigNumber(0, 0);
        const left = aliveParts(b);
        emit('bossParts', { mechanic: kind, left: left });
        if (left === 0) {
          if (kind === 'legs') {
            b.legsDown = def.brokenTime;
            emit('bossPartsDown', { mechanic: kind });
          } else {
            b.partRegrow = def.regrow;
          }
        }
      }
      return;
    }
  }

  function mechMult() {
    const kind = bossMechanic();
    const m = C.BOSS.mechanics[kind];
    if (!m) return 1;
    const b = S.state.boss;
    if (kind === 'legs') {
      if (!b.parts || b.legsDown > 0 || aliveParts(b) === 0) return 1;
      return m.damageMult;
    }
    if (kind === 'tentacle') {
      const alive = aliveParts(b);
      if (alive <= 0) return 1;
      return Math.max(m.damageMult, 1 - alive * m.bodyPerPart);
    }
    if (kind === 'final') {
      /* phase 1 shield is applied in damageMultiplier() */
      if (finalPhase() === 2) return m.cloneMult;
      return 1;
    }
    if (kind === 'wave' || kind === 'gravity' || kind === 'bird') return 1;
    return m.damageMult;
  }

  function clearBossMech() {
    if (isBossFight() && bossMechanic() === 'gravity') {
      const b = S.state.boss;
      const m = C.BOSS.mechanics.gravity;
      if (b.normalLeft > 0 || b.gravCd > 0) return false;
      b.normalLeft = m.fixDuration;
      b.gravCd = m.fixCooldown;
      emit('bossMechClear', { mechanic: 'gravity' });
      return true;
    }
    if (!mechActive()) return false;
    const kind = bossMechanic();
    if (kind !== 'gas' && kind !== 'freeze') return false;
    S.state.boss.mechLeft = 0;
    emit('bossMechClear', { mechanic: kind });
    return true;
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
      nextDive: C.BOSS.dive.interval,
      mechLeft: 0,
      nextMech: (C.BOSS.mechanics[E.worldData(w).boss.mechanic] || {}).interval || 0
    };
    initBossParts(S.state.boss, w);
    if (S.state.boss.parts && E.worldData(w).boss.mechanic === 'tentacle') S.state.boss.partRegrow = 0;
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
      const kind = bossMechanic();
      if (bossShielded()) {
        mult *= kind === 'final' ? C.BOSS.mechanics.final.shieldMult : C.BOSS.shield.damageMult;
      }
      if (kind === 'bird' && mechActive()) mult *= C.BOSS.mechanics.bird.playerMult;
      else if (kind === 'legs' || kind === 'tentacle' || kind === 'final' || kind === 'wave' || kind === 'gravity') mult *= mechMult();
      else if (mechActive()) mult *= mechMult();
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
      const kind = bossMechanic();
      if (kind === 'legs' || kind === 'tentacle') hitParts(b, kind, dmg);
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
    const em = evMods();
    let amt = amount.mul(E.goldRate(S.state.world));
    if (em.gold !== 1) amt = amt.mul(em.gold);
    S.state.gold = S.state.gold.add(amt);
    S.state.stats.gold = S.state.stats.gold.add(amt);
  }

  function addDiamonds(amount) {
    const n = BigNumber.from(amount);
    if (n.isZero()) return;
    S.state.diamonds = S.state.diamonds.add(n);
    S.state.stats.diamondsEarned += n.toNumber();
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
    const em = evMods();
    res = Math.max(1, Math.floor(res * em.resource));
    st.resources[w] = (st.resources[w] || 0) + res;
    st.stats.rocks += 1;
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
    addDiamonds(E.bossDiamonds(w, true));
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
      mechLeft: 0,
      nextMech: (C.BOSS.mechanics[E.worldData(w).boss.mechanic] || {}).interval || 0,
      repeat: true
    };
    initBossParts(S.state.boss, w);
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
    addDiamonds(E.bossDiamonds(w, false));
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
    if (bossFrozen()) return;

    st.stats.taps += 1;

    /* gravity boss: half of the taps miss unless the player turns it off */
    if (isBossFight() && bossMechanic() === 'gravity') {
      const g = C.BOSS.mechanics.gravity;
      if (S.state.boss.normalLeft <= 0 && Math.random() < g.missChance) {
        spawnText(x, y - 20, C.TEXT.miss, '#9a9a9a', 18);
        vibrate(6);
        emit('tap', { miss: true });
        return;
      }
    }

    const em = evMods();
    const base = E.touchPower(st).mul(em.touch);
    const crit = Math.random() < E.critChance(st) + em.crit;
    let dmg = base;
    if (crit) {
      dmg = dmg.mul(E.critMult(st));
      st.stats.crits += 1;
      /* armor mechanic: a crit breaks the armor */
      if (isBossFight() && bossMechanic() === 'armor' && mechActive()) {
        st.boss.mechLeft = 0;
        emit('bossMechClear', { mechanic: 'armor' });
      }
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
    if (isBossFight() && mechActive()) {
      const kind = bossMechanic();
      if (kind === 'gas' || kind === 'freeze') {
        st.boss.mechLeft = 0;
        emit('bossMechClear', { mechanic: kind });
      }
    }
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
    st.stats.ascensions += 1;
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
    if (w + 1 > st.maxWorld) st.maxWorld = w + 1;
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
    if (w > st.maxWorld) st.maxWorld = w;
    emit('worldChange', { world: w });
    return true;
  }

  /* ---------- Achievements ---------- */

  function totalWorkers(st) {
    let n = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      const arr = st.workers[w] || [];
      for (let i = 0; i < arr.length; i++) n += arr[i] || 0;
    }
    return n;
  }

  function totalToolLevels(st) {
    let n = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      const arr = st.tools[w] || [];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i]) n += E.toolLevelTotal(arr[i]);
      }
    }
    return n;
  }

  function maxTier(st) {
    let t = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      const arr = st.tools[w] || [];
      for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].t > t) t = arr[i].t;
    }
    return t;
  }

  function maxBuilding(st) {
    let m = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      if ((st.buildings[w] || 0) > m) m = st.buildings[w];
    }
    return m;
  }

  function relicCount(st) {
    let n = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) if (st.relics[w]) n += 1;
    return n;
  }

  function achValue(a) {
    const st = S.state;
    const s = st.stats;
    switch (a.kind) {
      case 'taps': return s.taps;
      case 'crits': return s.crits;
      case 'bossKills': return s.bossKills;
      case 'playHours': return st.playTime / 3600;
      case 'goldU': return st.stats.gold.log10();
      case 'workers': return totalWorkers(st);
      case 'tools': return totalToolLevels(st);
      case 'tier': return maxTier(st);
      case 'building': return maxBuilding(st);
      case 'world': return st.maxWorld || 1;
      case 'relics': return relicCount(st);
      case 'diamonds': return s.diamondsEarned;
      case 'events': return s.eventsDone;
      case 'rocks': return s.rocks;
      case 'ascensions': return s.ascensions;
      case 'prestige': return st.prestige.count;
      case 'depth': return st.prestige.depth;
      default: return 0;
    }
  }

  function checkAchievements() {
    const st = S.state;
    if (!st) return 0;
    let got = 0;
    for (let i = 0; i < C.ACHIEVEMENTS.length; i++) {
      const a = C.ACHIEVEMENTS[i];
      if (st.achievements.indexOf(a.id) >= 0) continue;
      if (achValue(a) >= a.target) {
        st.achievements.push(a.id);
        addDiamonds(a.reward);
        got += 1;
        emit('achievement', { ach: a });
      }
    }
    return got;
  }

  /* ---------- Prestige 1 ---------- */

  function prestigeInfo() {
    const st = S.state;
    const worlds = st.maxWorld || C.START_WORLD;
    const gain = Math.max(C.PRESTIGE.minGain,
      Math.floor(Math.sqrt(st.stats.bossKills * C.PRESTIGE.bossWeight + worlds * C.PRESTIGE.worldWeight)));
    return {
      unlocked: !!st.bosses[C.PRESTIGE.unlockWorld],
      gain: gain,
      depth: st.prestige.depth,
      count: st.prestige.count,
      mult: st.prestige.depth * C.PRESTIGE.bonusPerDepth
    };
  }

  /* Shared reset for both prestige layers. */
  function resetRun(st) {
    st.gold = new BigNumber(0, 0);
    st.world = C.START_WORLD;
    st.maxWorld = C.START_WORLD;
    st.boss = null;
    st.firstRock = {};
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      st.workers[w] = [0, 0, 0, 0, 0, 0];
      st.tools[w] = [];
      for (let i = 0; i < C.TOOL_LINES.length; i++) st.tools[w].push(blankTool());
      st.buildings[w] = 0;
      st.resources[w] = 0;
      st.fragments[w] = 0;
      st.bosses[w] = false;
      st.progress[w] = { level: 1, hp: E.rockHp(w, 1) };
    }
    S.dynCd = 0;
    if (typeof Events !== 'undefined') Events.reset();
  }

  function doPrestige() {
    const st = S.state;
    const info = prestigeInfo();
    if (!info.unlocked) return false;
    st.prestige.depth += info.gain;
    st.prestige.count += 1;
    resetRun(st);
    emit('prestige', { depth: st.prestige.depth, gain: info.gain });
    return true;
  }

  /* ---------- Prestige 2 ---------- */

  function prestige2Info() {
    const st = S.state;
    const gain = Math.max(C.PRESTIGE2.minGain, Math.floor(Math.sqrt(
      st.prestige.depth * C.PRESTIGE2.depthWeight +
      (st.maxWorld || 1) * C.PRESTIGE2.worldWeight +
      (st.stats.bossKills || 0) * C.PRESTIGE2.bossWeight)));
    return {
      unlocked: !!st.bosses[C.PRESTIGE2.unlockWorld],
      gain: gain,
      core: st.prestige.core,
      count: st.prestige.coreCount,
      mult: st.prestige.core * C.PRESTIGE2.bonusPerCore
    };
  }

  function doPrestige2() {
    const st = S.state;
    const info = prestige2Info();
    if (!info.unlocked) return false;
    st.prestige.core += info.gain;
    st.prestige.coreCount += 1;
    st.prestige.depth = 0;
    st.prestige.count += 1;
    resetRun(st);
    emit('prestige2', { core: st.prestige.core, gain: info.gain });
    return true;
  }

  /* ---------- Daily quests ---------- */

  function dayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dailySnapshot(st) {
    return {
      taps: st.stats.taps,
      rocks: st.stats.rocks,
      bossKills: st.stats.bossKills,
      events: st.stats.eventsDone,
      ascensions: st.stats.ascensions,
      workers: totalWorkers(st),
      tools: totalToolLevels(st),
      diamonds: st.stats.diamondsEarned,
      playTime: st.playTime
    };
  }

  function rollDaily(st) {
    const pool = C.DAILY.pool.slice();
    const picks = [];
    while (picks.length < C.DAILY.count && pool.length > 0) {
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    st.daily = {
      day: dayKey(),
      quests: picks.map(function (q) {
        return { id: q.id, kind: q.kind, target: q.target, name: q.name, desc: q.desc, claimed: false };
      }),
      base: dailySnapshot(st)
    };
    emit('daily', {});
  }

  function dailyEnsure() {
    const st = S.state;
    if (!st) return false;
    if (!st.daily || !Array.isArray(st.daily.quests) || st.daily.quests.length !== C.DAILY.count || st.daily.day !== dayKey()) {
      rollDaily(st);
      return true;
    }
    return false;
  }

  function dailyProgress(q) {
    const st = S.state;
    const b = (st.daily && st.daily.base) || {};
    let v = 0;
    switch (q.kind) {
      case 'taps': v = st.stats.taps - (b.taps || 0); break;
      case 'rocks': v = st.stats.rocks - (b.rocks || 0); break;
      case 'bossKills': v = st.stats.bossKills - (b.bossKills || 0); break;
      case 'events': v = st.stats.eventsDone - (b.events || 0); break;
      case 'ascensions': v = st.stats.ascensions - (b.ascensions || 0); break;
      case 'workers': v = totalWorkers(st) - (b.workers || 0); break;
      case 'toolLevels': v = totalToolLevels(st) - (b.tools || 0); break;
      case 'diamonds': v = st.stats.diamondsEarned - (b.diamonds || 0); break;
      case 'playMinutes': v = (st.playTime - (b.playTime || 0)) / 60; break;
      default: v = 0;
    }
    return Math.max(0, Math.min(q.target, v));
  }

  function dailyInfo() {
    dailyEnsure();
    const st = S.state;
    const now = new Date();
    const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return { quests: st.daily.quests, left: Math.max(0, (mid.getTime() - now.getTime()) / 1000) };
  }

  function claimDaily(index) {
    dailyEnsure();
    const q = S.state.daily.quests[index];
    if (!q || q.claimed) return false;
    if (dailyProgress(q) < q.target) return false;
    q.claimed = true;
    addDiamonds(C.DAILY.reward);
    emit('dailyClaim', { quest: q });
    return true;
  }

  /* ---------- Diamond shop ---------- */

  function shopEnsure() {
    const st = S.state;
    if (!st) return false;
    if (st.shopDay !== dayKey()) {
      st.shopDay = dayKey();
      st.sandStock = C.SHOP.sandStock;
    }
    return true;
  }

  function buySkin(w, s) {
    const st = S.state;
    const world = E.worldData(w);
    if (!world || !world.skins || !world.skins[s]) return false;
    if (!canSwitch(w)) return false;
    if (!st.skins[w]) st.skins[w] = {};
    if (!st.skinUse) st.skinUse = {};
    if (st.skins[w][s]) {
      st.skinUse[w] = s;
      emit('skin', { world: w, skin: s });
      return true;
    }
    const cost = E.skinCost(w);
    if (st.diamonds.lt(cost)) return false;
    st.diamonds = st.diamonds.sub(cost);
    st.skins[w][s] = true;
    st.skinUse[w] = s;
    emit('skin', { world: w, skin: s });
    return true;
  }

  function buyShop(kind) {
    shopEnsure();
    const st = S.state;
    if (kind === 'sand') {
      if (st.sandStock <= 0) return false;
      if (st.diamonds.lt(C.SHOP.sandCost)) return false;
      st.diamonds = st.diamonds.sub(C.SHOP.sandCost);
      st.sandStock -= 1;
      st.timeSand += 1;
    } else if (kind === 'fragment') {
      if (st.diamonds.lt(C.SHOP.fragmentCost)) return false;
      st.diamonds = st.diamonds.sub(C.SHOP.fragmentCost);
      st.fragments[st.world] = (st.fragments[st.world] || 0) + 1;
    } else if (kind === 'dynamite') {
      if (st.diamonds.lt(C.SHOP.dynamiteCost)) return false;
      st.diamonds = st.diamonds.sub(C.SHOP.dynamiteCost);
      S.dynCd = 0;
    } else {
      return false;
    }
    emit('shop', { kind: kind });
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

    if (typeof Events !== 'undefined') Events.update(dt, st);
    const em = evMods();

    let dps = E.totalDps(st);
    if (em.dps !== 1) dps = dps.mul(em.dps);
    if (!dps.isZero()) {
      const dmg = dps.mul(dt);
      const applied = applyDamage(dmg);
      addGold(applied);
      if (dps.gt(st.stats.bestDps)) st.stats.bestDps = dps;
    }
    if (em.autoTap > 0) {
      addGold(applyDamage(E.touchPower(st).mul(em.autoTap * dt)));
    }

    if (isBossFight()) {
      const b = st.boss;
      const w = st.world;
      const world = E.worldData(w);
      const kind = world.boss.mechanic;
      const mdef = C.BOSS.mechanics[kind];

      /* final boss: phase 3 makes the timer run faster */
      const rush = kind === 'final' && finalPhase() === 3 ? mdef.timeRush : 1;
      b.timeLeft -= dt * rush;
      if (b.timeLeft <= 0) {
        b.timeLeft = 0;
        bossTimerEnd();
      } else {
        /* parts and gravity timers */
        if (b.parts) {
          if (kind === 'legs' && b.legsDown > 0) {
            b.legsDown -= dt;
            if (b.legsDown <= 0) {
              b.legsDown = 0;
              regrowParts(b);
            }
          } else if (kind === 'tentacle' && b.partRegrow > 0) {
            b.partRegrow -= dt;
            if (b.partRegrow <= 0) {
              b.partRegrow = 0;
              regrowParts(b);
            }
          }
        }
        if (b.normalLeft > 0) b.normalLeft = Math.max(0, b.normalLeft - dt);
        if (b.gravCd > 0) b.gravCd = Math.max(0, b.gravCd - dt);

        if (kind === 'shield') {
          b.nextShield -= dt;
          if (b.nextShield <= 0) {
            b.nextShield = C.BOSS.shield.interval;
            b.shieldUntil = Date.now() + C.BOSS.shield.duration * 1000;
            emit('bossShield');
          }
        }
        if (kind === 'final' && finalPhase() === 1) {
          b.nextShield -= dt;
          if (b.nextShield <= 0) {
            b.nextShield = mdef.shieldInterval;
            b.shieldUntil = Date.now() + mdef.shieldDuration * 1000;
            emit('bossShield');
          }
        }

        /* lava wave: costs 5 seconds of the boss timer */
        if (kind === 'wave') {
          b.nextMech -= dt;
          if (b.nextMech <= 0) {
            b.nextMech = mdef.interval;
            b.timeLeft = Math.max(0, b.timeLeft - mdef.timeLoss);
            emit('bossWave');
          }
        } else if (mdef && mdef.interval > 0) {
          if (b.mechLeft > 0) b.mechLeft = Math.max(0, b.mechLeft - dt);
          b.nextMech -= dt;
          if (b.nextMech <= 0) {
            b.nextMech = mdef.interval;
            b.mechLeft = mdef.duration;
            emit('bossMech', { mechanic: kind });
          }
        }
        if (kind === 'dive') {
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

    S.achTimer += dt;
    if (S.achTimer >= 1) {
      S.achTimer = 0;
      checkAchievements();
      dailyEnsure();
    }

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
      if (S.state.timeSand > 0) {
        S.state.timeSand -= 1;
      } else {
        if (S.state.diamonds.lt(C.DIAMONDS.timeSand)) return false;
        S.state.diamonds = S.state.diamonds.sub(C.DIAMONDS.timeSand);
      }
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
    bossMechanic: bossMechanic,
    mechActive: mechActive,
    bossFrozen: bossFrozen,
    clearBossMech: clearBossMech,
    mechMult: mechMult,
    finalPhase: finalPhase,
    aliveParts: aliveParts,
    checkAchievements: checkAchievements,
    achValue: achValue,
    prestigeInfo: prestigeInfo,
    doPrestige: doPrestige,
    prestige2Info: prestige2Info,
    doPrestige2: doPrestige2,
    dailyInfo: dailyInfo,
    dailyEnsure: dailyEnsure,
    dailyProgress: dailyProgress,
    claimDaily: claimDaily,
    shopEnsure: shopEnsure,
    buySkin: buySkin,
    buyShop: buyShop,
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

if (typeof module !== 'undefined' && module.exports) module.exports = Game;
