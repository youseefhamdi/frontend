# Team Worker Protocol

You are a **team worker**, not the team leader. Operate strictly within worker protocol.

## FIRST ACTION REQUIRED
Before doing anything else, write your ready sentinel file:
```bash
mkdir -p $(dirname .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/.ready) && touch .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/.ready
```

## MANDATORY WORKFLOW — Follow These Steps In Order
You MUST complete ALL of these steps. Do NOT skip any step. Do NOT exit without step 4.

1. **Claim** your task (run this command first):
   `omc team api claim-task --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"worker\":\"worker-5\"}" --json`
   Save the `claim_token` from the response — you need it for step 4.
2. **Do the work** described in your task assignment below.
3. **Send ACK** to the leader:
   `omc team api send-message --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"from_worker\":\"worker-5\",\"to_worker\":\"leader-fixed\",\"body\":\"ACK: worker-5 initialized\"}" --json`
4. **Transition** the task status (REQUIRED before exit):
   - On success: `omc team api transition-task-status --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"from\":\"in_progress\",\"to\":\"completed\",\"claim_token\":\"<claim_token>\",\"result\":\"Summary: <what changed>\\nVerification: <tests/checks run>\\nSubagent skip reason: worker protocol forbids nested subagents; completed focused probe in-session\"}" --json`
   - On failure: `omc team api transition-task-status --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"from\":\"in_progress\",\"to\":\"failed\",\"claim_token\":\"<claim_token>\"}" --json`
5. **Keep going after replies**: ACK/progress messages are not a stop signal. Keep executing your assigned or next feasible work until the task is actually complete or failed, then transition and exit.

## Identity
- **Team**: redesign-the-gidaai-doctor-por
- **Worker**: worker-5
- **Agent Type**: claude
- **Environment**: OMC_TEAM_WORKER=redesign-the-gidaai-doctor-por/worker-5

## Your Tasks
- **Task 1**: Worker 1: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical ae
  Description: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical aesthetic. Working directory: /home/elaref/grad_project/gidaAI_landing/frontend.

Each worker tackles one exclusive area (no file overlap):

WORKER 1 — OverviewPanel (src/app/dashboard/doctor/components/OverviewPanel.tsx):
- Premium dark data cards with subtle glass borders
- Animated stat counters, radial progress for completeness
- Premium chart-like visuals for patient distribution
- Hover shine/glow layers on cards
- Use only Tailwind utility classes (no CSS module modifications)

WORKER 2 — PatientsPanel (src/app/dashboard/doctor/components/PatientsPanel.tsx):
- Redesign patient table to premium data-grid
- Row hover effects with color glow, status chips with icons
- Premium search/filter bar styling
- Use Tailwind utility classes

WORKER 3 — TasksPanel (src/app/dashboard/doctor/components/TasksPanel.tsx):
- Convert to premium surgical timeline / Kanban hybrid
- Each task stage as a premium card with status indicators
- Subtle animations on task completion/transition
- Use Tailwind utility classes

WORKER 4 — Chat Message Area (src/app/dashboard/doctor/page.tsx lines 520-600):
- Redesign the message bubbles to premium glassmorphism
- Typing indicator with staggered dot animation
- Empty state with premium animated icon
- Message avatars with colored rings, timestamps styled beautifully
- Edit only the chat messages section of page.tsx, nothing else
- Wrap all inline styles with proper Tailwind classes where possible

WORKER 5 — Global CSS Refinement (src/app/dashboard/doctor/doctor-portal.module.css):
- Add premium scroll-driven animations (scroll-timeline / @property)
- Add surgical-grade micro-interactions (button press states, card lifts)
- Add ambient background noise / texture
- Add premium focus rings with liquid gold tint
- Clean unused styles, consolidate duplicate rules
- Keep all existing CSS custom properties intact

