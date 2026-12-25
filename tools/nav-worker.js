// Built from tools/nav-worker.js with esbuild. Recast and Detour (github.com/recastnavigation/recastnavigation, zlib licence) in their browser
// build recast-navigation-js (MIT). Runs beside the game, so that working out a town never costs a frame.
import * as C from '@recast-navigation/core'; import * as R from '@recast-navigation/wasm';
let q = null, filter = null, foot = null, mesh = null, key = 0; const ready = C.init(R.default ?? R);
function build(m) {
  const { n, cell, x0, z0, h, area, boxes } = m, V = new Float32Array(n * n * 3), I = new Uint32Array((n - 1) * (n - 1) * 6), A = new Uint8Array((n - 1) * (n - 1) * 2); let lo = 1e9, hi = -1e9, k = 0, t = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * n + i, y = h[a]; V[a * 3] = x0 + i * cell; V[a * 3 + 1] = y; V[a * 3 + 2] = z0 + j * cell; if (y < lo) lo = y; if (y > hi) hi = y; }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = area[a]; I[k++] = a; I[k++] = a + n; I[k++] = a + 1; I[k++] = a + 1; I[k++] = a + n; I[k++] = a + n + 1; const s = Math.max(h[a], h[a + 1], h[a + n], h[a + n + 1]) - Math.min(h[a], h[a + 1], h[a + n], h[a + n + 1]) > cell * 1.1 ? 0 : b; A[t++] = s; A[t++] = s; }
  const cs = m.cs, ch = .15, bmin = [x0, lo - 1, z0], bmax = [x0 + (n - 1) * cell, hi + 4, z0 + (n - 1) * cell], ctx = new C.RecastBuildContext(), w = Math.ceil((bmax[0] - bmin[0]) / cs), H = C.allocHeightfield(); if (!C.createHeightfield(ctx, H, w, w, bmin, bmax, cs, ch)) throw Error('heightfield');
  const va = new C.VerticesArray(), ta = new C.TrianglesArray(), aa = new C.TriangleAreasArray(); va.copy(V); ta.copy(I); aa.copy(A); C.rasterizeTriangles(ctx, va, n * n, ta, aa, I.length / 3, H, 4); va.destroy(); ta.destroy(); aa.destroy();
  C.filterLowHangingWalkableObstacles(ctx, 3, H); C.filterLedgeSpans(ctx, 12, 4, H); const F = C.allocCompactHeightfield(); if (!C.buildCompactHeightfield(ctx, 12, 4, H, F)) throw Error('compact'); C.freeHeightfield(H);
  // walls, shops, posts: not to be walked through
  const pv = new C.VerticesArray(); for (let i = 0; i < boxes.length; i += 7) { const [x, z, hx, hz, a, y0, y1] = boxes.subarray(i, i + 7), c = Math.cos(a), s = Math.sin(a), P = []; for (const [u, v] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]) P.push(x + u * c + v * s, 0, z - u * s + v * c); pv.copy(new Float32Array(P)); C.markConvexPolyArea(ctx, pv, 4, y0 - 1.5, y1, 0, F); } pv.destroy();
  C.erodeWalkableArea(ctx, 1, F); C.buildDistanceField(ctx, F); if (!C.buildRegions(ctx, F, 0, 40, 200)) throw Error('regions'); const S = C.allocContourSet(); C.buildContours(ctx, F, 1.2, 30, S, 1); const M = C.allocPolyMesh(); if (!C.buildPolyMesh(ctx, S, 6, M)) throw Error('mesh'); C.freeCompactHeightfield(F); C.freeContourSet(S);
  for (let i = 0; i < M.npolys(); i++) M.setFlags(i, 1); const N = new C.NavMeshCreateParams(); N.setPolyMeshCreateParams(M); N.setWalkableHeight(1.8); N.setWalkableRadius(cs); N.setWalkableClimb(.6); N.setCellSize(cs); N.setCellHeight(ch); N.setBuildBvTree(true); const r = C.createNavMeshData(N); N.destroy(); const polys = M.npolys(); C.freePolyMesh(M); if (!r.success) throw Error('data ' + polys);
  if (mesh) { q.destroy(); mesh.destroy(); } mesh = new C.NavMesh(); if (!mesh.initSolo(r.navMeshData)) throw Error('init'); q = new C.NavMeshQuery(mesh, { maxNodes: 4096 }); filter = new C.QueryFilter(); filter.includeFlags = 1; filter.excludeFlags = 0; filter.setAreaCost(1, 1); filter.setAreaCost(2, 1); foot = new C.QueryFilter(); foot.includeFlags = 1; foot.excludeFlags = 0; foot.setAreaCost(1, 1); foot.setAreaCost(2, 3.5); return polys;
}
const E = { x: 3, y: 6, z: 3 };
function path(a, f) { const r = q.computePath({ x: a[0], y: a[1], z: a[2] }, { x: a[3], y: a[4], z: a[5] }, { filter: f ? foot : filter, halfExtents: E, maxPathPolys: 512, maxStraightPathPoints: 256 }); const l = r.success && r.path.at(-1); return l && r.path.length > 1 && Math.hypot(l.x - a[3], l.z - a[5]) < 2.6 ? r.path.flatMap(p => [p.x, p.z]) : null; }
onmessage = async e => {
  const m = e.data; await ready; if (m.k === 'build') { key = m.key; const t = performance.now(); try { const polys = build(m); postMessage({ k: 'built', key, polys, ms: Math.round(performance.now() - t) }); } catch (x) { q = null; postMessage({ k: 'fail', key, why: x.message }); } }
  else if (m.k === 'paths') { if (!q || m.key !== key) return postMessage({ k: 'paths', key: m.key, id: m.id, out: m.list.map(() => null) }); postMessage({ k: 'paths', key, id: m.id, out: m.list.map(a => path(a, a[6])) }); }
};
