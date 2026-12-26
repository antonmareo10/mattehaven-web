// Página «Vuestra historia, desde el espacio»: buscador de pueblos, lámina viva y letras. El motor es motor.js.
import { Tierra, encuadra, hora, arco, ecef, proy, visible, km, gmst, pideTejas, rectTeja } from './motor.js'
const $ = (q) => document.querySelector(q), AQUI = new URL('.', import.meta.url).href, W = 3543, H = 4724, PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches
const VENTA = window.MH_VENTA || null   // el enlace de su anuncio: lo pone construir.mjs cuando se abre (scripts/abre-pagina.mjs)
const FRASES = ['Donde tú vayas', 'Siempre en casa', 'Se fueron con lo puesto', 'Aquí empezó todo', 'Dos luces y un hilo', 'Cada uno en su cielo', 'Volveremos']
const EJ = [
  { s: [['Lugo', 43.012, -7.556], ['Buenos Aires', -34.613, -58.377]], m: 'h', f: 'Se fueron con lo puesto', n: 'Manuel y Carmen', d: '11/5/1951' },
  { s: [['Gijón', 43.536, -5.662], ['Roma', 41.892, 12.511]], m: 'h', f: 'Donde tú vayas', n: 'Laura & Pablo', d: '12/9/2026' },
  { s: [['Villaviciosa', 43.481, -5.436], ['Madrid', 40.417, -3.703], ['Bruselas', 50.85, 4.349], ['Barcelona', 41.389, 2.159], ['Dublín', 53.333, -6.249]], m: 'e', f: 'Siempre en casa', n: 'Familia Prida', d: '15/8/2026' },
]
const st = { s: [null, null], m: 'h', f: '', n: '', d: '', demo: true, ie: 0 }
const norm = (s) => s.toLowerCase().replaceAll('ß', 'ss').replaceAll('ø', 'o').replaceAll('ł', 'l').replaceAll('æ', 'ae').replaceAll('đ', 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const cuenta = (e) => { try { window.mhCuenta?.('espacio-' + e, true) } catch {} }

// ——— letras de la lámina: la misma tabla vale para la pantalla y para la imagen que se comparte
const medidor = document.createElement('canvas').getContext('2d'), CREMA = '#FBF5E8'
const letra = (i) => `${i.p || 600} ${i.t}px ${i.l || 'MHS'}`, largo = (i) => { medidor.font = letra(i); return medidor.measureText(i.x).width + (i.ls || 0) * i.t * [...i.x].length }
const cabe = (i, max, min = 90) => { while (i.t > min && largo(i) > max) i.t -= 4; return i }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
function fecha(t) {
  const m = /^\s*(\d{1,2})\s*[/.\- ]\s*(\d{1,2})\s*[/.\- ]\s*(\d{2,4})\s*$/.exec(t || ''); if (m) { let [, d, me, a] = m.map(Number); if (a < 100) a += a < 40 ? 2000 : 1900; const f = new Date(Date.UTC(a, me - 1, d)); if (me >= 1 && me <= 12 && f.getUTCDate() === d) return { a: String(a), dia: `${d} de ${MES[me - 1]}`, iso: `${a}-${String(me).padStart(2, '0')}-${String(d).padStart(2, '0')}` } }
  const a = /(\d{4})/.exec(t || ''); return a ? { a: (t || '').trim().slice(0, 12), dia: '', iso: `${a[1]}-06-21` } : { a: (t || '').trim().slice(0, 12), dia: '', iso: '2026-06-21' }
}
const mil = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
function textos(o) {
  const s = o.s.filter(Boolean), tr = tramos(s, o.m), total = tr.reduce((q, [i, j]) => q + km(s[i].slice(1), s[j].slice(1)), 0), f = fecha(o.d), T = []
  const auto = s.length > 1 ? (o.m === 'e' && s.length > 2 ? `Todos desde ${s[0][0]}` : `De ${s[0][0]} a ${s[s.length - 1][0]}`) : s.length ? s[0][0] : ''
  T.push({ k: 'titulo', ...cabe({ x: o.f || auto, t: 330 }, W - 424, 150), X: W / 2, Y: 620, a: 'middle', c: '#FFFDF8' })
  const n = { k: 'nombres', x: o.n || (o.demo ? '' : 'Vuestros nombres'), t: 236, p: 400, X: 212, Y: 4330, c: CREMA, op: o.n || o.demo ? 1 : .42 }, a = { k: 'ano', x: f.a, t: 236, p: 400, X: W - 212, Y: 4330, a: 'end', c: CREMA }
  while (n.t > 90 && largo(n) + largo(a) > W - 424 - 260) { n.t -= 4; a.t -= 4 } T.push(n); if (f.a) T.push(a)
  const D = { p: 600, l: 'MHN', t: 56, ls: .24, c: CREMA, Y: 4462 }; let dato = ''
  if (s.length === 2) dato = `De ${s[0][0]} a ${s[1][0]} · ${mil(total)} km`; else if (s.length > 2) dato = o.m === 'e' ? `Todos los hilos salen de ${s[0][0]}` : `${s.map((q) => q[0]).join(' · ')}`
  if (dato) { const i = { ...D, k: 'dato', x: dato.toLocaleUpperCase('es'), X: 212 }; if (largo(i) > W - 424 - (f.dia ? 1000 : 0)) i.x = `${s.length} sitios · ${mil(total)} km`.toLocaleUpperCase('es'); T.push(cabe(i, W - 424 - (f.dia ? 1000 : 0), 34)) }
  if (f.dia) T.push({ ...D, k: 'dia', x: f.dia.toLocaleUpperCase('es'), X: W - 212 + 13, a: 'end' }); return T
}
function rotulos(o, C) {   // el nombre de cada sitio, al lado de su luz
  const s = o.s.filter(Boolean), P = s.map((q) => proy(C, ecef(q[1], q[2], 4))), cx = P.reduce((a, p) => a + p[0], 0) / P.length, R = []
  s.forEach((q, i) => {
    if (s.findIndex((z) => z[0] === q[0] && z[1] === q[1]) < i || !visible(C, ecef(q[1], q[2], 4))) return
    const [x, y] = P[i], it = { x: q[0], t: 92, X: 0, Y: y * H + 28, c: '#FFF6E2', i }, l = largo(it); let izq = x < cx || (s.length === 1 && x > .5)
    if (izq && x * W - l - 60 < 130) izq = false; if (!izq && x * W + l + 60 > W - 130) izq = true
    it.X = x * W + (izq ? -58 : 58); it.a = izq ? 'end' : 'start'; const caja = () => [izq ? it.X - l : it.X, it.Y - 74, izq ? it.X : it.X + l, it.Y + 22]
    for (const dy of [0, -96, 96, -180, 180]) { it.Y = y * H + 28 + dy; const [a, b, c, d] = caja(); if (!R.some((z) => a < z.b[2] + 20 && c > z.b[0] - 20 && b < z.b[3] + 6 && d > z.b[1] - 6)) break } it.b = caja(); R.push(it)
  }); return R
}
const NS = 'http://www.w3.org/2000/svg', svg = $('#letras'), esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const tag = (i, extra = '') => `<text x="${i.X.toFixed(1)}" y="${i.Y.toFixed(1)}" text-anchor="${i.a || 'start'}" font-family="${i.l || 'MHS'}" font-weight="${i.p || 600}" font-size="${i.t}" fill="${i.c}"${i.ls ? ` letter-spacing="${(i.ls * i.t).toFixed(1)}"` : ''}${i.op != null && i.op < 1 ? ` opacity="${i.op}"` : ''}${extra}>${esc(i.x)}</text>`
const FONDO = `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070C16" stop-opacity="0"/><stop offset=".6" stop-color="#070C16" stop-opacity=".45"/><stop offset="1" stop-color="#070C16" stop-opacity=".62"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1420" stop-opacity=".3"/><stop offset="1" stop-color="#0B1420" stop-opacity="0"/></linearGradient><filter id="s" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="22"/></filter></defs><rect y="3500" width="${W}" height="${H - 3500}" fill="url(#a)"/><rect width="${W}" height="600" fill="url(#b)"/>`
svg.innerHTML = `${FONDO}<g id="gr"></g><g id="gt"></g>`
const gr = svg.querySelector('#gr'), gt = svg.querySelector('#gt')
const ponTextos = (o) => { gt.innerHTML = textos(o).map((i) => tag(i)).join('') }
const ponRotulos = (o, C, v) => { gr.innerHTML = rotulos(o, C).map((i) => { const q = v ? v[i.i] : 1; return q > .02 ? `<g opacity="${q.toFixed(2)}">${tag({ ...i, c: '#070C16' }, ' filter="url(#s)" stroke="#070C16" stroke-width="26"')}${tag(i)}</g>` : '' }).join('') }

// ——— cámara y vuelo
const tramos = (s, m) => s.length < 2 ? [] : m === 'e' ? s.slice(1).map((_, i) => [0, i + 1]) : s.slice(1).map((_, i) => [i, i + 1])
const lienzo = $('#cielo'); let T = null, cam = null, tiempo = 0, vuelo = null, puesto = null, raf = 0
function plan(o) {
  const s = o.s.filter(Boolean), P = s.map((q) => [q[1], q[2]]), tr = tramos(s, o.m); if (!P.length) return null
  const D = P.length > 1 ? Math.max(...tr.map(([i, j]) => km(P[i], P[j]))) : 0, al = D > 5200 ? .16 : o.m === 'e' ? .10 : .12, E = encuadra(P, tr, { arco: al }); if (P.length === 1) { E.altura = 820; E.atras = 900 }
  return { o: { ...o, s }, E, t: hora(fecha(o.d).iso, E), hilos: tr.map(([i, j]) => ({ puntos: arco(P[i], P[j], al, 260), fin: 1, i, j })), nudos: P.map((p) => ({ p: ecef(...p, 4), v: 1 })) }
}
const suave = (x) => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, lim = (x) => Math.max(0, Math.min(1, x))
function mezcla(A, B, u) {
  const q = (E) => E.atras / (6371 * Math.acos(6371 / (6371 + E.altura))), a = ecef(...A.mira), b = ecef(...B.mira), w = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), f = w < 1e-5 ? [1 - u, u] : [Math.sin((1 - u) * w) / Math.sin(w), Math.sin(u * w) / Math.sin(w)], m = [0, 1, 2].map((i) => a[i] * f[0] + b[i] * f[1]), alto = Math.exp(Math.log(A.altura) * (1 - u) + Math.log(B.altura) * u + Math.sin(Math.PI * u) * Math.min(.9, w * 1.1)), dr = ((B.rumbo - A.rumbo + 540) % 360) - 180
  return { fov: B.fov, horizonte: B.horizonte, altura: alto, atras: (q(A) * (1 - u) + q(B) * u) * 6371 * Math.acos(6371 / (6371 + alto)), rumbo: A.rumbo + dr * u, mira: [Math.asin(m[2] / Math.hypot(...m)) * 180 / Math.PI, Math.atan2(m[1], m[0]) * 180 / Math.PI] }
}
// ——— mapas finos de la zona: se piden al salir hacia ella y entran fundiéndose, de uno en uno para no dar tirones
let HAY = new Set(); const TJ = { pide: '', cola: null, i: 0, meta: 0 }
async function tejasPara(E) {
  const L = HAY.size ? pideTejas(E, HAY) : [], k = [...L].sort().join(' '); if (k === TJ.pide) return; TJ.pide = k; TJ.meta = 0; TJ.cola = null; if (!L.length) return
  const B = (await Promise.all(L.map(async (q) => { try { return [await trae(`t-${q}.avif`, 'img'), rectTeja(q)] } catch { return null } }))).filter(Boolean); if (TJ.pide !== k || !B.length) return B.forEach((b) => b[0].close?.()); TJ.cola = B; TJ.i = 0; if (!raf) anda()
}
function tejasPaso(ms) {   // un paso por cuadro; dice si aún se mueve algo
  if (TJ.cola && T.vt <= 0) { const q = TJ.cola[TJ.i]; if (q) { T.nt = 0; T.teja(TJ.i++, ...q); q[0].close?.() } else { T.tejasListas(TJ.i); TJ.cola = null; TJ.meta = 1 } return true }
  const a = T.vt || 0, m = TJ.cola ? 0 : TJ.meta; if (a === m) return !!TJ.cola; T.vt = a < m ? Math.min(m, a + ms / 450) : Math.max(m, a - ms / 220); return true
}
function anda() { let b = performance.now(); const c = (a) => { const ms = Math.min(60, a - b); b = a; if (vuela) return; if (tejasPaso(ms)) { quieta(); requestAnimationFrame(c) } }; requestAnimationFrame(c) }
let vuela = false
function pintaYa(p, E, t, h, n) { const C = T.pinta(E, t, h, n); cam = E; tiempo = t; return C }
function quieta() { if (!puesto || !T || !T.t) return; const C = pintaYa(puesto, puesto.E, puesto.t, puesto.hilos, puesto.nudos); ponTextos(puesto.o); ponRotulos(puesto.o, C) }
function ve(o, { con = true } = {}) {
  const p = plan(o); if (!p || !T) return; puesto = p; ponTextos(p.o); cancelAnimationFrame(raf); raf = 0; vuela = false; tejasPara(p.E)
  if (!con || PARADO || !cam) { if (!cam && !PARADO && con) cam = { ...p.E, altura: Math.min(16000, p.E.altura * 1.9), rumbo: p.E.rumbo - 14 }; else { quieta(); return anda() } }
  const A = cam, gA = gmst(tiempo || p.t), gB = gmst(p.t), tA = p.t - (((gB - gA + 540) % 360) - 180) / 360.9856 * 864e5, t0 = performance.now(), cambia = Math.abs(Math.log(A.altura / p.E.altura)) + Math.hypot(A.mira[0] - p.E.mira[0], A.mira[1] - p.E.mira[1]) / 40 > .08, DV = cambia ? 2600 : 500, D1 = 1250, paso = p.o.m === 'e' ? 130 : 850, ini = DV * .62, fin = ini + (p.hilos.length ? (p.hilos.length - 1) * paso + D1 : 500) + 350
  let ant = t0, lentos = 0, n = 0; vuela = true
  const cuadro = (a) => {
    const ms = a - ant; ant = a; if (++n > 3 && n < 24 && ms > 42 && ++lentos === 8 && !ligero) { ligero = true; talla() } tejasPaso(Math.min(60, ms)); const t = a - t0, u = suave(lim(t / DV)), E = mezcla(A, p.E, u), h = p.hilos.map((q, i) => ({ ...q, fin: suave(lim((t - ini - i * paso) / D1)) })), v = p.nudos.map((_, k) => { const de = p.hilos.findIndex((q) => q.j === k), ll = de < 0 ? ini - 300 : ini + de * paso + D1 * .82; return lim((t - ll) / 380) })
    if (t >= fin) { raf = 0; vuela = false; quieta(); anda(); if (st.demo) sigue(); return } const C = pintaYa(p, E, tA + (p.t - tA) * u, h, p.nudos.map((n, k) => ({ ...n, v: v[k] }))); ponRotulos(p.o, C, v); raf = requestAnimationFrame(cuadro)
  }; raf = requestAnimationFrame(cuadro)
}
let reloj = 0; const sigue = () => { clearTimeout(reloj); reloj = setTimeout(() => { if (!st.demo || document.hidden) return sigue(); st.ie = (st.ie + 1) % EJ.length; ve({ ...EJ[st.ie], demo: true }) }, 5200) }
const mia = () => { if (st.demo) { st.demo = false; clearTimeout(reloj); cuenta('empieza') } }
function rehaz(con = true) { const n = st.s.filter(Boolean).length; $('#modo').hidden = n < 3; if (n) ve({ ...st, demo: false }, { con }); guarda() }
const soloTextos = () => { if (st.s.some(Boolean)) { ponTextos({ ...st, demo: false }); if (puesto) puesto.o = { ...st, s: st.s.filter(Boolean), demo: false } } else ponTextos({ ...EJ[st.ie], ...(st.f ? { f: st.f } : {}), ...(st.n ? { n: st.n } : {}), ...(st.d ? { d: st.d } : {}), demo: true }); guarda() }

