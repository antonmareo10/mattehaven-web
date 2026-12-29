// mattehaven.com/reyes (29/12/2026): la estrella se para en el puerto que eliges y el nombre sale en la tarjeta. Lo que se escribe no sale del
// aparato: el enlace lo lleva detrás de la almohadilla. Imágenes y letras: scripts/visuales/reyes_web.py. Las medidas, las de tarjeta_reyes.py.
const $ = (s) => document.querySelector(s), PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches
const cuenta = (e) => { try { window.mhCuenta?.('reyes-' + e, true) } catch {} }
const ES = 'Relieve y foto aérea: MDT y PNOA © IGN de España, CC BY 4.0', FR = 'Relieve y foto aérea: IGN Francia, Licence Ouverte 2.0'
// nombre · «en …» · anuncio · dónde está la estrella en la tarjeta (de reyes_web.py) · crédito
const P = {
  angliru: ['Angliru', 'el Angliru', 4618817803, [0.5243, 0.135], ES], alpehuez: ['Alpe d’Huez', 'Alpe d’Huez', 4618827190, [0.447, 0.135], FR], tourmalet: ['Tourmalet', 'el Tourmalet', 4618827020, [0.8244, 0.13], FR],
  ventoux: ['Ventoux', 'el Ventoux', 4635162079, [0.5002, 0.13], FR], sacalobra: ['Sa Calobra', 'Sa Calobra', 4622101064, [0.7233, 0.09], ES], galibier: ['Galibier', 'el Galibier', 4635166770, [0.5, 0.085], FR],
  izoard: ['Izoard', 'el Izoard', 4641854226, [0.1575, 0.12], FR], aubisque: ['Aubisque', 'el Aubisque', 4641865897, [0.1682, 0.12], FR],
}
const st = { p: 'angliru', m: 'r', v: '' }, tar = $('#tarjeta'), base = tar.querySelector('.base'), viva = tar.querySelector('.viva')
const U = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(U) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), DENTRO = /FBAN|FBAV|FB_IAB|FB4A|Instagram|musical_ly|BytedanceWebview|TikTok|Orca-Android|MessengerForiOS/i.test(U) || /Android.*; wv\)/.test(U)

// ——— lo que dice la tarjeta
const limpia = (id) => $('#' + id).value.replace(/\s+/g, ' ').trim()
function dice() {
  const e = P[st.p][1], n = limpia('para')      // st.v: la carta que ha llegado por un enlace se ve hasta que alguien toca algo
  return (st.v || st.m) === 'r' ? { a: (n || 'Nacho') + ',', b: `este año la estrella\nse ha parado en ${e}.`, c: 'Tu lámina viene de camino, para colgarla en la pared.', d: limpia('de') || (n ? '' : 'Marta') }
    : { a: 'Queridos Reyes:', b: `que este año la estrella\nse pare en ${e}.`, c: 'He madrugado todos los domingos.', d: n || 'Nacho' }
}
function escribe() {
  const t = dice(); $('#l1').textContent = t.a; $('#l2').textContent = t.b; $('#l3').textContent = t.c; $('#l4').textContent = t.d; $('#credito').textContent = P[st.p][4]
  $('#l1').style.fontSize = ''; const b = $('#l1'), an = b.parentElement.clientWidth; let k = 10.18; for (; k > 5 && ancho(b) > an; k -= .3) b.style.fontSize = k - .3 + 'cqw'
  viva.alt = `${P[st.p][0]} de noche, con la estrella de los Reyes parada encima`; $('#pon').hidden = !!limpia('para'); $('#pon').textContent = st.m === 'p' ? 'Pon tu nombre' : 'Pon su nombre'
}
const lienzo = document.createElement('canvas').getContext('2d')
const ancho = (el) => { const s = getComputedStyle(el); lienzo.font = `400 ${s.fontSize} RS`; return lienzo.measureText(el.textContent).width }

