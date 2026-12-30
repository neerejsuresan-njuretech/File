/**
 * React side. The render loop stays outside React: a component only says what it wants, and nothing here causes a re-render per frame.
 *   <CharacterProvider scene={scene} camera={camera} renderer={renderer} quality={2}> ... </CharacterProvider>
 *   const c = useCharacter(gltfRoot, { hero: true, melanin: .55, iris: '#3a2010' });
 *   call provider.tick(dt, frameMs) once per frame, after the animation mixers and before renderer.render
 */
import { createContext, useContext, useEffect, useImperativeHandle, useMemo, useRef, forwardRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { CharacterSystem, type Character, type CharacterOptions } from './CharacterSystem';
const Ctx = createContext<CharacterSystem | null>(null);
export interface CharacterProviderProps { scene: THREE.Scene; camera: THREE.Camera; quality?: 0 | 1 | 2 | 3; children?: ReactNode }
export const CharacterProvider = forwardRef<CharacterSystem, CharacterProviderProps>(function CharacterProvider({ scene, camera, quality = 2, children }, ref) { const sys = useMemo(() => new CharacterSystem(scene, camera, quality), [scene, camera]); useEffect(() => { sys.setQuality(quality); }, [sys, quality]); useEffect(() => () => sys.dispose(), [sys]); useImperativeHandle(ref, () => sys, [sys]); return <Ctx.Provider value={sys}>{children}</Ctx.Provider>; });
export function useCharacter(root: THREE.Object3D | null, options: CharacterOptions = {}): React.MutableRefObject<Character | null> { const sys = useContext(Ctx), ref = useRef<Character | null>(null), o = useRef(options); o.current = options; useEffect(() => { if (!sys || !root) return; const c = ref.current = sys.add(root, o.current); return () => { c.dispose(); ref.current = null; }; }, [sys, root]); const { melanin, iris } = options; useEffect(() => { ref.current?.set({ melanin, iris }); }, [melanin, iris]); return ref; }
