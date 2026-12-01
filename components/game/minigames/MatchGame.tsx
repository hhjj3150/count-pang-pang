"use client"
// 🃏 카드 짝 맞추기 (기억력): 뒤집힌 카트 카드 두 장씩 뒤집어 같은 카트 찾기
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { KART_IMAGES, MATCH_COLS, MATCH_PAIRS, shuffle } from "@/lib/game/minigames"
import type { MiniGameProps } from "./types"

export function MatchGame({ stage, onDone, sfx }: MiniGameProps) {
  const pairs = MATCH_PAIRS[stage - 1]
  const cols = MATCH_COLS[stage - 1]
  const deck = useMemo(() => {
    const karts = shuffle(KART_IMAGES).slice(0, pairs)
    return shuffle([...karts, ...karts].map((k, i) => ({ key: i, ...k })))
  }, [pairs])
  const [open, setOpen] = useState<number[]>([]) // 지금 뒤집힌 카드 (최대 2장)
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [moves, setMoves] = useState(0)
  const startRef = useRef(Date.now())
  const busy = open.length === 2

  const flip = (i: number) => {
    if (busy || open.includes(i) || matched.has(deck[i].id)) return
    sfx.click()
    const next = [...open, i]
    setOpen(next)
    if (next.length < 2) return
    setMoves((m) => m + 1)
    const [a, b] = next
    if (deck[a].id === deck[b].id) {
      setTimeout(() => {
        sfx.right()
        setMatched((s) => new Set(s).add(deck[a].id))
        setOpen([])
      }, 350)
    } else {
      setTimeout(() => {
        sfx.wrong()
        setOpen([])
      }, 800)
    }
  }

  useEffect(() => {
    if (matched.size === pairs) {
      const ms = Date.now() - startRef.current
      const t = setTimeout(() => onDone({ cleared: true, ms, note: `${moves}번 만에 성공` }), 500)
      return () => clearTimeout(t)
    }
  }, [matched, pairs, moves, onDone])

  return (
    <div className="flex h-full flex-col items-center justify-center px-3">
      <p className="mb-3 text-sm font-black text-white/90">
        찾은 짝 {matched.size}/{pairs} · 뒤집은 횟수 {moves}
      </p>
      <div data-testid="match-board" className="grid w-full max-w-[380px] gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {deck.map((c, i) => {
          const shown = open.includes(i) || matched.has(c.id)
          return (
            <button
              key={c.key}
              type="button"
              data-card={c.id}
              data-shown={shown ? "1" : "0"}
              onClick={() => flip(i)}
              className={cn(
                "relative aspect-[3/4] rounded-xl shadow-md ring-2 transition-transform duration-200 active:scale-95",
                shown ? "bg-white ring-amber-300" : "bg-gradient-to-br from-sky-400 to-indigo-500 ring-white/60",
                matched.has(c.id) && "opacity-60 ring-emerald-400",
              )}
            >
              {shown ? (
                <img src={c.src} alt={c.name} className="absolute inset-1 h-[calc(100%-0.5rem)] w-[calc(100%-0.5rem)] object-contain" draggable={false} />
              ) : (
                <span className="absolute inset-0 grid place-items-center text-2xl">🚗</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
