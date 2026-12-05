# Role and Permission Separation

## Intent

Give each restaurant position only the pages and actions needed for its work. Keep one application and its existing branch-scoped role assignment model; make authorization apply to navigation, pages, and server actions.

## Decisions from the owner

- Kitchen and bar must be separate pages with separate permissions.
- A branch manager can access both production pages; the owner can access everything.
- A cashier can receive payment, close a bill, split a bill, and operate their own cash shift.
- A cashier cannot issue refunds, cancel order items or bills, or apply discounts. Those exception actions belong to the branch manager.
- Continue using the current role/assignment system; keep store-created custom roles intact and provide granular permissions for review/editing.

## Proposed role defaults

- Owner: all permissions, all branches.
- Branch manager: all branch operations, both kitchen and bar, payment exceptions, sales, and shift administration; organization-wide setup remains separate.
- Cashier: Counter POS, table requests, payment receipt, bill splitting, own shift operation.
- Service: Counter POS order entry and table requests, without payment/refund controls.
- Kitchen: kitchen page and kitchen order status actions only.
- Bar: bar page and bar order status actions only.
- Stock: inventory operations; reports remain an optional separate grant.
- Accountant: read-only reports and sales; no refund action.

These are defaults, not hard-coded user identities. Multiple role assignments continue to combine permissions, and branch assignments continue to limit branch access.

## Permission and behavior changes

- Split `kitchen.view` from a new `bar.view`; route and server action checks must match the production area and station kind.
- Keep `pos.use` for order entry; add branch-scoped permissions `kitchen.manage`, `bar.view`, `payment.receive`, `bill.split`, `bill.discount`, `order.cancel`, `bill.void`, `payment.refund`, `sales.view`, `cashshift.operate`, `cashshift.manage`, and `payment.configure`.
- `payment.manage` remains a deprecated compatibility permission for existing custom roles only; new templates use granular keys. The role editor must make this legacy grant explicit so owners can remove it.
- Require permission checks inside every server action, not only in the UI. Hide unavailable navigation and controls.
- Cashiers see only their own shift; managers can administer branch shifts and payment methods.
- Sales is read-only with `sales.view`; refund is a separate manager permission.
- Preserve branch scoping and role union behavior.
- Legacy Owner and known standard roles receive compatible granular effective permissions. Legacy custom roles retain their existing broad payment permission and are clearly marked for owner review; no silent privilege expansion is allowed.

## Non-goals

- Separate deployments or separate applications per job title.
- User-specific permission overrides outside roles.
- Inventory/page redesign unrelated to authorization.
- Automatically assigning existing bar staff by guessing from employee names.

## Approaches

1. Reuse current coarse permissions: smallest change, but cannot separate kitchen/bar or high-risk payment actions.
2. Add fine-grained permissions within the current app (selected): preserves the current account and branch model while isolating pages and sensitive actions.
3. Build separate applications: unnecessary duplication and a worse fit for the existing RBAC foundation.

## Implementation calls

- A shared production-board component may be reused, but kitchen and bar have distinct routes, navigation entries, data filters, and server authorization.
- Unrouted orders appear on the kitchen page only; bar users cannot update kitchen stations by changing request parameters.
- Existing custom roles are not automatically reinterpreted by name. Legacy broad permissions remain visible as a compatibility grant until an owner edits them.
- Add focused tests for permission checks/templates, route selection, and restricted payment operations, then run the existing auth, kitchen-progress, type, and lint checks.
