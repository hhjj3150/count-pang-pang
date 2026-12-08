// ✅ 기능별 점검: 가입, 게임 방법, 하트, 출석, 초대, 상점, 저장, 관리, 랭킹, 보너스, 뒤로가기, 게임 설명, 기록 등
const H = require('./helpers')
const { sleep } = H
const res = []
const ck = (c, m) => { res.push((c ? '✅ ' : '❌ ') + m); }
const step = async (name, fn) => { try { await fn() } catch (e) { ck(false, `${name} 실행 오류: ${e.message.split('\n')[0]}`) } }

;(async () => {
  const b = await H.newBrowser(); const errs = []
  let p = await H.newPage(b, 390, 844, errs)

  // ── A. 신규 가입: 게임 방법 자동 표시 없음, Lv.1 열림
  await step('A', async () => {
    await H.seed(p, null)
    const auto = p.getByRole('checkbox', { name: /다음부터 자동 로그인하기/ })
    ck(await p.getByRole('button', { name: /카카오로 시작하기/ }).isVisible() && await auto.getAttribute('aria-checked') === 'true' && !(await p.getByText(/한 번 로그인하면/).count()), 'A0 첫 화면: 카카오로 시작하기 + 자동 로그인하기 버튼(기본 켜짐)')
    await auto.click(); await sleep(200)
    const off = await p.evaluate(() => localStorage.getItem('cp_auto_login'))
    await auto.click(); await sleep(200)
    ck(off === '0' && await p.evaluate(() => localStorage.getItem('cp_auto_login')) === null, 'A0-2 자동 로그인 끄기/켜기 저장')
    await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/intro_new.png' })
    await p.getByRole('button', { name: /손님으로 먼저 해 보기/ }).click(); await sleep(300)
    ck(/서버에 보관되지 않고 랭킹에도 오르지 않아요/.test(await p.getByTestId('signup-guest').innerText()), 'A0-1 손님 가입 화면: 연결 전에는 서버 보관·랭킹 안 됨 안내')
    await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/signup_guest.png' })
    await p.locator('input').first().fill('점검왕')
    await p.locator('#birth').selectOption('1990')
    await p.locator('input').first().press('Enter'); await sleep(1200)
    ck(!(await p.getByText(/🎓 게임 방법/).isVisible()), 'A1 가입 직후 게임 방법 자동 표시 안 함')
    ck((await H.lockedCount(p)) === 13, 'A2 가입하면 Lv.1 열림')
    const w = await H.wallet(p); ck(w.P === 0 && w.C === null, `A3 가입 직후 0P, 캐시 칸 없음`)
    ck((await H.hearts(p)) === 5, 'A4 시작 하트 5개')
  })
  // ── B. 게임 방법(Lv.0): 10장, 끝까지 보면 +5P 한 번만, 하트 안 씀
  await step('B', async () => {
    for (let round = 0; round < 2; round++) {
      await H.levelCard(p, 0).click(); await sleep(400)
      if (round === 0) ck(await p.getByText('🎓 게임 방법 1/10').isVisible(), 'B1 게임 방법 10장')
      for (let i = 0; i < 9; i++) { await p.getByRole('button', { name: '다음 ▶' }).click(); await sleep(120) }
      await p.getByRole('button', { name: '시작하기! 🚀' }).click(); await sleep(700)
    }
    ck((await H.wallet(p)).P === 5, 'B2 게임 방법 완료 +5P (두 번째는 없음)')
    ck((await H.hearts(p)) === 5, 'B3 게임 방법은 하트 사용 안 함')
  })
  // ── C. 광고 보고 하트 충전: 무제한, 최대 10. 손님은 캐시 없음 (캐시는 서버 통장, 실제 광고를 끝까지 볼 때만)
  await step('C', async () => {
    const btn = p.getByRole('button', { name: /광고 보고 하트 충전/ })
    for (let i = 0; i < 7; i++) { await btn.click(); await sleep(120) }
    const w = await H.wallet(p)
    ck((await H.hearts(p)) === 10 && w.C === null, `C1 광고 충전: 하트 10(최대), 캐시 칸 없음`)
    ck(await p.getByText(/하트가 가득 찼어요/).isVisible(), 'C2 가득 차면 안내')
  })
  // ── D. 출석체크
  await step('D', async () => {
    await p.getByRole('button', { name: '📅 출석체크' }).click(); await sleep(400)
    await p.getByRole('button', { name: /출석하고 포인트 받기/ }).click(); await sleep(400)
    ck((await H.wallet(p)).P === 10, 'D1 출석 +5P')
    await p.getByRole('button', { name: '📅 출석체크' }).click(); await sleep(400)
    const done = p.getByRole('button', { name: '오늘 출석 완료 ✅' })
    ck(await done.isVisible() && await done.isDisabled(), 'D2 다시 열면 오늘 출석 완료 (누를 수 없음)')
    await p.goBack(); await sleep(400)
    const w = await H.wallet(p); await H.reloadLobby(p)
    const att = (await H.getSave(p))?.attendance ?? JSON.parse(await p.evaluate(() => localStorage.getItem('cp_attendance') || 'null'))
    ck(att && att.weekCount === 1 && att.lastMonday && (await H.wallet(p)).P === w.P, `D3 새로고침 후에도 이번 주 출석 1회 유지 (${JSON.stringify(att)})`)
  })
  // ── E. 친구 초대
  await step('E', async () => {
    await p.evaluate(() => { navigator.share = async () => {} })
    await p.getByRole('button', { name: '💌 초대' }).click(); await sleep(1500)
    const w = await H.wallet(p); ck(w.P === 40 && w.C === null, `E1 손님 초대 +30P (${w.P}P)`)
    ck(/카카오 연결하면 친구가 가입할 때마다 \+300P/.test(await p.locator('body').innerText()), 'E2 손님 초대 안내: 연결하면 친구 가입마다 +300P')
  })
  await p.close()

  // ── F. 상점: 가격, 띠 조건, 구매, 장착
  p = await H.newPage(b, 360, 740, errs)
  const kartCard = (name) => p.locator('div.relative.p-3', { hasText: name }).filter({ visible: true }).first()
  const openShop = async (tab) => { await p.getByRole('button', { name: '🛒 포인트 상점' }).click(); await sleep(400); if (tab) { await p.getByRole('button', { name: tab }).click(); await sleep(500) } }
  await step('F', async () => {
    await H.seed(p, H.baseSave({ points: 100000, hearts: 5, lifetimePoints: 5000 }), H.doneDaily()); await H.enterLobby(p)
    await openShop('🏎️ 카트')
    ck((await kartCard('SUV').innerText()).includes('2,000 P 구매'), 'F1 SUV 2,000P, 화이트 구매 가능')
    ck((await kartCard('소방 카트').innerText()).includes('🔒 블루 벨트부터 · 6,000P'), 'F2 특수 카트는 블루부터')
    ck((await kartCard('대머리사자 카트').innerText()).includes('🔒 퍼플 벨트부터 · 16,000P'), 'F3 동물 카트는 퍼플부터')
    let w0 = (await H.wallet(p)).P
    await kartCard('SUV').getByRole('button', { name: /P 구매/ }).click(); await sleep(300)
    ck(w0 - (await H.wallet(p)).P === 2000, 'F4 SUV 구매 2,000P')
    await p.getByRole('button', { name: /🏞️ 배경/ }).click(); await sleep(400)
    const bgTexts = (await p.locator('div.relative.p-3').filter({ visible: true }).allInnerTexts()).join('|')
    ck(!/해제/.test(bgTexts) && bgTexts.includes('만점 보너스 +5%') && bgTexts.includes('1,500 P'), 'F5 배경: 잠금 없음, 만점 보너스, 1,500P')
    w0 = (await H.wallet(p)).P
    await p.locator('div.relative.p-3', { hasText: '황금의나라' }).filter({ visible: true }).getByRole('button', { name: /P 구매/ }).click(); await sleep(300)
    ck(w0 - (await H.wallet(p)).P === 7000, 'F6 황금의나라 구매 7,000P')
    w0 = (await H.wallet(p)).P
    await p.getByRole('button', { name: /하트 \+1 충전하기 \(150P\)/ }).click(); await sleep(300)
    ck(w0 - (await H.wallet(p)).P === 150 && (await H.hearts(p)) === 6, 'F7 하트 구매 150P')
    await p.getByRole('button', { name: /📸 이모티콘/ }).click(); await sleep(500)
    ck(await p.getByText('단품 각 300 P').isVisible(), 'F8 팡이 이모티콘 300P')
    w0 = (await H.wallet(p)).P
    await p.locator('img[src*="emoticons"]').filter({ visible: true }).first().click(); await sleep(400)
    await p.getByRole('button', { name: /P로 구매하기/ }).click(); await sleep(400)
    ck(w0 - (await H.wallet(p)).P === 300, 'F9 이모티콘 구매 300P')
    await p.goBack(); await sleep(300); await p.goBack(); await sleep(300)
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    await p.getByRole('button', { name: '🚗 내 차고' }).click(); await sleep(400)
    await kartCard('SUV').getByRole('button', { name: '장착' }).click(); await sleep(300)
    await p.getByRole('button', { name: '🏞️ 내 테마' }).click(); await sleep(400)
    await p.locator('div.relative.p-3', { hasText: '황금의나라' }).filter({ visible: true }).getByRole('button', { name: '적용' }).click(); await sleep(300)
    await p.goBack(); await sleep(300)
  })
  // ── G. 새로고침 후 저장 유지 (화면으로 확인)
  await step('G', async () => {
    const before = { w: await H.wallet(p), h: await H.hearts(p) }
    await H.reloadLobby(p)
    const after = { w: await H.wallet(p), h: await H.hearts(p) }
    ck(JSON.stringify(before) === JSON.stringify(after), `G1 새로고침 후 포인트·캐시·하트 유지`)
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    await p.getByRole('button', { name: '🚗 내 차고' }).click(); await sleep(300)
    const carOk = await kartCard('SUV').getByRole('button', { name: '장착중' }).isVisible()
    await p.getByRole('button', { name: '🏞️ 내 테마' }).click(); await sleep(300)
    const bgOk = await p.locator('div.relative.p-3', { hasText: '황금의나라' }).filter({ visible: true }).getByRole('button', { name: '적용중' }).isVisible()
    await p.goBack(); await sleep(300)
    await openShop('📸 이모티콘')
    const emoOk = (await p.locator('img[src*="emoticons"]').filter({ visible: true }).first().evaluate((e) => !e.className.includes('grayscale')))
    await p.goBack(); await sleep(300)
    ck(carOk && bgOk && emoOk, `G2 장착 카트·배경, 산 이모티콘 유지 (카트 ${carOk} 배경 ${bgOk} 이모티콘 ${emoOk})`)
  })
  // ── H. 관리 요약 + 랭킹
  await step('H', async () => {
    await p.getByRole('button', { name: /🪙/ }).click(); await sleep(500)
    ck(await p.getByText('보유 포인트').isVisible() && await p.getByText('누적 포인트').first().isVisible(), 'H1 포인트 칸 → 관리(보유·이번 달·누적·캐시)')
    ck(await p.getByText('📋 게임 설명').isVisible(), 'H2 관리에 게임 설명 켜기/끄기')
    await p.goBack(); await sleep(300)
    await p.getByRole('button', { name: /랭킹/ }).first().click(); await sleep(400)
    ck((await p.locator('ol li').count()) === 10, 'H3 랭킹 10줄')
    for (const t of ['Lv.11', 'Lv.12', 'Lv.13', '합산']) await p.getByRole('button', { name: t, exact: true }).click()
    await p.goBack(); await sleep(400)
    ck(!(await p.locator('ol li').first().isVisible().catch(() => false)), 'H4 뒤로가기로 랭킹 닫힘')
  })
  // ── I. 결과 보너스: SUV(5%) + 황금의나라(15%), Lv.1 만점 → 정답 165 + 통과 30 + 카트 8 + 만점 29
  await step('I', async () => {
    await H.seed(p, H.baseSave({ unlocked: 3 }), { ...H.doneDaily(), cp_owned_cars: ['kart_basic', 'car_suv'], cp_equipped_car: 'car_suv', cp_owned_bgs: ['가로수드라이브.mp4', '황금의나라.mp4'], cp_equipped_bg: '황금의나라.mp4' })
    await H.enterLobby(p)
    const w0 = (await H.wallet(p)).P
    await H.startLevel(p, 1)
    const r = await H.playGame(p, Array(15).fill('ok'))
    await p.getByText('이번 점수').waitFor(); await sleep(2800); await H.closePromo(p)
    const t = (await p.locator('section').filter({ hasText: '이번 점수' }).innerText()).replace(/\n/g, ' ')
    const kart = Math.max(1, Math.round(r.qPts * 0.05)), bg = Math.max(1, Math.round((r.qPts + 30) * 0.15))
    ck(t.includes(`카트 보너스 +${kart}P`) && t.includes(`만점 보너스 +${bg}P`), `I1 결과: 정답 ${r.qPts} · 카트 +${kart} · 만점 +${bg}`)
    await p.getByRole('button', { name: '확인', exact: true }).click(); await sleep(900); await H.closePromo(p)
    ck((await H.wallet(p)).P - w0 === r.qPts + 30 + kart + bg, 'I2 받은 포인트 합계가 계산과 같음')
  })
  // ── J. 게임 중 뒤로가기
  await step('J', async () => {
    await H.startLevel(p, 2); await sleep(1200)
    await p.goBack(); await sleep(400)
    ck(await p.getByText('게임을 그만둘까요?').isVisible(), 'J1 게임 중 뒤로가기 → 그만둘까요?')
    await p.goBack(); await sleep(400)
    ck(!(await p.getByText('게임을 그만둘까요?').isVisible()) && await p.getByText(/^\d+\/15$/).isVisible(), 'J2 한 번 더 → 게임 계속')
    await p.goBack(); await sleep(300); await p.getByRole('button', { name: '그만두기' }).click(); await sleep(900)
  })
  // ── K. 소리 설정 유지, 로비 뒤로가기
  await step('K', async () => {
    const mute = () => p.getByRole('button', { name: /소리 (켜기|끄기)/ })
    const before = await mute().innerText(); await mute().click(); await sleep(300)
    await H.reloadLobby(p)
    ck((await mute().innerText()) !== before, 'K1 소리 설정 새로고침 후 유지')
    await p.goBack(); await sleep(500)
    ck(/종료|나가|그만/.test(await p.locator('body').innerText()), 'K2 로비 뒤로가기 → 종료 확인')
  })
  await p.close()

  // ── L. 작은 화면 로비 넘침 없음
  await step('L', async () => {
    const q = await H.newPage(b, 360, 640, errs)
    await H.seed(q, H.baseSave({ nickname: '아주긴닉네임테스트', points: 123456, lifetimePoints: 199999, cash: 12345 }), H.doneDaily()); await H.enterLobby(q)
    const ov = await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const rowOver = await q.evaluate(() => [...document.querySelectorAll('header > div')].flatMap((r) => [...r.children]).filter((c) => c.scrollWidth > c.clientWidth + 1).length)
    ck(ov <= 0 && rowOver === 0, `L1 360px 로비 넘침 없음 (가로 ${ov}px, 넘친 버튼 ${rowOver}개)`)
    await q.close()
  })
  // ── M. 페이지·아이콘
  await step('M', async () => {
    const q = await H.newPage(b)
    for (const u of ['/privacy', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-icon.png']) { const r = await q.request.get(H.URL + u); ck(r.status() === 200, `M ${u} → ${r.status()}`) }
    await q.close()
  })

  // ── N. 게임 설명 팝업
  p = await H.newPage(b, 360, 640, errs)
  await step('N', async () => {
    await H.seed(p, H.baseSave(), H.doneDaily()); await H.enterLobby(p)
    let allFit = true
    for (let lv = 1; lv <= 14; lv++) {
      await H.levelCard(p, lv).scrollIntoViewIfNeeded(); await H.levelCard(p, lv).click(); await sleep(350)
      const box = await p.getByRole('button', { name: H.GUIDE_CLOSE }).boundingBox()
      if (!box || box.y + box.height > 640) allFit = false
      await p.goBack(); await sleep(300)
    }
    ck(allFit, 'N1 Lv.1~14 설명 팝업이 작은 화면에 다 들어감')
    await sleep(800)
    ck((await H.hearts(p)) === 10, 'N2 설명만 보고 뒤로가기 → 하트 그대로')
    await H.startLevel(p, 1); await sleep(1000)
    ck(await p.getByText(/^1\/15$/).isVisible() && (await p.evaluate(() => true)), 'N3 닫기 → 게임 시작')
    await p.goBack(); await sleep(300); await p.getByRole('button', { name: '그만두기' }).click(); await sleep(1000)
    ck((await H.hearts(p)) === 9, 'N4 게임을 시작할 때만 하트 사용')
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    await p.getByRole('button', { name: '끄기', exact: true }).click(); await sleep(300); await p.goBack(); await sleep(300)
    await H.reloadLobby(p)
    await H.levelCard(p, 2).click(); await sleep(1000)
    ck(!(await p.getByRole('button', { name: H.GUIDE_CLOSE }).isVisible()) && await p.getByText(/^1\/15$/).isVisible(), 'N5 끄기 → 새로고침 후에도 바로 시작')
    await p.goBack(); await sleep(300); await p.getByRole('button', { name: '그만두기' }).click(); await sleep(1000)
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    await p.getByRole('button', { name: '켜기', exact: true }).click(); await sleep(300); await p.goBack(); await sleep(300)
    await H.levelCard(p, 2).click(); await sleep(400)
    ck(await p.getByRole('button', { name: H.GUIDE_CLOSE }).isVisible(), 'N6 켜기 → 다시 팝업')
    await p.goBack(); await sleep(300)
  })
  // ── O. 신기록·랭킹: Lv.12 만점 → 기록 저장 → 랭킹 1위
  await step('O', async () => {
    await H.seed(p, H.baseSave(), H.doneDaily()); await H.enterLobby(p)
    await H.startLevel(p, 12)
    await H.playGame(p, Array(15).fill('ok'))
    await p.getByText('이번 점수').waitFor(); await sleep(2800); await H.closePromo(p)
    const box = await p.getByText(/⏱ 이번 기록/).innerText().catch(() => '')
    ck(/이번 기록/.test(box) && await p.getByText(/이번 달 Lv\.12 신기록/).isVisible(), 'O1 Lv.12 만점 → 이번 기록·신기록 표시')
    await p.getByRole('button', { name: '확인', exact: true }).click(); await sleep(900); await H.closePromo(p)
    await p.getByRole('button', { name: /랭킹/ }).first().click(); await sleep(300)
    await p.getByRole('button', { name: 'Lv.12', exact: true }).click(); await sleep(1000)
    ck(/테스터 \(나\)\s*\d/.test(await p.locator('ol li').first().innerText()), 'O2 랭킹 Lv.12 1위에 내 기록')
    await p.goBack(); await sleep(300)
    await H.reloadLobby(p)
    await p.getByRole('button', { name: /랭킹/ }).first().click(); await sleep(300); await p.getByRole('button', { name: 'Lv.12', exact: true }).click(); await sleep(1000)
    ck(/테스터 \(나\)/.test(await p.locator('ol li').first().innerText()), 'O3 새로고침 후에도 기록 유지')
    await p.goBack(); await sleep(300)
  })
  // ── P. 예전 저장값 변환 (ver3 → 최신): Lv.9 ↔ 10 기록 교환, 열린 레벨 수 유지
  await step('P', async () => {
    await H.seed(p, H.baseSave({ ver: 3, unlocked: 11, records: { 0: 15, 8: 14, 9: 15, 10: 13 } }))
    await H.enterLobby(p)
    const d = await H.getSave(p)
    ck(d.records[9] === 13 && d.records[10] === 15 && d.records[8] === 14 && d.unlocked === 11, `P1 ver3 저장값 변환 (기록 ${JSON.stringify(d.records)}, 열린 레벨 ${d.unlocked})`)
  })
  // ── Q. Lv.9(20 만들기), Lv.10(제시된 숫자 만들기) 실제 풀기
  await step('Q', async () => {
    await H.seed(p, H.baseSave(), H.doneDaily()); await H.enterLobby(p)
    for (const lv of [9, 10]) {
      await H.startLevel(p, lv)
      const titles = new Set()
      const r = await (async () => { const orig = H.readQ; return H.playGame(p, Array(15).fill('ok')) })()
      await p.getByText('이번 점수').waitFor(); await sleep(2800); await H.closePromo(p)
      ck(r.correct === 15 && /15 \/ 15/.test((await p.getByText('이번 점수').locator('..').innerText()).replace(/\s+/g, ' ')), `Q Lv.${lv} 15문제 모두 정답 처리`)
      await p.getByRole('button', { name: '확인', exact: true }).click(); await sleep(900); await H.closePromo(p)
    }
  })
  // ── R. 약관·개인정보처리방침, 내 정보 모두 삭제
  await step('R', async () => {
    const t = await p.request.get(H.URL + '/terms'); const tx = await t.text()
    ck(t.status() === 200 && tx.includes('이용약관') && tx.includes('linkmenkr@gmail.com'), 'R1 이용약관 페이지')
    const pv = await (await p.request.get(H.URL + '/privacy')).text()
    ck(pv.includes('김현진') && pv.includes('linkmenkr@gmail.com') && pv.includes('2026년 11월 18일') && !pv.includes('[운영자'), 'R2 개인정보처리방침 빈칸 채움')
    const del = await p.request.get(H.URL + '/account-delete'); const dt = await del.text()
    ck(del.status() === 200 && dt.includes('내 정보 모두 삭제') && dt.includes('linkmenkr@gmail.com') && pv.includes('/account-delete'), 'R2-1 계정 삭제 안내 페이지 (앱 안 방법 + 이메일 요청), 개인정보처리방침에 주소')
    await H.seed(p, null); await p.getByRole('button', { name: /손님으로 먼저 해 보기/ }).click(); await sleep(500)
    ck(await p.getByRole('link', { name: '이용약관' }).isVisible() && await p.getByRole('link', { name: '개인정보처리방침' }).isVisible(), 'R3 가입 화면에 약관 동의 안내와 링크')
    await H.seed(p, H.baseSave({ points: 777 }), H.doneDaily()); await H.enterLobby(p)
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    ck(await p.getByRole('link', { name: /이용약관/ }).isVisible(), 'R4 관리에 이용약관 링크')
    await p.getByRole('button', { name: /내 정보 모두 삭제/ }).click(); await sleep(400)
    ck(await p.getByText('정말 모두 삭제할까요?').isVisible(), 'R5 삭제 확인창')
    await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/delete_confirm.png' })
    await p.goBack(); await sleep(400)
    ck(!(await p.getByText('정말 모두 삭제할까요?').isVisible()) && (await H.getSave(p)).points === 777, 'R6 뒤로가기 → 확인창만 닫힘, 정보 그대로')
    await p.getByRole('button', { name: /내 정보 모두 삭제/ }).click(); await sleep(300)
    await p.getByRole('button', { name: '취소' }).click(); await sleep(300)
    ck((await H.getSave(p)).points === 777, 'R7 취소 → 정보 그대로')
    await p.getByRole('button', { name: /내 정보 모두 삭제/ }).click(); await sleep(300)
    await p.getByRole('button', { name: '삭제하기' }).click(); await sleep(2000)
    const after = await H.getSave(p) // 새로 연 화면이 '처음 사용자' 기본값으로 다시 저장함
    await p.getByRole('button', { name: /손님으로 먼저 해 보기/ }).click(); await sleep(600)
    ck((!after || (after.nickname === null && after.points === 0 && after.ownedCars.join() === 'kart_basic')) && await p.locator('#birth').isVisible(), 'R8 삭제하기 → 모든 정보가 처음 상태로, 가입 화면으로')
  })
  // ── S. 계정 연결 (카카오) — 실제 로그인은 휴대폰에서 직접 확인
  await step('S', async () => {
    await H.seed(p, H.baseSave({ points: 555, savedAt: 1700000000000 }), H.doneDaily()); await H.enterLobby(p)
    await H.reloadLobby(p)
    ck((await H.getSave(p)).savedAt === 1700000000000, 'S1 앱을 켜기만 하면 저장 시각이 바뀌지 않음')
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    const card = p.getByTestId('cloud-card')
    ck(await card.getByRole('button', { name: /카카오로 연결하기/ }).isVisible(), 'S2 어른: 카카오로 연결하기 버튼')
    let authUrl = ''
    await p.route('**/auth/v1/authorize**', (r) => { authUrl = r.request().url(); r.abort() })
    await card.getByRole('button', { name: /카카오로 연결하기/ }).click(); await sleep(1500)
    await p.unroute('**/auth/v1/authorize**')
    ck(authUrl.includes('zzekinnnhizuwaczyrqp.supabase.co') && authUrl.includes('provider=kakao') && authUrl.includes('code_challenge') && authUrl.includes('prompt=select_account'), 'S3 버튼 → 카카오 로그인(Supabase)으로 이동, 계정 고르기 화면 요청')
    await H.seed(p, H.baseSave({ birthYear: new Date().getFullYear() - 9 }), H.doneDaily()); await H.enterLobby(p)
    await p.getByRole('button', { name: '⚙️ 관리' }).click(); await sleep(400)
    const c2 = p.getByTestId('cloud-card')
    ck(!(await c2.getByRole('button', { name: /카카오로 연결하기/ }).count()) && /보호자 연결/.test(await c2.innerText()), 'S4 어린이: 연결 버튼 없이 안내만')
    const pv = await (await p.request.get(H.URL + '/privacy')).text()
    ck(pv.includes('카카오 회원번호') && pv.includes('Supabase') && pv.includes('서울'), 'S5 개인정보처리방침에 계정 연결 항목')
    await H.seed(p, H.baseSave({ cash: 300 }), H.doneDaily()); await H.enterLobby(p)
    await p.getByRole('button', { name: '🛒 포인트 상점' }).click(); await sleep(400)
    ck(!(await p.getByRole('button', { name: '🎁 상품권' }).count()) && (await H.wallet(p)).C === null && !/💵|기프티콘/.test(await p.locator('body').innerText()), 'S6 캐시를 끈 동안: 상품권 탭·캐시·기프티콘 문구 없음')
  })
  // ── M. 📋 오늘의 미션 (고정 3 + 매일 바뀌는 2, 보상 포인트·하트)
  await step('M', async () => {
    await H.seed(p, H.baseSave({ points: 0, hearts: 5 }), H.doneDaily()); await H.enterLobby(p); await sleep(500)
    const mb = p.getByTestId('mission-button')
    ck(/오늘의 미션 0\/5/.test(await mb.innerText()), 'M1 로비에 오늘의 미션 0/5')
    const picks0 = (await H.getSave(p)).missions?.picks
    await p.getByRole('button', { name: '📅 출석체크' }).click(); await sleep(400)
    await p.getByRole('button', { name: /출석하고 포인트 받기/ }).click(); await sleep(400)
    if (await p.getByRole('button', { name: '오늘 출석 완료 ✅' }).isVisible().catch(() => false)) await p.goBack()
    await sleep(300)
    ck(/보상 1개/.test(await mb.innerText()), 'M2 출석하면 받을 보상 1개 표시')
    const before = (await H.wallet(p)).P
    await mb.click(); await sleep(400)
    const modal = p.getByTestId('mission-modal')
    await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/missions.png' })
    await modal.locator('[data-mission="attend"]').getByRole('button', { name: /받기 \+20P/ }).click(); await sleep(300)
    ck((await H.wallet(p)).P === before + 20 && /받음/.test(await modal.locator('[data-mission="attend"]').innerText()), 'M3 받기 → +20P, 받음 표시')
    await p.goBack(); await sleep(300)
    // Lv.1(오늘의 도전 레벨) 만점
    await H.startLevel(p, 1); await H.playGame(p, Array(15).fill('ok'))
    await p.getByText('이번 점수').waitFor(); await sleep(2800); await H.closePromo(p)
    await p.getByRole('button', { name: '확인', exact: true }).click(); await sleep(900); await H.closePromo(p)
    const md = (await H.getSave(p)).missions
    ck(md.passed.includes(1) && md.dailyPerfect && md.perfectAny && md.streak10, `M4 만점 한 판 → 통과 1/5·오늘의 도전 만점·10연속 정답 기록`)
    await mb.click(); await sleep(400)
    ck(/1\/5/.test(await modal.locator('[data-mission="pass5"]').innerText()) && await modal.locator('[data-mission="dailyPerfect"]').getByRole('button', { name: /받기 \+50P/ }).isVisible(), 'M5 미션 창: 5판 통과 1/5, 오늘의 도전 만점 받기')
    await p.goBack(); await sleep(300)
    await H.reloadLobby(p)
    ck(JSON.stringify((await H.getSave(p)).missions.picks) === JSON.stringify(picks0) && picks0.length === 2, `M6 매일 바뀌는 미션 2개는 다시 열어도 같음 (${picks0})`)
    // 모두 받은 상태 → 보너스
    const all = { ...md, picks: ['invite', 'ranking'], passed: [1, 2, 3, 4, 5], dailyPerfect: true, invite: true, ranking: true, claimed: ['attend', 'pass5', 'dailyPerfect', 'invite', 'ranking'], bonus: false }
    await H.seed(p, H.baseSave({ ver: 5, points: 0, hearts: 5, missions: all, attendance: { date: H.ymd(), weekCount: 1, lastMonday: md ? (await H.getSave(p)).attendance.lastMonday : '' } }), H.doneDaily()); await H.enterLobby(p)
    await mb.click(); await sleep(400)
    const hb = await H.hearts(p), pb = (await H.wallet(p)).P
    await modal.getByRole('button', { name: '받기', exact: true }).click(); await sleep(400)
    ck((await H.hearts(p)) === hb + 1 && (await H.wallet(p)).P === pb + 100, 'M7 다섯 개 다 받으면 보너스 하트 +1 · +100P')
    await p.goBack(); await sleep(300)
  })
  await p.close()

  console.log(res.join('\n'))
  const bad = res.filter((r) => r.startsWith('❌'))
  console.log(`\n=== ${res.length}개 항목 중 실패 ${bad.length}개 ===`)
  console.log('화면 오류:', errs.length ? errs.slice(0, 5) : '없음')
  await b.close()
  process.exit(bad.length || errs.length ? 1 : 0)
})()
