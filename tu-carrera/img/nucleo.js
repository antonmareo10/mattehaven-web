// Del recorrido a la imagen: baja el terreno, busca desde dónde se ve mejor, pone el sol de ese día y pinta. Lo usa la página (gpx.js) y las pruebas.
import { Terreno, rad, aX, altura } from './terreno.js'
import { Escena, encuadra, camara } from './escena.js'
import { calles } from './calles.js'
import { horno } from './horno.js'
const { sin, cos, tan, atan2, asin, sqrt, exp, PI, min, max, round, hypot, abs, floor, ceil } = Math
export const giro = (a) => ((a + 180) % 360 + 360) % 360 - 180
const jd = (t) => +t / 864e5 + 2440587.5, gmst = (t) => { const j = jd(t) - 2451545, T = j / 36525; return (((280.46061837 + 360.98564736629 * j + .000387933 * T * T) % 360) + 360) % 360 }
export function sol(t, la, lo) { const n = jd(t) - 2451545, L = (280.460 + .9856474 * n) % 360 * rad, g = (357.528 + .9856003 * n) % 360 * rad, l = L + 1.915 * rad * sin(g) + .02 * rad * sin(2 * g), e = (23.439 - 4e-7 * n) * rad, ra = atan2(cos(e) * sin(l), cos(l)), de = asin(sin(e) * sin(l)), H = (gmst(t) + lo) * rad - ra, f = la * rad; return [atan2(-cos(de) * sin(H), sin(de) * cos(f) - cos(de) * cos(H) * sin(f)) / rad, asin(sin(f) * sin(de) + cos(f) * cos(de) * cos(H)) / rad] }
export function firmamento(t, la, lo) { const h = (gmst(t) + lo) * rad, f = la * rad, E = [-sin(h), cos(h), 0], N = [-sin(f) * cos(h), -sin(f) * sin(h), cos(f)], U = [cos(f) * cos(h), cos(f) * sin(h), sin(f)]; return [E[0], N[0], U[0], E[1], N[1], U[1], E[2], N[2], U[2]] }
function sale(dia, la, lo, alto) {   // rumbo del sol a esa altura, por la mañana y por la tarde
  const o = {}; let a = null; for (let m = -720; m <= 720; m += 6) { const t = new Date(+dia + (12 - lo / 15) * 36e5 + m * 6e4), [z, h] = sol(t, la, lo); if (a && (a.h - alto) * (h - alto) <= 0) o[m < 0 ? 'am' : 'pm'] ??= (z + 360) % 360; a = { h } } return { am: o.am ?? 95, pm: o.pm ?? 265 }
}
export class Vista {
  constructor(lienzo, movil) { this.E = new Escena(lienzo); this.movil = movil; this.az = 0; this.tabla = []; this.prop = .75 }
  // la lámina (3:4) o los vídeos verticales (9:16): cada formato tiene su tabla de cámaras
  formato(p) { if (abs(p - this.prop) < .001) return; (this.tablas ??= {})[this.prop] = this.tabla; this.prop = p; this.tabla = this.tablas[p] || [] }
  async base(im, estrellas) { this.E.cielo(im); if (estrellas) this.E.estrellas(estrellas) }
  // r: { puntos, fecha }. Avisa del progreso (0-1).
  async carga(r, avisa) {
    this.T?.para(); const P = r.puntos; let a = 90, b = -90, c = 999, d = -999; const l0 = P[0][1]; for (const p of P) p[1] = l0 + giro(p[1] - l0); for (const p of r.cubre || P) { p[1] = l0 + giro(p[1] - l0); a = min(a, p[0]); b = max(b, p[0]); c = min(c, p[1]); d = max(d, p[1]) } const H = r.horno ? await horno(r.horno[0], r.horno[1], (v) => avisa?.(v)).catch(() => null) : null, T = this.T = H ? new Terreno(H.la0, H.lo0) : new Terreno((a + b) / 2, (c + d) / 2)
    const R = this.traza(P), ext = r.cubre ? max(R.ext, extremo(r.cubre.map((p) => T.local(p[0], p[1])))) : R.ext; if (ext > 6e5) throw new Error('largo')
    const mo = this.movil, l0m = max(8000, ext * 1.55), l1 = min(1.1e6, max(1e5, l0m * 5)), l2 = min(2.2e6, max(6.4e5, l1 * 3.4)), pide = [[l0m, mo ? 1100 : 2048, 13, mo ? 1280 : 3072, mo ? 340 : 620, mo ? 256 : 512], [l1, mo ? 640 : 1100, 12, mo ? 560 : 1536, mo ? 220 : 320, mo ? 256 : 512], [l2, mo ? 440 : 760, 11, mo ? 380 : 1024, mo ? 150 : 220, mo ? 0 : 512]]
    T.avisa = (v) => { if (this.T === T) avisa?.(v) }; const N = H ? H.niveles : await Promise.all(pide.map((p) => T.nivel(0, 0, p[0], p[1], p[2], p[3], p[5]))); T.total += 1; const L = await Promise.all(N.map((q) => q.relieve)); if (this.T !== T) return false
    this.E.suelta(); this.mapasCalle = null; this.E.urbano = this.urbano = 0; this.E.EX = this.EX = ext > 9e4 ? 1.35 : 1.2; const G = L.map((q, i) => this.E.pon(q, pide[i][4]));
    this.prop = this.inicio || .75; this.posa(R, r); this.fecha(r.fecha || new Date()); const C = await Promise.all(N.map((q) => q.color)); if (this.T !== T) return false; this.claro = this.E.mide(C[0]); C.forEach((c, i) => this.E.color(G[i], c)); this.colores = C
    this.az = this.mejor(); this.luz(true); this.noche = Promise.all(N.map((q, i) => q.luces.then((c) => { if (this.T !== T) return; (this.mapasLuz ??= [])[i] = c; this.E.luces(G[i], c); if (!i) this.E.urbano = this.urbano = brillo(c); this.alCambiar?.() }))).then(() => { if (this.T !== T) return; if (H) return Promise.all(H.calles.map((q, i) => q.then((c) => { if (this.T === T) { this.E.calles(G[i], c); this.alCambiar?.() } }))); if (this.urbano > .2 && ext < 8e4) return Promise.all([[0, mo ? 1536 : 2560, mo ? 9 : 30], [1, mo ? 1024 : 2048, mo ? 4 : 16]].map(([i, w, q]) => calles(T, L[i], w, q, i).then((c) => { if (this.T === T) { (this.mapasCalle ??= [])[i] = c; this.E.calles(G[i], c); this.alCambiar?.() } }))) }).catch(() => {}); return true
  }
  // el recorrido en metros sobre este terreno, a paso regular
  traza(P) {
    const T = this.T, Q = P.map((p) => T.local(p[0], p[1])), s = [0]; for (let i = 1; i < Q.length; i++) s.push(s[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const tot = s.at(-1), ext = extremo(Q); if (tot < 300) throw new Error('corto'); if (ext > 6e5) throw new Error('largo')
    const n = round(min(3600, max(500, tot / max(9, ext / 2200)))), R = { X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), S: new Float32Array(n), sube: new Float32Array(n), h: new Float32Array(n), tot, ext }; for (let i = 0, k = 0; i < n; i++) { const v = tot * i / (n - 1); while (k < s.length - 2 && s[k + 1] < v) k++; const u = s[k + 1] > s[k] ? (v - s[k]) / (s[k + 1] - s[k]) : 0; R.X[i] = Q[k][0] + (Q[k + 1][0] - Q[k][0]) * u; R.Y[i] = Q[k][1] + (Q[k + 1][1] - Q[k][1]) * u; R.S[i] = i / (n - 1) }
    { const w = max(1, round(ext * .0014 / (tot / n))), f = (a) => { const o = suave(suave(a, w), w); o[0] = a[0]; o[n - 1] = a[n - 1]; a.set(o) }; f(R.X); f(R.Y) }   // las curvas que no se ven a esta escala solo ensucian la luz
    return R
  }
  // lo posa en el suelo, lo mide y lo pasa a la gráfica
  posa(R, r) {
    const L = this.E.niv[0].L, { tot, ext } = R, n = R.X.length; for (let i = 0; i < n; i++) R.h[i] = altura(L, R.X[i], R.Y[i]); const hs = suave(R.h, max(2, round(60 / (tot / n)))), paso = tot / (n - 1); for (let i = 0; i < n; i++) { const q = min(n - 1, i + 3), p = max(0, i - 3); R.sube[i] = max(0, min(1, (hs[q] - hs[p]) / ((q - p) * paso) / .075)); R.Z[i] = R.h[i] * this.EX + max(8, min(45, ext * .0022)) } const ss = suave(R.sube, 8); R.sube.set(ss)
    this.R = R; this.r = r; this.E.ruta(R); this.desnivel = subida(r.puntos, R, tot); this.km = r.km && abs(r.km * 1000 / tot - 1) < .25 ? r.km : tot / 1000; if (r.sube) { this.desnivel.sube = r.sube; this.desnivel.con = true } this.llano = L.max - L.min < 320 || this.desnivel.sube < tot * .006; this.tabla = []; this.tablas = {}
  }
  // otro recorrido sobre el mismo terreno (otra distancia de la misma carrera)
  otra(r) { const l0 = this.T.lo0; for (const p of r.puntos) p[1] = l0 + giro(p[1] - l0); this.posa(this.traza(r.puntos), r) }
  fecha(f) { const d = new Date(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate())), T = this.T; this.dia = d; this.soles = sale(d, T.la0, T.lo0, 9.5); const t = new Date(+d + (22.5 - T.lo0 / 15) * 36e5); this.E.firmamento = firmamento(t, T.la0, T.lo0); const m = sol(new Date(+d + (24 - T.lo0 / 15) * 36e5), T.la0, T.lo0); this.blanca = m[1] > -.8 ? [(m[0] + 360) % 360, max(1, m[1] + .45)] : null }   // blanca: dónde está el sol a medianoche, si esa noche no se pone (con la refracción)
  // hacia dónde se pone el cielo: con el día, con la vista; con el sol de medianoche, para que el sol quede en su sitio de verdad
  cielo() { return (this.medianoche && this.blanca ? this.solAz - (this.E.lado > 0 ? 36 : -36) : this.az) * rad }
  cam(az = this.az) { az = ((az % 360) + 360) % 360; const p = 5, i = floor(az / p), u = az / p - i, A = this.uno(i), B = this.uno(i + 1), C = {}; for (const k of ['x', 'y', 'z', 'cabeceo']) C[k] = A[k] + (B[k] - A[k]) * u; C.rumbo = az; C.campoV = A.campoV; return C }
  // El mapa suelto se gira entero: si desde un lado la cámara cae dentro de un monte, o un monte tapa casi todo el recorrido, se mira desde más arriba (lo que queda detrás ya se dibuja más fino).
  uno(i) {
    i = ((i % 72) + 72) % 72; if (this.tabla[i]) return this.tabla[i]; const m = this.marco?.(this.prop); let C = this.primera(i); if (!m) return this.tabla[i] = C
    const R = this.R, l = R.X.length, s = max(1, floor(l / 90)), nota = (c) => { const d = hypot(c.x - R.X[l >> 1], c.y - R.Y[l >> 1]), a = c.rumbo * rad, z = (r, w) => this.E.alt(c.x + sin(w) * r * d, c.y + cos(w) * r * d) * this.EX; let t = 0, q = 0, n = 0; for (const r of [.06, .1, .15, .2, .28, .36]) for (const w of [-.5, -.3, -.1, .1, .3, .5]) if (z(r, a + w) > c.z - .1 * r * d) t++; for (const r of [0, .04, .09]) for (let j = 0; j < 8; j++) if (z(r, j * PI / 4) > c.z - 70) t += 2; for (let j = 0; j < l; j += s) { q += this.E.ve(c, R.X[j], R.Y[j], R.Z[j]); n++ } return q / n - t / 12 }; let v = nota(C); for (const f of [1.3, 1.7, 2.2, 2.8]) { if (v >= .3) break; const D = encuadra(this.E, this.R, i * 5, this.prop, m.caja, m.picado * f, m.campo, m.hor), w = nota(D); if (w > v + .1) { C = D; v = w } } return this.tabla[i] = C
  }
  primera(i) { const m = this.marco?.(this.prop); return (this.tabla.primera ??= [])[i] ??= m ? encuadra(this.E, this.R, i * 5, this.prop, m.caja, m.picado, m.campo, m.hor) : this.prop < .7 ? encuadra(this.E, this.R, i * 5, this.prop, [.10, .90, .335, .625]) : encuadra(this.E, this.R, i * 5) }
  mejor() {   // el lado desde el que se ve más recorrido, más grande y con monte detrás
    let m = null; const R = this.R; for (let i = 0; i < 24; i++) { const C = this.primera(i * 3), v = this.E.visible(C); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < R.X.length; k += 12) { const p = this.E.proyecta(C, this.prop, R.X[k], R.Y[k], R.Z[k]); x0 = min(x0, p[0]); x1 = max(x1, p[0]); y0 = min(y0, p[1]); y1 = max(y1, p[1]) } const a = C.rumbo * rad; let f = 0, d = 0; for (let k = 1; k <= 10; k++) for (const w of [-.3, -.1, .1, .3]) { const t = R.ext * (.7 + k * .5); f = max(f, this.E.alt(sin(a + w) * t, cos(a + w) * t)); d += this.E.alt(-sin(a + w) * t * .3, -cos(a + w) * t * .3) / 40 } const am = min(1, (x1 - x0) / .85), al = min(1, (y1 - y0) / .44), s = 2.2 * v + .9 * am + .8 * al + .55 * min(1, max(0, f - d) / max(500, R.ext * .06)); (this.notas ??= [])[i] = +s.toFixed(2); if (!m || s > m.s) m = { s, az: C.rumbo } } return m.az
  }
  luz(fuerza) {   // el sol bajo de ese día, de lado respecto a la vista; de noche, la luna
    if (this.medianoche && this.blanca) { const z = this.blanca[0], a = 10 * rad; this.E.st.sol = max(3, this.blanca[1]); this.E.st.med = 1; if (!fuerza && this.solAz === z) return false; this.solAz = z; this.hora = 'medianoche'; this.E.lado = giro(z - this.az) < 0 ? -1 : 1; this.E.ilumina([sin(z * rad) * cos(a), cos(z * rad) * cos(a), sin(a)]); return true } if (this.hora === 'medianoche') { fuerza = true; delete this.E.st.sol; delete this.E.st.med }
    const c = ['am', 'pm'].map((k) => { const d = giro(this.soles[k] - this.az); return { k, d, n: abs(abs(d) - 62) } }).sort((x, y) => x.n - y.n)[0], s = c.d < 0 ? -1 : 1, d = s * max(38, min(116, abs(c.d))), z = this.az + d; if (!fuerza && this.solAz !== undefined && abs(giro(z - this.solAz)) < 3) return false; this.solAz = z; this.hora = c.k; this.E.lado = s; const a = 10 * rad; this.E.ilumina([sin(z * rad) * cos(a), cos(z * rad) * cos(a), sin(a)]); return true
  }
  pinta(w, h) { this.E.pinta(this.cam(), w, h) }
}
const extremo = (Q) => max(...[0, 1].map((k) => { let m = 1e12, M = -1e12; for (const q of Q) { m = min(m, q[k]); M = max(M, q[k]) } return M - m }))
// cuánta luz de ciudad hay en el centro del cuadrado (0-1)
const brillo = (c) => { const q = document.createElement('canvas'); q.width = q.height = 16; const x = q.getContext('2d', { willReadFrequently: true }), w = c.width; x.drawImage(c, w * .15, w * .15, w * .7, w * .7, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / 256 / 255 }
export const suave = (a, r) => { const n = a.length, o = new Float32Array(n); let s = 0, k = 0; for (let i = 0; i < min(r, n); i++) { s += a[i]; k++ } for (let i = 0; i < n; i++) { if (i + r < n) { s += a[i + r]; k++ } if (i - r - 1 >= 0) { s -= a[i - r - 1]; k-- } o[i] = s / k } return o }
// Metros de subida: con las alturas del fichero si las trae y, si no, con las del terreno. Sin contar baches de menos de 5 m.
export function subida(P, R, tot) { const con = P.filter((p) => p[2] !== null && p[2] !== undefined).length > P.length * .8, h = con ? suave(Float32Array.from(P, (p) => p[2] ?? 0), max(1, round(40 / (tot / P.length)))) : suave(R.h, max(1, round(80 / (tot / R.h.length)))); let u = 0, v = h[0]; for (const q of h) { if (q - v > 5) { u += q - v; v = q } else if (v - q > 5) v = q } let m = -1e9, k = 0; for (let i = 0; i < R.h.length; i++) if (R.h[i] > m) { m = R.h[i]; k = i } return { sube: u, alto: m, donde: k, con } }
