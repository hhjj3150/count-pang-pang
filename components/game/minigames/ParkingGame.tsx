"use client"
// 🅿️ 주차 순서 기억 (순서 기억): 카트들이 한 대씩 주차하는 걸 보고, 들어온 순서대로 누르기 (실수 1번까지 괜찮아요)
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { KART_IMAGES, PARKING_CARS, PARKING_SLOTS, shuffle } from "@/lib/game/minigames"
import type { MiniGameProps } from "./types"

const ENTER_MS = 1000 // 한 대가 들어오는 간격
const LIVES = 2

export function ParkingGame({ stage, onDone, sfx }: MiniGameProps) {
  const cars = PARKING_CARS[stage - 1]
  const slots = PARKING_SLOTS[stage - 1]
  // 들어오는 순서대로: { 카트, 주차 칸 }
  const order = useMemo(() => {
    const karts = shuffle(KART_IMAGES).slice(0, cars)
    const spots = shuffle(Array.from({ length: slots }, (_, i) => i)).slice(0, cars)
    return karts.map((k, i) => ({ ...k, slot: spots[i] }))
  }, [cars, slots])
  const [entered, setEntered] = useState(0) // 지금까지 들어온 카트 수
  const [phase, setPhase] = useState<"show" | "answer">("show")
  const [next, setNext] = useState(0) // 다음에 눌러야 할 순서
  const [lives, setLives] = useState(LIVES)
  const [shake, setShake] = useState<number | null>(null)
  const startRef = useRef(0)
  const doneRef = useRef(false)

  // 한 대씩 들어오기 → 다 들어오면 맞히기 시작
  useEffect(() => {
    if (phase !== "show") return
    if (entered < cars) {
      const t = setTimeout(() => {
        setEntered((e) => e + 1)
        sfx.click()
      }, entered === 0 ? 600 : ENTER_MS)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => {
      setPhase("answer")
      startRef.current = Date.now()
    }, 800)
    return () => clearTimeout(t)
  }, [entered, cars, phase, sfx])

  const finish = (cleared: boolean) => {
    if (doneRef.current) return
    doneRef.current = true
    const ms = Date.now() - startRef.current
    setTimeout(() => onDone({ cleared, ms, note: cleared ? `${cars}대 순서 모두 맞힘` : `${next}대까지 맞혔어요` }), 600)
  }

  const tap = (slot: number) => {
    if (phase !== "answer" || doneRef.current) return
    const idx = order.findIndex((o) => o.slot === slot)
    if (idx < 0 || idx < next) return // 빈 칸이거나 이미 맞힌 카트
    if (idx === next) {
      sfx.right()
      const n = next + 1
      setNext(n)
      if (n === cars) finish(true)
    } else {
      sfx.wrong()
      setShake(slot)
      setTimeout(() => setShake(null), 400)
      const l = lives - 1
      setLives(l)
      if (l <= 0) finish(false)
    }
  }

  const lastIn = phase === "show" && entered > 0 ? order[entered - 1].slot : null
  return (
    <div className="flex h-full flex-col items-center justify-center px-3">
      <p className="mb-1 text-base font-black text-white">
        {phase === "show" ? `🚗 카트가 들어와요… (${entered}/${cars})` : `들어온 순서대로 눌러요! (${next}/${cars})`}
      </p>
      <p className="mb-3 text-sm font-black text-white/80">{phase === "answer" ? `기회 ${"❤️".repeat(lives)}${"🤍".repeat(LIVES - lives)}` : "순서를 잘 기억하세요"}</p>
      <div data-testid="parking-lot" data-phase={phase} className="grid w-full max-w-[360px] gap-2 rounded-2xl bg-slate-700 p-3 shadow-inner" style={{ gridTemplateColumns: `repeat(${slots > 9 ? 4 : 3}, minmax(0, 1fr))` }}>
        {Array.from({ length: slots }, (_, s) => {
          const idx = order.findIndex((o) => o.slot === s)
          const car = idx >= 0 && (phase === "answer" || idx < entered) ? order[idx] : null
          const solved = idx >= 0 && idx < next
          return (
            <button
              key={s}
              type="button"
              data-slot={s}
              data-order={idx}
              onClick={() => tap(s)}
              className={cn(
                "relative aspect-square rounded-lg border-2 border-dashed border-yellow-300/70 bg-slate-600",
                lastIn === s && "ring-4 ring-yellow-300",
                solved && "border-solid border-emerald-400 bg-emerald-700/60",
                shake === s && "animate-pulse bg-rose-500/70",
              )}
            >
              {car && <img src={car.src} alt={car.name} draggable={false} className={cn("absolute inset-1 h-[calc(100%-0.5rem)] w-[calc(100%-0.5rem)] object-contain", lastIn === s && "cpp-pop")} />}
              {solved && <span className="absolute left-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-emerald-400 text-xs font-black text-white shadow">{idx + 1}</span>}
              <span className="absolute bottom-0.5 right-1 text-[10px] font-black text-yellow-200/70">P{s + 1}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
