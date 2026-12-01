// 🧠 두뇌 놀이터 브라우저 점검: 4가지 게임을 실제로 끝까지 해 보고, 비용·무료·부모님 제한·기록 확인
const H = require('./helpers')
const { sleep } = H
const res = []; const errs = []
const ck = (ok, m) => res.push((ok ? '✅ ' : '❌ ') + m)
const SHOT = process.env.SHOT_DIR || '/tmp'

async function openGame(p, id, stage) {
  await p.locator(`[data-game="${id}"]`).click(); await sleep(300)
  await p.locator(`[data-stage="${stage}"]`).click(); await sleep(500)
}
async function backToHub(p) {
  for (let i = 0; i < 3 && !(await p.locator('[data-game="match"]').isVisible().catch(() => false)); i++) {
    await p.getByTestId('playground').getByRole('button', { name: /^←/ }).click(); await sleep(300)
  }
}
async function playMatch(p) {
  const cards = await p.locator('[data-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card')))
  const done = new Set()
  for (let i = 0; i < cards.length; i++) {
    if (done.has(i)) continue
    const j = cards.findIndex((c, k) => k !== i && c === cards[i])
    await p.locator('[data-card]').nth(i).click(); await sleep(120)
    await p.locator('[data-card]').nth(j).click(); await sleep(650)
    done.add(i); done.add(j)
  }
}
async function playParking(p) {
  await p.locator('[data-testid="parking-lot"][data-phase="answer"]').waitFor({ timeout: 20000 })
  const slots = await p.locator('[data-slot]').evaluateAll((els) => els.map((e) => [+e.getAttribute('data-slot'), +e.getAttribute('data-order')]))
  const order = slots.filter(([, o]) => o >= 0).sort((a, b) => a[1] - b[1])
  for (const [s] of order) { await p.locator(`[data-slot="${s}"]`).click(); await sleep(150) }
}
async function playPuzzle(p) {
  for (let k = 0; k < 40; k++) {
    const t = await p.locator('[data-pos]').evaluateAll((els) => els.map((e) => +e.getAttribute('data-piece')))
    const i = t.findIndex((v, pos) => v !== pos)
    if (i < 0) break
    const j = t.indexOf(i)
    await p.locator(`[data-pos="${i}"]`).click(); await sleep(80)
    await p.locator(`[data-pos="${j}"]`).click(); await sleep(120)
  }
}
// 🌀 쇠공 미로: 가짜 기울기 센서 값을 보내며 쇠공을 정답 길로 몰고 감 (구멍은 정답 길 밖에 있음)
async function playMaze(p) {
  await p.evaluate(() => { DeviceOrientationEvent.requestPermission = async () => 'granted' }) // 아이폰에서 '허용'을 누른 것처럼
  await p.getByTestId('maze-start').click(); await sleep(200)
  return p.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const board = document.querySelector('[data-testid="maze-board"]')
    const svg = board.querySelector('svg')
    const n = +svg.getAttribute('viewBox').split(' ')[2]
    const wall = new Set([...svg.querySelectorAll('line')].map((l) => [l.getAttribute('x1'), l.getAttribute('y1'), l.getAttribute('x2'), l.getAttribute('y2')].join(',')))
    const open = (r, c, dr, dc) => {
      if (dr === -1) return !wall.has([c, r, c + 1, r].join(','))
      if (dr === 1) return !wall.has([c, r + 1, c + 1, r + 1].join(','))
      if (dc === -1) return !wall.has([c, r, c, r + 1].join(','))
      return !wall.has([c + 1, r, c + 1, r + 1].join(','))
    }
    const prev = { '0,0': null }; const q = [[0, 0]]
    while (q.length) {
      const [r, c] = q.shift()
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc, k = nr + ',' + nc
        if (nr < 0 || nc < 0 || nr >= n || nc >= n || k in prev || !open(r, c, dr, dc)) continue
        prev[k] = r + ',' + c; q.push([nr, nc])
      }
    }
    const path = []; let cur = (n - 1) + ',' + (n - 1)
    while (cur) { path.unshift(cur.split(',').map(Number)); cur = prev[cur] }
    const send = (gx, gy) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: gy * 45, gamma: gx * 45 }))
    send(0, 0)
    let i = 1, last = null, falls = 0
    for (let t = 0; t < 4000 && i < path.length; t++) {
      await sleep(25)
      if (document.querySelector('[data-testid="mini-result"]')) break
      const [x, y] = board.dataset.ball.split(',').map(Number)
      const v = last ? [(x - last[0]) / 0.025, (y - last[1]) / 0.025] : [0, 0]
      last = [x, y]
      const [r, c] = path[i]
      const tx = c + 0.5, ty = r + 0.5
      const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy)
      if (d < 0.25) { i++; continue }
      const sp = Math.min(1.2, d * 2.5)
      const clamp = (a) => Math.max(-1, Math.min(1, a))
      send(clamp((dx / d * sp - v[0]) * 0.8), clamp((dy / d * sp - v[1]) * 0.8))
      if (x < 0.8 && y < 0.8 && i > 3) { falls++; i = 1 } // 구멍에 빠져 처음으로 (거의 없음)
    }
    send(0, 0)
    return { steps: path.length, mode: board.dataset.mode, falls }
  })
}
const resultText = (p) => p.getByTestId('mini-result').innerText()

