import { processInput } from './engine.ts'
import type { MachineState, MachineInput, HistoryEntry } from './engine.ts'
export const fresh = () => ({
  state: 'idle' as MachineState,
  time: 0,
  remaining: 0,
  scheduled: false,
  step: 0,
  history: [] as HistoryEntry[],
  last: null as HistoryEntry | null,
  failures: 0,
  sms: 0,
})
export type Session = ReturnType<typeof fresh>
export function inject(s: Session, input: MachineInput): Session {
  return applyResult(s, processInput(s.state, input))
}
export function applyResult(
  s: Session,
  result: ReturnType<typeof processInput>,
): Session {
  const row = { ...result, step: s.step + 1, time: s.time }
  const active = row.next.startsWith('W')
  return {
    ...s,
    state: row.next,
    step: row.step,
    last: row,
    history: [...s.history, row],
    remaining: row.output === 'SEND_SMS' ? 180 : active ? s.remaining : 0,
    scheduled: row.output === 'SEND_SMS' || (active && s.scheduled),
    sms: s.sms + Number(row.output === 'SEND_SMS'),
    failures: row.output === 'LOCK_ACC' ? 3 : active ? Number(row.next[1]) : s.failures,
  }
}
export function advance(s: Session): Session {
  const seconds = s.scheduled ? s.remaining % 60 || 60 : 60
  return inject(
    {
      ...s,
      time: s.time + seconds,
      remaining: Math.max(0, s.remaining - seconds),
    },
    'TICK',
  )
}
export function elapse(s: Session, seconds: number): Session {
  while (seconds > 0 && s.scheduled) {
    const until = s.remaining % 60 || 60
    if (seconds < until)
      return { ...s, time: s.time + seconds, remaining: s.remaining - seconds }
    s = advance(s)
    seconds -= until
  }
  return s
}
export const scenarios = [
  [
    'Successful authentication',
    ['REQ_OTP', 'OTP_OK'],
    ['W0_T3', 'verified'],
    ['SEND_SMS', 'GRANT_ACC'],
  ],
  [
    'One incorrect attempt',
    ['REQ_OTP', 'OTP_BAD'],
    ['W0_T3', 'W1_T3'],
    ['SEND_SMS', 'DENY'],
  ],
  [
    'Second failed attempt',
    ['REQ_OTP', 'OTP_BAD', 'OTP_BAD'],
    ['W0_T3', 'W1_T3', 'W2_T3'],
    ['SEND_SMS', 'DENY', 'LOCK_WARN'],
  ],
  [
    'Permanent account lockout',
    ['REQ_OTP', 'OTP_BAD', 'OTP_BAD', 'OTP_BAD'],
    ['W0_T3', 'W1_T3', 'W2_T3', 'locked'],
    ['SEND_SMS', 'DENY', 'LOCK_WARN', 'LOCK_ACC'],
  ],
  [
    'OTP expiration',
    ['REQ_OTP', 'TICK', 'TICK', 'TICK'],
    ['W0_T3', 'W0_T2', 'W0_T1', 'expired_W0'],
    ['SEND_SMS', 'NA', 'NA', 'NA'],
  ],
  [
    'Resend after expiration',
    ['REQ_OTP', 'TICK', 'TICK', 'TICK', 'RESEND'],
    ['W0_T3', 'W0_T2', 'W0_T1', 'expired_W0', 'W0_T3'],
    ['SEND_SMS', 'NA', 'NA', 'NA', 'SEND_SMS'],
  ],
  [
    'Resend while active',
    ['REQ_OTP', 'OTP_BAD', 'RESEND'],
    ['W0_T3', 'W1_T3', 'W1_T3'],
    ['SEND_SMS', 'DENY', 'SEND_SMS'],
  ],
] as const
export const runScenario = (index: number) =>
  scenarios[index][1].reduce<Session>(
    (s, i) => (i === 'TICK' ? advance(s) : inject(s, i)),
    fresh(),
  )
