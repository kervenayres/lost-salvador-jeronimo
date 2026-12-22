/** Ceu: degrade que nasce da cor da nevoa, sol e nuvens finas. Desenhado no fundo, so aparece quando a camera inclina ou no titulo. */
import * as THREE from 'three';
import type { World, Extra } from '../world';
import type { Stage } from '../../render/stage';
export function install(_w: World, stage: Stage): Extra {
  const u = { uFog: { value: new THREE.Color() }, uTopo: { value: new THREE.Color() }, uSol: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3() }, uT: { value: 0 }, uCaos: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uFog, uTopo, uSol, uDir; uniform float uT, uCaos;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vD); float y = max(d.y, 0.); float s = max(dot(d, uDir), 0.);
        vec3 c = mix(uFog, uTopo, smoothstep(0., .62, pow(y, .7)));
        c += uSol * (pow(s, 6.) * .16 + pow(s, 48.) * .35 + smoothstep(.9988, .9994, s) * 2.2) * smoothstep(-.02, .06, d.y);
        vec2 q = d.xz / (d.y + .14); float n = fbm(q * vec2(.9, 2.1) + vec2(uT * .006, 0.)), m = smoothstep(.5, .78, n) * smoothstep(.02, .16, d.y) * (1. - smoothstep(.55, .95, d.y));
        c = mix(c, mix(uTopo * 1.15 + .05, uSol * .75 + uFog * .35, .35 + .65 * pow(s, 2.)), m * .75);
        float v = smoothstep(.035, .0, abs(fbm(q * 1.7 - uT * .01) - .5)) * uCaos * smoothstep(.08, .3, d.y); c += vec3(.45, .12, .9) * v * .55;
        gl_FragColor = vec4(c, 1.);
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); m.name = 'ceu'; m.frustumCulled = false; m.renderOrder = -10; stage.scene.add(m); const violeta = new THREE.Color('#33306e');
  return { update(_x, _z, t) {
    const a = stage.atmos, d = a.dir; m.visible = stage.pitch < 0.62 || !!stage.cine; if (!m.visible) return;
    u.uFog.value.copy((stage.scene.fog as THREE.Fog).color); u.uTopo.value.copy(stage.hemi.color).multiplyScalar(0.42).lerp(violeta, 0.35 + 0.3 * a.corrupt); u.uSol.value.copy(stage.sun.color);
    u.uDir.value.set(d[0], d[1] * 0.42, d[2]).normalize(); u.uT.value = t; u.uCaos.value = a.corrupt;
  } };
}