// ——— la estrella viaja al puerto, se para y enciende la carretera
let turno = 0
const lista = (i) => (i.complete && i.naturalWidth ? Promise.resolve() : new Promise((r) => { i.onload = i.onerror = r }))
async function para(p, de0 = false) {
  const n = ++turno, [x, y] = P[p][3]; if (!de0) { tar.classList.remove('encendida') } st.p = p; escribe()
  for (const b of $('#puertos').querySelectorAll('[data-p]')) b.setAttribute('aria-pressed', b.dataset.p === p)
  if (!de0) { const nueva = base.cloneNode(); nueva.src = `img/${p}-apagado.webp`; await Promise.race([nueva.decode?.().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); if (n !== turno) return; base.src = nueva.src; viva.srcset = `img/${p}-760.webp 760w, img/${p}.webp 1240w`; viva.src = `img/${p}-760.webp` }
  tar.style.setProperty('--x', x * 100 + '%'); tar.style.setProperty('--y', y * 100 + '%'); $('#lamina').href = etsy()
  await Promise.all([lista(viva), new Promise((r) => setTimeout(r, PARADO ? 0 : de0 ? 700 : 950))]); if (n === turno) tar.classList.add('encendida')
}
const etsy = () => `https://mattehaven.etsy.com/listing/${P[st.p][2]}`

// ——— la imagen, a la medida de la tarjeta impresa (A5)
async function imagen() {
  const i = new Image(); i.src = `img/${st.p}.webp`; await i.decode(); await Promise.all(['400 100px RS', '400 100px RI', '400 100px RN', '600 100px RN'].map((f) => document.fonts.load(f, 'Añ')))
  const W = 1748, H = 2480, c = document.createElement('canvas'), x = c.getContext('2d'), t = dice(); c.width = W; c.height = H; x.drawImage(i, 0, 0, W, H); const g = x.createLinearGradient(0, H * .56, 0, H * .8); g.addColorStop(0, 'rgba(6,11,26,0)'); g.addColorStop(.5, 'rgba(6,11,26,.40)'); g.addColorStop(1, 'rgba(6,11,26,.8)'); x.fillStyle = g; x.fillRect(0, 0, W, H)
  const L = (s, y, k, f, col, al = 'left', X = 130) => { x.font = `${/600/.test(f) ? '600' : '400'} ${k}px ${f.replace('600 ', '')}`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, y) }
  let y = H - 706, k = 178; x.font = `400 ${k}px RS`; while (x.measureText(t.a).width > W - 260) x.font = `400 ${--k}px RS`; L(t.a, y, k, 'RS', '#FFD68C'); y += 122
  for (const l of t.b.split('\n')) { L(l, y, 96, 'RS', '#FFF8E8'); y += 112 } y += 26; L(t.c, y, 50, 'RN', '#FFF8E8'); y += 68; if (t.d) L(t.d, y + 38, 76, 'RI', '#FFF8E8')
  L('MatteHaven', H - 58, 30, '600 RN', '#C4CADC'); L(P[st.p][4], H - 58, 19, 'RN', '#96A0B9', 'right', W - 130); return new Promise((r) => c.toBlob(r, 'image/jpeg', .92))
}
const fichero = async () => new File([await imagen()], `tarjeta-de-reyes-${st.p}.jpg`, { type: 'image/jpeg' })
const di = (t) => { $('#aviso').textContent = t }
function enlace(regalo) { const q = new URLSearchParams({ p: st.p, m: st.m }); if (limpia('para')) q.set('n', limpia('para')); if (st.m === 'r' && limpia('de')) q.set('d', limpia('de')); if (regalo) q.set('g', 1); return `${location.origin}${location.pathname}#${q}` }
const suelta = () => { if (st.v) { st.v = ''; escribe() } }
async function manda() {
  suelta()
  const pido = st.m === 'p', u = enlace(!pido), texto = pido ? `Queridos Reyes: que este año la estrella se pare en ${P[st.p][1]}. ${u}` : u; cuenta(pido ? 'manda-carta' : 'manda-tarjeta')
  if (!limpia('para')) { $('#para').focus(); return di(pido ? 'Escribe antes tu nombre, para que sepan de quién es.' : 'Escribe antes el nombre de quien la va a recibir.') }
  // con el menú del sistema va la imagen; si no lo hay, el enlace abre la tarjeta entera, con su estrella
  try { const f = await fichero(); if (navigator.canShare?.({ files: [f] })) { await navigator.share(pido ? { files: [f], text: texto } : { files: [f] }); return di('Hecho.') } } catch (e) { if (e.name === 'AbortError') return }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(texto)
}
async function guarda() {
  suelta()
  cuenta('guarda'); if (!limpia('para')) { $('#para').focus(); return di(st.m === 'p' ? 'Escribe antes tu nombre.' : 'Escribe antes el nombre de quien la va a recibir.') }
  di('Preparando la tarjeta…'); const f = await fichero()
  if (IOS && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch {} return di('') }
  if (DENTRO) { $('#foto').src = await new Promise((r) => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(f) }); $('#hoja').hidden = false; $('#cierra').focus(); return di('') }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); di('Guardada en tus descargas. Se imprime en A5 o en medio folio.')
}

