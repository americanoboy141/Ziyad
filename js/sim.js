/* Gold Miner Idle - SIM
   Automatic player. Runs in the browser console or in Node.
   Stage 4: calibrated to 360 h for all 12 worlds. */
(function (global) {
  'use strict';

  const C = (typeof CONFIG !== 'undefined') ? CONFIG : require('./config.js');
  const BN = (typeof BigNumber !== 'undefined') ? BigNumber : require('./bignum.js');
  if (typeof BigNumber === 'undefined' && global) global.BigNumber = BN;
  if (typeof Economy === 'undefined' && typeof require === 'function') require('./economy.js');
  const E = (typeof Economy !== 'undefined') ? Economy : global.Economy;

  function paybackSeconds(cost, gain) {
    if (!gain || gain <= 0) return Infinity;
    return cost.div(gain).toNumber();
  }

  function workerGain(w, i, owned, bonus) {
    const before = E.workerIncome(w, i, owned, bonus);
    const after = E.workerIncome(w, i, owned + 1, bonus);
    return after.sub(before);
  }

  function purchase(state) {
    for (let guard = 0; guard < 50; guard++) {
      const w = state.world;
      const b = E.bonuses(state, w);
      let best = null;

      /* workers */
      for (let i = 0; i < C.WORKER_TYPES.length; i++) {
        const owned = state.workers[w][i] || 0;
        if (owned >= C.MAX_WORKERS_PER_TYPE) continue;
        const cost = E.workerCost(w, i, owned, 1);
        if (state.gold.lt(cost)) continue;
        const gain = workerGain(w, i, owned, b.worker - 1).toNumber();
        const pb = paybackSeconds(cost, gain);
        if (!best || pb < best.pb) best = { kind: 'worker', i: i, cost: cost, pb: pb };
      }

      /* pickaxe: extra tap damage */
      {
        const tool = E.toolState(state, w, 0);
        if (tool.l < C.LEVELS_PER_TIER) {
          const cost = E.toolUpgradeCost(w, 0, tool, b.toolDiscount);
          if (state.gold.gte(cost)) {
            const cur = E.touchPower(state);
            tool.l += 1;
            const next = E.touchPower(state);
            tool.l -= 1;
            const gain = next.sub(cur).mul(C.PLAYER.tapsPerSecond).toNumber();
            const pb = paybackSeconds(cost, gain);
            if (!best || pb < best.pb) best = { kind: 'tool', i: 0, cost: cost, pb: pb };
          }
        }
      }

      /* building */
      {
        const lvl = state.buildings[w] || 0;
        if (lvl < C.BUILDING.maxLevel) {
          const cost = E.unit(w).mul(C.BUILDING.baseCost).mul(Math.pow(C.BUILDING.growth, lvl));
          if (state.gold.gte(cost)) {
            const dps = E.worldDps(state, w).toNumber();
            const gain = dps * C.BUILDING.perLevelBonus;
            const pb = paybackSeconds(cost, gain);
            if (!best || pb < best.pb) best = { kind: 'building', i: 0, cost: cost, pb: pb };
          }
        }
      }

      if (!best) return;
      state.gold = state.gold.sub(best.cost);
      if (best.kind === 'worker') state.workers[w][best.i] += 1;
      else if (best.kind === 'tool') E.toolState(state, w, best.i).l += 1;
      else state.buildings[w] = (state.buildings[w] || 0) + 1;
    }
  }

  function run(options) {
    const opts = options || {};
    const startWorld = opts.startWorld || 1;
    const endWorld = opts.endWorld || C.WORLD_COUNT;
    const maxHours = opts.maxHours || 400;
    const dt = opts.dt || 1;
    const state = Game.newState();
    state.world = startWorld;
    const rows = [];

    let total = 0;
    let worldStart = 0;
    let boss = null;
    let t = 0;
    const maxT = maxHours * 3600;

    while (t < maxT) {
      const w = state.world;
      purchase(state);

      const dps = E.totalDps(state);
      const tapPow = E.touchPower(state);
      const critAvg = 1 + E.critChance(state) * (E.critMult(state) - 1);
      const tapDamage = tapPow.mul(C.PLAYER.tapsPerSecond).mul(critAvg);
      const totalDamage = dps.add(tapDamage).mul(dt);
      state.gold = state.gold.add(totalDamage.mul(E.goldRate(w)));

      if (!boss && state.progress[w].level >= C.BOSS_LEVEL) {
        boss = { hp: E.bossHp(w), time: E.bossTimeLimit(state) };
      }

      if (boss) {
        boss.hp = boss.hp.sub(totalDamage.mul(C.PLAYER.bossEfficiency));
        boss.time -= dt;
        if (boss.hp.m <= 0) {
          boss.hp = new BN(0, 0);
          state.bosses[w] = true;
          state.relics[w] = true;
          state.diamonds = state.diamonds.add(E.bossDiamonds(w, true));
          state.fragments[w] = (state.fragments[w] || 0) + C.BOSS.firstFragments;
          state.stats.bossKills += 1;
          const worldTime = t - worldStart;
          rows.push({ world: w, target: C.TARGET_HOURS[w - 1], sim: worldTime / 3600 });
          total += worldTime;
          boss = null;
          if (w >= endWorld) break;
          const gate = E.worldGateCost(w + 1);
          while (state.gold.lt(gate) && t < maxT) {
            t += dt;
            const d = E.totalDps(state);
            const tp = E.touchPower(state).mul(C.PLAYER.tapsPerSecond).mul(1 + E.critChance(state) * (E.critMult(state) - 1));
            state.gold = state.gold.add(d.add(tp).mul(dt).mul(E.goldRate(state.world)));
          }
          state.gold = state.gold.sub(gate);
          state.world = w + 1;
          state.gatePaid[w] = true;
          state.friends[w + 1] = true;
          worldStart = t;
          continue;
        }
        if (boss.time <= 0) {
          boss = null;
        }
      } else {
        const p = state.progress[w];
        if (p.level < C.BOSS_LEVEL) {
          p.hp = p.hp.sub(totalDamage);
          if (p.hp.m <= 0) {
            p.hp = new BN(0, 0);
            state.resources[w] = (state.resources[w] || 0) + E.rockResource(w, p.level, false);
            p.level += 1;
            p.hp = E.rockHp(w, p.level);
          }
        }
      }

      t += dt;
    }

    return {
      rows: rows,
      totalHours: total / 3600,
      simSeconds: t,
      state: state
    };
  }

  function report(result) {
    const lines = [];
    lines.push('Dünya | Hədəf saat | Simulyator saatı | Sapma %');
    let prevTarget = 0;
    let prevSim = 0;
    result.rows.forEach(function (r) {
      const dev = ((r.sim - r.target) / r.target) * 100;
      lines.push(r.world + ' | ' + r.target.toFixed(1) + ' | ' + r.sim.toFixed(2) + ' | ' + dev.toFixed(1) + '%');
      prevTarget += r.target;
      prevSim += r.sim;
    });
    lines.push('CƏMİ | ' + prevTarget.toFixed(1) + ' | ' + prevSim.toFixed(2) + ' | ' +
      (((prevSim - prevTarget) / (prevTarget || 1)) * 100).toFixed(1) + '%');
    return lines.join('\n');
  }

  const SIM = { run: run, report: report, purchase: purchase };

  if (typeof module !== 'undefined' && module.exports) module.exports = SIM;
  if (global) global.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
