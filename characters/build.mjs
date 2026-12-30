// The game has no build step, so the parts it uses are compiled into one plain file: public/js/human.js. The node (WebGPU) versions are left out of it.
import { build } from 'esbuild';
await build({ entryPoints: ['src/game.ts'], bundle: true, format: 'esm', target: 'es2022', outfile: '../public/js/human.js', external: ['three', './SkinMaterial.tsl', './EyeMaterial.tsl'], minifyWhitespace: true, minifySyntax: true, banner: { js: '// Made from characters/src by "npm run build" in characters/. Change it there.' } });
