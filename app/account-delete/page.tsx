import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "계정 및 데이터 삭제 - 카운터 팡팡",
  description: "카운터 팡팡 계정과 게임 기록을 삭제하는 방법",
}

// 🗑️ 계정 삭제 안내 (구글 플레이 '계정 삭제 URL'로 등록하는 페이지)
//  - 앱을 다시 설치하지 않아도 삭제를 요청할 수 있어야 함 → 앱 안 방법 + 이메일 요청 방법을 함께 안내
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. 앱(게임) 안에서 바로 삭제하기",
    body: [
      "카운터 팡팡을 열고 로비의 '⚙️ 관리' → '👤 내 정보' → '🗑️ 내 정보 모두 삭제 (탈퇴)'를 누른 뒤 '삭제하기'를 누릅니다.",
      "카카오 계정을 연결했다면 서버에 있는 계정과 게임 기록도 함께 바로 삭제됩니다.",
    ],
  },
  {
    title: "2. 앱 없이 이메일로 삭제 요청하기",
    body: [
      "앱을 지웠거나 열 수 없다면 linkmenkr@gmail.com 으로 삭제를 요청해 주세요.",
      "메일 제목: '카운터 팡팡 계정 삭제 요청'",
      "메일 내용: 게임 닉네임, 연결한 카카오 계정의 닉네임(본인 확인용). 만 14세 미만 이용자의 기록은 보호자가 요청할 수 있습니다.",
      "요청을 받으면 본인 확인 후 영업일 기준 7일 안에 삭제하고 결과를 메일로 알려 드립니다.",
    ],
  },
  {
    title: "3. 삭제되는 정보",
    body: [
      "로그인 계정(카카오 회원번호, 닉네임, 프로필 사진·이메일을 동의한 경우 그 정보)",
      "서버에 보관된 게임 기록 전체(포인트, 레벨 기록, 아이템, 학습 기록, 두뇌 놀이터 기록 등)",
      "랭킹 기록, 친구 초대 기록, 보호자 동의 기록",
      "휴대폰에 저장된 게임 기록은 앱 안에서 삭제하거나 앱(브라우저 사이트 데이터)을 지우면 함께 삭제됩니다.",
    ],
  },
  {
    title: "4. 따로 보관하는 정보",
    body: ["삭제를 요청하면 따로 보관하는 정보는 없습니다. (법령에 따라 보관해야 하는 정보가 생기면 이 페이지에 기간과 함께 알립니다.)"],
  },
]

export default function AccountDeletePage() {
  return (
    <main className="min-h-dvh bg-amber-50 px-5 py-8 text-zinc-800">
      <div className="mx-auto max-w-[440px]">
        <Link href="/" className="text-sm font-bold text-sky-700 underline">
          ← 게임으로 돌아가기
        </Link>
        <h1 className="mt-4 text-2xl font-black">카운터 팡팡 계정·데이터 삭제</h1>
        <p className="mt-2 text-sm text-zinc-500">카운터 팡팡(운영자: 김현진)의 계정과 게임 기록을 삭제하는 방법을 안내합니다.</p>
        {SECTIONS.map((sec) => (
          <section key={sec.title} className="mt-6">
            <h2 className="text-base font-black">{sec.title}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              {sec.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="mt-8 text-sm">
          <Link href="/privacy" className="font-bold text-sky-700 underline">개인정보처리방침 보기</Link>
        </p>
      </div>
    </main>
  )
}
