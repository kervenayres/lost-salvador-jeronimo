/** Material do chao: tudo procedural em coordenadas do mundo, guiado pelas distancias assinadas do splat (ver gen/terrain.ts). */
import * as THREE from 'three';
import { patch } from '../render/materials';

// ---------- ruido ladrilhavel gerado em codigo (com mipmaps: nao cintila de longe) ----------
const N = 512;
function rng(s: number) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fbm(seed: number, base: number, oct: number, gain = 0.5) {
  const r = rng(seed), out = new Float32Array(N * N); let amp = 1;
  for (let o = 0; o < oct; o++, amp *= gain) {
    const p = base << o, L = new Float32Array(p * p).map(() => r()), ix = new Int32Array(N), fx = new Float32Array(N); for (let i = 0; i < N; i++) { const u = (i / N) * p; ix[i] = u | 0; const f = u - ix[i]; fx[i] = f * f * f * (f * (f * 6 - 15) + 10); }
    for (let j = 0, k = 0; j < N; j++) { const a = ix[j] * p, b = ((ix[j] + 1) % p) * p, g = fx[j]; for (let i = 0; i < N; i++, k++) { const c = ix[i], d = (c + 1) % p, f = fx[i], t = L[a + c] + (L[a + d] - L[a + c]) * f, q = L[b + c] + (L[b + d] - L[b + c]) * f; out[k] += amp * (t + (q - t) * g); } }
  }
  let m = 0, v = 0; for (const x of out) m += x; m /= N * N; for (const x of out) v += (x - m) ** 2; const s = Math.sqrt(v / (N * N)); for (let i = 0; i < N * N; i++) out[i] = Math.min(1, Math.max(0, 0.5 + (out[i] - m) / (s * 5))); return out;
}
/** distancia ate a fronteira de um voronoi deformado: rachaduras, veias, espuma, causticas */
function cracks(seed: number, p: number, w1: Float32Array, w2: Float32Array) {
  const r = rng(seed), px = new Float32Array(p * p).map(() => r()), pz = new Float32Array(p * p).map(() => r()), out = new Float32Array(N * N);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const x = (i / N) * p + (w1[k] - 0.5) * 1.1, z = (j / N) * p + (w2[k] - 0.5) * 1.1, a = Math.floor(x), b = Math.floor(z); let f1 = 9, f2 = 9; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = (((b + v) % p) + p) % p * p + (((a + u) % p) + p) % p, dx = a + u + px[q] - x, dz = b + v + pz[q] - z, d = Math.sqrt(dx * dx + dz * dz); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; } out[k] = Math.min(1, (f2 - f1) * 1.6); }
  return out;
}
const tex = (d: Uint8Array) => { const t = new THREE.DataTexture(d as any, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
function build() {
  const f1 = fbm(11, 8, 6), f2 = fbm(29, 8, 6), g = fbm(47, 96, 2, 0.8), c = cracks(5, 9, f1, f2), a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), at = (h: Float32Array, i: number, j: number) => h[((j + N) % N) * N + ((i + N) % N)], e = (v: number) => Math.min(255, Math.max(0, 128 + v * 127));
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const o = k * 4; a[o] = f1[k] * 255; a[o + 1] = f2[k] * 255; a[o + 2] = c[k] * 255; a[o + 3] = g[k] * 255; b[o] = e((at(f1, i - 1, j) - at(f1, i + 1, j)) * 14); b[o + 1] = e((at(f1, i, j - 1) - at(f1, i, j + 1)) * 14); b[o + 2] = e((at(g, i - 1, j) - at(g, i + 1, j)) * 2.2); b[o + 3] = e((at(g, i, j - 1) - at(g, i, j + 1)) * 2.2); }
  return { noise: tex(a), nrm: tex(b) };
}
/** noise = (fbm, fbm, rachadura, grao) · nrm = (inclinacao do fbm xz, inclinacao do grao xz) */
export const groundShared = build();
/** cor sRGB em hexadecimal -> literal vec3 linear */
export const glc = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

