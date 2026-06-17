import assert from "node:assert/strict";
import {
  filterApplications,
  generateStoreId,
  merchantApplications,
  summarizeApplications,
  transitionMerchant
} from "../app-core.mjs";

const base = structuredClone(merchantApplications);

const summary = summarizeApplications(base);
assert.equal(summary.pending_review, 1);
assert.equal(summary.approved, 1);
assert.equal(summary.rejected, 1);
assert.equal(summary.suspended, 1);
assert.equal(summary.changes_requested, 1);

const filtered = filterApplications(base, {
  query: "kopitiam",
  status: "pending_review",
  category: "Food & Beverage"
});
assert.equal(filtered.length, 1);
assert.equal(filtered[0].storeName, "Harbour Kopitiam");

const approved = transitionMerchant(base[0], "approve", {
  adminId: "ADM-001",
  role: "super_admin",
  notes: "Basic KYC verified.",
  existingApplications: base,
  now: new Date("2026-06-01T08:00:00+08:00")
});
assert.equal(approved.status, "approved");
assert.match(approved.merchantId, /^RB-SDK-260601-\d{3}$/);
assert.equal(approved.notification, "Approval sent with store ID");

assert.throws(
  () =>
    transitionMerchant(base[0], "reject", {
      adminId: "ADM-001",
      role: "super_admin",
      notes: "",
      existingApplications: base
    }),
  /rejection reason/i
);

assert.throws(
  () =>
    transitionMerchant(base[0], "approve", {
      adminId: "ADM-003",
      role: "support_admin",
      notes: "Trying to approve",
      existingApplications: base
    }),
  /cannot perform/i
);

assert.throws(
  () =>
    transitionMerchant(base[0], "suspend", {
      adminId: "ADM-001",
      role: "super_admin",
      notes: "Invalid suspension",
      existingApplications: base
    }),
  /only approved/i
);

const suspended = transitionMerchant(base[2], "suspend", {
  adminId: "ADM-001",
  role: "super_admin",
  notes: "Suspicious reward activity requires review.",
  existingApplications: base
});
assert.equal(suspended.status, "suspended");

const id = generateStoreId(
  [
    ...base,
    { merchantId: "RB-SDK-260601-001" },
    { merchantId: "RB-SDK-260601-002" }
  ],
  new Date("2026-06-01T08:00:00+08:00")
);
assert.equal(id, "RB-SDK-260601-003");

const overflowId = generateStoreId(
  [
    ...base,
    ...Array.from({ length: 999 }, (_, index) => ({
      merchantId: `RB-SDK-260601-${String(index + 1).padStart(3, "0")}`
    }))
  ],
  new Date("2026-06-01T08:00:00+08:00")
);
assert.equal(overflowId, "RB-SDK-260602-001");

console.log("Merchant approval tests passed.");
