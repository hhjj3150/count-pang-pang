"use client"
// 📊 두뇌 놀이터 내 기록: 게임마다 단계별 최고 기록 · 최근 기록 · 성공/도전 · 최근 5번 변화
import { cn } from "@/lib/utils"
import { MINIGAMES, MINI_RECENT, type MiniBest, type MiniId, fmtSec } from "@/lib/game/minigames"

// 최근 기록 막대 (짧을수록 빠름 → 막대를 거꾸로: 빠를수록 높게)
function Trend({ recent }: { recent: { ms: number }[] }) {
  if (recent.length === 0) return <span className="text-[10px] text-zinc-300">-</span>
  const max = Math.max(...recent.map((r) => r.ms)), min = Math.min(...recent.map((r) => r.ms))
  return (
    <span className="flex h-6 items-end gap-0.5" aria-label={`최근 ${recent.length}번 기록`}>
      {recent.map((r, i) => {
        const h = max === min ? 70 : 30 + (70 * (max - r.ms)) / (max - min)
        return <span key={i} className={cn("w-1.5 rounded-sm", i === recent.length - 1 ? "bg-indigo-500" : "bg-indigo-200")} style={{ height: `${h}%` }} />
      })}
    </span>
  )
}

export function MiniRecords({ best, onPlay }: { best: MiniBest; onPlay: (id: MiniId) => void }) {
  return (
    <div data-testid="mini-records" className="space-y-3 px-4">
      <p className="rounded-2xl bg-white/15 px-3 py-2 text-center text-xs font-bold leading-relaxed text-white">
        기록은 <b>빠를수록</b> 좋아요. 막대는 최근 {MINI_RECENT}번 성공 기록이에요 (높을수록 빨랐어요, 진한 막대가 가장 최근).
      </p>
      {MINIGAMES.map((g) => {
        const b = best[g.id]
        const tries = Object.values(b?.stats ?? {}).reduce((a, s) => a + s.tries, 0)
        return (
          <div key={g.id} data-records={g.id} className="rounded-2xl bg-white p-3 shadow">
            <div className="flex items-center justify-between">
              <p className="text-base font-black text-zinc-800">{g.icon} {g.name} <span className="text-xs font-bold text-violet-500">{g.skill}</span></p>
              <button type="button" onClick={() => onPlay(g.id)} className="rounded-full bg-indigo-500 px-3 py-1 text-xs font-black text-white active:scale-95">하러 가기</button>
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-zinc-400">⭐ {b?.cleared ?? 0}/{g.stages}단계 통과 · 모두 {tries}번 도전</p>
            <table className="mt-2 w-full text-center text-[12px]">
              <thead>
                <tr className="text-[10px] font-black text-zinc-400">
                  <th className="py-1 text-left">단계</th><th>최고</th><th>최근</th><th>성공/도전</th><th>최근 변화</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: g.stages }, (_, i) => i + 1).map((st) => {
                  const s = b?.stats?.[st]
                  const bestMs = b?.best[st]
                  const locked = st > (b?.cleared ?? 0) + 1
                  return (
                    <tr key={st} data-stage-row={st} className={cn("border-t border-zinc-100 font-bold", locked ? "text-zinc-300" : "text-zinc-700")}>
                      <td className="py-1.5 text-left font-black">{locked ? "🔒" : st <= (b?.cleared ?? 0) ? "⭐" : "▶"} {st}</td>
                      <td className="font-black text-indigo-600">{bestMs ? fmtSec(bestMs) : "-"}</td>
                      <td>{s?.last ? fmtSec(s.last) : "-"}</td>
                      <td>{s ? `${s.clears}/${s.tries}` : "-"}</td>
                      <td><span className="inline-flex justify-center"><Trend recent={s?.recent ?? []} /></span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}
