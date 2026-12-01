"use client"
// 🧠 팡팡 두뇌 놀이터: 미니게임 고르기 → 단계 고르기 → 놀이 → 결과
import { useCallback, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { MINIGAMES, MINI_COST, type MiniBest, type MiniId, fmtSec, miniBackground } from "@/lib/game/minigames"
import { MatchGame } from "./MatchGame"
import { MiniRecords } from "./MiniRecords"
import { MazeGame } from "./MazeGame"
import { ParkingGame } from "./ParkingGame"
import { PuzzleGame } from "./PuzzleGame"
import type { MiniResult } from "./types"

const GAMES = { match: MatchGame, parking: ParkingGame, puzzle: PuzzleGame, maze: MazeGame }

export function Playground({
  best,
  freeLeft,
  player,
  playsLeft,
  onStart,
  onFinish,
  onClose,
  sfxClick,
  sfxRight,
  sfxWrong,
}: {
  best: MiniBest
  freeLeft: number // 오늘 남은 무료 판 (지금은 무료 판 없음 → 0)
  player: { badge: string; badgeStyle: string; nickname: string; points: number } // 로비처럼 띠·닉네임·포인트
  playsLeft: number | null // 부모님 제한으로 오늘 남은 판 (제한 없으면 null)
  onStart: (id: MiniId, stage: number) => boolean // 비용을 내고 시작 (안 되면 false, 안내는 바깥에서)
  onFinish: (id: MiniId, stage: number, r: MiniResult) => { isNew: boolean; prev: number | null }
  onClose: () => void
  sfxClick: () => void
  sfxRight: () => void
  sfxWrong: () => void
}) {
  const [game, setGame] = useState<MiniId | null>(null)
  const [stage, setStage] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [round, setRound] = useState(0) // 다시 하기마다 새 판
  const [showRecords, setShowRecords] = useState(false) // 📊 내 기록
  const [result, setResult] = useState<(MiniResult & { isNew: boolean; prev: number | null }) | null>(null)
  const sfx = useMemo(() => ({ click: sfxClick, right: sfxRight, wrong: sfxWrong }), [sfxClick, sfxRight, sfxWrong])
  const info = MINIGAMES.find((g) => g.id === game)
  const cleared = game ? best[game]?.cleared ?? 0 : 0

  const start = (st: number) => {
    if (!game || !onStart(game, st)) return
    setStage(st)
    setResult(null)
    setRound((r) => r + 1)
    setPlaying(true)
  }
  const done = useCallback(
    (r: MiniResult) => {
      if (!game) return
      const rec = onFinish(game, stage, r)
      setResult({ ...r, ...rec })
      setPlaying(false)
    },
    [game, stage, onFinish],
  )

  // 🏞️ 배경 영상: 놀이 중·결과는 그 단계 배경, 단계 고르기는 통과한 다음 단계 배경, 첫 화면은 기본 배경
  const bg = miniBackground(game, playing || result ? stage : Math.min(cleared + 1, info?.stages ?? 1))
  const costText = freeLeft > 0 ? `오늘 무료 ${freeLeft}판 남음` : `한 판 ${MINI_COST}P`
  const Game = game ? GAMES[game] : null

  return (
    <div data-testid="playground" data-bg={bg} className="fixed inset-0 z-[75] flex justify-center overflow-hidden bg-indigo-700">
      <video key={bg} autoPlay loop muted playsInline aria-hidden className="pointer-events-none absolute inset-0 h-full w-full scale-[1.05] object-cover">
        <source src={`/assets/mp4/${bg}`} type="video/mp4" />
      </video>
      {/* 글씨와 게임판이 잘 보이게 살짝 어둡게 */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-indigo-950/60 via-indigo-950/35 to-indigo-950/60" aria-hidden />
      <div className="relative flex h-full w-full max-w-[440px] flex-col">
        {/* 위쪽 줄 */}
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <button
            type="button"
            onClick={() => {
              sfxClick()
              if (playing || result) { setPlaying(false); setResult(null) }
              else if (game) setGame(null)
              else if (showRecords) setShowRecords(false)
              else onClose()
            }}
            className="rounded-full bg-white/20 px-3 py-1.5 text-sm font-black text-white active:scale-95"
          >
            ← {playing ? "그만하기" : game || showRecords ? "놀이터" : "로비"}
          </button>
          <p className="text-lg font-black text-white">{info ? `${info.icon} ${info.name}` : showRecords ? "📊 내 기록" : "🧠 팡팡 두뇌 놀이터"}</p>
          <span className="w-16" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pb-6 cpp-no-scrollbar">
          {/* 놀이 중 */}
          {playing && Game && (
            <div className="h-full">
              <p className="mb-2 text-center text-xs font-black text-white/70">{stage}단계</p>
              <Game key={round} stage={stage} onDone={done} sfx={sfx} />
            </div>
          )}

          {/* 결과 */}
          {!playing && result && info && (
            <div data-testid="mini-result" className="mx-4 mt-6 rounded-3xl bg-white p-6 text-center shadow-2xl cpp-pop">
              <p className="text-5xl">{result.cleared ? "🎉" : "😅"}</p>
              <h2 className="mt-2 text-2xl font-black text-zinc-900">{result.cleared ? `${stage}단계 성공!` : "아쉬워요!"}</h2>
              {result.note && <p className="mt-1 text-sm font-bold text-zinc-500">{result.note}</p>}
              {result.cleared && (
                <p className="mt-3 text-lg font-black text-indigo-600">
                  ⏱ {fmtSec(result.ms)} {result.isNew ? <span className="text-rose-500">· 최고 기록!</span> : result.prev !== null && <span className="text-sm text-zinc-400">(최고 {fmtSec(result.prev)})</span>}
                </p>
              )}
              <p className="mt-3 text-xs font-bold text-zinc-400">{costText}{playsLeft !== null ? ` · 오늘 ${playsLeft}판 더 할 수 있어요` : ""}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => start(stage)} className="rounded-2xl bg-slate-100 py-3 font-black text-slate-700">다시 하기</button>
                {result.cleared && stage < info.stages ? (
                  <button type="button" onClick={() => start(stage + 1)} className="rounded-2xl bg-indigo-500 py-3 font-black text-white">다음 단계 ▶</button>
                ) : (
                  <button type="button" onClick={() => { sfxClick(); setResult(null) }} className="rounded-2xl bg-indigo-500 py-3 font-black text-white">단계 고르기</button>
                )}
              </div>
            </div>
          )}

          {/* 단계 고르기 */}
          {!playing && !result && info && (
            <div className="px-4">
              <div className="rounded-2xl bg-white/15 p-4 text-white">
                <p className="text-sm font-black">🧠 {info.skill} · {info.desc}</p>
                <p className="mt-1 text-xs font-bold text-white/80">{costText}{playsLeft !== null ? ` · 오늘 ${playsLeft}판 더 할 수 있어요` : ""}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {Array.from({ length: info.stages }, (_, i) => i + 1).map((st) => {
                  const locked = st > cleared + 1
                  const rec = game ? best[game]?.best[st] : undefined
                  return (
                    <button
                      key={st}
                      type="button"
                      data-stage={st}
                      disabled={locked}
                      onClick={() => start(st)}
                      className={cn("rounded-2xl p-3 text-center shadow active:scale-95", locked ? "bg-white/20 text-white/50" : "bg-white text-indigo-700")}
                    >
                      <p className="text-lg font-black">{locked ? "🔒" : st <= cleared ? "⭐" : "▶"} {st}단계</p>
                      <p className="mt-0.5 text-[11px] font-bold text-zinc-400">{rec ? `최고 ${fmtSec(rec)}` : locked ? "앞 단계를 통과해요" : "도전!"}</p>
                      {!locked && (best[info.id]?.stats?.[st]?.tries ?? 0) > 0 && <p className="text-[10px] font-bold text-zinc-300">도전 {best[info.id]?.stats?.[st]?.tries}번</p>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* 📊 내 기록 */}
          {!playing && !result && !info && showRecords && (
            <MiniRecords best={best} onPlay={(id) => { sfxClick(); setShowRecords(false); setGame(id) }} />
          )}

          {/* 게임 고르기 */}
          {!playing && !result && !info && !showRecords && (
            <div className="px-4">
              {/* 로비처럼 내 띠·닉네임·포인트 */}
              <div data-testid="playground-player" className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-lg">
                <div className="min-w-0">
                  <span className={`inline-block rounded-md px-2 py-1 text-sm font-black ${player.badgeStyle}`}>{player.badge}</span>
                  <p className="mt-1 truncate text-xl font-black text-zinc-900">{player.nickname} 님</p>
                </div>
                <p className="flex-none text-3xl font-black text-blue-700">🪙 {player.points.toLocaleString()}P</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {MINIGAMES.map((g) => {
                  const c = best[g.id]?.cleared ?? 0
                  return (
                    <button
                      key={g.id}
                      type="button"
                      data-game={g.id}
                      onClick={() => { sfxClick(); setGame(g.id) }}
                      className="rounded-3xl bg-white p-4 text-left shadow-lg active:scale-95"
                    >
                      <p className="text-4xl">{g.icon}</p>
                      <p className="mt-2 text-base font-black text-zinc-800">{g.name}</p>
                      <p className="text-xs font-bold text-violet-500">{g.skill}</p>
                      <p className="mt-1 text-[11px] font-bold text-zinc-400">{c > 0 ? `⭐ ${c}/${g.stages}단계 통과` : "아직 안 해 봤어요"}</p>
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                data-testid="mini-records-button"
                onClick={() => { sfxClick(); setShowRecords(true) }}
                className="mt-4 flex w-full items-center justify-between rounded-2xl bg-white/90 px-4 py-3 text-left shadow active:scale-[0.98]"
              >
                <span>
                  <span className="block text-base font-black text-indigo-700">📊 내 기록 보기</span>
                  <span className="block text-xs font-bold text-zinc-500">게임마다 단계별 최고 기록·도전 횟수·최근 기록</span>
                </span>
                <span className="text-xl text-indigo-400">›</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
