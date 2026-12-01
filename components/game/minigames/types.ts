// 🧠 두뇌 놀이터 미니게임 공통 약속
export interface MiniResult {
  cleared: boolean // 단계를 통과했는지
  ms: number // 걸린 시간 (통과했을 때)
  note?: string // 결과 화면에 보여 줄 한 줄 (예: "12번 만에 성공")
}
export interface MiniGameProps {
  stage: number // 1부터
  onDone: (r: MiniResult) => void
  sfx: { click: () => void; right: () => void; wrong: () => void }
}
