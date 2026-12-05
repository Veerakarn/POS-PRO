# Role and Permission Separation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate staff access by restaurant role, including distinct kitchen/bar pages and cashier-vs-manager payment authority.

**Architecture:** Extend the existing JSON-backed permission catalog and branch-scoped authorization helpers. Reuse the kitchen display UI with a work-area mode, while adding a separate bar route and server-side station validation. Apply granular permissions to page/action guards and UI controls; retain legacy custom-role behavior with an explicit compatibility path.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Prisma/PostgreSQL, Node built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-05-role-permission-separation.md`

## Global Constraints

- Read applicable `node_modules/next/dist/docs/` guidance before changing Next.js APIs or routes.
- Every server action remains an authorization boundary and validates branch/resource ownership.
- Permissions remain branch-scoped except existing organization-level permissions.
- New branch-scoped keys are `bar.view`, `kitchen.manage`, `payment.receive`, `bill.split`, `bill.discount`, `order.cancel`, `bill.void`, `payment.refund`, `sales.view`, `cashshift.operate`, `cashshift.manage`, and `payment.configure`.
- Do not silently grant new permissions to custom roles.
- Use test-first changes and preserve existing behavior outside the agreed access boundaries.

## Review Focus

- A bar user must not see or update kitchen stations by altering `stationId` or route parameters.
- A cashier must not receive manager-only actions through a direct server-action request.
- Cashier shift access must not reveal another employee's shift details.
- A branch-scoped role must not obtain access in another branch; owner/global scopes remain intact.
- Existing custom roles with legacy payment permission must keep their effective access until explicitly edited and be distinguishable in the role editor.

---

### Task 1: Permission catalog and authorization defaults

**Files:** `src/lib/permissions.ts`, `src/lib/authorization.ts`, `src/lib/auth.ts`, `src/components/staff-management.tsx`, `tests/auth-permissions.test.cjs`

- [x] Add failing tests for separate `kitchen.view` / `bar.view`, new payment permission checks, branch scope, default route, role templates, and known legacy role resolution.
- [x] Run `npm run test:auth` and verify the new assertions fail for the missing behavior.
- [x] Add the new permission keys to `permissionCatalog`; keep `payment.manage` marked as deprecated compatibility access. Add role templates `ผู้จัดการสาขา`, `แคชเชียร์`, `พนักงานบริการ`, `ครัว`, `บาร์`, `สต็อก`, and `บัญชี`; ensure Owner resolves to all permissions, manager includes both production permissions, and cashier excludes `bill.discount`, `order.cancel`, `bill.void`, and `payment.refund`.
- [x] Run `npm run test:auth` and verify all assertions pass.
- [x] Refactor permission mapping only after tests are green.

### Task 2: Separate production work areas

**Files:** `src/app/kitchen/page.tsx`, `src/app/kitchen/[branchId]/page.tsx`, new `src/app/bar/page.tsx`, new `src/app/bar/[branchId]/page.tsx`, `src/app/kitchen/actions.ts`, `src/components/kitchen-display-client.tsx`, `src/components/app-shell.tsx`, `src/lib/authorization.ts`, tests for production access.

- [x] Add failing tests for bar default routing and station-area authorization.
- [x] Run the focused tests to verify they fail for missing bar access and filtering.
- [x] Add a separate bar route, station-kind filtering, work-area-specific labels/controls, and matching action guards; only kitchen can update unrouted items and only managers can change tracking settings.
- [x] Add both production links based on permission; verify kitchen and bar users land on their own page and manager gets both.
- [x] Run `npm run test:auth` and the focused kitchen suite (`node --test tests/kitchen-progress.test.cjs`; no npm alias exists).

### Task 3: Granular POS and money permissions

**Files:** `src/app/pos/actions.ts`, `src/app/pos/[branchId]/page.tsx`, `src/components/counter-pos-live-client.tsx`, `src/components/counter-billing-controls.tsx`, `src/app/sales/page.tsx`, `src/app/sales/actions.ts`, `src/components/sales-management.tsx`, `src/app/shifts/page.tsx`, `src/app/shifts/actions.ts`, `src/components/shift-management.tsx`, `src/app/tax-invoices/[invoiceId]/page.tsx`, `src/app/settings/tax/page.tsx`, `src/app/settings/commerce/actions.ts`, `src/app/dashboard/page.tsx`, permission tests.

- [x] Add failing tests for cashier receive/split/own-shift permissions and manager-only discount, cancellation, bill void, refund, payment configuration, and shift administration.
- [x] Run focused tests and verify they fail before changing guards.
- [x] Replace broad payment guards with action-specific permission checks; gate controls in the UI; scope cashier shift history to the signed-in cashier and separate read-only sales access from refunds.
- [x] Run focused tests and confirm access boundaries pass.

### Task 4: Full verification

- [x] Run `npm run test:auth`, the focused kitchen suite (`node --test tests/kitchen-progress.test.cjs`), and applicable focused tests.
- [x] Run `npm run check`, targeted ESLint, `git diff --check`, and `npm run build`.
- [x] Review all `requirePermission` calls for legacy broad permissions and confirm no route/action was omitted.
