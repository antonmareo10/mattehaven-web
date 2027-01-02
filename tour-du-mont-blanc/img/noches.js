// Página «enciende tus noches» de una ruta de varios días (Tour du Mont Blanc…). La foto es la de la imprenta, sin la luz del recorrido (dia.avif, noche.avif);
// encima corre la luz (luz-*.webp) y se enciende cada noche. Los datos salen de scripts/lamina-luz/noches.py y noches_web.py. Los rótulos se reparten con las
// mismas reglas que en la lámina (noches.py, coloca): lo que se ve aquí es lo que sale de la imprenta.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], AQUI = new URL('.', import.meta.url).href, W = 3543, H = 4724, TAM = 84, HAZ = 110, RAIZ = document.documentElement, COL = RAIZ.dataset.col, IDI = RAIZ.lang.slice(0, 2), PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches
const VENTA = window.MH_VENTA || null   // el enlace de su anuncio: lo pone construir.mjs cuando se abre (scripts/abre-pagina.mjs)
const cuenta = (e) => { try { window.mhCuenta?.(`${COL}-${e}`, true) } catch {} }
const D = await (await fetch(AQUI + 'noches.json')).json(), T = D.textos[IDI] || D.textos.en, S = D.sitios.map((s, i) => ({ ...s, i, n: s.n[IDI] || s.n.en || s.n })), DE = new Map(S.map((s) => [s.id, s])), CIMAS = S.filter((s) => s.cima), LUG = S.filter((s) => !s.cima), TOTAL = D.total
const st = { h: new Set(), n: '', a: '', luz: 'noche', desde: D.salida, giro: 1, demo: true, ajena: false, mi: false, de: '' }
const mil = (v) => Math.round(v).toLocaleString({ en: 'en-GB', fr: 'fr-FR' }[IDI] || 'de-DE'), lim = (v) => Math.max(0, Math.min(1, v)), suave = (v) => { v = lim(v); return v * v * (3 - 2 * v) }

// ——— los rótulos: el mismo reparto que noches.py
const OP = [...[95, 170, 250, 340, 430, 530].map((h) => [0, h]), ...[0, 60, 130, 210, 300, 400, 500].flatMap((h) => [[1, h], [-1, h]])]
const caja = ([lado, h], x, y, l) => { const cx = x + lado * (44 + l / 2), by = lado ? y - h + TAM * .3 : y - h - 18; return { cx, by, r: [cx - l / 2 - 20, by - TAM * .84, cx + l / 2 + 20, by + TAM * .3] } }
function coloca(L) {
  const N = L.length, B = L.map((s) => OP.map((o) => caja(o, s.x * W, s.y * H, s.ancho)))
  const par = (i, a, j, b) => { const A = B[i][a].r, C = B[j][b].r, dx = Math.min(A[2], C[2]) - Math.max(A[0], C[0]), dy = Math.min(A[3], C[3]) - Math.max(A[1], C[1]); let t = 0; if (dx > 0 && dy > 0) t += 40 + 60 * dx * dy / ((A[2] - A[0]) * (A[3] - A[1])); for (const [u, o, v, p] of [[i, a, j, b], [j, b, i, a]]) { const X = L[u].x * W, Y = L[u].y * H, q = B[v][p].r, al = Math.max(HAZ, OP[o][1]); if (q[0] - 6 < X && X < q[2] + 6 && q[1] < Y + 20 && q[3] > Y - al) t += 9 } return t }
  const elige = (i, e, otros) => { let m = 0, c = Infinity; for (let a = 0; a < OP.length; a++) { let q = 0; for (const j of otros) if (j !== i) q += par(i, a, j, e[j]); const t = L[i].coste[a] + q; if (t < c) { c = t; m = a } } return m }
  let me = null
  for (let ini = 0; ini < 2 * N; ini++) {
    const orden = L.map((_, k) => ini < N ? (ini + k) % N : (((ini - k) % N) + N) % N), e = {}, van = []; for (const i of orden) { e[i] = elige(i, e, van); van.push(i) }
    for (let v = 0; v < 4; v++) { let c = false; for (const i of orden) { const m = elige(i, e, van); if (m !== e[i]) { e[i] = m; c = true } } if (!c) break }
    let t = 0; for (let i = 0; i < N; i++) { t += L[i].coste[e[i]]; for (let j = 0; j < i; j++) t += par(i, e[i], j, e[j]) } if (!me || t < me.t - 1e-6) me = { t, e }
  }
  return L.map((s, i) => { const e = me.e[i]; let mal = 0; for (let j = 0; j < N; j++) if (j !== i) mal += par(i, e, j, me.e[j]); return s.cima && (mal > 8 || s.coste[e] > 25) ? null : { s, cx: B[i][e].cx, by: B[i][e].by, haz: Math.max(HAZ, OP[e][1] + (OP[e][0] ? 14 : 0)) } })
}

