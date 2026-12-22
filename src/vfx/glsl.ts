/** Shaders dos efeitos (GLSL3 cru: a chave do programa nao depende das luzes nem da cena, entao nunca recompila).
 *  Saida sempre em alfa pre-multiplicado: `pm(cor, a, cobre)`. cobre = 1 mistura normal, 0 aditivo puro; no meio a COR le bem em chao claro e escuro. */
const PREC = /* glsl */ `precision highp float; precision highp int;\n`;
const NOISE = /* glsl */ `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.13+7.1)*.3+vn(p*4.31+3.7)*.15; }
`;
const FRAG = PREC + NOISE + /* glsl */ `
out vec4 o;
float pw(float a,float b){ return pow(max(a,0.),b); }
vec4 pm(vec3 c,float a,float cover){ a=clamp(a,0.,1.); return vec4(min(c,vec3(7.))*a,a*cover); }
/** cor saturada que esquenta ate o branco no nucleo */
vec3 hot(vec3 c,float h){ float m=max(c.r,max(c.g,c.b)); return c*(1.+h*.8)+mix(vec3(1.),pow(clamp(c/max(m,.01),.001,1.),vec3(.4)),.45)*h*h*h*1.6; }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a,q=p-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-4),0.,1.)); }
/** letra inventada numa malha 3x3; uv 0..1 */
float glyph(vec2 uv,float s,float w){ if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 0.; float d=9.; vec2 a=vec2(.5,.12);
 for(int i=0;i<4;i++){ float r=floor(h11(s*7.3+float(i)*3.1)*9.); vec2 b=vec2(.2+.3*mod(r,3.),.12+.38*floor(r/3.)); d=min(d,seg(uv,a,b)); a=b; }
 d=min(d,seg(uv,vec2(.5,.12),vec2(.5,.88))); float aa=max(fwidth(uv.x),fwidth(uv.y)); return smoothstep(w+aa,w*.6,d); }
/** voronoi: x = distancia ate a borda da celula, y = id */
vec2 voro(vec2 p){ vec2 n=floor(p),f=p-n; float a=9.,b=9.,id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)),q=g+h22(n+g)-f; float d=length(q); if(d<a){ b=a; a=d; id=h21(n+g+3.7); } else b=min(b,d); } return vec2(b-a,id); }
mat2 rot(float a){ float s=sin(a),c=cos(a); return mat2(c,-s,s,c); }
`;
const VERT = PREC + /* glsl */ `
uniform mat4 projectionMatrix; uniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform float uT; uniform sampler2D uHt; uniform vec2 uWin;
#define HS ${'0.75'}
float hx(ivec2 i){ return texelFetch(uHt,i&127,0).r; }
/** altura do chao pela janela de relevo que segue o jogador; fora dela usa a altura-base */
float hAt(vec2 p,float fb){ vec2 g=p/HS,d=abs(g-uWin); if(max(d.x,d.y)>61.) return fb; vec2 b=floor(g),f=g-b; ivec2 i=ivec2(b); return mix(mix(hx(i),hx(i+ivec2(1,0)),f.x),mix(hx(i+ivec2(0,1)),hx(i+ivec2(1,1)),f.x),f.y); }
/** projeta puxando so a profundidade 'm' metros para a camera: nunca some dentro do chao */
vec4 proj(vec3 w,float m){ vec4 v=viewMatrix*vec4(w,1.),c=projectionMatrix*v; float L=length(v.xyz); vec4 q=projectionMatrix*vec4(v.xyz*(1.-min(m/L,.5)),1.); c.z=q.z/q.w*c.w; return c; }
const vec4 OFF=vec4(2.,2.,2.,1.);
`;

// ------------------------------------------------------------------ chao (decals e sinais)
export const GROUND_V = VERT + /* glsl */ `
in vec3 position; in vec4 aPos; in vec4 aDim; in vec4 aTime; in vec4 aCol; uniform vec2 uLift;
out vec2 vL; flat out vec4 vD; flat out vec4 vT; flat out vec4 vC;
void main(){ float t=uT-aTime.x; if(t<0.){ gl_Position=OFF; return; } vL=position.xy*aDim.xy; vD=aDim; vT=vec4(t,aTime.yzw); vC=aCol; float s=sin(aPos.w),c=cos(aPos.w);
 vec2 w=aPos.xz+vec2(c,-s)*vL.x+vec2(s,c)*vL.y; gl_Position=proj(vec3(w.x,hAt(w,aPos.y)+uLift.x,w.y),uLift.y); }`;

