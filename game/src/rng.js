// Pocket Pitch — deterministic random numbers (mulberry32).
// The match uses one seeded stream so a screenshot pose replays exactly.

var PP = window.PP || (window.PP = {});

/** Make a mulberry32 generator from an integer seed. */
function makeRng(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The match RNG. Re-seeded by newMatch and by each screenshot pose. */
PP.rng = makeRng(20261208);

/** A float in [0, 1). */
function rngNext() { return PP.rng(); }

/** A float in [lo, hi). */
function rngRange(lo, hi) { return lo + PP.rng() * (hi - lo); }

/** A random element of an array. */
function rngPick(list) { return list[Math.floor(PP.rng() * list.length)]; }

/** Re-seed the match RNG (new match, or a deterministic pose). */
function rngSeed(seed) { PP.rng = makeRng(seed); }

PP.makeRng = makeRng;
PP.rngNext = rngNext;
PP.rngRange = rngRange;
PP.rngPick = rngPick;
PP.rngSeed = rngSeed;
