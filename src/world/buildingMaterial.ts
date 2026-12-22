/** Material unico dos predios genericos: tudo desenhado em shader a partir de uv (metros) + info + ext + tint. Tipos em gen/buildings.ts. */
import * as THREE from 'three';
import { patch } from '../render/materials';
const m = new THREE.MeshStandardMaterial({ roughness: 0.9 });
const PARS = /* glsl */ `
flat varying vec4 vInfo; varying vec2 vUvM; flat varying vec4 vExt; flat varying vec3 vTint; varying vec3 vNW;
float bRough=.9; vec3 bEmi=vec3(0.); vec2 bGrad=vec2(0.); float bAA;
float bh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float bn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(bh(i),bh(i+vec2(1.,0.)),f.x),mix(bh(i+vec2(0.,1.)),bh(i+1.),f.x),f.y); }
float bf(vec2 p){ return bn(p)*.6+bn(p*2.7+7.)*.28+bn(p*6.1+3.)*.12; }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
float ins(float d){ return 1.-smoothstep(-bAA,bAA,d); }
float lineAt(float x,float w){ return 1.-smoothstep(w,w+bAA*1.5,abs(x)); }
vec3 leafCol(float s){ return s<.3?lin(vec3(.18,.36,.30)):s<.5?lin(vec3(.20,.34,.52)):s<.72?lin(vec3(.42,.26,.16)):s<.86?lin(vec3(.46,.17,.18)):lin(vec3(.86,.82,.72)); }
vec3 tiles(vec3 t,vec2 uv){
  float pw=.27, rw=.46, sd=vInfo.z*40.; float x=uv.x/pw, r=uv.y/rw+.04*sin(floor(x)*2.4), fx=fract(x)-.5, fr=fract(r); vec2 id=vec2(floor(x),floor(r));
  float fw=max(fwidth(uv.x)/pw,fwidth(uv.y)/rw), fade=1.-smoothstep(.22,.75,fw), a=bh(id+sd), b=bh(id*1.7+sd+9.);
  float cv=cos(fx*6.2832); // 1 no lombo, -1 no canal
  vec3 c=t*mix(1.,.72+.5*a,fade); c=mix(c,c*vec3(1.25,1.12,.95)+.02,step(.88,b)*.8*fade); c=mix(c,c*vec3(.55,.5,.5),step(b,.09)*fade);
  float big=bf(vWPos.xz*.35+sd), sm=bf(vWPos.xz*1.6);
  c*=.8+.4*big; float moss=smoothstep(.52,.74,big*.65+sm*.35)*(.55+.45*smoothstep(.4,-.8,cv)); c=mix(c,lin(vec3(.33,.36,.20)),moss*.62);
  c=mix(c,lin(vec3(.25,.18,.15)),smoothstep(.55,.95,bn(vec2(uv.x*1.3,uv.y*.16)+sd))*.35);
  float val=smoothstep(-1.,.25,cv); c*=mix(.86,mix(.38,1.12,val),fade); c*=mix(1.,mix(.5,1.,smoothstep(0.,.16,1.-fr))*mix(.92,1.1,fr),fade);
  c*=mix(1.,.62,smoothstep(-.35,0.,uv.y)*step(cv,-.1)*fade); // bocas das telhas no beiral
  bGrad=vec2(-sin(fx*6.2832)*1.0,.16)*fade; bRough=.88; return c;
}
vec3 waves(vec3 t,vec2 uv){
  float pw=.19, x=uv.x/pw, f=1.-smoothstep(.2,.7,fwidth(uv.x)/pw), sd=vInfo.z*30.; vec2 sh=vec2(uv.x/1.05,uv.y/1.9), id=floor(sh), q=fract(sh); float h=bh(id+sd);
  vec3 c=t*(.8+.34*h); float ru=bf(vWPos.xz*.6+sd); c=mix(c,lin(vec3(.42,.25,.16)),smoothstep(.58,.8,ru)*.55); c*=.82+.3*bf(vWPos.xz*2.1);
  if(vInfo.x>4.5&&vInfo.x<5.5&&mod(id.x,6.)==3.&&mod(id.y,2.)==0.) c=lin(vec3(.72,.82,.80))*(.8+.2*h);
  c*=1.-.45*lineAt((q.y-.0)*1.9,.03)*.8; c*=mix(1.,.72+.28*cos(x*6.2832),f*.75); bGrad=vec2(sin(x*6.2832)*.7,0.)*f; bRough=.7; return c;
}
vec3 roofSlab(vec3 t,vec2 uv){
  float sd=vInfo.z*30.; vec3 c=t*(.72+.5*bf(vWPos.xz*.8+sd)); vec2 g=abs(fract(uv/vec2(2.4))-.5)*2.4; c*=1.-.22*(1.-smoothstep(.0,.03+bAA,1.2-max(g.x,g.y)));
  float pud=smoothstep(.6,.72,bf(vWPos.xz*.42+sd+4.)); c=mix(c,c*.55,pud*.8); bRough=mix(.95,.45,pud); c=mix(c,lin(vec3(.34,.36,.24)),smoothstep(.62,.8,bn(vWPos.xz*1.1+sd))*.25); return c;
}
vec3 bricks(vec2 uv){
  vec2 q=uv/vec2(.32,.21); float r=floor(q.y); q.x+=mod(r,2.)*.5; vec2 id=vec2(floor(q.x),r),f=fract(q); float fw=1.-smoothstep(.15,.6,fwidth(uv.y)/.21), h=bh(id);
  vec3 c=lin(vec3(.76,.42,.27))*(.72+.5*mix(.5,h,fw)); float mo=max(step(f.x,.06),step(f.y,.11)); c=mix(c,lin(vec3(.62,.58,.53)),mix(.16,mo,fw)); c*=1.-.14*fw*step(.5,fract(f.y*4.)); return c;
}
vec3 facade(vec3 t){
  float st=floor(vInfo.x+.5), fl=max(1.,vInfo.y), sd=vInfo.z, L=vExt.x, H=vExt.y, fr=mod(vExt.w+.1,2.)>=1.?1.:0., br=mod(floor(vExt.w/2.+.01),2.), bl=floor(vExt.w/4.+.01), fh=H/fl, u=vUvM.x, v=vUvM.y;
  float dirt=bf(vec2(u*.8+sd*90.,v*.6)); vec3 c=t*(.82+.32*dirt);
  if(br>.5){ c=bricks(vUvM); float iy0=fract(v/fh+.02)*fh, cx=abs(fract(u/3.2+.5)-.5)*3.2; float k=max(ins(iy0-.28),max(ins(cx-.13),ins(min(u,L-u)-.18))); c=mix(c,lin(vec3(.60,.57,.52))*(.8+.35*dirt),k); }
  else if(st<.5||st>5.5){ float pe=bf(vec2(u*.7+sd*31.,v*.6+sd*17.))*.8+bn(vec2(u*7.,v*7.))*.2, lo=st>5.5?.52:.69-.12*smoothstep(1.6,.0,v); c*=1.-.25*smoothstep(lo-.05,lo,pe)*(1.-smoothstep(lo,lo+.012,pe)); c=mix(c,lin(vec3(.66,.56,.44))*(.75+.5*bn(vec2(u*5.,v*9.))),smoothstep(lo,lo+.012,pe)*.8); }
  c*=1.-.34*smoothstep(.5,.95,bn(vec2(u*2.6+sd*50.,v*.14)))*smoothstep(H-5.,H,v);
  float topH=H; if(st>5.5){ c*=.85; topH=H*.55; }
  vec3 trim=lin(vec3(.94,.92,.86)); if(st<.5&&min(t.r,min(t.g,t.b))>.55) trim=sd<.5?lin(vec3(.85,.62,.26)):lin(vec3(.32,.52,.70));
  if(v>H+.02){ c*=.96; return c*mix(1.,.8,lineAt(v-H-.05,.05)); }
  // cunhais e barrado
  if(st<.5||(st>3.5&&st<4.5)){ float e=min(u,L-u); if(L>2.&&bl<.5) c=mix(c,trim*.95,ins(e-(st>3.5?.55:.26))); if(v<.75&&v>-6.) c=mix(c,lin(vec3(.52,.47,.40))*(.75+.4*dirt),ins(v-.75)*.85); if(fl>1.5&&st<.5) c=mix(c,trim,lineAt(fract(v/fh+.5)*fh-fh*.5,.09)*step(.5,v)); }
  else if(st<1.5&&br<.5){ c=mix(c,t*.45,ins(v-.55)*step(.5,fract(sd*7.))); }
  if(st>1.5&&st<3.5) c=mix(c,t*1.12,lineAt(fract(v/fh+.5)*fh-fh*.5,.13));
  c*=mix(.62,1.,smoothstep(vExt.z,vExt.z+2.6,v))*mix(.72,1.,smoothstep(H,H-.75,v)); // sombra de contato e do beiral
  if(bl>.5||L<1.6) return c;
  float bw=st<.5?2.1:st<1.5?2.9:st<2.5?2.7:st<3.5?2.3:st<4.5?3.6:st<5.5?4.2:2.6, n=max(1.,floor((L-.7)/bw)), cw=(L-.7)/n, xx=(u-.35)/cw, ix=floor(xx), px=(fract(xx)-.5)*cw, iy=floor(v/fh), py=v-iy*fh;
  if(xx<0.||xx>=n||iy*fh<vExt.z+1.6||iy>=fl) return c;
  float h=bh(vec2(ix+sd*400.,iy*3.+sd*90.)), h2=bh(vec2(ix*3.+sd*70.,iy+sd*300.)), w2=.52, y0=.9, y1=2.1, sag=0., on=1., door=0.;
  if(st<.5){ sag=sd<.5?.2:sd<.62?.5:0.; if(fr>.5){ y0=iy<.5?0.:.1; y1=min(fh-.6,iy<.5?2.75:2.6); door=iy<.5?1.:0.; } else { y0=.95; y1=min(fh-.6,2.35); on=step(.35,h); } }
  else if(st<1.5){ w2=.62; float dk=floor(sd*n*.999); if(fr>.5&&iy<.5&&abs(ix-dk)<.5){ door=1.; y0=0.; y1=2.15; w2=n>1.5&&h2>.6?min(1.15,cw*.42):.46; } else on=step(fr>.5?.1:.5,h); y1=min(2.1,fh-.4); }
  else if(st<2.5){ w2=cw*.36; y0=fr>.5&&iy>.5?.1:1.; y1=min(2.2,fh-.45); if(iy<.5){ y0=0.; y1=min(2.5,fh-.4); w2=cw*.44; } on=step(fr>.5?.0:.25,h); }
  else if(st<3.5){ w2=cw*.44; y0=iy<.5?0.:.85; y1=fh-(iy<.5?.8:.4); door=iy<.5?fr:0.; }
  else if(st<4.5){ w2=.6; sag=.5; y0=iy<.5&&fr>.5?0.:1.6; y1=min(fh-.9,iy<.5&&fr>.5?3.2:3.6); door=y0<.1?1.:0.; }
  else if(st<5.5){ w2=cw*.4; y0=fh-1.7; y1=fh-.7; if(fr>.5&&abs(ix-floor(n*.5))<.5&&iy<.5){ y0=0.; y1=min(4.4,fh-1.2); door=1.; } }
  else { w2=.5; y0=.9; y1=2.3; on=step(.4,h); }
  if(on<.5) return c; float yT=y1-sag*(px*px)/(w2*w2), d=max(abs(px)-w2,max(y0-py,py-yT));
  if(st<.5||(st>3.5&&st<4.5)){ // cercadura, verga e sombra
    c*=1.-.35*ins(d-.3)*ins(py-y0-1.)*step(y0,.5)*0.; c=mix(c,trim,ins(d-.17)); float co=max(abs(px)-w2-.27,abs(py-y1-.27)-.06); c=mix(c,c*.6,ins(max(abs(px)-w2-.27,abs(py-y1-.13)-.08))*step(y1+.0,py)*.0); c=mix(c,trim*1.05,ins(co)); }
  else if(st<1.5&&br<.5) c=mix(c,trim*.9,ins(d-.08)*step(.4,fract(sd*13.)));
  if(d>bAA) return c; float k=ins(d); vec3 g; float glass=0.;
  vec3 lf=leafCol(fract(sd*5.31)); float lit=step(st>1.5?.80:.74,h2);
  if(st<.5||st>3.5&&st<4.5){ float open=step(.62,h)*(1.-door*step(h2,.6)); float hx=abs(px)/w2; g=lf*(.8+.35*step(.5,fract(py*(door>.5?1.6:9.)))*(1.-smoothstep(.02,.09,bAA))+.0); g*=1.-.55*lineAt(px,.015); g*=1.-.4*lineAt(hx*w2-w2*.5,.012)*door; g*=1.-.35*lineAt(py-y0-(y1-y0)*.5,.02);
    if(open>.5&&hx<.62&&py<yT-.1){ g=mix(lin(vec3(.06,.05,.05)),lin(vec3(1.,.70,.36)),lit*.8); bEmi=lin(vec3(1.,.62,.26))*lit*1.1; glass=1.; if(py>y1-.75&&door<.5) g=mix(g,lf,max(lineAt(px,.02),lineAt(py-y1+.75,.025))); } }
  else if(door>.5&&(st<1.5||st>4.5)){ float ro=step(1.1,w2)+step(4.5,st); vec3 dc=ro>.5?lin(vec3(.62,.63,.62)):lf; g=dc*(ro>.5?.72+.36*step(.35,fract(py*7.)):.8+.3*step(.12,abs(fract(py*1.4)-.5))); if(ro<.5) g*=1.-.5*lineAt(abs(px)-w2*.55,.012); }
  else if(door>.5){ float cl=step(.45,h); vec3 sc=lin(.5+.35*cos(6.28*(h2+vec3(0.,.33,.67)))); g=cl>.5?mix(lin(vec3(.60,.61,.60)),sc,.35)*(.66+.4*step(.4,fract(py*6.5))):mix(lin(vec3(.10,.10,.12)),lin(vec3(1.,.78,.48)),.35+.4*smoothstep(1.2,2.6,py)); if(cl<.5) bEmi=lin(vec3(1.,.7,.4))*.35; if(py>y1-.62){ g=sc*1.1; bEmi*=0.; } }
  else { glass=1.; float sk=smoothstep(y0,yT,py); g=mix(lin(vec3(.20,.27,.32)),lin(vec3(.50,.62,.70)),sk*(.35+.5*h)); g=mix(g,lin(vec3(.82,.76,.66)),step(.55,h2)*step(px*(h>.5?1.:-1.),w2*.1)*.6); if(lit>.5){ float gl=smoothstep(y0-.4,yT,py)*(.55+.45*step(.35,abs(px)/w2)); g=lin(vec3(.95,.70,.42))*(.35+.6*gl); bEmi=lin(vec3(1.,.66,.32))*gl*.75; }
    vec3 cx=st<1.5?(fract(sd*3.7)<.5?lin(vec3(.88)):lin(vec3(.42,.28,.18))):lin(vec3(.78)); float fr2=max(ins(-d-.05),max(lineAt(px,.03),st>2.5?lineAt(py-y0-(y1-y0)*.68,.025):0.)); g=mix(g,cx,fr2); if(st<1.5&&iy<.5){ float gb=lineAt(fract(px*7.)/7.-.07,.012); g=mix(g,lin(vec3(.85)),gb*.75); } }
  g*=mix(.38,1.,smoothstep(0.,.34,yT-py))*mix(.6,1.,smoothstep(0.,.14,px+w2)); // profundidade do vao
  bRough=mix(.9,mix(.65,.22,glass),k); bEmi*=k; return mix(c,g,k);
}
vec3 bldColor(){
  float ty=floor(vInfo.w+.5); vec3 t=lin(vTint), o=t; bAA=clamp((fwidth(vUvM.x)+fwidth(vUvM.y))*.45,.002,.4);
  if(ty<.5) o=facade(t); else if(ty<1.5) o=tiles(t,vUvM); else if(ty<2.5) o=roofSlab(t,vUvM);
  else if(ty<3.5){ float up=step(.7,vNW.y); vec2 q=up>.5?vWPos.xz:vec2(vWPos.x+vWPos.z,vWPos.y); bRough=vExt.y; bEmi=t*vExt.x; o=t*(.8+.34*bf(q*1.3))*mix(1.,.86,smoothstep(.6,.85,bn(q*vec2(2.4,.5)))); }
  else if(ty<4.5) o=waves(t,vUvM);
  else if(ty<5.5){ float y=vUvM.y, x=fract(vUvM.x/.13)-.5, aa=fwidth(vUvM.x)/.13; float bar=1.-smoothstep(.10,.12+aa*.5,abs(x)); float ring=abs(length(vec2(fract(vUvM.x/.26)-.5,(y-.55)/.26))-.36); bar=max(bar,1.-smoothstep(.06,.09+aa,ring)); bar=max(bar,max(step(.88,y),step(y,.06))); if(bar<.5) discard; bRough=.5; o=t*(1.+step(.88,y)); }
  else if(ty<6.5){ vec2 p=vWPos.xz*1.6; float w=bn(p+uTime*.5)+bn(p*1.7-uTime*.4); bRough=.08; bGrad=vec2(sin(p.x*3.+uTime*2.),cos(p.y*3.+uTime*1.7))*.08; o=t*(.8+.25*w)+lin(vec3(.75,.95,1.))*smoothstep(.06,.0,abs(w-1.))*.35; }
  else if(ty<7.5){ bRough=.85; bEmi=t*.12; o=t*(.8+.25*vUvM.y); }
  else { float s=fract(vUvM.x/.42), h=bh(vec2(floor(vUvM.x/.42),vInfo.z*99.)), ed=smoothstep(.62,.8,vUvM.y); o=t*(.85+.45*h)*mix(.55,1.05,smoothstep(0.,.14,s)); o=mix(o,lin(vec3(.80,.76,.68)),ed*step(vInfo.x,.5)*.75)*(.8+.35*bf(vWPos.xz*1.3)); }
  return o;
}
`;
m.onBeforeCompile = (s) => {
  s.vertexShader = 'attribute vec4 info; attribute vec4 ext; attribute vec4 tint; flat varying vec4 vInfo; varying vec2 vUvM; flat varying vec4 vExt; flat varying vec3 vTint; varying vec3 vNW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vInfo=info; vUvM=uv; vExt=ext; vTint=tint.rgb; vNW=normal; if(info.w>6.5&&info.w<7.5){ float ph=uTime*2.3+position.x*.6+position.z*.5; transformed.xz+=vec2(sin(ph),cos(ph*.8))*.16*(1.-uv.y); transformed.y+=sin(ph*.7)*.02; }`);
  s.fragmentShader = PARS + s.fragmentShader
    .replace('#include <color_fragment>', 'diffuseColor.rgb=bldColor();')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=bRough;')
    .replace('#include <normal_fragment_maps>', `if(abs(bGrad.x)+abs(bGrad.y)>.001){ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 t0=dFdx(vUvM),t1=dFdy(vUvM); float dt=t0.x*t1.y-t1.x*t0.y; if(abs(dt)>1e-9){ vec3 T=(q0*t1.y-q1*t0.y)/dt,B=(q1*t0.x-q0*t1.x)/dt; normal=normalize(normal-normalize(T)*bGrad.x-normalize(B)*bGrad.y); } }`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=bEmi*1.35;');
};
m.userData.key = 'bld2';
/** material compartilhado por todos os predios genericos */
export const buildingMaterial: THREE.Material = patch(m, { cut: true });