/** vT = idade, duracao, tipo, semente; vD = meia-largura, meio-comprimento, p0, p1; vC = cor, extra */
export const SIGNAL_F = FRAG + /* glsl */ `
in vec2 vL; flat in vec4 vD; flat in vec4 vT; flat in vec4 vC;
void main(){ int kind=int(vT.z+.5); float t=vT.x,dur=vT.y,k=t/dur; vec2 p=vL; float rr=length(p); vec3 c=vC.rgb;
 if(kind<4){ // aviso de golpe
  float e,g,sc; vec2 q=p; float ang=atan(p.x,p.y);
  if(kind==0){ e=vD.z-rr; g=rr/vD.z; sc=vD.z; } else if(kind==1){ e=min(vD.z-rr,(vD.w-abs(ang))*rr); g=rr/vD.z; sc=vD.z; }
  else if(kind==2){ q.y+=vD.z*.5; e=min(min(q.y,vD.z-q.y),vD.w*.5-abs(q.x)); g=q.y/vD.z; sc=vD.z; } else { e=min(vD.z-rr,rr-vD.w); sc=vD.z-vD.w; g=(rr-vD.w)/sc; }
  float aa=clamp(length(vec2(dFdx(rr),dFdy(rr)))+.004,.004,.08); if(kind==2) aa=clamp(fwidth(q.x)+.004,.004,.08);
  float ins=smoothstep(-aa,aa,e),app=smoothstep(0.,.12,t); if(e<-.5) discard;
  float bw=.055,b=smoothstep(bw+aa,bw-aa*.5,abs(e-bw)),halo=exp(-abs(e)*(e<0.?9.:2.6));
  float kk=min(k,1.),fill=smoothstep(kk+.012,kk-.012,g),front=exp(-abs(g-kk)*sc*7.)*step(k,1.);
  vec2 cl=floor(q/1.05),cu=fract(q/1.05); float on=step(.52,h21(cl+vT.w)),run=glyph((cu-.14)/.72,h21(cl+vT.w*3.),.045)*on*(.6+.4*sin(t*5.+h21(cl)*6.28));
  float gr=fbm(q*1.7+vec2(0.,-t*.5));
  float a=ins*(.24+fill*(.28+.14*gr)+halo*.2+max(run,0.)*(.3+.2*fill))+ (1.-ins)*halo*.35;
  vec3 col=c*(.72+.3*gr*fill+halo*.35)+(c+.12)*max(run,0.)*.9;
  float br=b*ins; a=max(a,br*.98); col=mix(col,hot(c,.55)+vec3(.35,.2,.06),br); a=max(a,front*ins*.85); col=mix(col,hot(c,.6)+vec3(.3,.16,.04),front*ins*.8);
  a*=app; if(k<1.) a*=.93+.07*sin(t*22.)*k; else { float f=1.-clamp((t-dur)/.2,0.,1.); col=mix(col,c*1.35+vec3(.3,.12,.04),f*ins); a=max(a,ins*(.4+.4*f))*f; }
  o=pm(col,a,.94); return; }
 if(kind==4){ // onda de choque; vD.z raio, vD.w largura relativa
  float e=1.-pw(1.-min(k,1.),3.),R=vD.z*e,w=max(.14,vD.z*vD.w*(.55+.6*e)); float ang=atan(p.x,p.y); vec2 di=p/max(rr,.01); float n=vn(di*2.6+vec2(vT.w*30.,vT.w*17.-t*2.))*.6+vn(vec2(ang*17.,rr*.7+vT.w))*.4;
  float d=R-rr+(n-.5)*w*.55; if(d<-.35||rr>vD.z*1.12) discard; float edge=smoothstep(-.05,.03,d)*smoothstep(w*.34,0.,d),tail=smoothstep(-.03,.03,d)*pw(clamp(1.-d/(w*2.2),0.,1.),1.8);
  float st=smoothstep(.25,.85,vn(vec2(ang*26.+vT.w*9.,rr*1.1-t*2.))); float f=pw(1.-k,1.15); float a=max(edge*.95,tail*(.25+.65*st))*smoothstep(0.,.25,f*1.6); a+=exp(-max(-d,0.)*12.)*.3*step(d,0.)*f; a*=smoothstep(.0,.35,f+.05);
  o=pm(hot(c,edge*.8*f+tail*.1),a,.88); return; }
 if(kind==5){ // brilho de contra-ataque
  float R=vD.z,pu=.5+.5*sin(t*11.),ang=atan(p.x,p.y),x=rr/R; float ed=smoothstep(.09,.0,abs(x-.9)),in2=smoothstep(.04,0.,abs(x-.74)),ray=pw(vn(vec2(ang*9.,t*2.5-x*3.)),2.);
  float con=fract(t*1.5),cz=smoothstep(.07,0.,abs(x-1.05*(1.-con)))*con; float a=(ed*.95+in2*.6+cz*.7+smoothstep(1.,.2,x)*.3*(.6+.4*pu)+ray*smoothstep(1.,.5,x)*.55)*step(x,1.05); a*=smoothstep(0.,.1,t)*smoothstep(0.,.15,dur-t);
  o=pm(hot(c,ed*(.45+.35*pu)+cz*.4),a,.75); return; }
 if(kind==6){ // mancha de luz
  float x=rr/vD.z,f=1.-k; float a=pw(max(0.,1.-x),1.7)*f; o=pm(hot(c,pw(max(0.,1.-x*2.),2.)*f),a*.9,.45); return; }
 // 7: cura / nivel: petalas e circulos subindo
 float x=rr/vD.z,ang=atan(p.x,p.y)+t*1.2,f=smoothstep(0.,.12,k)*smoothstep(1.,.6,k); float pet=smoothstep(.06,.0,abs(x-.55-.22*abs(sin(ang*4.)))),ri=smoothstep(.03,0.,abs(x-.93))+smoothstep(.02,0.,abs(x-.86))*.6; float gly=glyph(vec2((fract(ang*2.546)-.12)/.76,(x-.4)/.13),floor(ang*2.546)+20.,.07);
 float a=(pet*.8+ri+gly*.8+pw(max(0.,1.-x),1.5)*.45)*f*step(x,1.); o=pm(hot(c,(ri+pet)*.35),a,.65);
}`;