// ——— la foto, la luz que corre y las noches
const lienzo = $('#cielo'), x = lienzo.getContext('2d'), mini = $('#mini'), mx = mini.getContext('2d'), nuevo = () => document.createElement('canvas')
const carga = (f) => new Promise((ok, mal) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = mal; i.src = AQUI + f })
const IMG = {}, trae = (l) => IMG[l] ??= Promise.all([carga(`${l}.avif`).catch(() => carga(`${l}.jpg`)), carga(`luz-${l}.webp`)])
await Promise.all([trae(st.luz), document.fonts.load('600 100px MHS'), document.fonts.load('400 100px MHS'), document.fonts.load('600 40px MHN')])
const CREMA = '#FBF5E8', may = (s) => String(s).toLocaleUpperCase(IDI), letra = (i) => `${i.p || 600} ${i.t}px ${i.l || 'MHS'}`, med = nuevo().getContext('2d'), largo = (i) => { med.font = letra(i); return med.measureText(i.x).width + (i.ls || 0) * i.t * [...i.x].length }
const pon = (c, i) => { c.font = letra(i); c.fillStyle = i.c || CREMA; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const s = (i.ls || 0) * i.t; let X = i.X - (i.a === 'end' ? largo(i) : i.a === 'middle' ? largo(i) / 2 : 0); if (!s) return c.fillText(i.x, X, i.Y); for (const q of i.x) { c.fillText(q, X, i.Y); X += c.measureText(q).width + s } }
for (const s of CIMAS) s.ancho = Math.round(largo({ x: may(s.n), t: 50, l: 'MHN', ls: .22 }))
const VIA = D.via, NV = VIA.length, punto = (p) => { const u = lim(p) * (NV - 1), i = Math.min(u | 0, NV - 2), f = u - i; return [VIA[i][0] + (VIA[i + 1][0] - VIA[i][0]) * f, VIA[i][1] + (VIA[i + 1][1] - VIA[i][1]) * f] }
const radial = (r, L) => { const t = nuevo(); t.width = t.height = 2 * r; const c = t.getContext('2d'), g = c.createRadialGradient(r, r, 0, r, r, r); for (const [u, k] of L) g.addColorStop(u, k); c.fillStyle = g; c.fillRect(0, 0, 2 * r, 2 * r); return t }
const PENNA = radial(64, [[0, 'rgba(0,0,0,.34)'], [.3, 'rgba(0,0,0,.13)'], [.55, 'rgba(0,0,0,.036)'], [.78, 'rgba(0,0,0,.009)'], [1, 'rgba(0,0,0,0)']]), CABEZA = radial(120, [[0, 'rgba(255,250,232,1)'], [.07, 'rgba(255,238,196,.95)'], [.2, 'rgba(255,200,116,.42)'], [.5, 'rgba(255,170,80,.12)'], [1, 'rgba(255,160,70,0)']])
const NOCHE = radial(200, [[0, 'rgba(255,253,244,1)'], [.045, 'rgba(255,246,222,1)'], [.085, 'rgba(255,226,172,.86)'], [.16, 'rgba(255,196,118,.5)'], [.3, 'rgba(255,168,84,.24)'], [.55, 'rgba(255,150,70,.09)'], [1, 'rgba(255,140,60,0)']]), TRAS = radial(200, [[0, 'rgba(255,214,150,.46)'], [.2, 'rgba(255,186,110,.3)'], [.5, 'rgba(255,160,80,.11)'], [1, 'rgba(255,140,60,0)']])
const HAZ_ = (() => { const t = nuevo(); t.width = 48; t.height = 256; const c = t.getContext('2d'); for (const [w, a] of [[34, .16], [14, .22], [5, .75]]) { const g = c.createLinearGradient(24 - w / 2, 0, 24 + w / 2, 0); g.addColorStop(0, 'rgba(255,196,118,0)'); g.addColorStop(.5, `rgba(255,238,200,${a})`); g.addColorStop(1, 'rgba(255,196,118,0)'); c.fillStyle = g; c.fillRect(24 - w / 2, 0, w, 256) } c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,.0)'); g.addColorStop(.12, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, 48, 256); return t })()
// Cada sitio: cuánto está encendido (A), a dónde va (META) y su destello (F).
const A = new Float32Array(S.length), META = new Float32Array(S.length), F = new Float32Array(S.length)
let R_ = new Map(), Rk = ''
const orden = (a, b) => a.km - b.km || (a.id < b.id ? -1 : 1), elegidas = () => { const l = st.h.size ? [...st.h].map((k) => DE.get(k)) : D.famosos.map((k) => DE.get(k)); return l.sort(orden) }
function reparte() { const L = [...elegidas(), ...CIMAS], k = L.map((s) => s.id).join(); if (k === Rk) return; Rk = k; R_ = new Map(coloca(L).filter(Boolean).map((r) => [r.s.id, r])) }
const base = { k: '' }, B_ = nuevo(), LL = nuevo(), KK = nuevo(), TT = nuevo(), LE = nuevo(); let lek = ''
function capas(w, h) {   // B_: la foto quieta con la luz del recorrido ya puesta (o sin ella mientras corre)
  const im = IMG[st.luz]?.hecho; if (!im) return false; const k = `${st.luz}|${w}|${corre ? 0 : 1}`; if (k === base.k) return true; base.k = k; for (const c of [B_, LL]) { c.width = w; c.height = h } const b = B_.getContext('2d'), l = LL.getContext('2d'); b.imageSmoothingQuality = l.imageSmoothingQuality = 'high'; b.drawImage(im[0], 0, 0, w, h); l.drawImage(im[1], 0, 0, w, h); if (!corre) { b.globalCompositeOperation = 'lighter'; b.drawImage(LL, 0, 0) } return true
}
IMG.noche.then((v) => { IMG.noche.hecho = v }); await IMG.noche
const sello = new Map()
function rotulo(r, w) {
  const cl = `${w}|${r.s.n}|${r.cx}|${r.by}`; let s = sello.get(cl); if (s) return s; if (sello.size > 80) sello.clear(); const e = w / W, q = { ...(r.s.cima ? { x: may(r.s.n), t: 50, l: 'MHN', ls: .22 } : { x: r.s.n, t: TAM }), X: r.cx, Y: r.by, a: 'middle', c: '#FFF6E2' }, an = largo(q) + 260, X0 = Math.floor((q.X - an / 2) * e), Y0 = Math.floor((q.Y - q.t - 110) * e), c = nuevo(); c.width = Math.ceil(an * e); c.height = Math.ceil((q.t * 1.5 + 220) * e); const g = c.getContext('2d'); g.setTransform(e, 0, 0, e, -X0, -Y0)
  g.shadowOffsetX = 2 * w; for (const [co, b] of [['rgba(8,13,26,1)', 52], ['rgba(8,13,26,1)', 52], ['rgba(8,13,26,.8)', 22], ['rgba(255,185,94,.6)', 34]]) { g.shadowColor = co; g.shadowBlur = b * e; pon(g, { ...q, X: q.X - 2 * W }) } g.shadowOffsetX = g.shadowBlur = 0; g.shadowColor = 'transparent'; pon(g, q); s = { c, X: X0, Y: Y0 }; sello.set(cl, s); return s
}
const cuantas = () => st.demo ? D.ejemplo.noches.length : st.h.size, frase = () => { const n = cuantas(); return n ? `${T.num[n - 1] || n} ${n === 1 ? T.noche : T.noches}` : T.entera }
function letras(w, h) {
  const nom = st.demo ? D.ejemplo.nombre : st.n || T.tunombre, an = st.demo ? D.ejemplo.fechas[IDI] || D.ejemplo.fechas.en : st.a, cl = `${w}|${nom}|${an}|${frase()}|${st.luz}|${!st.demo && !st.n}`; if (cl === lek) return; lek = cl; LE.width = w; LE.height = h; const c = LE.getContext('2d'), pen = st.luz === 'dia' ? D.penumbra || .62 : .5
  let G = c.createLinearGradient(0, 3500 / H * h, 0, h); G.addColorStop(0, 'rgba(7,12,22,0)'); G.addColorStop(.6, `rgba(7,12,22,${pen * .72})`); G.addColorStop(1, `rgba(7,12,22,${pen})`); c.fillStyle = G; c.fillRect(0, 3500 / H * h, w, h); G = c.createLinearGradient(0, 0, 0, 600 / H * h); G.addColorStop(0, 'rgba(11,20,32,.3)'); G.addColorStop(1, 'rgba(11,20,32,0)'); c.fillStyle = G; c.fillRect(0, 0, w, 600 / H * h)
  c.setTransform(w / W, 0, 0, w / W, 0, 0); const u = { x: nom, t: 236, p: 400, X: 212, Y: 4330 }, v = { x: an, t: 236, p: 400, X: W - 212, Y: 4330, a: 'end' }; while (u.t > 90 && largo(u) + largo(v) > W - 424 - 260) { u.t -= 4; v.t -= 4 }
  c.globalAlpha = !st.demo && !st.n ? .46 : 1; pon(c, u); c.globalAlpha = 1; if (an) pon(c, v); pon(c, { x: may(T.arribaIzq), t: 62, l: 'MHN', ls: .3, X: 212, Y: 250 }); pon(c, { x: may(T.arribaDer), t: 62, l: 'MHN', ls: .3, X: W - 194, Y: 250, a: 'end' })
  const b = { t: 56, l: 'MHN', ls: .24, Y: 4462 }; pon(c, { ...b, x: may(frase()), X: 212 }); pon(c, { ...b, x: may(T.datosDer), X: W - 199, a: 'end' })
}
let corre = null, raf = 0, antes = 0, lejos = false
function dibuja(c, w, h, fijo = false) {
  if (!capas(w, h)) return; const e = w / W; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(B_, 0, 0)
  if (corre && !fijo) { const t = TT.getContext('2d'); t.globalCompositeOperation = 'copy'; t.drawImage(LL, 0, 0); t.globalCompositeOperation = 'destination-in'; t.drawImage(KK, 0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - (corre.sale || 0); c.drawImage(TT, 0, 0); if (corre.sale) { c.globalAlpha = corre.sale; c.drawImage(LL, 0, 0) } c.globalAlpha = 1; if (!corre.sale) { const [X, Y] = punto(corre.p), r = 200 * e; c.drawImage(CABEZA, X * w - r, Y * h - r, 2 * r, 2 * r) } }
  reparte(); const fam = !st.demo && !st.h.size
  c.globalCompositeOperation = 'lighter'
  for (const s of LUG) { const a = fijo ? META[s.i] : A[s.i]; if (a < .01) continue; const r = R_.get(s.id), X = s.x * w, Y = s.y * h, f = F[s.i], R = 230 * e * (.55 + .45 * suave(a)) * (1 + .9 * f), al = (r ? r.haz : HAZ) * e * suave(a), an = 74 * e; c.globalAlpha = lim(a * (fam ? .42 : 1)); c.drawImage(s.tras ? TRAS : NOCHE, X - R, Y - R, 2 * R, 2 * R); c.drawImage(HAZ_, X - an / 2, Y - al, an, al); if (f > .02) { c.globalAlpha = f * .8; c.drawImage(CABEZA, X - R * 1.5, Y - R * 1.5, 3 * R, 3 * R) } }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; letras(w, h); c.drawImage(LE, 0, 0)
  for (const [k, r] of R_) { const a = r.s.cima ? (corre && !fijo ? suave((corre.t - .2) * 2) : 1) : fijo ? META[r.s.i] : A[r.s.i]; if (a < .02) continue; const s = rotulo(r, w); c.globalAlpha = lim(a * 1.3 - .3) * (r.s.cima ? .92 : 1); c.drawImage(s.c, s.X, s.Y) } c.globalAlpha = 1
}
function cuadro(t) {
  raf = 0; const dt = Math.min(60, t - antes || 16); antes = t; let vivo = false
  if (corre) {
    const c = corre; c.t = (t - c.t0) / 1000; const u = lim(c.t / c.dura), p = .5 * u + .5 * suave(u), k = KK.getContext('2d'), n = Math.max(1, Math.ceil((p - c.p) * NV * 1.6)); for (let q = 1; q <= n; q++) { const v = c.p + (p - c.p) * q / n, [X, Y] = punto(c.giro > 0 ? (c.ini + v) % 1 : (c.ini - v + 1) % 1); k.drawImage(PENNA, X * KK.width - 32, Y * KK.height - 32, 64, 64) }
    c.p = p; for (const s of c.pasa) if (!s.ya && p >= s.p) { s.ya = true; META[s.s.i] = 1; F[s.s.i] = 1; vibra() } if (u >= 1) { c.sale = Math.min(1, (c.sale || 0) + dt / 420); if (c.sale >= 1) { corre = null; base.k = '' } } vivo = true
    if (corre) corre.ve = c.giro > 0 ? (c.ini + p) % 1 : (c.ini - p + 1) % 1
  }
  for (let i = 0; i < S.length; i++) { const d = META[i] - A[i]; if (Math.abs(d) > .004) { A[i] += d * (1 - Math.exp(-dt / (d > 0 ? 90 : 130))); vivo = true } else A[i] = META[i]; if (F[i] > .02) { F[i] *= Math.exp(-dt / 210); vivo = true } else F[i] = 0 }
  if (corre) { const p = corre.p; corre.p = corre.ve; dibuja(x, lienzo.width, lienzo.height); corre.p = p } else dibuja(x, lienzo.width, lienzo.height); chica(); if (vivo) raf = requestAnimationFrame(cuadro); else antes = 0
}
const vibra = () => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(8), mueve = () => { if (!raf) { antes = 0; raf = requestAnimationFrame(cuadro) } }
function corredera(dura = 4.6) {   // la luz da la vuelta entera y enciende cada noche al pasar
  const L = st.demo ? D.ejemplo.noches.map((k) => DE.get(k)) : st.h.size ? elegidas() : D.famosos.map((k) => DE.get(k)), ini = DE.get(st.desde).km / TOTAL; if (PARADO) { corre = null; base.k = ''; META.fill(0); for (const s of L) META[s.i] = 1; return mueve() }
  KK.width = 620; KK.height = Math.round(620 * 4 / 3); TT.width = lienzo.width; TT.height = lienzo.height; META.fill(0); A.fill(0); base.k = ''; corre = { t0: performance.now() + 250, t: 0, p: 0, ini, giro: st.giro, dura, ve: ini, pasa: L.map((s) => ({ s, p: st.giro > 0 ? ((s.km / TOTAL - ini) + 1) % 1 : ((ini - s.km / TOTAL) + 1) % 1 })) }; mueve()
}
const YS = VIA.map((v) => v[1]), TR = [Math.max(.2, Math.min(...YS) - .075), Math.min(.985, Math.max(...YS) + .03)]
function chica() { if (!mini.width || !lejos) return; const w = lienzo.width, h = lienzo.height; mx.drawImage(lienzo, 0, TR[0] * h, w, (TR[1] - TR[0]) * h, 0, 0, mini.width, mini.height) }

// ——— marcar noches
const chips = new Map(); for (const b of $$('#zonas [data-s]')) chips.set(b.dataset.s, b)
function mia() { if (!st.demo) return; st.demo = false; corre = null; base.k = ''; META.fill(0); cuenta('empieza') }
function pone() { const L = new Set((st.h.size ? elegidas() : D.famosos.map((k) => DE.get(k))).map((s) => s.i)); for (const s of LUG) { const v = L.has(s.i) ? 1 : 0; if (v && !META[s.i] && !PARADO) F[s.i] = st.h.size ? 1 : 0; META[s.i] = v } mueve() }
function cambia(k) { mia(); const si = !st.h.has(k); si ? st.h.add(k) : st.h.delete(k); if (si) vibra(); if (st.h.size === 1 && si) cuenta('primera'); pone(); pinta(); guarda() }
const cerca = (km) => { let m = 0; for (let i = 1; i < NV; i++) if (Math.abs(VIA[i][2] - km) < Math.abs(VIA[m][2] - km)) m = i; return m }
function desnivel(a, b, vuelta) {   // subida y bajada entre dos puntos del recorrido, sin contar baches de menos de 3 m (la vuelta entera sale 9.800 m)
  let u = 0, d = 0, v = VIA[a][3]; for (let i = a, n = 0; n < NV; n++) { const h = VIA[i][3]; if (h - v > 3) { u += h - v; v = h } else if (v - h > 3) { d += v - h; v = h } if (i === b && !(vuelta && n === 0)) break; i = (i + st.giro + NV) % NV } return [u, d]
}
function etapas() {   // los días entre noche y noche, en el sentido en que se anda
  const ini = DE.get(st.desde), av = (s) => ((s.km - ini.km) * st.giro + TOTAL) % TOTAL, P = [ini, ...[...st.h].map((k) => DE.get(k)).filter((s) => s.id !== st.desde).sort((a, b) => av(a) - av(b)), ini]
  return P.slice(1).map((b, i) => { const a = P[i], ult = i === P.length - 2, km = (ult ? TOTAL : av(b)) - av(a), [u, d] = desnivel(cerca(a.km), cerca(b.km), a === b); return { a, b, km, u, d } })
}
const fuera = (s) => s.lejos > 500
function pinta() {
  for (const [k, b] of chips) { const v = !st.demo && st.h.has(k); if ((b.getAttribute('aria-pressed') === 'true') !== v) b.setAttribute('aria-pressed', v) }
  $('#ejemplo').hidden = !st.demo; $('#cuenta').textContent = cuantas(); $('#cuentan').textContent = cuantas() === 1 ? T.noche1 : T.noches1; const t = $('#dias'), hay = !st.demo && st.h.size > 0; t.hidden = !hay; if (!hay) { $('#falta').textContent = ''; return }
  const E = etapas(), larga = E.reduce((m, e) => e.km > m.km ? e : m, E[0]); $('#tabla').innerHTML = E.map((e, i) => `<li><b>${T.dia} ${i + 1}</b><span>${e.a.n} → ${e.b.n}<small>${T.numero(e.km.toFixed(1))} km · ↑ ${mil(Math.round(e.u / 10) * 10)} m · ↓ ${mil(Math.round(e.d / 10) * 10)} m${fuera(e.a) || fuera(e.b) ? ` · ${T.mas}` : ''}</small></span></li>`).join('')
  $('#falta').textContent = (larga.km > 34 ? T.quedan : T.larga).replace('{a}', larga.a.n).replace('{b}', larga.b.n).replace('{km}', T.numero(larga.km.toFixed(larga.km > 34 ? 0 : 1)))
}
T.numero = (s) => IDI === 'en' ? s : String(s).replace('.', ',')
$('#zonas').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) cambia(b.dataset.s) })
const escena = $('#escena'); lienzo.addEventListener('click', (e) => { if (escena.classList.contains('enpared')) return; const q = lienzo.getBoundingClientRect(), X = (e.clientX - q.left) / q.width, Y = (e.clientY - q.top) / q.height; let m = null; for (const s of LUG) { const d = Math.hypot((s.x - X) * q.width, (s.y - Y) * q.height); if (d < 24 && (!m || d < m.d)) m = { d, s } } if (m) { cuenta('toca'); cambia(m.s.id) } else if (!corre) { cuenta('ancora'); corredera(st.demo ? 4.6 : 3.4) } })
for (const [id, k, n] of [['nombre', 'n', 34], ['fechas', 'a', 34]]) $('#' + id).addEventListener('input', (e) => { if (!st[k]) cuenta(k === 'n' ? 'nombre' : 'fechas'); if (st.demo) { mia(); pone(); pinta() } st[k] = e.target.value.trimStart().slice(0, n).replace(/(\d)\s*-\s*(\d)/g, '$1–$2'); mueve(); guarda() })
$('#desde').addEventListener('change', (e) => { st.desde = e.target.value; cuenta('salida'); pinta(); guarda() }); $('#giro').addEventListener('change', (e) => { st.giro = e.target.value === '1' ? 1 : -1; cuenta('sentido'); pinta(); guarda() })
$('#luces').addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b || b.dataset.l === st.luz) return; for (const q of $$('#luces button')) q.setAttribute('aria-pressed', q === b); const l = b.dataset.l; cuenta(l); const p = trae(l); if (!p.hecho) p.hecho = await p; st.luz = l; base.k = ''; lek = ''; mueve(); guarda() })

