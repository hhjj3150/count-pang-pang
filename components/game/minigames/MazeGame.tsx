"use client"
// 🌀 쇠공 미로 탈출 (조절력·계획력): 휴대폰을 기울여 쇠공을 🏁까지 굴리기. 구멍에 빠지면 출발점으로!
//  - 기울기 센서(DeviceOrientation)를 쓰고, 시작할 때 휴대폰 자세를 '기준(평평)'으로 잡아요
//  - 아이폰은 시작 버튼을 누를 때 '동작 및 방향' 접근 허용을 물어봐요
//  - 센서가 없거나 허용하지 않으면: 화면을 손가락으로 끌어서 기울이기 (PC는 방향키도 됨)
import { useEffect, useMemo, useRef, useState } from "react"
import { MAZE_HOLES, MAZE_SIZE, makeMaze, mazeWalls, placeHoles } from "@/lib/game/minigames"
import type { MiniGameProps } from "./types"

// 🎛️ 감도 (휴대폰에서 해 보고 조절): 45° 기울였을 때 가속도(칸/초²), 최고 속도, 마찰, 튕김
const TILT_ACCEL = 9
const FULL_TILT_DEG = 45
const MAX_SPEED = 5
const FRICTION = 1.6 // 1초에 속도가 줄어드는 정도
const BOUNCE = 0.35
const BALL_R = 0.27 // 쇠공 반지름 (칸 크기 1 기준)
const HOLE_R = 0.3 // 이 안으로 공 중심이 들어오면 빠짐
const GOAL_R = 0.32

type Mode = "sensor" | "touch"