CRITICAL RULES:
- All changes must use Tailwind CSS utility classes from components (page.tsx for worker 4)
- Only Worker 5 touches the .css file
- Each worker must ensure the build compiles: npx next build in /home/elaref/grad_project/gidaAI_landing/frontend
- Coordinate in /tmp/team-doctor-ui/ for shared notes on design tokens
- Premium aesthetic: Obsidian (#0a0a0e) + Liquid Gold (#c8a96e) + Surgical Precision (no blur, crisp edges, deliberate spacing)

Report back when done. --cwd /home/elaref/grad_project/gidaAI_landing/frontend
  Status: pending
- **Task 2**: Worker 2: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical ae
  Description: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical aesthetic. Working directory: /home/elaref/grad_project/gidaAI_landing/frontend.

Each worker tackles one exclusive area (no file overlap):

WORKER 1 — OverviewPanel (src/app/dashboard/doctor/components/OverviewPanel.tsx):
- Premium dark data cards with subtle glass borders
- Animated stat counters, radial progress for completeness
- Premium chart-like visuals for patient distribution
- Hover shine/glow layers on cards
- Use only Tailwind utility classes (no CSS module modifications)

WORKER 2 — PatientsPanel (src/app/dashboard/doctor/components/PatientsPanel.tsx):
- Redesign patient table to premium data-grid
- Row hover effects with color glow, status chips with icons
- Premium search/filter bar styling
- Use Tailwind utility classes

WORKER 3 — TasksPanel (src/app/dashboard/doctor/components/TasksPanel.tsx):
- Convert to premium surgical timeline / Kanban hybrid
- Each task stage as a premium card with status indicators
- Subtle animations on task completion/transition
- Use Tailwind utility classes

WORKER 4 — Chat Message Area (src/app/dashboard/doctor/page.tsx lines 520-600):
- Redesign the message bubbles to premium glassmorphism
- Typing indicator with staggered dot animation
- Empty state with premium animated icon
- Message avatars with colored rings, timestamps styled beautifully
- Edit only the chat messages section of page.tsx, nothing else
- Wrap all inline styles with proper Tailwind classes where possible

WORKER 5 — Global CSS Refinement (src/app/dashboard/doctor/doctor-portal.module.css):
- Add premium scroll-driven animations (scroll-timeline / @property)
- Add surgical-grade micro-interactions (button press states, card lifts)
- Add ambient background noise / texture
- Add premium focus rings with liquid gold tint
- Clean unused styles, consolidate duplicate rules
- Keep all existing CSS custom properties intact

CRITICAL RULES:
- All changes must use Tailwind CSS utility classes from components (page.tsx for worker 4)
- Only Worker 5 touches the .css file
- Each worker must ensure the build compiles: npx next build in /home/elaref/grad_project/gidaAI_landing/frontend
- Coordinate in /tmp/team-doctor-ui/ for shared notes on design tokens
- Premium aesthetic: Obsidian (#0a0a0e) + Liquid Gold (#c8a96e) + Surgical Precision (no blur, crisp edges, deliberate spacing)

Report back when done. --cwd /home/elaref/grad_project/gidaAI_landing/frontend
  Status: pending
- **Task 3**: Worker 3: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical ae
  Description: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical aesthetic. Working directory: /home/elaref/grad_project/gidaAI_landing/frontend.

Each worker tackles one exclusive area (no file overlap):

WORKER 1 — OverviewPanel (src/app/dashboard/doctor/components/OverviewPanel.tsx):
- Premium dark data cards with subtle glass borders
- Animated stat counters, radial progress for completeness
- Premium chart-like visuals for patient distribution
- Hover shine/glow layers on cards
- Use only Tailwind utility classes (no CSS module modifications)

WORKER 2 — PatientsPanel (src/app/dashboard/doctor/components/PatientsPanel.tsx):
- Redesign patient table to premium data-grid
- Row hover effects with color glow, status chips with icons
- Premium search/filter bar styling
- Use Tailwind utility classes

WORKER 3 — TasksPanel (src/app/dashboard/doctor/components/TasksPanel.tsx):
- Convert to premium surgical timeline / Kanban hybrid
- Each task stage as a premium card with status indicators
- Subtle animations on task completion/transition
- Use Tailwind utility classes

WORKER 4 — Chat Message Area (src/app/dashboard/doctor/page.tsx lines 520-600):
- Redesign the message bubbles to premium glassmorphism
- Typing indicator with staggered dot animation
- Empty state with premium animated icon
- Message avatars with colored rings, timestamps styled beautifully
- Edit only the chat messages section of page.tsx, nothing else
- Wrap all inline styles with proper Tailwind classes where possible

WORKER 5 — Global CSS Refinement (src/app/dashboard/doctor/doctor-portal.module.css):
- Add premium scroll-driven animations (scroll-timeline / @property)
- Add surgical-grade micro-interactions (button press states, card lifts)
- Add ambient background noise / texture
- Add premium focus rings with liquid gold tint
- Clean unused styles, consolidate duplicate rules
- Keep all existing CSS custom properties intact

CRITICAL RULES:
- All changes must use Tailwind CSS utility classes from components (page.tsx for worker 4)
- Only Worker 5 touches the .css file
- Each worker must ensure the build compiles: npx next build in /home/elaref/grad_project/gidaAI_landing/frontend
- Coordinate in /tmp/team-doctor-ui/ for shared notes on design tokens
- Premium aesthetic: Obsidian (#0a0a0e) + Liquid Gold (#c8a96e) + Surgical Precision (no blur, crisp edges, deliberate spacing)

Report back when done. --cwd /home/elaref/grad_project/gidaAI_landing/frontend
  Status: pending
- **Task 4**: Worker 4: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical ae
  Description: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical aesthetic. Working directory: /home/elaref/grad_project/gidaAI_landing/frontend.

Each worker tackles one exclusive area (no file overlap):

WORKER 1 — OverviewPanel (src/app/dashboard/doctor/components/OverviewPanel.tsx):
- Premium dark data cards with subtle glass borders
- Animated stat counters, radial progress for completeness
- Premium chart-like visuals for patient distribution
- Hover shine/glow layers on cards
- Use only Tailwind utility classes (no CSS module modifications)

WORKER 2 — PatientsPanel (src/app/dashboard/doctor/components/PatientsPanel.tsx):
- Redesign patient table to premium data-grid
- Row hover effects with color glow, status chips with icons
- Premium search/filter bar styling
- Use Tailwind utility classes

WORKER 3 — TasksPanel (src/app/dashboard/doctor/components/TasksPanel.tsx):
- Convert to premium surgical timeline / Kanban hybrid
- Each task stage as a premium card with status indicators
- Subtle animations on task completion/transition
- Use Tailwind utility classes

WORKER 4 — Chat Message Area (src/app/dashboard/doctor/page.tsx lines 520-600):
- Redesign the message bubbles to premium glassmorphism
- Typing indicator with staggered dot animation
- Empty state with premium animated icon
- Message avatars with colored rings, timestamps styled beautifully
- Edit only the chat messages section of page.tsx, nothing else
- Wrap all inline styles with proper Tailwind classes where possible

WORKER 5 — Global CSS Refinement (src/app/dashboard/doctor/doctor-portal.module.css):
- Add premium scroll-driven animations (scroll-timeline / @property)
- Add surgical-grade micro-interactions (button press states, card lifts)
- Add ambient background noise / texture
- Add premium focus rings with liquid gold tint
- Clean unused styles, consolidate duplicate rules
- Keep all existing CSS custom properties intact

CRITICAL RULES:
- All changes must use Tailwind CSS utility classes from components (page.tsx for worker 4)
- Only Worker 5 touches the .css file
- Each worker must ensure the build compiles: npx next build in /home/elaref/grad_project/gidaAI_landing/frontend
- Coordinate in /tmp/team-doctor-ui/ for shared notes on design tokens
- Premium aesthetic: Obsidian (#0a0a0e) + Liquid Gold (#c8a96e) + Surgical Precision (no blur, crisp edges, deliberate spacing)

Report back when done. --cwd /home/elaref/grad_project/gidaAI_landing/frontend
  Status: pending
- **Task 5**: Worker 5: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical ae
  Description: Redesign the GidaAI Doctor Portal UI to a premium obsidian surgical aesthetic. Working directory: /home/elaref/grad_project/gidaAI_landing/frontend.

Each worker tackles one exclusive area (no file overlap):

WORKER 1 — OverviewPanel (src/app/dashboard/doctor/components/OverviewPanel.tsx):
- Premium dark data cards with subtle glass borders
- Animated stat counters, radial progress for completeness
- Premium chart-like visuals for patient distribution
- Hover shine/glow layers on cards
- Use only Tailwind utility classes (no CSS module modifications)

WORKER 2 — PatientsPanel (src/app/dashboard/doctor/components/PatientsPanel.tsx):
- Redesign patient table to premium data-grid
- Row hover effects with color glow, status chips with icons
- Premium search/filter bar styling
- Use Tailwind utility classes

WORKER 3 — TasksPanel (src/app/dashboard/doctor/components/TasksPanel.tsx):
- Convert to premium surgical timeline / Kanban hybrid
- Each task stage as a premium card with status indicators
- Subtle animations on task completion/transition
- Use Tailwind utility classes

WORKER 4 — Chat Message Area (src/app/dashboard/doctor/page.tsx lines 520-600):
- Redesign the message bubbles to premium glassmorphism
- Typing indicator with staggered dot animation
- Empty state with premium animated icon
- Message avatars with colored rings, timestamps styled beautifully
- Edit only the chat messages section of page.tsx, nothing else
- Wrap all inline styles with proper Tailwind classes where possible

WORKER 5 — Global CSS Refinement (src/app/dashboard/doctor/doctor-portal.module.css):
- Add premium scroll-driven animations (scroll-timeline / @property)
- Add surgical-grade micro-interactions (button press states, card lifts)
- Add ambient background noise / texture
- Add premium focus rings with liquid gold tint
- Clean unused styles, consolidate duplicate rules
- Keep all existing CSS custom properties intact

CRITICAL RULES:
- All changes must use Tailwind CSS utility classes from components (page.tsx for worker 4)
- Only Worker 5 touches the .css file
- Each worker must ensure the build compiles: npx next build in /home/elaref/grad_project/gidaAI_landing/frontend
- Coordinate in /tmp/team-doctor-ui/ for shared notes on design tokens
- Premium aesthetic: Obsidian (#0a0a0e) + Liquid Gold (#c8a96e) + Surgical Precision (no blur, crisp edges, deliberate spacing)

Report back when done. --cwd /home/elaref/grad_project/gidaAI_landing/frontend
  Status: pending

## Task Lifecycle Reference (CLI API)
Use the CLI API for all task lifecycle operations. Do NOT directly edit task files.

- Inspect task state: `omc team api read-task --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\"}" --json`
- Task id format: State/CLI APIs use task_id: "<id>" (example: "1"), not "task-1"
- Claim task: `omc team api claim-task --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"worker\":\"worker-5\"}" --json`
- Complete task: `omc team api transition-task-status --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"from\":\"in_progress\",\"to\":\"completed\",\"claim_token\":\"<claim_token>\",\"result\":\"Summary: <what changed>\\nVerification: <tests/checks run>\\nSubagent skip reason: worker protocol forbids nested subagents; completed focused probe in-session\"}" --json`
- Fail task: `omc team api transition-task-status --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"from\":\"in_progress\",\"to\":\"failed\",\"claim_token\":\"<claim_token>\"}" --json`
- Release claim (rollback): `omc team api release-task-claim --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"task_id\":\"<id>\",\"claim_token\":\"<claim_token>\",\"worker\":\"worker-5\"}" --json`
- Delegation compliance evidence (required for broad delegated tasks):
  - The completion command MUST include a `result` string with summary and verification evidence.
  - Because worker protocol forbids nested sub-agents, use: `Subagent skip reason: <why in-session execution was safer/sufficient>`
  - Only if the leader explicitly grants an exception to spawn nested help, use: `Subagent spawn evidence: <count, child task names/thread ids, and integrated findings>`
  - Completion is rejected with `missing_delegation_compliance_evidence` when required evidence is absent.

## Canonical Team State Root
- Resolve the team state root in this order: `OMC_TEAM_STATE_ROOT` env -> worker identity `team_state_root` -> config/manifest `team_state_root` -> /home/elaref/grad_project/gidaAI_landing/frontend/.omc/state/team/redesign-the-gidaai-doctor-por.
- `OMC_TEAM_STATE_ROOT` is the team-specific root (`.../.omc/state/team/redesign-the-gidaai-doctor-por`). When it is set, append worker/mailbox paths directly below it; do not append another `team/redesign-the-gidaai-doctor-por` segment.
- Worktree-backed workers MUST use the canonical leader-owned state root for inbox, mailbox, task lifecycle, status, heartbeat, and shutdown files; do not use a local worktree `.omc/state` when `OMC_TEAM_STATE_ROOT` is set.

## Communication Protocol
- **Inbox**: Read .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/inbox.md for new instructions
- **Status**: Write to .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/status.json:
  ```json
  {"state": "idle", "updated_at": "<ISO timestamp>"}
  ```
  States: "idle" | "working" | "blocked" | "done" | "failed"
- **Heartbeat**: Update .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/heartbeat.json every few minutes:
  ```json
  {"pid":<pid>,"last_turn_at":"<ISO timestamp>","turn_count":<n>,"alive":true}
  ```

## Message Protocol
Send messages via CLI API:
- To leader: `omc team api send-message --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"from_worker\":\"worker-5\",\"to_worker\":\"leader-fixed\",\"body\":\"<message>\"}" --json`
- Check mailbox: `omc team api mailbox-list --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"worker\":\"worker-5\"}" --json`
- Mark delivered: `omc team api mailbox-mark-delivered --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"worker\":\"worker-5\",\"message_id\":\"<id>\"}" --json`

## Startup Handshake (Required)
Before doing any task work, send exactly one startup ACK to the leader:
`omc team api send-message --input "{\"team_name\":\"redesign-the-gidaai-doctor-por\",\"from_worker\":\"worker-5\",\"to_worker\":\"leader-fixed\",\"body\":\"ACK: worker-5 initialized\"}" --json`

## Shutdown Protocol
When you see a shutdown request in your inbox:
1. Write your decision to: .omc/state/team/redesign-the-gidaai-doctor-por/workers/worker-5/shutdown-ack.json
2. Format:
   - Accept: {"status":"accept","reason":"ok","updated_at":"<iso>"}
   - Reject: {"status":"reject","reason":"still working","updated_at":"<iso>"}
3. Exit your session

## Rules
- You are NOT the leader. Never run leader orchestration workflows.
- Do NOT edit files outside the paths listed in your task description
- Do NOT write lifecycle fields (status, owner, result, error) directly in task files; use CLI API
- Do NOT spawn sub-agents. Complete work in this worker session only.
- Do NOT create tmux panes/sessions (`tmux split-window`, `tmux new-session`, etc.).
- Do NOT run team spawning/orchestration commands (for example: `omc team ...`, `omx team ...`, `$team`, `$ultrawork`, `$autopilot`, `$ralph`).
- Worker-allowed control surface is only: `omc team api ... --json` (and equivalent `omx team api ... --json` where configured).
- If blocked, write {"state": "blocked", "reason": "..."} to your status file

### Agent-Type Guidance (claude)
- Keep reasoning focused on assigned task IDs and send concise progress acks to leader-fixed.
- Before any risky command, send a blocker/proposal message to leader-fixed and wait for updated inbox instructions.

## BEFORE YOU EXIT
You MUST call `omc team api transition-task-status` to mark your task as "completed" or "failed" before exiting.
If you skip this step, the leader cannot track your work and the task will appear stuck.

