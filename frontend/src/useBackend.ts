import { useRef, useState } from 'react'
import { fresh, applyResult, scenarios } from './session'
import type { Session } from './session'
import type { MachineInput, TransitionResult } from './engine'

export function useBackend() {
  const [s, render] = useState<Session>(() => {
    try {
      return (
        JSON.parse(sessionStorage.getItem('python-otp-session') || 'null') ?? fresh()
      )
    } catch {
      return fresh()
    }
  })
  const current = useRef(s)
  const queue = useRef(Promise.resolve())
  const [error, setError] = useState('')
  const past = useRef<Session[]>([])
  const future = useRef<Session[]>([])
  const [busy, setBusy] = useState(false)
  const clockGeneration = useRef(0)
  const [generation, setGeneration] = useState(0)
  function replaceSchedule() {
    setGeneration(++clockGeneration.current)
  }
  function enqueue(
    action: (old: Session) => Promise<Session> | Session,
    record = false,
  ) {
    queue.current = queue.current
      .then(async () => {
        const next = await action(current.current)
        if (record) {
          past.current = [...past.current.slice(-19), current.current]
          future.current = []
        }
        current.current = next
        render(next)
        try {
          sessionStorage.setItem('python-otp-session', JSON.stringify(next))
        } catch {}
      })
      .catch(() =>
        setError(
          'The backend could not process the input. Check the server and retry.',
        ),
      )
  }
  async function batch(old: Session, symbols: readonly MachineInput[]) {
    setBusy(true)
    try {
      const response = await fetch('/api/simulator/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: old.state, inputs: symbols }),
      })
      if (!response.ok) throw new Error()
      const rows: TransitionResult[] = await response.json()
      setError('')
      if (rows.some((row) => row.output === 'SEND_SMS')) replaceSchedule()
      return rows.reduce((session, row) => {
        if (row.input === 'TICK') {
          const dt = session.scheduled ? session.remaining % 60 || 60 : 60
          session = {
            ...session,
            time: session.time + dt,
            remaining: Math.max(0, session.remaining - dt),
          }
        }
        return applyResult(session, row)
      }, old)
    } finally {
      setBusy(false)
    }
  }
  function elapsed(seconds: number) {
    enqueue(async (old) => {
      if (!old.scheduled || generation !== clockGeneration.current) return old
      const duration = Math.min(seconds, old.remaining)
      const first = old.remaining % 60 || 60
      const ticks = duration < first ? 0 : 1 + Math.floor((duration - first) / 60)
      const next = ticks
        ? await batch(old, Array<MachineInput>(ticks).fill('TICK'))
        : old
      const fraction = duration - (next.time - old.time)
      return {
        ...next,
        time: next.time + fraction,
        remaining: next.remaining - fraction,
      }
    })
  }
  function scenario(index: number, report: (session: Session) => void) {
    enqueue(async () => {
      const next = await batch(fresh(), scenarios[index][1])
      report(next)
      return next
    }, true)
  }
  function restore(from: typeof past, to: typeof past) {
    enqueue((old) => {
      const restored = from.current.pop()
      if (!restored) return old
      replaceSchedule()
      to.current.push(old)
      return restored
    })
  }
  return {
    s,
    error,
    busy,
    generation,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    undo: () => restore(past, future),
    redo: () => restore(future, past),
    elapsed,
    scenario,
    send: (...symbols: MachineInput[]) => enqueue((old) => batch(old, symbols), true),
    restart: () =>
      enqueue(() => {
        replaceSchedule()
        return fresh()
      }, true),
    clear: () => enqueue((old) => ({ ...old, history: [] }), true),
  }
}