export function MazeGame({ stage, onDone, sfx }: MiniGameProps) {
  const n = MAZE_SIZE[stage - 1]
  const maze = useMemo(() => makeMaze(n), [n])
  const walls = useMemo(() => mazeWalls(maze), [maze])
  const holes = useMemo(() => placeHoles(maze, MAZE_HOLES[stage - 1]), [maze, stage])
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState<Mode>("sensor")
  const [falls, setFalls] = useState(0)
  const [noSensor, setNoSensor] = useState(false) // 기울기 값이 안 와서 손가락 모드로 바뀌었음
  const [falling, setFalling] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const boardRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: 0.5, y: 0.5 })
  const vel = useRef({ x: 0, y: 0 })
  const tilt = useRef({ x: 0, y: 0 }) // -1 ~ 1
  const baseG = useRef<{ x: number; y: number } | null>(null) // 시작 자세의 중력 방향 (평평한 기준)
  const gotSensor = useRef(false)
  const keys = useRef({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const pausedUntil = useRef(0)
  const doneRef = useRef(false)
  const startAt = useRef(0)
  const fallsRef = useRef(0)
  const lastTick = useRef(0)

  // 쇠공 그리기 (매 프레임 직접 옮김)
  const draw = () => {
    const b = ballRef.current
    if (b) b.style.transform = `translate(${(pos.current.x / n) * 100 * (n / (2 * BALL_R))}%, ${(pos.current.y / n) * 100 * (n / (2 * BALL_R))}%) translate(-50%, -50%)`
    const board = boardRef.current
    if (board) board.dataset.ball = `${pos.current.x.toFixed(3)},${pos.current.y.toFixed(3)}`
  }

  // 기울기 센서 → '중력 방향'으로 바꿔서 씀 (휴대폰을 세워 들어도 각도 값이 튀지 않게)
  //  1순위: 가속도 센서의 중력 값(devicemotion) — 휴대폰을 어떻게 들어도 '진짜 아래쪽'을 알 수 있음
  //  2순위: 각도 값(deviceorientation)을 중력 방향으로 계산 — 가속도 센서가 없는 휴대폰
  //  - 시작할 때의 중력 방향을 '평평한 기준'으로 잡고, 거기서 기운 만큼 공이 굴러감
  //  - 화면이 가로로 돌아가 있으면 방향을 돌려서 맞춤, 떨리는 값은 부드럽게
  //  - 안드로이드와 아이폰은 가속도 값의 +/- 가 반대라서 처음 값으로 알아서 맞춤
  useEffect(() => {
    if (!started || mode !== "sensor") return
    gotSensor.current = false
    let lastMotion = 0
    let sign: number | null = null // 가속도 값 방향 (안드로이드 +1, 아이폰 -1)
    const clamp1 = (v: number) => Math.max(-1, Math.min(1, v))
    const FULL = Math.sin((FULL_TILT_DEG * Math.PI) / 180) // 이만큼 기울면 최대
    // 휴대폰 기준 중력 방향(dx: 오른쪽 +, dy: 위쪽 +) → 화면 기준(x: 오른쪽, y: 아래쪽)
    const applyGravity = (dx: number, dy: number) => {
      gotSensor.current = true
      const angle = (typeof screen !== "undefined" && screen.orientation ? screen.orientation.angle : Number((window as unknown as { orientation?: number }).orientation ?? 0)) || 0
      let x = dx, y = -dy
      // 화면이 90°(휴대폰 위쪽이 왼쪽으로) 돌아가 있으면: 화면 오른쪽 = 휴대폰 아래쪽, 화면 아래쪽 = 휴대폰 왼쪽
      if (angle === 90) [x, y] = [y, -x]
      else if (angle === 270 || angle === -90) [x, y] = [-y, x]
      else if (angle === 180) [x, y] = [-x, -y]
      if (!baseG.current) baseG.current = { x, y }
      const tx = clamp1((x - baseG.current.x) / FULL), ty = clamp1((y - baseG.current.y) / FULL)
      const k = 0.35 // 부드럽게
      tilt.current = { x: tilt.current.x * (1 - k) + tx * k, y: tilt.current.y * (1 - k) + ty * k }
    }
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity
      if (!a || a.x === null || a.y === null || a.z === null) return
      const mag = Math.hypot(a.x, a.y, a.z)
      if (mag < 3) return
      if (sign === null) sign = a.z + a.y >= 0 ? 1 : -1
      lastMotion = performance.now()
      // 안드로이드는 '받치는 힘'(중력의 반대)을 줌 → 뒤집어서 중력 방향으로
      applyGravity((-sign * a.x) / mag, (-sign * a.y) / mag)
    }
    const onOri = (e: DeviceOrientationEvent) => {
      if (performance.now() - lastMotion < 400) return // 가속도 센서가 오고 있으면 그걸 씀
      if (e.beta === null || e.gamma === null || Number.isNaN(e.beta)) return
      const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180
      applyGravity(Math.cos(b) * Math.sin(g), -Math.sin(b))
    }
    window.addEventListener("devicemotion", onMotion)
    window.addEventListener("deviceorientation", onOri)
    // 1.5초 안에 센서 값이 안 오면 손가락 모드로 (이유를 화면에 보여 줌)
    const t = setTimeout(() => {
      if (!gotSensor.current) {
        setNoSensor(true)
        setMode("touch")
      }
    }, 1500)
    return () => {
      window.removeEventListener("devicemotion", onMotion)
      window.removeEventListener("deviceorientation", onOri)
      clearTimeout(t)
    }
  }, [started, mode])

  // PC: 방향키
  useEffect(() => {
    const k = (down: boolean) => (e: KeyboardEvent) => {
      const m: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      const d = m[e.key]
      if (!d) return
      e.preventDefault()
      if (d[0]) keys.current.x = down ? d[0] : 0
      if (d[1]) keys.current.y = down ? d[1] : 0
    }
    const kd = k(true), ku = k(false)
    window.addEventListener("keydown", kd)
    window.addEventListener("keyup", ku)
    return () => {
      window.removeEventListener("keydown", kd)
      window.removeEventListener("keyup", ku)
    }
  }, [])

  // 움직이기 (물리)
  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()
    const goal = { x: n - 0.5, y: n - 0.5 }
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (doneRef.current) return
      if (now - lastTick.current > 100) {
        lastTick.current = now
        setElapsed(now - startAt.current)
      }
      if (now < pausedUntil.current) return
      const tx = keys.current.x || tilt.current.x
      const ty = keys.current.y || tilt.current.y
      const v = vel.current, p = pos.current
      v.x += tx * TILT_ACCEL * dt
      v.y += ty * TILT_ACCEL * dt
      const f = Math.max(0, 1 - FRICTION * dt)
      v.x *= f
      v.y *= f
      const sp = Math.hypot(v.x, v.y)
      if (sp > MAX_SPEED) {
        v.x *= MAX_SPEED / sp
        v.y *= MAX_SPEED / sp
      }
      // 벽을 뚫지 않게 잘게 나눠 움직임
      const sub = Math.max(1, Math.ceil((Math.hypot(v.x, v.y) * dt) / 0.08))
      for (let i = 0; i < sub; i++) {
        p.x += (v.x * dt) / sub
        p.y += (v.y * dt) / sub
        for (const [x1, y1, x2, y2] of walls) {
          if (Math.abs(p.x - x1) > 1.5 && Math.abs(p.x - x2) > 1.5) continue
          if (Math.abs(p.y - y1) > 1.5 && Math.abs(p.y - y2) > 1.5) continue
          // 선분에서 가장 가까운 점
          const cx = Math.max(Math.min(x1, x2), Math.min(Math.max(x1, x2), p.x))
          const cy = Math.max(Math.min(y1, y2), Math.min(Math.max(y1, y2), p.y))
          const dx = p.x - cx, dy = p.y - cy
          const d = Math.hypot(dx, dy)
          if (d < BALL_R && d > 1e-6) {
            const nx = dx / d, ny = dy / d
            p.x = cx + nx * BALL_R
            p.y = cy + ny * BALL_R
            const vn = v.x * nx + v.y * ny
            if (vn < 0) {
              v.x -= (1 + BOUNCE) * vn * nx
              v.y -= (1 + BOUNCE) * vn * ny
            }
          }
        }
        p.x = Math.max(BALL_R, Math.min(n - BALL_R, p.x))
        p.y = Math.max(BALL_R, Math.min(n - BALL_R, p.y))
      }
      // 🏁 도착
      if (Math.hypot(p.x - goal.x, p.y - goal.y) < GOAL_R) {
        doneRef.current = true
        draw()
        sfx.right()
        const ms = now - startAt.current
        setTimeout(() => onDone({ cleared: true, ms, note: fallsRef.current ? `구멍에 ${fallsRef.current}번 빠지고 탈출` : "구멍에 한 번도 안 빠지고 탈출!" }), 500)
        return
      }
      // 🕳️ 구멍
      for (const [r, c] of holes) {
        if (Math.hypot(p.x - (c + 0.5), p.y - (r + 0.5)) < HOLE_R) {
          sfx.wrong()
          fallsRef.current += 1
          setFalls(fallsRef.current)
          setFalling(true)
          pausedUntil.current = now + 700
          setTimeout(() => {
            pos.current = { x: 0.5, y: 0.5 }
            vel.current = { x: 0, y: 0 }
            setFalling(false)
            draw()
          }, 650)
          break
        }
      }
      draw()
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started])

  useEffect(draw)

  // 아이폰: 동작·방향 접근 허용 요청 (버튼을 누를 때만 물어볼 수 있음)
  //  허용이 안 됐다고 나와도 일단 센서로 해 보고, 1.5초 안에 기울기 값이 안 오면 손가락 모드로 바뀜
  const askSensor = async () => {
    if (typeof window === "undefined") return
    type Perm = { requestPermission?: () => Promise<string> }
    const w = window as unknown as { DeviceMotionEvent?: Perm; DeviceOrientationEvent?: Perm }
    // 아이폰은 가속도·각도 두 가지를 따로 허용받아야 함
    for (const D of [w.DeviceMotionEvent, w.DeviceOrientationEvent]) {
      if (!D?.requestPermission) continue
      try {
        await D.requestPermission()
      } catch {
        /* 센서 값이 안 오면 손가락 모드로 바뀜 */
      }
    }
  }
  const start = async (want: Mode) => {
    sfx.click()
    if (want === "sensor") await askSensor()
    baseG.current = null
    tilt.current = { x: 0, y: 0 }
    setNoSensor(false)
    setMode(want)
    startAt.current = performance.now()
    setStarted(true)
  }
  // 게임 중에 바꾸기
  const switchMode = async () => {
    sfx.click()
    tilt.current = { x: 0, y: 0 }
    if (mode === "touch") {
      await askSensor()
      baseG.current = null
      setNoSensor(false)
      setMode("sensor")
    } else setMode("touch")
  }

  // 손가락 모드: 누른 곳에서 끄는 방향·거리만큼 기울이기
  const onDown = (e: React.PointerEvent) => {
    if (mode !== "touch" || !started) return
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const onMove = (e: React.PointerEvent) => {
    if (mode !== "touch" || !drag.current) return
    const k = 60 // 60px 끌면 최대로 기울임
    tilt.current = { x: Math.max(-1, Math.min(1, (e.clientX - drag.current.x) / k)), y: Math.max(-1, Math.min(1, (e.clientY - drag.current.y) / k)) }
  }
  const onUp = () => {
    drag.current = null
    if (mode === "touch") tilt.current = { x: 0, y: 0 }
  }

  const ballSize = `${((2 * BALL_R) / n) * 100}%`
  return (
    <div className="flex h-full flex-col items-center justify-center px-3">
      <div className="mb-2 flex w-full max-w-[340px] items-center justify-between text-sm font-black text-white">
        <span>⏱ {(elapsed / 1000).toFixed(1)}초</span>
        <span>🕳️ 빠짐 {falls}번</span>
        {started && mode === "sensor" && (
          <button type="button" onClick={() => { sfx.click(); baseG.current = null }} className="rounded-full bg-white/25 px-2.5 py-1 text-xs">⟲ 기준</button>
        )}
        {started && (
          <button type="button" data-testid="maze-switch" onClick={switchMode} className="rounded-full bg-white/25 px-2.5 py-1 text-xs">
            {mode === "sensor" ? "👆 손가락으로" : "📱 기울기로"}
          </button>
        )}
      </div>
      <div
        ref={boardRef}
        data-testid="maze-board"
        data-mode={mode}
        data-started={started ? "1" : "0"}
        className="relative aspect-square w-full max-w-[340px] touch-none select-none overflow-hidden rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 shadow-[inset_0_0_12px_rgba(0,0,0,0.35)] ring-4 ring-amber-700"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onUp}
      >
        <svg viewBox={`0 0 ${n} ${n}`} className="absolute inset-0 h-full w-full">
          {holes.map(([r, c]) => (
            <circle key={`h${r}-${c}`} data-hole={`${r},${c}`} cx={c + 0.5} cy={r + 0.5} r={0.36} fill="#1f2937" stroke="#78350f" strokeWidth={0.05} />
          ))}
          <circle cx={n - 0.5} cy={n - 0.5} r={0.38} fill="#22c55e" stroke="#15803d" strokeWidth={0.06} />
          {walls.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7c2d12" strokeWidth={0.12} strokeLinecap="round" />
          ))}
        </svg>
        <span className="pointer-events-none absolute grid place-items-center" style={{ left: `${((n - 1) / n) * 100}%`, top: `${((n - 1) / n) * 100}%`, width: `${100 / n}%`, height: `${100 / n}%`, fontSize: `${Math.max(10, 150 / n)}px` }}>🏁</span>
        {/* 쇠공 */}
        <div
          ref={ballRef}
          className="pointer-events-none absolute left-0 top-0 rounded-full shadow-[2px_3px_4px_rgba(0,0,0,0.45)] transition-[opacity,scale] duration-500"
          style={{
            width: ballSize,
            height: ballSize,
            background: "radial-gradient(circle at 32% 30%, #ffffff 0%, #e5e7eb 18%, #9ca3af 45%, #4b5563 80%, #1f2937 100%)",
            opacity: falling ? 0 : 1,
            scale: falling ? "0.2" : "1",
          }}
        />
        {!started && (
          <div className="absolute inset-0 grid place-items-center bg-black/45 p-4 text-center">
            <div>
              <p className="text-base font-black text-white">📱 휴대폰을 기울여 쇠공을 🏁까지!</p>
              <p className="mt-1 text-xs font-bold text-white/85">편하게 들고 있는 지금 자세가 '평평한 기준'이 돼요<br />{holes.length ? `🕳️ 구멍 ${holes.length}개에 빠지면 처음부터!` : "이번 단계는 구멍이 없어요"}</p>
              <button type="button" data-testid="maze-start" onClick={() => start("sensor")} className="mt-3 rounded-2xl bg-yellow-300 px-6 py-3 text-lg font-black text-amber-950 shadow active:scale-95">📱 기울여서 시작</button>
              <button type="button" data-testid="maze-start-touch" onClick={() => start("touch")} className="mt-2 block w-full text-sm font-black text-white underline">👆 손가락으로 할래요</button>
              <p className="mt-2 text-[11px] font-bold text-white/70">아이폰은 '동작 및 방향 접근'을 허용해 주세요</p>
            </div>
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-xs font-bold text-white/85">
        {mode === "touch" && started
          ? noSensor
            ? "👆 이 휴대폰(브라우저)에서는 기울기 값을 받을 수 없어서 손가락으로 해요. 화면을 누른 채 굴리고 싶은 쪽으로 끌어요. (브라우저 설정에서 '동작 센서'를 허용하면 기울기로 할 수 있어요)"
            : "👆 화면을 누른 채 굴리고 싶은 쪽으로 끌어요"
          : "휴대폰 화면 자동 회전은 꺼 두면 더 편해요"}
      </p>
    </div>
  )
}
