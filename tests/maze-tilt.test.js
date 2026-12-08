// 🌀 쇠공 미로 기울기 점검: 안드로이드·아이폰식 가속도 값(+/- 반대)으로 휴대폰을 세워 든 채 기울였을 때 공이 맞는 쪽으로 가는지 (결과를 눈으로 확인)
const H = require('./helpers')
async function trial(p, sign, label, seq) {
  await p.locator('[data-stage="1"]').click(); await H.sleep(500)
  await p.evaluate(() => { DeviceOrientationEvent.requestPermission = async () => 'granted' })
  await p.getByTestId('maze-start').click(); await H.sleep(100)
  const r = await p.evaluate(async ({ sign, seq }) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const board = document.querySelector('[data-testid="maze-board"]')
    const send = (x, y, z) => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: sign * x, y: sign * y, z: sign * z }, interval: 16 }))
    // 세워서 든 자세(앞쪽으로 약 65°)를 기준으로
    for (let i = 0; i < 5; i++) { send(0, 8.9, 4.1); await sleep(30) }
    const p0 = board.dataset.ball.split(',').map(Number)
    for (let i = 0; i < 25; i++) { send(...seq); await sleep(30) }
    const p1 = board.dataset.ball.split(',').map(Number)
    return { mode: board.dataset.mode, dx: +(p1[0] - p0[0]).toFixed(2), dy: +(p1[1] - p0[1]).toFixed(2) }
  }, { sign, seq })
  console.log(label, JSON.stringify(r))
  await p.getByTestId('playground').getByRole('button', { name: /^←/ }).click(); await H.sleep(300)
}
;(async () => {
  const b = await H.newBrowser(); const p = await H.newPage(b)
  await H.seed(p, H.baseSave({ ver: 6, points: 5000 }), H.doneDaily()); await H.enterLobby(p)
  await p.getByTestId('playground-button').click(); await H.sleep(300)
  await p.locator('[data-game="maze"]').click(); await H.sleep(300)
  const s20 = 9.8 * Math.sin(20 * Math.PI / 180)
  // 오른쪽 모서리를 20° 내림 (안드로이드: 받치는 힘이라 x가 -)
  await trial(p, 1, 'Android 오른쪽으로 기울임 → 공 오른쪽(dx+)', [-s20, 8.4, 3.9])
  await trial(p, -1, 'iPhone  오른쪽으로 기울임 → 공 오른쪽(dx+)', [-s20, 8.4, 3.9])
  // 위쪽을 더 세움 → 공 아래로
  await trial(p, 1, 'Android 위쪽을 더 세움 → 공 아래(dy+)', [0, 9.6, 2.0])
  await trial(p, -1, 'iPhone  위쪽을 더 세움 → 공 아래(dy+)', [0, 9.6, 2.0])
  // 가만히 들고 있으면 거의 안 움직임
  await trial(p, 1, 'Android 가만히 → 거의 그대로', [0.05, 8.9, 4.1])
  await b.close()
})()
