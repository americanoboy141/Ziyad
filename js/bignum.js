/* Gold Miner Idle - BigNumber
   mantissa + exponent. Supports values above 1e308. */
(function (global) {
  'use strict';

  class BigNumber {
    constructor(m, e) {
      this.m = (m === undefined) ? 0 : m;
      this.e = (e === undefined) ? 0 : e;
      this.normalize();
    }

    normalize() {
      let m = this.m;
      let e = this.e;
      if (!isFinite(m) || isNaN(m)) { m = 0; e = 0; }
      if (m === 0) { this.m = 0; this.e = 0; return this; }
      const sign = m < 0 ? -1 : 1;
      m = Math.abs(m);
      while (m >= 10) { m /= 10; e += 1; }
      while (m < 1) { m *= 10; e -= 1; }
      this.m = m * sign;
      this.e = e;
      return this;
    }

    static from(v) {
      if (v instanceof BigNumber) return new BigNumber(v.m, v.e);
      if (typeof v === 'number') return new BigNumber(v, 0);
      if (typeof v === 'string') {
        const s = v.trim();
        const i = s.indexOf('e');
        if (i >= 0) {
          return new BigNumber(parseFloat(s.slice(0, i)) || 0, parseInt(s.slice(i + 1), 10) || 0);
        }
        return new BigNumber(parseFloat(s) || 0, 0);
      }
      if (v && typeof v === 'object' && typeof v.m === 'number') {
        return new BigNumber(v.m, v.e || 0);
      }
      return new BigNumber(0, 0);
    }

    static pow10(n) { return new BigNumber(1, n); }

    static fromLog10(l) {
      if (!isFinite(l)) return new BigNumber(0, 0);
      const e = Math.floor(l);
      return new BigNumber(Math.pow(10, l - e), e);
    }

    clone() { return new BigNumber(this.m, this.e); }

    isZero() { return this.m === 0; }

    add(o) {
      o = BigNumber.from(o);
      if (this.m === 0) return o.clone();
      if (o.m === 0) return this.clone();
      let a = this, b = o;
      if (a.e < b.e) { const t = a; a = b; b = t; }
      const d = a.e - b.e;
      if (d > 17) return a.clone();
      return new BigNumber(a.m + b.m / Math.pow(10, d), a.e);
    }

    sub(o) {
      o = BigNumber.from(o);
      if (o.m === 0) return this.clone();
      if (this.m === 0) return new BigNumber(-o.m, o.e);
      if (this.cmp(o) === 0) return new BigNumber(0, 0);
      if (this.lt(o)) return new BigNumber(0, 0);
      const d = this.e - o.e;
      return new BigNumber(this.m - o.m / Math.pow(10, d), this.e);
    }

    mul(o) {
      o = BigNumber.from(o);
      return new BigNumber(this.m * o.m, this.e + o.e);
    }

    div(o) {
      o = BigNumber.from(o);
      if (o.m === 0) return new BigNumber(0, 0);
      return new BigNumber(this.m / o.m, this.e - o.e);
    }

    pow(p) {
      if (this.m === 0) return new BigNumber(0, 0);
      return BigNumber.fromLog10(this.log10() * p);
    }

    log10() {
      if (this.m === 0) return -Infinity;
      return Math.log10(Math.abs(this.m)) + this.e;
    }

    cmp(o) {
      o = BigNumber.from(o);
      if (this.m === 0 && o.m === 0) return 0;
      if (this.m === 0) return o.m > 0 ? -1 : 1;
      if (o.m === 0) return this.m > 0 ? 1 : -1;
      if (this.m > 0 && o.m < 0) return 1;
      if (this.m < 0 && o.m > 0) return -1;
      if (this.e !== o.e) return this.e > o.e ? 1 : -1;
      if (this.m === o.m) return 0;
      return this.m > o.m ? 1 : -1;
    }

    gt(o) { return this.cmp(o) > 0; }
    gte(o) { return this.cmp(o) >= 0; }
    lt(o) { return this.cmp(o) < 0; }
    lte(o) { return this.cmp(o) <= 0; }
    eq(o) { return this.cmp(o) === 0; }

    static max(a, b) { return BigNumber.from(a).gte(b) ? BigNumber.from(a) : BigNumber.from(b); }
    static min(a, b) { return BigNumber.from(a).lte(b) ? BigNumber.from(a) : BigNumber.from(b); }

    floor() {
      if (this.m === 0) return new BigNumber(0, 0);
      if (this.e >= 15) return this.clone();
      if (this.e < 0) return new BigNumber(0, 0);
      const v = this.m * Math.pow(10, this.e);
      return new BigNumber(Math.floor(v), 0);
    }

    toNumber() {
      if (this.m === 0) return 0;
      if (this.e > 308) return Infinity;
      if (this.e < -308) return 0;
      return this.m * Math.pow(10, this.e);
    }

    toString() {
      if (this.m === 0) return '0';
      return this.m + 'e' + this.e;
    }

    format() {
      if (this.m === 0) return '0';
      const neg = this.m < 0;
      const m = Math.abs(this.m);
      const e = this.e;
      let out;
      if (e < 3) {
        const v = m * Math.pow(10, e);
        if (v >= 100) out = v.toFixed(0);
        else if (v >= 10) out = v.toFixed(1).replace(/\.0$/, '');
        else out = v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
      } else {
        const idx = Math.floor(e / 3);
        const rem = e - idx * 3;
        let suf;
        if (idx < BigNumber.SUFFIXES.length) {
          suf = BigNumber.SUFFIXES[idx];
        } else {
          const li = idx - BigNumber.SUFFIXES.length;
          suf = String.fromCharCode(97 + Math.floor(li / 26)) + String.fromCharCode(97 + (li % 26));
        }
        const val = m * Math.pow(10, rem);
        out = val.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + suf;
      }
      return (neg ? '-' : '') + out;
    }
  }

  /* suffixes: 0 = units, 1 = K ... */
  BigNumber.SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

  global.BigNumber = BigNumber;
  if (typeof module !== 'undefined' && module.exports) module.exports = BigNumber;
})(typeof window !== 'undefined' ? window : globalThis);
