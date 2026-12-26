// Las calles y el agua de una ciudad (OpenFreeMap, datos de OpenStreetMap), para encender sus farolas de noche. Lee los cuadros de mapa (MVT) y los dibuja en un lienzo que cubre
// justo el cuadrado de cerca: en rojo, las calles (más ancha y más clara cuanto más principal); en azul, el agua.
const { ceil, floor, max, min, round, log2 } = Math, tx = new TextDecoder()
const PESO = { motorway: [2.1, .8], trunk: [2.1, .86], primary: [2.1, .95], secondary: [1.7, .8], tertiary: [1.3, .6], minor: [.95, .32] }
let base = null
const vi = (b, o) => { let r = 0, s = 1, v; do { v = b[o.p++]; r += (v & 127) * s; s *= 128 } while (v > 127); return r }
function* campos(b, p = 0, e = b.length) { const o = { p }; while (o.p < e) { const k = vi(b, o), t = k & 7; if (t === 2) { const l = vi(b, o); yield [k >> 3, o.p, o.p + l]; o.p += l } else if (t === 0) yield [k >> 3, vi(b, o)]; else if (t === 5) { yield [k >> 3, 0]; o.p += 4 } else if (t === 1) { yield [k >> 3, 0]; o.p += 8 } else return } }
function traza(g, b, p, e, cierra) { const o = { p }; let x = 0, y = 0, n = 0, c = 0; while (o.p < e) { if (!n) { const v = vi(b, o); c = v & 7; n = v >> 3; if (c === 7) { if (cierra) g.closePath(); n = 0; continue } } const a = vi(b, o), d = vi(b, o); x += (a >>> 1) ^ -(a & 1); y += (d >>> 1) ^ -(d & 1); c === 1 ? g.moveTo(x, y) : g.lineTo(x, y); n-- } }
function pinta(g, b, e, lejos) {   // un cuadro, ya colocado con setTransform; e: píxeles del lienzo por unidad del cuadro
  for (const [k, p, q] of campos(b)) {
    if (k !== 3) continue; let nombre = ''; for (const c of campos(b, p, q)) if (c[0] === 1) { nombre = tx.decode(b.subarray(c[1], c[2])); break } if (nombre !== 'transportation' && nombre !== 'water') continue; const claves = [], val = [], F = []
    for (const c of campos(b, p, q)) { if (c[0] === 3) claves.push(tx.decode(b.subarray(c[1], c[2]))); else if (c[0] === 4) { let v = ''; for (const w of campos(b, c[1], c[2])) if (w[0] === 1) v = tx.decode(b.subarray(w[1], w[2])); val.push(v) } else if (c[0] === 2) F.push(c) }
    if (nombre === 'water') { g.fillStyle = '#00f'; g.beginPath(); for (const f of F) for (const w of campos(b, f[1], f[2])) if (w[0] === 4) traza(g, b, w[1], w[2], true); g.fill(); continue }
    const kc = claves.indexOf('class'), kb = claves.indexOf('brunnel'), por = {}; for (const f of F) { let cl = '', tu = false, ge = null; for (const w of campos(b, f[1], f[2])) { if (w[0] === 2) { const o = { p: w[1] }; while (o.p < w[2]) { const a = vi(b, o), v = vi(b, o); if (a === kc) cl = val[v]; else if (a === kb && val[v] === 'tunnel') tu = true } } else if (w[0] === 4) ge = w } if (PESO[cl] && !tu && ge) (por[cl] ??= []).push(ge) }
    g.lineCap = g.lineJoin = 'round'; for (const cl of ['minor', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway']) { if (!por[cl]) continue; const [an, a] = PESO[cl]; g.strokeStyle = `rgba(255,0,0,${a})`; g.lineWidth = an * (lejos ? .62 : 1) / e; g.beginPath(); for (const w of por[cl]) traza(g, b, w[1], w[2], false); g.stroke() }
  }
}
// T: el Terreno; L: su cuadrado de cerca; tope: cuántos cuadros como mucho
export async function calles(T, L, W, tope, lejos = 0) {
  base ??= fetch('https://tiles.openfreemap.org/planet').then((r) => r.json()).then((j) => j.tiles[0]).catch((e) => { base = null; throw e }); const url = await base, x0 = T.x0 + L.x0 / T.K, y0 = T.y0 - L.y1 / T.K, u = L.lado / T.K; let z = 14, n; const cuantos = () => { n = 2 ** z; return (floor((x0 + u) * n) - floor(x0 * n) + 1) * (floor((y0 + u) * n) - floor(y0 * n) + 1) }; while (z > 8 && cuantos() > tope) z--; cuantos()
  const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'lighten'; const S = W / u, P = []
  for (let y = floor(y0 * n); y <= floor((y0 + u) * n); y++) for (let x = floor(x0 * n); x <= floor((x0 + u) * n); x++) P.push(fetch(url.replace('{z}', z).replace('{x}', ((x % n) + n) % n).replace('{y}', y), { signal: T.fuera.signal }).then((r) => r.ok ? r.arrayBuffer() : null).then((b) => { if (!b) return; const e = S / n / 4096; g.save(); g.setTransform(e, 0, 0, e, (x / n - x0) * S, (y / n - y0) * S); g.beginPath(); g.rect(-40, -40, 4176, 4176); g.clip(); pinta(g, new Uint8Array(b), e, lejos); g.restore() }).catch((e) => { if (T.fuera.signal.aborted) throw e }))
  await Promise.all(P); return c
}
