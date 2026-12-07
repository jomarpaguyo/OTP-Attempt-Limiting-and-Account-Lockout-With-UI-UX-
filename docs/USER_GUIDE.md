# Windows setup and simulator guide

Open the extracted project folder that contains `README.md`, `requirements.txt`, `frontend`, and `src` in VS Code. Run the commands below in its integrated terminal. They work in Command Prompt and PowerShell.

## First run

Install Python 3.11 or newer. The ZIP includes the compiled dashboard. Running that dashboard requires Python and the backend dependencies.

```cmd
python --version
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn src.web.app:app --host 127.0.0.1 --port 8000
```

Open [the dashboard](http://127.0.0.1:8000). Leave the server terminal open and press **Ctrl+C** to stop it. For later runs, use the Uvicorn command alone. On Windows, **Open Simulator.cmd** also starts the dashboard and opens a browser using an available local port.

## Follow an experiment

| Action | Expected result |
| --- | --- |
| Start a new simulation and select **Request OTP**. | `idle → W0_T3`, with `SEND_SMS`. |
| Select **Submit invalid code** twice. | First `DENY`, then `LOCK_WARN` with one attempt remaining. |
| Select **Resend OTP**. | `W2_T3` and `SEND_SMS`. The validity period restarts and both failed attempts are retained. |
| Select **Submit invalid code** once more. | `locked` and `LOCK_ACC`. |
| Start a new simulation, request an OTP, then select **Submit valid code**. | `verified` and `GRANT_ACC`. |

For repeatable timing, turn off **Automatic timer** in settings. Expand **Simulation Controls** and use **Advance time** to send one `TICK` at a time. Three ticks from a newly issued OTP reach the corresponding `expired_W0`, `expired_W1`, or `expired_W2` state. Request or resend a replacement to restart the clock while preserving the failed-attempt level.

Use **Scenarios** to run preset sequences, **State Diagram** and **Transition Table** to inspect transitions, and **Execution History** to review or export recorded inputs and results. **New simulation** starts a separate experiment. **Undo** and **Redo** restore dashboard history and pause the automatic timer. The formal machine treats `verified` and `locked` as absorbing states. [Formal specification](FORMAL_SPECIFICATION.md)

## Dashboard and API

The React dashboard sends simulated comparator outcomes and maintains its clock and history in the browser session. Its endpoints are `GET /api/simulator/model` for the transition and output tables and `POST /api/simulator/process` for a starting state and a sequence of inputs.

The separate code-based local demo uses the `/api/user/*` and `/api/developer/*` routes. Its Python process holds an in-memory session and timer. Endpoint methods and request schemas are available in the [interactive API reference](http://127.0.0.1:8000/docs) while the server is running. [Architecture](ARCHITECTURE.md)

## Common startup problems

| Message or symptom | What to check |
| --- | --- |
| **The system cannot find the path specified** | Run `dir requirements.txt` to confirm the project folder. If `.venv` is missing, follow **First run**. Type the Python path exactly as shown, using single backslashes. |
| **No module named uvicorn** | Run the dependency installation command using the same `.venv` interpreter. |
| **Address already in use** | Open the dashboard on the existing simulator server if it is already running. For a separate dashboard instance, use an available port such as `8001` and open the matching URL. The Vite development configuration expects the API on port `8000`. |
| **The simulator could not load its Python backend** | Start Uvicorn and open its HTTP URL. When using Vite, keep Uvicorn running on port `8000`. |

The root [README](../README.md) documents the CLI, frontend development, and automated test commands. See [validation](VALIDATION.md) for test coverage and the [design audit](DESIGN_AUDIT.md) for dashboard verification.

