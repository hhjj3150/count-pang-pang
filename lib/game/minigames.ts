// 🧠 팡팡 두뇌 놀이터: 카운터 팡팡 안의 작은 두뇌 게임 4종 (사용자 결정)
//  - 카드 짝 맞추기(기억력) · 주차 순서 기억(순서 기억) · 카트 조각 퍼즐(공간 지각) · 카트 미로 탈출(계획력)
//  - 한 판 200P (무료 판 없음), 부모님이 하루 최대 판수를 정할 수 있음
//  - 결과로 포인트를 돌려주지 않음 (내기처럼 보이지 않게). 보상은 단계 열기·최고 기록
//  - 운으로 정해지는 게임(룰렛·뽑기 등)은 넣지 않음
import { KARTS } from "./items"
import { lightImg } from "./utils"

export type MiniId = "match" | "parking" | "puzzle" | "maze"
export const MINI_COST = 200 // 한 판 비용 (P)
export const MINI_FREE_PER_DAY = 0 // 하루 무료 판수 (사용자 결정: 무료 없이 한 판 200P)

export const MINIGAMES: { id: MiniId; name: string; icon: string; skill: string; desc: string; stages: number }[] = [
  { id: "match", name: "카드 짝 맞추기", icon: "🃏", skill: "기억력", desc: "뒤집힌 카트 카드의 짝을 모두 찾아요", stages: 5 },
  { id: "parking", name: "주차 순서 기억", icon: "🅿️", skill: "순서 기억", desc: "카트들이 주차한 순서대로 눌러요", stages: 6 },
  { id: "puzzle", name: "카트 조각 퍼즐", icon: "🧩", skill: "공간 지각", desc: "섞인 조각을 바꿔서 카트 그림을 맞춰요", stages: 4 },
  { id: "maze", name: "쇠공 미로 탈출", icon: "🌀", skill: "조절력·계획력", desc: "휴대폰을 기울여 쇠공을 깃발까지 굴려요. 구멍 조심!", stages: 5 },
]

// 단계별 설정 (사용자 결정: 처음 만든 2단계를 1단계로 올리고, 맨 위에 더 어려운 단계를 하나씩 추가 — 저장 ver6에서 기록도 한 단계씩 옮김)
export const MATCH_PAIRS = [4, 6, 8, 10, 12] // 카드 짝 수
export const MATCH_COLS = [4, 4, 4, 5, 6] // 한 줄 카드 수
export const PARKING_CARS = [4, 5, 6, 7, 8, 9] // 주차하는 카트 수
export const PARKING_SLOTS = [6, 8, 8, 9, 9, 12] // 주차 칸 수
export const PUZZLE_SIZE = [3, 3, 4, 5] // 가로·세로 조각 수 (3 → 9조각)
export const MAZE_SIZE = [6, 7, 8, 10, 12] // 미로 가로·세로 칸 수
export const MAZE_HOLES = [0, 2, 4, 6, 8] // 구멍 수 (빠지면 출발점으로)

// 🏞️ 배경: 본게임 배경 영상 13개를 나눠 씀 (게임마다 3개, 단계가 올라갈 때마다 바뀜 / 놀이터 첫 화면은 기본 배경)
export const MINI_HUB_BG = "가로수드라이브.mp4"
export const MINI_BACKGROUNDS: Record<MiniId, string[]> = {
  match: ["아이스크림과캔디.mp4", "벚꽃드라이브.mp4", "황금의나라.mp4"],
  parking: ["한밤의도심.mp4", "지하도시.mp4", "우주도시.mp4"],
  puzzle: ["해변의드라이브.mp4", "단풍길.mp4", "눈오는산속.mp4"],
  maze: ["사막의질주.mp4", "스핑크스로드.mp4", "화산과용암.mp4"],
}
export const miniBackground = (id: MiniId | null, stage: number) =>
  id ? MINI_BACKGROUNDS[id][(Math.max(1, stage) - 1) % MINI_BACKGROUNDS[id].length] : MINI_HUB_BG

