// El terreno de verdad de cualquier sitio, en tres cuadrados uno dentro de otro (cerca, lejos y horizonte), con lo que hay abierto en la red:
// relieve y color de Mapterhorn (láser de cada país, Copernicus GLO-30 y Sentinel-2) y las luces de los pueblos de NASA Black Marble. Si Mapterhorn no contesta, relieve de AWS Terrain Tiles.
// Coordenadas: metros al este (X) y al norte (Y) del centro del recorrido, sobre un Mercator corregido para su latitud.
export const VUELTA = 40075016.686, rad = Math.PI / 180, RT = 7.4e6
const { sin, cos, tan, asinh, sinh, atan, PI, min, max, floor, ceil, round, log2, hypot, abs } = Math
export const aX = (lo) => (lo + 180) / 360, aY = (la) => (1 - asinh(tan(la * rad)) / PI) / 2, deX = (x) => x * 360 - 180, deY = (y) => atan(sinh(PI * (1 - 2 * y))) / rad
const MTH = 'https://tiles.mapterhorn.com/', AWS = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/', GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/'
const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, espera = (ms) => new Promise((r) => setTimeout(r, ms))

export class Terreno {
  constructor(la0, lo0) { this.la0 = la0; this.lo0 = lo0; this.x0 = aX(lo0); this.y0 = aY(la0); this.K = VUELTA * cos(la0 * rad); this.memo = new Map(); this.total = 0; this.hecho = 0; this.cola = []; this.vivos = 0; this.fuera = new AbortController(); this.aws = false }
  local(la, lo) { return [(aX(lo) - this.x0) * this.K, (this.y0 - aY(la)) * this.K] }
  para() { this.fuera.abort(); this.cola.length = 0 }
  // de 8 en 8
  turno(f) { return new Promise((ok, mal) => { this.cola.push(() => f().then(ok, mal)); this.sigue() }) }
  sigue() { while (this.vivos < 8 && this.cola.length) { this.vivos++; this.cola.shift()().finally(() => { this.vivos--; this.sigue() }) } }
  trae(u) {   // un cuadro: ImageBitmap, o null si no existe
    let p = this.memo.get(u); if (p) return p; this.total++
    p = this.turno(async () => { for (let k = 0; ; k++) { try { const r = await fetch(u, { signal: this.fuera.signal, mode: 'cors' }); if (r.status === 404 || r.status === 204) return null; if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) } catch (e) { if (this.fuera.signal.aborted) throw e; if (k === 2) throw e; await espera(500 * (k + 1)) } } }).finally(() => { this.hecho++; this.avisa?.(this.hecho / max(this.total, 1)) }); this.memo.set(u, p); return p
  }
  async alturas(z, x, y) {   // 512 × 512 alturas en metros; si a ese nivel no hay nada, el trozo del cuadro de encima
    const n = 2 ** z; x = ((x % n) + n) % n; const k = `a${z}/${x}/${y}`; let p = this.memo.get(k); if (p) return p
    p = (async () => {
      if (y < 0 || y >= n) return new Float32Array(512 * 512); let im = null, lado = 512
      if (!this.aws) { try { im = await this.trae(`${MTH}${z}/${x}/${y}.webp`) } catch (e) { if (this.fuera.signal.aborted) throw e; this.aws = true } }
      const c = lienzo(512), g = c.getContext('2d', { willReadFrequently: true })
      if (this.aws && !im) { const q = await Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => this.trae(`${AWS}${min(z + 1, 15)}/${z + 1 > 15 ? x >> (z - 14) : 2 * x + a}/${z + 1 > 15 ? y >> (z - 14) : 2 * y + b}.png`).catch(() => null))); if (q.some((v) => !v)) return new Float32Array(512 * 512); q.forEach((v, i) => g.drawImage(v, (i & 1) * 256, (i >> 1) * 256)) }
      else if (im) { g.drawImage(im, 0, 0); im.close?.() }
      else { const s = await this.alturas(z - 1, x >> 1, y >> 1), o = new Float32Array(512 * 512), ax = (x & 1) * 256, ay = (y & 1) * 256; for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) o[j * 512 + i] = bilineal(s, 512, 512, ax + (i - .5) / 2, ay + (j - .5) / 2); return o }
      const d = g.getImageData(0, 0, lado, lado).data, o = new Float32Array(lado * lado); for (let i = 0, q = 0; i < o.length; i++, q += 4) o[i] = d[q] * 256 + d[q + 1] + d[q + 2] / 256 - 32768; return o
    })(); this.memo.set(k, p); return p
  }
  async nivel(cx, cy, lado, tope, zColor, topeColor, topeLuz = 512) {   // un cuadrado de terreno: alturas, color y luces, con su sitio en metros
    const u = lado / this.K; let z = max(1, min(16, floor(log2(tope / (512 * u))))), T = 512 * 2 ** z, N = ceil(u * T); const px = floor((this.x0 + cx / this.K) * T - N / 2), py = floor((this.y0 - cy / this.K) * T - N / 2), al = new Float32Array(N * N)
    const L = { N, z, m: this.K / T, lado: N * this.K / T, x0: (px / T - this.x0) * this.K, y1: (this.y0 - py / T) * this.K, al }
    const cols = []; for (let ty = floor(py / 512); ty <= floor((py + N - 1) / 512); ty++) for (let tx = floor(px / 512); tx <= floor((px + N - 1) / 512); tx++) cols.push([tx, ty])
    L.relieve = Promise.all(cols.map(async ([tx, ty]) => { const s = await this.alturas(z, tx, ty), ox = tx * 512 - px, oy = ty * 512 - py; for (let j = max(0, -oy); j < 512 && oy + j < N; j++) { const a = max(0, -ox), b = min(512, N - ox); if (b > a) al.set(s.subarray(j * 512 + a, j * 512 + b), (oy + j) * N + ox + a) } })).then(() => { for (let i = 0; i < al.length; i++) { const v = al[i]; if (!(v > -450 && v < 9000) || (v < (this.mar || 0) && v > -3)) al[i] = 0 } let a = 1e9, b = -1e9; for (let i = 0; i < al.length; i += 7) { if (al[i] < a) a = al[i]; if (al[i] > b) b = al[i] } L.min = a; L.max = b; return L })
    L.color = this.mosaico(L, topeColor, zColor, 512, (q, x, y) => `${MTH}imagery/${q}/${x}/${y}.webp`); L.luces = !topeLuz ? Promise.resolve(lienzo(1)) : this.mosaico(L, topeLuz, 8, 256, (q, x, y) => `${GIBS}${q}/${y}/${x}.png`); return L
  }
  async mosaico(L, tope, zMax, lt, url) {   // una imagen que cubre justo el cuadrado
    const x0 = this.x0 + L.x0 / this.K, y0 = this.y0 - L.y1 / this.K, u = L.lado / this.K, z = max(0, min(zMax, round(log2(tope / (lt * u))))), S = lt * 2 ** z, n = 2 ** z, w = min(tope, max(64, ceil(u * S))), c = lienzo(w), g = c.getContext('2d'), e = w / (u * S); g.fillStyle = lt === 512 ? '#101c28' : '#000'; g.fillRect(0, 0, w, w); g.imageSmoothingQuality = 'high'; const P = []
    const pon = async (q, x, y, dx, dy, dl) => { const m = 2 ** q; let im = null; try { im = await this.trae(url(q, ((x % m) + m) % m, y)) } catch (e_) { if (this.fuera.signal.aborted) throw e_; if (lt === 512) { g.fillStyle = '#4d5344'; return g.fillRect(dx, dy, dl, dl) } } if (im) return g.drawImage(im, dx, dy, dl, dl); if (q > 3 && lt === 512) { const c2 = await this.trae(url(q - 1, (((x >> 1) % (m / 2)) + m / 2) % (m / 2), y >> 1)).catch(() => null); if (c2) g.drawImage(c2, (x & 1) * 256, (y & 1) * 256, 256, 256, dx, dy, dl, dl) } }
    for (let ty = floor(y0 * n); ty <= floor((y0 + u) * n - 1e-9); ty++) for (let tx = floor(x0 * n); tx <= floor((x0 + u) * n - 1e-9); tx++) if (ty >= 0 && ty < n) P.push(pon(z, tx, ty, (tx * lt - x0 * S) * e, (ty * lt - y0 * S) * e, lt * e + .6)); await Promise.all(P); return c
  }
}
export function bilineal(a, w, h, x, y) { x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x; y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v }
export const altura = (L, X, Y) => bilineal(L.al, L.N, L.N, (X - L.x0) / L.m - .5, (L.y1 - Y) / L.m - .5), dentro = (L, X, Y, k = 0) => X > L.x0 + k && X < L.x0 + L.lado - k && Y < L.y1 - k && Y > L.y1 - L.lado + k
// normales (y el agua: llano y oscuro), y la altura del fondo de cada valle, donde se posa la bruma
export function normales(L, ex) { const { N, al, m } = L, o = new Uint8Array(N * N * 4), k = ex / (2 * m); for (let j = 0; j < N; j++) { const a = max(0, j - 1) * N, b = min(N - 1, j + 1) * N; for (let i = 0; i < N; i++) { const gx = (al[j * N + min(N - 1, i + 1)] - al[j * N + max(0, i - 1)]) * k, gy = (al[a + i] - al[b + i]) * k, s = 1 / Math.sqrt(1 + gx * gx + gy * gy), q = (j * N + i) * 4; o[q] = (-gx * s * .5 + .5) * 255 + .5; o[q + 1] = (-gy * s * .5 + .5) * 255 + .5; const g = hypot(gx, gy) / ex; o[q + 2] = g < .012 ? 255 * (1 - g / .012) : 0; o[q + 3] = al[j * N + i] < .6 ? 255 : 0 } } return o }
export function valle(L, W = 160, radio = 1500) {
  const c = L.lado / W, r = max(1, round(radio / c)), a = new Float32Array(W * W), k = L.N / W; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { let v = 1e9; for (let q = 0; q < 9; q++) { const x = min(L.N - 1, ((i + (q % 3 + .5) / 3) * k) | 0), y = min(L.N - 1, ((j + ((q / 3 | 0) + .5) / 3) * k) | 0); v = min(v, L.al[y * L.N + x]) } a[j * W + i] = v }
  const paso = (s, dx, dy, f) => { const o = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { let v = f ? 0 : 1e9; for (let t = -r; t <= r; t++) { const x = i + dx * t, y = j + dy * t, w = s[min(W - 1, max(0, y)) * W + min(W - 1, max(0, x))]; if (f) v += w / (2 * r + 1); else v = min(v, w) } o[j * W + i] = v } return o }
  const cumbre = (s) => { const o = new Float32Array(W * W); for (let i = 0; i < o.length; i++) o[i] = -s[i]; const q = paso(paso(o, 1, 0), 0, 1); for (let i = 0; i < q.length; i++) q[i] = -q[i]; return q }
  let o = paso(paso(a, 1, 0), 0, 1); const alto = cumbre(a), re = new Float32Array(W * W); for (let i = 0; i < re.length; i++) { const v = Math.max(0, Math.min(1, (alto[i] - o[i] - 70) / 330)); re[i] = v * v * (3 - 2 * v) }
  o = paso(paso(o, 1, 0, 1), 0, 1, 1); return { W, al: o, re: paso(paso(re, 1, 0, 1), 0, 1, 1) }   // re: dónde hay monte de verdad (en el llano no se posa la bruma)
}
