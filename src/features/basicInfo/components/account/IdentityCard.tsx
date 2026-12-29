import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { operatorChannelPath } from "@/common/utils/operatorRequest"
import {
  Field,
  InfoCard,
  NoteBox,
  ReadonlyInput,
} from "@/features/basicInfo/components/parts"
import type { CreatorIdentity } from "@/features/basicInfo/types"
import { formatPlainDate } from "@/features/basicInfo/utils/format"
import { Link } from "react-router-dom"

/**
 * 「본인 인증 정보」(S1) — 마스킹 + 셀프 수정 불가. 재인증 버튼은 두지 않는다(2026.12.08 · 베타 운영) —
 * 휴대폰 · 이름이 바뀌면 운영팀 채널로 알리고, 운영팀 확인 후 서버 데이터를 고친다.
 * 생년월일은 서버 저장 형식(2003-07-19)을 시안 표기(2003.07.19)로만 바꾼다.
 */
export default function IdentityCard(props: { identity: CreatorIdentity }) {
  const { identity } = props

  return (
    <InfoCard
      title="본인 인증 정보"
      badge={
        <StatusBadge variant="neutral" hideDot>
          수정 불가
        </StatusBadge>
      }
    >
      <Field label="이름(본명)">
        <ReadonlyInput value={identity.realName || "—"} lock="인증값" />
      </Field>
      <Field label="생년월일">
        <ReadonlyInput
          value={formatPlainDate(identity.birthday) ?? "—"}
          lock="인증값"
        />
      </Field>
      <Field label="휴대폰 번호">
        {/* 서버에 본인인증 휴대폰이 없는 계정은 빈 문자열이 온다 — 빈 칸 대신 「—」 */}
        <ReadonlyInput value={identity.phoneNumber || "—"} lock="인증값" />
      </Field>
      <NoteBox>
        가입 때 본인 인증한 값이라 직접 고칠 수 없어요. 휴대폰 번호나 이름이
        바뀌었다면 <b>운영팀 채널</b>로 알려주세요. 전자서명 안내 문자가 이
        번호로 가요.
        <div className="mt-2 flex gap-4">
          <Link
            to={operatorChannelPath("PHONE_CHANGE")}
            className="text-sz-accent-600 hover:underline"
          >
            휴대폰 번호 변경 요청
          </Link>
          <Link
            to={operatorChannelPath("NAME_CHANGE")}
            className="text-sz-accent-600 hover:underline"
          >
            이름 변경 요청
          </Link>
        </div>
      </NoteBox>
    </InfoCard>
  )
}
