"use client"
// 🧩 카트 조각 퍼즐 (공간 지각): 섞인 조각을 두 개씩 눌러 자리를 바꿔서 카트 그림 맞추기
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { KART_IMAGES, PUZZLE_SIZE, shuffle } from "@/lib/game/minigames"
import type { MiniGameProps } from "./types"

// 조각 하나: 전체 그림(도로 배경 + 카트)을 조각 크기만큼만 보여 줌
function Piece({ src, n, piece }: { src: string; n: number; piece: number }) {
  const r = Math.floor(piece / n), c = piece % n
  return (
    <div className="absolute" style={{ width: `${n * 100}%`, height: `${n * 100}%`, left: `${-c * 100}%`, top: `${-r * 100}%` }}>
      <img src="/assets/road-bg.png" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <img src={src} alt="" draggable={false} className="absolute inset-[8%] h-[84%] w-[84%] object-contain drop-shadow-lg" />
    </div>
  )
}

export function PuzzleGame({ stage, onDone, sfx }: MiniGameProps) {
  const n = PUZZLE_SIZE[stage - 1]
  const kart = useMemo(() => shuffle(KART_IMAGES)[0], [])
  // tiles[자리] = 그 자리에 놓인 조각 번호 (처음엔 섞여 있음, 이미 맞춰진 상태는 피함)
  const [tiles, setTiles] = useState<number[]>(() => {
    const solved = Array.from({ length: n * n }, (_, i) => i)
    let t = shuffle(solved)
    while (t.every((v, i) => v === i)) t = shuffle(solved)
    return t
  })
  const [pick, setPick] = useState<number | null>(null)
  const [swaps, setSwaps] = useState(0)
  const startRef = useRef(Date.now())
  const solved = tiles.every((v, i) => v === i)

  const tap = (pos: number) => {
    if (solved) return
    if (pick === null) {
      sfx.click()
      setPick(pos)
      return
    }
    if (pick === pos) {
      setPick(null)
      return
    }
    const t = [...tiles]
    ;[t[pick], t[pos]] = [t[pos], t[pick]]
    setTiles(t)
    setPick(null)
    setSwaps((s) => s + 1)
    if (t[pick] === pick || t[pos] === pos) sfx.right()
    else sfx.click()
  }

  useEffect(() => {
    if (!solved) return
    const ms = Date.now() - startRef.current
    const t = setTimeout(() => onDone({ cleared: true, ms, note: `${swaps}번 바꿔서 완성` }), 700)
    return () => clearTimeout(t)
  }, [solved, swaps, onDone])

  return (
    <div className="flex h-full flex-col items-center justify-center px-3">
      <div className="mb-3 flex items-center gap-3">
        <div className="relative h-16 w-16 overflow-hidden rounded-lg ring-2 ring-white/70">
          <Piece src={kart.src} n={1} piece={0} />
        </div>
        <p className="text-sm font-black leading-snug text-white">
          이 그림이 되도록<br />조각 두 개를 차례로 눌러 바꿔요 · {swaps}번
        </p>
      </div>
      <div data-testid="puzzle-board" className="grid aspect-square w-full max-w-[340px] gap-0.5 rounded-xl bg-white/80 p-0.5 shadow-lg" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {tiles.map((piece, pos) => (
          <button
            key={pos}
            type="button"
            data-pos={pos}
            data-piece={piece}
            onClick={() => tap(pos)}
            className={cn("relative aspect-square overflow-hidden rounded-sm", pick === pos && "z-10 ring-4 ring-yellow-300", solved && "rounded-none")}
          >
            <Piece src={kart.src} n={n} piece={piece} />
            {piece === pos && !solved && <span className="absolute right-0.5 top-0.5 text-[10px]">✅</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
