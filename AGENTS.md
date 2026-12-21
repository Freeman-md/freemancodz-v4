# Repository engineering standards

## Canonical guidance

Read the current sources, not a prior agent summary:

- [Architecture](docs/architecture/ARCHITECTURE.md) defines approved ownership, dependencies, flows and ARC rules; [ADR registry](docs/architecture/adr/README.md) records decision scope, rationale and the shared approval lifecycle.
- [Coding standards](docs/engineering/CODING_STANDARDS.md) define approved STD conventions and their verification methods.
- [Compliance baseline](docs/engineering/COMPLIANCE_BASELINE.md) identifies precise existing debt and unverified areas; [exceptions](docs/engineering/EXCEPTIONS.md) alone records evidenced exception scope. Legacy debt is not a waiver, and a non-regression result is not full compliance.
- [Controls audit](docs/engineering/CONTROLS_AUDIT.md) and [setup status](docs/engineering/ENGINEERING_SETUP_STATUS.md) distinguish executed evidence, missing gates and future work. [Owner decisions](docs/engineering/setup/APPROVALS.md) preserve exact approvals; agent review or tests cannot replace them.
- [Milestone integration](docs/engineering/MILESTONE_INTEGRATION.md) connects the existing global authoring/execution skills to this repository's approval, snapshot, verification and [independent review](docs/engineering/REVIEW_PROTOCOL.md) checkpoints. It adds no parallel workflow.
- [Change control](docs/engineering/CHANGE_CONTROL.md) is the shared proposal, owner-decision, propagation, exception and supersession procedure for setup, reconciliation and milestones.

Apply platform/security constraints and explicit owner instructions first, then these repository instructions and accepted contracts/ADRs, then skill guidance and the active task/milestone within that scope. The architecture skill is the practical entry point to the accepted architecture, not a parallel authority. Proposed decisions, source drift and unrelated template examples are not approved rules or exceptions.

## Ordinary changes

