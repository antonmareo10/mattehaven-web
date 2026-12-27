// La guía del permiso (permiso.html): la frase de arriba, la hoja que cambia con ella, la memoria en Word y el aviso para el calendario. No guarda ni manda nada.
import { decide, ficha, memoria, domingo } from './permiso-nucleo.js'
import { recordatorios, calendario, enGoogle } from './paso-nucleo.js'
const $ = (id) => document.getElementById(id), D = JSON.parse($('donde').textContent), RUTO = 'https://mattehaven.com/rutometro-y-horario-de-paso/', cuenta = (e) => { try { window.mhCuenta?.('permiso-' + e, true) } catch {} }
const frase = $('frase'), LISTAS = [...frase.querySelectorAll('select')], crece = CSS.supports('field-sizing', 'content'), regla = document.createElement('span'); regla.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; regla.setAttribute('aria-hidden', 'true'); frase.append(regla)
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dia = () => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('fecha').value); return m && +m[1] > 2000 ? new Date(+m[1], m[2] - 1, +m[3], 12) : null }
let o, s, aviso
function pinta() {
  o = { tipo: $('tipo').value, por: $('por').value, com: $('com').value, ctra: !!$('ctra').value, n: parseInt($('n').value.replace(/\D/g, ''), 10) || 0, dia: dia(), nombre: $('nombre').value.trim() }; s = decide(o, D); const f = ficha(o, s)
  $('t-tope').textContent = f.t_tope; $('tope').textContent = f.tope; $('regla').textContent = f.regla; $('lista').innerHTML = f.lista; $('hoja').classList.toggle('tarde', f.tarde); $('en').hidden = o.por === 'ccaa'
  if (!crece) for (const l of LISTAS) { regla.textContent = l.selectedOptions[0].textContent; l.style.width = Math.ceil(regla.offsetWidth) + 26 + 'px' }
  const vale = s.tope && !s.pasada && s.quedan >= 0; $('apunta').hidden = !vale; aviso = vale ? recordatorios({ tope: s.tope, hoy: new Date(), nombre: o.nombre || 'tu carrera', dice: `${s.verbo} ${s.a}.${s.conTraza ? ' Antes, rellena TRAZA.' : ''}`, url: RUTO }) : null; if (aviso) $('gcal').href = enGoogle(aviso[0])
}
const baja = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4e4) }, limpio = () => (o.nombre || 'mi carrera').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mi-carrera'
$('fecha').value = iso(domingo(new Date())); frase.addEventListener('submit', (e) => e.preventDefault()); for (const e of ['input', 'change']) frase.addEventListener(e, () => { pinta(); cuenta('cambia') }); $('nombre').addEventListener('input', pinta)
$('word').onclick = () => { pinta(); baja(new Blob([memoria(o, s)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `memoria-${limpio()}.docx`); cuenta('memoria') }
$('ics').onclick = () => { if (!aviso) return; baja(new Blob([calendario(aviso, new Date(), limpio(), RUTO)], { type: 'text/calendar;charset=utf-8' }), `permiso-${limpio()}.ics`); cuenta('calendario') }; $('gcal').addEventListener('click', () => cuenta('calendario'))
for (const [q, e] of [['.a-ruto', 'rutometro'], ['#a3d', '3d'], ['#alam', 'lamina']]) document.querySelector(q)?.addEventListener('click', () => cuenta(e))
pinta(); document.fonts?.ready.then(pinta)
