// «Tu recorrido en 3D, dentro de tu web»: se suelta el archivo, se gira en la web de ejemplo y se copia la línea. El mapa de la muestra es el mismo que se pega (/mapa-3d/), en un <iframe> de la misma casa.
// El recorrido llega también en la dirección (#r=…): es el enlace que hace gpx.js, desde «Ponlo en tu web». El archivo no sale del aparato.
import { leeFichero, comprime, descomprime, limpia, metros, noVale } from './ruta.js'
import { pide } from './pide.js'
const { round, max, min } = Math, $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], T = JSON.parse($('#textos').textContent), I = document.documentElement.lang, MOVIL = matchMedia('(pointer:coarse)').matches
const CASA = 'https://mattehaven.com/', ALTOS = ['420px', '560px', 'min(78vh,680px)'], cuenta = (e) => { try { window.mhCuenta?.('mapa-web-' + e, true) } catch {} }
const st = { P: null, km: 0, sube: null, nombre: '', dia: '', noche: 0, alto: 2, marca: 0, sitios: [] }, marco = $('#mapa'), estado = $('#estado')
const W = () => { try { return marco.contentWindow?.mhMapa } catch { return null } }, espera = (ms) => new Promise((r) => setTimeout(r, ms))
async function mapa() { for (let i = 0; i < 300; i++) { const w = W(); if (w && (w.listo || i > 60)) return w; await espera(100) } return null }   // la muestra se abre sola al verla; si tarda, no se la espera
const di = (s, mal) => { estado.textContent = s; estado.classList.toggle('mal', !!mal) }, avisa = (s) => { $('#aviso').textContent = s }

// ——— la línea
const hitos = () => st.sitios.filter(([n, k]) => n && k !== '' && +k >= 0 && +k <= st.km + 1).map(([n, k]) => [n.replace(/[|@]/g, ' ').slice(0, 28), +k])
function recorrido(tope) { const w = W(), H = hitos(), q = new URLSearchParams({ i: I, ...(st.nombre && { l: st.nombre }), ...(st.dia && { d: st.dia }), k: st.km.toFixed(1), ...(st.sube && { s: String(round(st.sube)) }), z: String(st.noche), ...(w?.V && { a: String(round(((w.V.az % 360) + 360) % 360)) }), ...(H.length && { h: H.map(([n, k]) => `${n}@${k}`).join('|') }), r: comprime(st.P, tope) }); return q }
const direccion = (tope = 420) => st.P ? `${CASA}mapa-3d/#${recorrido(tope)}` : `${CASA}mapa-3d/#c=muestra`, esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const linea = () => `<iframe src="${direccion(700)}" title="${esc(`${st.nombre || T.og} ${st.nombre ? T.enweb : ''}`.trim())}" style="width:100%;height:${ALTOS[st.alto]};border:0;border-radius:14px" loading="lazy" allow="fullscreen"></iframe><p style="margin:6px 2px 0;font-size:13px">${T.app}: <a href="${CASA}${T.carpeta}/">MatteHaven</a></p>`
let tl = 0; const escribe = () => { clearTimeout(tl); tl = setTimeout(() => { $('#codigo').textContent = linea() }, 60) }

// ——— la muestra
let turno = 0
const config = () => ({ lugar: st.nombre, dia: st.dia, noche: st.noche, idioma: I, rutas: [{ n: '', r: comprime(st.P, 700), km: +st.km.toFixed(2), sube: st.sube ? round(st.sube) : null, hitos: hitos() }] })
async function abre(az = null) { const n = ++turno; di(T.subiendo); const w = await mapa(); if (!w || n !== turno) return; const ok = await w.abre({ ...config(), ...(az !== null && { az }) }); if (n !== turno) return; if (!ok) return di(T.red, true); pintaMarca(); di(T.mio); escribe() }
function pintaMarca() { W()?.marca?.(st.marca ? [T.boton, '#'] : null) }
async function pon(r, d = {}) {
  const P = r.puntos; let s = 0; for (let i = 1; i < P.length; i++) s += metros(P[i - 1], P[i]); const km = d.km || s / 1000; if (km < .3) throw new Error('corto'); st.P = P; st.km = km; st.sube = d.sube ?? subida(st.P, s); st.nombre = d.nombre ?? (GENERICO.test(r.nombre || '') ? '' : (r.nombre || '').slice(0, 40)); st.dia = d.dia ?? ''; st.noche = d.noche ?? 0; $('#nombre').value = st.nombre; $('#fecha').value = st.dia; aprieta('#luces', st.noche); if (!st.sitios.length) sitio(); avisa(''); $('#prueba').scrollIntoView({ behavior: 'smooth', block: 'start' }); return abre(d.az ?? null)
}
const GENERICO = /^((morning|lunch|afternoon|evening|night) (run|ride|trail run|walk|hike|workout|activity|virtual)|carrera (de|por) (la )?(mañana|tarde|noche|mediod[ií]a)|carrera a la hora|(vuelta|salida) (en bici|por la )|bicicleta|course à pied|sortie (à )?vélo|corsa (mattutina|pomeridiana|serale)|giro (mattutino|pomeridiano|serale|in bici)|(lauf|radfahrt|fahrt) am |activity|actividad|activité|attività|aktivität|track\b|export|unnamed|sin t[ií]tulo|new |untitled|(ruta|route|mapa?|course|recorrido|parcours|percorso|strecke)?[ _-]*\d*$)/i
function subida(P, tot) {   // con las alturas del archivo, sin contar baches de menos de 5 m; si no las trae, las pone el terreno
  const h = P.map((p) => p[2]).filter((v) => v !== null && v !== undefined); if (h.length < P.length * .8) return null; const r = max(1, round(40 / (tot / P.length))), S = [0]; for (const v of h) S.push(S.at(-1) + v); const m = h.map((_, i) => { const a = max(0, i - r), b = min(h.length, i + r + 1); return (S[b] - S[a]) / (b - a) }); let u = 0, v = m[0]; for (const q of m) { if (q - v > 5) { u += q - v; v = q } else if (v - q > 5) v = q } return u
}
// lo que falla se dice debajo del botón: abajo, con la muestra, no se veía (2/1/2027)
const porque = $('#porque')
async function toma(f) { if (!f) return; porque.textContent = ''; try { await pon(await leeFichero(f)); cuenta('sube') } catch (e) { noVale(e, { T, di: (s) => { porque.textContent = s }, donde: porque, cuenta }) } }
if (MOVIL) $('#fichero').removeAttribute('accept')
$('#fichero').addEventListener('change', (e) => { toma(e.target.files[0]); e.target.value = '' })
let dentro = 0; for (const [t, f] of [['dragenter', () => { dentro++; document.documentElement.classList.add('soltando') }], ['dragleave', () => { if (--dentro <= 0) { dentro = 0; document.documentElement.classList.remove('soltando') } }], ['dragover', () => {}], ['drop', (e) => { dentro = 0; document.documentElement.classList.remove('soltando'); toma(e.dataTransfer.files[0]) }]]) addEventListener(t, (e) => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); f(e) })

