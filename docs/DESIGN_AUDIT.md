# OTP verification lab design audit

Students use the simulator to predict an OTP outcome, submit an input, and compare the resulting state and output. Instructors can run preset sequences and inspect the diagram, formal tables, or execution history. The FastAPI service supplies the formal model. React owns the workspace, clock and history, React Flow draws the graph, and Vite packages the dashboard.

| Finding | Implemented change | HCI principle |
| --- | --- | --- |
| Editable account and code fields implied that the simulator compared credentials. | Request a demo code, then choose a valid or invalid submission directly. | Match with the real world, recognition, efficiency |
| A selected result and a separate verification button required two decisions. | Each labeled submission button performs one action. Both are disabled until a code is active. | Error prevention, minimalist design |
| Starting over or clearing history could discard an experiment. | Undo and redo on the Simulator page restore up to 20 recent manual actions during the current page session. Restoring pauses the automatic clock. | User control, recovery |
| Network work had no visible pending state. | The transition monitor reports processing and then displays the machine outcome. | Visibility of system status |
| Dense tables lost their headings during vertical scrolling. Empty history and an unsuccessful filter looked identical. | Sticky headers, keyboard-focusable scroll regions, contextual empty messages and filter reset. | Recognition, consistency, recovery |
| Repeated navigation preceded every workspace. Single-letter shortcuts were enabled by default. | A skip link focuses the workspace. Settings enable shortcuts and reveal their key labels. | Keyboard access, flexibility |
| Settings lacked a dialog name and transition effects ignored the initial motion preference. | Named native dialog, labeled progress indicator and initial motion preference detection. | Accessibility |
| Decorative card patterns competed with state values. | Simplified status cards retain the navy, cyan, amber, violet and green palette. Verification actions and the trace share the first workspace row on wide screens and stack on narrower screens. | Visual hierarchy, consistency |

## Verification scope

TypeScript and the production Vite build completed. All nine existing tests passed, covering the deterministic model, verification, failed attempts, lockout, expiration, resend and timer behavior. These tests exercise the model and timer. Full WCAG 2.1 AA conformance and usability with assistive technology require further evaluation.

Headless Edge loaded all six views at 320, 768 and 1440 CSS pixels without horizontal page overflow. Against the Python backend, requesting a code reached W0_T3, an invalid submission reached W1_T3, undo and redo restored those states in order, and a valid submission reached verified.