export const DECAL_F = FRAG + /* glsl */ `
in vec2 vL; flat in vec4 vD; flat in vec4 vT; flat in vec4 vC;
void main(){ int kind=int(vT.z+.5); float t=vT.x,dur=vT.y,k=t/dur,s=vT.w; vec2 q=vL/vD.z; float r=length(q),ang=atan(q.x,q.y); if(r>1.05) discard; vec3 c=vC.rgb;
 float in0=smoothstep(0.,.12,t),fo=smoothstep(1.,.72,k); float n=fbm(q*3.+s*17.),m=vD.z;
 if(kind==0){ // queimado com brasas
  float b=smoothstep(1.,.45,r+(n-.5)*.75)*in0; float ash=fbm(q*9.+s*5.); vec2 v=voro(q*4.5+s*9.); float em=smoothstep(.09,.0,v.x)*smoothstep(.95,.2,r+(n-.5)*.5)*exp(-t*1.3)*(.6+.4*sin(t*9.+v.y*20.)); float hotc=smoothstep(.55,0.,r)*exp(-t*3.);
  vec3 col=mix(vec3(.012,.009,.008),vec3(.07,.055,.05),ash*ash); col+=(c*2.2+vec3(1.,.3,.03))*(em*1.6+hotc*.8); o=pm(col,b*.86*fo,1.); return; }
 if(kind==1){ // gelo: placas, cristais e geada
  float sp=abs(fract(ang*1.75+s*3.+vn(vec2(floor(ang*1.75+s*3.),s))*.3)-.5)*2.,lim=.62+.36*(1.-sp)*(.6+.4*h11(floor(ang*1.75+s*3.)+s)); float gr=min(1.,t*7.+.2); float e=lim*gr-r; if(e<-.08) discard; vec2 v=voro(q*m*1.5+s*9.),v2=voro(q*m*3.4+s*5.);
  float ln=smoothstep(.07,.0,v.x),l2=smoothstep(.06,0.,v2.x)*.35,fc=.55+.45*v.y,bd=smoothstep(.07,.0,abs(e)); float tw=pw(h21(floor(q*m*9.)+s),40.)*(.5+.5*sin(t*6.+v.y*30.));
  vec3 col=mix(c*.42,c*.95+.12,fc)+vec3(.5,.75,.85)*(ln*.7+l2)+vec3(.7,.95,1.)*bd*.8+tw*3.; float a=smoothstep(-.02,.03,e)*(.62+.2*fc+.3*ln)*fo; o=pm(col,a,.95); return; }
 if(kind==2){ // rachadura com brilho interno
  float d=9.,gl=0.; for(int i=0;i<9;i++){ float fi=float(i),h=h11(fi*3.7+s*31.),a0=(fi+h*.8)*.698; float of=(vn(vec2(r*6.5,fi*9.+s*7.))-.5)*1.05*(.35+r)+(vn(vec2(r*19.,fi*5.+s))-.5)*.22; float da=abs(mod(ang-a0-of+3.14159,6.28318)-3.14159); float L=(.6+.4*h)*min(1.,t*9.+.15),w=.05*max(0.,1.-r/L)*(.7+.6*h); float x=da*max(r,.04)-w; if(r<L) d=min(d,x); }
  vec2 v=voro(q*5.5+s*9.); float cen=smoothstep(.42,.18,r+(n-.5)*.2); d=min(d,mix(9.,v.x*.16-.012,step(.01,cen)*step(r,.4))); float aa=fwidth(r)*1.2+.002; float ln=smoothstep(aa+.004,-.004,d),rim=smoothstep(.05,.0,d)*(1.-ln); float heat=exp(-t*1.1)*smoothstep(1.05,.1,r);
  float dust=smoothstep(.9,.1,r+(n-.5)*.6)*.32; float co=smoothstep(-.008,-.03,d); vec3 col=mix(vec3(.05,.035,.028),vec3(.02,.014,.012),ln); col=mix(col,hot(c,.15+.6*co*heat)*(1.+heat),ln*heat*(.55+.45*co)); float halo=exp(-max(d,0.)*20.)*heat*.65*smoothstep(1.,.5,r); float a=max(ln*.95,max(dust,rim*.35)); col=mix(col,c*1.3,halo*(1.-ln)); a=max(a,halo); o=pm(col,a*fo,.95); return; }
 if(kind==3){ // runa circular
  float op=smoothstep(0.,.3,t),a=0.; float aa=fwidth(r)*1.1+.001; 
#define RI(R,W) smoothstep((W)+aa,(W)-aa*.3,abs(r-(R)))
  float A=ang+t*.35,B=ang-t*.55; a+=RI(.965,.012)+RI(.905,.005)*.8+RI(.72,.007)+RI(.36,.009)+RI(.31,.004)*.7; 
  float N=18.,u=A*N/6.28318; a+=glyph(vec2((fract(u)-.12)/.76,(r-.745)/.14),floor(mod(u,N))+s*50.,.06)*1.1; float U2=B*8./6.28318; a+=glyph(vec2((fract(U2)-.2)/.6,(r-.115)/.17),floor(mod(U2,8.))+s*90.+30.,.07)*.8;
  vec2 p=rot(t*.55)*q; for(int j=0;j<2;j++){ float d=9.; for(int i=0;i<3;i++){ float b=float(i)*2.0944+float(j)*3.14159; vec2 x=.7*vec2(sin(b),cos(b)),y=.7*vec2(sin(b+2.0944),cos(b+2.0944)); d=min(d,seg(p,x,y)); a+=smoothstep(.055+aa,.055,length(p-x))*.7; } a+=smoothstep(.007+aa,.005,d)*.8; }
  float tk=step(.5,fract(A*36./6.28318))*RI(.935,.016)*.7; a+=tk; a=min(a,1.); float gw=pw(max(0.,1.-abs(r-.72)*2.2),2.)*.3+smoothstep(1.,0.,r)*.2; float pul=.85+.15*sin(t*4.); float rev=smoothstep(op*1.2,op*1.2-.15,r); 
  o=pm(hot(c,a*.38*pul),max(a*.95,gw)*rev*fo*step(r,1.),.72); return; }
 if(kind==4){ // sangue (vinho escuro e brilhante)
  float d=r+(n-.5)*.9; float b=smoothstep(.62,.55,d); vec2 g=floor(q*7.),f=fract(q*7.)-.5; float h=h21(g+s*9.); b=max(b,smoothstep(.36*h,.36*h-.1,length(f-(h22(g)-.5)*.3))*step(.55,h)*smoothstep(1.,.5,r)); float sh=smoothstep(.5,.75,fbm(q*6.+s*3.))*b; o=pm(c*(.5+.4*n)+vec3(.35,.22,.2)*sh*.35,b*.88*in0*fo,1.); return; }
 if(kind==5){ // veneno borbulhando
  float wv=fbm(q*3.4+vec2(t*.25,-t*.18)+s*7.); float e=.93-r+(vn(q/max(r,.01)*1.5+vec2(s*9.,s*5.+t*.4))-.5)*.28; float b=smoothstep(0.,.05,e*min(1.,t*6.)); vec2 g=q*m*1.6+s*5.,gi=floor(g),f=fract(g)-.5; float h=h21(gi),ph=fract(t*(.5+h*.6)+h*7.),R=.36*ph*step(.35,h); float D=length(f-(h22(gi)-.5)*.25),bu=smoothstep(.05,.0,abs(D-R))*step(.05,R)*(1.-ph)+smoothstep(R,R-.1,D)*.25*(1.-ph); float rim=smoothstep(.12,.0,abs(e-.04));
  vec3 col=c*mix(.25,1.,wv*wv*1.6)+c*bu*1.6+c*rim*.9+vec3(.4,.6,.06)*smoothstep(.62,.75,wv)*.3; o=pm(col,b*(.72+.2*rim)*fo,.95); return; }
 if(kind==6){ // agua com aneis
  float e=.95-r+(vn(q/max(r,.01)*1.7+s*9.)-.5)*.22,b=smoothstep(0.,.05,e*min(1.,t*7.)); vec2 v=voro(q*m*1.1+vec2(t*.35,t*.2)),v2=voro(q*m*1.4-vec2(t*.25,-t*.3)+4.); float ca=pw(1.-min(v.x,1.),13.)*.5+pw(1.-min(v2.x,1.),16.)*.5; float ri=smoothstep(.75,1.,sin(r*16.-t*9.))*(1.-r); float fo2=smoothstep(.1,.0,abs(e-.03)); o=pm(c*(.5+.4*n)+vec3(.45,.8,1.)*(ca*.5+ri*.4+fo2*.55),b*(.5+.35*ca+.4*fo2+.2*ri)*fo,.92); return; }
 // 7: fenda do Caos no chao
 float sw=ang*3.+log(r+.05)*4.+t*5.; float arm=smoothstep(.1,.9,.5+.5*sin(sw)+(n-.5)*.8); float op=smoothstep(0.,.18,t)*fo,L=.86*op+(vn(q/max(r,.01)*2.4+vec2(s*9.,t*2.))-.5)*.16; float in1=smoothstep(L,L-.05,r),rim=smoothstep(.09,.0,abs(r-L)); vec3 col=mix(vec3(.02,.004,.05),c*.9,arm*r*1.1); col=mix(col,hot(c,.55),rim); o=pm(col,max(in1*.94,rim*.95)*step(.03,op),.92);
}`;