// ——— buscador: un solo fichero de pueblos, y se pide el trocito de esas letras
let IND = null; const TR = new Map(), PAIS = (() => { try { const d = new Intl.DisplayNames('es', { type: 'region' }); return (c) => d.of(c) } catch { return (c) => c } })()
async function indice() { if (!IND) { const l = await (await fetch(AQUI + 'sitios.json')).json(); IND = new Map(); let o = 0; for (const [k, n] of l) { IND.set(k, [o, n]); o += n } } return IND }
const ART = /^(l|el|la|los|las|els|les|o|a|os|as|es|sa|ses) (?=\w{3})/
async function trozo(k) { if (TR.has(k)) return TR.get(k); const [o, n] = (await indice()).get(k), r = await fetch(AQUI + 'sitios.bin', { headers: { Range: `bytes=${o}-${o + n - 1}` } }), b = await r.arrayBuffer(), t = new TextDecoder().decode(r.status === 206 ? b : b.slice(o, o + n)).split('\n').map((l) => { const [x, la, lo, c, z, p] = l.split('|'), q = norm(x); return { n: x, la: +la, lo: +lo, c, z, q, q2: q.replace(ART, ''), p: (p.charCodeAt(0) - 48) / 5 + (c === 'ES' ? 1.8 : 0) } }); TR.set(k, t); return t }
async function busca(t) {
  const q = norm(t); if (q.length < 2) return []; const I = await indice(), c = (s) => s.replaceAll(' ', '_'); let L = []
  for (let n = Math.min(q.length, 24); n >= 2; n--) if (I.has('s-' + c(q.slice(0, n)))) { L = await trozo('s-' + c(q.slice(0, n))); break }
  if (!L.length) { const e = I.has('s-' + c(q) + '-') ? await trozo('s-' + c(q) + '-') : [], u = I.has('t-' + c(q)) ? await trozo('t-' + c(q)) : []; L = [...e, ...u] }
  const v = new Set(), nota = (s) => s.p + (s.q === q ? 1.5 : s.q2 === q ? 1.2 : 0); return L.filter((s) => s.q.startsWith(q) || s.q2.startsWith(q)).sort((a, b) => nota(b) - nota(a)).filter((s) => { const k = s.la.toFixed(1) + s.lo.toFixed(1), n = s.n + s.z + s.c; if (v.has(k) || v.has(n)) return false; v.add(k).add(n); return true }).slice(0, 7)
}
const donde = (s, R) => { const z = (s.z || '').replace(/^Prov[ií]n[cz]ia (de |d['’])/i, ''); return s.c === 'ES' ? z || 'España' : (z && R.some((q) => q !== s && q.q === s.q && q.c === s.c) ? z + ', ' : '') + PAIS(s.c) }
// quien llega por mattehaven.com/pueblo viene del vídeo: la misma pregunta que acaba de oír
const PUEBLO = location.hash === '#pueblo'; if (PUEBLO) { $('h1').textContent = '¿De dónde a dónde fueron los tuyos?'; $('.sub').textContent = 'Escribe el pueblo del que salieron y adónde llegaron. Lo ves al momento.'; setTimeout(() => cuenta('pueblo'), 1200) }
const UL = $('#sitios'), PH = PUEBLO ? ['El pueblo del que salieron', 'Adónde fueron', 'Y después'] : ['El primer sitio', 'El segundo', 'Otro sitio más']
function filas() {
  UL.innerHTML = st.s.map((s, i) => `<li class="${s ? 'puesto' : ''}"><div class="campo"><label class="oculto" for="s${i}">Sitio ${i + 1}</label><input id="s${i}" data-i="${i}" autocomplete="off" autocapitalize="words" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="l${i}" aria-autocomplete="list" placeholder="${PH[Math.min(i, 2)]}" value="${s ? esc(s[0]).replaceAll('"', '&quot;') : ''}">${i > 1 || s ? `<button type="button" class="quita" data-q="${i}" aria-label="Quitar este sitio">×</button>` : ''}<ul class="lista" id="l${i}" role="listbox" aria-label="Sitios" hidden></ul></div></li>`).join(''); $('#otro').hidden = st.s.length >= 9
}
let pide = 0
const cierra = (inp) => { const l = $('#l' + inp.dataset.i); l.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant') }
async function abre(inp) {
  const i = inp.dataset.i, l = $('#l' + i), yo = ++pide; if (norm(inp.value).length < 2) return cierra(inp); let R = []; try { R = await busca(inp.value) } catch { return } if (yo !== pide || !inp.isConnected) return
  l.R = R; l.k = R.length ? 0 : -1; l.innerHTML = R.length ? R.map((s, k) => `<li id="l${i}-${k}" role="option" data-k="${k}" aria-selected="${k === 0}"><b>${esc(s.n)}</b><span>${esc(donde(s, R))}</span></li>`).join('') : '<li class="nada">No me sale. Prueba con el pueblo grande más cercano: en la lámina pondremos el tuyo.</li>'; l.hidden = false; inp.setAttribute('aria-expanded', 'true')
}
function elige(inp, k) { const i = +inp.dataset.i, s = $('#l' + i).R?.[k]; if (!s) return; mia(); st.s[i] = [s.n, s.la, s.lo]; cierra(inp); filas(); cuenta('sitio' + (i + 1)); const j = st.s.findIndex((x) => !x)
  if (j >= 0) { rehaz(); return $('#s' + j).focus({ preventScroll: true }) } document.activeElement?.blur?.(); if (escena.getBoundingClientRect().top < -40) { scrollTo({ top: 0, behavior: PARADO ? 'auto' : 'smooth' }); setTimeout(rehaz, PARADO ? 0 : 420) } else rehaz()
}
UL.addEventListener('focusin', (e) => { if (e.target.matches('input')) { if (e.target.value && st.s[+e.target.dataset.i]) e.target.select() } })
UL.addEventListener('input', (e) => { mia(); abre(e.target) })
UL.addEventListener('keydown', (e) => { const inp = e.target.closest('input'); if (!inp) return; const l = $('#l' + inp.dataset.i); if (l.hidden || !l.R?.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l.k = (l.k + (e.key === 'ArrowDown' ? 1 : -1) + l.R.length) % l.R.length; [...l.children].forEach((c, k) => c.setAttribute('aria-selected', k === l.k)); l.children[l.k].scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', l.children[l.k].id) } else if (e.key === 'Enter') { e.preventDefault(); elige(inp, l.k) } else if (e.key === 'Escape') cierra(inp) })
UL.addEventListener('pointerdown', (e) => { const li = e.target.closest('.lista li[data-k]'); if (li) { e.preventDefault(); elige(li.closest('.campo').querySelector('input'), +li.dataset.k) } })
UL.addEventListener('focusout', (e) => { if (e.target.matches('input')) { const i = +e.target.dataset.i; setTimeout(() => { if (e.target.isConnected && document.activeElement !== e.target) { cierra(e.target); if (st.s[i]) e.target.value = st.s[i][0] } }, 120) } })
UL.addEventListener('click', (e) => { const b = e.target.closest('.quita'); if (!b) return; mia(); const i = +b.dataset.q; if (st.s.length > 2) st.s.splice(i, 1); else st.s[i] = null; filas(); rehaz(); if (st.s.length <= 2) $('#s' + Math.min(i, st.s.length - 1)).focus() })
$('#otro').addEventListener('click', () => { mia(); st.s.push(null); filas(); $('#s' + (st.s.length - 1)).focus() })
$('#modo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.m = b.dataset.m; marca('#modo', b); rehaz() })
const marca = (q, b) => { for (const x of $(q).querySelectorAll('button')) x.setAttribute('aria-pressed', x === b) }
$('#frases').innerHTML = FRASES.map((f) => `<button type="button">${f}</button>`).join('')
$('#frases').addEventListener('click', (e) => { if (!e.target.matches('button')) return; $('#frase').value = st.f = e.target.textContent; mia2(); soloTextos() })
const mia2 = () => { if (st.demo) { st.demo = false; clearTimeout(reloj) } }
$('#frase').addEventListener('input', (e) => { mia2(); st.f = e.target.value.trimStart(); soloTextos() })
$('#nombres').addEventListener('input', (e) => { mia2(); st.n = e.target.value.trimStart(); soloTextos() })
$('#fecha').addEventListener('input', (e) => { mia2(); st.d = e.target.value; soloTextos() })
$('#fecha').addEventListener('change', () => { if (st.s.some(Boolean)) rehaz(false) })

// ——— en la pared: el lienzo vivo, puesto en perspectiva dentro del marco de la foto
const HUECO = [[24.8, 13.175], [74.667, 12.575], [75.367, 63.075], [24.667, 63.275]], escena = $('#escena'), lamina = $('#lamina')
function persp(w, h, q) {   // matriz que lleva el rectángulo w × h a esas cuatro esquinas
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join(',')})`
}
function cuelga() { const w = escena.clientWidth, h = escena.clientHeight, si = escena.classList.contains('enpared'); lamina.style.transform = si ? persp(w, h, HUECO.map(([x, y]) => [x / 100 * w, y / 100 * h])) : persp(w, h, [[0, 0], [w, 0], [w, h], [0, h]]) }
$('.vista').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; marca('.vista', b); escena.classList.toggle('enpared', b.dataset.v === '1'); cuelga(); if (b.dataset.v === '1') cuenta('pared') })

// ——— compartir y pedir
const di = (t) => { $('#aviso').textContent = t }
const actual = () => st.s.filter(Boolean).length > 1 ? { ...st, s: st.s.filter(Boolean), demo: false } : null
async function imagen() {
  const o = puesto.o, w = 1080, h = 1440, c = document.createElement('canvas'), x = c.getContext('2d'), ow = lienzo.width, oh = lienzo.height; c.width = w; c.height = h; lienzo.width = w; lienzo.height = h; const C = T.pinta(puesto.E, puesto.t, puesto.hilos, puesto.nudos); x.drawImage(lienzo, 0, 0); lienzo.width = ow; lienzo.height = oh; quieta(); x.scale(w / W, w / W)
  let g = x.createLinearGradient(0, 3500, 0, H); g.addColorStop(0, 'rgba(7,12,22,0)'); g.addColorStop(.6, 'rgba(7,12,22,.45)'); g.addColorStop(1, 'rgba(7,12,22,.62)'); x.fillStyle = g; x.fillRect(0, 3500, W, H - 3500); g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, 'rgba(11,20,32,.3)'); g.addColorStop(1, 'rgba(11,20,32,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 600)
  const pon = (i) => { x.font = letra(i); x.fillStyle = i.c; x.textBaseline = 'alphabetic'; const s = (i.ls || 0) * i.t; let X = i.X - (i.a === 'end' ? largo(i) : i.a === 'middle' ? largo(i) / 2 : 0); if (!s) return x.fillText(i.x, X, i.Y); for (const q of i.x) { x.fillText(q, X, i.Y); X += x.measureText(q).width + s } }
  for (const i of rotulos(o, C)) { x.shadowColor = 'rgba(7,12,22,.95)'; x.shadowBlur = 26; pon(i); pon(i) } x.shadowBlur = 0; for (const i of textos({ ...o, n: o.n, demo: true })) pon(i); pon({ x: 'mattehaven.com', t: 44, p: 600, l: 'MHN', ls: .12, X: W / 2, Y: 4640, a: 'middle', c: 'rgba(251,245,232,.72)' })
  return new Promise((r) => c.toBlob(r, 'image/jpeg', .92))
}
$('#manda').addEventListener('click', async () => {
  if (!actual() && !st.demo) return di('Pon antes los dos sitios.'); cuenta('manda'); const f = new File([await imagen()], 'desde-el-espacio.jpg', { type: 'image/jpeg' })
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch {} return } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); di('Te la he guardado en Descargas.')
})
$('#pedir').addEventListener('click', () => { if (!actual()) { di('Pon antes los dos sitios.'); return $('#s' + Math.max(0, st.s.findIndex((x) => !x)))?.focus() } cuenta('pedir'); if (!VENTA) return di('Todavía no está a la venta: esta página es para verla.'); location.href = VENTA[document.querySelector('[name=f]:checked').value] })

// ——— el enlace guarda lo escrito, y solo en la dirección de quien lo abre
function guarda() { const s = st.s.filter(Boolean); if (!s.length) return; const q = new URLSearchParams({ s: s.map((x) => `${x[0]},${x[1]},${x[2]}`).join(';'), m: st.m, f: st.f, n: st.n, d: st.d }); history.replaceState(null, '', '#' + q) }
function recupera() { try { const q = new URLSearchParams(location.hash.slice(1)), s = (q.get('s') || '').split(';').map((x) => { const p = x.split(','), lo = +p.pop(), la = +p.pop(); return [p.join(',').slice(0, 40), la, lo] }).filter((x) => x[0] && Math.abs(x[1]) <= 85 && Math.abs(x[2]) <= 180); if (!s.length) return false; st.s = s.slice(0, 9); while (st.s.length < 2) st.s.push(null); st.m = q.get('m') === 'e' ? 'e' : 'h'; for (const [k, id] of [['f', 'frase'], ['n', 'nombres'], ['d', 'fecha']]) $('#' + id).value = st[k] = (q.get(k) || '').slice(0, 34); st.demo = false; marca('#modo', $(`#modo [data-m=${st.m}]`)); return true } catch { return false } }
let ligero = false
function talla() { const r = ligero ? 1 : Math.min(devicePixelRatio || 1, 2), w = Math.round(Math.min(1400, escena.clientWidth * r)), h = Math.round(w * 4 / 3); if (Math.abs(lienzo.width - w) > 2) { lienzo.width = w; lienzo.height = h; if (!raf) quieta() } cuelga() }
const trae = async (f, q) => { const r = await fetch(AQUI + f); if (!r.ok) throw new Error(f); return q === 'img' ? createImageBitmap(await r.blob()) : r.arrayBuffer() }

const suyo = recupera(); filas(); cuelga(); $('#modo').hidden = st.s.filter(Boolean).length < 3
await Promise.all([document.fonts.load('600 100px MHS'), document.fonts.load('400 100px MHS'), document.fonts.load('600 40px MHN')]).catch(() => {})
ponTextos(suyo ? { ...st, demo: false } : { ...EJ[0], demo: true })
try {
  T = new Tierra(lienzo); talla(); const [a, b, c] = await Promise.all([trae('tierra-2048.jpg', 'img'), trae('luces.bin'), trae('estrellas.bin'), navigator.connection?.saveData ? 0 : fetch(AQUI + 't.json').then((r) => r.json()).then((l) => { HAY = new Set(l.map((q) => q.join('-'))) }).catch(() => {})]); T.mundo(a); T.luces(b); T.estrellas(c)
  $('#poster').style.opacity = 0; if (suyo) ve({ ...st }); else { cam = plan(EJ[0]).E; ve({ ...EJ[0], demo: true }) }
  new ResizeObserver(() => talla()).observe(escena); lienzo.addEventListener('webglcontextlost', () => { $('#poster').style.opacity = 1 })
  if (!navigator.connection?.saveData) setTimeout(async () => { try { T.mundo(await trae('tierra-4096.jpg', 'img')); if (!raf) quieta() } catch {} }, 1500)
} catch (e) { console.warn('sin WebGL2:', e.message); di('Este navegador no puede dibujar la Tierra en vivo. Prueba con otro.') }
window.mh = { st, ve, busca, imagen, plan }; document.documentElement.dataset.lista = '1'
