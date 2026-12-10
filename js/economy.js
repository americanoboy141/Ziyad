/* Gold Miner Idle - ECONOMY
   All cost and income formulas. Every constant comes from CONFIG. */
const Economy = (function () {
  'use strict';
  const C = CONFIG;

  function unit(w) {
    return BigNumber.pow10(4 * (w - 1));
  }

  function worldData(w) {
    return C.WORLDS[w - 1];
  }

  function hoursForLevel(w, level) {
    const total = C.TARGET_HOURS[w - 1];
    if (level >= C.BOSS_LEVEL) return total * C.BOSS_PREP_SHARE;
    return (total * C.LEVEL_TIME_SHARE) / (C.BOSS_LEVEL - 1);
  }

  /* ---------- Workers ---------- */

  function workerMilestoneMult(count) {
    let mult = 1;
    for (let i = 0; i < C.MILESTONES.length; i++) {
      if (count >= C.MILESTONES[i]) mult *= 2;
    }
    return mult;
  }

  function nextMilestone(count) {
    for (let i = 0; i < C.MILESTONES.length; i++) {
      if (count < C.MILESTONES[i]) return C.MILESTONES[i];
    }
    return null;
  }

  function workerCost(w, idx, owned, k) {
    const t = C.WORKER_TYPES[idx];
    const costFactor = (Math.pow(t.growth, owned) * (Math.pow(t.growth, k) - 1)) / (t.growth - 1);
    return unit(w).mul(t.baseCost).mul(costFactor);
  }

  function maxWorkerBuy(w, idx, owned, gold) {
    const t = C.WORKER_TYPES[idx];
    const left = C.MAX_WORKERS_PER_TYPE - owned;
    if (left <= 0) return 0;
    const base = unit(w).mul(t.baseCost).mul(Math.pow(t.growth, owned));
    const g = t.growth;
    const ratio = gold.div(base).toNumber() * (g - 1) + 1;
    if (!isFinite(ratio) || ratio <= 1) return 0;
    const k = Math.floor(Math.log(ratio) / Math.log(g));
    return Math.max(0, Math.min(k, left));
  }

  function workerIncome(w, idx, owned, bonus) {
    const t = C.WORKER_TYPES[idx];
    const base = unit(w).mul(t.baseIncome).mul(owned).mul(workerMilestoneMult(owned));
    return base.mul(1 + bonus);
  }

  /* ---------- Tools ---------- */

  function toolState(state, w, lineIdx) {
    if (!state.tools[w]) state.tools[w] = [];
    if (!state.tools[w][lineIdx]) state.tools[w][lineIdx] = { t: 0, l: 0 };
    return state.tools[w][lineIdx];
  }

  function toolLevelTotal(tool) {
    return tool.t * C.LEVELS_PER_TIER + tool.l;
  }

  function toolLevelMult(tool) {
    return Math.pow(2, tool.t);
  }

  function toolUpgradeCost(w, lineIdx, tool, discount) {
    const line = C.TOOL_LINES[lineIdx];
    const level = toolLevelTotal(tool);
    const cost = unit(w).mul(line.baseCost).mul(Math.pow(C.TIER_COST_MULT, tool.t)).mul(Math.pow(C.TOOL_LEVEL_GROWTH, level));
    return cost.mul(1 - (discount || 0));
  }

  function ascensionRequirement(w, targetTier) {
    const req = C.ASCENSION[targetTier];
    if (!req) return null;
    return {
      resource: req.resource,
      gold: unit(w).mul(req.goldU),
      fragments: req.fragments,
      diamonds: req.diamonds
    };
  }

  /* Per-world tool bonus from buildings, friends, relics */
  function bonuses(state, w) {
    const world = worldData(w);
    const b = {
      gold: 1,
      touch: 1,
      worker: 1,
      bossDamage: 1,
      critChance: 0,
      critMult: 1,
      jewelChance: 0,
      jewelMult: C.TOOL_EFFECT.lamp.jewelMult,
      dynamite: 1,
      toolDiscount: 0,
      toolEffect: 1,
      offlinePct: 1,
      offlineHours: 0,
      bossTime: 0,
      autoTap: 0
    };

    /* buildings */
    const lvl = (state.buildings && state.buildings[w]) || 0;
    b.worker += Math.min(lvl * C.BUILDING.perLevelBonus, C.BUILDING.maxLevel * C.BUILDING.perLevelBonus);

    /* relics: permanent, global */
    for (let i = 1; i <= C.WORLD_COUNT; i++) {
      if (!state.relics[i]) continue;
      const r = worldData(i).relic;
      if (r.gold) b.gold += r.gold;
      if (r.touch) b.touch += r.touch;
      if (r.boss) b.bossDamage += r.boss;
      if (r.all) { b.gold += r.all; b.touch += r.all; b.worker += r.all; }
    }

    /* friends: unlocked with the world */
    for (let i = 1; i <= C.WORLD_COUNT; i++) {
      if (!state.friends || !state.friends[i]) continue;
      const f = worldData(i).friend;
      if (f.toolDiscount) b.toolDiscount += f.toolDiscount;
      if (f.gold) b.gold += f.gold;
      if (f.offline) b.offlinePct += f.offline;
      if (f.bossTime) b.bossTime += f.bossTime;
      if (f.all) { b.gold += f.all; b.touch += f.all; b.worker += f.all; }
    }

    /* prestige 1: permanent depth bonus */
    const depth = (state.prestige && state.prestige.depth) || 0;
    if (depth > 0) {
      const p = depth * C.PRESTIGE.bonusPerDepth;
      b.gold += p;
      b.touch += p;
      b.worker += p;
    }

    /* prestige 2: permanent core bonus */
    const core = (state.prestige && state.prestige.core) || 0;
    if (core > 0) {
      const p = core * C.PRESTIGE2.bonusPerCore;
      b.gold += p;
      b.touch += p;
      b.worker += p;
      b.autoTap += core * C.PRESTIGE2.autoTapPerCore;
    }

    /* permanent bonus: maxed tool line in any world */
    let maxedLines = 0;
    for (let i = 1; i <= C.WORLD_COUNT; i++) {
      const list = state.tools[i];
      if (!list) continue;
      for (let k = 0; k < list.length; k++) {
        if (list[k] && list[k].t === C.MAX_TIER && list[k].l >= C.LEVELS_PER_TIER) maxedLines++;
      }
    }
    b.gold += maxedLines * C.TOOL_DESCENT_BONUS;
    b.worker += maxedLines * C.TOOL_DESCENT_BONUS;

    /* world-2 building perk: workers 1 and 2 +30% */
    if (w === 2 && lvl >= 25) b.worker += 0.30;

    return b;
  }

  function worldDps(state, w) {
    let dps = new BigNumber(0, 0);
    const list = state.workers[w] || [];
    const b = bonuses(state, w);
    for (let i = 0; i < C.WORKER_TYPES.length; i++) {
      const owned = list[i] || 0;
      if (owned > 0) dps = dps.add(workerIncome(w, i, owned, b.worker - 1));
    }
    return dps;
  }

  function totalDps(state) {
    let dps = new BigNumber(0, 0);
    for (let i = 1; i <= C.WORLD_COUNT; i++) {
      if (state.workers[i]) dps = dps.add(worldDps(state, i));
    }
    return dps.mul(bonuses(state, state.world).gold);
  }

  function touchPower(state) {
    const w = state.world;
    const tool = toolState(state, w, 0);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.pickaxe;
    const b = bonuses(state, w);
    const base = unit(w).mul(e.basePower).mul(1 + e.perLevel * L).mul(toolLevelMult(tool));
    return base.mul(b.touch);
  }

  function dynamiteDamage(state) {
    const w = state.world;
    const tool = toolState(state, w, 4);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.dynamite;
    const b = bonuses(state, w);
    return unit(w).mul(e.baseMult + e.perLevelMult * L).mul(toolLevelMult(tool)).mul(b.dynamite);
  }

  function dynamiteCooldown(state) {
    const tool = toolState(state, state.world, 4);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.dynamite;
    return Math.max(e.minCooldown, e.baseCooldown - e.perLevelCooldown * L);
  }

  function critChance(state) {
    const tool = toolState(state, state.world, 2);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.glove;
    const b = bonuses(state, state.world);
    return Math.min(e.maxChance, e.perLevelChance * L) + b.critChance;
  }

  function critMult(state) {
    const tool = toolState(state, state.world, 2);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.glove;
    return e.baseMult + e.perLevelMult * L + e.perTierMult * tool.t;
  }

  function jewelChance(state) {
    const tool = toolState(state, state.world, 1);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.lamp;
    return Math.min(e.maxChance, e.baseChance + e.perLevel * L);
  }

  function offlineParams(state) {
    const tool = toolState(state, state.world, 3);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.cart;
    const b = bonuses(state, state.world);
    return {
      pct: Math.min(e.maxPct, e.basePct + e.perLevelPct * L) * b.offlinePct,
      hours: Math.min(e.maxHours, e.baseHours + e.perLevelHours * L) + b.offlineHours
    };
  }

  function bossTimeLimit(state) {
    const tool = toolState(state, state.world, 5);
    const L = toolLevelTotal(tool);
    const e = C.TOOL_EFFECT.armor;
    return C.ROCK.bossBaseTime + e.perLevelTime * L + bonuses(state, state.world).bossTime;
  }

  function bossDamageMult(state) {
    const tool = toolState(state, state.world, 5);
    const L = toolLevelTotal(tool);
    return (1 + C.TOOL_EFFECT.armor.perLevelDamage * L) * bonuses(state, state.world).bossDamage;
  }

  /* ---------- Rocks and gates ---------- */

  function worldHpMult(w) {
    if (C.BALANCE && C.BALANCE.worldHpMult && C.BALANCE.worldHpMult[w - 1]) return C.BALANCE.worldHpMult[w - 1];
    return 1;
  }

  function rockHp(w, level) {
    return unit(w).mul(C.ROCK.baseHP).mul(worldHpMult(w)).mul(Math.pow(C.ROCK.hpGrowth, level - 1));
  }

  function goldRate(w) {
    if (C.BALANCE && C.BALANCE.goldRate && C.BALANCE.goldRate[w - 1]) return C.BALANCE.goldRate[w - 1];
    return 1;
  }

  function bossHp(w) {
    const mult = (C.BALANCE && C.BALANCE.bossHpMult && C.BALANCE.bossHpMult[w - 1]) || C.ROCK.bossHPMult;
    return rockHp(w, C.BOSS_LEVEL).mul(mult);
  }

  function rockResource(w, level, isBoss) {
    const base = C.ROCK.resourceBase + Math.floor(level / C.ROCK.resourcePerLevels);
    return Math.max(1, Math.floor(isBoss ? base * C.ROCK.bossResourceMult : base));
  }

  function worldGateCost(w) {
    return unit(w).mul(C.WORLD_GATE.costU);
  }

  function bossDiamonds(w, first) {
    return first ? C.BOSS.firstDiamondsPerWorld * w : C.BOSS.repeatDiamonds;
  }

  /* ---------- Collection and shop ---------- */

  function skinCost(w) {
    return C.DIAMONDS.cosmeticBase + C.DIAMONDS.cosmeticPerWorld * (w - 1);
  }

  /* 18 items per world: 6 workers, 6 tools, building, relic, boss, 3 skins */
  function collectionItems(state, w) {
    const world = worldData(w);
    const list = [];
    const workers = state.workers[w] || [];
    const tools = state.tools[w] || [];
    const skins = (state.skins || {})[w] || {};
    for (let i = 0; i < C.WORKER_TYPES.length; i++) {
      list.push({ type: 'worker', name: world.workers[i], got: (workers[i] || 0) > 0 });
    }
    for (let i = 0; i < C.TOOL_LINES.length; i++) {
      const t = tools[i];
      list.push({ type: 'tool', name: world.tools[i], got: !!t && t.t === C.MAX_TIER, sub: !!t ? C.TOOL_TIERS[t.t] : '' });
    }
    list.push({ type: 'building', name: world.building.name, got: (state.buildings[w] || 0) > 0 });
    list.push({ type: 'relic', name: world.relic.name, got: !!state.relics[w] });
    list.push({ type: 'boss', name: world.boss.name, got: !!state.bosses[w] });
    for (let s = 0; s < world.skins.length; s++) {
      list.push({ type: 'skin', name: world.skins[s], got: !!skins[s] });
    }
    return list;
  }

  function collectionCount(state, w) {
    const list = collectionItems(state, w);
    let n = 0;
    for (let i = 0; i < list.length; i++) if (list[i].got) n += 1;
    return n;
  }

  /* ---------- Completion ---------- */

  function completion(state) {
    let collection = 0;
    let tiers = 0;
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      const workers = state.workers[w] || [];
      for (let i = 0; i < C.WORKER_TYPES.length; i++) if ((workers[i] || 0) > 0) collection++;
      const tools = state.tools[w] || [];
      for (let i = 0; i < C.TOOL_LINES.length; i++) {
        const t = tools[i];
        if (t) {
          tiers += t.t;
          if (t.t === C.MAX_TIER) collection++;
        }
      }
      if ((state.buildings[w] || 0) > 0) collection++;
      if (state.relics[w]) collection++;
      if (state.bosses[w]) collection++;
      const skins = (state.skins || {})[w] || {};
      for (let s = 0; s < C.WORLDS[w - 1].skins.length; s++) if (skins[s]) collection++;
    }
    const ach = (state.achievements || []).length;
    const got = collection + ach + tiers;
    const pct = Math.min(100, (got / C.COMPLETION.total) * 100);
    return { pct: pct, collection: collection, achievements: ach, tiers: tiers };
  }

  return {
    unit: unit,
    worldData: worldData,
    worldHpMult: worldHpMult,
    hoursForLevel: hoursForLevel,
    workerMilestoneMult: workerMilestoneMult,
    nextMilestone: nextMilestone,
    workerCost: workerCost,
    maxWorkerBuy: maxWorkerBuy,
    workerIncome: workerIncome,
    toolState: toolState,
    toolLevelTotal: toolLevelTotal,
    toolLevelMult: toolLevelMult,
    toolUpgradeCost: toolUpgradeCost,
    ascensionRequirement: ascensionRequirement,
    bonuses: bonuses,
    worldDps: worldDps,
    totalDps: totalDps,
    touchPower: touchPower,
    dynamiteDamage: dynamiteDamage,
    dynamiteCooldown: dynamiteCooldown,
    critChance: critChance,
    critMult: critMult,
    jewelChance: jewelChance,
    offlineParams: offlineParams,
    bossTimeLimit: bossTimeLimit,
    bossDamageMult: bossDamageMult,
    rockHp: rockHp,
    bossHp: bossHp,
    goldRate: goldRate,
    rockResource: rockResource,
    worldGateCost: worldGateCost,
    bossDiamonds: bossDiamonds,
    skinCost: skinCost,
    collectionItems: collectionItems,
    collectionCount: collectionCount,
    completion: completion
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Economy;