;(async () => {
  const b = await H.newBrowser(); const p = await H.newPage(b, 390, 844, errs)
  await H.seed(p, H.baseSave({ points: 1200, lifetimePoints: 25000 }), H.doneDaily()); await H.enterLobby(p)
  ck(/200P/.test(await p.getByTestId('playground-button').innerText()), 'P1 로비에 두뇌 놀이터 버튼 (한 판 200P)')
  await p.getByTestId('playground-button').click(); await sleep(400)
  ck(await p.locator('[data-game]').count() === 4 && await p.getByTestId('playground').getAttribute('data-bg') === '가로수드라이브.mp4', 'P2 놀이터에 게임 4가지 · 첫 화면 기본 배경')
  const pl = (await p.getByTestId('playground-player').innerText()).replace(/\s+/g, ' ')
  ck(/블루/.test(pl) && /테스터 님/.test(pl) && /1,200P/.test(pl) && !/무료/.test(await p.getByTestId('playground').innerText()), `P3 첫 화면 위쪽: 띠·닉네임·현재 포인트 ("${pl}"), 무료 안내 없음`)
  await p.screenshot({ path: SHOT + '/playground.png' })

  // 🃏 카드 짝 맞추기
  await openGame(p, 'match', 1)
  ck(await p.locator('[data-card]').count() === 8 && await p.getByTestId('playground').getAttribute('data-bg') === '아이스크림과캔디.mp4', 'M1 카드 짝 맞추기 1단계: 카드 8장(4쌍) · 게임 배경')
  await playMatch(p); await p.getByTestId('mini-result').waitFor()
  let s = await H.getSave(p)
  ck(/1단계 성공/.test(await resultText(p)) && s.miniBest.match.cleared === 1 && s.miniDay.free === 0 && s.points === 1000, 'M2 1단계 성공 · 첫 판부터 200P')
  await p.getByRole('button', { name: '다음 단계 ▶' }).click(); await sleep(500)
  s = await H.getSave(p)
  ck(s.points === 800 && await p.locator('[data-card]').count() === 12 && await p.getByTestId('playground').getAttribute('data-bg') === '벚꽃드라이브.mp4', 'M3 다음 단계(6쌍)는 200P · 배경도 바뀜')
  await p.screenshot({ path: SHOT + '/match.png' })
  await playMatch(p); await p.getByTestId('mini-result').waitFor()
  ck((await H.getSave(p)).miniBest.match.cleared === 2, 'M4 2단계 성공 기록')

  // 🅿️ 주차 순서 기억
  await backToHub(p); await openGame(p, 'parking', 1)
  await p.screenshot({ path: SHOT + '/parking_show.png' })
  await playParking(p); await p.getByTestId('mini-result').waitFor()
  ck(/1단계 성공/.test(await resultText(p)) && /4대/.test(await resultText(p)), 'K1 주차 순서 기억 1단계(4대): 순서대로 누르면 성공')
  await p.getByRole('button', { name: '다시 하기' }).click(); await sleep(300)
  await p.locator('[data-testid="parking-lot"][data-phase="answer"]').waitFor({ timeout: 20000 })
  const sl = await p.locator('[data-slot]').evaluateAll((els) => els.map((e) => [+e.getAttribute('data-slot'), +e.getAttribute('data-order')]))
  const wrong = sl.filter(([, o]) => o > 0).map(([x]) => x)
  for (const x of wrong.slice(0, 2)) { await p.locator(`[data-slot="${x}"]`).click(); await sleep(200) }
  await p.getByTestId('mini-result').waitFor()
  ck(/아쉬워요/.test(await resultText(p)), 'K2 순서를 두 번 틀리면 실패')

  // 🧩 카트 조각 퍼즐
  await backToHub(p); await openGame(p, 'puzzle', 1)
  ck(await p.locator('[data-pos]').count() === 9, 'Z1 조각 퍼즐 1단계: 9조각')
  await p.screenshot({ path: SHOT + '/puzzle.png' })
  await playPuzzle(p); await p.getByTestId('mini-result').waitFor()
  ck(/1단계 성공/.test(await resultText(p)), 'Z2 조각을 바꿔 맞추면 성공')

  // 🌀 카트 미로 탈출
  await backToHub(p); await openGame(p, 'maze', 1)
  ck(await p.getByTestId('maze-board').locator('svg').getAttribute('viewBox') === '0 0 6 6' && !(await p.locator('[data-hole]').count()), 'Z3 쇠공 미로 1단계: 6×6, 구멍 없음')
  await p.screenshot({ path: SHOT + '/maze.png' })
  const mz = await playMaze(p); await p.getByTestId('mini-result').waitFor({ timeout: 60000 })
  ck(/1단계 성공/.test(await resultText(p)) && mz.mode === 'sensor', `Z4 기울기 센서로 쇠공을 🏁까지 굴리면 성공 (${mz.steps}칸, ${mz.mode})`)

  // 📊 내 기록
  await backToHub(p)
  await p.getByTestId('mini-records-button').click(); await sleep(400)
  const row = async (g, st) => (await p.locator(`[data-records="${g}"] [data-stage-row="${st}"]`).innerText()).replace(/\s+/g, ' ')
  const m1 = await row('match', 1), k1 = await row('parking', 1), z2 = await row('puzzle', 2)
  ck(/⭐ 1 \d+\.\d초 \d+\.\d초 1\/1/.test(m1) && /1\/2/.test(k1) && /🔒|▶/.test(z2), `R1 내 기록: 단계별 최고·최근·성공/도전 (짝 맞추기 "${m1}", 주차 "${k1}")`)
  await p.screenshot({ path: SHOT + '/mini_records.png', fullPage: false })
  await p.locator('[data-records="maze"]').getByRole('button', { name: '하러 가기' }).click(); await sleep(300)
  ck(await p.locator('[data-stage="1"]').isVisible(), 'R2 내 기록에서 하러 가기 → 그 게임 단계 고르기')
  await backToHub(p)

  // 비용·기록 정리
  s = await H.getSave(p)
  ck(s.points === 1200 - 200 * 6 && s.miniDay.plays === 6, `C1 6판×200P (남은 ${s.points}P, 오늘 ${s.miniDay.plays}판)`)
  await backToHub(p)
  await openGame(p, 'match', 1); await sleep(300)
  ck(/포인트가 부족해요/.test(await p.locator('body').innerText()) && !(await p.locator('[data-card]').count()), 'C2 포인트가 모자라면 시작 안 됨')
  await p.goBack(); await sleep(400)
  ck(!(await p.getByTestId('playground').isVisible().catch(() => false)), 'C3 뒤로가기로 놀이터 닫힘')

  // 👨‍👩‍👧 부모님 하루 제한
  await H.seed(p, H.baseSave({ points: 5000 }), H.doneDaily()); await H.enterLobby(p)
  await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
  const ml = p.getByTestId('mini-limit')
  await ml.getByRole('button', { name: '1판' }).click(); await sleep(200)
  await ml.getByLabel('어른 확인 답').fill('1'); await ml.getByRole('button', { name: '확인' }).click(); await sleep(200)
  const wrongKept = (await H.getSave(p)).miniLimit ?? null
  const qt = await ml.innerText(); const m = qt.match(/(\d) × (\d)/)
  await ml.getByLabel('어른 확인 답').fill(String(+m[1] * +m[2])); await ml.getByRole('button', { name: '확인' }).click(); await sleep(300)
  ck(wrongKept === null && (await H.getSave(p)).miniLimit === 1, 'L1 어른 확인 문제를 맞혀야 하루 제한을 바꿀 수 있음')
  await p.goBack(); await sleep(300)
  await p.getByTestId('playground-button').click(); await sleep(300)
  await openGame(p, 'puzzle', 1); await playPuzzle(p); await p.getByTestId('mini-result').waitFor()
  await p.getByRole('button', { name: '다시 하기' }).click(); await sleep(300)
  ck(/부모님이 정한 하루 1판/.test(await p.locator('body').innerText()) && !(await p.locator('[data-pos]').count()), 'L2 하루 1판을 다 하면 더 못 함')

  await b.close()
  console.log(res.join('\n'))
  const bad = res.filter((r) => r.startsWith('❌'))
  console.log(`\n=== ${res.length}개 항목 중 실패 ${bad.length}개 ===`)
  console.log('화면 오류:', errs.length ? errs.slice(0, 5) : '없음')
  process.exit(bad.length || errs.length ? 1 : 0)
})()
