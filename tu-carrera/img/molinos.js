// Aerogeneradores que giran, cada uno en su sitio, para el mapa en 3D de una carrera dentro de un parque eólico. mapa.js lo baja solo si la carrera los lleva:
// cfg.molinos = { viento, agranda, sitios: [[lat, lon, altura del buje, radio del rotor], …] } (metros). El terreno se pinta una vez; después, en cada cuadro, solo se copian sus colores,
// se ponen los molinos encima (con la profundidad del terreno, que los tapa donde toca) y se revela: así gira durante horas sin calentar un móvil.
import { COMUN, LLENO } from './escena.js'
import { rad } from './terreno.js'
const { sin, cos, max, min, hypot, PI } = Math
const VERT = COMUN + `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec2 c; uniform vec3 uVi,uSol,uSolC; uniform float uAg,uCerca,uAire,uCae,uGiro; out vec4 v;
void main(){ vec2 q=normalize(uC.xy-b.xy); vec3 up=vec3(0.,0.,1.),cam=vec3(q,0.),de=vec3(-q.y,q.x,0.),P,n; float hub=b.w*uAg,ro=c.x*uAg,px=distance(uC,vec3(b.xy,b.z+hub*.5))*2.*uT.y/uPx.y,f,L;
 if(a.x<.5){ float r0=mix(2.4,1.4,a.z)*uAg,r=max(r0,.62*px); f=pow(r0/r,.5); P=b.xyz+de*a.y*r+up*a.z*hub; n=de*a.w+cam*sqrt(1.-a.w*a.w); L=max(0.,(dot(n,uSol)+.3)/1.3); }
 else { vec3 bu=b.xyz+up*hub+uVi*3.2*uAg; if(a.x<3.5){ float t=c.y+uGiro*(.9+.2*fract(c.y*3.7))+(a.x-1.)*2.0943951,h0=a.w*ro,h=max(h0,1.05*px); vec3 e=vec3(uVi.y,-uVi.x,0.); f=pow(max(h0,.012*ro)/max(h,.012*ro),.5); P=bu+(up*cos(t)+e*sin(t))*a.z*ro+(e*cos(t)-up*sin(t))*a.y*h; n=uVi*(dot(uVi,cam)<0.?-1.:1.); L=max(0.,dot(n,uSol))*.92+max(0.,-dot(n,uSol))*.45; } else { f=1.; P=bu+(de*cos(a.y)+up*sin(a.y))*a.z*max(2.1*uAg,.85*px); n=cam; L=max(0.,dot(n,uSol))*.8+.2; } }
 vec3 col=.76*((uSolC*21.*(1.-uN)+vec3(.50,.66,1.)*.95*uN)*L+mix(vec3(.62,.70,.95)*4.2,vec3(.34,.40,.72)*1.1,uN)*.7),p=P-uC; p.z-=dot(p.xy,p.xy)/(2.*RT); float t=length(p); vec3 d=p/t;
 float dz=min(d.z,-.012),Hs=4200.,ta=uAire*Hs*(exp(-max(P.z,0.)/Hs)-exp(-uC.z/Hs))/(-dz)*(.25+.75*smoothstep(3.2e4,8.5e4,t))+pow(t/uFin,uCae); vec3 T=exp(-ta*vec3(.82,1.,1.22)); v=vec4(col*T+bruma(d)*(1.-T),clamp(f,.3,1.));
 float w=dot(p,uF),z=8e5,m=uCerca; gl_Position=vec4(dot(p,uR)/uT.x,dot(p,uU)/uT.y,((z+m)*w-2.*z*m)/(z-m),w); }`
