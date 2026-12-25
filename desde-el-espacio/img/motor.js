// La Tierra de noche en el navegador, con la misma cámara y la misma luz que orbita.py (la que pinta la lámina de imprenta).
const R = 6371, rad = Math.PI / 180, { sin, cos, tan, atan, atan2, asin, acos, sqrt, abs, max, min, exp, log, hypot, PI } = Math
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], por = (a, k) => [a[0] * k, a[1] * k, a[2] * k], entre = (x, a, b) => max(a, min(b, x))
export const ecef = (la, lo, h = 0) => { const r = (R + h) / R; la *= rad; lo *= rad; return [r * cos(la) * cos(lo), r * cos(la) * sin(lo), r * sin(la)] }   // en radios de la Tierra
const llano = (v) => [asin(entre(v[2] / hypot(...v), -1, 1)) / rad, atan2(v[1], v[0]) / rad]
export const km = (a, b) => acos(entre(dot(ecef(...a), ecef(...b)), -1, 1)) * R
export function camara(E, prop = 4 / 3) {   // E: mira [lat, lon], rumbo, altura km, atras km, fov, horizonte
  const p = ecef(...E.mira), [la, lo] = E.mira.map((x) => x * rad), az = E.rumbo * rad, d = E.atras / R, N = [-sin(la) * cos(lo), -sin(la) * sin(lo), cos(la)], Es = [-sin(lo), cos(lo), 0], g = por(mas(por(N, cos(az)), Es, sin(az)), -1), q = mas(por(p, cos(d)), g, sin(d)), r = (R + E.altura) / R, ad = uni(mas(p, q, -dot(p, q)))
  const f = .5 / tan(E.fov * rad / 2), dh = .5 - E.horizonte, pit = acos(1 / r) + atan(dh / f), fw = mas(por(ad, cos(pit)), q, -sin(pit)), rt = uni(cruz(ad, q)), uv = cruz(rt, fw)
  return { pos: por(q, r), up: q, fw, rt, uv, f, prop, r }   // f en alturas de imagen; x de 0 a 1 en anchos, y en alturas
}
export function proy(C, P) { const v = mas(P, C.pos, -1), z = dot(v, C.fw); return [.5 + C.f * dot(v, C.rt) / z * C.prop, .5 - C.f * dot(v, C.uv) / z, z] }
export function visible(C, P) { const v = mas(P, C.pos, -1), L = hypot(...v), d = por(v, 1 / L), b = dot(d, C.pos), D = b * b - (dot(C.pos, C.pos) - 1); return D < 0 || b > 0 || (-b - sqrt(D)) > L - .001 }
export function arco(a, b, alto = .12, n = 160) { const A = ecef(...a), B = ecef(...b), w = acos(entre(dot(A, B), -1, 1)) || 1e-6, s = [], D = w * R; for (let i = 0; i <= n; i++) { const t = i / n, p = mas(por(A, sin((1 - t) * w) / sin(w)), B, sin(t * w) / sin(w)); s.push(por(p, (R + 4 + 4 * alto * D / (1 + D / 6500) * t * (1 - t)) / R)) } return s }
const rumboA = (a, b) => { const [la1, lo1, la2, lo2] = [...a, ...b].map((x) => x * rad), d = lo2 - lo1; return atan2(sin(d) * cos(la2), cos(la1) * sin(la2) - sin(la1) * cos(la2) * cos(d)) / rad }
function nelder(f, x0, it = 700) {   // Nelder-Mead de toda la vida
  const n = x0.length; let S = [x0, ...x0.map((v, i) => x0.map((w, j) => i === j ? (w ? w * 1.05 : .00025) : w))].map((x) => [f(x), x])
  for (let k = 0; k < it; k++) {
    S.sort((a, b) => a[0] - b[0]); if (abs(S[n][0] - S[0][0]) < 1e-6 && max(...S[n][1].map((v, i) => abs(v - S[0][1][i]))) < 1e-4) break
    const c = x0.map((_, i) => S.slice(0, n).reduce((s, q) => s + q[1][i], 0) / n), pt = (k) => { const x = c.map((v, i) => v + k * (v - S[n][1][i])); return [f(x), x] }, r = pt(1)
    if (r[0] < S[0][0]) { const e = pt(2); S[n] = e[0] < r[0] ? e : r } else if (r[0] < S[n - 1][0]) S[n] = r
    else { const q = r[0] < S[n][0] ? pt(.5) : pt(-.5); if (q[0] < min(r[0], S[n][0])) S[n] = q; else for (let i = 1; i <= n; i++) { const x = S[i][1].map((v, j) => S[0][1][j] + .5 * (v - S[0][1][j])); S[i] = [f(x), x] } }
  }
  return S.sort((a, b) => a[0] - b[0])[0]
}
export function encuadra(P, tramos, o = {}) {   // P: [[lat, lon]…]; tramos: [[i, j]…]
  const V = P.map((p) => ecef(...p)), m = uni([0, 1, 2].map((i) => max(...V.map((v) => v[i])) + min(...V.map((v) => v[i])))), mira = llano(m); let D = 0; for (const x of V) for (const y of V) D = max(D, acos(entre(dot(x, y), -1, 1)) * R)
  const lejos = D > 5200, bx = lejos ? [.10, .90, .36, .80] : [.16, .84, .40, .76], alto = o.arco ?? .12, E = { fov: 58, horizonte: .27, mira, rumbo: 0 }, pts = P.map((p) => ecef(...p, 4)); for (const [i, j] of tramos) pts.push(...arco(P[i], P[j], alto, 23))
  let r0 = P.length > 1 ? rumboA(P[0], P[P.length - 1]) : 0; if (abs(r0) > 90) r0 -= 180 * Math.sign(r0)
  const cam = (v, r) => { const h = exp(v[0]); return { ...E, rumbo: r, altura: h, atras: v[1] * R * acos(R / (R + h)), mira: [v[2], v[3]] } }, meta = log((lejos ? 1.6 : .60) * D + 60), coste = (v, r) => {
    if (!(v[0] > log(260) && v[0] < log(24000) && v[1] > .05 && v[1] < .93 && abs(v[2]) < 84)) return 1e6 + abs(v[0]) + abs(v[1])
    const C = camara(cam(v, r)); let fu = 0, oc = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) { const [x, y, z] = proy(C, p); if (!(z > 0)) return 1e5; fu += max(0, bx[0] - x) + max(0, x - bx[1]) + max(0, bx[2] - y) + max(0, y - bx[3]); if (!visible(C, p)) oc++; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) }
    return 60 * fu + 3 * oc + 6 * ((x0 + x1) / 2 - (bx[0] + bx[1]) / 2) ** 2 + 7 * (y1 - bx[3]) ** 2 + 7 * (y0 - bx[2]) ** 2 + .30 * (v[0] - meta) ** 2
  }
  let mejor = null; for (const [g, s] of lejos ? [[0, 0], [0, 14], [0, -14]] : D < 1 ? [[0, 0]] : [[.5, 0], [.8, 0], [.8, -25], [.8, 25]]) {
    const r = entre(r0 * g + s, -75, 75); for (const h0 of lejos ? [1.4 * D, 2 * D] : [.45 * D + 80, .9 * D + 120]) for (const q of [.45, .7]) {
      const [c, v] = nelder((v) => coste(v, r), [log(entre(h0, 300, 21000)), q, ...mira]), C = camara(cam(v, r)), a = proy(C, pts[0]), b = proy(C, pts[P.length - 1]); let inc = abs(atan2((b[0] - a[0]) / 1, -(b[1] - a[1]) * 4 / 3) / rad); inc = min(inc, 180 - inc); const pen = P.length > 1 ? .004 * abs(inc - 34) : 0
      if (!mejor || c + pen < mejor[0]) mejor = [c + pen, v, r]
    }
  }
  return { ...cam(mejor[1], mejor[2]), D }
}
const jd = (t) => t / 864e5 + 2440587.5
export const gmst = (t) => { const j = jd(t), T = (j - 2451545) / 36525; return (((280.46061837 + 360.98564736629 * (j - 2451545) + .000387933 * T * T) % 360) + 360) % 360 }
export function sol(t) { const n = jd(t) - 2451545, L = (280.460 + .9856474 * n) % 360 * rad, g = (357.528 + .9856003 * n) % 360 * rad, l = L + 1.915 * rad * sin(g) + .02 * rad * sin(2 * g), e = (23.439 - 4e-7 * n) * rad, ra = atan2(cos(e) * sin(l), cos(l)), de = asin(sin(e) * sin(l)), lo = ra - gmst(t) * rad; return [cos(de) * cos(lo), cos(de) * sin(lo), sin(de)] }
export function hora(fecha, E) {   // la hora de esa noche con el último resplandor detrás del horizonte que se ve
  const C = camara(E), d0 = Date.parse(fecha + 'T12:00:00Z') - E.mira[1] / 15 * 36e5, m = ecef(...E.mira), hz = []; for (let i = 0; i < 9; i++) { const x = i / 8 - .5, d = uni(mas(mas(C.fw, C.rt, x / C.prop / C.f), C.uv, (.5 - E.horizonte) / C.f)); hz.push(uni(mas(C.pos, d, -dot(d, C.pos)))) }
  let b = null; for (let k = 0; k < 144; k++) { const t = d0 + k * 6e5, S = sol(t); if (asin(entre(-dot(m, S), -1, 1)) / rad < 11) continue; const dep = hz.map((h) => asin(entre(-dot(h, S), -1, 1)) / rad), mi = min(...dep), q = abs(mi - 3.2) + (mi < 1 ? 6 : 0) + .02 * abs(dep.indexOf(mi) - 4); if (!b || q < b[0]) b = [q, t] }
  return b ? b[1] : d0 + 36e5 * 12
}
const VQ = `#version 300 es
in vec2 a; out vec2 q; void main(){ q=a; gl_Position=vec4(a,0.,1.); }`, CAB = `#version 300 es
precision highp float; precision highp int; out vec4 o; `, CIELO = CAB + `in vec2 q; uniform vec3 pos,fw,rt,up,S,luna; uniform float f,prop,alt,mundo,H; uniform sampler2D T; const float R=6371.; const float PI=3.14159265;
uniform highp sampler2DArray A; uniform vec4 uR[6]; uniform float uV[6];
vec4 tx(vec2 u,float l){ return textureLod(T,u,clamp(l,0.,9.)); }
int cual(vec2 u){ for(int i=0;i<6;i++) if(uV[i]>0.&&u.x>=uR[i].x&&u.x<uR[i].z&&u.y>=uR[i].y&&u.y<uR[i].w) return i; return -1; }
vec4 ty(vec2 u,float l,int i){ vec4 w=tx(u,l); if(i<0) return w; float m=l+log2(34560./mundo); return mix(w,textureLod(A,vec3((u-uR[i].xy)/(uR[i].zw-uR[i].xy),float(i)),clamp(m,0.,8.)),uV[i]); }
void main(){ vec3 d=normalize(fw+q.x*.5/prop/f*rt+q.y*.5/f*up); float b=dot(d,pos), c=dot(pos,pos)-1., D=b*b-c, res=1./(f*H); vec3 im;
 vec3 pt=normalize(pos-d*b); float dep=max(degrees(asin(clamp(-dot(pt,S),-1.,1.))),.6), va=exp(-pow(dep/8.5,1.7));
 if(D>0.&&b<0.){ float t=-b-sqrt(D); vec3 P=pos+d*t; vec2 u=vec2(atan(P.y,P.x)/(2.*PI)+.5,.5-asin(clamp(P.z,-1.,1.))/PI); float inc=max(.05,-dot(d,P)), pie=t*res*R, tk=40030./mundo, l=log2(max(pie/sqrt(inc)/tk,.001)); float Z=t*R, tr=exp(-pow(min(Z/(alt*9.),3.),1.6));
  int ti=cual(u); vec4 s=ty(u,l,ti); float lum=s.r*s.r*.62, agua=1.-smoothstep(.0006,.004,lum), nu=pow(ty(u,l+.3,ti).b,1.25), g0=pow(s.g,2.)/1.6, g1=pow(tx(u,max(l,0.)+3.).g,2.)/1.6, g2=pow(tx(u,max(l,0.)+4.6).g,2.)/1.6;
  vec3 h=normalize(luna-d); float gl=exp(-pow(acos(clamp(dot(h,P),0.,1.))/radians(17.),2.))*.013;
  im=mix(pow(lum,1.12)*vec3(.42,.60,1.12)*.34,vec3(.0016,.0040,.0125)+gl*vec3(.62,.80,1.),agua);
  float n=pow(nu,.8)*.80*pow(tr,.35); im*=1.-n; im+=pow(nu,1.55)*.052*(.55+.45*tr)*vec3(.58,.76,1.14);
  float nuc=g0*TEXL*tr; nuc=nuc/(1.+nuc*.55); float k=clamp(nuc*.62,0.,1.); im+=nuc*mix(vec3(1.,.47,.15),vec3(1.,.74,.42),k)*(1.-n*.88)*LUZ; im+=(g0*.35+g1*.75+g2*.55)*tr*vec3(1.,.43,.14)*.42*LUZ;
  float gz=clamp(Z/(sqrt((R+alt)*(R+alt)-R*R)),0.,1.); im=im*(1.-.60*pow(gz,7.))+pow(gz,8.)*vec3(.020,.040,.105)*(.5+.9*va)+pow(gz,60.)*va*.55*vec3(1.,.42,.14);
 } else { float ht=max((sqrt(max(dot(pos,pos)-b*b,0.))-1.)*R,0.)/2.1, som=R*(1./cos(radians(min(dep,40.)))-1.), ls=1./(1.+exp(clamp((som*.42-ht)/5.5,-30.,30.)))*va; im=vec3(0.);
  im+=exp(-ht/5.)*ls*3.2*vec3(1.,.30,.07)+exp(-ht/10.5)*ls*1.7*vec3(1.,.50,.17)+exp(-ht/17.)*ls*.42*vec3(.80,.70,.62)+exp(-ht/30.)*ls*.60*vec3(.12,.30,.95)+exp(-ht/64.)*ls*.30*vec3(.035,.085,.40);
  im+=(exp(-ht/13.)*.055+exp(-ht/42.)*.0165)*vec3(.34,.58,1.)+(exp(-pow((ht-88.)/3.6,2.))*.017+exp(-abs(ht-60.)/45.)*.0028)*vec3(.50,.98,.42); }
 o=vec4(im,1.); }`, PV = `#version 300 es
precision highp float; layout(location=0) in vec3 a; uniform vec3 pos,fw,rt,up; uniform float f,prop,H,k,alt; uniform sampler2D T; uniform vec4 uR[6]; uniform float uV[6]; out float e; out float w; const float PI=3.14159265;
void main(){ float lo=(a.x/65536.-.5)*2.*PI, la=(.5-a.y/65536.)*PI; vec3 P=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); vec3 v=P-pos; float z=dot(v,fw); if(dot(P,pos)<1.0005||z<=0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; }
 gl_Position=vec4(2.*f*prop*dot(v,rt)/z,2.*f*dot(v,up)/z,0.,1.); float d=length(v)*6371., pie=d/(f*H), tr=exp(-pow(min(d/(alt*9.),3.),1.6)); float nu=pow(textureLod(T,vec2(a.x/65536.,a.y/65536.),1.).b,1.25); float b=a.z/255.; e=PTS*(.25+b*b*1.6)/(pie*pie)*tr*(1.-.82*pow(nu,.8)); vec2 u=a.xy/65536.; for(int i=0;i<6;i++) if(u.x>=uR[i].x&&u.x<uR[i].z&&u.y>=uR[i].y&&u.y<uR[i].w) e*=1.-PTEJ*uV[i]; w=b; float s=max(1.,k); e/=s; gl_PointSize=ceil(3.6*s); }`, PF = CAB + `in float e; in float w; void main(){ vec2 p=(gl_PointCoord-.5)*3.6; float g=exp(-dot(p,p)/(2.*.34)); float n=e*g; n=n/(1.+n*.22); float c=clamp(n*.55,0.,1.); o=vec4(n*mix(vec3(1.,.47,.15),vec3(1.,.76,.46),c)*LUZ,1.); }`, EV = `#version 300 es
precision highp float; layout(location=0) in vec4 a; uniform vec3 fw,rt,up,pos; uniform float f,prop,k,giro; out vec3 c; void main(){ float ra=a.x/65536.*6.2831853-giro, de=(a.y/65535.*180.-90.)*.01745329; vec3 v=vec3(cos(de)*cos(ra),cos(de)*sin(ra),sin(de)); float z=dot(v,fw), b=dot(v,pos); float ht=b<0.?(sqrt(max(dot(pos,pos)-b*b,0.))-1.)*6371.:999.; if(z<.05||ht<28.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; }
 gl_Position=vec4(2.*f*prop*dot(v,rt)/z,2.*f*dot(v,up)/z,0.,1.); float m=a.z/255.*8.-1.6, bv=clamp((a.w/255.*2.4-.3)/1.4,0.,1.); c=mix(vec3(.80,.89,1.),vec3(1.,.80,.58),bv)*min(pow(10.,-.4*(m-2.2)),9.)*clamp((ht-28.)/70.,0.,1.)*1.1; gl_PointSize=ceil(4.4*max(1.,k)); }`, EF = CAB + `in vec3 c; void main(){ vec2 p=(gl_PointCoord-.5)*4.4; o=vec4(c*exp(-dot(p,p)/(2.*.40)),1.); }`, HV = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec2 l; uniform vec2 tam; uniform float an; out vec2 p; flat out vec4 g; flat out vec2 q; void main(){ vec2 A=b.xy*tam,B=b.zw*tam, d=B-A; float L=max(length(d),.001); d/=L; vec2 n=vec2(-d.y,d.x); p=mix(A,B,a.x*.5+.5)+d*a.x*an+n*a.y*an; g=vec4(A,B); q=l; gl_Position=vec4(p.x/tam.x*2.-1.,1.-p.y/tam.y*2.,0.,1.); }`, HF = CAB + `in vec2 p; flat in vec4 g; flat in vec2 q; uniform float k; void main(){ vec2 d=g.zw-g.xy; float t=clamp(dot(p-g.xy,d)/max(dot(d,d),1e-6),0.,1.), v=exp(-distance(p,g.xy+d*t)/(14.*k)), s=mix(q.x,q.y,t); o=vec4(v,v*(.72+.28*pow(cos(6.2831853*s),2.)),0.,1.); }`, LF = CAB + `in vec2 q; uniform sampler2D I; uniform float k; float G(float d,float q){ return exp(-d*d/(2.*q*q))/(2.5066*q); }
