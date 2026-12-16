# ADR-0015 — Code file size and public module type imports

**ACCEPTED** · v1 · 2026-12-16

## Decision

- Add a 200-physical-line maximum to STD-009 for hand-authored JavaScript, TypeScript, stylesheets, shell scripts/hooks, Prisma schemas and executable GitHub workflow/action definitions. Count comments and blank lines. A trailing newline terminates the last line. Format the code normally and split it by responsibility.
- Generated output, lockfiles, structured data/configuration and all Prisma migration SQL are outside this size rule. Review each migration for scope, atomicity and data safety through the existing migration review. Applied migrations remain immutable. A future exception for an in-scope file uses the existing exception procedure.
- Reduce the current authored overages before enforcing the ceiling in the existing Engineering quality check. Count tracked and nonignored untracked code using the existing safe scan. Use no size baseline or automatic suppression.
- Apply ARC-007 to cross-capability type imports through a deliberate, named export in the owning capability's root `index` or `public-types` file. An internal runtime dependency arrives through existing server-only composition. Keep the exact ADR-0002 inert error allowance. Shared runtime schemas belong in `src/contracts` when data crosses a trust boundary. A module with only internal consumers needs no public entry point.

## Evidence and trade-offs

The assessment found 42 authored files over 200 lines, including files that combined independent UI stages, payment responsibilities and verification tooling. A physical limit is predictable to enforce and requires review to avoid needless fragmentation. Keep single transactions, retry invariants, stylesheet order and feature ownership intact. The structural import scan found six type-only cross-capability dependencies and zero direct runtime edges. Named type exports document the existing dependency without moving runtime assembly or inventing additional services.

## Owner decision and scope

Freeman selected “Reduce all existing over-limit files first, then enforce the cap” and “Review all migration SQL separately from the line limit” in the assessment. The follow-up authorises implementation of the presented approach and delegates routine choices: “Go ahead and implement all this until done and all boxes have been ticked. Apply your judgement accordingly.” Scope covers the STD-009 revision, ARC-007 public type checking and behaviour-preserving cleanup. The existing [change control](../../engineering/CHANGE_CONTROL.md), exact ADR-0002 exception and human merge still apply.

## Verification

Check the complete inventory and test the 200/201 boundary, sensitive and generated path exclusion, and named type imports versus private or runtime imports. Run canonical quality and relevant acceptance with the exact integrated checkout. Keep local test evidence distinct from the hosted required check.
