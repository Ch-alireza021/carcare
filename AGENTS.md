# CarCare repository guidance

Follow [CarCare-PLAN.md](CarCare-PLAN.md) for phase scope, acceptance criteria, and the Git workflow. Complete the active phase before implementing later features.

## Stack and structure

- Use Next.js App Router, React, and TypeScript with strict type checking. Keep localized routes in `app/[locale]/` and API Route Handlers in `app/api/`.
- Organize product code by feature in `features/<feature>/`. Keep feature-specific components, schemas, types, and business logic with the feature that owns them.
- Keep pages and Route Handlers thin. Pages compose feature UI. Route Handlers translate HTTP requests and responses and delegate business logic to the owning feature or server service.
- Put reusable UI in `components/` and shared server infrastructure such as database and session access in `server/` or `lib/server/`. Keep server-only modules out of client bundles.
- Prefer Server Components by default. Use Client Components where interactivity or browser APIs require them.

## Clean Code and SOLID

- Give components, functions, and modules one clear responsibility. Use domain names and explicit contracts. Compose focused modules instead of growing condition-heavy components.
- Keep business rules independent of UI, HTTP, and storage details. Use narrow interfaces where multiple implementations or a real dependency boundary justify them. Introduce abstractions when they solve a concrete need.
- Reuse existing code when the behavior is genuinely shared. Keep the implementation readable and remove dead code.
- Validate external inputs at server boundaries. Keep authorization and ownership checks server-side before accessing private data.
- Follow the plan's mobile-first approach. Keep Persian RTL and English LTR working when changing shared UI.

## Delivery

- Use a separate branch per feature and make small, meaningful commits. Merge with `--no-ff` and retain feature branches.
- Run the available lint, type-check, build, and relevant test commands for the change. Verify the affected behavior through its normal entry point.
- Use Playwright for browser-level coverage of critical user flows, permissions, and mobile or bilingual behavior.

## Development skills

- Use UI UX Pro Max when designing or reviewing user-facing changes. Apply relevant accessibility and mobile guidance alongside CarCare's Persian RTL and English LTR requirements.
- Use the local Graphify code graph to trace dependencies across features when it helps. Refresh it with `graphify update .` after relevant structural changes.

## Context and tool efficiency

- Read only the relevant guidance and source sections. Start with targeted searches and batch independent reads.
- Keep tool output short. Summarize successful checks and capture only the diagnostics needed for failures.
- Avoid duplicate reads and frequent polling. Run the required checks for the change and rerun only those affected by a fix.
- Keep progress updates and final summaries concise.