const FRAG = COMUN + `
in vec4 v; out vec4 o; void main(){ o=max(v,0.); }`
const COPIA = `#version 300 es
precision highp float; uniform sampler2D t; out vec4 o; void main(){ o=texelFetch(t,ivec2(gl_FragCoord.xy),0); }`
// la pala: ancha cerca del buje y fina en la punta, como las de verdad
const RP = [0, .03, .06, .2, .45, .75, .95, 1], AP = [.023, .025, .028, .051, .036, .023, .014, .005]
function malla() {
  const o = [], cuad = (k, a, b) => { const [y0, z0, w0] = a, [y1, z1, w1] = b; o.push(k, y0[0], z0, w0, k, y0[1], z0, w0, k, y1[0], z1, w1, k, y1[0], z1, w1, k, y0[1], z0, w0, k, y1[1], z1, w1) }
  for (let i = 0; i < 4; i++) { const u = [-1 + i / 2, -.5 + i / 2]; cuad(0, [u, 0, -.75 + i / 2], [u, 1, -.75 + i / 2]) }   // cada tira, de un solo color: es más fina que un píxel y, con un degradado, la gráfica se inventa colores
  for (let k = 1; k <= 3; k++) for (let i = 0; i < 7; i++) cuad(k, [[-.7, .3], RP[i], AP[i]], [[-.7, .3], RP[i + 1], AP[i + 1]])
  for (let i = 0; i < 8; i++) o.push(4, 0, 0, 0, 4, i * PI / 4, 1, 0, 4, (i + 1) * PI / 4, 1, 0)
  return new Float32Array(o)
}
export class Molinos {
  constructor(E, T, { sitios, viento = 240, agranda = 1.8 }) {
    const g = E.g; Object.assign(this, { E, agranda, giro: 0, vi: [sin(viento * rad), cos(viento * rad), 0] }); E.P.molinos ??= E.programa(VERT, FRAG, 'molinos'); E.P.copia ??= E.programa(LLENO, COPIA, 'copia')
    this.L = sitios.map(([la, lo, h, r], i) => { const [x, y] = T.local(la, lo); return [x, y, E.alt(x, y) * E.EX, h, r, (i * 2.399963) % (2 * PI)] }); this.n = this.L.length
    const M = malla(); this.nv = M.length / 4; this.v = g.createVertexArray(); g.bindVertexArray(this.v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, M, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0)
    this.b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.b); g.bufferData(g.ARRAY_BUFFER, this.n * 24, g.DYNAMIC_DRAW); for (const [l, k, of] of [[1, 4, 0], [2, 2, 16]]) { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, k, g.FLOAT, false, 24, of); g.vertexAttribDivisor(l, 1) } g.bindVertexArray(null)
  }
  ordena(C) {   // de lejos a cerca, que los de delante tapen a los de detrás
    const d = (q) => hypot(q[0] - C[0], q[1] - C[1]), R = this.E.R, m = R.X.length >> 1, lejos = hypot(R.X[m] - C[0], R.Y[m] - C[1], C[2]); this.crece = this.agranda * max(1, min(1.3, lejos / 11000));   // desde lejos, algo más grandes: si no, en un móvil no se ven girar
    this.L.sort((a, b) => d(b) - d(a)); const g = this.E.g; g.bindBuffer(g.ARRAY_BUFFER, this.b); g.bufferSubData(g.ARRAY_BUFFER, 0, new Float32Array(this.L.flat()))
  }
  pinta(u, D) {
    const E = this.E, g = E.g; D.b ??= D.crea(D.w, D.h); if (this.cam !== u.uC) { this.cam = u.uC; this.ordena(u.uC) }
    g.bindFramebuffer(g.FRAMEBUFFER, D.m); g.viewport(0, 0, D.w, D.h); g.depthMask(false); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.bindVertexArray(E.vacio); E.usa('copia', { t: D.a.x }); g.drawArrays(g.TRIANGLES, 0, 3)
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); E.usa('molinos', { ...u, uVi: this.vi, uAg: this.crece, uCerca: max(20, u.uC[2] * .25), uGiro: this.giro }); g.bindVertexArray(this.v); g.drawArraysInstanced(g.TRIANGLES, 0, this.nv, this.n); g.disable(g.BLEND); g.disable(g.DEPTH_TEST)
    g.bindFramebuffer(g.READ_FRAMEBUFFER, D.m); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, D.b.f); g.blitFramebuffer(0, 0, D.w, D.h, 0, 0, D.w, D.h, g.COLOR_BUFFER_BIT, g.NEAREST); return D.b.x
  }
}
