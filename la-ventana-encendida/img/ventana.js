// «La ventana encendida»: se toca la ventana y se enciende; la frase, los nombres y el día salen en su cielo. Lo que se escribe no sale del aparato:
// «La quiero» lo copia para pegarlo en la casilla de Etsy. Se monta con scripts/lamina-luz/web-ventana/haz.mjs (textos en textos.mjs).
const VENTA = window.MH_VENTA || null   // el enlace del anuncio: lo pone construir.mjs cuando la página está abierta
const $ = (s) => document.querySelector(s), D = window.TV, t = D.t, W = 3543, H = 4724
const PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches
const cuenta = (e) => { try { window.mhCuenta?.('ventana-' + e, true) } catch {} }
const escena = $('#escena'), lamina = $('#lamina'), dedo = $('#dedo'), noche = $('.noche'), luz = $('.luz'), detalle = $('.detalle')
const st = { e: 'noche', v: 0, luz: false }, E = () => D.esc[st.e]
const espera = (ms) => new Promise((r) => setTimeout(r, PARADO ? 0 : ms))
const marca = (q, b) => { for (const x of $(q).querySelectorAll('button')) x.setAttribute('aria-pressed', x === b) }
const arriba = () => { if (escena.getBoundingClientRect().top < -40) scrollTo({ top: 0, behavior: PARADO ? 'auto' : 'smooth' }) }

// ——— el día y la luna de aquella noche
function lee(s) {
  const m = s.trim().match(/^(\d{1,2})\s*[/.\- ]\s*(\d{1,2})\s*[/.\- ]\s*(\d{4}|\d{2})$/); if (!m) return null
  let d = +m[1], M = +m[2], a = +m[3]; if (m[3].length === 2) a += a > 30 ? 1900 : 2000; if (M > 12 && d <= 12) [d, M] = [M, d]
  const x = new Date(Date.UTC(a, M - 1, d, 21)); return M >= 1 && M <= 12 && x.getUTCDate() === d ? { d, M, a, x } : null
}
const fecha = (s) => { const q = lee(s); return q ? t.fecha.replace('{d}', q.d).replace('{m}', t.meses[q.M - 1]).replace('{a}', q.a) : s.trim() }
export function luna(x) {   // parte iluminada (de 0 a 1) y si crece, a las diez de la noche: fórmulas cortas, aciertan al uno o dos por ciento
  const r = Math.PI / 180, d = x / 864e5 + 2440587.5 - 2451545, S = (g) => Math.sin(g * r), M = 357.5291 + 0.98560028 * d, m = 134.963 + 13.064993 * d, e = 297.85 + 12.190749 * d
  const sol = 280.459 + 0.98564736 * d + 1.915 * S(M) + 0.02 * S(2 * M), lon = 218.316 + 13.176396 * d + 6.289 * S(m) - 1.274 * S(m - 2 * e) + 0.658 * S(2 * e) + 0.214 * S(2 * m) - 0.186 * S(M), lat = 5.128 * S(93.272 + 13.22935 * d)
  return { k: (1 - Math.cos(lat * r) * Math.cos((lon - sol) * r)) / 2, crece: S(lon - sol) > 0 }
}
function diLuna() {
  const q = lee($('#dia').value), p = $('#luna'); if (!q) { p.textContent = ''; return }
  const { k, crece } = luna(q.x), n = Math.round(k * 100); p.textContent = n < 3 ? t.luna.nueva : n > 97 ? t.luna.llena : (crece ? t.luna.sube : t.luna.baja).replace('{n}', n)
}