// ——— para regalar o para pedirla
const SUB = { r: $('#sub').textContent, p: 'Elige tu puerto, escribe tu nombre y mándale la carta a quien haga de Rey Mago en tu casa. Al abrirla verá tu puerto, y desde ahí puede pedirte la lámina.' }
function modo(m) {
  $('#sub').textContent = SUB[m]
  st.m = m; st.v = ''; for (const b of document.querySelectorAll('.modo button')) b.setAttribute('aria-pressed', b.dataset.m === m); const p = m === 'p'
  $('#panel').classList.toggle('solo', p); tar.classList.toggle('solo-carta', p); $('#cde').hidden = p; $('#tpara').textContent = p ? '¿Cómo te llamas?' : '¿Para quién es?'; $('#tpuerto').textContent = p ? 'Tu puerto' : 'Su puerto'; $('#pide').hidden = !p; $('#lamina').className = p ? 'boton segundo' : 'boton primero'; $('#lamina').textContent = p ? 'Ver la lámina' : 'Pedir la lámina'; $('#manda').hidden = p; $('#guarda').textContent = p ? 'Guardar la carta' : 'Guardarla'; $('#pide').after($('#lamina')); if (!p) $('#pide').before($('#lamina')); $('.dos').style.gridTemplateColumns = p ? '1fr' : ''
  di(''); escribe()
}

// ——— arranque
const caja = $('#puertos'); for (const [p, d] of Object.entries(P)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.setAttribute('aria-pressed', p === st.p); b.innerHTML = `<img alt="" src="img/${p}-mini.webp" width="86" height="96">`; b.append(d[0]); caja.append(b) }
const otro = document.createElement('button'); otro.type = 'button'; otro.innerHTML = '<span class="otro" aria-hidden="true">?</span>Otro'; otro.addEventListener('click', () => { cuenta('otro'); $('.mas').scrollIntoView({ behavior: PARADO ? 'auto' : 'smooth', block: 'center' }); $('#otra').focus({ preventScroll: true }) }); caja.append(otro)
caja.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b || b.dataset.p === st.p) return; cuenta('puerto-' + b.dataset.p); para(b.dataset.p); if (tar.getBoundingClientRect().top < -tar.clientHeight * .55 && innerWidth < 900) tar.scrollIntoView({ behavior: PARADO ? 'auto' : 'smooth', block: 'start' }) })
let tecleo = false; for (const id of ['para', 'de']) { $('#' + id).addEventListener('input', () => { if (!tecleo) { tecleo = true; cuenta('escribe') } escribe(); di('') }); $('#' + id).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur() }) }
document.querySelector('.modo').addEventListener('click', (e) => { const m = e.target.dataset?.m; if (m && m !== st.m) { cuenta(m === 'p' ? 'me-la-pido' : 'la-regalo'); modo(m) } })
$('#pon').addEventListener('click', () => { cuenta('pon'); $('#para').focus({ preventScroll: true }); $('.campos').scrollIntoView({ behavior: PARADO ? 'auto' : 'smooth', block: 'center' }) }); $('#manda').addEventListener('click', manda); $('#pide').addEventListener('click', manda); $('#guarda').addEventListener('click', guarda); $('#lamina').addEventListener('click', () => cuenta('lamina-' + st.p)); $('#otra').addEventListener('click', () => cuenta('lamina-otra')); $('#cierra').addEventListener('click', () => { $('#hoja').hidden = true; $('#guarda').focus() })
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#hoja').hidden = true }); addEventListener('resize', escribe)

function lee() {
  const q = new URLSearchParams(location.hash.slice(1)), p = q.get('p'); $('#para').value = (q.get('n') || '').slice(0, 28); $('#de').value = (q.get('d') || '').slice(0, 34); const m = q.get('m') === 'p' ? 'p' : 'r', n = limpia('para')
  modo(n ? 'r' : m)
  if (n && m === 'p') {      // la carta que ha mandado un ciclista: ahora la lee quien hace de Rey Mago
    st.v = 'p'; $('#h1').textContent = `${n} se la ha pedido a los Reyes`; $('#lamina').textContent = 'Pedir su lámina'
    $('#sub').textContent = `Es ${P[P[p] ? p : 'angliru'][1]} en 3D, con su nombre y su tiempo, para colgarlo en la pared. La lámina llega después del día 6, así que hazle la tarjeta para esa mañana: es gratis y sale de aquí.`
  }
  if (n && m === 'r' && q.get('g')) { document.body.classList.add('regalo'); $('#suya').hidden = false; document.title = `${n}, esto es para ti` }
  return P[p] ? p : 'angliru'
}
const p0 = lee(); await document.fonts.load('400 100px RS', 'Añ').catch(() => {}); for (const x of ['para', 'de']) $('#' + x).addEventListener('focus', suelta)
para(p0, p0 === 'angliru'); document.documentElement.dataset.lista = '1'; window.mhReyes = { st, imagen, enlace, para, modo }
