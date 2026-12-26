// Lee la lista de puertos de un ciclista y el código que la guarda. Sin nada de Node: lo usan los pedidos (scripts/puertos-pedido.mjs) y la página
// «¿Cuántos puertos has subido?», así lo que se marca en la página es lo que se imprime. LISTA: [{ i, nombre, zona, alt, alias }], con «i» = su puesto en lista.json, que no cambia nunca.
export const normal = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[’'`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
const DELANTE = /^(?:(?:el|la|le|il|lo|the)\s+)?(?:puerto|pto|port|alto|alt|collado|collada|coll|col|colle|cote|cima|cime|passo|passo?|pas|forcella|sella|portillo|mirador|pico|picu|monte|mont|mount|mte|muro|mur|santuario|santuari|estacion|estacio|observatorio|subida|lagos|lago|lac|lake|cuesta|alpe|altu|puertu)\s+(?:(?:de|del|du|des|da|do|dos|d|di|della|delle|dello|dei|degli|dell|al|a|of)\s+)?(?:(?:la|las|el|los|les|l|s|o|os|sa|lo|le|il)\s+)?/
const DETRAS = /\s+(?:pass|passhohe|joch|hill|climb|mountain)$/
export const pelado = (s) => { let n = normal(s); for (let k = 0; k < 2; k++) { const m = n.replace(DELANTE, '').replace(/^(?:l|la|el|los|las|les|le|il|lo|the|sa|o|os|d|de)\s+/, ''); if (m.length > 2) n = m } const m = n.replace(DETRAS, ''); return m.length > 2 ? m : n }
export function indice(LISTA) {
  const N = new Map(), mete = (k, c) => { if (!k) return; if (!N.has(k)) N.set(k, []); if (!N.get(k).includes(c)) N.get(k).push(c) }
  for (const c of LISTA) for (const s of [c.nombre, ...(c.alias || [])]) { const sin = s.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), den = [...s.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]); for (const t of [s, sin, ...den]) { mete(normal(t), c); mete(pelado(t), c); mete(normal(t).replace(/ /g, ''), c) } }
  return N
}
// Devuelve { hechas: [i], dudas: [{ texto, candidatos: [i] }], sinEncontrar: [texto] }
export function leerLista(texto, LISTA, N = indice(LISTA)) {
  const hechas = new Set(), dudas = [], sinEncontrar = [], FECHA = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d\d-\d\d|(?:19|20)\d\d)\b/g
  const trozos = String(texto).replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2').split(/[\n\t;]+|,(?!\d)/u).flatMap((t) => N.has(normal(t)) ? [t] : t.split(/\s+[yei&]\s+(?=[A-ZÁÉÍÓÚ])/u)).map((t) => t.replace(FECHA, ' ').replace(/^\s*(?:[-*•✓✔☑·]|\[[x ]?\])\s*/i, '').replace(/^\s*#?\d{1,3}(?:[.)º]\s*|\s+)(?=\p{L})/u, '').replace(/\(\s*\)/g, '').trim()).filter((t) => /\p{L}{2}/u.test(t))
  for (const t of trozos) {
    const m = t.match(/^(.*\p{L}.*?)[\s(–-]+(\d{3,4})\s*(?:m|mts?|metros|metres|metri|m\.s\.n\.m\.?)?\s*\)?$/iu), alto = m ? Number(m[2]) : 0, q = (m ? m[1] : t).trim(), sin = q.replace(/\s*\([^)]*\)\s*/g, ' ').trim()
    let c = N.get(normal(q)) || N.get(normal(sin)) || N.get(pelado(q)) || N.get(pelado(sin)) || N.get(normal(sin).replace(/ /g, '')) || []
    if (!c.length && pelado(sin).length > 3) { const p = pelado(sin); c = LISTA.filter((x) => [x.nombre, ...(x.alias || [])].some((s) => { const n = pelado(s); return n.startsWith(p + ' ') || p.startsWith(n + ' ') && n.length > 4 })) }
    if (c.length > 1) { const v = c.filter((x) => normal(x.nombre) === normal(q)); if (v.length === 1) c = v }
    if (c.length > 1 && alto) { const v = c.filter((x) => Math.abs(x.alt - alto) < 40); if (v.length) c = v }
    if (c.length === 1) hechas.add(c[0].i); else if (c.length) dudas.push({ texto: sin, candidatos: c.map((x) => x.i) }); else sinEncontrar.push(q)
  }
  return { hechas: [...hechas].sort((a, b) => a - b), dudas, sinEncontrar }
}
// El código: «P-» y un bit por puerto (el 0, primero), en base64 de direcciones y sin los ceros del final.
export function hacerCodigo(I) { const M = [...I]; if (!M.length) return 'P-'; const b = new Uint8Array((Math.max(...M) >> 3) + 1); for (const i of M) b[i >> 3] |= 1 << (i & 7); return 'P-' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
export function leerCodigo(t, total) { const m = String(t).match(/\bP-([A-Za-z0-9_-]*)/); if (!m) return null; let s; try { s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')) } catch { return null } const r = []; for (let i = 0; i < s.length * 8 && i < total; i++) if (s.charCodeAt(i >> 3) >> (i & 7) & 1) r.push(i); return r }
