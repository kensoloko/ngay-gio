/* Vietnamese lunar calendar computed from astronomy: no tables, no network.
   New moons: Meeus, Astronomical Algorithms, ch. 49. Sun longitude: ch. 25 (low precision, about 0.01 degree).
   Rules: a month starts on the day of the new moon; the winter solstice falls in month 11; in a year of 13 months,
   the first month without a major solar term is the leap month. Days are counted at UTC+7 for Vietnam. */
const Lunar = (() => {
  const R = Math.PI / 180, F = Math.floor, SYN = 29.530588861;
  // civil date <-> Julian day number
  const jdn = (d, m, y) => { const a = F((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + F((153 * M + 2) / 5) + 365 * Y + F(Y / 4) - F(Y / 100) + F(Y / 400) - 32045; };
  const civil = j => { const a = j + 32044, b = F((4 * a + 3) / 146097), c = a - F(146097 * b / 4), d = F((4 * c + 3) / 1461), e = c - F(1461 * d / 4), m = F((5 * e + 2) / 153); return { d: e - F((153 * m + 2) / 5) + 1, m: m + 3 - 12 * F(m / 10), y: 100 * b + d - 4800 + F(m / 10) }; };
  const weekday = j => (j + 1) % 7; // 0 = Sunday
  // clock correction (TT - UT) in days, T in centuries from 2000; under a minute of error since 1900
  const dT = T => { const t = T * 100, y = 2000 + t; return (y < 1986 ? 45.45 + 1.067 * (y - 1975) : y < 2005 ? 63.86 + .3345 * t : 62.92 + .32217 * t + .005589 * t * t) / 86400; };
  const PLANETS = [[299.77, .107408, .000325], [251.88, .016321, .000165], [251.83, 26.651886, .000164], [349.42, 36.412478, .000126], [84.66, 18.206239, .00011], [141.74, 53.303771, .000062], [207.14, 2.453732, .00006], [154.84, 7.30686, .000056], [34.52, 27.261239, .000047], [207.19, .121824, .000042], [291.34, 1.844379, .00004]];
  // moment of new moon number k (k = 0 is January 2000), Julian date in UT
  function newMoon(k) {
    const T = k / 1236.85, T2 = T * T, E = 1 - .002516 * T - .0000074 * T2, s = Math.sin;
    const M = (2.5534 + 29.1053567 * k - .0000014 * T2) * R, N = (201.5643 + 385.81693528 * k + .0107582 * T2) * R;
    const A = (160.7108 + 390.67050284 * k - .0016118 * T2) * R, O = (124.7746 - 1.56375588 * k + .0020672 * T2) * R;
    let c = -.4072 * s(N) + .17241 * E * s(M) + .01608 * s(2 * N) + .01039 * s(2 * A) + .00739 * E * s(N - M) - .00514 * E * s(N + M)
      + .00208 * E * E * s(2 * M) - .00111 * s(N - 2 * A) - .00057 * s(N + 2 * A) + .00056 * E * s(2 * N + M) - .00042 * s(3 * N)
      + .00042 * E * s(M + 2 * A) + .00038 * E * s(M - 2 * A) - .00024 * E * s(2 * N - M) - .00017 * s(O);
    for (const [a, b, d] of PLANETS) c += d * s((a + b * k) * R);
    return 2451550.09766 + SYN * k + .00015437 * T2 + c - dT(T);
  }
  function sun(jd) {
    const T = (jd - 2451545) / 36525 + dT((jd - 2451545) / 36525) / 36525, M = (357.52911 + 35999.05029 * T - .0001537 * T * T) * R, s = Math.sin;
    const L = 280.46646 + 36000.76983 * T + .0003032 * T * T + (1.914602 - .004817 * T) * s(M) + (.019993 - .000101 * T) * s(2 * M) + .000289 * s(3 * M) - .00569 - .00478 * s((125.04 - 1934.136 * T) * R);
    return ((L % 360) + 360) % 360;
  }
  function zone(tz) {
    const start = k => F(newMoon(k) + .5 + tz / 24), term = j => F(sun(j - .5 - tz / 24) / 30), cache = {};
    const m11 = y => { let k = Math.round((jdn(21, 12, y) - 2451550) / SYN) + 1; while (start(k) > jdn(31, 12, y) || term(start(k)) >= 9) k--; return k; };
    // months from month 11 of lunar year y-1 up to, not including, month 11 of year y: {s: first day, n: length, m, y, l: leap}
    const span = y => cache[y] ??= (() => {
      const a = m11(y - 1), n = m11(y) - a, out = []; let leap = -1, m = 11;
      if (n === 13) for (let i = 1; i < 13; i++) if (term(start(a + i)) === term(start(a + i + 1))) { leap = i; break; }
      for (let i = 0; i < n; i++) { const l = i === leap; if (i && !l) m = m % 12 + 1; const s = start(a + i); out.push({ s, n: start(a + i + 1) - s, m, y: m >= 11 && i < 3 ? y - 1 : y, l }); }
      return out; })();
    return {
      month: (m, y, l = false) => [...span(y), ...span(y + 1)].find(x => x.m === m && x.y === y && x.l === l) || null,
      of: j => { const y = civil(j).y, x = [...span(y), ...span(y + 1)].filter(x => x.s <= j).pop(); return { d: j - x.s + 1, m: x.m, y: x.y, l: x.l }; } };
  }
  return { jdn, civil, weekday, newMoon, zone, vn: zone(7), cn: zone(8) };
})();
if (typeof module !== 'undefined') module.exports = Lunar;
