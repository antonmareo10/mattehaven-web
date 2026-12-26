// Guarda un vídeo MP4 (H.264) hecho cuadro a cuadro con WebCodecs, sin servidor y sin depender de lo rápido que vaya el aparato.
// await graba({ ancho, alto, fps, cuadros, cuadro: async (i) => lienzo, avisa }) → Blob, o null si el navegador no puede.
const u32 = (v) => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], u16 = (v) => [v >>> 8 & 255, v & 255], car = (s) => [...s].map((c) => c.charCodeAt(0))
const caja = (t, ...p) => { const q = p.flat(); return [...u32(q.length + 8), ...car(t), ...q] }, llena = (t, v, f, ...p) => caja(t, [v, f >>> 16 & 255, f >>> 8 & 255, f & 255], ...p)
const MATRIZ = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32)
export async function sirve(ancho, alto, fps) {
  if (!('VideoEncoder' in window) || !('VideoFrame' in window)) return null; const br = Math.round(ancho * alto * fps * .16)
  for (const codec of ['avc1.640033', 'avc1.64002a', 'avc1.4d002a', 'avc1.640028', 'avc1.4d0028', 'avc1.42002a', 'avc1.420028']) { const c = { codec, width: ancho, height: alto, bitrate: br, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c } catch {} } return null
}
export async function graba({ ancho, alto, fps = 30, cuadros, cuadro, avisa }) {
  const conf = await sirve(ancho, alto, fps); if (!conf) return null; const M = []; let desc = null, mal = null
  const e = new VideoEncoder({ output: (t, m) => { if (m?.decoderConfig?.description) { const q = m.decoderConfig.description; desc = new Uint8Array(ArrayBuffer.isView(q) ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q.slice(0)) } const b = new Uint8Array(t.byteLength); t.copyTo(b); M.push({ b, k: t.type === 'key', t: t.timestamp }) }, error: (x) => { mal = x } }); e.configure(conf)
  for (let i = 0; i < cuadros; i++) { if (mal) throw mal; const l = await cuadro(i), f = new VideoFrame(l, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); e.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); while (e.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 4)); avisa?.((i + 1) / cuadros); if (i % 3 === 0) await new Promise((r) => setTimeout(r)) }
  await e.flush(); e.close(); if (mal) throw mal; if (!desc || !M.length) return null
  const ts = 90000, du = ts / fps, orden = M.map((m) => Math.round(m.t * fps / 1e6)), T = Math.round(cuadros * du), bytes = M.reduce((s, m) => s + m.b.length, 0), des = orden.map((o, i) => (o - i) * du), menos = Math.min(0, ...des), cts = des.some((d) => d !== 0)
  const ftyp = new Uint8Array(caja('ftyp', car('isom'), u32(512), car('isomiso2avc1mp41')))
  const moov = (base) => { let p = base; const off = M.map((m) => { const o = p; p += m.b.length; return o }), cl = M.map((m, i) => m.k ? i + 1 : 0).filter(Boolean)
    const ctts = cts ? llena('ctts', 0, 0, u32(M.length), des.flatMap((d) => [...u32(1), ...u32(d - menos)])) : []
    const stbl = caja('stbl', llena('stsd', 0, 0, u32(1), caja('avc1', [0, 0, 0, 0, 0, 0], u16(1), Array(16).fill(0), u16(ancho), u16(alto), u32(0x480000), u32(0x480000), u32(0), u16(1), Array(32).fill(0), u16(24), [255, 255], caja('avcC', [...desc]), caja('colr', car('nclx'), u16(1), u16(1), u16(1), [0]))), llena('stts', 0, 0, u32(1), u32(M.length), u32(du)), ctts, llena('stss', 0, 0, u32(cl.length), cl.flatMap(u32)), llena('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)), llena('stsz', 0, 0, u32(0), u32(M.length), M.flatMap((m) => u32(m.b.length))), llena('stco', 0, 0, u32(M.length), off.flatMap(u32)))
    const edts = menos < 0 ? caja('edts', llena('elst', 0, 0, u32(1), u32(T), u32(-menos), u16(1), u16(0))) : []
    return caja('moov', llena('mvhd', 0, 0, u32(0), u32(0), u32(ts), u32(T), u32(0x10000), u16(0x100), Array(10).fill(0), MATRIZ, Array(24).fill(0), u32(2)), caja('trak', llena('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(T), Array(8).fill(0), u16(0), u16(0), u16(0), u16(0), MATRIZ, u32(ancho * 65536), u32(alto * 65536)), edts, caja('mdia', llena('mdhd', 0, 0, u32(0), u32(0), u32(ts), u32(T), u16(0x55c4), u16(0)), llena('hdlr', 0, 0, u32(0), car('vide'), Array(12).fill(0), car('Video'), [0]), caja('minf', llena('vmhd', 0, 1, Array(8).fill(0)), caja('dinf', llena('dref', 0, 0, u32(1), llena('url ', 0, 1))), stbl)))) }
  const l = moov(0).length, cab = new Uint8Array(moov(ftyp.length + l + 8)); return new Blob([ftyp, cab, new Uint8Array([...u32(bytes + 8), ...car('mdat')]), ...M.map((m) => m.b)], { type: 'video/mp4' })
}
