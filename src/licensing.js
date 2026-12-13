export const PLANS = Object.freeze({
  basic: { name: "Basic", monthly: 50000, lifetime: 300000, features: ["One bot licence", "Core strategy settings", "Community support"] },
  standard: { name: "Standard", monthly: 100000, lifetime: 600000, features: ["One bot licence", "Advanced risk controls", "Priority support"] },
  advanced: { name: "Advanced", monthly: 200000, lifetime: 1200000, features: ["One bot licence", "Advanced configuration", "Backtest report and priority support"] }
});

export const LICENCE_TYPES = Object.freeze(["subscription", "lifetime"]);

export function addOneMonth(date) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

export function createLicence({ customer, email, bot, plan, type, now = new Date(), id = crypto.randomUUID(), key = generateLicenceKey() }) {
  if (!customer?.trim() || !email?.trim() || !bot?.trim()) throw new Error("Customer, email and bot are required.");
  if (!Object.hasOwn(PLANS, plan)) throw new Error("Select a valid plan.");
  if (!LICENCE_TYPES.includes(type)) throw new Error("Select a valid licence type.");
  const issuedAt = new Date(now);
  if (Number.isNaN(issuedAt.getTime())) throw new Error("Invalid issue date.");
  return {
    id, key, customer: customer.trim(), email: email.trim().toLowerCase(), bot: bot.trim(),
    plan, planName: PLANS[plan].name, type, status: "active",
    issuedAt: issuedAt.toISOString(),
    expiresAt: type === "subscription" ? addOneMonth(issuedAt).toISOString() : null
  };
}

export function isLicenceActive(licence, now = new Date()) {
  if (!licence || licence.status !== "active") return false;
  if (licence.type === "lifetime") return true;
  if (licence.type !== "subscription" || !licence.expiresAt) return false;
  return new Date(licence.expiresAt).getTime() > new Date(now).getTime();
}

export function generateLicenceKey() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, value => value.toString(16).padStart(2, "0").toUpperCase()).join("");
  return `JOES-${token.slice(0, 8)}-${token.slice(8, 16)}-${token.slice(16)}`;
}

export function formatUGX(amount) {
  return new Intl.NumberFormat("en-UG", { style: "currency", currency: "UGX", maximumFractionDigits: 0 }).format(amount);
}
