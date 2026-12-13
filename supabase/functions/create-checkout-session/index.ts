import Stripe from "npm:stripe@^22";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://quranhub1.github.io";
const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
};

const json = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin === allowedOrigin ? allowedOrigin : "null" },
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");

  // Browsers send preflight requests without the user's bearer token.
  // Handle OPTIONS before checking environment configuration or authentication.
  if (req.method === "OPTIONS") {
    if (origin !== allowedOrigin) return new Response("Origin not allowed", { status: 403 });
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders, "Access-Control-Allow-Origin": allowedOrigin },
    });
  }

  const appUrl = Deno.env.get("APP_BASE_URL")?.replace(/\/$/, "");
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!appUrl || !stripeKey || !supabaseUrl || !anonKey) {
    return json(503, { error: "Checkout is not configured." }, origin);
  }
  if (req.method !== "POST") return json(405, { error: "Method not allowed." }, origin);
  if (origin !== allowedOrigin) return json(403, { error: "Origin not allowed." }, origin);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json(401, { error: "Sign in before checkout." }, origin);

  let payload: { planKey?: string; purchaseType?: string };
  try { payload = await req.json(); } catch { return json(400, { error: "Invalid request body." }, origin); }

  const plans: Record<string, { monthly: string | undefined; lifetime: string | undefined }> = {
    starter: { monthly: Deno.env.get("STRIPE_PRICE_STARTER_MONTHLY"), lifetime: Deno.env.get("STRIPE_PRICE_STARTER_LIFETIME") },
    professional: { monthly: Deno.env.get("STRIPE_PRICE_PROFESSIONAL_MONTHLY"), lifetime: Deno.env.get("STRIPE_PRICE_PROFESSIONAL_LIFETIME") },
    business: { monthly: Deno.env.get("STRIPE_PRICE_BUSINESS_MONTHLY"), lifetime: Deno.env.get("STRIPE_PRICE_BUSINESS_LIFETIME") },
  };
  const planKey = payload.planKey || "";
  const purchaseType = payload.purchaseType || "";
  if (!Object.hasOwn(plans, planKey) || !["monthly", "lifetime"].includes(purchaseType)) {
    return json(400, { error: "Choose a valid plan and billing type." }, origin);
  }
  const priceId = plans[planKey][purchaseType as "monthly" | "lifetime"];
  if (!priceId) return json(503, { error: "This plan is not configured for checkout yet." }, origin);

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userResult, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userResult.user?.id || !userResult.user.email) {
    return json(401, { error: "Your session is invalid or your account has no email address." }, origin);
  }

  try {
    const stripe = new Stripe(stripeKey);
    const expectedAmounts: Record<string, Record<string, number>> = {
      starter: { monthly: 1900, lifetime: 19900 },
      professional: { monthly: 4900, lifetime: 49900 },
      business: { monthly: 14900, lifetime: 149900 },
    };
    const price = await stripe.prices.retrieve(priceId);
    const recurringMatches = purchaseType === "monthly"
      ? price.recurring?.interval === "month" && price.recurring.interval_count === 1
      : price.type === "one_time" && !price.recurring;
    if (!price.active || price.currency !== "usd" || price.unit_amount !== expectedAmounts[planKey][purchaseType as "monthly" | "lifetime"] || !recurringMatches) {
      console.error("Configured Stripe price does not match the published plan:", planKey, purchaseType, price.id);
      return json(503, { error: "The configured price is not valid for this plan. Checkout has been paused." }, origin);
    }
    const session = await stripe.checkout.sessions.create({
      mode: purchaseType === "monthly" ? "subscription" : "payment",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: userResult.user.email,
      client_reference_id: userResult.user.id,
      metadata: { user_id: userResult.user.id, plan_key: planKey, purchase_type: purchaseType },
      ...(purchaseType === "monthly" ? {
        subscription_data: { metadata: { user_id: userResult.user.id, plan_key: planKey, purchase_type: purchaseType } },
      } : { payment_intent_data: { metadata: { user_id: userResult.user.id, plan_key: planKey, purchase_type: purchaseType } } }),
      success_url: `${appUrl}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}?checkout=cancelled`,
    });
    if (!session.url) return json(502, { error: "The payment provider did not return a checkout URL." }, origin);
    return json(200, { url: session.url }, origin);
  } catch (error) {
    console.error("Stripe checkout creation failed:", error);
    return json(502, { error: "Unable to start checkout. Try again later." }, origin);
  }
});
