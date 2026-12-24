import { chromium } from 'playwright';
const U = 'https://play.njuregroup.in/', log = (...a) => console.log('RESULT', ...a);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), P = [];
for (let i = 0; i < 2; i++) { const c = await b.newContext({ viewport: { width: 640, height: 400 }, timezoneId: 'Asia/Kolkata' }), p = await c.newPage(); const bad = []; p.bad = bad; p.on('pageerror', e => bad.push('error ' + e.message.slice(0, 200))); p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 120)); }); const t = Date.now(); await p.goto(U + '?q=0&still=1&town=Alappuzha', { waitUntil: 'commit' }); await p.waitForFunction('window.tcReady===true', null, { timeout: 150000 }); log('player', i + 1, 'ready in', ((Date.now() - t) / 1000).toFixed(1), 's'); await p.evaluate("trueCity.start();trueCity.life.next=1e9"); P.push(p); }
const [X, Y] = P, step = async (n = 10) => { for (let k = 0; k < n; k++) { for (const p of P) await p.evaluate("(()=>{for(let i=0;i<4;i++)trueCity.step(.05);trueCity.hud(1)})()"); await new Promise(r => setTimeout(r, 120)); } };
await X.evaluate("trueCity.S.name='Test A'"); await Y.evaluate("trueCity.S.name='Test B'"); await step(14);
log('server connected', await X.evaluate('trueCityOnline()'), await Y.evaluate('trueCityOnline()')); const see = "[...trueCity.net.map.values()].map(r=>r.name)"; log('A sees', await X.evaluate(see), 'B sees', await Y.evaluate(see));
await X.evaluate("trueCity.net.send('m','Hello from A')"); await step(6); log('B chat', await Y.evaluate("[...document.querySelectorAll('#log p')].map(p=>p.textContent)"));
log('weather', await X.evaluate("JSON.stringify(trueCity.G.w)").then(s => s.slice(0, 200)));
log('town', JSON.stringify(await X.evaluate("({rooms:trueCity.T.rooms.length,places:trueCity.T.places.length})")));
log('inside a shop', JSON.stringify(await X.evaluate("(()=>{const t=trueCity,P=t.P,r=t.T.rooms.find(r=>r.cat==='bakery'&&!r.closed);P.x=r.p[0];P.z=r.p[2];for(let i=0;i<20;i++)t.step(.05);const s=r.spots.find(s=>!s.t);P.x=s.p[0];P.z=s.p[1];for(let i=0;i<10;i++)t.step(.05);t.draw(.05);return [t.inside.cur&&t.inside.cur.name,t.context()&&t.context().t]})()")));
log('crash', JSON.stringify(await X.evaluate("(()=>{const t=trueCity,o=t.fleet.add('suv',4,60,0,{parked:1}),m=t.fleet.add('saloon',3.2,20,0,{parked:1,mine:1});t.board(m,true);m.v=22;for(let i=0;i<100;i++)t.step(.03);t.draw(.05);return [m.dents&&m.dents.length,m.dmg|0,o.dmg|0]})()"))); await step(12);
log('the other player sees the damage', JSON.stringify(await Y.evaluate("[...trueCity.net.map.values()].map(r=>r.car&&r.car.dents&&r.car.dents.length)")));
log('problems', X.bad, Y.bad); await b.close();