// ------------------------------------------------------------------ particulas
export const PART_V = VERT + /* glsl */ `
in vec3 position; in vec4 aA; in vec4 aB; in vec4 aC; in vec4 aD; in vec4 aE;
out vec2 vU; out vec3 vC; out float vK; flat out float vS; flat out int vKind;
void main(){ float t=uT-aA.w,k=t/aB.w; if(t<0.||k>=1.){ gl_Position=OFF; return; } int kind=int(aD.w+.5); float d=max(aE.y,.01),E=(1.-exp(-d*t))/d; vec3 g=vec3(0.,-aE.x,0.),v=aB.xyz*exp(-d*t)+g*E; vec3 p=aA.xyz+aB.xyz*E+g*(t-E)/d; float s=aE.z,size=aC.w;
 if(kind==3){ p.xz+=vec2(sin(t*4.+s*40.),cos(t*3.3+s*70.))*.22*min(t*1.5,1.); } if(kind==4){ p.xz+=vec2(sin(t*3.+s*40.),cos(t*2.6+s*70.))*.5*min(t,1.); }
 if(aE.w>.5){ float fl=hAt(p.xz,-1e3)+size*.22; if(p.y<fl){ p.y=fl; v*=.12; } }
 vU=position.xy*2.; vK=k; vS=s; vKind=kind; vC=mix(aC.rgb,aD.rgb,smoothstep(.1,.9,k));
 float sc=1.,a=0.; vec2 q=position.xy; 
 if(kind==0) sc=1.-k*k*.6; else if(kind==1) sc=(.7+.5*min(1.,k*6.))*(1.-k*.55); else if(kind==2){ sc=mix(.65,1.75,1.-(1.-k)*(1.-k)); a=s*6.28+(s-.5)*k*2.2; } else if(kind==3) sc=(1.-k*.75)*(.85+.3*sin(t*17.+s*50.)); else if(kind==4||kind==5){ a=s*40.+t*(s-.5)*16.; sc=smoothstep(1.,.82,k); } else if(kind==6){ sc=mix(.55,1.1,1.-(1.-k)*(1.-k)*(1.-k)); a=s*6.28; } else if(kind==7) sc=mix(.2,1.,1.-pow(1.-k,3.)); else if(kind==8) sc=smoothstep(0.,.15,k)*(1.-k*.4);
 vec4 mv=viewMatrix*vec4(p,1.);
 float up=kind==0?1.45:kind==3?1.7:kind==1?1.4:kind==4?1.35:1.; size*=up; if(kind==0){ vec2 dv=(viewMatrix*vec4(v,0.)).xy; float L=length(dv); vec2 x=L>.05?dv/L:vec2(1.,0.); float len=size*.5+min(L*.06,size*9.),w=size*.42*sc; mv.xy+=x*(q.x-.3)*len*(1.-k*.4)+vec2(-x.y,x.x)*q.y*w; }
 else { float cs=cos(a),sn=sin(a); mv.xy+=mat2(cs,sn,-sn,cs)*q*size*sc; }
 if(kind==2) { vU=position.xy*2.; } gl_Position=projectionMatrix*mv; float zb=kind==2?size*.35:kind>=6?.8:.12; vec4 q2=projectionMatrix*vec4(mv.xyz*(1.-min(zb/length(mv.xyz),.5)),1.); gl_Position.z=q2.z/q2.w*gl_Position.w; }`;
