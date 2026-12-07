# Experimental Extension — OTP Attempt Limiting and Account Lockout

This repository is a **separate experimental development copy** of the Group 5 OTP attempt-limiting Mealy machine. It retains the same formal machine as the official academic implementation and adds adapter/coordinator integrations plus a local full-stack OTP demonstrator around that machine.

> **Academic-scope boundary:** The authoritative academic implementation is maintained in [Part 1 — otp-attempt-limiter-mealy-machine-part1](https://github.com/zZ-WhiteLight-Zz/otp-attempt-limiter-mealy-machine-part1). The adapters, coordinator, backend demonstrator, frontend, and their tests in this repository are experimental extensions. They must not be presented as additional requirements or approved scope of the submitted proposal unless the instructor explicitly approves them.

**Course:** COSC 302 – Automata and Language Theory  
**Institution:** Polytechnic University of the Philippines – Sta. Mesa  
**Academic Year:** 2025–2026  
**Group:** 5  
**Implementation language:** Python 3.13 (tested; FastAPI and Uvicorn are required for the local web app)

## 1. Formal machine retained from Part 1

The OTP attempt-management controller is modeled as the Mealy finite-state transducer:

**M = (Q, Σ, Δ, δ, λ, q0)**

The formal model is unchanged in this experimental repository:

- **15 states** in Q.
- **5 input symbols** in Σ.
- **6 output symbols** in Δ.
- **75 transition entries** in δ.
- **75 output entries** in λ.

The central design rule remains that requesting or resending a replacement OTP, and allowing an OTP to expire, must not reset the existing failed-attempt level. Failed-attempt history is represented by the machine's finite state, not by an auxiliary integer counter.

The authoritative formal definitions are in [docs/FORMAL_SPECIFICATION.md](docs/FORMAL_SPECIFICATION.md). The diagrams are [complete](docs/STATE_DIAGRAM.md) and [presentation-friendly](docs/PRESENTATION_STATE_DIAGRAM.md). These documents describe the same formal machine; the experimental integration layer does not add states, inputs, outputs, or transitions.

## 2. Purpose of this experimental repository

This copy explores a software boundary around the unchanged Mealy machine. It contains:

1. **Mealy Machine Core** — the same formal states, alphabets, transition function, output function, and stateful controller retained from Part 1.
2. **CLI Simulator** — a manual interface for entering the five defined input symbols and observing the state/output result.
3. **Experimental Adapter Contracts and Integration Coordinator** — Python Protocol interfaces for supplying one machine input and receiving the resulting machine result, plus a coordinator that processes one event at a time.
4. **Local Backend Demonstrator** — an in-memory FastAPI service, backend OTP comparison, and an asynchronous timer connected through the existing adapters and coordinator.
5. **Interactive Frontend and Automated Tests** — a two-panel browser interface plus tests for the formal machine, coordinator, and backend.

The adapters, timer, coordinator, and frontend are a local demonstration integration. They do not connect to a real OTP provider, SMS gateway, database, notification service, or account system.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the experimental boundary and component responsibilities.

## 3. Run and use the simulator

See the [Windows setup and simulator guide](docs/USER_GUIDE.md) for first-run troubleshooting, a walkthrough, and API references.

Open the folder containing `requirements.txt` in VS Code. Install Python 3.11 or newer, then run the following commands from the VS Code terminal on Windows.

```cmd
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn src.web.app:app --host 127.0.0.1 --port 8000
```

Open [the simulator](http://127.0.0.1:8000). The prebuilt React dashboard is included. Stop the server with **Ctrl+C**. On subsequent runs, use the Uvicorn command to start it again.

1. Select **Request OTP** to issue a simulated code.
2. Select **Submit valid code** to verify, or **Submit invalid code** to see the attempt counter advance. Three failed submissions lock the simulated account.
3. Use **Resend OTP** to restart the three-minute validity period while preserving failed attempts. Use **New simulation** to start a separate experiment.
4. Explore **Scenarios**, **State Diagram**, **Transition Table**, and **Execution History** to inspect the results.

The dashboard submits simulated comparator results. The separate local demonstration API exposes a code-based flow and interactive [API documentation](http://127.0.0.1:8000/docs).

### Command-line simulator

Run `.\.venv\Scripts\python.exe main.py` and enter `REQ_OTP`, `OTP_OK`, `OTP_BAD`, `RESEND`, or `TICK`. Enter `EXIT` or `QUIT` to close the CLI.

### Frontend development

With Node.js 22.18 or newer and npm installed, run these commands from the repository root. Keep the Python server running in a separate terminal while developing.

```cmd
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open the URL printed by Vite. Run `npm.cmd run build` from `frontend` to rebuild the dashboard served by FastAPI.

### Automated tests

```cmd
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
cd frontend
npm.cmd ci
npm.cmd test
```

See the [design audit](docs/DESIGN_AUDIT.md) and [validation notes](docs/VALIDATION.md) for verification details.

## 4. Repository structure

```text
otp-attempt-limiter-mealy-machine-experimental/
├── frontend/          React and TypeScript source, Vite configuration, and tests
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DESIGN_AUDIT.md
│   ├── USER_GUIDE.md
│   ├── DECISIONS.md
│   ├── EXPERIMENTAL_METHODOLOGY_NOTES.md
│   ├── FORMAL_SPECIFICATION.md
│   ├── PROJECT_LOG.md
│   ├── PRESENTATION_STATE_DIAGRAM.md
│   ├── STATE_DIAGRAM.md
│   └── VALIDATION.md
├── src/
│   ├── adapters/
│   │   ├── demo_input_adapter.py
│   │   └── demo_output_adapter.py
│   ├── application/
│   │   ├── demo_session.py
│   │   └── session_manager.py
│   ├── services/
│   │   ├── otp_service.py
│   │   └── timer_service.py
│   ├── web/
│   │   ├── app.py
│   │   ├── schemas.py
│   │   ├── simulator.py
│   │   └── static/dashboard/  Compiled React dashboard
│   ├── machine/
│   │   ├── states.py
│   │   ├── alphabets.py
│   │   ├── transitions.py
│   │   ├── outputs.py
│   │   └── mealy_machine.py
│   ├── simulator/
│   │   └── cli.py
│   ├── interfaces/
│   │   ├── input_adapter.py
│   │   └── output_adapter.py
│   └── integration/
│       └── coordinator.py
├── tests/
│   ├── test_backend_services.py
│   ├── test_web_api.py
│   ├── test_transitions.py
│   ├── test_outputs.py
│   ├── test_mealy_machine.py
│   ├── test_cli.py
│   ├── test_scenarios.py
│   └── test_integration.py
├── main.py
├── requirements.txt
├── requirements-test.txt
└── .gitignore
```

## 5. Output meanings

| Output | Meaning in the formal model |
|---|---|
| `SEND_SMS` | Instructs the assumed external OTP issuance component to issue or deliver an OTP. |
| `GRANT_ACC` | Grants access after successful OTP verification. |
| `DENY` | Denies the current authentication attempt. |
| `LOCK_WARN` | Denies the current attempt and issues a warning that one attempt remains. |
| `LOCK_ACC` | Denies the current attempt, issues a notification, and locks the account. |
| `NA` | No additional action. |

`LOCK_WARN` and `LOCK_ACC` are composite meanings of single output symbols; they do not require a separate `DENY` output at the same transition.

## 6. Scope and limitations

This repository preserves the theoretical Mealy machine and contains an experimental local backend demonstrator around it. The backend is for demonstration and testing; it does not turn this repository into a production e-wallet authentication system or expand the approved academic project scope.

The demonstrator does:

- Generate six-digit demonstration OTPs and compare submissions in the backend.
- Run an in-process asynchronous timer that supplies the machine's defined `TICK` events.
- Expose a local API and developer monitor backed by one in-memory session.

It does **not**:

- Deliver SMS messages or use a telecom gateway.
- Persist OTPs or event logs, or connect to a database.
- Send real notifications, grant access to a real account, or lock a real account.
- Implement unlock or new-session transitions in the formal machine. Developer reset replaces the demonstration session without adding a machine input.

The concrete demo adapters use the existing synchronous Protocols and coordinator. The coordinator processes one event per call; the application-level session lock serializes API actions and timer callbacks.

The mathematical controller has no internal clock, countdown, OTP parser, or auxiliary failed-attempt counter. The external timer supplies a discrete `TICK` event at each absolute 60-second deadline while an OTP is active. The machine itself does not measure elapsed time; overdue ticks are caught up through the coordinator before processing an OTP submission.

The `SEND_SMS` label is retained because it belongs to the original formal output alphabet. It is not a recommendation to use SMS/PSTN for a real financial application and does not establish NIST compliance. The three-failure threshold and three-minute validity period are project-selected model parameters.

## 7. Development principles

- Preserve the formal state set, input alphabet, output alphabet, transition function, and output function.
- Keep the Mealy machine independent of the CLI, adapters, coordinator, and external services.
- Derive each output and next state from the same pre-transition state and input.
- Treat the adapter contracts and coordinator as optional experimental code.
- Do not copy experimental integration claims into the official academic paper unless the instructor explicitly approves that scope.
- Record completed experimental milestones in [docs/PROJECT_LOG.md](docs/PROJECT_LOG.md).
- Record design clarifications and repository boundaries in [docs/DECISIONS.md](docs/DECISIONS.md).

## 8. Documentation note

[docs/EXPERIMENTAL_METHODOLOGY_NOTES.md](docs/EXPERIMENTAL_METHODOLOGY_NOTES.md) is retained for experimental development context. It is not the official academic paper draft. Use the Part 1 repository's methodology draft for the official academic scope and confirm all final paper content with the instructor and group.