// 카트 그림 (놀이터용)
export const KART_IMAGES = KARTS.filter((k) => k.file).map((k) => ({ id: k.id, name: k.name, src: lightImg("karts", k.file as string, "sm") }))

// 하루 놀이 기록·최고 기록 (SaveData)
export interface MiniDay {
  date: string
  plays: number // 오늘 시작한 판 수
  free: number // 오늘 쓴 무료 판 수
}
// 단계별 기록 (📊 내 기록에서 스스로 확인)
export interface MiniStageStat {
  tries: number // 끝까지 한 판 수 (성공 + 실패, 중간에 그만둔 판은 빼고)
  clears: number // 성공한 판 수
  last: number | null // 가장 최근 성공 기록(ms)
  recent: { date: string; ms: number }[] // 최근 성공 기록 5개 (오래된 것 → 최근)
}
export const MINI_RECENT = 5
// cleared: 통과한 가장 높은 단계, best: 단계 → 최고 기록(ms), stats: 단계 → 도전·성공·최근 기록
export type MiniBest = Partial<Record<MiniId, { cleared: number; best: Record<number, number>; stats?: Record<number, MiniStageStat> }>>

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 한 판이 끝났을 때 기록 (성공하면 최고 기록·최근 기록 갱신, 실패해도 도전 횟수는 올라감)
export function recordMini(
  best: MiniBest, id: MiniId, stage: number, ms: number, cleared = true, date = "",
): { best: MiniBest; isNew: boolean; prev: number | null } {
  const cur = best[id] ?? { cleared: 0, best: {} }
  const prev = cur.best[stage] ?? null
  const isNew = cleared && (prev === null || ms < prev)
  const st: MiniStageStat = cur.stats?.[stage] ?? { tries: 0, clears: 0, last: null, recent: [] }
  const stat: MiniStageStat = {
    tries: st.tries + 1,
    clears: st.clears + (cleared ? 1 : 0),
    last: cleared ? ms : st.last,
    recent: cleared ? [...st.recent, { date, ms }].slice(-MINI_RECENT) : st.recent,
  }
  return {
    best: {
      ...best,
      [id]: {
        cleared: cleared ? Math.max(cur.cleared, stage) : cur.cleared,
        best: isNew ? { ...cur.best, [stage]: ms } : cur.best,
        stats: { ...(cur.stats ?? {}), [stage]: stat },
      },
    },
    isNew,
    prev,
  }
}

// 오늘 한 판 할 수 있는지 (부모님 하루 제한 → 무료 → 포인트 순)
export function miniGate(day: MiniDay, points: number, limit: number | null): { ok: boolean; free: boolean; reason?: string } {
  if (limit !== null && day.plays >= limit) return { ok: false, free: false, reason: `오늘은 여기까지! 부모님이 정한 하루 ${limit}판을 다 했어요 😊` }
  if (day.free < MINI_FREE_PER_DAY) return { ok: true, free: true }
  if (points < MINI_COST) return { ok: false, free: false, reason: `포인트가 부족해요 (한 판 ${MINI_COST}P) · 공부 게임으로 포인트를 모아 오세요! 🚗` }
  return { ok: true, free: false }
}

