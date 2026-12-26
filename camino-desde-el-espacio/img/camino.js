// Página «Tu Camino, desde el espacio». La foto es la de la imprenta con todos los caminos apagados; encima se suma, aparte, la luz del que hizo cada uno, y avanza
// desde el pueblo del que salió hasta Santiago. Las capas y camino.json salen de web_camino.py.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], AQUI = new URL('.', import.meta.url).href, W = 3543, H = 4724, PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches
const VENTA = window.MH_VENTA || null   // el enlace de su anuncio: lo pone construir.mjs cuando se abre (scripts/abre-pagina.mjs)
const cuenta = (e) => { try { window.mhCuenta?.('camino-' + e, true) } catch {} }
const HASH = new URLSearchParams(location.hash.slice(1)), ID = HASH.get('l') || (/^(es|ca|gl|eu)\b/i.test(navigator.language || 'es') ? 'es' : 'en')
const TX = {
  es: { h1: 'Tu Camino, visto desde el espacio', sub: 'Elige tu ruta y desde dónde. Tu luz llega hasta Santiago.', q1: '¿Qué Camino es el tuyo?', q2: '¿Desde dónde?', otros: 'Otros caminos', nom: 'Tu nombre, o el de quien se lo regalas', nomV: 'Tu nombre', nomP: 'Marta Rueda', sal: 'Salida', lle: 'Llegada', salP: '19/8/2026', lleP: '23/9/2026 o 2026', enm: 'Enmarcada', enmS: '30 × 40 cm, marco de madera, lista para colgar', lam: 'Solo la lámina', lamS: '30 × 40 cm, papel mate', grande: 'También en grande, con marco negro: 45 × 60 cm por 109 € y 60 × 80 cm por 149 €.', pedir: 'La quiero en mi pared', manda: 'Mándala', aviso: 'Envío a España incluido. Antes de imprimirla te mando la prueba y me dices qué cambiar.', reyes: ' ¿Para Reyes? La lámina llega después, pero ese día le das una tarjeta con su dibujo: te la mando yo.', noventa: 'Sale a la venta el 31 de diciembre. Mientras, puedes guardártela.', copiado: 'Te he copiado tus datos: pégalos en la casilla del pedido.', guardada: 'Te la he guardado en Descargas.', v0: 'La lámina', v1: 'En la pared', pueblo: '¿No está tu pueblo? Elige el más cercano y dime el tuyo al pedirla: la luz empezará donde empezaste tú.', cerca: 'Un trozo de la lámina, de cerca: el Camino Francés entero, del Pirineo a Santiago. Abajo a la izquierda, Madrid.', noche: 'En la tuya, las estrellas, las nubes y las luces de los pueblos son las de la noche en que llegaste.', pie: 'Los satélites de la NASA fotografían las nubes cada día desde el año 2000 y las luces cada noche desde 2012; donde estaba nublado van las de la última noche despejada, y si llegaste antes, las de ahora. Cuentan que cada raya de la concha es un camino, y que todos acaban en el mismo sitio. Los kilómetros son los que se suelen contar: si en tu certificado pone otra cifra, pongo la tuya. Rutas: © colaboradores de OpenStreetMap. Foto de la concha: Jonathan Jackson, © The Trustees of the Natural History Museum, London, CC BY 4.0, modificada. MatteHaven no tiene relación con la NASA ni con la Catedral. No guardo nada de lo que escribes.', desde: 'desde', preg: '¿De dónde saliste tú?', tit: 'Camino de Santiago', no: 'No he podido cargar el mapa. Prueba a recargar la página.' },
  en: { h1: 'Your Camino, seen from space', sub: 'Pick your route and where it starts. Your light goes all the way to Santiago.', q1: 'Which Camino is yours?', q2: 'Starting where?', otros: 'Other routes', nom: 'Your name, or the name of whoever it is for', nomV: 'Your name', nomP: 'Claire Novak', sal: 'Start', lle: 'Arrival', salP: '2026-08-19', lleP: '2026-09-23 or 2026', enm: 'Framed', enmS: '30 × 40 cm (12 × 16 in), wood frame, ready to hang', lam: 'Print only', lamS: '30 × 40 cm (12 × 16 in), matte paper', grande: 'Also large, in a black frame: 45 × 60 cm (18 × 24 in) for €109 and 60 × 80 cm (24 × 32 in) for €149.', pedir: 'I want it on my wall', manda: 'Send it', aviso: 'You see a proof before anything is printed, and you tell me what to change.', reyes: '', noventa: 'On sale from 31 December. You can already save yours.', copiado: 'I copied your details: paste them in the order box.', guardada: 'Saved to your downloads.', v0: 'The print', v1: 'On the wall', pueblo: 'Is your town missing? Pick the nearest one and tell me yours when you order: the light will start where you did.', cerca: 'A piece of the print, up close: the whole Camino Francés, from the Pyrenees to Santiago. Bottom left, Madrid.', noche: 'In yours, the stars, the clouds and the lights of the towns are the ones of the night you arrived.', pie: 'NASA satellites have photographed the clouds every day since 2000 and the lights every night since 2012; under a cloud you get the last clear night, and if you arrived before that, the lights of today. They say every ridge of the scallop shell is a road, and that they all end in the same place. Distances are the usual ones: if your certificate says something else, I use yours. Routes: © OpenStreetMap contributors. Shell photo: Jonathan Jackson, © The Trustees of the Natural History Museum, London, CC BY 4.0, modified. MatteHaven has no relation with NASA or the Cathedral. Nothing you type is stored.', desde: 'from', preg: 'Where did you start?', tit: 'Camino de Santiago', no: 'The map did not load. Please reload the page.' },
}, t = TX[ID] || TX.es
document.documentElement.lang = TX[ID] ? ID : 'es'; for (const e of $$('[data-t]')) e.textContent = t[e.dataset.t]; for (const e of $$('[data-p]')) e.placeholder = t[e.dataset.p]; document.title = t.h1 + ' · MatteHaven'; if (Date.now() < Date.parse('2027-01-05')) $('#aviso').textContent += t.reyes
const suyo = (n) => (ID === 'en' && { Oporto: 'Porto', Sevilla: 'Seville', Lisboa: 'Lisbon', 'Coímbra': 'Coimbra' }[n]) || n   // el pueblo, con su nombre en el idioma de quien mira
const st = { c: 'frances', d: '', n: '', i: '', f: '', demo: true }

