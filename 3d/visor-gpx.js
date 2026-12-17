// Visor «Mira tu ruta en 3D» de MatteHaven: la persona elige un GPX y ve su recorrido en rojo sobre el relieve real,
// para girarlo con el dedo o el ratón. Todo pasa en el navegador: el GPX no sale del dispositivo; solo se piden las
// teselas de elevación de la zona (Terrain Tiles de AWS, formato terrarium), que no llevan la ruta.
// Lo copia scripts/visor-gpx.mjs a dist/web/3d/visor-gpx.js; los textos van en la página (<script id="textos-visor">).
// three.js 0.180.0 (MIT) en vendor/, el mismo que usa visor.js (las 16 carreras).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, ShaderMaterial,
  CanvasTexture, SRGBColorSpace, Vector3, Spherical, OrbitControls,
} from './vendor/three-r180.min.js'

const T = JSON.parse(document.getElementById('textos-visor').textContent)
const html = document.documentElement
const $ = (s) => document.querySelector(s)
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches
const tactil = matchMedia('(pointer: coarse)').matches
const caja = $('#caja'), lienzo = $('#lienzo'), capa = $('#etiquetas'), pista = $('#pista'), entrada = $('#archivo')
// Para las pruebas (y para mirar desde la consola): estado, tiempos, cifras, teselas y errores.
const VISOR = (window.__visorGpx = { estado: 'vacio', errores: [], tiempos: {} })

// Exageración vertical moderada (la página la dice), margen alrededor de la ruta (a cada lado, fracción del lado mayor),
// caja máxima (más grande y el relieve sale sin detalle con 16 teselas) y mínima (una ruta de 300 m sale en su ladera).
const EXAG = 1.5, MARGEN = 0.15, MAX_LADO_KM = 300, MIN_EXT_KM = 2.5
// Como mucho 4 × 4 teselas; zoom máximo 14 (los datos de Europa no tienen más detalle). Malla de 256 en el móvil, 512 en
// el ordenador. Archivos de más de 60 MB: no (un GPX de un día entero con pulso y potencia ronda los 10-20 MB).
const MAX_TESELAS = 4, ZMAX = 14, MALLA = tactil ? 256 : 512, MAX_MB = 60
// El relieve se funde con el fondo en un cuadrado redondeado, como en visor.js (ISLA de scripts/visor-3d.mjs).
const ISLA0 = 0.86, ISLA1 = 1.0
const enIsla = (u, v) => ((2 * u - 1) ** 4 + (2 * v - 1) ** 4) ** 0.25

const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, T.sepMiles)
const kms = (d) => (d >= 100 ? miles(d) : d.toFixed(1).replace('.', T.sepDec))
const rellenar = (s, d = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '')
const ms = (t0) => Math.round(performance.now() - t0)
const siguienteCuadro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)))

class ErrorVisor extends Error {
  constructor(codigo, datos = {}, causa = null) { super(causa?.message || codigo); this.codigo = codigo; this.datos = datos }
}

// ── Estados de la página: vacio, cargando, error, listo (clases en <html>; el CSS enseña lo de cada uno) ─────────
function estado(e) {
  for (const c of ['vacio', 'cargando', 'error', 'listo']) html.classList.toggle(c, c === e)
  VISOR.estado = e
}
function progreso(texto, frac) {
  $('#carga-texto').textContent = texto
  $('#carga-barra').style.transform = `scaleX(${Math.max(0.03, Math.min(1, frac)).toFixed(3)})`
}
function mostrarError(err) {
  const c = err instanceof ErrorVisor ? err.codigo : 'raro'
  const m = T.errores[c] || T.errores.raro
  $('#error-t').textContent = rellenar(m.t, err.datos)
  $('#error-d').textContent = rellenar(m.d, err.datos)
  html.classList.toggle('error-larga', c === 'larga')
  VISOR.errores.push(c === 'raro' ? `raro: ${err?.message || err}` : c)
  parar()
  estado('error')
  $('#error-boton').focus({ preventScroll: true })
}

let gl2 = false
try { gl2 = !!document.createElement('canvas').getContext('webgl2') } catch { gl2 = false }
if (!gl2) html.classList.add('sin-webgl')