export const PART_F = FRAG + /* glsl */ `
in vec2 vU; in vec3 vC; in float vK; flat in float vS; flat in int vKind;
void main(){ float r=length(vU),k=vK; vec3 c=vC;
 if(vKind==0){ float x=(vU.x+1.)*.5,w=max(x,.02),d=abs(vU.y)/w; float a=smoothstep(1.,.1,d)*smoothstep(1.,.86,x)*smoothstep(0.,.35,x); float co=smoothstep(.5,0.,d)*x; o=pm(hot(c,co*(1.-k*.7)),a*smoothstep(1.,.7,k),.6); return; }
 if(vKind==1){ float a=pw(max(0.,1.-r),1.8),co=smoothstep(.4,0.,r); o=pm(hot(c,co*(1.-k)*.9),a*smoothstep(1.,.45,k),.45); return; }
 if(vKind==2){ float n=fbm(vU*1.5+vec2(vS*37.,vS*11.-k*.9)); float a=smoothstep(1.,.2,r+(n-.5)*1.25); a*=smoothstep(k*1.02-.1,k*1.02+.3,n*.8+.42*(1.-r)); a*=smoothstep(0.,.06,k)*(1.-k*.35); float l=.72+.55*n+.22*vU.y; o=pm(c*l,a*.74,1.); return; }
 if(vKind==3){ float a=smoothstep(1.,.15,r),co=smoothstep(.55,.05,r); o=pm(hot(c,co*.65*(1.-k)),a*smoothstep(1.,.6,k),.55); return; }
 if(vKind==4){ vec2 p=vU; p.y*=1.+1.6*abs(sin(vS*20.+k*14.)); float h=.46*(1.-p.x*p.x); float e=h-abs(p.y); if(e<0.) discard; float ve=smoothstep(.05,.02,abs(p.y))*.35; float l=.7+.5*sin(vS*30.+k*14.)*sign(p.y)*.5+.25; o=pm(c*l*(1.-ve),smoothstep(0.,.08,e)*smoothstep(1.,.8,k),1.); return; }
 if(vKind==5){ float m=-9.,l=1.; for(int i=0;i<6;i++){ float b=float(i)*1.047+h11(float(i)+vS*77.)*.7; vec2 n=vec2(cos(b),sin(b)); float d=dot(vU,n)/(.5+.42*h11(float(i)*3.+vS*91.)); if(d>m){ m=d; l=.75+.5*dot(n,vec2(-.35,.85)); } } if(m>1.) discard; o=vec4(c*mix(1.05,l,smoothstep(.25,.6,m)),1.)*smoothstep(1.,.85,k); return; }
 if(vKind==6){ vec2 p=abs(vU); float x=.018/(p.x*p.y*9.+.018)*max(0.,1.-r); vec2 u=abs(rot(.785)*vU)*1.7; float y=.012/(u.x*u.y*9.+.012)*max(0.,1.-r*1.7); float co=pw(max(0.,1.-r*2.3),2.); float f=pw(1.-k,1.4); float a=(x*.95+y*.7+co)*f; o=pm(hot(c,min(1.,co*1.1+x*.5)*f),a,.62); return; }
 if(vKind==7){ float R=.9,w=.32*(1.-k)+.02,d=R-r; float a=smoothstep(-.03,.03,d)*smoothstep(w,0.,d)*(1.-k); o=pm(hot(c,a*.6),a*.9,.5); return; }
 vec2 p=abs(vU); float d=min(max(p.x-.62,p.y-.2),max(p.x-.2,p.y-.62)); float a=smoothstep(.06,-.04,d); a=max(a,exp(-max(d,0.)*7.)*.35*smoothstep(1.,.7,r)); o=pm(hot(c,smoothstep(0.,-.18,d)*.5),a*smoothstep(1.,.6,k),.75);
}`;

