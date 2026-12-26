// Lee la lista de cumbres de un comprador (Munros, Wainwrights) y el código que la guarda. Sin nada de Node: lo usan los pedidos
// (scripts/munros-pedido.mjs) y la página «enciende tus cumbres», así lo que se marca en la página es lo que se imprime.
const ALIAS = { Catstycam: 'Catstye Cam', 'Coniston Old Man': 'The Old Man of Coniston', Baystones: 'Wansfell (Baystones)', 'Wansfell Pike': 'Wansfell (Baystones)', 'Buachaille Etive Mor': 'Buachaille Etive Mòr - Stob Dearg', 'The Buachaille': 'Buachaille Etive Mòr - Stob Dearg', 'Inaccessible Pinnacle': 'Sgùrr Dearg', 'Inn Pinn': 'Sgùrr Dearg', 'In Pinn': 'Sgùrr Dearg' }

export const normal = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

// Devuelve { hechas: [rango], dudas: [{ texto, candidatos }], sinEncontrar: [texto] }.
export function leerLista(texto, munros) {
  const porNombre = new Map()
  const meter = (clave, m) => { if (!clave) return; const k = normal(clave); if (!porNombre.has(k)) porNombre.set(k, []); if (!porNombre.get(k).includes(m)) porNombre.get(k).push(m) }
  for (const m of munros) {
    meter(m.nombre, m); meter(m.gaelico, m)
    // «Ben Klibreck - Meall nan Con»: valen las dos partes y el nombre sin lo de después del guion.
    for (const parte of String(m.nombre).split(/\s+-\s+/)) meter(parte, m)
    // «Blencathra (Hallsfell Top)» también como «Blencathra».
    meter(String(m.nombre).replace(/\s*\([^)]*\)\s*/g, ' '), m)
  }
  // Otros nombres con los que se las conoce.
  for (const [otro, suyo] of Object.entries(ALIAS)) { const m = munros.find((x) => x.nombre === suyo); if (m) meter(otro, m) }
  // Sin espacios ni «the» delante: «Cat Bells» = «Catbells», «Old Man of Coniston» = «The Old Man of Coniston».
  const compacto = (s) => normal(s).replace(/^the /, '').replace(/ /g, '')
  const porCompacto = new Map()
  for (const [k, v] of porNombre) { const c = compacto(k); porCompacto.set(c, [...new Set([...(porCompacto.get(c) || []), ...v])]) }
  const hechas = new Set(), dudas = [], sinEncontrar = []
  // Lo que se pega sale de muchos sitios: «12. Ben Nevis», «Ben Nevis 1,345m», «Ben Nevis (1345 m) 12/05/2019», una tabla con fechas…
  const FECHA = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d\d-\d\d|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{2,4})\b/gi
  const trozos = texto.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').split('\n').flatMap((l) => l.includes('\t') ? l.split(/[\t,;]+/).filter((x) => !/^\s*\d+\s*$/.test(x)) : l.split(/[,;]+/)).map((t) => t.replace(FECHA, ' ').replace(/^\s*(?:[-*•✓✔☑]|\[[x ]?\])\s*/i, '').replace(/^\s*#?\d{1,3}(?:[.)]\s*|\s+)(?=\p{L})/u, '').trim()).filter(Boolean)
  // Un número suelto es su puesto en la tabla, salvo que solo sea el de la fila (1, 2, 3… entre nombres).
  const nn = trozos.filter((t) => /^\d{1,3}$/.test(t)), numeros = nn.length === trozos.length || !(nn.length > 2 && nn.every((t, i) => Number(t) === i + 1))
  for (const t of trozos) {
    if (/^\d{1,3}$/.test(t) && numeros) { const m = munros.find((x) => x.rango === Number(t)); if (m) hechas.add(m.rango); else sinEncontrar.push(t); continue }
    if (!/\p{L}{2}/u.test(t.replace(/\d+\s*(?:m|ft)\b/gi, ''))) continue      // un número de fila, una altura o un signo suelto
    const conAlto = t.match(/^(.*\p{L}.*?)[\s(–-]+(\d{3,4})(?:\.\d+)?\s*(m|metres|meters|ft|feet|')?\s*\)?$/iu), alto = conAlto ? Number(conAlto[2]) * (/^(f|')/i.test(conAlto[3] || '') || Number(conAlto[2]) > 1400 ? 0.3048 : 1) : 0, q = conAlto ? conAlto[1].trim() : t
    const conSeccion = q.match(/^(.*?)\s*[([]([^)\]]+)[)\]]\s*$/)
    const base = conSeccion ? conSeccion[1] : q, n = normal(base)
    let cand = (conSeccion && porNombre.get(normal(q))) || porNombre.get(n) || porCompacto.get(compacto(base)) || []
    if (conSeccion && cand.length > 1) { const d = normal(conSeccion[2]), v = cand.filter((m) => normal(m.seccion).includes(d) || normal(m.nombre).includes(d)); if (v.length) cand = v }
    if (alto && cand.length > 1) { const v = cand.filter((m) => Math.abs(m.alt - alto) < 2.6); if (v.length) cand = v }
    // «Bidean nam Bian» es la cumbre, no «Bidean nam Bian - Stob Coire Sgreamhach», que solo lleva delante el nombre del macizo.
    if (cand.length > 1) { const v = cand.filter((m) => normal(m.nombre) === n); if (v.length === 1 && cand.every((m) => m === v[0] || normal(String(m.nombre).split(/\s+-\s+/)[0]) === n)) cand = v }
    if (!cand.length && n.length > 2) cand = munros.filter((m) => normal(m.nombre).startsWith(n) || (m.gaelico && normal(m.gaelico).startsWith(n)))
    if (!cand.length && /\s\/\s/.test(q)) { const v = q.split(/\s\/\s/).map((x) => porNombre.get(normal(x))).find((x) => x); if (v) cand = v }      // «Ben Lui / Beinn Laoigh»
    if (cand.length === 1) hechas.add(cand[0].rango)
    else if (cand.length > 1) dudas.push({ texto: base, candidatos: cand.map((m) => `${m.rango} ${m.nombre} (${m.seccion}, ${m.alt} m)`) })
    else sinEncontrar.push(q)
  }
  return { hechas: [...hechas].sort((a, b) => a - b), dudas, sinEncontrar }
}