// ——— en la pared, guardar y pedir
const HUECO = [[24.8, 13.175], [74.667, 12.575], [75.367, 63.075], [24.667, 63.275]], lamina = $('#lamina')
function persp(w, h, q) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d; return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(8)).join(',')})` }
function cuelga() { const w = escena.clientWidth, h = escena.clientHeight, si = escena.classList.contains('enpared'); lamina.style.transform = si ? persp(w, h, HUECO.map(([a, b]) => [a / 100 * w, b / 100 * h])) : persp(w, h, [[0, 0], [w, 0], [w, h], [0, h]]) }
$('#vista').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; for (const q of $$('#vista button')) q.setAttribute('aria-pressed', q === b); escena.classList.toggle('enpared', b.dataset.v === '1'); cuelga(); if (b.dataset.v === '1') cuenta('pared') })
const di = (s) => { $('#aviso').textContent = s }, URL_ = D.url
const enlace = () => { const q = new URLSearchParams({ h: [...st.h].sort((a, b) => DE.get(a).km - DE.get(b).km).join('.'), ...(st.n && { n: st.n }), ...(st.a && { a: st.a }), ...(st.luz === 'dia' && { l: 'dia' }), ...(st.desde !== D.salida && { d: st.desde }), ...(st.giro < 0 && { g: '-1' }), ...(st.de && { f: st.de }) }); return q }
const LLAVE = `mh-noches-${COL}`; function guarda() { if (st.demo) return; const q = enlace(); history.replaceState(null, '', '#' + q); if (!st.ajena) try { localStorage.setItem(LLAVE, q.toString()) } catch {} }
function lee(s) { const q = new URLSearchParams(s), h = (q.get('h') || '').split('.').filter((k) => DE.has(k) && !DE.get(k).cima); if (!h.length && !q.get('n')) return false; st.h = new Set(h); st.n = (q.get('n') || '').slice(0, 34); st.a = (q.get('a') || '').slice(0, 34); st.luz = q.get('l') === 'dia' ? 'dia' : 'noche'; st.desde = DE.has(q.get('d')) ? q.get('d') : D.salida; st.giro = q.get('g') === '-1' ? -1 : 1; st.demo = false; $('#nombre').value = st.n; $('#fechas').value = st.a; $('#desde').value = st.desde; $('#giro').value = String(st.giro); return true }
async function imagen() {
  const w = 1080, hl = 1440, h = 1920, l = nuevo(), c = nuevo(), g = c.getContext('2d'); l.width = w; l.height = hl; const cc = corre; corre = null; base.k = ''; dibuja(l.getContext('2d'), w, hl, true); corre = cc; base.k = ''
  c.width = w; c.height = h; g.fillStyle = '#0B1020'; g.fillRect(0, 0, w, h); g.drawImage(l, 0, 0); const G = g.createLinearGradient(0, 1290, 0, hl); G.addColorStop(0, 'rgba(11,16,32,0)'); G.addColorStop(1, 'rgba(11,16,32,1)'); g.fillStyle = G; g.fillRect(0, 1290, w, hl - 1290 + 2); g.scale(w / W, w / W); T.pregunta.forEach((s, i) => pon(g, { x: s, t: 230, X: W / 2, Y: 5130 + i * 270, a: 'middle', c: '#FFFDF8' })); pon(g, { x: URL_, t: 128, l: 'MHN', X: W / 2, Y: 5640, a: 'middle', c: '#FFC062' }); return new Promise((r) => c.toBlob(r, 'image/jpeg', .92))
}
$('#manda').addEventListener('click', async () => { cuenta('manda'); const f = new File([await imagen()], `my-${COL}.jpg`, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch {} return } const e = document.createElement('a'); e.href = URL.createObjectURL(f); e.download = f.name; e.click(); setTimeout(() => URL.revokeObjectURL(e.href), 4000); di(T.guardada) })
$('#copia').addEventListener('click', async () => { cuenta('enlace'); try { await navigator.clipboard.writeText(`https://${D.larga}/#${enlace()}`); di(T.copiado) } catch { di(T.nocopia) } })
const casilla = () => [st.n || T.tunombre, st.a, [...st.h].map((k) => DE.get(k)).sort((a, b) => a.km - b.km).map((s) => s.n).join(', '), st.luz === 'dia' ? T.casdia : T.casnoche, st.de && `ref ${st.de}`].filter(Boolean).join(' / ')
$('#pedir').addEventListener('click', async () => { cuenta('pedir'); if (st.demo || !st.h.size) { di(T.antes); return $('#zonas').scrollIntoView({ behavior: PARADO ? 'auto' : 'smooth', block: 'start' }) } if (!VENTA) return di(T.espera); try { await navigator.clipboard.writeText(casilla()); di(T.pega) } catch { di(`${T.pegaesto} ${casilla()}`) } setTimeout(() => { location.href = VENTA[$('[name=f]:checked').value] }, 1100) })