// ——— fechas y letras: lo mismo que escribe la imprenta (camino.py y letras.mjs)
const MES = { es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', en: 'January February March April May June July August September October November December' }[ID === 'en' ? 'en' : 'es'].split(' ')
function dia(s) {
  let m = /^\s*(\d{1,2})\s*[/.\- ]\s*(\d{1,2})\s*[/.\- ]\s*(\d{2,4})\s*$/.exec(s || ''), a, me, d; if (m) { [, d, me, a] = m.map(Number); if (ID === 'en' && me > 12) [d, me] = [me, d] } else if ((m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(s || ''))) [, a, me, d] = m.map(Number)
  if (m) { if (a < 100) a += a < 40 ? 2000 : 1900; const f = new Date(Date.UTC(a, me - 1, d)); if (me >= 1 && me <= 12 && f.getUTCDate() === d) return { a: String(a), m: MES[me - 1], d } }
  const y = /(\d{4})/.exec(s || ''); return { a: y ? y[1] : (s || '').trim().slice(0, 9) }
}
function fechas(i, f) {
  const a = dia(i), b = dia(f); if (!b.d) return ''; const en = ID === 'en', uno = (x) => en ? `${x.m} ${x.d}` : `${x.d} de ${x.m}`; if (!a.d || (a.d === b.d && a.m === b.m)) return uno(b)
  return en ? (a.m === b.m ? `${a.m} ${a.d} – ${b.d}` : `${uno(a)} – ${uno(b)}`) : a.m === b.m ? `${a.d} – ${b.d} de ${b.m}` : `${uno(a)} – ${uno(b)}`
}
const medidor = document.createElement('canvas').getContext('2d'), CREMA = '#FBF5E8', letra = (i) => `${i.p || 600} ${i.t}px ${i.l || 'MHS'}`, largo = (i) => { medidor.font = letra(i); return medidor.measureText(i.x).width + (i.ls || 0) * i.t * [...i.x].length }
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ID === 'en' ? ',' : '.'), may = (s) => s.toLocaleUpperCase(ID)
function textos(a, km = a.s.km) {
  const T = [], der = fechas(st.demo ? '2026-08-19' : st.i, st.demo ? '2026-09-23' : st.f) , ano = dia(st.demo ? '2026' : st.f).a, nom = st.n || (st.demo ? t.nomP : '')
  let q = { k: 'titulo', x: t.tit, t: 330, X: W / 2, Y: 620, a: 'middle', c: '#FFFDF8' }; while (q.t > 150 && largo(q) > W - 424) q.t -= 6; T.push(q)
  const n = { x: nom || t.nomV, t: 236, p: 400, X: 212, Y: 4330, c: CREMA, op: nom ? 1 : .4 }, y = { x: ano, t: 236, p: 400, X: W - 212, Y: 4330, a: 'end', c: CREMA }; while (n.t > 90 && largo(n) + largo(y) > W - 424 - 260) { n.t -= 4; y.t -= 4 } T.push(n, y)
  const D = { p: 600, l: 'MHN', t: 56, ls: .24, c: CREMA, Y: 4462 }, ruta = `${a.r.n} · ${t.desde} ${suyo(a.s.n)} · ${mil(a.s.km)} km`, corta = `${a.r.n} · ${mil(km)} km`; T.push({ ...D, k: 'dato', x: may(ruta.length + der.length <= 62 ? `${a.r.n} · ${t.desde} ${suyo(a.s.n)} · ${mil(km)} km` : corta), X: 212 }); if (der) T.push({ ...D, x: may(der), X: W - 212 + 13, a: 'end' }); return T
}
function rotulos(a, v = 1) {   // el pueblo del que salió, debajo de su luz; Santiago, a un lado o encima
  const R = [], S = { x: 'Santiago', t: 96, c: '#FFF6E2', a: 'middle' }, l = largo(S), c = a.v.b === 'concha'; S.X = a.v.S[0] * W + (c ? -l / 2 - 58 : 0); S.Y = a.v.S[1] * H - 22 + (c ? 51 : -46); R.push(S)
  const q = { x: a.s.rot || suyo(a.s.n), t: 96, c: '#FFF6E2', a: 'middle', op: v }, lq = largo(q) / 2; q.X = Math.min(W - 110 - lq, Math.max(110 + lq, a.s.p[0] * W)); q.Y = a.s.p[1] * H - 22 + 143; R.push(q); return R
}
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), svg = $('#letras')
const tag = (i, extra = '') => `<text x="${i.X.toFixed(1)}" y="${i.Y.toFixed(1)}" text-anchor="${i.a || 'start'}" font-family="${i.l || 'MHS'}" font-weight="${i.p || 600}" font-size="${i.t}" fill="${i.c}"${i.ls ? ` letter-spacing="${(i.ls * i.t).toFixed(1)}"` : ''}${i.op != null && i.op < 1 ? ` opacity="${i.op}"` : ''}${extra}>${esc(i.x)}</text>`
svg.innerHTML = `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070C16" stop-opacity="0"/><stop offset=".6" stop-color="#070C16" stop-opacity=".45"/><stop offset="1" stop-color="#070C16" stop-opacity=".62"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1420" stop-opacity=".3"/><stop offset="1" stop-color="#0B1420" stop-opacity="0"/></linearGradient><filter id="s" x="-30%" y="-90%" width="160%" height="280%"><feGaussianBlur stdDeviation="24"/></filter></defs><rect y="3500" width="${W}" height="${H - 3500}" fill="url(#a)"/><rect width="${W}" height="600" fill="url(#b)"/><g id="gr"></g><g id="gt"></g>`
const gr = svg.querySelector('#gr'), gt = svg.querySelector('#gt'), ponTextos = (a, km) => { gt.innerHTML = textos(a, km).map((i) => tag(i)).join('') }
const ponRotulos = (a, v) => { gr.innerHTML = rotulos(a, v).map((i) => i.op === 0 ? '' : `<g${i.op < 1 ? ` opacity="${i.op.toFixed(2)}"` : ''}>${tag({ ...i, op: 1, c: '#0A1020' }, ' filter="url(#s)" stroke="#0A1020" stroke-width="22"')}${tag({ ...i, op: 1, c: '#FFB95E' }, ' filter="url(#s)" style="opacity:.75"')}${tag({ ...i, op: 1 })}</g>`).join('') }

