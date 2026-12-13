import test from "node:test";
import assert from "node:assert/strict";
import { addOneMonth, createLicence, isLicenceActive, PLANS } from "../src/licensing.js";

test("creates a monthly subscription with a one-month expiry", () => {
  const licence = createLicence({ customer: "Client", email: "CLIENT@example.com", bot: "MT5 Bot", plan: "basic", type: "subscription", now: new Date("2026-01-15T10:00:00.000Z"), id: "test-id", key: "TEST-KEY" });
  assert.equal(licence.email, "client@example.com");
  assert.equal(licence.expiresAt, "2026-02-15T10:00:00.000Z");
  assert.equal(isLicenceActive(licence, new Date("2026-02-01T00:00:00.000Z")), true);
  assert.equal(isLicenceActive(licence, new Date("2026-02-15T10:00:00.000Z")), false);
});

test("creates a lifetime licence without an expiry", () => {
  const licence = createLicence({ customer: "Client", email: "client@example.com", bot: "MT5 Bot", plan: "standard", type: "lifetime", now: new Date("2026-01-15T10:00:00.000Z"), id: "test-id", key: "TEST-KEY" });
  assert.equal(licence.expiresAt, null);
  assert.equal(isLicenceActive(licence, new Date("2036-01-15T10:00:00.000Z")), true);
});

test("rejects missing customer data and unknown plans", () => {
  assert.throws(() => createLicence({ customer: "", email: "x@example.com", bot: "MT5", plan: "basic", type: "subscription" }));
  assert.throws(() => createLicence({ customer: "Client", email: "x@example.com", bot: "MT5", plan: "unknown", type: "subscription" }));
});

test("month arithmetic clamps end-of-month dates", () => {
  assert.equal(addOneMonth(new Date("2026-01-31T00:00:00.000Z")).toISOString(), "2026-02-28T00:00:00.000Z");
});

test("contains the proposed commercial tiers", () => {
  assert.deepEqual(Object.keys(PLANS), ["basic", "standard", "advanced"]);
});
