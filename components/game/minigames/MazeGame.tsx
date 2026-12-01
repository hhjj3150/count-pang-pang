"use client"
// 🌀 카트 미로 탈출 (계획력): 손가락으로 길을 그리거나 화살표를 눌러 카트를 깃발까지 데려가기
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { KART_IMAGES, MAZE_SIZE, canMove, makeMaze, shuffle } from "@/lib/game/minigames"
import type { MiniGameProps } from "./types"

type Pos = [number, number]

export function MazeGame({ stage, onDone, sfx }: MiniGameProps) {
  const n = MAZE_SIZE[stage - 1]
  const maze = useMemo(() => makeMaze(n), [n])
  const kart = useMemo(() => shuffle(KART_IMAGES)[0], [])
  const [pos, setPos] = useState<Pos>([0, 0])
  const [trail, setTrail] = useState<Set<string>>(new Set(["0,0"]))
  const boardRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const startRef = useRef(Date.now())
  const posRef = useRef<Pos>([0, 0])
  const done = pos[0] === n - 1 && pos[1] === n - 1

  const stepTo = (to: Pos) => {
    if (done || !canMove(maze, posRef.current, to)) return false
    posRef.current = to
    setPos(to)
    setTrail((t) => new Set(t).add(`${to[0]},${to[1]}`))
    return true
  }
  // 손가락이 있는 칸 쪽으로 한 칸씩 (같은 줄이면 막히기 전까지 여러 칸)
  const moveToward = (r: number, c: number) => {
    let [pr, pc] = posRef.current
    for (let k = 0; k < n * 2; k++) {
      if (pr === r && pc === c) break
      const dr = Math.sign(r - pr), dc = Math.sign(c - pc)
      // 가로·세로 중 더 먼 쪽부터, 막히면 다른 쪽
      const tries: Pos[] = Math.abs(r - pr) >= Math.abs(c - pc) ? [[pr + dr, pc], [pr, pc + dc]] : [[pr, pc + dc], [pr + dr, pc]]
      const ok = tries.find((t) => (t[0] !== pr || t[1] !== pc) && canMove(maze, [pr, pc], t))
      if (!ok || !stepTo(ok)) break
      ;[pr, pc] = ok
    }
  }
  const cellAt = (x: number, y: number): Pos | null => {
    const b = boardRef.current?.getBoundingClientRect()
    if (!b) return null
    const c = Math.floor(((x - b.left) / b.width) * n), r = Math.floor(((y - b.top) / b.height) * n)
    return r >= 0 && c >= 0 && r < n && c < n ? [r, c] : null
  }

  useEffect(() => {
    if (!done) return
    sfx.right()
    const ms = Date.now() - startRef.current
    const t = setTimeout(() => onDone({ cleared: true, ms, note: `${trail.size}칸을 지나 탈출` }), 600)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  const arrow = (dr: number, dc: number) => {
    const [r, c] = posRef.current
    if (stepTo([r + dr, c + dc])) sfx.click()
    else sfx.wrong()
  }

  const wall = "2px solid #1e293b"
  return (
    <div className="flex h-full flex-col items-center justify-center px-3">
      <p className="mb-3 text-sm font-black text-white">손가락으로 길을 그리거나 화살표를 눌러 🏁까지 가요!</p>
      <div
        ref={boardRef}
        data-testid="maze-board"
        data-pos={`${pos[0]},${pos[1]}`}
        className="grid aspect-square w-full max-w-[340px] touch-none select-none rounded-lg bg-amber-50 shadow-lg"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, border: wall }}
        onPointerDown={(e) => {
          dragging.current = true
          ;(e.target as Element).releasePointerCapture?.(e.pointerId)
          const cell = cellAt(e.clientX, e.clientY)
          if (cell) moveToward(cell[0], cell[1])
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return
          const cell = cellAt(e.clientX, e.clientY)
          if (cell) moveToward(cell[0], cell[1])
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerLeave={() => (dragging.current = false)}
      >
        {maze.map((row, r) =>
          row.map((w, c) => {
            const here = pos[0] === r && pos[1] === c
            return (
              <div
                key={`${r}-${c}`}
                data-cell={`${r},${c}`}
                data-w={w.map((x) => (x ? 1 : 0)).join("")}
                className={cn("relative", trail.has(`${r},${c}`) && "bg-sky-200/70")}
                style={{ borderTop: w[0] && r > 0 ? wall : undefined, borderRight: w[1] && c < n - 1 ? wall : undefined, borderBottom: w[2] && r < n - 1 ? wall : undefined, borderLeft: w[3] && c > 0 ? wall : undefined }}
              >
                {r === n - 1 && c === n - 1 && <span className="absolute inset-0 grid place-items-center" style={{ fontSize: `${Math.max(12, 200 / n)}px` }}>🏁</span>}
                {here && <img src={kart.src} alt="내 카트" draggable={false} className="pointer-events-none absolute inset-0 z-10 h-full w-full scale-110 object-contain" />}
              </div>
            )
          }),
        )}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <span />
        <button type="button" aria-label="위" onClick={() => arrow(-1, 0)} className="h-12 w-12 rounded-xl bg-white text-xl font-black shadow active:scale-90">⬆️</button>
        <span />
        <button type="button" aria-label="왼쪽" onClick={() => arrow(0, -1)} className="h-12 w-12 rounded-xl bg-white text-xl font-black shadow active:scale-90">⬅️</button>
        <button type="button" aria-label="아래" onClick={() => arrow(1, 0)} className="h-12 w-12 rounded-xl bg-white text-xl font-black shadow active:scale-90">⬇️</button>
        <button type="button" aria-label="오른쪽" onClick={() => arrow(0, 1)} className="h-12 w-12 rounded-xl bg-white text-xl font-black shadow active:scale-90">➡️</button>
      </div>
    </div>
  )
}