void main(){ vec2 v=texture(I,q*.5+.5).rg; if(v.r<.004) discard; float d=-log(v.r)*14.*k, g=max(.62,.95*k); vec3 c=G(d,g)*g/.95*2.6*vec3(1.,.88,.66)+(G(d,2.2*k)*2.4+G(d,7.*k)*2.4+G(d,24.*k)*2.6)*k*vec3(1.,.60,.21); o=vec4(c*v.g/v.r*smoothstep(.004,.02,v.r),1.); }`, NV = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform vec2 c,px; uniform float t; out vec2 p; void main(){ p=a*t; vec2 q=c+a*t*px; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`, NF = CAB + `in vec2 p; uniform float k,m,v; float G(float d,float q){ return exp(-d*d/(2.*q*q))/(6.2831853*q*q); }
void main(){ float d=length(p); if(m>.5){ o=vec4(vec3(1.-.62*v*exp(-d*d/(2.*17.*17.*k*k))),1.); return; } float e=60.*k*k*v; o=vec4(e*(G(d,2.3*k)*1.6*vec3(1.,.88,.66)+(G(d,4.6*k)*3.+G(d,11.2*k)*4.2+G(d,30.*k)*4.)*vec3(1.,.60,.21)),1.); }`, FF = CAB + `in vec2 q; uniform sampler2D I; uniform float s; float az(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 c=max(texture(I,q*.5+.5).rgb,0.)*s; c*=1.-.20*min(q.x*q.x+q.y*q.y*.8,2.)/1.6; c=pow(1.-exp(-c*2.),vec3(1./2.2)); float l=dot(c,vec3(.333)); c=l+(c-l)*1.08; c+=(az(gl_FragCoord.xy)-.5)*.014; o=vec4(c,1.); }`
export class Tierra {
  constructor(lienzo) {
    this.c = lienzo; const g = this.g = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!g) throw new Error('sin webgl2')
    this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); this.LUZ = '1.27'; const def = (s) => s.replaceAll('LUZ', this.LUZ).replaceAll('PTS', '1.15').replaceAll('TEXL', '1.35').replaceAll('PTEJ', '.72')
    const pr = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, def(s)); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h) } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n) } return { p, u } }
    this.P = { cielo: pr(VQ, CIELO), pt: pr(PV, PF), es: pr(EV, EF), hi: pr(HV, HF), lu: pr(VQ, LF), nu: pr(NV, NF), fin: pr(VQ, FF) }
    const q = new Float32Array([-1, -1, 3, -1, -1, 3]), q4 = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]); this.va = {}; const vao = (n, d, si) => { const v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, si, g.FLOAT, false, 0, 0); this.va[n] = v }
    vao('q', q, 2); vao('q4', q4, 2); this.vh = g.createVertexArray(); this.bh = g.createBuffer(); g.bindVertexArray(this.vh); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, q4, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); this.tam()
  }
  tam() {
    const g = this.g, W = this.c.width, H = this.c.height; if (this.W === W && this.H === H) return; this.W = W; this.H = H; if (this.fb) { g.deleteFramebuffer(this.fb); g.deleteTexture(this.ft); g.deleteFramebuffer(this.fh); g.deleteTexture(this.th) }
    this.th = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.th); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, a, g.LINEAR); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); this.fh = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fh); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.th, 0)
    this.ft = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.ft); g.texImage2D(g.TEXTURE_2D, 0, this.hdr ? g.RGBA16F : g.RGBA8, W, H, 0, g.RGBA, this.hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b)
    this.fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.ft, 0); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE && this.hdr) { this.hdr = false; this.W = 0; this.tam() }
  }
  mundo(img) { const g = this.g; if (this.t) g.deleteTexture(this.t); this.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); this.mw = img.width }
  tejas() {   // seis huecos de 1440 × 960; se llenan de uno en uno (teja) y se cierran (tejasListas). vt: cuánto se ven, de 0 a 1
    const g = this.g; if (this.at) return; this.at = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.at); g.texStorage3D(g.TEXTURE_2D_ARRAY, 9, g.RGB8, 1440, 960, 6)
    for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D_ARRAY, a, b); this.uR = new Float32Array(24); this.nt = 0; this.vt = 0
  }
  teja(i, img, rect) { const g = this.g; g.bindTexture(g.TEXTURE_2D_ARRAY, this.at); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, 1440, 960, 1, g.RGB, g.UNSIGNED_BYTE, img); this.uR.set(rect, i * 4) }
  tejasListas(n) { const g = this.g; g.bindTexture(g.TEXTURE_2D_ARRAY, this.at); g.generateMipmap(g.TEXTURE_2D_ARRAY); this.nt = n }
  luces(buf) {
    const g = this.g, h = new DataView(buf), nc = h.getUint32(0, true), n = h.getUint32(4, true), id = new Uint16Array(buf, 8, nc), cu = new Uint16Array(buf, 8 + 2 * nc, nc), b = new Uint8Array(buf, 8 + 4 * nc), A = new Uint16Array(n * 4); let i = 0; for (let c = 0; c < nc; c++) { const x = (id[c] & 255) << 8, y = (id[c] >> 8) << 8; for (let j = 0; j < cu[c]; j++, i++) { A[i * 4] = x | b[i]; A[i * 4 + 1] = y | b[n + i]; A[i * 4 + 2] = b[2 * n + i] } }
    this.vl = g.createVertexArray(); g.bindVertexArray(this.vl); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, A, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.UNSIGNED_SHORT, false, 8, 0); this.nl = n
  }
  estrellas(buf) { const g = this.g, n = buf.byteLength / 6, ra = new Uint16Array(buf, 0, n), de = new Uint16Array(buf, 2 * n, n), m = new Uint8Array(buf, 4 * n, n), c = new Uint8Array(buf, 5 * n, n), A = new Uint16Array(n * 4); for (let i = 0; i < n; i++) A.set([ra[i], de[i], m[i], c[i]], i * 4); this.ve = g.createVertexArray(); g.bindVertexArray(this.ve); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, A, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.UNSIGNED_SHORT, false, 0, 0); this.ne = n }
  pinta(E, t, hilos = [], nudos = []) {   // hilos: [{puntos: [ecef…], fin: 0-1}] · nudos: [{p: ecef, v: 0-1}]
    this.tam(); const g = this.g, { W, H } = this, C = camara(E, H / W), k = W / 900, S = sol(t), n = uni(mas([0, 0, 1], C.up, -C.up[2])), e = cruz(n, C.up), luna = uni(mas(por(mas(por(n, cos(330 * rad)), e, sin(330 * rad)), cos(38 * rad)), C.up, sin(38 * rad))), esc = this.hdr ? 1 : .25
    const usa = (P, extra = {}) => { g.useProgram(P.p); const u = { pos: C.pos, fw: C.fw, rt: C.rt, up: C.uv, S, luna, f: C.f, prop: C.prop, alt: E.altura, mundo: this.mw, H, k, 'uR[0]': this.uR || new Float32Array(24), 'uV[0]': new Float32Array(6).map((_, i) => i < (this.nt || 0) ? this.vt : 0), ...extra }; for (const q in u) if (P.u[q]) { const v = u[q]; if (typeof v === 'number') g.uniform1f(P.u[q], v); else if (q === 'uR[0]') g.uniform4fv(P.u[q], v); else if (q === 'uV[0]') g.uniform1fv(P.u[q], v); else if (v.length === 3) g.uniform3fv(P.u[q], v); else g.uniform2fv(P.u[q], v) } }
    g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, W, H); g.disable(g.BLEND); g.activeTexture(g.TEXTURE0); if (!this.t) { g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); return C } this.tejas(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D_ARRAY, this.at); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.t)
    usa(this.P.cielo); g.uniform1i(this.P.cielo.u.T, 0); g.uniform1i(this.P.cielo.u.A, 1); g.bindVertexArray(this.va.q); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE)
    if (this.vl) { usa(this.P.pt); g.uniform1i(this.P.pt.u.T, 0); g.bindVertexArray(this.vl); g.drawArrays(g.POINTS, 0, this.nl) }
    if (this.ve) { usa(this.P.es, { giro: gmst(t) * rad }); g.bindVertexArray(this.ve); g.drawArrays(g.POINTS, 0, this.ne) }
    const px = [1 / W, 1 / H], N = nudos.filter((q) => q.v > 0 && visible(C, q.p)).map((q) => ({ ...q, s: proy(C, q.p) })); g.bindVertexArray(this.va.q4)
    g.blendFunc(g.ZERO, g.SRC_COLOR); for (const q of N) { usa(this.P.nu, { c: [q.s[0], q.s[1]], px, t: 60 * k, m: 1, v: q.v }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) } g.blendFunc(g.ONE, g.ONE)
    const D = []; for (const h of hilos) { if (!(h.fin > 0)) continue; const n = h.puntos.length - 1, p = h.puntos.map((q) => { const s = proy(C, q); return visible(C, q) && s[2] > 0 ? s : null }); for (let i = 0; i < n; i++) { const a = i / n, b = min(1, h.fin, (i + 1) / n), x = p[i], y = p[i + 1]; if (a >= h.fin) break; if (!x || !y) continue; const u = (b - a) * n; D.push(x[0], x[1], x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u, a, b) } }
    if (D.length) {   // primero la distancia al hilo (gana el tramo más cercano), en su propia imagen; después, su luz
      g.bindFramebuffer(g.FRAMEBUFFER, this.fh); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.blendEquation(g.MAX); g.bindVertexArray(this.vh); g.bindBuffer(g.ARRAY_BUFFER, this.bh); g.bufferData(g.ARRAY_BUFFER, new Float32Array(D), g.DYNAMIC_DRAW); for (const [q, m, o] of [[1, 4, 0], [2, 2, 16]]) { g.enableVertexAttribArray(q); g.vertexAttribPointer(q, m, g.FLOAT, false, 24, o); g.vertexAttribDivisor(q, 1) }
      usa(this.P.hi, { tam: [W, H], an: 76 * k }); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, D.length / 6); g.blendEquation(g.FUNC_ADD); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.bindTexture(g.TEXTURE_2D, this.th); usa(this.P.lu); g.uniform1i(this.P.lu.u.I, 0); g.bindVertexArray(this.va.q); g.drawArrays(g.TRIANGLES, 0, 3); g.bindTexture(g.TEXTURE_2D, this.t)
    }
    g.bindVertexArray(this.va.q4); for (const q of N) { usa(this.P.nu, { c: [q.s[0], q.s[1]], px, t: 170 * k, m: 0, v: q.v }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) }
    for (const h of hilos) if (h.fin > 0 && h.fin < 1) { const q = h.puntos[Math.round(h.fin * (h.puntos.length - 1))], s = proy(C, q); if (visible(C, q)) { usa(this.P.nu, { c: [s[0], s[1]], px, t: 170 * k, m: 0, v: 1.3 }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) } }
    g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.useProgram(this.P.fin.p); g.bindTexture(g.TEXTURE_2D, this.ft); g.uniform1i(this.P.fin.u.I, 0); g.uniform1f(this.P.fin.u.s, 1); g.bindVertexArray(this.va.q); g.drawArrays(g.TRIANGLES, 0, 3); return C
  }
}
export function pideTejas(E, hay, max = 6) {   // hay: Set de «i-j» (columnas de 15°, filas de 10° desde el polo norte). Devuelve las que más se ven
  if (E.altura > 2600) return []; const C = camara(E), n = new Map(); for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) { const X = (x + .5) / 16 - .5, Y = .5 - (y + .5) / 24, d = uni(mas(mas(C.fw, C.rt, X / C.prop / C.f), C.uv, Y / C.f)), b = dot(d, C.pos), D = b * b - (dot(C.pos, C.pos) - 1); if (D < 0 || b > 0) continue; const t = -b - sqrt(D); if (t * R > E.altura * 5) continue; const [la, lo] = llano(mas(C.pos, d, t)), k = `${Math.floor((lo + 180) / 15)}-${Math.floor((90 - la) / 10)}`; if (hay.has(k)) n.set(k, (n.get(k) || 0) + 1 / (.3 + t * R / E.altura)) }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, max).map((q) => q[0])
}
export const rectTeja = (k) => { const [i, j] = k.split('-').map(Number); return [i / 24, j / 18, (i + 1) / 24, (j + 1) / 18] }
