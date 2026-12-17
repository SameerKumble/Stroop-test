import './style.css'
import html2canvas from 'html2canvas'

const COLORS = [
  { n: 'RED', h: '#e03131', k: 'r' },
  { n: 'GREEN', h: '#2f9e44', k: 'g' },
  { n: 'BLUE', h: '#1c7ed6', k: 'b' },
  { n: 'YELLOW', h: '#e6a700', k: 'y' },
]
const PRACTICE = 4, TOTAL = 40, TIMEOUT = 5000
const $ = (id) => document.getElementById(id)

let trials = [], idx = 0, practice = true, t0 = 0, locked = true
let results = [], timer = null, lastShot = null

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeTrials(n) {
  const list = []
  for (let i = 0; i < n; i++) {
    const w = i % 4
    const cong = i < n / 2
    let ink = w
    if (!cong) do { ink = Math.floor(Math.random() * 4) } while (ink === w)
    list.push({ w, ink, cong })
  }
  return shuffle(list)
}

function show(id) {
  ['intro', 'test', 'results'].forEach((s) => $(s).classList.toggle('hidden', s !== id))
  $('actions').classList.toggle('hidden', id !== 'results')
}

function buildButtons() {
  COLORS.forEach((c, i) => {
    const b = document.createElement('button')
    b.style.background = c.h
    b.innerHTML = `${c.n}<small>${c.k.toUpperCase()}</small>`
    b.onclick = () => answer(i)
    $('answers').appendChild(b)
  })
}

function begin() {
  practice = true
  trials = makeTrials(PRACTICE)
  results = []
  idx = 0
  $('shot').innerHTML = ''
  $('shotmsg').textContent = ''
  show('test')
  next()
}

function next() {
  clearTimeout(timer)
  if (idx >= trials.length) {
    if (practice) {
      practice = false
      trials = makeTrials(TOTAL)
      idx = 0
      locked = true
      $('stim').textContent = ''
      $('fb').textContent = 'Practice done. Scored trials start now.'
      setTimeout(next, 1600)
      return
    }
    return finish()
  }
  $('phase').textContent = practice ? 'Practice' : 'Scored trials'
  $('count').textContent = `${idx + 1} / ${trials.length}`
  $('prog').style.width = `${(idx / trials.length) * 100}%`
  $('fb').textContent = ''
  $('stim').textContent = '+'
  $('stim').style.color = 'var(--mute)'
  locked = true
  setTimeout(() => {
    const t = trials[idx]
    $('stim').textContent = COLORS[t.w].n
    $('stim').style.color = COLORS[t.ink].h
    t0 = performance.now()
    locked = false
    timer = setTimeout(() => answer(-1), TIMEOUT)
  }, 400 + Math.random() * 400)
}

function answer(a) {
  if (locked) return
  locked = true
  clearTimeout(timer)
  const rt = Math.round(performance.now() - t0)
  const t = trials[idx]
  const ok = a === t.ink
  $('fb').textContent = a === -1 ? 'Too slow' : ok ? 'Correct' : `Wrong, it was ${COLORS[t.ink].n.toLowerCase()}`
  $('fb').style.color = ok ? '#2f9e44' : '#e03131'
  if (!practice) results.push({ n: idx + 1, w: t.w, ink: t.ink, cong: t.cong, a, ok, rt })
  idx++
  setTimeout(next, practice ? 800 : 350)
}

const mean = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null)
const median = (a) => {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2)
}
const fmt = (v) => (v === null ? 'n/a' : `${v} ms`)

function finish() {
  $('prog').style.width = '100%'
  const c = results.filter((r) => r.cong && r.ok).map((r) => r.rt)
  const i = results.filter((r) => !r.cong && r.ok).map((r) => r.rt)
  const correct = results.filter((r) => r.ok).length
  const cErr = results.filter((r) => r.cong && !r.ok).length
  const iErr = results.filter((r) => !r.cong && !r.ok).length
  const mc = mean(c), mi = mean(i)
  const eff = mc !== null && mi !== null ? mi - mc : null

  $('when').textContent = new Date().toLocaleString()
  const cells = [
    ['Accuracy', `${Math.round((correct / results.length) * 100)}%`],
    ['Matching trials', fmt(mc)],
    ['Mismatching trials', fmt(mi)],
    ['Stroop effect', eff === null ? 'n/a' : `+${eff} ms`],
    ['Median (correct)', fmt(median([...c, ...i]))],
    ['Errors', `${cErr} matching, ${iErr} mismatching`],
  ]
  $('stats').innerHTML = cells
    .map(([l, v]) => `<div class="stat"><span class="mute">${l}</span><b>${v}</b></div>`)
    .join('')
  $('verdict').textContent =
    eff === null ? 'Not enough correct answers to compute the Stroop effect.'
    : eff > 0 ? `You were ${eff} ms slower when the word and ink disagreed. That slowdown is the Stroop effect.`
    : 'You were not slower on mismatching trials this time. Try again for a clearer measurement.'
  $('rows').innerHTML = results
    .map((r) => `<tr><td>${r.n}</td><td>${COLORS[r.w].n}</td>
      <td><span class="dot" style="background:${COLORS[r.ink].h}"></span>${COLORS[r.ink].n.toLowerCase()}</td>
      <td>${r.cong ? 'match' : 'mismatch'}</td>
      <td>${r.a < 0 ? 'timeout' : r.ok ? 'correct' : COLORS[r.a].n.toLowerCase()}</td>
      <td>${r.rt} ms</td></tr>`)
    .join('')
  show('results')
  setTimeout(capture, 350) // wait for layout before the screenshot
}

async function capture() {
  const msg = $('shotmsg')
  msg.textContent = 'Taking screenshot...'
  const el = $('results')
  const sc = el.querySelector('.scroll')
  const prev = sc.style.maxHeight
  sc.style.maxHeight = 'none' // include the full table
  try {
    lastShot = await html2canvas(el, {
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      scale: 2,
    })
    const img = new Image()
    img.src = lastShot.toDataURL('image/png')
    img.alt = 'Screenshot of your Stroop test results'
    $('shot').replaceChildren(img)
    msg.textContent = 'Screenshot captured.'
  } catch (e) {
    msg.textContent = `Screenshot failed: ${e.message}`
  } finally {
    sc.style.maxHeight = prev
  }
}

function download() {
  if (!lastShot) return
  const a = document.createElement('a')
  a.download = `stroop-results-${Date.now()}.png`
  a.href = lastShot.toDataURL('image/png')
  a.click()
}

function copy() {
  if (!lastShot) return
  lastShot.toBlob(async (b) => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })])
      $('shotmsg').textContent = 'Screenshot copied to clipboard.'
    } catch {
      $('shotmsg').textContent = 'Copy was blocked. Use Download instead.'
    }
  })
}

document.addEventListener('keydown', (e) => {
  if ($('test').classList.contains('hidden')) return
  const i = COLORS.findIndex((c) => c.k === e.key.toLowerCase())
  if (i >= 0) answer(i)
})

$('start').onclick = begin
$('redo').onclick = begin
$('dl').onclick = download
$('copy').onclick = copy
buildButtons()
