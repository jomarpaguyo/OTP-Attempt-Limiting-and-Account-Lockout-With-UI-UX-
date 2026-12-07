import React, { useState } from 'react'
import { History, Table2, Download, Trash2 } from 'lucide-react'
import { states, inputs, outputs, lambda, delta } from './engine'
import type { Session } from './session'
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, '0')).join(':')
export const tone = (o: string) =>
  ({
    SEND_SMS: 'cyan',
    GRANT_ACC: 'green',
    DENY: 'amber',
    LOCK_WARN: 'amber',
    LOCK_ACC: 'red',
  })[o] ?? 'muted'
export function Tables({ s }: { s: Session }) {
  const [output, set] = useState(false)
  return (
    <section className="panel" id="tables">
      <header>
        <Table2 />
        <h2>Transition Table</h2>
      </header>
      <div className="inside">
        <div className="buttons">
          {['δ · Next state', 'λ · Output'].map((x, i) => (
            <button aria-pressed={output === !!i} key={x} onClick={() => set(!!i)}>
              {x}
            </button>
          ))}
        </div>
        <div
          className="scroll"
          role="region"
          aria-label="Scrollable data table"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {['State', ...inputs].map((x) => (
                  <th key={x} className={x === s.last?.input ? 'column' : ''}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {states.map((st) => (
                <tr key={st} className={st === s.state ? 'activeRow' : ''}>
                  <th>{st}</th>
                  {inputs.map((i, j) => (
                    <td
                      className={
                        s.last?.input === i
                          ? s.last.previous === st
                            ? 'hit'
                            : 'column'
                          : ''
                      }
                      key={i}
                    >
                      {(output ? lambda : delta)[st][j]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
export function Audit({ s, clear }: { s: Session; clear: () => void }) {
  const [filters, set] = useState(['', '', ''])
  const rows = s.history.filter(
    (r) =>
      (!filters[0] || r.input === filters[0]) &&
      (!filters[1] || r.output === filters[1]) &&
      (!filters[2] || [r.previous, r.next].includes(filters[2] as typeof r.next)),
  )
  function csv() {
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            'Step,Time,Previous State,Input,Output,Next State',
            ...rows.map((r) =>
              [r.step, clock(r.time), r.previous, r.input, r.output, r.next].join(','),
            ),
          ].join('\r\n'),
        ],
        { type: 'text/csv' },
      ),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'otp-execution-history.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section className="panel" id="history">
      <header>
        <History />
        <h2>Execution History</h2>
        <small>{rows.length} records</small>
      </header>
      <div className="inside">
        <div className="buttons">
          {[inputs, outputs, states].map((list, i) => (
            <select
              aria-label={'Filter by ' + ['input', 'output', 'state'][i]}
              key={i}
              value={filters[i]}
              onChange={(e) =>
                set(filters.map((f, j) => (j === i ? e.target.value : f)))
              }
            >
              <option value="">All {['inputs', 'outputs', 'states'][i]}</option>
              {list.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ))}
          <button disabled={!rows.length} onClick={csv}>
            <Download /> CSV
          </button>
          <button disabled={!s.history.length} onClick={clear}>
            <Trash2 /> Clear history
          </button>
        </div>
        <div
          className="scroll"
          role="region"
          aria-label="Scrollable data table"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {[
                  'Step',
                  'Time',
                  'Previous state',
                  'Input',
                  'Output',
                  'Next state',
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .slice()
                .reverse()
                .map((r) => (
                  <tr className={r.step === s.step ? 'activeRow' : ''} key={r.step}>
                    <td>{r.step}</td>
                    <td>{clock(r.time)}</td>
                    <td>{r.previous}</td>
                    <td>
                      <code>{r.input}</code>
                    </td>
                    <td className={tone(r.output)}>
                      <code>{r.output}</code>
                    </td>
                    <td>{r.next}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p role="status">
            {s.history.length ? (
              <>
                <span>No transitions match these filters. </span>
                <button onClick={() => set(['', '', ''])}>Reset filters</button>
              </>
            ) : (
              <>
                History is empty. <a href="#simulator">Open the simulator</a> to record
                an input.
              </>
            )}
          </p>
        )}
      </div>
    </section>
  )
}