Use the [README documentation index](README.md#documentation) to find setup or domain guidance. Follow the same architecture, code and verification standards for ordinary work. The current task sets the review scope.

- Inspect the normal entry point and applicable rules, implement a focused change, and verify the affected behavior. Use the full quality command for application changes and browser acceptance when a visitor journey changes.
- When Git publication is authorised, group commits by purpose and open a draft PR. Give the owner a testable preview or repro, matching verification, and any exact blocker and resumption step. The owner merges by default.
- Apply the [200-line code file standard](docs/engineering/CODING_STANDARDS.md#application-notes-and-justified-limits) and keep changes inside their owning module. The source check validates the file limit and public module type imports.

## Before changing code

- Identify the user outcome, normal entry point, relevant data flow, and existing tests. Read nearby code and reuse the established pattern when it serves the requirement.
- Inspect the applicable ARC/STD rules, related accepted ADRs and exact exception scope before editing; identify effects on dependencies, trust boundaries, transactions, failure paths and tests. Do not expand a known legacy violation or add a suppression/rule override silently.
- Keep the change focused. Prefer direct code, existing dependencies, and deletion of replaced code. Add a file, interface, or dependency when it owns a real responsibility or materially improves correctness, clarity, or testing.
- For a proposed feature or architectural decision, test the underlying assumption before building infrastructure. For an approved implementation, proceed unless you find a material correctness, security, or product issue.
- Preserve existing caller behavior and data unless the request changes them. Consider retries, partial failures, concurrency, and older records where relevant.

Hosted feature-branch testing follows the [Hosted Preview guidance](docs/integrations.md#hosted-preview).

## Next.js and project conventions

- Before planning, editing, or reviewing Next.js code, read [the Next.js architecture skill](.agents/skills/nextjs-architecture/SKILL.md) and its linked accepted architecture/standards. Check the design before writing code and again during review. Get explicit approval through the shared ADR contract for exceptions.
- Check the installed Next.js version. Use its bundled official docs in `node_modules/next/dist/docs` for framework-specific decisions, and current official docs when the bundled docs are unavailable or incomplete. Distinguish framework requirements from project conventions.
- Service pages inherit the service frame from their segment layout. Use shared app UI and follow the service-page convention in [coding standards](docs/engineering/CODING_STANDARDS.md#service-pages-std-013-and-std-014).
- Follow conventions across the whole feature, including file placement, tool definitions, schemas, provider wiring, and tests. Keep composition in the composition root. Keep shared runtime capabilities independent of plugins and put product rules in the feature that owns them.
- Validate input at trust boundaries and infer types from the runtime schema. Keep request handlers bounded and persist work that must survive requests, retries, or restarts. Use the central environment module for runtime configuration.
- Keep Prisma migrations as the schema source of truth and the database seed workflow as the source for published content. Preserve applied migrations and use a new migration for schema changes.
- Consult the existing [Supabase skill](.agents/skills/supabase/SKILL.md) or [PostgreSQL guidance](.agents/skills/supabase-postgres-best-practices/SKILL.md) for relevant platform/query work. Their generic direct-schema/Supabase-migration instructions are subordinate to this repository's Prisma migration authority, target verification and secret restrictions; they do not authorise direct hosted schema changes or a second migration history.

## Architectural decisions and exceptions

- The orchestrator MUST classify impact during milestone authoring/planning as `NONE`, `EXISTING APPROVED ADR`, or `NEW/REVISED ADR REQUIRED`, cite exact accepted scope/evidence and identify affected/blocked tasks. The executor MUST independently reassess before affected implementation and on consequential discoveries.
- New/revised architecture or any exception requires a proposed ADR under the shared registry before affected work. The executor stops dependent implementation and escalates through the orchestrator; unrelated work may continue only if it does not constrain the decision. Do not resolve a conflict by silently changing a standard or widening an exception.
- The orchestrator presents the problem, recommendation, alternatives/trade-offs, rule/ADR IDs and exact blocked work; records owner `APPROVE` / `REVISE` / `REJECT` evidence, date/version/scope and affected tasks; and propagates accepted contracts, task/check requirements and a matching executor-acknowledged handoff before resumption. Revision/rejection returns dependent work for replanning.
- Independent review MUST verify approval coverage and revision-matched evidence before implementation PASS/READY FOR MERGE. Architecture/standards approval never implies separate owner merge, release or hosted-change authorisation. Routine compliant work needs no new ADR. Reuse the existing milestone workflow; do not create another approval process.

## Clean code

- Give each module one coherent responsibility. Prefer explicit names, small functions, early returns, and straightforward control flow. Keep a private helper near its caller when that makes the flow easier to read.
- Keep route files focused on handling input and choosing the response. Extract substantial views into route-local `_components` and group related feature constants in a feature-local `constants.ts` when the split makes the flow easier to read.
- Apply KISS, YAGNI, DRY, and SOLID as design principles. Reuse logic that shares a responsibility. Introduce abstraction or indirection when it solves an actual problem. Use the architecture skill's dependency injection conventions.
- Remove dead code, obsolete imports, stale documentation, and temporary diagnostics with the change that replaces them. Comments explain decisions and constraints. Record deferred work in an issue, contract, or documented limitation.
- Handle expected failures explicitly. Use safe, actionable errors. Keep raw provider responses, database errors, stack traces, and sensitive values out of client responses and logs. Fix lint and type errors at the source.
- Use the repository's naming, formatting, and import conventions. Enforce stable boundaries with focused lint checks when a rule can catch violations reliably.

## Security and workspace safety

- Never inspect secret files or output credentials. Use documented variable names and non-secret examples. Keep secrets server-side and use `NEXT_PUBLIC_` only for intentionally public values.
- Check the working tree before editing and preserve unrelated user changes. Commit, push, merge, or alter remote branches only as authorized. Use project branch naming without a `codex/` prefix.
- Follow the requested deployment scope. Verify database targets before any write and rehearse destructive changes on disposable data.

## Verification

- Test observable behavior and important boundaries. Use small injected fakes for provider and clock behavior and disposable databases for persistence or concurrency. Add focused regression coverage where the change introduces a case existing tests miss.
- At implementation-milestone handoff and for a complete application change, run `npm run verify` with the [verification contract](docs/engineering/VERIFICATION_CONTRACT.md) prerequisites. It includes Prisma validation/generation, architecture/format/lint/types, unit/tooling/real disposable database suites and an unmodified-source production build. Validate its outside-checkout report with `npm run verify:evidence -- quality /outside/quality.json` in the exact tested checkout.
- Run `npm run verify:acceptance` and validate its report when the milestone requires the implemented browser workflows; add other contract-specific tests where this coverage is insufficient. Current focused diagnostics include `npm run test:unit`, `npm run test:engineering`, `npm run test:database` and `npm run test:browser:portfolio`. Raw `npm test` can skip DB cases and omits the portfolio DB suite; it is not the canonical gate. Required skips, absent prerequisites or stale/malformed evidence prevent completion. Documentation-only work uses proportionate checks and explicitly bounded reuse of unchanged runtime evidence.
- Preflight commands for implicit secret-file loading and writes. For read-only typechecking, `npm run typecheck -- --incremental false` avoids cache writes. For changed documentation, use the installed `node_modules/.bin/prettier --check` with explicit safe paths. Broad `npm run format` rewrites files; broad `npm run format:check` is not a safe secret-file scan policy. Do not waive a blocked check or run it against an unknown target.
- [Quality gates](docs/engineering/QUALITY_GATES.md), [gate validation](docs/engineering/GATE_VALIDATION.md) and the current setup ledger distinguish actual local execution from hosted proof. Inspect current hosted runs/settings when required; historical configuration, a local hook or a quality receipt alone cannot establish enforced merge protection or release readiness.
- Review the diff for scope, ownership, client/server imports, duplication, regressions, and error paths. Report the commands, outcomes, and anything still unverified. Use the architecture skill's completion format for Next.js changes.

## Milestones

- **Run Active Milestone** and **Resume Active Milestone** invoke the global `milestone-workflow` skill. Use the active contract, preserve its review count, and delegate independent review. The owner merges by default. An executor may merge when the frozen contract records explicit owner authorisation and every [conditional merge gate](docs/engineering/MILESTONE_INTEGRATION.md#conditional-executor-merge) passes.
- Apply [the repository milestone checkpoints](docs/engineering/MILESTONE_INTEGRATION.md) during authoring, planning, independent executor assessment/discovery, review and merge handoff. Bind exact base/target, safe full diff/index/unstaged/untracked identity and the frozen contract separately from the bounded quality digest. Unresolved required ADR approval/propagation, missing independent review or unmatched mandatory evidence prevents READY.
- **Sync After Merge** invokes that skill’s synchronization path. For ordinary work, supply the merged PR URL or number. Verify the repository and base, fast-forward safely and preserve local work.
- Creating or amending a milestone invokes the global `milestone-authoring` skill. The only active contract is `.agents/milestones/active.md` in the current worktree. Keep it locally ignored and freeze the contract in the PR. Completed contracts live in `.agents/milestones/archive/`.
- Keep one branch and one PR per milestone. Preserve acceptance checkboxes and review history. Activate a new contract before beginning its work. Ordinary coding requests follow their own authorized scope.
- Apply platform and security constraints first, then these repository instructions and accepted contracts/ADRs with their skill guidance, then the active contract and workflow. Verify PR claims against the code and test evidence.
