// Keeps the game at the screen's own speed, 60 pictures a second on most. It watches how long each picture takes and gives up the costliest
// things first and only while it must: finer light effects, then far-off leaves, then sharpness. When there is room again they come back.
import { U } from './util.js';
// s: sharpness, det: surface and shadow detail, ao gi fog dof: light effects, k: how far plants go, sh: pictures between new shadows, aa: smoothing in the graphics chip, x: the finer effects in effects.js
const STEP = [
  { s: 1, x: 3, det: 1, ao: 1, gi: 1, fog: 1, dof: 1, k: 1, sh: 1, aa: 4 },
  { s: .92, x: 2, det: 1, ao: 1, gi: 0, fog: 1, dof: 0, k: 1, sh: 2, aa: 4 },
  { s: .85, x: 1, det: .6, ao: 1, gi: 0, fog: 1, dof: 0, k: .85, sh: 2, aa: 2 },
  { s: .80, x: 1, det: .6, ao: 0, gi: 0, fog: 0, dof: 0, k: .75, sh: 2, aa: 0 },
  { s: .74, x: 0, det: .2, ao: 0, gi: 0, fog: 0, dof: 0, k: .62, sh: 3, aa: 0 },
  { s: .64, x: 0, det: .2, ao: 0, gi: 0, fog: 0, dof: 0, k: .5, sh: 3, aa: 0 },
  { s: .54, x: 0, det: .2, ao: 0, gi: 0, fog: 0, dof: 0, k: .4, sh: 4, aa: 0 },
  { s: .45, x: 0, det: .2, ao: 0, gi: 0, fog: 0, dof: 0, k: .32, sh: 5, aa: 0 }
];
export class Perf {
  constructor(q, S) { this.q = q; this.S = S; this.smooth = S.smooth !== false; this.i = this.smooth ? Math.min(STEP.length - 1, S.rung?.[q.level] ?? [3, 3, 1, 0][q.level]) : 0; this.t = []; this.good = 0; this.bad = 0; this.hold = {}; this.now = 0; this.was = null; this.fps = 60; this.cap = 60; this.set(this.i, 1); }
  set(i, quiet) { this.i = i; Object.assign(this, STEP[i]); U.uDet.value = this.det; (this.S.rung ||= {})[this.q.level] = i; this.t.length = 0; this.wait = quiet ? 1.2 : .7; if (!quiet) this.change?.(); }
  // raw: seconds since the last picture
  tick(raw) {
    this.now += raw; if (raw > .4) { this.t.length = 0; return; } if ((this.wait -= raw) > 0) return; this.t.push(raw); let sum = 0; for (const x of this.t) sum += x; if (sum < .7 || this.t.length < 6) return; const L = this.t.sort((a, b) => a - b), n = L.length, cut = L.slice(0, Math.max(4, Math.ceil(n * .85))), fps = cut.length / cut.reduce((a, b) => a + b, 0); this.t = []; this.fps = fps; if (!this.smooth) return;
    // some phones hold every page at 30 to save the battery: then less detail does not help, so give it back
    if (this.was) { const w = this.was; this.was = null; if (fps < w.fps * 1.07 && fps > 27 && fps < 32) { if (++this.stuck > 1) { this.cap = 30; this.hold = {}; this.set(Math.max(0, w.from)); return; } } else this.stuck = 0; }
    const want = this.cap; if (fps < want * .93) { this.good = 0; const f = fps / want, jump = f < .25 ? 3 : f < .5 ? 2 : f < .82 ? 1 : ++this.bad > 1 ? 1 : 0; if (jump && this.i < STEP.length - 1) { this.bad = 0; this.hold[this.i] = this.now + (this.up === this.i ? 240 : 45); const from = this.i; this.set(Math.min(STEP.length - 1, this.i + jump)); this.was = { fps, from }; } else if (this.i === STEP.length - 1 && f < .7 && ++this.low > 10) { this.low = -999; this.lower?.(); } }
    else { this.bad = 0; this.low = 0; if (fps > want * .965 && ++this.good > 7 && this.i > 0 && !(this.hold[this.i - 1] > this.now)) { this.good = 0; this.up = this.i - 1; this.set(this.i - 1); } }
  }
  stuck = 0; low = 0; up = -1;
}
