// Lee el recorrido de un fichero (GPX, TCX, KML, GeoJSON o FIT, también en .gz, en el .zip de Garmin Connect o en el .kmz de Google Earth) sin que salga del aparato de quien lo abre.
// Devuelve { puntos: [[lat, lon, alt|null]], nombre, fecha: Date|null, segundos: number|null }. Errores: lectura (el aparato no deja abrirlo), zip, formato (con `que`: foto, pdf, web…), corto y sinposicion.
const num = (s) => { const v = parseFloat(s); return Number.isFinite(v) ? v : null }
const todos = (x, n) => [...x.getElementsByTagNameNS('*', n)], uno = (x, n) => x.getElementsByTagNameNS('*', n)[0]?.textContent.trim() || ''

export async function leeFichero(f) {
  let buf, n = f.name || ''; if (f.size > 15e7) throw Object.assign(new Error('formato'), { que: 'enorme' }); try { buf = await f.arrayBuffer() } catch { throw new Error('lectura') } if (!buf.byteLength) throw new Error('lectura'); const b = new Uint8Array(buf)
  if (b[0] === 0x1f && b[1] === 0x8b) { buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); n = n.replace(/\.gz$/i, '') }
  const cabeza = () => new Uint8Array(buf, 0, Math.min(16, buf.byteLength)); let c = cabeza(), r
  if (c[0] === 0x50 && c[1] === 0x4b) { [n, buf] = await deZip(buf); c = cabeza() }
  if (String.fromCharCode(...c.slice(8, 12)) === '.FIT') r = fit(buf)
  else { const lee = (b) => new TextDecoder(c[0] === 0xff && c[1] === 0xfe ? 'utf-16le' : c[0] === 0xfe && c[1] === 0xff ? 'utf-16be' : 'utf-8').decode(b), cara = lee(new Uint8Array(buf, 0, Math.min(400, buf.byteLength))), que = ajeno(c, cara); try { if (que) throw 0; r = texto(lee(buf)) } catch { throw Object.assign(new Error('formato'), { que: que || (/^\s*</.test(cara) ? 'xml' : 'otro') }) } }
  r.nombre = (r.nombre || '').trim() || n.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim()
  return limpia(r)
}
// Lo que la gente suelta sin querer: una foto del mapa, un PDF, la página de Strava guardada… Solo sirve para contar qué era.
function ajeno(c, s) { const m = String.fromCharCode(...c); return /^(\xff\xd8|\x89PNG|GIF8)/.test(m) || /^RIFF.{4}WEBP/s.test(m) || /^.{4}ftyp(hei|mif|avi)/s.test(m) ? 'foto' : /^.{4}ftyp/s.test(m) ? 'video' : /^%PDF/.test(m) ? 'pdf' : /^\s*<(!doctype html|html)/i.test(s) ? 'web' : '' }
// Un zip: el recorrido que lleve dentro y, si lleva varios, el más grande. Se lee del índice del final; cada fichero va tal cual o con «deflate».
async function deZip(buf) {
  const d = new DataView(buf), fin = buf.byteLength, L = []; let e = fin - 22; while (e > 0 && e > fin - 65558 && d.getUint32(e, true) !== 0x06054b50) e--
  try {
    for (let i = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true); i > 0 && d.getUint32(p, true) === 0x02014b50; i--) { const ln = d.getUint16(p + 28, true), nom = new TextDecoder().decode(new Uint8Array(buf, p + 46, ln)); if (/\.(gpx|fit|tcx|kml|geojson)$/i.test(nom) && !/^__MACOSX|\/\._/.test(nom)) L.push({ nom: nom.split('/').pop(), como: d.getUint16(p + 10, true), ocupa: d.getUint32(p + 20, true), mide: d.getUint32(p + 24, true), en: d.getUint32(p + 42, true) }); p += 46 + ln + d.getUint16(p + 30, true) + d.getUint16(p + 32, true) }
    const f = L.sort((a, b) => b.mide - a.mide)[0], i = f.en + 30 + d.getUint16(f.en + 26, true) + d.getUint16(f.en + 28, true), dato = buf.slice(i, i + f.ocupa)
    return [f.nom, f.como ? await new Response(new Blob([dato]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : dato]
  } catch { throw new Error('zip') }
}
// Lo que se cuenta y lo que se dice cuando un archivo no vale. Con una salida: que me lo mande como lo tenga (2/1/2027: el primero que falló lo intentó en dos páginas y se fue).
const BUZON = 'antonio@mattehaven.com', CASOS = { zip: 'zip', corto: 'corto', sinposicion: 'singps', lectura: 'lectura' }
export function noVale(e, { T, di, donde, cuenta }) {
  const c = CASOS[e.message] || 'formato'; di(T[c], true); cuenta('error-' + c + (c === 'formato' ? '-' + (e.que || 'otro') : '')); if (!T.ayuda) return
  const [frase, asunto] = T.ayuda, [x, y] = frase.split('§'), a = document.createElement('a'); a.href = `mailto:${BUZON}?subject=${encodeURIComponent(asunto)}`; a.textContent = BUZON; a.addEventListener('click', () => cuenta('manda')); donde.append(' ', x, a, y)
  const r = donde.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) donde.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
export function texto(s) {
  s = s.replace(/^\uFEFF/, '').trim()
  if (s[0] === '{' || s[0] === '[') return geojson(JSON.parse(s))
  const x = new DOMParser().parseFromString(s, 'text/xml'); if (x.getElementsByTagName('parsererror').length && !/<(\w+:)?(trkpt|rtept|Trackpoint|coordinates|coord)\b/.test(s)) throw new Error('formato')
  let P = todos(x, 'trkpt'); if (P.length < 2) P = todos(x, 'rtept')
  if (P.length > 1) { const t = P.map((p) => uno(p, 'time')); return { puntos: P.map((p) => [num(p.getAttribute('lat')), num(p.getAttribute('lon')), num(uno(p, 'ele'))]), nombre: uno(todos(x, 'trk')[0] || todos(x, 'rte')[0] || x, 'name'), ...reloj(t) } }
  P = todos(x, 'Trackpoint').filter((p) => uno(p, 'LatitudeDegrees')); if (P.length > 1) return { puntos: P.map((p) => [num(uno(p, 'LatitudeDegrees')), num(uno(p, 'LongitudeDegrees')), num(uno(p, 'AltitudeMeters'))]), nombre: '', ...reloj(P.map((p) => uno(p, 'Time'))) }
  P = todos(x, 'coord'); if (P.length > 1) return { puntos: P.map((p) => { const [o, a, h] = p.textContent.trim().split(/\s+/).map(num); return [a, o, h] }), nombre: uno(x, 'name'), ...reloj(todos(x, 'when').map((w) => w.textContent)) }
  const L = todos(x, 'coordinates').map((c) => c.textContent.trim().split(/\s+/).map((q) => { const [o, a, h] = q.split(',').map(num); return [a, o, h ?? null] })).filter((l) => l.length > 1); if (L.length) return { puntos: L.reduce((m, l) => l.length > m.length ? l : m), nombre: uno(x, 'name'), fecha: null, segundos: null }
  throw new Error('formato')
}
function reloj(t) { const a = t.find(Boolean), b = [...t].reverse().find(Boolean), A = a ? new Date(a) : null, B = b ? new Date(b) : null, s = A && B ? (B - A) / 1000 : 0, vale = A && !isNaN(A) && A.getFullYear() > 1995; return { fecha: vale ? A : null, segundos: vale && s > 240 && s < 40 * 86400 ? Math.round(s) : null } }
function geojson(j) {
  let m = [], n = ''; const ve = (o, nom) => { if (!o) return; if (o.type === 'FeatureCollection') return o.features.forEach((f) => ve(f)); if (o.type === 'Feature') return ve(o.geometry, o.properties?.name); if (o.type === 'GeometryCollection') return o.geometries.forEach((g) => ve(g, nom)); const L = o.type === 'LineString' ? [o.coordinates] : o.type === 'MultiLineString' ? o.coordinates : []; const q = L.flat(); if (q.length > m.length) { m = q; n = nom || n } }
  ve(j); if (m.length < 2) throw new Error('formato'); return { puntos: m.map(([o, a, h]) => [a, o, h ?? null]), nombre: n, fecha: null, segundos: null }
}
// FIT: el formato de Garmin, Wahoo, Suunto y Coros. Solo los registros de posición (mensaje 20).
function fit(buf) {
  const d = new DataView(buf), n0 = d.getUint8(0), fin = Math.min(n0 + d.getUint32(4, true), buf.byteLength - 2), def = {}, P = [], T = []; let i = n0, ult = 0
  const lee = (o, t, z, le) => { const k = t & 31; if (k === 6 || k === 12) { const v = d.getUint32(o, le); return v === 0xffffffff ? null : v } if (k === 5) { const v = d.getInt32(o, le); return v === 0x7fffffff ? null : v } if (k === 4 || k === 11) { const v = d.getUint16(o, le); return v === 0xffff ? null : v } return null }
  while (i < fin) {
    const c = d.getUint8(i++); let l, dt = null; if (c & 128) { l = (c >> 5) & 3; dt = c & 31 } else l = c & 15
    if (!(c & 128) && c & 64) { const le = d.getUint8(i + 1) === 0, g = d.getUint16(i + 2, le), nf = d.getUint8(i + 4), F = []; let z = 0; i += 5; for (let k = 0; k < nf; k++, i += 3) { F.push([d.getUint8(i), z, d.getUint8(i + 1), d.getUint8(i + 2)]); z += d.getUint8(i + 1) } if (c & 32) { const nd = d.getUint8(i++); for (let k = 0; k < nd; k++, i += 3) z += d.getUint8(i + 1) } def[l] = { g, F, z, le }; continue }
    const m = def[l]; if (!m) throw new Error('formato')
    if (m.g === 20 && i + m.z <= buf.byteLength) { let la = null, lo = null, h = null, t = null; for (const [f, o, z, b] of m.F) { if (f === 253) t = lee(i + o, b, z, m.le); else if (f === 0) la = lee(i + o, b, z, m.le); else if (f === 1) lo = lee(i + o, b, z, m.le); else if ((f === 2 && h === null) || f === 78) { const v = lee(i + o, b, z, m.le); if (v !== null) h = v / 5 - 500 } } if (t !== null) ult = t; else if (dt !== null) ult += (dt - (ult & 31)) & 31; if (la !== null && lo !== null) { P.push([la * 180 / 2 ** 31, lo * 180 / 2 ** 31, h]); T.push(ult) } }
    i += m.z
  }
  if (P.length < 2) throw new Error('sinposicion'); const F = (s) => new Date((s + 631065600) * 1000).toISOString(); return { puntos: P, nombre: '', ...reloj([F(T[0]), F(T.at(-1))]) }
}
export function limpia(r) {   // fuera los puntos imposibles y los repetidos
  const o = []; for (const p of r.puntos) { if (p[0] === null || p[1] === null || Math.abs(p[0]) > 84 || Math.abs(p[1]) > 180 || (p[0] === 0 && p[1] === 0)) continue; const q = o.at(-1); if (q) { const d = metros(q, p); if (d < 1.5) continue; if (d > 30000 && o.length > 3) continue } o.push(p) }
  if (o.length < 2) throw new Error('corto'); return { ...r, puntos: o }
}
export const metros = (a, b) => { const r = Math.PI / 180, c = Math.cos((a[0] + b[0]) / 2 * r), x = (b[1] - a[1]) * r * c, y = (b[0] - a[0]) * r; return 6371008.8 * Math.hypot(x, y) }
// El recorrido en una dirección web: como las polilíneas de Google, con letras que no rompen un enlace.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export function comprime(P, tope = 420) {   // Douglas-Peucker hasta que quepa
  let t = 4, L = P; for (let k = 0; k < 24 && L.length > tope; k++, t *= 1.45) L = simple(P, t); let s = '', a = 0, o = 0; const n = (v) => { v = v < 0 ? ~(v << 1) : v << 1; v >>>= 0; while (v >= 32) { s += ABC[32 | (v & 31)]; v >>>= 5 } s += ABC[v] }
  for (const p of L) { const A = Math.round(p[0] * 1e4), O = Math.round(p[1] * 1e4); n(A - a); n(O - o); a = A; o = O } return s
}
export function descomprime(s) { const o = []; let i = 0, a = 0, l = 0; const n = () => { let r = 0, d = 0, v; do { v = ABC.indexOf(s[i++]); if (v < 0) throw new Error('formato'); r |= (v & 31) << d; d += 5 } while (v & 32); return r & 1 ? ~(r >>> 1) : r >>> 1 }; while (i < s.length) { a += n(); l += n(); o.push([a / 1e4, l / 1e4, null]) } return o }
// la polilínea de Google, que es la que ya tienen las webs de puertos: quien nos enlaza no tiene que aprender la nuestra
export function dePolilinea(s) { const o = []; let i = 0, a = 0, l = 0; const n = () => { let r = 0, d = 0, v; do { v = s.charCodeAt(i++) - 63; if (!(v >= 0 && v < 64) || d > 30) throw new Error('formato'); r |= (v & 31) << d; d += 5 } while (v & 32); return r & 1 ? ~(r >>> 1) : r >>> 1 }; while (i < s.length) { a += n(); l += n(); o.push([a / 1e5, l / 1e5, null]); if (o.length > 30000) throw new Error('formato') } return o }
export function simple(P, tol) {
  const n = P.length, si = new Uint8Array(n), c = Math.cos(P[0][0] * Math.PI / 180) * 111320, X = P.map((p) => p[1] * c), Y = P.map((p) => p[0] * 110574), pila = [[0, n - 1]]; si[0] = si[n - 1] = 1
  while (pila.length) { const [a, b] = pila.pop(); let m = 0, k = -1; const dx = X[b] - X[a], dy = Y[b] - Y[a], l = dx * dx + dy * dy; for (let i = a + 1; i < b; i++) { let t = l ? ((X[i] - X[a]) * dx + (Y[i] - Y[a]) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = Math.hypot(X[i] - X[a] - t * dx, Y[i] - Y[a] - t * dy); if (e > m) { m = e; k = i } } if (m > tol) { si[k] = 1; pila.push([a, k], [k, b]) } }
  return P.filter((_, i) => si[i])
}
