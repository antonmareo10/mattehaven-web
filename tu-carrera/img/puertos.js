// «Escribe tu puerto»: busca entre las subidas que ya están trazadas en OpenStreetMap (las prepara hornea-puertos.mjs). El índice se baja al tocar la casilla; el recorrido, al elegirla.
const AQUI = new URL('.', import.meta.url).href, plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), trozos = (s) => plano(s).split(' ').filter(Boolean)
// lo que se escribe delante de casi todos y no distingue a ninguno
const MUDAS = new Set('puerto puertos port porto alto alt coll col collado collada colle passo pass pico monte mont subida de del dels d la las el els los lo l a al o os do da dos das y e i the du des le les km'.split(' '))
// una letra cambiada, de más o de menos, o dos vecinas al revés; con más de nueve letras, dos fallos
function casi(a, b) { const tope = a.length > 9 ? 2 : 1, n = a.length; b = b.slice(0, n + 1); if (a[0] !== b[0] || Math.abs(n - b.length) > tope) return false; let x = [], y = Array.from({ length: b.length + 1 }, (_, i) => i), mejor = 9; for (let i = 1; i <= n; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) z[j] = Math.min(z[j - 1] + 1, y[j] + 1, y[j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? x[j - 2] + 1 : 9); x = y; y = z } for (const v of y.slice(Math.max(0, b.length - 1))) mejor = Math.min(mejor, v); return mejor <= tope }
let I = null
const pide = (f) => fetch(`${AQUI}puertos/${f}.json`).then((r) => { if (!r.ok) throw new Error('red'); return r.json() })
export const indice = () => I ??= pide('indice').then((L) => L.map(([k, nombre, por, tierra, km, sube, alto, alias]) => ({ k, nombre, por, tierra, km, sube, alto, n: trozos(nombre), i: Math.max(0, trozos(nombre).findIndex((x) => !MUDAS.has(x))), j: plano(nombre).replaceAll(' ', ''), a: trozos(alias), v: trozos(`${por} ${tierra}`) }))).catch((e) => { I = null; throw e })
export function busca(L, q, tope = 7) {
  let w = trozos(q); const u = w.filter((x) => !MUDAS.has(x)); if (u.length) w = u; const j = w.join(''); if (j.length < 2) return []
  const nota = (p) => { let s = 0; for (const x of w) { const i = p.n.findIndex((y) => y.startsWith(x)); let t = i >= 0 ? 10 + (p.n[i] === x ? 4 : 0) + (i > p.i ? 0 : 2) : p.a.some((y) => y.startsWith(x)) ? 9 : p.v.some((y) => y.startsWith(x)) ? 4 : x.length > 3 && p.j.includes(x) ? 3 : 0; if (!t && x.length > 4) t = p.n.some((y) => casi(x, y)) ? 2 : [...p.a, ...p.v].some((y) => casi(x, y)) ? 1 : 0; if (!t) return j.length > 4 && p.j.includes(j) ? 6 : 0; s += t } return s / w.length }
  const todo = trozos(q).join(''), R = L.map((p) => [nota(p), p, p.j === todo]).filter(([s]) => s).sort((a, b) => b[2] - a[2] || b[0] - a[0] || a[1].nombre.localeCompare(b[1].nombre)), alta = Math.max(...R.map(([s]) => s)); return R.filter(([s]) => s >= alta * .55).slice(0, tope).map(([, p]) => p)   // si hay uno que empieza así, los que solo se parecen sobran
}
// los que lucen más desde otro lado que el que se elige solo (hoja-puertos.mjs <clave>:0:<rumbo>)
const DESDE = { tibidabo: 150, 'hoz-de-jaca': 90 }
// el nombre que va en la lámina: sin paréntesis y, si no cabe, lo de arriba del todo («Pajares - Cuitu Negro», Cuitu Negro)
export const corto = (s) => { const c = s.replace(/\s*\([^)]*\)/g, '').trim(); return c.length <= 30 ? c : c.split(/ [-/] /).at(-1).slice(0, 34) }
export async function trae(k) {
  const p = (await indice()).find((x) => x.k === k); if (!p) return null; const r = (await pide(plano(p.tierra).replaceAll(' ', '-')))[k]
  return { lugar: corto(p.nombre), por: p.por, tierra: p.tierra, r, callada: 1, bici: 1, cifra: 'cima', noche: 0, largo: p.km, ...(p.sube && { sube: p.sube }), ...(p.alto && { alto: p.alto }), ...(DESDE[k] && { az: DESDE[k] }) }
}
