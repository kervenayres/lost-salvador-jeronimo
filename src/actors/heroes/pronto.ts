/** Modelos dos herois feitos no Blender (tools/herois): malha com pele + texturas gravadas. `carregaHerois()` roda na abertura; `pronto(id)` devolve a malha e um material novo.
 *  Se um arquivo faltar, `pronto` devolve null e o heroi usa o modelo antigo, montado em codigo. */
import * as THREE from 'three';
import { ambiente } from '../../render/ambiente';
export interface Pele { geo: THREE.BufferGeometry; m: THREE.MeshStandardMaterial; u: { uFlash: { value: THREE.Color }; uRim: { value: THREE.Color } } }
interface Item { geo: THREE.BufferGeometry; base: string; cor: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; estado: 0 | 1 | 2; uso: number; chefe: boolean }
const G: Record<string, Item> = {};
/** textura de espera (1 ponto) ate a de verdade chegar */
function espera(r: number, g: number, b: number, srgb: boolean) {
  const t = new THREE.Texture(ponto(r, g, b) as any); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
const ponto = (r: number, g: number, b: number) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d')!; x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, 1, 1); return c; };
const CHEFES: Record<string, string> = { rei_siri: 'rei_siri', mula: 'mula', almirante: 'boss_almirante', boitata: 'boss_boitata', cuca: 'chefe_cuca', anhanga: 'chefe_anhanga' }, NAO_SRGB = { cor: [70, 66, 76], normal: [128, 128, 255], orm: [0, 190, 0] } as const;
const quadro = () => new Promise<void>((r) => (typeof requestAnimationFrame === 'undefined' || document.hidden ? setTimeout(r, 16) : requestAnimationFrame(() => r())));
let fila: Promise<void> = Promise.resolve(), pend = 0;
/** traz as texturas de uma criatura: decodifica fora da linha principal e entrega uma por quadro. No maximo 2 chefes ficam na memoria da placa. */
export function aquece(id: string, deUmaVez = false): Promise<void> {
  const q = G[CHEFES[id] ?? id]; if (!q || q.estado) return fila; q.estado = 1; pend++; const nome = CHEFES[id] ?? id;
  const roda = async () => { try { for (const k of ['cor', 'normal', 'orm'] as const) { const r = await fetch(`${q.base}${nome}_${k}.webp`); if (!r.ok) throw new Error(`${nome}_${k}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (!deUmaVez) await quadro(); q[k].dispose(); q[k].image = b as any; q[k].needsUpdate = true; } q.estado = 2; if (q.chefe) solta(q); } catch (e) { q.estado = 0; console.warn('[textura]', e); } finally { pend--; } };
  if (deUmaVez) return roda(); return (fila = fila.then(roda));
}
function solta(novo: Item) { const L = Object.values(G).filter((q) => q.chefe && q !== novo && q.estado === 2).sort((a, b) => b.uso - a.uso); for (const q of L.slice(1)) { for (const k of ['cor', 'normal', 'orm'] as const) { (q[k].image as any)?.close?.(); q[k].dispose(); q[k].image = ponto(...(NAO_SRGB[k] as unknown as [number, number, number])) as any; q[k].needsUpdate = true; } q.estado = 0; } }
/** traz aos poucos as texturas de todos os monstros comuns (os chefes esperam alguem chegar perto do selo) */
export function aqueceMonstros() { for (const k in G) if (!G[k].chefe) void aquece(k); }
export const texturasPendentes = () => pend;
async function malha(url: string) {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`); const b = await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), L = new DataView(b).getUint32(0, true), { n, i } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))) as { n: number; i: number };
  let o = 4 + L; const g = new THREE.BufferGeometry(), F = (k: number) => { const a = new Float32Array(b, o, n * k); o += n * k * 4; return a; }; g.setAttribute('position', new THREE.BufferAttribute(F(3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(F(2), 2));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, n * 4), 4, true)); o += n * 4; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4)); o += n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4, true)); o += n * 4; g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, i), 1)); return g;
}
export async function carregaHerois(ids = ['guerreiro', 'mago', 'arqueiro', 'montaria'], base = './herois/') {
  await Promise.all(ids.filter((k) => !G[k]).map(async (k) => { try { const geo = await malha(`${base}${k}.z`), t = (q: 'cor' | 'normal' | 'orm') => espera(...(NAO_SRGB[q] as unknown as [number, number, number]), q === 'cor'); G[k] = { geo, base, cor: t('cor'), normal: t('normal'), orm: t('orm'), estado: 0, uso: 0, chefe: Object.values(CHEFES).includes(k) }; if (base.includes('herois')) await aquece(k, true); } catch (e) { console.warn('[modelo ' + k + ']', e); } }));
}
/** mobs e chefes esculpidos (tools/criaturas); a lista vem de public/criaturas/lista.json. `?cru=1` mostra os modelos antigos, em codigo */
export async function carregaCriaturas(base = './criaturas/') {
  if (new URLSearchParams(location.search).has('cru')) return; try { const r = await fetch(base + 'lista.json'); if (r.ok) await carregaHerois(await r.json(), base); } catch (e) { console.warn('[criaturas]', e); }
}
export const temPronto = (id: string) => id in G;
export function pronto(id: string): Pele | null {
  const q = G[id]; if (!q) return null; q.uso = performance.now(); if (!q.estado) void aquece(id); const u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color('#9db8ff') } };
  const m = new THREE.MeshStandardMaterial({ map: q.cor, normalMap: q.normal, roughnessMap: q.orm, metalnessMap: q.orm, roughness: 1, metalness: 1, envMap: ambiente(), envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = 'uniform vec3 uFlash; uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float brilho=texture2D(roughnessMap,vRoughnessMapUv).r; float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.5); totalEmissiveRadiance+=diffuseColor.rgb*brilho*7.+uFlash+uRim*rim*.16*(.35+.65*smoothstep(-.2,.7,normal.y));`); }; m.customProgramCacheKey = () => 'heroi'; return { geo: q.geo, m, u };
}