// ——— lo que va escrito en el cielo (los sitios y los cuerpos son los de la lámina: textos.json de cada escena)
const cv = document.createElement('canvas').getContext('2d')
const ancho = (s, k) => { cv.font = `400 ${k}px MHS`; return cv.measureText(s).width }
function renglones(s) {
  const F = E().textos.frase, M = F.ancho_maximo * W, K = F.cuerpo_maximo * W; let l = [s], k = Math.min(K, K * M / Math.max(1, ancho(s, K)))
  if (k < F.cuerpo_minimo * W && s.includes(' ')) {
    const w = s.split(' '); let b = null
    for (let i = 1; i < w.length; i++) { const o = [w.slice(0, i).join(' '), w.slice(i).join(' ')], a = Math.max(...o.map((x) => ancho(x, 100))); if (!b || a < b.a) b = { a, o } }
    l = b.o; k = Math.min(F.cuerpo_dos_lineas * W, 100 * M / b.a)
  }
  return { l, k }
}
function rotulos() {
  const T = E().textos, f = $('#frase').value.trim(), n = $('#nombres').value.trim(), d = fecha($('#dia').value), suyo = f || n || d, X = T.x * W, R = []
  const { l, k } = renglones(f || T.frase.texto), baja = (l.length - 1) * k * T.frase.interlinea
  l.forEach((x, i) => R.push({ x, X, Y: T.frase.y * H + i * k * T.frase.interlinea, k, f: 'MHS', c: T.frase.color, o: 1, ls: 0 }))
  const dos = suyo ? [n, d].filter(Boolean).join('   ·   ').toLocaleUpperCase(D.l) : T.nombres.texto
  if (dos) { const s = T.nombres, q = Math.min(1, s.ancho_maximo * W / anchoLargo(dos, s.cuerpo * W, s.espaciado)); R.push({ x: dos, X, Y: s.y * H + baja, k: s.cuerpo * W * q, f: 'MHN', c: s.color, o: s.opacidad, ls: s.espaciado }) }
  const p = T.pequena; R.push({ x: p.texto, X, Y: (dos ? p.y : T.nombres.y) * H + baja, k: p.cuerpo * W, f: 'MHN', c: p.color, o: p.opacidad, ls: p.espaciado })
  const c = T.credito; R.push({ x: c.texto, X: c.x * W, Y: c.y * H, k: c.cuerpo * W, f: 'MHN', c: c.color, o: c.opacidad, ls: c.espaciado, siempre: true })
  return R
}
function anchoLargo(s, k, ls) { cv.font = `400 ${k}px MHN`; return cv.measureText(s).width + s.length * ls * k }
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const linea = (r, clase) => `<text class="${clase}" x="${(r.X + r.ls * r.k / 2).toFixed(1)}" y="${r.Y.toFixed(1)}" text-anchor="middle" font-family="${r.f}" font-size="${r.k.toFixed(2)}" letter-spacing="${r.ls}em" fill="${r.c}" style="--o:${r.o}" xml:space="preserve">${esc(r.x)}</text>`
function pinta() {
  const T = E().textos, F = T.frase
  $('#letras').innerHTML = rotulos().map((r) => linea(r, r.siempre ? 'credito' : 'l')).join('') + linea({ x: t.toca, X: T.x * W, Y: F.y * H, k: F.cuerpo * W, f: 'MHS', c: F.color, o: 1, ls: 0 }, 'toca'); diLuna()
}

// ——— la luz
let reloj = 0
function enciende(si = !st.luz) { clearTimeout(reloj); st.luz = si; escena.classList.toggle('encendida', si); dedo.setAttribute('aria-pressed', si) }
dedo.addEventListener('click', () => { if (!st.luz) cuenta('enciende'); enciende() })
function coloca() {   // dónde está la ventana y dónde cae su luz
  const { toque: Q, zoom: z } = E(), p = (r) => [(r.x + r.ancho / 2) * 100 + '%', (r.y + r.alto / 2) * 100 + '%'], [vx, vy] = p(Q.ventana), [mx, my] = p(Q.mancha), r = Q.ventana_dedo
  for (const [k, v] of Object.entries({ '--vx': vx, '--vy': vy, '--mx': mx, '--my': my, '--rx': z[0] * 100 + '%', '--ry': z[1] * 100 + '%', '--rw': z[2] * 100 + '%' })) lamina.style.setProperty(k, v)
  Object.assign(dedo.style, { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.ancho * 100 + '%', height: r.alto * 100 + '%' }); detalle.classList.remove('lista'); detalle.removeAttribute('src')
}
const pon = (i, que) => { const S = E(), b = `${S.dir}${S.n}-${que}`; i.sizes = noche.sizes; i.srcset = `${b}-760.webp 760w, ${b}.webp 1400w`; i.src = `${b}.webp` }
async function cambia(e) {
  if (e === st.e) return arriba(); st.e = e; cuenta(e); marca('#horas', $(`#horas [data-h=${e}]`)); arriba(); escena.classList.add('cambia'); enciende(false)
  const a = new Image(), b = new Image(); pon(a, 'apagada'); pon(b, 'encendida'); await Promise.all([a.decode(), b.decode(), espera(260)]).catch(() => {}); if (st.e !== e) return
  pon(noche, 'apagada'); pon(luz, 'encendida'); coloca(); pinta(); cuelga(); escena.classList.remove('cambia'); if (st.v === 1) acerca(); await espera(750); if (st.e === e) enciende(true)
}
$('#horas').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) cambia(b.dataset.h) })

