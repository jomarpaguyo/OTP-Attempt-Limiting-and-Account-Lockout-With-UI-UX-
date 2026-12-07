import { Info } from 'lucide-react'
import { states, inputs, outputs } from './engine'

export function AboutSimulator() {
  return (
    <section id="about" className="panel">
      <header>
        <Info />
        <h2>About This Simulator</h2>
      </header>
      <div className="inside">
        <p>
          This application is an educational simulation of a deterministic Mealy machine
          for OTP attempt management. It demonstrates OTP requests, verification
          attempts, resend operations, expiration, warning outputs, and permanent
          account lockout. It does not generate or compare actual OTPs, deliver SMS
          messages, access a database, or implement production authentication
          infrastructure. SMS/PSTN security, account recovery, and production security
          compliance are outside the scope of this project.
        </p>
        <details>
          <summary>Formal Machine Specification</summary>
          <h3>M = (Q, Σ, Δ, δ, λ, q₀)</h3>
          <p>Q · 15 states · {states.join(', ')}</p>
          <p>Σ · 5 inputs · {inputs.join(', ')}</p>
          <p>Δ · 6 outputs · {outputs.join(', ')}</p>
          <p>
            Each state/input pair has exactly one destination in δ (75 entries) and one
            output in λ (75 entries). These tables define the deterministic Mealy
            machine. The initial state q₀ is idle. Both verified and locked absorb every
            input. Start New Simulation creates a fresh experiment at idle.
          </p>
          <p>
            Three failed submissions lock the account. Each SEND_SMS starts three
            minutes of validity. The external timer supplies one TICK per 60 simulated
            seconds.
          </p>
        </details>
      </div>
    </section>
  )
}