const PARS = /* glsl */ `
uniform sampler2D uSplat,uNz,uNn; uniform vec3 uOrg; uniform float uCorrupt; varying vec2 vQ;
vec2 gX,gY; float gF; const mat2 ROT=mat2(.8,-.6,.6,.8);
vec4 nz(vec2 p,float s){ return textureGrad(uNz,p*s,gX*s,gY*s); }
vec4 nn(vec2 p,float s){ return textureGrad(uNn,p*s,gX*s,gY*s)*2.-1.; }
vec4 spl(vec2 p,vec2 q){ float n=uOrg.z; return (textureLod(uSplat,(clamp(p-uOrg.xy,vec2(.5),vec2(n-.5))+q*n)/(2.*n),0.)*255.-128.5)/24.; }
// amostra bicubica (B-spline em 4 leituras): as distancias tem 1 m por texel e a bilinear deixava quinas e caroços nas curvas
vec4 spb(vec2 p,vec2 q){ float n=uOrg.z; vec2 u=p-uOrg.xy-.5,i=floor(u),f=u-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1;
  vec2 a=clamp(i-.5+w1/g0,vec2(.5),vec2(n-.5))+q*n,b=clamp(i+1.5+w3/g1,vec2(.5),vec2(n-.5))+q*n; float k=.5/n; a*=k; b*=k;
  vec4 s=g0.y*(g0.x*textureLod(uSplat,a,0.)+g1.x*textureLod(uSplat,vec2(b.x,a.y),0.))+g1.y*(g0.x*textureLod(uSplat,vec2(a.x,b.y),0.)+g1.x*textureLod(uSplat,b,0.)); return (s*255.-128.5)/24.; }
float st(float d){ return smoothstep(-.6*gF,.6*gF,d); }
float band(float d,float c,float w){ return st(w-abs(d-c)); }
uint uh(ivec2 p){ uint h=uint(p.x)*1597334677u^uint(p.y)*3812015801u; h^=h>>15; h*=2246822519u; h^=h>>13; h*=3266489917u; h^=h>>16; return h; }
vec2 h2(ivec2 p){ uint h=uh(p); return vec2(float(h&65535u),float(h>>16))/65535.; }
struct Pedra{ float e; vec2 o,r,c; };
// calcamento irregular: voronoi de norma alta (pedras meio quadradas). e = folga ate a junta, o = vetor ao centro, c = centro
Pedra pedras(vec2 p,vec2 sz,float j){ ivec2 b=ivec2(floor(p/sz)); float f1=9.,f2=9.; Pedra s; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 g=b+ivec2(x,y); vec2 r=h2(g),c=(vec2(g)+.5+(r-.5)*j+vec2(float(g.y&1)*.44-.22,0.))*sz,d=p-c,e=d*d; float m=sqrt(sqrt(dot(e,e))); if(m<f1){ f2=f1; f1=m; s.o=d; s.r=r; s.c=c; } else if(m<f2) f2=m; } s.e=f2-f1; return s; }

// desenho das pracas: ondas miudas, medalhoes raros e barra na borda. 1 = pedra escura
float praca(vec2 q,float d){
  float w=max(gF*1.6,.02), k=smoothstep(-w,w,(sin(6.2832*(q.y+.30*sin(q.x*1.75))/1.7)-.30)*.27);
  vec2 o=q-(floor(q/27.)+.5)*27.; float r=length(o),t=atan(o.y,o.x);
  float m=max(band(r,2.75,.11),band(r,2.42,.045)); m=max(m,st(2.05*(.42+.58*pow(abs(cos(t*4.)),1.4))-r)); m*=1.-st(.74-r); m=max(m,st(.44-r)*(1.-st(.20-r))); k=mix(k,m,st(3.1-r));
  float b=max(band(d,.50,.09),band(d,.80,.04)); return mix(b,k,st(d-1.25)); }
// desenho da calcada: s = distancia ate o meio-fio, W = largura dela (so onde a faixa cabe inteira)
float calcada(float s,float W,vec2 q){ float c=(W+.10)*.5, a=max(band(s,.42,.05),band(s,W-.30,.05)); a=max(a,st(.115-abs(s-c-.15*(sin(q.x*2.1)+sin(q.y*2.1+1.))))); return a*step(2.1,W)*step(W,3.); }
// pedra do cais: capa (k=1) e muro (k=2). u em blocos, y = altura
void cais(vec2 p,float y,float k,float u,vec4 big,vec4 mid,vec4 fin,vec4 gr,float det,inout vec3 C,inout float R,inout vec2 T){
  float sj=floor(p.x*.25)*7.+floor(p.y*.25)*13.;
  if(k<1.5){ float e=abs(fract(u)-.5); vec2 h=h2(ivec2(int(floor(u)+sj),3)); C=mix(${glc('#a39a88')},${glc('#c4baa5')},h.x*.7+big.r*.3)*(.80+.40*mix(.5,fin.a,det)); C*=1.-.6*smoothstep(.485-gF*.4,.495,e); C=mix(C,C*vec3(.72,.66,.56),smoothstep(.52,.8,mid.r)*.7); R=.8; T=gr.xy*.14; }
  else { float v=y/.52,rw=floor(v),uu=u*1.15+.5*mod(rw,2.)+.12*sin(rw*4.); vec2 h=h2(ivec2(int(floor(uu)+sj),int(rw))),f=vec2(fract(uu),fract(v)); float jt=min(min(f.x,1.-f.x)*1.15,min(f.y,1.-f.y)*.52), cv=smoothstep(.0,.06,jt);
    vec4 g=texture2D(uNz,vec2(p.x+p.y,y)*.31); C=mix(${glc('#6d6459')},${glc('#a09482')},h.x*.65+g.r*.4)*(.38+.62*cv)*(.8+.4*g.a); C=mix(C,${glc('#8a6a52')},step(.86,h.y)*.6);
    float um=smoothstep(1.15,.35,y+(g.g-.5)*.9); C=mix(C,mix(${glc('#2e3a22')},${glc('#4b5a2c')},g.r)*(.5+.5*cv),um*.88); C*=mix(1.,.72,smoothstep(.3,1.,g.g)*(1.-um)); C*=.62+.38*smoothstep(2.3,1.6,y); R=mix(.9,.35,um); T=vec2(0); } }

void asfalto(vec2 p,vec4 big,vec4 mid,vec4 fin,vec4 gr,float det,float inside,inout vec3 C,inout float R,inout vec2 T){
  float g=fin.a; C=mix(${glc('#55585d')},${glc('#77777a')},clamp(big.r*1.1-.05,0.,1.)); C*=.80+.40*mix(.5,g,det); C=mix(C,${glc('#8d8a86')},smoothstep(.6,.95,mid.g)*.35);
  C*=1.-.22*smoothstep(1.2,.1,inside); // sujeira na sarjeta
  // remendos retangulares
  vec2 q=ROT*p+(mid.rg-.5)*.10,cs=vec2(8.3,5.7); ivec2 id=ivec2(floor(q/cs)); vec2 h=h2(id),hh=h2(id+71); if(h.x<.2){ vec2 e=(.10+.22*hh)*cs,f=abs(q-(vec2(id)+.5)*cs)-e; float d=-max(f.x,f.y); C=mix(C,mix(${glc('#3f4146')},${glc('#737270')},step(.6,h.y))*(.85+.3*g),st(d)*.75); C*=1.-.5*band(d,0.,.035); }
  // bueiro
  if(hh.y>.93){ float r=length(q-(vec2(id)+.3+.4*h)*cs); vec3 fe=${glc('#4a4541')}*(.8+.4*step(.5,fract(r*9.))); C=mix(C,fe,st(.40-r)); C*=1.-.6*band(r,.42,.03); }
  float ck=nz(p,.137).b, m=smoothstep(.5,.66,big.g), c2=nz(ROT*p,.61).b;
  float l=max((1.-smoothstep(.0,.045+gF*.3,ck))*m,(1.-smoothstep(.0,.10+gF,c2))*smoothstep(.66,.78,mid.r)*.8*det); C*=1.-.72*l; T+=gr.zw*.22*det+gr.xy*.12; R=mix(.93,.72,big.g*g); }

void ground(vec2 p,float y,vec3 wn,out vec3 C,out float R,out vec2 T,out vec3 E){
  gX=dFdx(p); gY=dFdy(p); gF=max(length(gX),length(gY)); float det=1.-smoothstep(.022,.07,gF), micro=1.-smoothstep(.016,.045,gF);
  vec4 a=spb(p,vec2(0,0)),c=spb(p,vec2(0,1)),d=spl(p,vec2(1,1)); vec2 gd=vec2(spl(p+vec2(.7,0),vec2(0)).r-spl(p-vec2(.7,0),vec2(0)).r,spl(p+vec2(0,.7),vec2(0)).r-spl(p-vec2(0,.7),vec2(0)).r); gd/=max(length(gd),1e-3);
  vec4 far=nz(ROT*p,.0053),big=nz(p,.029),mid=nz(ROT*p,.113),fin=nz(p,.43),gr=nn(ROT*p,.37); gr=vec4(gr.x*.8-gr.y*.6,gr.x*.6+gr.y*.8,gr.zw); // devolve a rotacao
  C=vec3(0); R=.95; T=vec2(0); E=vec3(0);
  if(vQ.x>.5){ cais(p,y,vQ.x,vQ.y,big,mid,fin,gr,det,C,R,T); return; }
  float sea=smoothstep(.55,.2,y)*step(d.a,-3.), wr=st(a.r), sq=st(c.r), pi=st(c.a), wp=max(st(a.g),max(sq,pi))*(1.-st(d.a)), wet=0.;
  if(wr<1.){
    if(wp<1.){
      // ----- terra batida -----
      C=mix(${glc('#6f5c47')},${glc('#a08c6e')},clamp(big.r*.7+mid.r*.5-.1,0.,1.))*(.78+.44*mix(.5,fin.a,det)); C=mix(C,${glc('#8d8576')},smoothstep(.62,.8,far.g+(mid.g-.5)*.4)*.6); T=gr.xy*.32+gr.zw*.2*det;
      Pedra s=pedras(p,vec2(.62,.55),.9); float peb=step(.80,s.r.x)*smoothstep(.34,.26,mid.b)*smoothstep(.075,.045,length(s.o*vec2(1.,1.2+s.r.y))*(1.5-s.r.y*.8)); C=mix(C,${glc('#a59a88')}*(.7+.5*s.r.y),peb*det*.8); T+=s.o*peb*6.*det;
      // ----- verde -----
      float gE=a.b+(mid.r-.5)*1.5+(fin.g-.5)*.8, tuf=smoothstep(.60,.72,mid.g+(fin.r-.5)*.35+(far.r-.5)*.5), wg=max(smoothstep(-.12,.12,gE),tuf*.85*(1.-st(a.a)));
      wg*=1.-smoothstep(.0,-1.5,y-.4+sea);
      if(wg>0.){ vec4 bl=nz(p*vec2(1.,.42)+gr.xy*.03,1.15); float t=clamp(big.g*.75+mid.r*.55-.15,0.,1.); vec3 G=mix(${glc('#3f5626')},${glc('#7b8f3e')},t); G=mix(G,${glc('#a39a4c')},smoothstep(.60,.86,far.g*.6+big.r*.5)*.55); G*=.55+.9*mix(.5,bl.a*.6+bl.r*.4,det); G*=.86+.28*smoothstep(.35,.65,fin.r);
        float wd=smoothstep(-.5,.8,d.g+(mid.g-.5)*2.); if(wd>0.){ G=mix(G,G*.62,wd); vec2 lq=ROT*p+(fin.rg-.5)*.5+(mid.rg-.5)*1.5; Pedra lf=pedras(lq,vec2(.34,.29),1.); G=mix(G,mix(${glc('#4f3b20')},${glc('#8a6a34')},lf.r.x),wd*step(.95-.5*smoothstep(.35,.7,big.g),lf.r.y)*smoothstep(.085,.055,abs(lf.o.x+lf.o.y*(lf.r.x-.5))*(1.+lf.r.x)+abs(lf.o.y)*.7)*.85*det); }
        ivec2 fi=ivec2(floor(p/.8)); vec2 fh=h2(fi); float fl=step(.90,fh.x)*step(.55,big.r)*smoothstep(.055,.035,length(p-(vec2(fi)+.2+.6*h2(fi+9))*.8)); G=mix(G,mix(${glc('#f0d23c')},${glc('#e8e4f0')},step(.5,fh.y)),fl*det);
        C*=1.-.35*smoothstep(.0,.5,wg)*(1.-wg); C=mix(C,G,wg); T=mix(T,gr.xy*.45+nn(p*vec2(1.,.42),1.15).zw*.38*det,wg); }
      // ----- areia -----
      float ws=max(smoothstep(-.18,.18,a.a+(mid.r-.5)*1.6+(fin.r-.5)*.5),sea);
      if(ws>0.){ float ph=p.y*8.5+p.x*2.2+(mid.r*5.+big.g*9.)+(fin.g-.5)*2.2, rp=sin(ph), am=smoothstep(.35,.65,mid.g)*det; vec3 A=mix(${glc('#cbb083')},${glc('#e6d2a8')},clamp(big.r*.6+mid.g*.5,0.,1.)); A*=.90+.10*rp*am; A*=.90+.2*mix(.5,fin.a,micro);
        Pedra sh=pedras(p,vec2(.9,.8),1.); float con=step(.8,sh.r.x)*smoothstep(.05,.03,length(sh.o*vec2(1.,1.5))); A=mix(A,mix(${glc('#f3e6d3')},${glc('#7d5a48')},step(.6,sh.r.y)),con*det);
        wet=smoothstep(.62,.38,y+(mid.r-.5)*.16+(big.g-.5)*.2)*step(d.a,-3.); A=mix(A,A*vec3(.50,.50,.52),wet); C=mix(C,A,ws); T=mix(T,(vec2(.22,.85)*cos(ph)*.24*am+gr.xy*.22)*(1.-.75*wet),ws); R=mix(R,mix(.93,.24,wet),ws); }
      // ----- pedra: areas de rocha, encostas ingremes e enrocamento na beira do cais -----
      float ing=smoothstep(.88,.78,wn.y+(mid.r-.5)*.12), wk=max(smoothstep(-.1,.1,c.g+(mid.r-.5)*1.2),ing*mix(.55*smoothstep(.45,.6,mid.g),1.,smoothstep(3.6,2.2,y))*(1.-st(a.a)));
      if(wk>0.){ Pedra k=pedras(p+(mid.rg-.5)*.9,vec2(1.55,1.25),.95); float cv=smoothstep(.0,.20,k.e); vec3 K=mix(${glc('#5d554c')},${glc('#93877a')},k.r.x*.6+fin.r*.45)*(.35+.65*cv)*(.8+.4*mix(.5,fin.a,det)); K=mix(K,${glc('#56632f')},smoothstep(.6,.8,mid.g)*.55*smoothstep(.6,2.,y)); float um=smoothstep(.9,.2,y); K*=1.-.5*um; C=mix(C,K,wk); T=mix(T,k.o*.75*(1.-.4*cv)+gr.xy*.55,wk); R=mix(R,mix(.88,.35,um),wk); }
      // margem de lago: lama escura
      float lm=smoothstep(-2.6,.2,d.a+(mid.r-.5)*2.); C=mix(C,${glc('#3f3a22')}*(.7+.5*fin.r),lm*.8); R=mix(R,.45,lm*.7);
      // espelho d'agua (fontes e tanques pequenos; os lagos grandes tem malha propria)
      float la=st(d.a); if(la>0.){ vec2 w1=texture(uNn,p*.13+uTime*vec2(.013,.02)).xy*2.-1.+texture(uNn,p.yx*.31-uTime*vec2(.025,.016)).xy*2.-1.; float ca=pow(1.-smoothstep(.0,.4,texture(uNz,p*.23+w1*.03+uTime*.01).b),2.); C=mix(C,mix(${glc('#4a8c86')},${glc('#1f5560')},smoothstep(.2,2.5,d.a))*(.85+.3*big.r)+vec3(.05,.16,.14)*ca,la); R=mix(R,.12,la); T=mix(T,w1*.28,la); }
      if(c.b>-.2){ vec3 c2=C; float r2=R; vec2 t2=T; asfalto(p,big,mid,fin,gr,det,3.,c2,r2,t2); float k=st(c.b); C=mix(C,c2,k); R=mix(R,r2,k); T=mix(T,t2,k); C=mix(C,${glc('#aaa59a')},band(c.b,.08,.08)*.8); }
    }
    if(wp>0.){
      vec3 V; float r=.8; vec2 t=gr.xy*.10; float s=-a.r; vec2 lj=floor(p/1.5); float um=sq>.5?1.:step(.40,nz(ROT*((lj+.5)*1.5),.0053).r); 
      if(pi>.5&&sq<.5){ // laje do pier
        vec2 q=p/vec2(2.4,1.2); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5)*vec2(2.4,1.2),e=vec2(1.2,.6)-f; vec2 hh=h2(ivec2(floor(q))); V=mix(${glc('#8b8578')},${glc('#b0a895')},hh.x*.7+big.r*.3)*(.82+.36*mix(.5,fin.a,det)); V*=1.-.55*st(.022-min(e.x,e.y)); V*=.8+.3*mid.g; }
      else {
        // pedra portuguesa: cada pedrinha recebe a cor do desenho no centro dela
        Pedra k=pedras(p,vec2(.112,.104),.62); vec2 q=mix(p,k.c,micro); float sq2=s-dot(gd,q-p);
        float W=s+a.g, gasto=smoothstep(.54,.76,big.g*.55+mid.r*.35+far.g*.2), ink=sq>.5?praca(q,c.r):calcada(sq2,W,q); ink*=mix(1.-.55*gasto,1.-gasto*mix(.35,.8,step(fract(k.r.x*7.+k.r.y*3.),.45)),micro); // desgaste pedra a pedra: a borda do desenho continua nitida
        // remendos: pedras repostas sem desenho, ou cimento
        vec2 rq=ROT*p+(mid.rg-.5)*.14,rc=vec2(4.7,3.9); ivec2 ri=ivec2(floor(rq/rc)); vec2 rh=h2(ri+31),re=(.12+.24*h2(ri+77))*rc,rf=abs(rq-(vec2(ri)+.5)*rc)-re; float rd=-max(rf.x,rf.y), rm=st(rd)*step(rh.x,sq>.5?.12:.08);
        ink*=1.-rm;
        vec3 W0=mix(${glc('#958c7d')},${glc('#b2a896')},mix(.5,k.r.x,micro)*.75+mid.g*.25),B=mix(${glc('#565250')},${glc('#706a65')},mix(.5,k.r.y,micro)); V=mix(W0,B,ink); V=mix(V,V*mix(vec3(.86,.84,.80),vec3(1.05,.97,.86),rh.y),rm);
        V=mix(V,V*vec3(1.02,.88,.76),step(.9,k.r.y)*micro*.6); // pedras avermelhadas soltas
        float jn=1.-smoothstep(.0,.024,k.e), mt=smoothstep(.56,.70,mid.g*.6+fin.g*.25+big.r*.2)*(1.-.6*rm); V*=mix(.93,mix(1.,.55,jn),micro); V=mix(V,${glc('#5b6636')}*(.7+.6*fin.r),mt*mix(.22,max(jn,smoothstep(.72,.8,mid.g+(k.r.x-.5)*.25)),micro)*.85); // grama nas juntas
        V=mix(V,${glc('#564c3f')},step(.988,k.r.x)*micro*.8); // pedra que falta
        V=mix(V,V*vec3(.80,.75,.66),smoothstep(.54,.8,mid.r)*.55); V*=1.-.14*smoothstep(.55,.75,nz(ROT*p,.061).r); // manchas
        t+=k.o*5.*micro*smoothstep(.05,.0,k.e); r=mix(.70,.9,k.r.y);
        if(sq>.5&&rm>.5&&rh.y>.62){ V=mix(${glc('#847d71')},${glc('#9c9486')},big.g)*(.82+.36*mix(.5,fin.a,det)); t=gr.xy*.12; r=.92; } V*=1.-.35*band(rd,0.,.03)*step(rh.x,sq>.5?.12:.08);
        if(um<1.){ // calcada comum de cimento
          vec2 g=abs(fract(p/1.5)-.5)*1.5; float e=.75-max(g.x,g.y); vec2 hh=h2(ivec2(floor(p/1.5))); vec3 S=mix(${glc('#8a8478')},${glc('#aaa294')},hh.x*.5+big.g*.5)*(.82+.36*mix(.5,fin.a,det)); S*=1.-.45*st(.014-e); float ck=nz(p,.21).b; S*=1.-.55*(1.-smoothstep(.0,.05+gF*.3,ck))*smoothstep(.52,.62,mid.r); S=mix(S,S*vec3(.72,.74,.62),smoothstep(.55,.85,mid.g)*.7); V=mix(S,V,um); r=mix(.9,r,um); t=mix(gr.xy*.16+gr.zw*.12*det,t,um); } }
      // guia de cimento onde a calcada encontra terra ou grama
      { float bo=max(a.g,max(c.r,c.a)); if(bo<.24&&s>.3){ float m=st(.13-bo); V=mix(V,mix(${glc('#9a9284')},${glc('#b0a797')},big.r)*(.86+.28*mix(.5,fin.a,det)),m*.9); V*=1.-.4*band(bo,.145,.018); } }
      // escadaria: degraus pelas curvas de nivel
      float es=st(d.b); if(es>0.){ float h=y/.17,f=fract(h),w=fwidth(h); vec3 G=mix(${glc('#8d8069')},${glc('#b3a58b')},h2(ivec2(int(floor(h)),3)).x)*(.8+.4*mix(.5,fin.a,det)); G*=mix(.75,mix(.42,1.08,smoothstep(.0,.35,f)),1.-smoothstep(.25,.6,w)); V=mix(V,G,es); }
      // mato nas juntas e perto dos muros
      V=mix(V,${glc('#4d5a2a')},smoothstep(1.,.1,d.r)*smoothstep(.55,.75,mid.g+(fin.r-.5)*.4)*.6);
      // borda de pedra dos espelhos d'agua
      if(d.a>-.9){ float m=st(d.a+.55); vec3 F=mix(${glc('#a39c8e')},${glc('#d0c8b8')},fin.r)*(.86+.28*mix(.5,fin.a,det)); F*=1.-.55*band(d.a,-.55,.04)-.4*smoothstep(-.10,.0,d.a); V=mix(V,F,m); r=mix(r,.6,m); }
      // meio-fio de granito
      if(s<.6){ float an=floor(atan(gd.y,gd.x)/.7854+.5)*.7854, u=dot(p,vec2(-sin(an),cos(an))), m=st(.19-s); vec3 F=mix(${glc('#a8a49b')},${glc('#cbc6ba')},h2(ivec2(int(floor(u/1.1)),7)).x)*(.86+.28*mix(.5,fin.a,det)); F*=1.-.5*st(.012-abs(fract(u/1.1)-.5+.5-1.)*1.1); F*=mix(.38,1.,smoothstep(.015,.06,s)); V*=1.-.35*smoothstep(.30,.19,s); V=mix(V,F,m); t=mix(t,gd*smoothstep(.09,.02,s)*1.1,m); r=mix(r,.7,m); }
      C=mix(C,V,wp); R=mix(R,r,wp); T=mix(T,t,wp);
    }
  }
  if(wr>0.){
    vec4 b=spl(p,vec2(1,0)); vec3 V=vec3(0); float r=.9; vec2 t=vec2(0); float wc=st(b.r);
    if(wc>0.){ // paralelepipedo / pe de moleque
      vec2 q=p+(mid.rg-.5)*.32; Pedra k=pedras(q,vec2(.37,.30),.66); float dome=smoothstep(.0,.085,k.e),j=smoothstep(.012,.05+gF*.5,k.e); vec3 S=mix(${glc('#77716b')},${glc('#968d81')},k.r.x); S=mix(S,${glc('#8a7468')},step(.84,k.r.y)*.45); S=mix(S,${glc('#6f7681')},step(k.r.y,.14)*.45); S*=mix(.72,1.18,big.r*.6+mid.g*.4)*(.84+.32*mix(.5,fin.a,det));
      vec3 J=mix(${glc('#332e2a')},${glc('#444628')},smoothstep(.5,.7,mid.g)); V=mix(J,S*mix(.62,1.06,dome),mix(.82,j,det)); float w=smoothstep(.56,.74,big.g+(mid.r-.5)*.2); V*=1.-.22*w; r=mix(mix(.86,.62,k.r.x),.34,w*j); t=k.o*3.4*(1.-dome)*det+(k.r-.5)*.17*det+gr.xy*.16+gr.zw*.14*det; V*=1.-.25*smoothstep(1.,.05,a.r); }
    if(wc<1.){ vec3 V2=vec3(0); float r2=.9; vec2 t2=vec2(0); asfalto(p,big,mid,fin,gr,det,a.r,V2,r2,t2);
      if(b.a>0.){ float ln=max(band(b.g,-.17,.055),band(b.g,.17,.055)*smoothstep(-.12,.12,b.b*24./120.*1.+.25)); ln*=st(b.a-.2)*smoothstep(.76,.5,mid.r*.5+fin.a*.5*det+.25*(1.-det)); V2=mix(V2,${glc('#d9a21f')}*(.8+.3*fin.r),ln*.9); r2=mix(r2,.6,ln); }
      V2*=1.-.45*band(b.r,0.,.05)*step(-1.,b.r); V=mix(V2,V,wc); r=mix(r2,r,wc); t=mix(t2,t,wc); }
    // folhas e poeira presas na sarjeta
    float sj=smoothstep(.42,.05,a.r)*step(.05,a.g); V=mix(V,V*vec3(.62,.56,.48),sj); V=mix(V,${glc('#7d6a4c')},sj*smoothstep(.5,.75,mid.g)*.5);
    C=mix(C,V,wr); R=mix(R,r,wr); T=mix(T,t,wr);
  }
  C*=mix(.48,1.,smoothstep(.1,1.35,d.r)); C*=.88+.24*far.r; // contato com paredes e variacao larga
  // ----- Caos: veias roxas nas rachaduras -----
  if(uCorrupt>.01){ float th=mix(.80,.55,uCorrupt), mk=smoothstep(th,th+.10,big.r*.65+far.g*.45-.03); if(mk>0.){ vec2 q=p+(mid.rg-.5)*.8; float v1=nz(ROT*q,.071).b,v2=nz(q,.19).b; float l=(1.-smoothstep(.0,.035+gF*.35,v1))+.6*(1.-smoothstep(.0,.05+gF*.7,v2))*smoothstep(.45,.6,mid.r); float ha=(1.-smoothstep(.0,.22,v1)); float pu=.62+.38*sin(uTime*1.7+far.r*30.+big.g*9.); C*=1.-.55*ha*mk; E=(vec3(.36,.10,1.)*l*1.9+vec3(.17,.04,.42)*ha*.22)*mk*pu*(.35+.65*uCorrupt); } }
}`;
/** material do chao de UM bloco: le o splat gerado no worker */
export function groundMaterial(splat: THREE.DataTexture, x0: number, z0: number, size: number): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSplat: { value: splat }, uOrg: { value: new THREE.Vector3(x0 - 1, z0 - 1, size + 2) }, uNz: { value: groundShared.noise }, uNn: { value: groundShared.nrm } });
    s.vertexShader = 'attribute vec2 qk; varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=qk;');
    s.fragmentShader = PARS + "\n" + s.fragmentShader
      .replace('#include <color_fragment>', 'vec3 gC,gE; float gR; vec2 gT; ground(vWPos.xz,vWPos.y,normalize((vec4(vNormal,0.)*viewMatrix).xyz),gC,gR,gT,gE); diffuseColor.rgb=gC;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(gT.x,0.,gT.y,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;');
  };
  m.userData.key = 'ground'; return patch(m);
}
