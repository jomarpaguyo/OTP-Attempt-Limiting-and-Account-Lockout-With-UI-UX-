import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const script =
  'import json; from src.machine.states import State; from src.machine.alphabets import InputSymbol; from src.machine.transitions import get_next_state; from src.machine.outputs import get_output; print(json.dumps({key:{s:[fn(s,i) for i in InputSymbol] for s in State} for key,fn in [("delta",get_next_state),("lambda",get_output)]}))'
globalThis.simulatorModel = JSON.parse(
  execFileSync('python', ['-c', script], { cwd: root, encoding: 'utf8' }),
)
import test from 'node:test'
import assert from 'node:assert/strict'
const { states, inputs, outputs, delta, lambda, edges, processInput } =
  await import('../src/engine.ts')
const { scenarios, runScenario, elapse, fresh, inject } =
  await import('../src/session.ts')
test('complete deterministic model and graph', () => {
  assert.deepEqual(
    [states.length, inputs.length, outputs.length, edges.length],
    [15, 5, 6, 75],
  )
  for (const table of [delta, lambda])
    assert.equal(Object.values(table).flat().length, 75)
  for (const state of states)
    for (const input of inputs) {
      const r = processInput(state, input)
      assert.ok(states.includes(r.next) && outputs.includes(r.output))
      assert.deepEqual(
        edges.filter((e) => e.previous === state && e.input === input),
        [r],
      )
      if (['locked', 'verified'].includes(state))
        assert.deepEqual([r.next, r.output], [state, 'NA'])
    }
  assert.equal(processInput('expired_W2', 'RESEND').output, 'SEND_SMS')
})
scenarios.forEach(([name, seq, dest, emissions], i) =>
  test(name, () => {
    const s = runScenario(i)
    assert.deepEqual(
      s.history.map((r) => r.input),
      seq,
    )
    assert.deepEqual(
      s.history.map((r) => r.next),
      dest,
    )
    assert.deepEqual(
      s.history.map((r) => r.output),
      emissions,
    )
    assert.equal(s.state, dest.at(-1))
  }),
)
test('timer preserves partial interval, restarts only on SEND_SMS and logs each tick', () => {
  let s = elapse(inject(fresh(), 'REQ_OTP'), 31)
  s = inject(s, 'REQ_OTP')
  assert.equal(s.remaining, 149)
  s = inject(s, 'OTP_BAD')
  assert.equal(s.remaining, 149)
  s = inject(s, 'RESEND')
  assert.equal(s.remaining, 180)
  s = elapse(s, 190)
  assert.equal(s.state, 'expired_W1')
  assert.deepEqual(
    s.history.filter((r) => r.input === 'TICK').map((r) => r.time),
    [91, 151, 211],
  )
})

test('each displayed state and output matches the formal specification', async () => {
  const { readFile } = await import('node:fs/promises')
  const spec = await readFile(
    new URL('../../docs/FORMAL_SPECIFICATION.md', import.meta.url),
    'utf8',
  )
  for (const [heading, table] of [
    ['## 5. State transition table', delta],
    ['## 6. Output table', lambda],
  ]) {
    const section = spec.split(heading)[1].split('\n## ')[0]
    const rows = section
      .split(/\r?\n/)
      .filter((line) => line.startsWith('|'))
      .map((line) =>
        line
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.trim()),
      )
    assert.deepEqual(rows[0], ['State', ...inputs])
    assert.deepEqual(new Set(rows.slice(2).map((row) => row[0])), new Set(states))
    for (const [state, ...cells] of rows.slice(2))
      assert.deepEqual(table[state], cells, state)
  }
})