// ------------------------------------------------------------------ golpe de lamina
export const SLASH_V = VERT + /* glsl */ `
in vec3 position; in vec4 aPos; in vec4 aDim; in vec4 aTime; in vec4 aCol; // aDim = raio, arco, inclinacao, largura; aTime = nasc, dur, dir, semente
out vec2 vU; out float vK; flat out vec4 vT; flat out vec4 vC; out float vR;
void main(){ float t=uT-aTime.x; if(t<0.){ gl_Position=OFF; return; } float u=position.x,v=position.y,k=t/aTime.y; float a=aTime.z*(u-.5)*aDim.y, pr=pow(max(sin(3.14159*clamp(u*.94+.05,0.,1.)),0.),.55);
 float r=aDim.x*(.94+.1*min(k,1.3))*(1.-min(.8,aDim.w*2.1)*(1.-v)*pr); vec3 l=vec3(sin(a)*r,.05*aDim.x*sin(u*6.283+aTime.w*6.)*(.4+v),cos(a)*r); float c=cos(aDim.z),s=sin(aDim.z); l=vec3(l.x*c-l.y*s,l.x*s+l.y*c,l.z); c=cos(aPos.w); s=sin(aPos.w);
 vec3 w=aPos.xyz+vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c); w.y=max(w.y,hAt(w.xz,w.y-9.)+.12); vU=vec2(u,v); vK=k; vT=aTime; vC=aCol; vR=r; gl_Position=proj(w,.5); }`;
export const SLASH_F = FRAG + /* glsl */ `
in vec2 vU; in float vK; flat in vec4 vT; flat in vec4 vC; in float vR;
void main(){ float u=clamp(vU.x,0.,1.),v=clamp(vU.y,0.,1.),k=vK; float m=1.-min(k/.5,1.),h=(1.-m*m)*1.06,b=h-u; if(b<0.) discard; float L=vC.w; // comprimento do arco em metros
 float st=vn(vec2(vR*13.+vT.w*30.,u*L*.55-k*1.5))*.65+vn(vec2(vR*34.,u*L*1.1+vT.w*9.))*.35; float ds=fbm(vec2(u*L*1.5+k*2.,v*3.+vT.w*20.)); float die=smoothstep(.3,1.45,k)*1.15+b*.42*smoothstep(.05,.8,k);
 float keep=smoothstep(die-.18,die+.12,ds*.75+v*.3); float blade=smoothstep(.72,.96,v)*smoothstep(1.,.985,v),body=pw(v,1.7)*(.35+.75*st); float tip=exp(-b*9.)*step(k,.6); float fr=smoothstep(0.,.03,b);
 float a=(max(body*.8,blade)+tip*.4*v)*keep*fr*smoothstep(1.5,1.1,k); float heat=blade*smoothstep(.8,.93,v)*(1.-smoothstep(.5,1.4,k)*.75)+tip*.6*v+body*st*.18; o=pm(hot(vC.rgb,min(heat,.78)),a,.9); }`;

// ------------------------------------------------------------------ feixe, raio, vento, fenda, vulto
export const BEAM_V = VERT + /* glsl */ `
in vec3 position; in vec4 aA; in vec4 aB; in vec4 aTime; in vec4 aCol; // aA = a + largura, aB = b + tipo
out vec2 vU; flat out float vL; flat out vec4 vT; flat out vec3 vC; flat out float vW; flat out int vKind;
void main(){ float t=uT-aTime.x; if(t<0.||t>aTime.y){ gl_Position=OFF; return; } vec3 d=aB.xyz-aA.xyz; float L=max(length(d),.001); d/=L; vKind=int(aB.w+.5); vW=aA.w; float hw=vW*(vKind<2?3.2:1.),ex=vKind<2?hw:0.; vec3 vd=normalize(cameraPosition-(aA.xyz+aB.xyz)*.5),sd=cross(d,vd); sd/=max(length(sd),.05);
 float s=mix(-ex,L+ex,position.y); vec3 w=aA.xyz+d*s+sd*position.x*hw; vU=vec2(position.x*hw,s); vL=L; vT=vec4(t,aTime.yzw); vC=aCol.rgb; gl_Position=proj(w,vKind>=3?.5:.25); }`;