// ——— la luz
const lienzo = $('#cielo'), x = lienzo.getContext('2d'), M = document.createElement('canvas'), m = M.getContext('2d'), V = document.createElement('canvas'), vx = V.getContext('2d'); let DA = null, puesto = null, raf = 0
const lim = (v) => Math.max(0, Math.min(1, v)), suave = (v) => { v = lim(v); return v * v * v * (v * (6 * v - 15) + 10) }, IMG = new Map()
const pide = (f) => { if (!IMG.has(f)) { if (IMG.size > 14) IMG.delete(IMG.keys().next().value); IMG.set(f, new Promise((ok, mal) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { IMG.delete(f); mal(new Error(f)) }; i.src = AQUI + f })) } return IMG.get(f) }
function brillo(c, X, Y, r, a) { if (a < .01) return; const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,250,236,${Math.min(1, a)})`); g.addColorStop(.09, `rgba(255,232,186,${Math.min(1, a * .82)})`); g.addColorStop(.26, `rgba(255,186,96,${Math.min(1, a * .30)})`); g.addColorStop(.6, `rgba(255,150,60,${Math.min(1, a * .07)})`); g.addColorStop(1, 'rgba(255,140,50,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r) }
const punto = (a, u) => { const n = a.P.length / 2, k = a.s.i + u * (n - 1 - a.s.i), j = Math.min(n - 2, Math.floor(k)), f = k - j; return [a.P[2 * j] * (1 - f) + a.P[2 * j + 2] * f, a.P[2 * j + 1] * (1 - f) + a.P[2 * j + 3] * f] }
function camino(c, a, u, w, h) { const n = a.P.length / 2, k = a.s.i + u * (n - 1 - a.s.i); c.beginPath(); c.moveTo(a.P[2 * a.s.i] * w, a.P[2 * a.s.i + 1] * h); for (let j = a.s.i + 1; j <= k; j++) c.lineTo(a.P[2 * j] * w, a.P[2 * j + 1] * h); const [X, Y] = punto(a, u); c.lineTo(X * w, Y * h); return [X * w, Y * h] }
function luz(a, u, w, h) {   // la luz de su camino, hasta donde ha llegado
  if (u <= 0) return; x.globalAlpha = 1; if (u >= 1 && !a.s.i) { x.globalCompositeOperation = 'lighter'; return x.drawImage(a.luz, 0, 0, w, h) }
  if (M.width !== w || M.height !== h) { M.width = w; M.height = h } m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w, h); m.lineCap = m.lineJoin = 'round'; camino(m, a, Math.min(1, u), w, h); for (const [g, o] of [[.13, .16], [.10, .26], [.074, .40], [.05, .62], [.03, 1]]) { m.lineWidth = g * w; m.strokeStyle = `rgba(255,255,255,${o})`; m.stroke() }
  m.globalCompositeOperation = 'source-in'; m.drawImage(a.luz, 0, 0, w, h); x.globalCompositeOperation = 'lighter'; x.drawImage(M, 0, 0); if (a.s.i) brillo(x, a.s.p[0] * w, a.s.p[1] * h, w * .05, .85)
}
function pinta(a, u = 1, { flash = 0, pulso = -1, viejo = 0 } = {}) {
  const w = lienzo.width, h = lienzo.height; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(a.base, 0, 0, w, h); luz(a, u, w, h)
  if (u > 0 && u < 1) { const [X, Y] = punto(a, u); brillo(x, X * w, Y * h, w * .075, 1) } if (flash > .01) { const [X, Y] = punto(a, 1); brillo(x, X * w, Y * h, w * (.10 + .30 * flash), flash) }
  if (pulso >= 0 && pulso <= 1) { const [X, Y] = punto(a, pulso); brillo(x, X * w, Y * h, w * .05, .75 * Math.sin(Math.PI * pulso) ** .6) }
  if (viejo > .004) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = viejo; x.drawImage(V, 0, 0, w, h); x.globalAlpha = 1 }
}
const quieta = () => { if (puesto) { pinta(puesto); ponTextos(puesto); ponRotulos(puesto) } }
function busca(c, d) { const r = DA.r.find((q) => q.k === c) || DA.r[0], s = r.s.find((q) => q.n === d) || r.s[0], v = DA.v[s.v]; if (!v.P) v.P = Float32Array.from(v.p, (q) => q / 4096); return { r, s, v, P: v.P } }
let turno = 0
async function ve(con = true) {
  const yo = ++turno, a = busca(st.c, st.d); try { [a.base, a.luz] = await Promise.all([pide(a.v.b + '.avif'), pide(a.s.v + '-l.avif')]) } catch { return di(t.no) } if (yo !== turno) return
  cancelAnimationFrame(raf); clearTimeout(reloj); const otra = puesto && puesto.v.b !== a.v.b; if (otra) { V.width = lienzo.width; V.height = lienzo.height; vx.drawImage(lienzo, 0, 0) } puesto = a; $('#poster').style.opacity = 0
  if (!con || PARADO) return quieta(); const t0 = performance.now(), D0 = otra ? 420 : 60, D = Math.min(3000, 1500 + a.s.km * 1.35); ponRotulos(a, 0)
  const cuadro = (ah) => {
    const q = ah - t0, u = suave((q - D0) / D), fl = q > D0 + D ? Math.exp(-(q - D0 - D) / 260) : 0; pinta(a, Math.max(u, .0001), { flash: fl, viejo: otra ? 1 - suave(q / D0) : 0 }); ponTextos(a, a.s.km * u); ponRotulos(a, lim((q - D0) / 300))
    if (q > D0 + D + 1300) { raf = 0; quieta(); return late() } raf = requestAnimationFrame(cuadro)
  }; raf = requestAnimationFrame(cuadro)
}
// de vez en cuando, un destello recorre el camino
let reloj = 0, seve = true; new IntersectionObserver((e) => { seve = e[0].isIntersecting }).observe($('#escena'))
const late = () => { clearTimeout(reloj); if (PARADO) return; reloj = setTimeout(() => { if (document.hidden || !seve || raf || !puesto) return late(); const t0 = performance.now(), a = puesto, D = 1900, c = (ah) => { const u = (ah - t0) / D; if (a !== puesto) return; if (u >= 1) { raf = 0; pinta(a); return late() } pinta(a, 1, { pulso: suave(u), flash: u > .9 ? (u - .9) * 3 : 0 }); raf = requestAnimationFrame(c) }; raf = requestAnimationFrame(c) }, 5200) }

// ——— la entrada: la concha, sus rayas, y las rayas que se vuelven caminos
async function entrada() {
  const E = await (await fetch(AQUI + 'concha.json')).json(), [co, ba] = await Promise.all([pide('concha.webp'), pide('concha.avif')]), S = DA.v[E.c[0] + '-c'].S, w = () => lienzo.width, h = () => lienzo.height
  const G = E.r.map((g) => g.map(([a, b]) => [S[0] + (a - E.pico[0]) * E.k, S[1] + (b - E.pico[1]) * E.k * .75])), R = E.c.map((k) => { const p = DA.v[k + '-c'].p, n = p.length / 2, L = E.r[0].length; return Array.from({ length: L }, (_, j) => { const q = Math.round(j * (n - 1) / (L - 1)); return [p[2 * q] / 4096, p[2 * q + 1] / 4096] }) }), t0 = performance.now(), yo = turno
  const an = E.w * E.k, al = E.h * E.k * .75; $('#poster').style.opacity = 0; svg.style.opacity = 0; svg.style.transition = 'opacity .6s'
  return new Promise((ok) => { const c = (ah) => {
    const q = (ah - t0) / 1000; if (yo !== turno) { svg.style.opacity = 1; return ok() } const s = 1 - suave((q - 1.55) / .5), mo = suave((q - 1.65) / .85); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#04050A'; x.fillRect(0, 0, w(), h()); if (q > 1.5) { x.globalAlpha = 1 - s; x.drawImage(ba, 0, 0, w(), h()) }
    x.globalAlpha = s * lim(q / .25); x.drawImage(co, (S[0] - E.pico[0] * E.k) * w(), (S[1] - E.pico[1] * E.k * .75) * h(), an * w(), al * h()); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round'
    G.forEach((g, i) => { const u = suave((q - .45 - .055 * i) / .42), f = 1 - suave((q - 2.45) / .5); if (u <= 0 || f <= 0) return; const P = g.map((p, j) => [(p[0] * (1 - mo) + R[i][j][0] * mo) * w(), (p[1] * (1 - mo) + R[i][j][1] * mo) * h()]), n = Math.max(2, Math.ceil(u * P.length)); x.beginPath(); P.slice(0, n).forEach((p, j) => j ? x.lineTo(...p) : x.moveTo(...p)); for (const [a, col, o] of [[.026, '255,150,56', .07], [.013, '255,186,96', .16], [.0062, '255,214,140', .42], [.0028, '255,246,226', .95]]) { x.lineWidth = a * w(); x.strokeStyle = `rgba(${col},${o * f})`; x.stroke() } })
    brillo(x, S[0] * w(), S[1] * h(), w() * .13, lim((q - .8) / .5) * (1 - suave((q - 2.5) / .5))); if (q > 2.1) svg.style.opacity = 1; if (q > 2.95) return ok(); requestAnimationFrame(c)
  }; requestAnimationFrame(c) })
}

// ——— las preguntas
const PRI = 8
function pregunta() {
  $('#caminos').innerHTML = DA.r.map((r, i) => `<button type="button" data-c="${r.k}" aria-pressed="${!st.demo && r.k === st.c}"${i >= PRI && !abierto && r.k !== st.c ? ' hidden' : ''}>${esc(corto(r))}</button>`).join('') + (abierto ? '' : `<button type="button" class="mas">${t.otros}</button>`)
  const r = DA.r.find((q) => q.k === st.c); $('#salidas').innerHTML = r.s.map((s) => `<button type="button" data-d="${esc(s.n)}" aria-pressed="${!st.demo && s.n === st.d}">${esc(suyo(s.n))}<small>${mil(s.km)} km</small></button>`).join(''); $('#q2').hidden = r.s.length < 2
}
let abierto = false; const corto = (r) => ({ malaga: r.n + (ID === 'en' ? ' (Málaga)' : ' (Málaga)'), mozarabe: r.n + ' (Almería)' })[r.k] || r.n.replace(/^Camino (del |de |Portugués de )?/, (q) => /Portugués/.test(q) ? 'Portugués de ' : /del /.test(q) ? 'Del ' : /de /.test(q) ? 'De ' : '').replace(/^a Fisterra/, 'A Fisterra')
const mia = () => { if (st.demo) { st.demo = false; cuenta('empieza') } }
const arriba = () => { const e = $('#escena').getBoundingClientRect(); if (e.top < -30 || e.bottom < 200) scrollTo({ top: 0, behavior: PARADO ? 'auto' : 'smooth' }) }
$('#caminos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'mas') { abierto = true; return pregunta() } mia(); st.c = b.dataset.c; st.d = DA.r.find((r) => r.k === st.c).s[0].n; cuenta('ruta-' + st.c); pregunta(); arriba(); ve(); guarda() })
$('#salidas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mia(); st.d = b.dataset.d; cuenta('salida'); pregunta(); arriba(); ve(); guarda() })
for (const [id, k] of [['nombre', 'n'], ['inicio', 'i'], ['fin', 'f']]) $('#' + id).addEventListener('input', (e) => { if (!st[k]) cuenta(k === 'n' ? 'nombre' : 'fecha'); mia(); st[k] = e.target.value.trimStart().slice(0, 40); if (puesto) ponTextos(puesto); guarda() })

// ——— en la pared: el lienzo vivo, en perspectiva dentro del marco de la foto
const HUECO = [[24.8, 13.175], [74.667, 12.575], [75.367, 63.075], [24.667, 63.275]], escena = $('#escena'), lamina = $('#lamina')
function persp(w, h, q) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d; return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join(',')})` }
function cuelga() { const w = escena.clientWidth, h = escena.clientHeight, si = escena.classList.contains('enpared'); lamina.style.transform = si ? persp(w, h, HUECO.map(([a, b]) => [a / 100 * w, b / 100 * h])) : persp(w, h, [[0, 0], [w, 0], [w, h], [0, h]]) }
$('.vista').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; for (const q of $$('.vista button')) q.setAttribute('aria-pressed', q === b); escena.classList.toggle('enpared', b.dataset.v === '1'); cuelga(); if (b.dataset.v === '1') cuenta('pared') })

