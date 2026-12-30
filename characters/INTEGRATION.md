# True City characters: skin, eyes, hands, cloth

| File | What it holds |
|---|---|
| `src/SkinMaterial.ts` | Skin for WebGLRenderer: `createSkinMaterial()`, or `skinChunks` to add to an existing shader. `melaninResponse()` |
| `src/SkinMaterial.tsl.ts` | The same skin as a TSL node material (WebGPURenderer and its WebGL2 backend) |
| `src/EyeMaterial.ts`, `.tsl.ts` | Refracted iris, fibres, collarette, cornea reflection, `Pupil` |
| `src/ClothSolver.ts` | XPBD on the CPU: distance, dihedral bend, tethers, capsules, wind; `ClothMesh`, `fabricParameters()` (sheen and weave) |
| `src/ClothCompute.tsl.ts` | XPBD on the GPU for large grids (WebGPU only) |
| `src/CharacterLOD.ts` | Tiers, budgets, frame-time control |
| `src/CharacterRig.ts` | Corrective morph targets, fists, body capsules, grips |
| `src/SkinBake.ts` | Thickness and hand, eye and vein coordinates, worked out from the mesh at load |
| `src/CharacterSystem.ts`, `src/useCharacter.tsx` | Ready-made system for one scene, and its React provider and hook |

## In a React app
1. Wrap the scene: `<CharacterProvider ref={sys} scene={scene} camera={camera} quality={2}>`.
2. In a component: `useCharacter(gltf.scene, { hero: true, melanin: .55, iris: '#43230e', joints })`.
3. Once a frame, after the animation mixers and before `render`: `sys.current.tick(dt, frameMs)`.
4. Set `sys.light` (0 to 1) for the pupils and `sys.wind` for cloth.
5. `joints` are example bent poses taken from any clip: `{ name: 'elbowL', bone: 'LeftForeArm', pose: quaternion }`.

## Where the live game hooks in (plain JavaScript, WebGLRenderer)
`npm run build` here makes `public/js/human.js`; the game imports that. Never edit `human.js` by hand.
- [x] `actors.js` `Cast.teach()` calls `ready()`: bakes each model once (about 0.05 s each)
- [x] `materials.js` `personMaterial()`: skin and eye chunks are fitted into the townspeople's shader
- [x] `look.js` `weave()`: the player's own eye colour goes to the new iris
- [x] `body.js` `Bodies.step()` calls `after(dt)` before the pose is stored: LOD, hands, grips, correctives, cloth
- [x] `people.js` `People`: puts it all on the player and the townspeople, by tier
- [x] Lowest graphics setting: the whole system is off

## Skeleton needed
Names: Hips, Spine, Spine1, Spine2, Neck, Head, Left/Right Arm, ForeArm, Hand, UpLeg, Leg, and LeftEye, RightEye. The hands may be a single bone: fists are morph targets.

## Tested
- `test/cloth.test.ts`: length, stretch, bending, momentum, capsule, wind, sleep, LOD budget, melanin.
- Skin and eye node materials: drawn with the WebGL2 backend; the shaders also compile on WebGPU.
- Not confirmed: `ClothCompute` compiles and runs on WebGPU, but its result could not be read back on the test machine. Real phones have not been measured.
