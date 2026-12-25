// The narrator: speaks up the first time something new happens, with the words on the screen, and then never about it again.
export const TOLD = {
  start: 'Every street here has a twin somewhere in Kerala. Walk it. Nobody knows your name yet.', drive: 'You have wheels. The engine is the easy part. The road belongs to everyone else.', wanted: 'Somebody saw you. In a small town, somebody always does. Get out of sight, and stay there until the stars go out.',
  water: 'The backwater is warm, and deeper than it looks. Watch your breath when you dive.', night: 'The shops pull down their shutters. The lamps come on, one by one. It is a different town now.', rain: 'You can smell it before it arrives. The first rain on hot tar.', home: 'Four walls, a bed, and a window on the street. For now, that is enough.',
  hurt: 'You are losing blood. Find the hospital, or eat something and rest.', shop: 'The shutter is up, and your name is on the board. Now all you need is a customer.', arrest: 'The door closes behind you. There is a bench, a bulb, and plenty of time to think.', rich: 'A lakh of rupees. People you have never met will begin to greet you.', broke: 'Your pockets are empty. Look at the Jobs on your phone. There is always work for someone who turns up.', paper: 'Tomorrow it will wrap somebody’s fish. Today, everyone believes it.', far: 'The road goes on. Behind you, the town folds itself away. Ahead, another one is waiting.', mission: 'A call from someone you do not know. It is always someone you do not know.'
};
export class Narrator {
  constructor(g) { this.g = g; g.S.told ||= {}; this.q = []; this.t = 6; this.on = null; }
  say(t, s) { const e = document.getElementById('cap'); if (!e) return; e.textContent = t; e.hidden = false; this.on = s || Math.max(4, t.length * .068); this.g.voice()?.page(t); }
  once(k) { const S = this.g.S; if (S.narr === false || S.told[k] || this.q.includes(k)) return; this.q.push(k); }
  step(dt) {
    if (this.on !== null && (this.on -= dt) <= 0) { this.on = null; document.getElementById('cap').hidden = true; } const g = this.g, S = g.S, P = g.P, L = g.crime(), T = g.T(); if (!T || T.photo || !L) return; if ((this.t -= dt) > 0) return; this.t = .7; if (this.age === undefined) { this.age = g.t(); this.w0 = g.town(); } const h = g.hour();
    this.once('start'); if (P.car) this.once('drive'); if (L.lv > 0) this.once('wanted'); if (P.swim) this.once('water'); if ((h >= 19 || h < 4) && g.t() - this.age > 40) this.once('night'); if (g.rain() > .3) this.once('rain'); if (T.home) this.once('home'); if (L.hp < 35 && L.hp > 0) this.once('hurt'); if (T.jail && !T.home) this.once('arrest'); if (S.cash + S.bank > 1e5 && !S.cheat?.money) this.once('rich'); if (S.cash + S.bank < 40) this.once('broke'); if (g.shops() > 0) this.once('shop'); if (g.town() !== this.w0) this.once('far');
    const k = this.q[0]; if (!k || this.on !== null || g.voice()?.talking || document.getElementById('sheet')?.hidden === false || g.phoneOn()) return; this.q.shift(); S.told[k] = 1; g.save(); this.say(TOLD[k]);
  }
}