export const BEAM_F = FRAG + /* glsl */ `
in vec2 vU; flat in float vL; flat in vec4 vT; flat in vec3 vC; flat in float vW; flat in int vKind;
void main(){ float t=vT.x,k=t/vT.y,s=vT.z; vec3 c=vC; 
 if(vKind==0){ float w=vW*(1.-k*k*.85); float n=vn(vec2(vU.x/vW*2.+s*9.,vU.y*1.4-t*22.)); float d=length(vec2(vU.x,vU.y-clamp(vU.y,0.,vL))); float co=smoothstep(w*.62,w*.25,d),bd=smoothstep(w*(.95+.5*n),w*.4,d),ha=pw(max(0.,1.-d/(vW*3.2)),2.6); float f=smoothstep(1.,.55,k); o=pm(hot(c,co*.9+bd*.1),max(co,max(bd*(.65+.35*n),ha*.5))*f,.8); return; }
 if(vKind==1){ float w=vW*(1.-k*.4); float d=length(vec2(vU.x,vU.y-clamp(vU.y,0.,vL))); float co=smoothstep(w*.75,w*.3,d),ha=pw(max(0.,1.-d/(vW*3.2)),2.4); o=pm(hot(c,co),max(co,ha*.5)*(1.-k*k)*vT.w,.55); return; }
 float x=vU.x/vW,y=vU.y/vL; 
 if(vKind==2){ float h=1.-(1.-k)*(1.-k),q=y-h*1.15+.55; float a=smoothstep(0.,.45,q)*smoothstep(.62,.5,q)*(1.-k); a*=smoothstep(1.,.0,abs(x)/max(q*1.8,.05)); o=pm(hot(c,a*.35),a*.75,.5); return; }
 if(vKind==3){ float op=smoothstep(0.,.18,k)*smoothstep(1.,.66,k); float j=(vn(vec2(y*7.+s*9.,t*7.))-.5)*.5+(vn(vec2(y*19.,s*9.-t*5.))-.5)*.25; float le=pw(max(0.,sin(3.14159*pw(y,.8))),.75)*op*.52; float d=abs(x+j*.55)-le; float in1=smoothstep(.03,-.03,d),rim=exp(-abs(d)*13.),ha=exp(-max(d,0.)*4.5)*.45; float e=smoothstep(0.,.07,y)*smoothstep(1.,.88,y)*smoothstep(1.,.7,abs(x)); float sw=fbm(vec2(x*3.,y*5.+t*3.));
  vec3 col=mix(c*1.1,vec3(.015,.0,.04)+c*sw*sw*.9,in1); col=mix(col,hot(c,.75),rim); o=pm(col,max(in1*.95,max(rim,ha))*e*smoothstep(0.,.05,op),mix(.45,.95,in1)); return; }
 // 4: vulto da esquiva
 float px=x*.3,sm=(vn(vec2(y*11.,s*9.))-.5)*(.03+k*.16); px+=sm+(y-.4)*.12; float hw=y<.72?mix(.17,.115,smoothstep(0.,.5,y))+.05*smoothstep(.45,.7,y)*smoothstep(.76,.68,y):0.; float cl=smoothstep(hw+.02,hw-.09,abs(px))*smoothstep(0.,.14,y)*smoothstep(.76,.7,y); float hd=smoothstep(.085,.03,length(vec2(px,y-.81))); float n=fbm(vec2(px*4.+t*3.,y*8.+s*5.));
 float a=max(cl,hd)*smoothstep(k-.2,k+.25,n*.9+.1)*(1.-k)*.75; o=pm(hot(c,a*.3),a,.6);
}`;

// ------------------------------------------------------------------ colunas
export const PILLAR_V = VERT + /* glsl */ `
in vec3 position; in vec4 aPos; in vec4 aDim; in vec4 aTime; in vec4 aCol; // aPos = x y z r; aDim = h, tipo
out vec2 vU; out float vf; flat out vec4 vT; flat out vec4 vD; flat out vec4 vC;
void main(){ float t=uT-aTime.x; if(t<0.||t>aTime.y){ gl_Position=OFF; return; } float a=position.x*6.283185,v=position.y; float kd=aDim.y; vec3 n=vec3(sin(a),0.,cos(a)); float r=aPos.w*(kd<.5?1.+.35*pow(1.-v,8.):kd<1.5?1.-.25*v:1.+.35*v); vec3 w=vec3(aPos.x,0.,aPos.z)+n*r; float g=hAt(w.xz,aPos.y); w.y=mix(g-.05,aPos.y,min(v*3.,1.))+v*aDim.x;
 vec3 vd=cameraPosition-w; vd.y=0.; vf=abs(dot(n,normalize(vd))); vU=vec2(position.x,v); vT=vec4(t,aTime.yzw); vD=vec4(aPos.w,aDim.xyz); vC=aCol; gl_Position=proj(w,.3); }`;
export const PILLAR_F = FRAG + /* glsl */ `
in vec2 vU; in float vf; flat in vec4 vT; flat in vec4 vD; flat in vec4 vC;
void main(){ float t=vT.x,k=t/vT.y,v=clamp(vU.y,0.,1.),vF=clamp(vf,0.,1.),s=vT.z,y=v*vD.y; vec3 c=vC.rgb; float N=max(5.,floor(vD.x*14.)); 
 // ruido que fecha a volta: usa cos/sin
 float an=vU.x*6.28318; vec2 ci=vec2(sin(an),cos(an)); 
 if(vD.z<.5){ float st=vn(vec2(floor(vU.x*N*3.)+s*50.,y*.55-t*13.)); float st2=vn(ci*N*.5+vec2(s*9.,y*.9-t*9.)+y*.13); float rise=smoothstep(0.,.05,k*7.-v),f=smoothstep(1.,.5,k); float body=pw(vF,1.6+k*3.); float top=pw(1.-v,.8),bot=exp(-y*1.1);
  float core=pw(vF,7.); float a=(body*(.28+.6*st2*st2+.35*st*st)+core*.35+bot*.5*vF)*top*rise*f; float er=smoothstep(k*1.1-.35,k*1.1,st2+.25); o=pm(hot(c,core*(.4+.35*st)*(1.-k)+bot*.2*vF),a*er*.8,.72); return; }
 if(vD.z<1.5){ float n=vn(ci*3.+vec2(0.,y*1.4-t*4.)+s*9.),rim=pw(1.-vF,2.2); float a=(rim*.75+n*n*.5)*pw(1.-v,1.3)*smoothstep(0.,.12,t)*smoothstep(0.,.15,vT.y-t)*(.8+.2*sin(t*11.)); o=pm(hot(c,n*n*.35+rim*.2),a*.8,.4); return; }
 float q=fract(vU.x*2.+v*1.6-t*1.5+s); float rb=smoothstep(.16,.0,abs(q-.5)),li=smoothstep(.04,0.,abs(q-.5)); float a=(rb*.45+li)*smoothstep(0.,.06,v)*smoothstep(1.,.35,v)*smoothstep(0.,.15,k)*smoothstep(1.,.6,k); o=pm(hot(c,li*.7),a*(.45+.55*vF),.75);
}`;

