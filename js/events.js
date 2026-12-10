/* Gold Miner Idle - EVENTS
   Random events with temporary bonuses. All values come from CONFIG.EVENTS. */
const Events = (function () {
  'use strict';
  const C = CONFIG;

  const S = {
    active: null,     /* current event definition */
    left: 0,          /* seconds left of the active event */
    next: 0,          /* seconds until the next event */
    last: null        /* last event id, to avoid two in a row */
  };

  function reset() {
    S.active = null;
    S.left = 0;
    S.next = C.EVENTS.firstDelay;
    S.last = null;
  }

  function totalWeight(list) {
    let sum = 0;
    for (let i = 0; i < list.length; i++) sum += list[i].weight;
    return sum;
  }

  function pick() {
    const list = C.EVENTS.list;
    let r = Math.random() * totalWeight(list);
    for (let i = 0; i < list.length; i++) {
      r -= list[i].weight;
      if (r <= 0) {
        if (list[i].id === S.last && list.length > 1) return pick();
        return list[i];
      }
    }
    return list[0];
  }

  function mods() {
    const ev = S.active;
    return {
      gold: ev && ev.gold ? ev.gold : 1,
      touch: ev && ev.touch ? ev.touch : 1,
      resource: ev && ev.resource ? ev.resource : 1,
      dps: ev && ev.dps ? ev.dps : 1,
      autoTap: ev && ev.autoTap ? ev.autoTap : 0,
      crit: ev && ev.crit ? ev.crit : 0
    };
  }

  function instant(st, ev) {
    const E = (typeof Economy !== 'undefined') ? Economy : null;
    if (!E) return;
    if (ev.instant === 'diamonds') {
      const amount = ev.amount || 0;
      st.diamonds = st.diamonds.add(amount);
      st.stats.diamondsEarned += amount;
    } else if (ev.instant === 'gold') {
      const amount = E.totalDps(st).mul(C.EVENTS.instantGoldSeconds).mul(E.goldRate(st.world));
      st.gold = st.gold.add(amount);
      st.stats.gold = st.stats.gold.add(amount);
    }
    st.stats.eventsDone += 1;
    if (typeof Game !== 'undefined') Game.emit('eventStart', { event: ev, instant: true });
  }

  function start(st, ev) {
    S.last = ev.id;
    if (ev.dur <= 0) {
      instant(st, ev);
      S.next = randGap();
      return;
    }
    S.active = ev;
    S.left = ev.dur;
    st.stats.eventsDone += 1;
    if (typeof Game !== 'undefined') Game.emit('eventStart', { event: ev });
  }

  function randGap() {
    const min = C.EVENTS.minGap;
    const max = C.EVENTS.maxGap;
    return min + Math.random() * (max - min);
  }

  function update(dt, st) {
    if (!st || dt <= 0) return;
    if (S.active) {
      S.left -= dt;
      if (S.left <= 0) {
        S.active = null;
        S.left = 0;
        S.next = randGap();
        if (typeof Game !== 'undefined') Game.emit('eventEnd', {});
      }
      return;
    }
    S.next -= dt;
    if (S.next <= 0) start(st, pick());
  }

  function remaining() { return S.left; }
  function active() { return S.active; }
  function nextIn() { return S.next; }

  return {
    S: S,
    reset: reset,
    update: update,
    mods: mods,
    remaining: remaining,
    active: active,
    nextIn: nextIn
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Events;
