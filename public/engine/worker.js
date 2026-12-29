import { town } from './world.js';
onmessage = async e => { const { id, lat, lon, K, load } = e.data; try { const T = await town(lat, lon, K, t => postMessage({ id, say: t }), load); postMessage({ id, T }, [T.rec.buffer, T.occ.buffer, T.sky.buffer]); } catch (x) { postMessage({ id, err: String(x.message || x) }); } };
