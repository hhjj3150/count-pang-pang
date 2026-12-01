// 🧠 두뇌 놀이터 규칙 검사 (서버 필요 없음)
require('./ts-loader')
const G = require('../lib/game/minigames')
const res = []
const ck = (ok, m) => res.push((ok ? '✅ ' : '❌ ') + m)

// 미로: 모든 칸이 이어져 있고(출발 → 도착 가능), 벽 정보가 양쪽에서 일치
let mazeOk = true
for (const n of G.MAZE_SIZE) for (let t = 0; t < 30; t++) {
  const m = G.makeMaze(n)
  const seen = new Set(['0,0']); const q = [[0, 0]]
  while (q.length) {
    const [r, c] = q.shift()
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const to = [r + dr, c + dc]
      if (G.canMove(m, [r, c], to) && !seen.has(to.join())) {
        if (!G.canMove(m, to, [r, c])) mazeOk = false
        seen.add(to.join()); q.push(to)
      }
    }
  }
  if (seen.size !== n * n) mazeOk = false
}
ck(mazeOk, '미로 150개: 모든 칸이 이어져 있고 벽이 양쪽에서 같음')
ck(!G.canMove(G.makeMaze(5), [0, 0], [-1, 0]) && !G.canMove(G.makeMaze(5), [0, 0], [1, 1]), '미로 밖·대각선으로는 못 감')
// 카드·주차 단계에 필요한 카트 그림 수
ck(G.KART_IMAGES.length >= Math.max(...G.MATCH_PAIRS, ...G.PARKING_CARS), `카트 그림 ${G.KART_IMAGES.length}종이 가장 어려운 단계에도 충분`)
ck(G.MINIGAMES.every((g) => ({ match: G.MATCH_PAIRS, parking: G.PARKING_CARS, puzzle: G.PUZZLE_SIZE, maze: G.MAZE_SIZE })[g.id].length === g.stages), '게임별 단계 수와 단계 설정이 맞음')
// 쇠공 미로: 구멍은 정답 길 밖에, 단계별 개수만큼, 출발·도착 칸 아님
let holeOk = true
G.MAZE_SIZE.forEach((n, i) => { for (let t = 0; t < 20; t++) {
  const m = G.makeMaze(n); const path = new Set(G.solutionPath(m).map((x) => x.join()))
  const hs = G.placeHoles(m, G.MAZE_HOLES[i])
  if (hs.length !== G.MAZE_HOLES[i] || hs.some((h) => path.has(h.join()) || h.join() === '0,0' || h.join() === `${n - 1},${n - 1}`)) holeOk = false
  const sp = G.solutionPath(m); if (sp[0].join() !== '0,0' || sp[sp.length - 1].join() !== `${n - 1},${n - 1}`) holeOk = false
} })
ck(holeOk && G.MAZE_HOLES[0] === 0, `구멍은 정답 길 밖에 단계별 개수(${G.MAZE_HOLES})만큼, 1단계는 구멍 없음`)
const wm = G.makeMaze(6), wl = G.mazeWalls(wm)
ck(wl.every(([a, b, c, d]) => (a === c || b === d) && [a, b, c, d].every((v) => v >= 0 && v <= 6)), '벽 선분은 가로·세로 선이고 판 안에 있음')
// 최고 기록
let b = {}
let r1 = G.recordMini(b, 'match', 1, 9000); b = r1.best
let r2 = G.recordMini(b, 'match', 1, 12000); b = r2.best
let r3 = G.recordMini(b, 'match', 2, 15000); b = r3.best
ck(r1.isNew && !r2.isNew && r2.prev === 9000 && b.match.best[1] === 9000 && b.match.cleared === 2, '최고 기록은 더 빠를 때만 바뀌고, 통과한 단계는 높은 쪽')
// 단계별 기록: 실패도 도전 횟수에, 최근 성공 기록은 5개까지
let sb = {}
sb = G.recordMini(sb, 'maze', 1, 0, false, '2026-12-01').best
for (const [i, ms] of [20000, 18000, 19000, 15000, 16000, 14000].entries()) sb = G.recordMini(sb, 'maze', 1, ms, true, `2026-12-0${i + 1}`).best
const ms1 = sb.maze.stats[1]
ck(ms1.tries === 7 && ms1.clears === 6 && ms1.last === 14000 && sb.maze.best[1] === 14000, `도전 7번·성공 6번·최근 14.0초·최고 14.0초 (${ms1.clears}/${ms1.tries})`)
ck(ms1.recent.length === 5 && ms1.recent[0].ms === 18000 && ms1.recent[4].ms === 14000, '최근 기록은 마지막 5개만 순서대로')
const failOnly = G.recordMini({}, 'puzzle', 1, 0, false)
ck(!failOnly.isNew && failOnly.best.puzzle.cleared === 0 && !failOnly.best.puzzle.best[1] && failOnly.best.puzzle.stats[1].tries === 1, '실패만 하면 통과한 단계·최고 기록은 그대로, 도전 1번')
// 하루 판수: 부모님 제한 → 무료 → 포인트
const day = (plays, free) => ({ date: 'x', plays, free })
ck(G.MINI_FREE_PER_DAY === 0 && !G.miniGate(day(0, 0), 150, null).ok && G.miniGate(day(0, 0), 200, null).ok && !G.miniGate(day(0, 0), 200, null).free, `무료 판 없이 첫 판부터 한 판 ${G.MINI_COST}P (모자라면 못 함)`)
ck(!G.miniGate(day(3, 1), 99999, 3).ok && G.miniGate(day(2, 1), 99999, 3).ok, '부모님이 정한 하루 판수를 넘으면 못 함')
// 배경: 본게임 배경 13개를 한 번씩 나눠 씀, 파일이 있음, 단계마다 바뀜
const { BACKGROUNDS } = require('../lib/game/items')
const fs = require('fs'), path = require('path')
const used = [G.MINI_HUB_BG, ...Object.values(G.MINI_BACKGROUNDS).flat()]
ck(used.length === BACKGROUNDS.length && new Set(used).size === used.length && BACKGROUNDS.every((b) => used.includes(b.file)), `본게임 배경 ${BACKGROUNDS.length}개를 겹치지 않게 모두 나눠 씀`)
ck(used.every((f) => fs.existsSync(path.join(__dirname, '../public/assets/mp4', f))), '배경 영상 파일이 모두 있음')
ck(G.miniBackground('match', 1) !== G.miniBackground('match', 2) && G.miniBackground('match', 4) === G.miniBackground('match', 1) && G.miniBackground(null, 1) === G.MINI_HUB_BG, '단계가 올라가면 배경이 바뀌고 3단계마다 다시 처음 배경')
console.log(res.join('\n'))
const fails = res.filter((r) => r.startsWith('❌'))
console.log(`\n=== ${res.length}개 중 실패 ${fails.length}개 ===`)
process.exit(fails.length ? 1 : 0)
