/* Gold Miner Idle - SAVE
   localStorage, version, backup and Base64 export/import. */
const Save = (function () {
  'use strict';
  const C = CONFIG;

  function encode(st) {
    const copy = JSON.parse(JSON.stringify(st));
    /* BigNumber is not JSON-serializable: convert known fields to strings */
    copy.gold = st.gold.toString();
    copy.diamonds = st.diamonds.toString();
    copy.stats.bestDps = st.stats.bestDps.toString();
    copy.stats.gold = st.stats.gold.toString();
    Object.keys(st.progress).forEach(function (w) {
      copy.progress[w].hp = st.progress[w].hp.toString();
    });
    if (st.boss) {
      copy.boss = {
        active: st.boss.active,
        hp: st.boss.hp.toString(),
        maxHp: st.boss.maxHp.toString(),
        timeLeft: st.boss.timeLeft,
        maxTime: st.boss.maxTime,
        shieldUntil: st.boss.shieldUntil,
        nextShield: st.boss.nextShield,
        nextDive: st.boss.nextDive,
        mechLeft: st.boss.mechLeft || 0,
        nextMech: st.boss.nextMech || 0,
        legsDown: st.boss.legsDown || 0,
        partRegrow: st.boss.partRegrow || 0,
        normalLeft: st.boss.normalLeft || 0,
        gravCd: st.boss.gravCd || 0,
        parts: st.boss.parts ? st.boss.parts.map(function (p) { return p.toString(); }) : null,
        repeat: !!st.boss.repeat
      };
    }
    copy.v = C.VERSION;
    copy.lastSeen = Date.now();
    return JSON.stringify(copy);
  }

  function decode(text) {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object') throw new Error('bad save');
    const st = Game.newState();

    st.v = raw.v || 0;
    st.created = raw.created || Date.now();
    st.lastSeen = raw.lastSeen || Date.now();
    st.playTime = Number(raw.playTime) || 0;
    st.gold = BigNumber.from(raw.gold);
    st.diamonds = BigNumber.from(raw.diamonds);
    st.world = Math.min(Math.max(1, Number(raw.world) || 1), C.WORLD_COUNT);

    if (raw.workers) {
      Object.keys(raw.workers).forEach(function (w) {
        const src = raw.workers[w];
        st.workers[w] = [];
        for (let i = 0; i < C.WORKER_TYPES.length; i++) st.workers[w][i] = Math.max(0, Math.min(C.MAX_WORKERS_PER_TYPE, Number(src[i]) || 0));
      });
    }
    if (raw.tools) {
      Object.keys(raw.tools).forEach(function (w) {
        const src = raw.tools[w] || [];
        st.tools[w] = [];
        for (let i = 0; i < C.TOOL_LINES.length; i++) {
          const t = src[i] || {};
          st.tools[w][i] = {
            t: Math.max(0, Math.min(C.MAX_TIER, Number(t.t) || 0)),
            l: Math.max(0, Math.min(C.LEVELS_PER_TIER, Number(t.l) || 0))
          };
        }
      });
    }
    if (raw.buildings) Object.keys(raw.buildings).forEach(function (w) { st.buildings[w] = Math.max(0, Math.min(C.BUILDING.maxLevel, Number(raw.buildings[w]) || 0)); });
    if (raw.resources) Object.keys(raw.resources).forEach(function (w) { st.resources[w] = Number(raw.resources[w]) || 0; });
    if (raw.fragments) Object.keys(raw.fragments).forEach(function (w) { st.fragments[w] = Number(raw.fragments[w]) || 0; });
    if (raw.progress) {
      Object.keys(raw.progress).forEach(function (w) {
        const p = raw.progress[w] || {};
        st.progress[w] = {
          level: Math.max(1, Math.min(C.BOSS_LEVEL, Number(p.level) || 1)),
          hp: BigNumber.from(p.hp)
        };
        if (st.progress[w].hp.isZero() && st.progress[w].level < C.BOSS_LEVEL) {
          st.progress[w].hp = Economy.rockHp(Number(w), st.progress[w].level);
        }
      });
    }
    if (raw.bosses) Object.keys(raw.bosses).forEach(function (w) { st.bosses[w] = !!raw.bosses[w]; });
    if (raw.relics) Object.keys(raw.relics).forEach(function (w) { st.relics[w] = !!raw.relics[w]; });
    if (raw.friends) Object.keys(raw.friends).forEach(function (w) { st.friends[w] = !!raw.friends[w]; });
    if (raw.skins) {
      Object.keys(raw.skins).forEach(function (w) { st.skins[w] = raw.skins[w] || {}; });
    }
    if (raw.skinUse) {
      Object.keys(raw.skinUse).forEach(function (w) { st.skinUse[w] = Math.max(0, Number(raw.skinUse[w]) || 0); });
    }
    if (raw.gatePaid) st.gatePaid = raw.gatePaid;
    if (raw.firstRock) st.firstRock = raw.firstRock;
    st.achievements = Array.isArray(raw.achievements) ? raw.achievements.slice(0, 500) : [];
    st.maxWorld = Math.min(C.WORLD_COUNT, Math.max(1, Number(raw.maxWorld) || st.world));
    if (raw.prestige) {
      st.prestige.count = Math.max(0, Number(raw.prestige.count) || 0);
      st.prestige.depth = Math.max(0, Number(raw.prestige.depth) || 0);
      st.prestige.core = Math.max(0, Number(raw.prestige.core) || 0);
      st.prestige.coreCount = Math.max(0, Number(raw.prestige.coreCount) || 0);
    }
    if (raw.daily && Array.isArray(raw.daily.quests)) {
      st.daily = {
        day: String(raw.daily.day || ''),
        quests: raw.daily.quests.slice(0, C.DAILY.count).map(function (q) {
          return {
            id: String(q.id || ''),
            kind: String(q.kind || ''),
            target: Math.max(1, Number(q.target) || 1),
            name: String(q.name || ''),
            desc: String(q.desc || ''),
            claimed: !!q.claimed
          };
        }),
        base: raw.daily.base || {}
      };
    }
    st.shopDay = String(raw.shopDay || '');
    st.sandStock = Math.max(0, Math.min(C.SHOP.sandStock, Number(raw.sandStock) || 0));
    st.timeSand = Math.max(0, Number(raw.timeSand) || 0);
    if (raw.stats) {
      st.stats.taps = Number(raw.stats.taps) || 0;
      st.stats.crits = Number(raw.stats.crits) || 0;
      st.stats.bossKills = Number(raw.stats.bossKills) || 0;
      st.stats.rocks = Number(raw.stats.rocks) || 0;
      st.stats.ascensions = Number(raw.stats.ascensions) || 0;
      st.stats.eventsDone = Number(raw.stats.eventsDone) || 0;
      st.stats.diamondsEarned = Number(raw.stats.diamondsEarned) || 0;
      st.stats.gold = BigNumber.from(raw.stats.gold);
      st.stats.bestDps = BigNumber.from(raw.stats.bestDps);
    }
    if (raw.settings) {
      st.settings.quality = raw.settings.quality === 'low' || raw.settings.quality === 'medium' ? raw.settings.quality : 'high';
      st.settings.vibration = raw.settings.vibration !== false;
    }
    if (raw.boss && raw.boss.hp) {
      st.boss = {
        active: false,
        hp: BigNumber.from(raw.boss.hp),
        maxHp: BigNumber.from(raw.boss.maxHp),
        timeLeft: Number(raw.boss.timeLeft) || 0,
        maxTime: Number(raw.boss.maxTime) || Economy.bossTimeLimit(st),
        shieldUntil: 0,
        nextShield: C.BOSS.shield.interval,
        nextDive: C.BOSS.dive.interval,
        mechLeft: Number(raw.boss.mechLeft) || 0,
        nextMech: Number(raw.boss.nextMech) || 0,
        legsDown: Number(raw.boss.legsDown) || 0,
        partRegrow: Number(raw.boss.partRegrow) || 0,
        normalLeft: Number(raw.boss.normalLeft) || 0,
        gravCd: Number(raw.boss.gravCd) || 0,
        parts: Array.isArray(raw.boss.parts) ? raw.boss.parts.map(function (p) { return BigNumber.from(p); }) : null,
        repeat: !!raw.boss.repeat
      };
    }

    /* friends always exist for unlocked worlds */
    for (let w = 1; w <= C.WORLD_COUNT; w++) {
      if (st.gatePaid[w - 1] || w === 1) st.friends[w] = true;
    }

    return migrate(st, raw.v || 0);
  }

  /* Older versions can be upgraded here */
  function migrate(st, fromVersion) {
    if (fromVersion === C.VERSION) { st.v = C.VERSION; return st; }
    /* new fields already have their defaults from Game.newState() */
    st.v = C.VERSION;
    return st;
  }

  function save(now) {
    const st = Game.state();
    if (!st) return false;
    try {
      st.lastSeen = now || Date.now();
      const text = encode(st);
      localStorage.setItem(C.SAVE_KEY, text);
      const lastBackup = Number(localStorage.getItem(C.SAVE_KEY + '_backup_at') || 0);
      if (now && now - lastBackup > C.BACKUP_INTERVAL_MS) {
        localStorage.setItem(C.BACKUP_KEY, text);
        localStorage.setItem(C.SAVE_KEY + '_backup_at', String(now));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    let text = null;
    try { text = localStorage.getItem(C.SAVE_KEY); } catch (e) { text = null; }
    if (!text) return null;
    try {
      return decode(text);
    } catch (e) {
      try {
        const backup = localStorage.getItem(C.BACKUP_KEY);
        if (backup) return decode(backup);
      } catch (e2) { /* ignore */ }
      return null;
    }
  }

  function exportCode() {
    const text = encode(Game.state());
    return btoa(unescape(encodeURIComponent(text)));
  }

  function importCode(code) {
    const text = decodeURIComponent(escape(atob(String(code).trim())));
    return decode(text);
  }

  function reset() {
    try {
      localStorage.removeItem(C.SAVE_KEY);
      localStorage.removeItem(C.BACKUP_KEY);
      localStorage.removeItem(C.SAVE_KEY + '_backup_at');
    } catch (e) { /* ignore */ }
  }

  return {
    save: save,
    load: load,
    exportCode: exportCode,
    importCode: importCode,
    reset: reset,
    encode: encode,
    decode: decode
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Save;