// ——— lámina, de cerca y en la pared: la misma lámina viva, movida
const HUECO = [[24.8, 13.175], [74.667, 12.575], [75.367, 63.075], [24.667, 63.275]]   // el hueco del marco en img/pared.webp, en tanto por ciento
function persp(w, h, q) {   // matriz que lleva el rectángulo w × h a esas cuatro esquinas
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join(',')})`
}
function cuelga() {
  const w = escena.clientWidth, h = escena.clientHeight, [rx, ry, rw] = E().zoom, k = 1 / rw, x = -rx * k * w, y = -ry * k * h
  lamina.style.transform = persp(w, h, st.v === 2 ? HUECO.map(([a, b]) => [a / 100 * w, b / 100 * h]) : st.v === 1 ? [[x, y], [x + k * w, y], [x + k * w, y + k * h], [x, y + k * h]] : [[0, 0], [w, 0], [w, h], [0, h]])
}
function acerca() { if (!detalle.getAttribute('src')) { detalle.onload = () => detalle.classList.add('lista'); detalle.src = `${E().dir}${E().n}-detalle.webp` } if (!st.luz) enciende(true) }
$('.vista').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return; st.v = +b.dataset.v; marca('.vista', b); escena.classList.toggle('enpared', st.v === 2); escena.classList.toggle('decerca', st.v === 1)
  if (st.v === 1) acerca(); cuelga(); if (st.v) cuenta(st.v === 1 ? 'cerca' : 'pared')
})
new ResizeObserver(cuelga).observe(escena)

// ——— lo que escribe
const di = (x) => { $('#aviso').textContent = x }
let escrito = false
for (const id of ['frase', 'nombres', 'dia']) {
  $('#' + id).addEventListener('input', () => { if (!escrito) { escrito = true; cuenta('escribe') } if (!st.luz) enciende(true); pinta() })
  $('#' + id).addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.target.blur(); arriba() } })
}
$('#frases').addEventListener('click', (ev) => { if (!ev.target.matches('button')) return; $('#frase').value = ev.target.textContent; if (!st.luz) enciende(true); pinta(); arriba(); cuenta('idea') })
const carta = $('a[href^="mailto:"]'), carta0 = carta.href
$('#calle').addEventListener('input', (ev) => { const v = ev.target.value.trim(); carta.href = carta0 + (v ? '&body=' + encodeURIComponent(v) : '') })
for (const x of document.querySelectorAll('[data-hasta]')) if (new Date() >= new Date(x.dataset.hasta)) x.remove()

// ——— mandarla y pedirla
async function imagen() {
  const S = E(), i = new Image(); i.src = `${S.dir}${S.n}-encendida.webp`; await i.decode(); const w = 1080, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = 1440; x.drawImage(i, 0, 0, w, 1440); x.scale(w / W, w / W); x.textBaseline = 'alphabetic'
  const R = rotulos(); R.push({ x: 'mattehaven.com', X: W / 2, Y: H * .972, k: 44, f: 'MHN', c: '#FBF5E8', o: .74, ls: .12 })
  for (const r of R) {
    x.font = `400 ${r.k}px ${r.f}`; x.fillStyle = r.c; x.globalAlpha = r.o; const s = r.ls * r.k, l = [...r.x]; let X = r.X - (x.measureText(r.x).width + s * (l.length - 1)) / 2
    if (!s) { x.fillText(r.x, X, r.Y); continue } for (const q of l) { x.fillText(q, X, r.Y); X += x.measureText(q).width + s }
  }
  return new Promise((r) => c.toBlob(r, 'image/jpeg', .92))
}
$('#manda').addEventListener('click', async () => {
  cuenta('manda'); const f = new File([await imagen()], t.fichero, { type: 'image/jpeg' })
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch {} return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); di(t.guardada)
})
function pedido() {   // cabe en la casilla de Etsy (300 letras)
  const p = t.pedido, v = (id) => $('#' + id).value.trim(), q = $('#gente input:checked')?.value
  return [`${p.calle}: ${v('calle') || p.falta}`, v('dia') && `${p.dia}: ${v('dia')}`, v('frase') && `${p.frase}: ${v('frase')}`, v('nombres') && `${p.nombres}: ${v('nombres')}`, `${p.dentro}: ${t.quienes[q].toLowerCase()}`, p.hora[st.e]].filter(Boolean).join(' · ').slice(0, 300)
}
$('#pedir').addEventListener('click', async () => {
  cuenta('pedir'); if (!VENTA) return di(t.cerrada); const url = VENTA[$('[name=f]:checked').value]
  try { await navigator.clipboard.writeText(pedido()); di(t.copiado); await espera(1100) } catch {} location.href = url
})

coloca(); cuelga(); await Promise.all([document.fonts.load('400 100px MHS'), document.fonts.load('400 40px MHN')]).catch(() => {}); pinta()
addEventListener('pageshow', () => { if (['frase', 'nombres', 'dia'].some((i) => $('#' + i).value)) enciende(true); pinta() })
reloj = setTimeout(() => { if (!st.luz) enciende(true) }, 7000)   // quien no la toque, la ve encenderse sola
window.mh = { st, enciende, cambia, imagen, pedido, luna, rotulos }; document.documentElement.dataset.lista = '1'
