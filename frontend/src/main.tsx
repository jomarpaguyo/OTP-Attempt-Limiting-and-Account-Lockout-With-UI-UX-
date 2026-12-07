import { useBackend } from './useBackend'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'framer-motion'
import {
  ShieldCheck,
  PanelsTopLeft,
  Workflow,
  Table2,
  History,
  Info,
  Settings2,
  Activity,
  Fingerprint,
  Timer,
  Radio,
  Terminal,
  UserRound,
  Send,
  RotateCw,
  MessageSquare,
  Play,
  Network,
  FlaskConical,
  Plus,
  Check,
  FastForward,
  RotateCcw,
} from 'lucide-react'
import { AboutSimulator } from './AboutSimulator'
import { inputs, describe } from './engine'
import type { MachineInput } from './engine'
import { fresh, scenarios } from './session'
import { Diagram } from './Diagram'
import { Tables, Audit, clock, tone } from './Records'
import './style.css'
const links = [
  ['simulator', 'Simulator', PanelsTopLeft],
  ['scenarios', 'Scenarios', FlaskConical],
  ['diagram', 'State Diagram', Workflow],
  ['tables', 'Transition Table', Table2],
  ['history', 'Execution History', History],
  ['about', 'About', Info],
] as const
const actions = [
  'Request OTP',
  'Submit valid OTP',
  'Submit invalid OTP',
  'Resend OTP',
  'Advance time',
]
const outputMessages = {
  SEND_SMS: 'Simulated SMS delivered. OTP validity restarted.',
  GRANT_ACC: 'Authentication successful.',
  DENY: 'Invalid OTP. Two attempts remain.',
  LOCK_WARN: 'Submission denied. Warning issued: one attempt remains.',
  LOCK_ACC:
    'Submission denied. Lockout notification issued. Account permanently locked.',
} as const

function describeFeedback(session: ReturnType<typeof fresh>): string {
  const transition = session.last
  if (!transition) return 'Waiting for the first input.'
  if (transition.output !== 'NA') return outputMessages[transition.output]

  let reason = 'Input ignored.'
  if (session.state === 'locked') reason = 'Account locked.'
  else if (session.state === 'verified') reason = 'Already verified.'
  else if (session.state.startsWith('expired')) reason = 'OTP expired.'
  else if (transition.input === 'TICK') {
    reason = session.state.startsWith('W')
      ? 'Validity interval advanced.'
      : 'Timer inactive.'
  }
  return reason + ' NA: No additional action.'
}

type SettingToggleProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function SettingToggle({ label, checked, onChange }: SettingToggleProps) {
  return (
    <label className="setting">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}

function App() {
  const backend = useBackend()
  const { s: session } = backend
  const [auto, setAuto] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [anim, setAnimationsEnabled] = useState(
    !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [all, setShowAllEdges] = useState(false)
  const [keys, setShortcutsEnabled] = useState(false)
  const [reset, resetView] = useState(0)
  const [scenario, setScenarioIndex] = useState(0)
  const [actual, setScenarioResult] = useState<ReturnType<typeof fresh> | null>(null)
  const [nav, setNav] = useState('simulator')
  useEffect(() => {
    function syncView() {
      const view = location.hash.slice(1)
      setNav(links.some(([id]) => id === view) ? view : 'simulator')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    syncView()
    window.addEventListener('hashchange', syncView)
    return () => window.removeEventListener('hashchange', syncView)
  }, [])
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!auto || !session.scheduled) return
    let last = performance.now(),
      fraction = 0
    const id = setInterval(() => {
      const now = performance.now()
      fraction += ((now - last) * speed) / 1000
      last = now
      const seconds = Math.floor(fraction)
      if (seconds) {
        fraction -= seconds
        backend.elapsed(seconds)
      }
    }, 100)
    return () => clearInterval(id)
  }, [auto, session.scheduled, backend.generation, speed])
  function fire(i: MachineInput) {
    backend.send(i)
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        nav !== 'simulator' ||
        !keys ||
        dialog.current?.open ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable=true]',
        )
      )
        return
      const i = 'rvbst'.indexOf(e.key.toLowerCase())
      if (e.key.length === 1 && i >= 0) {
        e.preventDefault()
        fire(inputs[i])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keys, nav])
  const last = session.last
  const output = last?.output ?? '—'
  const active = session.state.startsWith('W')
  const feedback = describeFeedback(session)
  const stats = [
    ['Current state', session.state, describe(session.state), Network, 'cyan'],
    [
      'Failed attempts',
      session.failures + ' / 3',
      'Lockout threshold',
      Fingerprint,
      'amber',
    ],
    [
      'OTP validity',
      clock(session.remaining),
      active ? 'Validity remaining' : 'Timer inactive',
      Timer,
      'violet',
    ],
    [
      'Last output',
      output,
      last ? 'Most recent emission' : 'No output emitted',
      Radio,
      'green',
    ],
  ] as const
  function newSession() {
    backend.restart()
    setScenarioResult(null)
    resetView((v) => v + 1)
  }
  return (
    <>
      <a
        className="skip"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('workspace')?.focus()
        }}
      >
        Skip to workspace
      </a>
      <div className="top">
        <div className="brandicon">
          <ShieldCheck />
        </div>
        <div>
          <b>OTP Mealy Machine Simulator</b>
          <small>Rate Limiting &amp; Account Lockout Controller</small>
        </div>
        <div className="topright">
          <span className="live">● MACHINE ACTIVE</span>
          <button
            onClick={() => dialog.current?.showModal()}
            aria-label="Open settings"
          >
            <Settings2 />
          </button>
        </div>
      </div>
      <div className="nav">
        <nav aria-label="Workspace views">
          {links.map(([id, label, Icon]) => (
            <a
              className={nav === id ? 'selected' : ''}
              key={id}
              href={'#' + id}
              aria-current={nav === id ? 'page' : undefined}
            >
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        <small>SIMULATION MODE</small>
      </div>
      <main id="workspace" tabIndex={-1}>
        {backend.error && <p role="alert">{backend.error}</p>}
        {nav === 'simulator' && (
          <>
            <div className="hero">
              <div>
                <h1>OTP verification lab</h1>
                <p aria-live="polite">
                  {session.state === 'idle'
                    ? 'Start by requesting an OTP to begin the simulation.'
                    : active
                      ? 'Choose a simulated result to verify the OTP.'
                      : session.state.startsWith('expired')
                        ? 'Your OTP expired. Request or resend a code to keep your current attempt count.'
                        : 'This experiment is complete. Start a new simulation to try another path.'}
                </p>
              </div>
              <div className="buttons">
                <button
                  disabled={!backend.canUndo}
                  onClick={() => {
                    setAuto(false)
                    backend.undo()
                    setScenarioResult(null)
                  }}
                >
                  Undo
                </button>
                <button
                  disabled={!backend.canRedo}
                  onClick={() => {
                    setAuto(false)
                    backend.redo()
                    setScenarioResult(null)
                  }}
                >
                  Redo
                </button>
                <button onClick={newSession}>
                  <Plus /> New simulation
                </button>
              </div>
            </div>
            <div className="pair">
              <section className="panel">
                <header>
                  <UserRound />
                  <h2>Verification controls</h2>
                </header>
                <div className="inside">
                  <div className="request">
                    <div>
                      <h3>Request a one-time password</h3>
                      <p>A demo code stays valid for three simulated minutes.</p>
                    </div>
                    <button
                      className="primary"
                      disabled={
                        active ||
                        session.state === 'verified' ||
                        session.state === 'locked'
                      }
                      onClick={() => fire('REQ_OTP')}
                    >
                      <Send />{' '}
                      {session.state.startsWith('expired')
                        ? 'Request replacement OTP'
                        : 'Request OTP'}
                    </button>
                  </div>
                  <fieldset className="verify" disabled={!active}>
                    <legend>Verify the code</legend>
                    <p>Choose the result of this simulated submission.</p>
                    <div className="buttons">
                      <button onClick={() => fire('OTP_OK')}>
                        <Check /> Submit valid code
                      </button>
                      <button onClick={() => fire('OTP_BAD')}>
                        Submit invalid code
                      </button>
                    </div>
                  </fieldset>
                  <div className="buttons">
                    <button onClick={() => fire('TICK')}>
                      <Timer /> Send TICK
                    </button>
                    <button
                      className="link"
                      disabled={!active && !session.state.startsWith('expired')}
                      onClick={() => fire('RESEND')}
                    >
                      <RotateCw /> Resend OTP
                    </button>
                  </div>
                  <p>
                    Each TICK marks a 60-second interval and emits NA (no additional
                    action).
                  </p>
                  <div className="sms">
                    <MessageSquare />
                    <div>
                      <b>Simulated SMS inbox</b>
                      <small>
                        {session.sms
                          ? `Message ${session.sms} received · Demo OTP ready`
                          : 'Waiting for an OTP request.'}
                      </small>
                    </div>
                  </div>
                  <small>
                    {clock(session.remaining)} validity ·{' '}
                    {session.state === 'verified'
                      ? 'Verification complete'
                      : 3 - session.failures + ' attempts remaining'}
                  </small>
                </div>
              </section>
              <section className="panel">
                <header>
                  <Terminal />
                  <h2>Transition monitor</h2>
                  <span className="live">● LIVE</span>
                </header>
                <div className="inside">
                  <div className="micro">
                    TRANSITION TRACE{' '}
                    <span>STEP {String(session.step).padStart(3, '0')}</span>
                  </div>
                  <motion.div
                    className="formula"
                    key={session.step}
                    initial={{ opacity: anim ? 0.45 : 1 }}
                    animate={{ opacity: 1 }}
                  >
                    {[
                      [last?.previous ?? session.state, 'Source'],
                      [last?.input ?? '—', 'Input'],
                      [output, 'Output'],
                      [last?.next ?? '—', 'Next state'],
                    ].map(([v, k], i) => (
                      <React.Fragment key={k}>
                        {i > 0 && <em>{i === 2 ? '→' : '+'}</em>}
                        <div>
                          <code className={['cyan', 'violet', tone(output), 'cyan'][i]}>
                            {v}
                          </code>
                          <small>{k}</small>
                        </div>
                      </React.Fragment>
                    ))}
                  </motion.div>
                  <dl>
                    {[
                      ['Current state', session.state],
                      ['Previous state', last?.previous ?? '—'],
                      ['Last input', last?.input ?? '—'],
                      ['Last output', output],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="feedback" aria-live="polite">
                    <Activity />
                    {backend.busy ? 'Processing input...' : feedback}
                  </div>
                </div>
              </section>
            </div>
            <div className="stats">
              {stats.map(([title, value, desc, Icon, color], i) => (
                <article className={'stat ' + color} key={title}>
                  <div className="statlabel">
                    <Icon />
                    {title}
                  </div>
                  <strong>{value}</strong>
                  {i === 1 ? (
                    <div className="segments">
                      {[1, 2, 3].map((n) => (
                        <i
                          key={n}
                          style={{
                            background: session.failures >= n ? '#fbb958' : '',
                          }}
                        />
                      ))}
                    </div>
                  ) : i === 2 ? (
                    <progress
                      aria-label="OTP validity remaining"
                      max={180}
                      value={session.remaining}
                    />
                  ) : null}
                  <small>{desc}</small>
                </article>
              ))}
            </div>
            <details className="panel controls">
              <summary>Simulation Controls · Test individual inputs</summary>
              <div className="inside buttons">
                {inputs.map((i, j) => (
                  <button key={i} onClick={() => fire(i)}>
                    {actions[j]} <code>{i}</code>
                    {keys && <kbd>{'RVBST'[j]}</kbd>}
                  </button>
                ))}
                <button onClick={() => backend.send('TICK', 'TICK', 'TICK')}>
                  <FastForward /> Time ×3
                </button>
                <button
                  onClick={() => {
                    resetView((n) => n + 1)
                    location.hash = 'diagram'
                  }}
                >
                  <RotateCcw /> Reset Simulation View
                </button>
              </div>
            </details>
          </>
        )}
        {nav === 'diagram' && (
          <Diagram s={session} all={all} animate={anim} reset={reset} />
        )}
        {nav === 'scenarios' && (
          <section className="panel">
            <header>
              <FlaskConical />
              <h2>Educational Scenarios</h2>
            </header>
            <div className="inside">
              <div className="buttons">
                <select
                  aria-label="Educational scenario"
                  value={scenario}
                  onChange={(e) => {
                    setScenarioIndex(+e.target.value)
                    setScenarioResult(null)
                  }}
                >
                  {scenarios.map(([name], i) => (
                    <option value={i} key={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    backend.scenario(scenario, setScenarioResult)
                  }}
                >
                  <Play /> Run in new simulation
                </button>
              </div>
              <p>
                Expected ·{' '}
                {scenarios[scenario][2]
                  .map((state, i) => state + ' / ' + scenarios[scenario][3][i])
                  .join(' → ')}
              </p>
              {actual && (
                <p>
                  Actual ·{' '}
                  {actual.history.map((r) => r.next + ' / ' + r.output).join(' → ')}
                </p>
              )}
            </div>
          </section>
        )}
        {nav === 'history' && <Audit s={session} clear={() => backend.clear()} />}
        {nav === 'tables' && <Tables s={session} />}
        {nav === 'about' && <AboutSimulator />}
      </main>
      <dialog aria-labelledby="config-title" ref={dialog}>
        <header>
          <Settings2 />
          <h2 id="config-title">Configuration settings</h2>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className="inside">
          <SettingToggle label="Automatic timer" checked={auto} onChange={setAuto} />
          <SettingToggle
            label="Transition animations"
            checked={anim}
            onChange={setAnimationsEnabled}
          />
          <SettingToggle
            label="Show all graph edges"
            checked={all}
            onChange={setShowAllEdges}
          />
          <SettingToggle
            label="Keyboard shortcuts"
            checked={keys}
            onChange={setShortcutsEnabled}
          />
          <label className="setting">
            Simulation speed
            <select value={speed} onChange={(e) => setSpeed(+e.target.value)}>
              {[1, 10, 60].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
          <p>
            Formal timer interval · 60 seconds
            <br />
            OTP validity · 3 minutes
            <br />
            Lockout threshold · 3 failures
          </p>
        </div>
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