// 🌀 미로 만들기: 칸마다 [위, 오른쪽, 아래, 왼쪽] 벽이 있는지. 모든 칸이 이어진 '정답 길이 하나뿐인' 미로
export type MazeCell = [boolean, boolean, boolean, boolean]
export function makeMaze(n: number, rnd: () => number = Math.random): MazeCell[][] {
  const cells: MazeCell[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => [true, true, true, true] as MazeCell))
  const seen = Array.from({ length: n }, () => Array(n).fill(false))
  const dirs = [
    [-1, 0, 0, 2], // 위: 내 0번 벽, 이웃 2번 벽
    [0, 1, 1, 3], // 오른쪽
    [1, 0, 2, 0], // 아래
    [0, -1, 3, 1], // 왼쪽
  ] as const
  const stack: [number, number][] = [[0, 0]]
  seen[0][0] = true
  while (stack.length) {
    const [r, c] = stack[stack.length - 1]
    const next = shuffle([...dirs], rnd).find(([dr, dc]) => {
      const nr = r + dr, nc = c + dc
      return nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr][nc]
    })
    if (!next) {
      stack.pop()
      continue
    }
    const [dr, dc, w, nw] = next
    const nr = r + dr, nc = c + dc
    cells[r][c][w] = false
    cells[nr][nc][nw] = false
    seen[nr][nc] = true
    stack.push([nr, nc])
  }
  return cells
}
// 두 칸 사이가 열려 있는지 (이웃 칸끼리만)
export function canMove(maze: MazeCell[][], from: [number, number], to: [number, number]): boolean {
  const [r, c] = from, [nr, nc] = to
  const n = maze.length
  if (nr < 0 || nc < 0 || nr >= n || nc >= n) return false
  if (nr === r - 1 && nc === c) return !maze[r][c][0]
  if (nr === r && nc === c + 1) return !maze[r][c][1]
  if (nr === r + 1 && nc === c) return !maze[r][c][2]
  if (nr === r && nc === c - 1) return !maze[r][c][3]
  return false
}

// 🕳️ 구멍 자리: 정답 길이 아닌 칸 중에서 '정답 길 바로 옆(갈림길 입구)'을 먼저 골라요 (너무 빨리 굴리면 빠지기 쉬운 곳)
export function solutionPath(maze: MazeCell[][]): [number, number][] {
  const n = maze.length
  const prev = new Map<string, string | null>([["0,0", null]])
  const q: [number, number][] = [[0, 0]]
  while (q.length) {
    const [r, c] = q.shift() as [number, number]
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const to: [number, number] = [r + dr, c + dc]
      const key = to.join(",")
      if (!prev.has(key) && canMove(maze, [r, c], to)) {
        prev.set(key, `${r},${c}`)
        q.push(to)
      }
    }
  }
  const path: [number, number][] = []
  let cur: string | null | undefined = `${n - 1},${n - 1}`
  while (cur) {
    path.unshift(cur.split(",").map(Number) as [number, number])
    cur = prev.get(cur)
  }
  return path
}
export function placeHoles(maze: MazeCell[][], count: number, rnd: () => number = Math.random): [number, number][] {
  if (count <= 0) return []
  const n = maze.length
  const onPath = new Set(solutionPath(maze).map((p) => p.join(",")))
  const near: [number, number][] = [], far: [number, number][] = []
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (onPath.has(`${r},${c}`)) continue
      const nextToPath = [[-1, 0], [0, 1], [1, 0], [0, -1]].some(([dr, dc]) => onPath.has(`${r + dr},${c + dc}`) && canMove(maze, [r, c], [r + dr, c + dc]))
      ;(nextToPath ? near : far).push([r, c])
    }
  return [...shuffle(near, rnd), ...shuffle(far, rnd)].slice(0, count)
}
// 벽 선분 목록 (칸 크기 1 기준 좌표, 쇠공이 부딪히는 선)
export function mazeWalls(maze: MazeCell[][]): [number, number, number, number][] {
  const n = maze.length
  const walls: [number, number, number, number][] = []
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const w = maze[r][c]
      if (w[0]) walls.push([c, r, c + 1, r])
      if (w[3]) walls.push([c, r, c, r + 1])
      if (c === n - 1 && w[1]) walls.push([c + 1, r, c + 1, r + 1])
      if (r === n - 1 && w[2]) walls.push([c, r + 1, c + 1, r + 1])
    }
  return walls
}

export const fmtSec = (ms: number) => `${(ms / 1000).toFixed(1)}초`