// ——— mandarla y pedirla
const di = (s) => { $('#aviso').textContent = s }
async function imagen() {   // vertical, para los estados y las historias
  const w = 1080, h = 1920, hl = 1440, c = document.createElement('canvas'), g = c.getContext('2d'), a = puesto, ow = lienzo.width, oh = lienzo.height; c.width = w; c.height = h; cancelAnimationFrame(raf); raf = 0; lienzo.width = w; lienzo.height = hl; pinta(a); g.fillStyle = '#05070D'; g.fillRect(0, 0, w, h); g.drawImage(lienzo, 0, 0); lienzo.width = ow; lienzo.height = oh; quieta(); late()
  let d = g.createLinearGradient(0, 1240, 0, hl); d.addColorStop(0, 'rgba(5,7,13,0)'); d.addColorStop(1, 'rgba(5,7,13,1)'); g.fillStyle = d; g.fillRect(0, 1240, w, hl - 1240 + 2); g.scale(w / W, w / W)
  const pon = (i) => { g.font = letra(i); g.fillStyle = i.c; g.textBaseline = 'alphabetic'; g.globalAlpha = i.op ?? 1; const s = (i.ls || 0) * i.t; let X = i.X - (i.a === 'end' ? largo(i) : i.a === 'middle' ? largo(i) / 2 : 0); if (!s) g.fillText(i.x, X, i.Y); else for (const q of i.x) { g.fillText(q, X, i.Y); X += g.measureText(q).width + s } g.globalAlpha = 1 }
  for (const i of rotulos(a)) { g.shadowColor = 'rgba(7,12,22,.95)'; g.shadowBlur = 26; pon(i); pon(i) } g.shadowBlur = 0; for (const i of textos(a)) if (i.op == null || i.op === 1) pon(i)
  pon({ x: t.preg, t: 250, X: W / 2, Y: 5240, a: 'middle', c: '#FFFDF8' }); pon({ x: 'mattehaven.com/camino', t: 128, p: 600, l: 'MHN', X: W / 2, Y: 5500, a: 'middle', c: '#FFC062' }); return new Promise((r) => c.toBlob(r, 'image/jpeg', .92))
}
$('#manda').addEventListener('click', async () => { if (!puesto) return; cuenta('manda'); const f = new File([await imagen()], 'mi-camino.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch {} return } const e = document.createElement('a'); e.href = URL.createObjectURL(f); e.download = f.name; e.click(); setTimeout(() => URL.revokeObjectURL(e.href), 4000); di(t.guardada) })
$('#pedir').addEventListener('click', async () => { cuenta('pedir'); if (!VENTA) return di(t.noventa); const a = puesto, d = `${a.r.n}, ${t.desde} ${a.s.n} (${a.s.km} km) · ${st.n || '—'} · ${[st.i, st.f].filter(Boolean).join(' – ')}`; try { await navigator.clipboard.writeText(d); di(t.copiado) } catch {} setTimeout(() => { location.href = VENTA[$('[name=f]:checked').value] }, 900) })

// ——— el enlace guarda lo elegido, y solo en la dirección de quien lo abre
function guarda() { const q = new URLSearchParams({ c: st.c, d: st.d, ...(st.n && { n: st.n }), ...(st.i && { i: st.i }), ...(st.f && { f: st.f }), ...(HASH.get('l') && { l: ID }) }); history.replaceState(null, '', '#' + q) }
function talla() { const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(Math.min(1200, Math.max(600, escena.clientWidth * r))), h = Math.round(w * 4 / 3); if (Math.abs(lienzo.width - w) > 2) { lienzo.width = w; lienzo.height = h; if (!raf) quieta() } cuelga() }
cuelga(); talla(); new ResizeObserver(talla).observe(escena)
try {
  [DA] = await Promise.all([fetch(AQUI + 'camino.json').then((r) => r.json()), document.fonts.load('600 100px MHS'), document.fonts.load('400 100px MHS'), document.fonts.load('600 40px MHN')])
  const suyo = DA.r.some((r) => r.k === HASH.get('c')); if (suyo) { st.c = HASH.get('c'); st.d = HASH.get('d') || ''; for (const [k, id] of [['n', 'nombre'], ['i', 'inicio'], ['f', 'fin']]) $('#' + id).value = st[k] = (HASH.get(k) || '').slice(0, 40); st.demo = false }
  st.d = busca(st.c, st.d).s.n; pregunta(); if (!suyo && !PARADO) { ponTextos(busca(st.c, st.d), 0); await entrada().catch(() => { svg.style.opacity = 1 }) } if (!turno) await ve()
} catch (e) { console.warn(e); di(t.no) }
window.mh = { st, ve, imagen, busca, pinta }; document.documentElement.dataset.lista = '1'