// ——— el principio
function talla() { const r = Math.min(devicePixelRatio || 1, 3), w = Math.round(Math.min(1200, Math.max(640, escena.clientWidth * r))), h = Math.round(w * 4 / 3); if (Math.abs(lienzo.width - w) > 2) { lienzo.width = w; lienzo.height = h; if (corre) { TT.width = w; TT.height = h } base.k = '' } const mw = Math.round(mini.clientWidth * Math.min(r, 2)); if (mw) { mini.width = mw; mini.height = Math.round(mw * (TR[1] - TR[0]) * 4 / 3) } cuelga(); if (!raf) { antes = 0; cuadro(performance.now()) } }
mini.style.aspectRatio = `1 / ${((TR[1] - TR[0]) * 4 / 3).toFixed(4)}`; let guardado = ''; try { guardado = localStorage.getItem(LLAVE) || '' } catch {}
// La web que trae a la persona (#f=camdewoods): va en su enlace y al final de lo que pega en Etsy, y así se le paga su parte.
{ const f = (s) => { const v = new URLSearchParams(s).get('f') || ''; return /^[a-z0-9-]{2,20}$/.test(v) ? v : '' }, v = f(location.hash.slice(1)); st.de = v || f(guardado); if (v) cuenta('de-' + v) }
const deAqui = location.hash.length > 3 && lee(location.hash.slice(1)); if (deAqui && guardado !== enlace().toString()) { st.ajena = true; $('#ajena').hidden = false; $('#dequien').textContent = st.n ? T.dequien.replace('{n}', st.n) : T.dealguien } else if (!deAqui && guardado) lee(guardado)
if (st.luz === 'dia') { const p = trae('dia'); p.hecho = await p } for (const q of $$('#luces button')) q.setAttribute('aria-pressed', q.dataset.l === st.luz)
$('#esmia').addEventListener('click', () => { st.ajena = false; $('#ajena').hidden = true; guarda() }); $('#lamia').addEventListener('click', () => { st.ajena = false; $('#ajena').hidden = true; cuenta('la-mia'); st.h = new Set(); st.n = st.a = ''; st.demo = false; $('#nombre').value = $('#fechas').value = ''; if (!(guardado && lee(guardado))) history.replaceState(null, '', location.pathname); pone(); pinta() })
new IntersectionObserver((e) => { const v = e[0].intersectionRatio < .34 && e[0].boundingClientRect.top < 0; if (v !== lejos) { lejos = v; RAIZ.classList.toggle('lejos', v); if (v) { talla(); chica() } } }, { threshold: [0, .1, .2, .3, .34, .4, .5] }).observe(escena)
corredera(); talla(); new ResizeObserver(talla).observe(escena); new ResizeObserver(talla).observe(mini); $('#poster').style.opacity = 0; pinta()
window.mh = { st, S, DE, imagen, casilla, cambia, coloca, etapas, quieto: () => !raf && !corre }; RAIZ.dataset.lista = '1'
