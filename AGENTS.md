# BCU Hackathon 2026 — Project Instructions

## 1. Project Context

This repository is for the BCU Programming Competition — Hackathon 2026.

Theme: Vibe Coding.

Primary objective: Build a working, reliable and polished solution that meets the official challenge requirements.

Before implementation, inspect the official challenge brief and identify:
- Required features
- API contracts
- Input/output formats
- Health-check requirements
- Heartbeat requirements
- Deployment requirements
- Judging criteria

Never invent challenge requirements. Ask for clarification if the official brief is unavailable.

## 2. Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- App Router
- Route Handlers
- Zod for validation where useful

Use existing dependencies before adding new ones.

## 3. Coding Standards

- Use TypeScript strictly.
- Prefer small reusable components.
- Keep API logic separate from UI logic.
- Validate external input.
- Handle errors explicitly.
- Use descriptive names.
- Avoid duplicated code.
- Avoid unnecessary abstractions.
- Never use `any` unless justified.
- Never rewrite unrelated files.

## 4. AI Workflow

Before coding:
1. Inspect only relevant files.
2. Understand existing architecture.
3. Provide a concise implementation plan.
4. Identify risks and dependencies.

During coding:
1. Implement one feature at a time.
2. Make minimal changes.
3. Reuse existing patterns.
4. Ask before major architectural changes.

After coding:
1. Run relevant tests.
2. Run lint.
3. Run TypeScript checks.
4. Report failures honestly.
5. Summarise changed files.

## 5. Token Efficiency

- Keep responses concise.
- Avoid repeating requirements.
- Do not scan the entire repository unnecessarily.
- Do not regenerate unchanged files.
- Avoid unnecessary explanations.
- Prefer focused diffs.
- Do not create documentation unless requested or necessary.
- Do not use multiple agents for simple tasks.

## 6. Security and Reliability

- Never expose secrets or API keys.
- Use environment variables.
- Validate all incoming API requests.
- Return consistent API responses.
- Handle malformed requests.
- Do not trust client-provided data.
- Never claim successful deployment without verification.

## 7. Hackathon Priorities

Priority order:

1. Meet official challenge requirements.
2. Ensure core functionality works.
3. Implement reliable API communication.
4. Build a clear and polished interface.
5. Test edge cases.
6. Prepare a concise README and demonstration.

## 8. Git Workflow

Use small, meaningful commits.

Examples:
- feat: implement core API
- feat: add dashboard
- fix: validate incoming requests
- test: cover health endpoint
- docs: update README