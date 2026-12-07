export const states = [
  'idle',
  'W0_T3',
  'W0_T2',
  'W0_T1',
  'W1_T3',
  'W1_T2',
  'W1_T1',
  'W2_T3',
  'W2_T2',
  'W2_T1',
  'expired_W0',
  'expired_W1',
  'expired_W2',
  'verified',
  'locked',
] as const
export const inputs = ['REQ_OTP', 'OTP_OK', 'OTP_BAD', 'RESEND', 'TICK'] as const
export const outputs = [
  'SEND_SMS',
  'GRANT_ACC',
  'DENY',
  'LOCK_WARN',
  'LOCK_ACC',
  'NA',
] as const
export type MachineState = (typeof states)[number]
export type MachineInput = (typeof inputs)[number]
export type MachineOutput = (typeof outputs)[number]
export interface TransitionResult {
  previous: MachineState
  input: MachineInput
  output: MachineOutput
  next: MachineState
}
export interface HistoryEntry extends TransitionResult {
  step: number
  time: number
}
type Model = {
  delta: Record<MachineState, readonly MachineState[]>
  lambda: Record<MachineState, readonly MachineOutput[]>
}
const model = (globalThis as typeof globalThis & { simulatorModel: Model })
  .simulatorModel
export const delta = model.delta
export const lambda = model.lambda
export function processInput(
  previous: MachineState,
  input: MachineInput,
): TransitionResult {
  const col = inputs.indexOf(input)
  return {
    previous,
    input,
    next: delta[previous][col],
    output: lambda[previous][col],
  }
}
export const edges = states.flatMap((s) => inputs.map((i) => processInput(s, i)))
export const describe = (s: MachineState) =>
  s === 'idle'
    ? 'Awaiting OTP request'
    : s === 'locked'
      ? 'Account permanently locked'
      : s === 'verified'
        ? 'Authentication successful'
        : s.startsWith('expired')
          ? 'OTP validity expired'
          : `OTP active · ${s[1]} failed attempts`