const LETRA = { munros: 'M', wainwrights: 'W' }

// El código de la página: la letra de la colección y un bit por cumbre (la de rango 1, primero), en base64 de direcciones.
export function hacerCodigo(col, rangos, total) {
  const b = new Uint8Array(Math.ceil(total / 8))
  for (const r of rangos) if (r >= 1 && r <= total) b[(r - 1) >> 3] |= 1 << ((r - 1) & 7)
  return `${LETRA[col]}-${btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
}
export function leerCodigo(texto, totales = { munros: 282, wainwrights: 214 }) {
  for (const [col, letra] of Object.entries(LETRA)) {
    const n = totales[col], largo = Math.ceil((Math.ceil(n / 8) * 4) / 3)
    const m = String(texto).match(new RegExp(`(?:^|[^A-Za-z0-9_-])${letra}-([A-Za-z0-9_-]{${largo}})(?![A-Za-z0-9_-])`))
    if (!m) continue
    const b = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), hechas = []
    for (let r = 1; r <= n; r++) if (b[(r - 1) >> 3] & (1 << ((r - 1) & 7))) hechas.push(r)
    return { col, hechas, codigo: `${letra}-${m[1]}` }
  }
  return null
}
// La casilla de Etsy: «Tom Atkinson / 2019–2026 / W-… / Helm Crag: the first». Devuelve lo que entiende y lo que sobra.
export function leerCasilla(texto, munros) {
  const cod = leerCodigo(texto), o = { nombre: '', anos: '', rotulos: [], codigo: cod, sobra: [] }
  const limpio = cod ? String(texto).replace(cod.codigo, ' / ') : String(texto)
  for (const t of limpio.split(/[\n;|]+|\s\/\s|(?<!\d)\/|\/(?!\d)/).map((x) => x.replace(/^\s*(?:my\s+)?(?:code|name|years?|nombre|años)\s*[:=]\s*/i, '').trim()).filter(Boolean)) {
    if (!o.anos && /^(?:19|20)\d\d(?:\s*(?:[-–—/]|to|a)\s*(?:(?:19|20)?\d\d|now|today|hoy))?$/i.test(t)) { o.anos = t.replace(/\s*(?:[-–—/]|\bto\b|\ba\b)\s*/i, '–'); continue }
    const r = t.match(/^(.+?)\s*(?:[:=]|\s[-–—·]\s)\s*(.+)$/)
    if (r) { const q = leerLista(r[1], munros); if (q.hechas.length === 1) { o.rotulos.push([q.hechas[0], r[2].trim(), /^\d+$/.test(r[1].trim()) ? '' : r[1].trim()]); continue } if (q.dudas.length) { o.sobra.push(`${t} (${q.dudas[0].candidatos.join(' | ')})`); continue } }
    if (!o.nombre) {
      const m = t.match(/^(.*?)[\s,·]+((?:19|20)\d\d(?:\s*[-–—]\s*(?:19|20)\d\d)?)$/)      // «Fiona MacLeod 2014-2026»
      if (m && !o.anos && m[1].trim()) { o.nombre = m[1].trim(); o.anos = m[2].replace(/\s*[-–—]\s*/, '–') } else o.nombre = t
    } else o.sobra.push(t)
  }
  return o
}