// ── Elegir el archivo: botón, o arrastrarlo encima (ordenador) ───────────────────────────────────────────────
for (const b of document.querySelectorAll('[data-elegir]')) b.addEventListener('click', () => { entrada.value = ''; entrada.click() })
entrada.addEventListener('change', () => { const f = entrada.files && entrada.files[0]; if (f) cargar(f) })
const hayArchivos = (e) => [...(e.dataTransfer?.types || [])].includes('Files')
let arrastres = 0
addEventListener('dragenter', (e) => { if (!hayArchivos(e)) return; e.preventDefault(); arrastres++; html.classList.add('arrastrando') })
addEventListener('dragover', (e) => { if (!hayArchivos(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy' })
addEventListener('dragleave', (e) => { if (!hayArchivos(e)) return; if (--arrastres <= 0) { arrastres = 0; html.classList.remove('arrastrando') } })
addEventListener('drop', (e) => {
  if (!hayArchivos(e)) return
  e.preventDefault(); arrastres = 0; html.classList.remove('arrastrando')
  const f = e.dataTransfer.files && e.dataTransfer.files[0]
  if (f) cargar(f)
})

let turno = 0
async function cargar(archivo) {
  const mio = ++turno
  const t0 = performance.now()
  VISOR.tiempos = {}
  VISOR.listo = false
  parar()
  estado('cargando')
  progreso(T.leyendo, 0.04)
  try {
    if (!gl2) throw new ErrorVisor('webgl')
    if (archivo.size > MAX_MB * 1024 * 1024) throw new ErrorVisor('grande', { mb: MAX_MB })
    const ruta = leerGpx(await archivo.text(), archivo.name)
    VISOR.tiempos.lectura = ms(t0)
    const zona = cajaDeRuta(ruta)
    const dem = await bajarRelieve(zona, (n, t) => { if (mio === turno) progreso(rellenar(T.bajando, { n, t }), 0.1 + (0.75 * n) / t) })
    if (mio !== turno) return
    VISOR.tiempos.teselas = ms(t0)
    progreso(T.dibujando, 0.92)
    await siguienteCuadro()
    if (mio !== turno) return
    const cifras = calcularCifras(ruta, zona, dem)
    montar(ruta, zona, dem, cifras)
    VISOR.tiempos.listo = ms(t0)
  } catch (e) {
    if (mio !== turno) return
    if (!(e instanceof ErrorVisor) || e.codigo === 'red') console.error(e)
    mostrarError(e)
  }
}

// ── GPX: puntos de track (trkpt) o, si no hay, de ruta (rtept) ─────────────────────────────────────────────
function leerGpx(texto, nombreArchivo = '') {
  const pts = []
  let nombre = ''
  const doc = new DOMParser().parseFromString(texto, 'application/xml')
  const roto = doc.getElementsByTagName('parsererror').length > 0
  const anadir = (lat, lon, corte) => {
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180) pts.push({ lat, lon, corte: corte && pts.length > 0 })
  }
  if (!roto) {
    if (doc.documentElement.localName.toLowerCase() !== 'gpx') throw new ErrorVisor('noGpx')
    let nodos = doc.getElementsByTagNameNS('*', 'trkpt')
    if (!nodos.length) nodos = doc.getElementsByTagNameNS('*', 'rtept')
    let padre = null
    for (const n of nodos) {
      anadir(parseFloat(n.getAttribute('lat')), parseFloat(n.getAttribute('lon')), n.parentNode !== padre)
      padre = n.parentNode
    }
    for (const p of ['metadata', 'trk', 'rte']) {
      const el = doc.getElementsByTagNameNS('*', p)[0]
      const nm = el && [...el.children].find((c) => c.localName === 'name')
      if (nm && nm.textContent.trim()) { nombre = nm.textContent.trim(); break }
    }
  } else if (/<gpx[\s>]/i.test(texto)) {
    // XML mal formado (pasa con algunos exportadores): los puntos con una expresión regular, como topo-lamina.mjs.
    const tipo = /<trkpt\b/i.test(texto) ? 'trkpt' : 'rtept'
    for (const m of texto.matchAll(new RegExp(`<${tipo}\\b([^>]*)>`, 'gi'))) {
      const lat = parseFloat((m[1].match(/\blat\s*=\s*["']([^"']+)/) || [])[1])
      const lon = parseFloat((m[1].match(/\blon\s*=\s*["']([^"']+)/) || [])[1])
      anadir(lat, lon, false)
    }
  } else throw new ErrorVisor('noGpx')
  if (pts.length < 2) throw new ErrorVisor('sinPuntos')
  if (!nombre) nombre = nombreArchivo.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  if (nombre.length > 80) nombre = `${nombre.slice(0, 78).trim()}…`
  return { pts, nombre }
}

function cajaDeRuta({ pts }) {
  let s = 90, n = -90, o = 180, e = -180
  for (const p of pts) { if (p.lat < s) s = p.lat; if (p.lat > n) n = p.lat; if (p.lon < o) o = p.lon; if (p.lon > e) e = p.lon }
  const cLat = (s + n) / 2, cLon = (o + e) / 2, cos = Math.cos((cLat * Math.PI) / 180)
  const ext = Math.max((e - o) * 111.32 * cos, (n - s) * 110.574)
  if (ext < 0.02) throw new ErrorVisor('corta')
  const lado = Math.max(ext, MIN_EXT_KM) * (1 + 2 * MARGEN)
  if (lado > MAX_LADO_KM) throw new ErrorVisor('larga', { km: miles(Math.round(lado / 10) * 10) })
  return {
    lado, cos, sur: cLat - lado / 2 / 110.574, norte: cLat + lado / 2 / 110.574,
    oeste: cLon - lado / 2 / (111.32 * cos), este: cLon + lado / 2 / (111.32 * cos),
  }
}

// ── Relieve: teselas terrarium de AWS (altura = R·256 + G + B/256 − 32768) ───────────────────────────────────
const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z
const lat2y = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z }
const urlTesela = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${(((x % 2 ** z) + 2 ** z) % 2 ** z)}/${y}.png`

async function pedir(url) {
  for (let intento = 0; ; intento++) {
    const ctl = new AbortController(), reloj = setTimeout(() => ctl.abort(), 20000)
    try {
      const r = await fetch(url, { mode: 'cors', signal: ctl.signal })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return await r.arrayBuffer()
    } catch (e) {
      if (intento >= 1) throw new ErrorVisor('red', {}, e)
    } finally { clearTimeout(reloj) }
  }
}

// PNG propio (RGB o RGBA de 8 bits, sin entrelazar, como las teselas): lee los bytes tal cual. Leer un canvas no sirve
// siempre: algunos navegadores meten ruido al leerlo (protección contra el rastreo) y un ±1 en el rojo son 256 m.
async function pngPropio(buf) {
  const b = new Uint8Array(buf), dv = new DataView(buf)
  if (b.length < 33 || b[1] !== 0x50 || b[2] !== 0x4e || b[3] !== 0x47) return null
  let o = 8, w = 0, h = 0, prof = 0, color = 0, entrel = 0
  const idat = []
  while (o + 8 <= b.length) {
    const largo = dv.getUint32(o), tipo = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7])
    if (tipo === 'IHDR') { w = dv.getUint32(o + 8); h = dv.getUint32(o + 12); prof = b[o + 16]; color = b[o + 17]; entrel = b[o + 20] }
    else if (tipo === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + largo))
    else if (tipo === 'IEND') break
    o += 12 + largo
  }
  if (prof !== 8 || (color !== 2 && color !== 6) || entrel || w !== 256 || h !== 256) return null
  const bpp = color === 2 ? 3 : 4, paso = w * bpp
  const crudo = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  if (crudo.length < h * (paso + 1)) return null
  const px = new Uint8Array(w * h * bpp)
  for (let y = 0; y < h; y++) {
    const f = crudo[y * (paso + 1)], src = y * (paso + 1) + 1, dst = y * paso
    for (let x = 0; x < paso; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, ar = y ? px[dst - paso + x] : 0, c = y && x >= bpp ? px[dst - paso + x - bpp] : 0
      let v = crudo[src + x]
      if (f === 1) v += a
      else if (f === 2) v += ar
      else if (f === 3) v += (a + ar) >> 1
      else if (f === 4) { const p = a + ar - c, pa = Math.abs(p - a), pb = Math.abs(p - ar), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? ar : c }
      px[dst + x] = v & 255
    }
  }
  return { px, bpp }
}
async function pngCanvas(buf) {
  const blob = new Blob([buf], { type: 'image/png' })
  let fuente
  try { fuente = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) } catch {
    fuente = new Image(); fuente.src = URL.createObjectURL(blob); await fuente.decode()
  }
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(fuente, 0, 0)
  return { px: x.getImageData(0, 0, 256, 256).data, bpp: 4 }
}
async function alturasTesela(buf) {
  let d = null
  if (typeof DecompressionStream === 'function') {
    try { d = await pngPropio(buf) } catch (e) { VISOR.errores.push(`png: ${e.message}`) }
  }
  if (d) VISOR.decodificador = 'png'
  else { d = await pngCanvas(buf); VISOR.decodificador = 'canvas' }
  const { px, bpp } = d, H = new Float32Array(256 * 256)
  for (let k = 0; k < H.length; k++) H[k] = px[k * bpp] * 256 + px[k * bpp + 1] + px[k * bpp + 2] / 256 - 32768
  return H
}

// Desenfoque de caja separable (r píxeles a cada lado), con los bordes repetidos.
function desenfocar(src, w, h, r) {
  if (r < 1) return src
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1
  for (let j = 0; j < h; j++) {
    const f = j * w
    let s = 0
    for (let i = -r; i <= r; i++) s += src[f + Math.min(w - 1, Math.max(0, i))]
    for (let i = 0; i < w; i++) {
      tmp[f + i] = s / n
      s += src[f + Math.min(w - 1, i + r + 1)] - src[f + Math.max(0, i - r)]
    }
  }
  for (let i = 0; i < w; i++) {
    let s = 0
    for (let j = -r; j <= r; j++) s += tmp[Math.min(h - 1, Math.max(0, j)) * w + i]
    for (let j = 0; j < h; j++) {
      out[j * w + i] = s / n
      s += tmp[Math.min(h - 1, j + r + 1) * w + i] - tmp[Math.max(0, j - r) * w + i]
    }
  }
  return out
}
const bil = (a, w, h, x, y) => {
  x = Math.min(w - 1.0001, Math.max(0, x)); y = Math.min(h - 1.0001, Math.max(0, y))
  const x0 = Math.floor(x), y0 = Math.floor(y), dx = x - x0, dy = y - y0, k = y0 * w + x0
  return (a[k] * (1 - dx) + a[k + 1] * dx) * (1 - dy) + (a[k + w] * (1 - dx) + a[k + w + 1] * dx) * dy
}

async function bajarRelieve(zona, avance) {
  const rango = (z) => ({
    x0: Math.floor(lon2x(zona.oeste, z)), x1: Math.floor(lon2x(zona.este, z) - 1e-9),
    y0: Math.floor(lat2y(zona.norte, z)), y1: Math.floor(lat2y(zona.sur, z) - 1e-9),
  })
  let z = ZMAX
  while (z > 3) { const r = rango(z); if (r.x1 - r.x0 + 1 <= MAX_TESELAS && r.y1 - r.y0 + 1 <= MAX_TESELAS) break; z-- }
  const r = rango(z), ntx = r.x1 - r.x0 + 1, nty = r.y1 - r.y0 + 1, W = ntx * 256, Hh = nty * 256
  const alt = new Float32Array(W * Hh)
  const lista = []
  for (let ty = r.y0; ty <= r.y1; ty++) for (let tx = r.x0; tx <= r.x1; tx++) lista.push([tx, ty])
  let hechas = 0
  avance(0, lista.length)
  await Promise.all(lista.map(async ([tx, ty]) => {
    const H = await alturasTesela(await pedir(urlTesela(z, tx, ty)))
    const ox = (tx - r.x0) * 256, oy = (ty - r.y0) * 256
    for (let j = 0; j < 256; j++) alt.set(H.subarray(j * 256, j * 256 + 256), (oy + j) * W + ox)
    avance(++hechas, lista.length)
  }))
  // Si se leyó con el canvas, los picos falsos de un punto (más de 200 m sobre o bajo la mediana de sus vecinos) fuera.
  if (VISOR.decodificador === 'canvas') {
    const orig = Float32Array.from(alt)
    let n = 0
    for (let j = 1; j < Hh - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i, v = [orig[k - 1], orig[k + 1], orig[k - W], orig[k + W]].sort((a, b) => a - b), med = (v[1] + v[2]) / 2
      if (Math.abs(orig[k] - med) > 200) { alt[k] = med; n++ }
    }
    VISOR.reparadas = n
  }
  // Recorte a la caja: rejilla de cw × ch puntos con las esquinas en los bordes de la caja.
  const X0 = (lon2x(zona.oeste, z) - r.x0) * 256, X1 = (lon2x(zona.este, z) - r.x0) * 256
  const Y0 = (lat2y(zona.norte, z) - r.y0) * 256, Y1 = (lat2y(zona.sur, z) - r.y0) * 256
  const cw = Math.max(16, Math.round(X1 - X0)), ch = Math.max(16, Math.round(Y1 - Y0))
  const crudo = new Float32Array(cw * ch)
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) crudo[j * cw + i] = bil(alt, W, Hh, X0 + (i / (cw - 1)) * (X1 - X0) - 0.5, Y0 + (j / (ch - 1)) * (Y1 - Y0) - 0.5)
  // Mar: lo que está a 0 m o menos y toca el borde de la caja (una depresión de interior no cuenta). Plano a 0 m.
  const agua = new Uint8Array(cw * ch), pila = []
  const marcar = (k) => { if (!agua[k] && crudo[k] <= 0) { agua[k] = 1; pila.push(k) } }
  for (let i = 0; i < cw; i++) { marcar(i); marcar((ch - 1) * cw + i) }
  for (let j = 0; j < ch; j++) { marcar(j * cw); marcar(j * cw + cw - 1) }
  while (pila.length) {
    const k = pila.pop(), i = k % cw, j = (k - i) / cw
    if (i > 0) marcar(k - 1); if (i < cw - 1) marcar(k + 1); if (j > 0) marcar(k - cw); if (j < ch - 1) marcar(k + cw)
  }
  let hayAgua = false
  for (let k = 0; k < crudo.length; k++) if (agua[k]) { crudo[k] = 0; hayAgua = true }
  // Un píxel de desenfoque quita el ruido del modelo sin perder las crestas.
  const g = desenfocar(crudo, cw, ch, 1)
  VISOR.z = z; VISOR.teselas = lista.length; VISOR.recorte = [cw, ch]
  return { g, agua, hayAgua, cw, ch, mpp: (zona.lado * 1000) / (cw - 1), z }
}

// ── Cifras: distancia del GPX; desnivel y altitud máxima, del relieve bajo la ruta ─────────────────────────────
const RT = 6371008.8
function haversine(a, b) {
  const f1 = (a.lat * Math.PI) / 180, f2 = (b.lat * Math.PI) / 180, df = f2 - f1, dl = ((b.lon - a.lon) * Math.PI) / 180
  const h = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2
  return 2 * RT * Math.asin(Math.min(1, Math.sqrt(h)))
}
function uvDe(zona) {
  const x0 = lon2x(zona.oeste, 20), x1 = lon2x(zona.este, 20), y0 = lat2y(zona.norte, 20), y1 = lat2y(zona.sur, 20)
  return (p) => [(lon2x(p.lon, 20) - x0) / (x1 - x0), (lat2y(p.lat, 20) - y0) / (y1 - y0)]
}
function calcularCifras({ pts }, zona, dem) {
  const uv = uvDe(zona), { g, cw, ch, mpp } = dem
  const acum = new Float64Array(pts.length), alt = new Float32Array(pts.length)
  for (let k = 0; k < pts.length; k++) {
    if (k) acum[k] = acum[k - 1] + (pts[k].corte ? 0 : haversine(pts[k - 1], pts[k]))
    const [u, v] = uv(pts[k])
    alt[k] = bil(g, cw, ch, u * (cw - 1), v * (ch - 1))
  }
  const total = acum[pts.length - 1]
  // Perfil cada `paso` metros (no menos de la mitad de un píxel del relieve), media móvil de ~80 m (el GPS que baila
  // de lado en una ladera no suma subidas falsas) y una banda muerta de 1,5 m.
  const paso = Math.max(10, mpp / 2), n = Math.max(2, Math.floor(total / paso) + 1)
  const perfil = new Float32Array(n)
  let k = 0, techo = -Infinity
  for (let i = 0; i < n; i++) {
    const d = Math.min(total, i * paso)
    while (k < pts.length - 2 && acum[k + 1] < d) k++
    const tramo = acum[k + 1] - acum[k], t = tramo > 0 ? (d - acum[k]) / tramo : 0
    perfil[i] = alt[k] + (alt[k + 1] - alt[k]) * Math.min(1, Math.max(0, t))
  }
  for (const v of alt) if (v > techo) techo = v
  const m = Math.max(1, Math.round(40 / paso)), suave = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0
    for (let j = Math.max(0, i - m); j <= Math.min(n - 1, i + m); j++) { s += perfil[j]; c++ }
    suave[i] = s / c
  }
  let dmas = 0, nivel = suave[0]
  for (const v of suave) {
    if (v > nivel + 1.5) { dmas += v - 1.5 - nivel; nivel = v - 1.5 } else if (v < nivel - 1.5) nivel = v + 1.5
  }
  const a = pts[0], b = pts[pts.length - 1]
  return { km: total / 1000, dmas: Math.round(dmas), techo: Math.round(techo), juntas: haversine(a, b) < 300, tosco: mpp > 60 }
}

// Douglas-Peucker en metros: la ruta con como mucho `max` puntos (como simplificar() de scripts/visor-3d.mjs).
function simplificar(p, max) {
  if (p.length <= max) return p
  const dp = (tol) => {
    const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1
    const pila = [[0, p.length - 1]]
    while (pila.length) {
      const [a, b] = pila.pop()
      let dmax = 0, imax = -1
      const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy)
      for (let i = a + 1; i < b; i++) {
        const d = L < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L
        if (d > dmax) { dmax = d; imax = i }
      }
      if (dmax > tol && imax > 0) { keep[imax] = 1; pila.push([a, imax], [imax, b]) }
    }
    return p.filter((_, i) => keep[i])
  }
  let tol = 1, r = dp(tol)
  while (r.length > max) { tol *= 1.4; r = dp(tol) }
  return r
}

// ── Textura: el relieve en el papel de las láminas (luz del noroeste, sombras gris pardo, curvas de nivel suaves) ──
const PAPEL_BAJO = [230, 222, 207], PAPEL_ALTO = [245, 241, 233], SOMBRA = [118, 103, 87], LUZ = [253, 251, 246]
const AGUA = [207, 217, 219], ORILLA = [176, 190, 194], CURVA = [139, 117, 92]
function texturaRelieve(dem, zmin, zmax) {
  const { g, agua, cw, ch, mpp } = dem
  const c = document.createElement('canvas')
  c.width = cw; c.height = ch
  const x = c.getContext('2d')
  const img = x.createImageData(cw, ch), d = img.data
  // En zonas grandes (píxeles de 100-300 m) las pendientes se suavizan: la luz se exagera algo más, solo en la textura.
  const zf = EXAG * Math.min(2.6, Math.max(1, (mpp / 20) ** 0.35))
  const rango = Math.max(1, zmax - zmin)
  // Curvas: como mucho unas 10 en el desnivel de la caja, de 10, 20, 25, 50, 100, 200 o 500 m, y no más juntas que
  // un cuarto de píxel del relieve (en llano, cada 10 m salían manchas de ruido); maestra cada 5.
  const eq = [10, 20, 25, 50, 100, 200, 500].find((v) => rango / v <= 10 && v >= mpp / 4) || 1000
  const ix = (i, j) => Math.min(ch - 1, Math.max(0, j)) * cw + Math.min(cw - 1, Math.max(0, i))
  // Las curvas salen de un relieve algo más suave que el sombreado: en llano, el ruido de pocos metros las rizaba.
  const gc = desenfocar(g, cw, ch, 2)
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const k = j * cw + i, o = k * 4
    let r, gg, b
    if (agua[k]) {
      const orilla = !agua[ix(i - 1, j)] || !agua[ix(i + 1, j)] || !agua[ix(i, j - 1)] || !agua[ix(i, j + 1)]
      ;[r, gg, b] = orilla ? ORILLA : AGUA
    } else {
      const dx = ((g[ix(i + 1, j)] - g[ix(i - 1, j)]) / (2 * mpp)) * zf, dy = ((g[ix(i, j + 1)] - g[ix(i, j - 1)]) / (2 * mpp)) * zf
      // Luz desde el noroeste a 45° (en la imagen, y crece hacia el sur): 1 = llano; más, ladera al sol; menos, sombra.
      const s = (0.5 * dx + 0.5 * dy + Math.SQRT1_2) / Math.sqrt(dx * dx + dy * dy + 1) / Math.SQRT1_2
      const e = Math.min(1, Math.max(0, (g[k] - zmin) / rango))
      const base = [0, 1, 2].map((q) => PAPEL_BAJO[q] + (PAPEL_ALTO[q] - PAPEL_BAJO[q]) * e)
      if (s < 1) { const t = 0.36 + 0.64 * Math.max(0, s); r = SOMBRA[0] + (base[0] - SOMBRA[0]) * t; gg = SOMBRA[1] + (base[1] - SOMBRA[1]) * t; b = SOMBRA[2] + (base[2] - SOMBRA[2]) * t }
      else { const t = Math.min(1, (s - 1) * 0.9); r = base[0] + (LUZ[0] - base[0]) * t; gg = base[1] + (LUZ[1] - base[1]) * t; b = base[2] + (LUZ[2] - base[2]) * t }
      const nivel = Math.floor(gc[k] / eq), nd = Math.floor(gc[ix(i + 1, j)] / eq), na = Math.floor(gc[ix(i, j + 1)] / eq)
      if (nivel !== nd || nivel !== na) {
        const maestra = Math.max(nivel, nd, na) % 5 === 0
        const a = maestra ? 0.34 : 0.17
        r += (CURVA[0] - r) * a; gg += (CURVA[1] - gg) * a; b += (CURVA[2] - b) * a
      }
    }
    d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255
  }
  x.putImageData(img, 0, 0)
  return c
}

// ── Escena 3D (se crea con la primera ruta y se reutiliza con las siguientes) ─────────────────────────────────
let E = null // { renderer, escena, camara, grupo, controles, ... }
let actual = null // lo de la ruta que se ve: mallas, etiquetas, medidas
const tmp = new Vector3(), sph = new Spherical()

function crearEscena() {
  const renderer = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' })
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mostrarError(new ErrorVisor('perdido')) })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  const escena = new Scene(), camara = new PerspectiveCamera(32, 1, 0.01, 1000), grupo = new Group()
  escena.add(grupo)
  const controles = new OrbitControls(camara, lienzo)
  Object.assign(controles, { enableDamping: true, dampingFactor: 0.075, rotateSpeed: 0.7, zoomSpeed: 0.9, screenSpacePanning: false, minPolarAngle: 0.12, maxPolarAngle: 1.3, autoRotateSpeed: 0.8 })
  // En el ordenador, la rueda no acerca hasta que se hace clic en el relieve: así sigue bajando la página.
  controles.enableZoom = tactil
  lienzo.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') controles.enableZoom = true })
  lienzo.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') controles.enableZoom = false })
  E = { renderer, escena, camara, grupo, controles, ratio: Math.min(devicePixelRatio || 1, 2), frames: [] }
  renderer.setPixelRatio(E.ratio)
  controles.addEventListener('start', () => { pararGiro(); E.vuelo = null; despertar() })
  controles.addEventListener('change', despertar)
  lienzo.addEventListener('dblclick', (e) => { e.preventDefault(); volverInicio() })
  $('#reset').addEventListener('click', volverInicio)
  $('#norte').addEventListener('click', () => {
    if (!actual) return
    pararGiro()
    sph.setFromVector3(tmp.copy(camara.position).sub(controles.target))
    volar(controles.target, { dist: sph.radius, polar: sph.phi, az: 0 }, 900)
  })
  lienzo.addEventListener('keydown', (e) => {
    if (!actual) return
    sph.setFromVector3(tmp.copy(camara.position).sub(controles.target))
    const ir = (v) => { e.preventDefault(); pararGiro(); volar(controles.target, { dist: sph.radius, polar: sph.phi, az: sph.theta, ...v }, 350) }
    if (e.key === 'Escape' || e.key === 'Home' || e.key === '0') { e.preventDefault(); volverInicio() }
    else if (e.key === 'ArrowLeft') ir({ az: sph.theta - 0.35 })
    else if (e.key === 'ArrowRight') ir({ az: sph.theta + 0.35 })
    else if (e.key === 'ArrowUp') ir({ polar: Math.max(controles.minPolarAngle, sph.phi - 0.15) })
    else if (e.key === 'ArrowDown') ir({ polar: Math.min(controles.maxPolarAngle, sph.phi + 0.15) })
    else if (e.key === '+' || e.key === '=') ir({ dist: Math.max(controles.minDistance, sph.radius * 0.8) })
    else if (e.key === '-' || e.key === '_') ir({ dist: Math.min(controles.maxDistance, sph.radius * 1.25) })
  })
  // Al cambiar el tamaño de la caja (girar el móvil, la ventana): la vista conserva su ángulo y se acerca en proporción.
  new ResizeObserver(() => {
    if (!actual) return
    const antes = actual.vista0.dist
    medir()
    if (!actual.entrada) {
      sph.setFromVector3(tmp.copy(camara.position).sub(controles.target))
      sph.radius *= actual.vista0.dist / antes
      camara.position.setFromSpherical(sph).add(controles.target)
      camara.lookAt(controles.target)
    }
    despertar()
  }).observe(caja)
  // Fuera de la pantalla (al bajar a las láminas) no se pinta.
  new IntersectionObserver((v) => { E.visible = v.some((x) => x.isIntersecting); if (E.visible) despertar() }).observe(caja)
  E.visible = true
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { E.ultimo = performance.now(); despertar() } })
  return E
}

function limpiar() {
  if (!actual) return
  for (const m of actual.mallas) { E.grupo.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose() }
  capa.textContent = ''
  actual = null
}

function montar(ruta, zona, dem, cifras) {
  if (!E) crearEscena()
  limpiar()
  const { camara, controles, grupo, renderer } = E
  const uv = uvDe(zona)
  // Malla: como mucho MALLA puntos de lado, del relieve suavizado a su escala (sin escalones al reducir).
  const { g, cw, ch } = dem
  const nx = Math.min(MALLA, cw), ny = Math.max(2, Math.min(MALLA, Math.round((nx * ch) / cw)))
  const gm = desenfocar(g, cw, ch, Math.max(0, Math.round((cw - 1) / (nx - 1) / 2)))
  const H = new Float32Array(nx * ny)
  let zmin = Infinity, zmax = -Infinity
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = bil(gm, cw, ch, (i / (nx - 1)) * (cw - 1), (j / (ny - 1)) * (ch - 1))
    H[j * nx + i] = v
    if (v < zmin) zmin = v
    if (v > zmax) zmax = v
  }
  let hMax = 0
  for (let k = 0; k < H.length; k++) { H[k] -= zmin; if (H[k] > hMax) hMax = H[k] }
  const A = zona.lado, F = zona.lado
  const X = (u) => (u - 0.5) * A, Z = (v) => (v - 0.5) * F, Yk = (m) => (m / 1000) * EXAG
  const alto = Yk(hMax)
  const hEn = (u, v) => bil(H, nx, ny, u * (nx - 1), v * (ny - 1))
  const yEn = (x, z) => Yk(hEn(x / A + 0.5, z / F + 0.5))

  // Terreno con la textura de papel y el borde fundido con el fondo.
  const pos = new Float32Array(nx * ny * 3), uvs = new Float32Array(nx * ny * 2)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, u = i / (nx - 1), v = j / (ny - 1)
    pos[k * 3] = X(u); pos[k * 3 + 1] = Yk(H[k]); pos[k * 3 + 2] = Z(v)
    uvs[k * 2] = u; uvs[k * 2 + 1] = 1 - v
  }
  const idx = new Uint32Array((nx - 1) * (ny - 1) * 6)
  let q = 0
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i
    idx[q++] = k; idx[q++] = k + nx; idx[q++] = k + 1
    idx[q++] = k + 1; idx[q++] = k + nx; idx[q++] = k + nx + 1
  }
  const geoT = new BufferGeometry()
  geoT.setAttribute('position', new BufferAttribute(pos, 3))
  geoT.setAttribute('uv', new BufferAttribute(uvs, 2))
  geoT.setIndex(new BufferAttribute(idx, 1))
  geoT.computeBoundingSphere()
  const tex = new CanvasTexture(texturaRelieve(dem, zmin, zmin + hMax))
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const matT = new MeshBasicMaterial({ map: tex, transparent: true })
  matT.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q = abs(vMapUv * 2.0 - 1.0); float d = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25);
        diffuseColor.a *= 1.0 - smoothstep(${ISLA0.toFixed(3)}, ${ISLA1.toFixed(3)}, d); }`)
  }
  const terreno = new Mesh(geoT, matT)
  terreno.renderOrder = 1
  grupo.add(terreno)

  // Recorrido: tubo rojo de grosor constante en pantalla, un poco por encima del terreno (como visor.js, sin halo:
  // sobre el papel claro el halo aditivo no se ve). Simplificado a 1.500 puntos y luego cada media celda de la malla.
  const enM = ruta.pts.map((p) => { const [u, v] = uv(p); return [u * A * 1000, v * F * 1000] })
  const simp = simplificar(enM, 1500).map(([x, y]) => [x / 1000 - A / 2, y / 1000 - F / 2])
  const celda = Math.min(A / (nx - 1), F / (ny - 1))
  const recorrido = [simp[0]]
  for (let k = 1; k < simp.length; k++) {
    const [ax, az] = simp[k - 1], [bx, bz] = simp[k], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (celda * 0.5)))
    for (let t = 1; t <= n; t++) recorrido.push([ax + ((bx - ax) * t) / n, az + ((bz - az) * t) / n])
  }
  const NP = recorrido.length
  const centro = new Float32Array(NP * 3), largo = new Float32Array(NP)
  for (let k = 0; k < NP; k++) {
    const [x, z] = recorrido[k]
    centro[k * 3] = x; centro[k * 3 + 1] = yEn(x, z); centro[k * 3 + 2] = z
    if (k) largo[k] = largo[k - 1] + Math.hypot(x - recorrido[k - 1][0], centro[k * 3 + 1] - centro[k * 3 - 2], z - recorrido[k - 1][1])
  }
  {
    const y0 = Float32Array.from({ length: NP }, (_, k) => centro[k * 3 + 1])
    for (let k = 0; k < NP; k++) {
      let s = 0, c = 0
      for (let d = -2; d <= 2; d++) { s += y0[Math.min(NP - 1, Math.max(0, k + d))]; c++ }
      centro[k * 3 + 1] = Math.max(y0[k], s / c)
    }
  }
  const LARGO = largo[NP - 1] || 1, RAD = 8
  const p = new Float32Array(NP * RAD * 3), nn = new Float32Array(NP * RAD * 3), ss = new Float32Array(NP * RAD)
  {
    const Tg = new Vector3(), S = new Vector3(), U = new Vector3(), arriba = new Vector3(0, 1, 0)
    for (let k = 0; k < NP; k++) {
      const a = Math.max(0, k - 1), b = Math.min(NP - 1, k + 1)
      Tg.set(centro[b * 3] - centro[a * 3], centro[b * 3 + 1] - centro[a * 3 + 1], centro[b * 3 + 2] - centro[a * 3 + 2]).normalize()
      S.crossVectors(Tg, arriba)
      if (S.lengthSq() < 1e-8) S.set(1, 0, 0)
      S.normalize()
      U.crossVectors(S, Tg).normalize()
      for (let r = 0; r < RAD; r++) {
        const ang = (r / RAD) * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang), o = (k * RAD + r) * 3
        p[o] = centro[k * 3]; p[o + 1] = centro[k * 3 + 1]; p[o + 2] = centro[k * 3 + 2]
        nn[o] = S.x * c + U.x * sn; nn[o + 1] = S.y * c + U.y * sn; nn[o + 2] = S.z * c + U.z * sn
        ss[k * RAD + r] = largo[k] / LARGO
      }
    }
  }
  const id = new Uint32Array(Math.max(0, NP - 1) * RAD * 6)
  q = 0
  for (let k = 0; k < NP - 1; k++) for (let r = 0; r < RAD; r++) {
    const a = k * RAD + r, b = k * RAD + ((r + 1) % RAD), c = a + RAD, d = b + RAD
    id[q++] = a; id[q++] = c; id[q++] = b; id[q++] = b; id[q++] = c; id[q++] = d
  }
  const geoR = new BufferGeometry()
  geoR.setAttribute('position', new BufferAttribute(p, 3))
  geoR.setAttribute('aN', new BufferAttribute(nn, 3))
  geoR.setAttribute('aS', new BufferAttribute(ss, 1))
  geoR.setIndex(new BufferAttribute(id, 1))
  // uMin: 4 m reales por encima del suelo además del radio (de cerca, la malla tapaba trozos del tubo).
  const uniformes = { uProg: { value: reducido ? 1 : 0 }, uPx: { value: 1 }, uMin: { value: Yk(4) } }
  const matR = new ShaderMaterial({
    uniforms: uniformes,
    vertexShader: `attribute vec3 aN; attribute float aS; uniform float uPx, uMin; varying float vS; varying float vF;
      void main(){
        vec4 c = modelMatrix * vec4(position, 1.0);
        float r = uPx * distance(cameraPosition, c.xyz);
        c.y += r * 1.15 + uMin;
        vec3 n = normalize(aN);
        vec4 w = c + vec4(n * r, 0.0);
        vF = abs(dot(n, normalize(cameraPosition - w.xyz)));
        vS = aS;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    // Rojo de la marca (#C8381E) con el borde más oscuro, para que se lea sobre el papel; la cabeza brilla al dibujarse.
    fragmentShader: `uniform float uProg; varying float vS; varying float vF;
      void main(){
        if (vS > uProg) discard;
        vec3 c = mix(vec3(0.42, 0.08, 0.04), vec3(0.784, 0.22, 0.118), smoothstep(0.08, 0.6, vF));
        c = mix(c, vec3(0.97, 0.42, 0.30), pow(vF, 8.0) * 0.35);
        float cab = uProg < 0.999 ? exp(-pow((uProg - vS) * 90.0, 2.0)) : 0.0;
        gl_FragColor = vec4(mix(c, vec3(1.0, 0.62, 0.45), cab * 0.7), 1.0);
      }`,
  })
  const tubo = new Mesh(geoR, matR)
  tubo.frustumCulled = false
  tubo.renderOrder = 0
  grupo.add(tubo)

  // Salida y meta (HTML), como en visor.js.
  const etiquetas = []
  const hito = (texto, pt, prioridad) => {
    const el = document.createElement('div')
    el.className = 'et hito'
    const i = document.createElement('i'), s = document.createElement('span')
    s.textContent = texto
    el.append(i, s)
    capa.appendChild(el)
    const [u, v] = uv(pt)
    etiquetas.push({ el, s, p: new Vector3(X(u), Yk(hEn(u, v)), Z(v)), prioridad, oculta: false, ver: false, w: 0 })
  }
  hito(cifras.juntas ? T.salidaMeta : T.salida, ruta.pts[0], 10)
  if (!cifras.juntas) hito(T.meta, ruta.pts[ruta.pts.length - 1], 9)
  const medirEtiquetas = () => { for (const e of etiquetas) e.w = e.s.getBoundingClientRect().width }
  medirEtiquetas()
  document.fonts?.ready.then(medirEtiquetas)

  // Lo que tiene que caber: el contorno de la isla con su altura y los picos más altos de cada sexto.
  const ajuste = []
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const r = 0.92 / ((c ** 4 + s ** 4) ** 0.25), u = 0.5 + (c * r) / 2, v = 0.5 + (s * r) / 2
    ajuste.push(new Vector3(X(u), Yk(hEn(u, v)), Z(v)))
  }
  for (let tj = 0; tj < 6; tj++) for (let ti = 0; ti < 6; ti++) {
    let m = -1, mi = 0, mj = 0
    for (let j = Math.floor((tj * (ny - 1)) / 6); j < Math.floor(((tj + 1) * (ny - 1)) / 6); j++) for (let i = Math.floor((ti * (nx - 1)) / 6); i < Math.floor(((ti + 1) * (nx - 1)) / 6); i++) if (H[j * nx + i] > m) { m = H[j * nx + i]; mi = i; mj = j }
    if (enIsla(mi / (nx - 1), mj / (ny - 1)) < ISLA0) ajuste.push(new Vector3(X(mi / (nx - 1)), Yk(m), Z(mj / (ny - 1))))
  }

  actual = {
    mallas: [terreno, tubo], uniformes, etiquetas, ajuste, A, F, alto, yEn, objetivo0: new Vector3(0, alto * 0.3, 0),
    vista0: { dist: 1, polar: 0, az: 0 }, entrada: !reducido, t0: 0, desde: null,
  }
  controles.target.copy(actual.objetivo0)
  medir()
  const v0 = actual.vista0
  actual.desde = { dist: v0.dist * 1.3, polar: v0.polar - 0.22, az: v0.az - 0.5 }
  ponerVista(actual.entrada ? actual.desde : v0)
  controles.update()
  grupo.scale.y = actual.entrada ? 0.001 : 1

  // Cifras y textos de la página.
  $('#cifra-km').textContent = kms(cifras.km)
  $('#cifra-dmas').textContent = miles(cifras.dmas)
  $('#cifra-alt').textContent = miles(cifras.techo)
  $('#nombre-ruta').textContent = ruta.nombre || ''
  $('#nota-tosca').hidden = !cifras.tosco
  lienzo.setAttribute('aria-label', rellenar(T.lienzo, { nombre: ruta.nombre || '' }).trim())
  pista.querySelector('span').textContent = tactil ? T.gira : T.giraRaton
  pista.classList.remove('ver')
  E.pistaQuitada = false
  avisoImagen.textContent = ''

  estado('listo')
  VISOR.listo = true
  VISOR.cifras = { ...cifras, km: +cifras.km.toFixed(2) }
  VISOR.malla = [nx, ny]
  VISOR.puntosRuta = NP
  VISOR.puntosGpx = ruta.pts.length
  VISOR.bajoTerreno = () => actual && Math.abs(camara.position.x) < actual.A / 2 && Math.abs(camara.position.z) < actual.F / 2 && camara.position.y < actual.yEn(camara.position.x, camara.position.z)
  VISOR.entradaHecha = !actual.entrada
  E.parado = false
  E.ultimo = performance.now()
  despertar()
}

// ── Cámara ────────────────────────────────────────────────────────────────────────────────────────────────
function planos(d) {
  const { camara } = E, n = Math.max(0.004, d * 0.02), f = d * 4 + Math.max(actual.A, actual.F) * 2
  if (Math.abs(camara.near - n) > n * 0.05 || Math.abs(camara.far - f) > f * 0.05) { camara.near = n; camara.far = f; camara.updateProjectionMatrix() }
}
// Pone la cámara a distancia d mirando desde (polar, az) y devuelve lo que ocupan en pantalla los puntos de `ajuste`
// ([izq, arriba, dcha, abajo] en píxeles de la caja, o null si alguno queda detrás). Deja la cámara como estaba.
function huella(d, polar, az) {
  const { camara } = E, W = caja.clientWidth, Hh = caja.clientHeight
  const p0 = camara.position.clone(), q0 = camara.quaternion.clone()
  planos(d)
  sph.set(d, polar, az)
  camara.position.setFromSpherical(sph).add(actual.objetivo0)
  camara.lookAt(actual.objetivo0)
  camara.updateMatrixWorld()
  let r = [Infinity, Infinity, -Infinity, -Infinity]
  for (const e of actual.ajuste) {
    tmp.copy(e).project(camara)
    if (tmp.z > 1) { r = null; break }
    const px = ((tmp.x + 1) / 2) * W, py = ((1 - tmp.y) / 2) * Hh
    r[0] = Math.min(r[0], px); r[1] = Math.min(r[1], py); r[2] = Math.max(r[2], px); r[3] = Math.max(r[3], py)
  }
  camara.position.copy(p0); camara.quaternion.copy(q0); camara.updateMatrixWorld()
  return r
}
// Distancia a la que todo cabe en la caja (con un margen), mirando desde (polar, az).
function encajar(polar, az) {
  const W = caja.clientWidth, Hh = caja.clientHeight, m = Math.min(28, W * 0.04)
  const cabe = (d) => { const r = huella(d, polar, az); return r && r[0] >= m && r[2] <= W - m && r[1] >= m && r[3] <= Hh - m }
  let lo = 0.05, hi = 2000
  for (let k = 0; k < 44; k++) { const mm = (lo + hi) / 2; if (cabe(mm)) hi = mm; else lo = mm }
  return hi
}
function medir() {
  const { renderer, camara, controles } = E, W = Math.max(1, caja.clientWidth), Hh = Math.max(1, caja.clientHeight)
  renderer.setSize(W, Hh, false)
  camara.aspect = W / Hh
  camara.clearViewOffset()
  camara.updateProjectionMatrix()
  const v0 = actual.vista0
  v0.polar = ((W < 600 ? 44 : 50) * Math.PI) / 180
  v0.az = 0
  v0.dist = encajar(v0.polar, v0.az)
  // Visto en perspectiva, el relieve no queda centrado en vertical (en el móvil sobraba hueco arriba): se corre la
  // vista hasta centrarlo y se vuelve a encajar, que así cabe más cerca.
  let dy = 0
  for (let k = 0; k < 3; k++) {
    const r = huella(v0.dist, v0.polar, v0.az)
    if (!r) break
    const falta = (r[1] + r[3]) / 2 - Hh / 2
    if (Math.abs(falta) < 1.5) break
    dy += falta
    camara.setViewOffset(W, Hh, 0, dy, W, Hh)
    camara.updateProjectionMatrix()
    v0.dist = encajar(v0.polar, v0.az)
  }
  controles.minDistance = v0.dist * 0.14
  controles.maxDistance = v0.dist * 1.8
  actual.uniformes.uPx.value = (tactil ? 1.7 : 1.9) * (Math.tan((camara.fov * Math.PI) / 360) * 2) / Hh
}
function ponerVista(v) {
  const { camara, controles } = E
  sph.set(v.dist, v.polar, v.az)
  camara.position.setFromSpherical(sph).add(controles.target)
  camara.lookAt(controles.target)
}
function volar(objetivo, v, dur = 1100) {
  const { camara, controles } = E
  sph.setFromVector3(tmp.copy(camara.position).sub(controles.target))
  let az1 = v.az
  while (az1 - sph.theta > Math.PI) az1 -= Math.PI * 2
  while (az1 - sph.theta < -Math.PI) az1 += Math.PI * 2
  E.vuelo = { t0: performance.now(), ms: reducido ? 1 : dur, de: { o: controles.target.clone(), dist: sph.radius, polar: sph.phi, az: sph.theta }, a: { o: objetivo.clone(), dist: v.dist, polar: v.polar, az: az1 } }
  despertar()
}
function girar(si) { if (!E) return; E.controles.autoRotate = si && !reducido; E.giroDesde = performance.now() }
function pararGiro() { girar(false); quitarPista() }
function volverInicio() { if (!actual) return; girar(true); volar(actual.objetivo0, actual.vista0) }
function quitarPista() { if (E) E.pistaQuitada = true; pista.classList.remove('ver') }
function parar() { if (E) { E.parado = true; E.controles.autoRotate = false; E.vuelo = null } }

// Etiquetas: proyectadas, ocultas tras el relieve y sin salirse de la caja.
function etiquetar(mostrar) {
  const { camara, grupo } = E, W = caja.clientWidth, Hh = caja.clientHeight
  const comprobar = (E.cuadro = (E.cuadro || 0) + 1) % 6 === 0
  const cajas = []
  for (const e of actual.etiquetas.slice().sort((a, b) => b.prioridad - a.prioridad)) {
    tmp.set(e.p.x, e.p.y * grupo.scale.y + Math.max(actual.A, actual.F) * 0.0004, e.p.z).project(camara)
    const x = ((tmp.x + 1) / 2) * W, y = ((1 - tmp.y) / 2) * Hh
    if (comprobar) e.oculta = !visible(tmp.set(e.p.x, e.p.y * grupo.scale.y + actual.alto * 0.012, e.p.z))
    let ver = mostrar && tmp.z < 1 && x > 4 && x < W - 4 && y > 4 && y < Hh - 4 && !e.oculta
    const izq = x + 15 + e.w > W - 8
    if (izq !== e.izq) { e.izq = izq; e.el.classList.toggle('izq', izq) }
    const r = izq ? [x - 15 - e.w, y - 12, x + 7, y + 12] : [x - 7, y - 12, x + 15 + e.w, y + 12]
    if (ver && cajas.some((b) => r[0] < b[2] + 4 && r[2] > b[0] - 4 && r[1] < b[3] + 2 && r[3] > b[1] - 2)) ver = false
    if (ver) cajas.push(r)
    e.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
    if (ver !== e.ver) { e.ver = ver; e.el.classList.toggle('ver', ver) }
  }
}
function visible(p) {
  const c = E.camara.position, n = 40
  for (let k = 1; k < n; k++) {
    const t = k / n, x = c.x + (p.x - c.x) * t, y = c.y + (p.y - c.y) * t, z = c.z + (p.z - c.z) * t
    if (Math.abs(x) > actual.A / 2 || Math.abs(z) > actual.F / 2 || enIsla(x / actual.A + 0.5, z / actual.F + 0.5) > ISLA0 + 0.05) continue
    if (actual.yEn(x, z) * E.grupo.scale.y > y + actual.alto * 0.01) return false
  }
  return true
}
function sobreElSuelo() {
  const c = E.camara.position
  if (Math.abs(c.x) < actual.A / 2 && Math.abs(c.z) < actual.F / 2) {
    const suelo = actual.yEn(c.x, c.z) * E.grupo.scale.y + Math.max(actual.A, actual.F) * 0.012
    if (c.y < suelo) { c.y = suelo; E.camara.lookAt(E.controles.target) }
  }
}

// ── Bucle: solo pinta cuando algo se mueve y la caja se ve (batería) ──────────────────────────────────────────
const DUR = reducido ? 0 : 2400
const facil = (t) => 1 - Math.pow(1 - t, 3), suave = (t) => t * t * (3 - 2 * t)
function despertar() {
  if (!E || !actual || E.parado) return
  E.quieto = performance.now()
  if (!E.pedido) { E.pedido = true; requestAnimationFrame(cuadro) }
}
function cuadro(ahora) {
  E.pedido = false
  if (E.parado || !actual) return
  const { camara, controles, grupo, renderer } = E
  const dt = ahora - (E.ultimo || ahora)
  E.ultimo = ahora
  const a = actual
  if (a.entrada) {
    if (!a.t0) a.t0 = ahora
    const t = Math.min(1, (ahora - a.t0) / DUR)
    grupo.scale.y = Math.max(0.001, facil(Math.min(1, t / 0.5)))
    a.uniformes.uProg.value = suave(Math.min(1, Math.max(0, (t - 0.2) / 0.76)))
    const k = facil(t), d = a.desde, v = a.vista0
    ponerVista({ dist: d.dist + (v.dist - d.dist) * k, polar: d.polar + (v.polar - d.polar) * k, az: d.az + (v.az - d.az) * k })
    if (t >= 1) {
      a.entrada = false
      a.uniformes.uProg.value = 1
      VISOR.entradaHecha = true
      girar(true)
      controles.update()
      if (!E.pistaQuitada) { pista.classList.add('ver'); setTimeout(quitarPista, 5000) }
    }
  } else if (E.vuelo) {
    const t = Math.min(1, (ahora - E.vuelo.t0) / E.vuelo.ms), k = suave(t), { de, a: b } = E.vuelo
    controles.target.lerpVectors(de.o, b.o, k)
    ponerVista({ dist: de.dist + (b.dist - de.dist) * k, polar: de.polar + (b.polar - de.polar) * k, az: de.az + (b.az - de.az) * k })
    sobreElSuelo()
    if (t >= 1) E.vuelo = null
  } else {
    if (controles.autoRotate && ahora - E.giroDesde > 60000) controles.autoRotate = false
    controles.update(Math.min(0.05, dt / 1000))
    const lim = 0.42
    controles.target.x = Math.max(-a.A * lim, Math.min(a.A * lim, controles.target.x))
    controles.target.z = Math.max(-a.F * lim, Math.min(a.F * lim, controles.target.z))
    sobreElSuelo()
  }
  planos(camara.position.distanceTo(controles.target))
  sph.setFromVector3(tmp.copy(camara.position).sub(controles.target))
  if (E.azAguja === undefined || Math.abs(sph.theta - E.azAguja) > 0.002) { E.azAguja = sph.theta; $('#aguja').style.transform = `rotate(${sph.theta.toFixed(3)}rad)` }
  renderer.render(E.escena, camara)
  etiquetar(!a.entrada || a.uniformes.uProg.value > 0.92)
  // Si el móvil no llega a ~40 cuadros por segundo, menos resolución.
  if (!a.entrada && dt < 200) { E.frames.push(dt); if (E.frames.length > 90) E.frames.shift() }
  if (E.frames.length === 90 && E.ratio > 1 && !E.ajustado) {
    const media = E.frames.reduce((x, y) => x + y, 0) / E.frames.length
    if (media > 24) { E.ratio = Math.max(1, E.ratio - 0.5); renderer.setPixelRatio(E.ratio); medir(); E.frames.length = 0; VISOR.ratio = E.ratio } else E.ajustado = true
  }
  const sigue = a.entrada || E.vuelo || controles.autoRotate || ahora - E.quieto < (reducido ? 1600 : 12000)
  if (sigue && E.visible && !document.hidden && !E.pedido) { E.pedido = true; requestAnimationFrame(cuadro) }
}

// ── Descargar imagen: la vista 3D de ese momento, con el nombre y las cifras, hecha aquí (no sale del navegador) ────
// Se pinta un cuadro a más resolución y se copia en la misma tarea que render(): así no hace falta preserveDrawingBuffer
// (que en el móvil cuesta en cada cuadro). Fondo como el de la página, salida y meta como en la caja, franja abajo con el
// nombre y las cifras de la página y, en la esquina, mattehaven.com y el crédito del relieve (el visor no usa OSM).
const botonImagen = $('#descargar-imagen'), avisoImagen = $('#aviso-imagen')
const LETRA = "'Archivo MH','Arial Narrow',Bahnschrift,'Roboto Condensed',Arial,sans-serif"
const IMG_MIN = 1080, IMG_MAX = 2160, IMG_BYTES = 2.5 * 1024 * 1024
const PAPEL = '#F2EEE6', ROJO = '#C8381E'
const sanear = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 60).replace(/-+$/, '')
const mayus = (s) => s.toLocaleUpperCase(html.lang || undefined)
const comoBlob = (c, tipo, q) => new Promise((ok) => c.toBlob(ok, tipo, q))
function letra(x, peso, px, ancho = 'normal', espacio = 0) {
  x.font = `${peso} ${px}px ${LETRA}`
  if ('fontStretch' in x) x.fontStretch = ancho
  if ('letterSpacing' in x) x.letterSpacing = `${espacio}px`
}
function recortar(x, s, max) {
  if (x.measureText(s).width <= max) return s
  let lo = 0, hi = s.length
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (x.measureText(`${s.slice(0, m).trim()}…`).width <= max) lo = m; else hi = m - 1 }
  return `${s.slice(0, lo).trim()}…`
}
// El fondo de la página (.fondo): dos degradados radiales elípticos.
function fondoImagen(x, w, h) {
  x.fillStyle = '#0C0E10'
  x.fillRect(0, 0, w, h)
  const capa = (cx, cy, rx, ry, paradas) => {
    x.save(); x.translate(cx, cy); x.scale(rx, ry)
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [p, c] of paradas) g.addColorStop(p, c)
    x.fillStyle = g; x.fillRect(-cx / rx, -cy / ry, w / rx, h / ry); x.restore()
  }
  capa(w * 0.6, h * 0.3, w * 1.1, h * 0.75, [[0, '#252C33'], [0.48, '#171B1F'], [1, '#0C0E10']])
  capa(w * 0.62, h * 0.34, w * 0.48, h * 0.36, [[0, 'rgba(255,85,51,.07)'], [0.7, 'rgba(255,85,51,0)']])
}
// Salida o meta como .hito de la página (punto blanco con aro rojo y rótulo rojo), a escala s.
function hitoImagen(x, texto, cx, cy, s, izq) {
  x.save()
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 8 * s; x.shadowOffsetY = 2 * s
  x.fillStyle = ROJO; x.beginPath(); x.arc(cx, cy, 10 * s, 0, Math.PI * 2); x.fill()
  x.shadowColor = 'transparent'
  x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 7 * s, 0, Math.PI * 2); x.fill()
  letra(x, 800, 12 * s, 'condensed', 12 * s * 0.08)
  const t = mayus(texto), w = x.measureText(t).width + 16 * s, h = 23 * s
  const bx = izq ? cx - 15 * s - w : cx + 15 * s, by = cy - 12 * s
  x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 8 * s; x.shadowOffsetY = 2 * s
  x.fillStyle = ROJO; x.beginPath()
  if (x.roundRect) x.roundRect(bx, by, w, h, 5 * s); else x.rect(bx, by, w, h)
  x.fill()
  x.shadowColor = 'transparent'
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(t, bx + 8 * s, by + h / 2)
  x.restore()
}
async function descargarImagen() {
  if (!E || !actual || E.parado || botonImagen.getAttribute('aria-busy') === 'true') return
  botonImagen.setAttribute('aria-busy', 'true')
  avisoImagen.textContent = ''
  try {
    // A mitad de la entrada (el relieve aún creciendo) se termina antes de hacer la foto.
    if (actual.entrada) {
      actual.t0 = performance.now() - DUR - 1
      despertar()
      for (let k = 0; k < 10 && actual?.entrada; k++) await siguienteCuadro()
    }
    try { await Promise.race([document.fonts?.load(`800 40px ${LETRA}`), new Promise((ok) => setTimeout(ok, 1500))]) } catch { /* sin la letra, la de reserva */ }
    if (!E || !actual || E.parado) return
    const { renderer, escena, camara, grupo } = E
    if (renderer.getContext().isContextLost()) throw new ErrorVisor('perdido')
    const W = Math.max(1, caja.clientWidth), Hh = Math.max(1, caja.clientHeight)
    // Al menos 1080 de ancho (o el lienzo × devicePixelRatio, hasta 2), sin pasar de 2160 por ningún lado.
    const k = Math.min(IMG_MAX / W, IMG_MAX / Hh, Math.max((IMG_MIN + 0.5) / W, Math.min(devicePixelRatio || 1, 2)))
    const w3 = Math.floor(W * k), h3 = Math.floor(Hh * k), u = w3 / 1080

    // Franja: medidas antes de dar tamaño al lienzo (al darlo se borra el estado del contexto).
    const nombre = ($('#nombre-ruta').textContent || '').trim()
    const cifras = [...document.querySelectorAll('.cifras li')].map((li) => [li.querySelector('b').textContent.trim(), mayus(li.querySelector('small').textContent.trim())])
    const marca = 'mattehaven.com', relieve = T.imagen.relieve
    const c = document.createElement('canvas'), x = c.getContext('2d')
    const pad = 48 * u, tNombre = 30 * u, tNum = 58 * u, tEt = 18 * u, tMarca = 22 * u, tCred = 17 * u, hueco = 40 * u
    letra(x, 800, tNum, 'condensed')
    const col = cifras.map(([b]) => x.measureText(b).width)
    letra(x, 600, tEt, 'normal', tEt * 0.12)
    cifras.forEach(([, s], i) => { col[i] = Math.max(col[i], x.measureText(s).width) })
    const anchoCifras = col.reduce((a, b) => a + b, 0) + hueco * Math.max(0, cifras.length - 1)
    letra(x, 700, tMarca, 'normal', tMarca * 0.04)
    let anchoEsquina = x.measureText(marca).width
    letra(x, 400, tCred)
    anchoEsquina = Math.max(anchoEsquina, x.measureText(relieve).width)
    const alLado = pad + anchoCifras + hueco + anchoEsquina <= w3 - pad
    const yNombre = h3 + 57 * u, y0 = nombre ? h3 + 82 * u : h3 + 34 * u
    const yNum = y0 + 42 * u, yEt = yNum + 28 * u
    const yMarca = alLado ? yNum : yEt + 46 * u, yCred = alLado ? yEt : yMarca + 28 * u
    c.width = w3
    c.height = Math.round(Math.max(yEt, yCred) + 38 * u)
    fondoImagen(x, c.width, c.height)

    // Vista 3D: cuadro a la resolución de la imagen y copia en la misma tarea; luego, el lienzo como estaba.
    const ratio0 = renderer.getPixelRatio()
    try {
      renderer.setPixelRatio(k)
      renderer.setSize(W, Hh, false)
      renderer.render(escena, camara)
      x.drawImage(lienzo, 0, 0, w3, h3)
    } finally {
      renderer.setPixelRatio(ratio0)
      renderer.setSize(W, Hh, false)
      renderer.render(escena, camara)
    }
    // Salida y meta donde están en la caja; de tamaño, como mucho 1,5 veces el de la página por cada 1080 px de ancho
    // (con la escala entera del móvil, ×2,8, el rótulo pesaba demasiado sobre el relieve).
    const sh = Math.min(k, 1.5 * u)
    for (const e of actual.etiquetas) {
      if (!e.ver) continue
      tmp.set(e.p.x, e.p.y * grupo.scale.y + Math.max(actual.A, actual.F) * 0.0004, e.p.z).project(camara)
      const px = ((tmp.x + 1) / 2) * W, py = ((1 - tmp.y) / 2) * Hh
      hitoImagen(x, e.s.textContent, px * k, py * k, sh, px * k + (15 + e.w) * sh > w3 - 8 * sh)
    }

    // Franja: raya fina, nombre, cifras y, en la esquina, la web y el crédito del relieve.
    x.textBaseline = 'alphabetic'
    x.fillStyle = 'rgba(242,238,230,.14)'
    x.fillRect(pad, h3, w3 - 2 * pad, Math.max(1, Math.round(u)))
    if (nombre) {
      letra(x, 650, tNombre, 'condensed', tNombre * 0.06)
      x.fillStyle = 'rgba(242,238,230,.72)'
      x.fillText(recortar(x, mayus(nombre), w3 - 2 * pad), pad, yNombre)
    }
    let cx = pad
    cifras.forEach(([b, s], i) => {
      letra(x, 800, tNum, 'condensed'); x.fillStyle = PAPEL; x.fillText(b, cx, yNum)
      letra(x, 600, tEt, 'normal', tEt * 0.12); x.fillStyle = 'rgba(242,238,230,.6)'; x.fillText(s, cx, yEt)
      cx += col[i] + hueco
    })
    x.textAlign = alLado ? 'right' : 'left'
    const xe = alLado ? w3 - pad : pad
    letra(x, 700, tMarca, 'normal', tMarca * 0.04); x.fillStyle = 'rgba(242,238,230,.86)'; x.fillText(marca, xe, yMarca)
    letra(x, 400, tCred); x.fillStyle = 'rgba(242,238,230,.6)'; x.fillText(relieve, xe, yCred)

    // PNG; si pasa de 2,5 MB, JPG.
    let tipo = 'image/png', blob = await comoBlob(c, tipo)
    if (!blob || blob.size > IMG_BYTES) { tipo = 'image/jpeg'; blob = await comoBlob(c, tipo, 0.9) }
    if (blob && blob.size > IMG_BYTES) blob = (await comoBlob(c, tipo, 0.8)) || blob
    if (!blob) throw new Error('toBlob')
    const archivo = `mattehaven-${sanear(nombre) || T.imagen.archivo}.${tipo === 'image/png' ? 'png' : 'jpg'}`
    const url = URL.createObjectURL(blob), a = document.createElement('a')
    a.href = url; a.download = archivo; a.hidden = true
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    VISOR.imagen = { archivo, tipo, ancho: c.width, alto: c.height, bytes: blob.size, alLado }
  } catch (e) {
    if (e instanceof ErrorVisor) mostrarError(e)
    else { console.error(e); avisoImagen.textContent = T.imagen.fallo; VISOR.errores.push(`imagen: ${e?.message || e}`) }
  } finally { botonImagen.removeAttribute('aria-busy') }
}
botonImagen?.addEventListener('click', descargarImagen)

estado('vacio')
VISOR.preparado = true