// ——— los mandos
const aprieta = (g, v) => { for (const b of $$(g + ' button')) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))) }, grupo = (g, f) => $(g).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; aprieta(g, b.dataset.v); f(+b.dataset.v) })
grupo('#planes', (v) => { st.marca = v; $('#gratis').hidden = !!v; $('#pedido').hidden = !v; pintaMarca(); if (v) cuenta('marca') })
grupo('#anchos', (v) => { $('#ventana').classList.toggle('movil', !!v); cuenta(v ? 'movil' : 'pc') })
grupo('#luces', (v) => { st.noche = v; W()?.luz?.(v); escribe() })
grupo('#altos', (v) => { st.alto = v; marco.style.height = ALTOS[v]; escribe() })
let te = 0; const rotula = () => { clearTimeout(te); te = setTimeout(() => { if (st.P) W()?.datos?.({ lugar: st.nombre, dia: st.dia, hitos: hitos() }); escribe() }, 350) }
$('#nombre').addEventListener('input', (e) => { st.nombre = e.target.value.replace(/\s+/g, ' ').trim(); rotula() }); $('#fecha').addEventListener('change', (e) => { st.dia = e.target.value; rotula() })
function sitio() { const i = st.sitios.push(['', '']) - 1, d = document.createElement('div'); d.innerHTML = `<span><label for="s${i}">${T.sitio}</label><input type="text" id="s${i}" maxlength="28" autocomplete="off" spellcheck="false"></span><span><label for="k${i}">${T.km}</label><input type="number" id="k${i}" min="0" step="0.1" inputmode="decimal"></span>`; if (!i) d.querySelector('input').placeholder = T.ejsitio; $('#sitios').append(d); d.querySelectorAll('input').forEach((q, j) => q.addEventListener('input', () => { st.sitios[i][j] = q.value.trim(); rotula() })) }
$('#otro').addEventListener('click', () => { if (st.sitios.length < 14) sitio() }); sitio()

// ——— copiar y pedir
async function copia(s, bien, que) { if (!st.P) { avisa(T.antes); return $('.elegir').scrollIntoView({ behavior: 'smooth', block: 'center' }) } cuenta(que); try { await navigator.clipboard.writeText(s); avisa(bien) } catch { avisa(T.nocopia) } }
$('#copiar').addEventListener('click', () => { const s = linea(); $('#codigo').textContent = s; copia(s, T.copiada, 'copia') }); $('#direccion').addEventListener('click', () => copia(direccion(), T.copiadad, 'direccion'))
for (const b of $$('[data-plan]')) b.addEventListener('click', (e) => { e.preventDefault(); const q = st.P ? recorrido(150) : null; pide({ a: T.buzon, asunto: T.asunto, cuerpo: T.cuerpo.replace('§', () => T.quiero[b.dataset.plan]) + (q ? `${CASA}${T.carpeta}/#${q}` : ''), T, cuenta }) })
addEventListener('blur', escribe); $('#codigo').addEventListener('pointerenter', escribe)

// ——— el vuelo de muestra: no baja nada hasta que se llega a él; con «menos movimiento» no arranca solo
{ const v = $('#volar'), b = $('#oir'), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, carga = () => { if (!v.src) v.src = v.dataset.src }, anda = () => v.play().catch(() => {}); if (quieto) { carga(); v.controls = true }
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) return v.pause(); if (!quieto) { carga(); anda() } }, { threshold: .35 }).observe(v)
  b.addEventListener('click', () => { carga(); v.muted = !v.muted; if (!v.muted) { v.currentTime = 0; cuenta('vuelo') } anda(); b.textContent = v.muted ? b.dataset.si : b.dataset.no }) }

// ——— el principio
{ const q = new URLSearchParams(location.hash.slice(1)), g = (k, n) => (q.get(k) || '').slice(0, n); if (q.get('r')) try { pon(limpia({ puntos: descomprime(q.get('r')) }), { nombre: g('l', 40), dia: /^\d{4}-\d\d-\d\d$/.test(g('d', 10)) ? g('d', 10) : '', noche: q.get('z') === '1' ? 1 : 0, km: +g('k', 7) || null, sube: +g('s', 6) || null, az: q.has('a') ? (+g('a', 6) || 0) % 360 : null }).catch(escribe); cuenta('trae') } catch { escribe() } else escribe() }
window.mhWeb = { st, linea, direccion, toma, pon }