// ------------------------------------------------------------------ rastro, orbe, arena
export const TRAIL_V = VERT + /* glsl */ `
in vec3 position; in vec3 aTan; in vec3 aS; in vec3 aCol; out vec3 vU; out vec3 vC; // aS = lado, idade 0..1, largura
void main(){ vec3 vd=normalize(cameraPosition-position),s=cross(aTan,vd); s/=max(length(s),.05); vU=vec3(aS.xy,aTan.x+position.x); vC=aCol; gl_Position=proj(position+s*aS.x*aS.z*(1.-aS.y*.75),.2); }`;
export const TRAIL_F = FRAG + /* glsl */ `
in vec3 vU; in vec3 vC; void main(){ float d=abs(vU.x),k=vU.y; float a=smoothstep(1.,.25,d)*pw(1.-k,1.3),co=smoothstep(.5,.0,d)*(1.-k); float n=vn(vec2(vU.x*2.5,k*9.)); a*=mix(1.,smoothstep(k-.3,k+.25,n+.2),.8); o=pm(hot(vC,co*.75),a*.9,.6); }`;
export const ORB_V = VERT + /* glsl */ `
in vec3 position; in vec4 aPos; in vec4 aCol; out vec2 vU; flat out vec4 vC;
void main(){ vU=position.xy*2.; vC=aCol; vec4 mv=viewMatrix*vec4(aPos.xyz,1.); float R=aPos.w*3.; mv.xyz*=1.-min(aPos.w*1.2/length(mv.xyz),.3); mv.xy+=position.xy*2.*R; gl_Position=projectionMatrix*mv; }`;
export const ORB_F = FRAG + /* glsl */ `
in vec2 vU; flat in vec4 vC; uniform float uT; void main(){ float r=length(vU)*3.,s=vC.w; float a0=atan(vU.y,vU.x); float n=fbm(vec2(a0*1.6+s*9.+uT*5.,r*1.5-uT*7.)); float w=fbm(rot(uT*3.+s*6.)*vU*4.+vec2(s*7.,uT*2.)); float ball=smoothstep(1.08,.92,r+(n-.5)*.25),core=smoothstep(.8,.15,r+(w-.5)*.7),ha=pw(max(0.,1.-r/3.),2.4),fl=smoothstep(1.9,.9,r+(n-.5)*1.5);
 float rim=smoothstep(.45,1.,r)*ball; o=pm(hot(vC.rgb,core*1.+rim*.18),max(ball,max(fl*.6,ha*.55)),mix(.4,.85,ball)); }`;
export const ARENA_V = VERT + /* glsl */ `
in vec3 position; uniform vec4 uAr; uniform float uH; out vec2 vU; out float vN; // position = volta, altura(-1 chao..1), -
void main(){ float a=position.x*6.283185,v=position.y,r=uAr.w+min(v,0.)*1.3; vec3 n=vec3(sin(a),0.,cos(a)); vec3 w=vec3(uAr.x,0.,uAr.z)+n*r; w.y=hAt(w.xz,uAr.y)+.08+max(v,0.)*uH; vU=vec2(position.x,v); vec3 cd=cameraPosition-uAr.xyz; vN=dot(n.xz,normalize(cd.xz)); gl_Position=proj(w,v<=0.?.35:.1); }`;
export const ARENA_F = FRAG + /* glsl */ `
in vec2 vU; in float vN; uniform float uT; uniform float uOn; uniform vec4 uAr; uniform vec3 uC;
void main(){ float circ=uAr.w*6.28318,x=vU.x*circ,v=clamp(vU.y,-1.,1.); float near=mix(1.,.42,smoothstep(.2,.9,vN)); 
 if(v<0.){ float g=1.+v; float n=vn(vec2(x*1.3,uT*1.5)); float a=pw(g,2.5)*(.45+.35*n); o=pm(hot(uC,pw(g,14.)*.6),max(a,pw(g,14.))*uOn,.6); return; }
 float nx=floor(circ/1.15),u=vU.x*nx+uT*.35,id=mod(floor(u),nx); float gl=glyph(vec2((fract(u)-.12)/.76,(v-.24)/.36),id+3.,.055)*(.55+.45*sin(uT*2.+id*1.7)); float l1=smoothstep(.018,.0,abs(v-.16))+smoothstep(.018,.0,abs(v-.68))*.7;
 float n=fbm(vec2(x*.8,v*3.-uT*1.6)),fl=pw(n,2.2)*(1.-v),bot=exp(-v*13.); float top=smoothstep(1.,.55,v); float open=smoothstep(v-.1,v+.1,uOn*1.2);
 float a=(.13+fl*.75+bot*.9+gl*.85+l1*.5)*top*near*open; o=pm(hot(uC,bot*.55+gl*.35+l1*.2),a,.5); }`;
