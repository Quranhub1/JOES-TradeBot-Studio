import Stripe from "npm:stripe@^22";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") || "";
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const statusForStripe = (status: string) => {
  if (status === "active" || status === "trialing") return "active";
  if (status === "canceled") return "canceled";
  if (status === "past_due" || status === "unpaid" || status === "paused") return "past_due";
  if (status === "incomplete_expired") return "expired";
  return "pending";
};
const iso = (seconds?: number | null) => seconds ? new Date(seconds * 1000).toISOString() : null;
const periodBounds = (subscription: Stripe.Subscription) => {
  const items = subscription.items?.data || [];
  const starts = items.map(item => item.current_period_start).filter((value): value is number => typeof value === "number");
  const ends = items.map(item => item.current_period_end).filter((value): value is number => typeof value === "number");
  return {
    start: starts.length ? Math.min(...starts) : null,
    end: ends.length ? Math.max(...ends) : null,
  };
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!stripeKey || !webhookSecret || !Deno.env.get("SUPABASE_URL") || !Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
    console.error("Stripe webhook environment is incomplete.");
    return new Response("Webhook is not configured", { status: 503 });
  }
  const stripe = new Stripe(stripeKey);
  const signature = req.headers.get("stripe-signature") || "";
  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(rawBody, signature, webhookSecret, undefined, cryptoProvider);
  } catch (error) {
    console.error("Stripe signature verification failed:", error);
    return new Response("Invalid signature", { status: 400 });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: inserted, error: insertError } = await admin
    .from("billing_events")
    .insert({ provider: "stripe", provider_event_id: event.id, event_type: event.type })
    .select("id")
    .maybeSingle();
  if (insertError && insertError.code !== "23505") {
    console.error("Could not record Stripe event:", insertError);
    return new Response("Could not record event", { status: 500 });
  }
  const { data: existing, error: lookupError } = await admin
    .from("billing_events")
    .select("id,processed_at")
    .eq("provider", "stripe")
    .eq("provider_event_id", event.id)
    .maybeSingle();
  if (lookupError || !existing) return new Response("Could not load event record", { status: 500 });
  if (!inserted && existing.processed_at) return Response.json({ received: true, duplicate: true });

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const eventSession = event.data.object as Stripe.Checkout.Session;
      const session = await stripe.checkout.sessions.retrieve(eventSession.id, { expand: ["line_items.data.price"] });
      const metadata = session.metadata || {};
      const userId = metadata.user_id || session.client_reference_id;
      const planKey = metadata.plan_key;
      const purchaseType = metadata.purchase_type;
      if (!userId || (session.client_reference_id && session.client_reference_id !== userId) || !["starter", "professional", "business"].includes(planKey || "") || !["monthly", "lifetime"].includes(purchaseType || "")) {
        throw new Error("Checkout session is missing valid customer or product metadata.");
      }
      const priceEnvKey = `STRIPE_PRICE_${planKey!.toUpperCase()}_${purchaseType!.toUpperCase()}`;
      const expectedPriceId = Deno.env.get(priceEnvKey);
      const lineItems = session.line_items?.data || [];
      const firstPrice = lineItems[0]?.price;
      const actualPriceId = typeof firstPrice === "string" ? firstPrice : firstPrice?.id;
      const expectedMode = purchaseType === "monthly" ? "subscription" : "payment";
      if (!expectedPriceId || session.mode !== expectedMode || lineItems.length !== 1 || lineItems[0].quantity !== 1 || actualPriceId !== expectedPriceId) {
        throw new Error("Checkout session price or payment mode does not match the configured product mapping.");
      }
      if (purchaseType === "lifetime" && session.payment_status !== "paid") {
        // Delayed payment methods are granted only by checkout.session.async_payment_succeeded.
        const { error: markPendingError } = await admin.from("billing_events").update({ processed_at: new Date().toISOString() }).eq("id", existing.id);
        if (markPendingError) throw markPendingError;
        return Response.json({ received: true, awaitingPayment: true });
      }
      let subscriptionId: string | null = null;
      let startsAt = iso(session.created);
      let endsAt: string | null = null;
      let licenseStatus = session.payment_status === "paid" ? "active" : "pending";
      if (purchaseType === "monthly") {
        subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id || null;
        if (!subscriptionId) throw new Error("Subscription checkout has no subscription identifier.");
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const period = periodBounds(subscription);
        startsAt = iso(period.start) || startsAt;
        endsAt = iso(period.end);
        licenseStatus = statusForStripe(subscription.status);
      }
      const conflictTarget = subscriptionId ? "provider_subscription_id" : "provider_checkout_session_id";
      const license = {
        user_id: userId,
        plan_key: planKey,
        purchase_type: purchaseType,
        status: licenseStatus,
        starts_at: startsAt,
        ends_at: endsAt,
        provider: "stripe",
        provider_customer_id: typeof session.customer === "string" ? session.customer : session.customer?.id || null,
        provider_subscription_id: subscriptionId,
        provider_checkout_session_id: session.id,
        updated_at: new Date().toISOString(),
      };
      const { error } = await admin.from("licenses").upsert(license, { onConflict: conflictTarget });
      if (error) throw error;
      await admin.from("audit_events").insert({
        user_id: userId, actor_type: "webhook", action: "license.checkout_processed",
        entity_type: "license", metadata: { stripe_event_id: event.id, plan_key: planKey, purchase_type: purchaseType },
      });
    } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const period = periodBounds(subscription);
      const { error } = await admin.from("licenses").update({
        status: event.type === "customer.subscription.deleted" ? "canceled" : statusForStripe(subscription.status),
        starts_at: iso(period.start),
        ends_at: iso(period.end),
        updated_at: new Date().toISOString(),
      }).eq("provider_subscription_id", subscription.id);
      if (error) throw error;
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const invoiceAny = invoice as unknown as { subscription?: string | Stripe.Subscription | null; parent?: { subscription_details?: { subscription?: string | Stripe.Subscription | null } } };
      const sub = invoiceAny.subscription || invoiceAny.parent?.subscription_details?.subscription;
      const subscriptionId = typeof sub === "string" ? sub : sub?.id;
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const period = periodBounds(subscription);
        const { error } = await admin.from("licenses").update({
          status: event.type === "invoice.paid" ? statusForStripe(subscription.status) : "past_due",
          ends_at: iso(period.end),
          updated_at: new Date().toISOString(),
        }).eq("provider_subscription_id", subscriptionId);
        if (error) throw error;
      }
    }

    const { error: markError } = await admin.from("billing_events").update({ processed_at: new Date().toISOString() }).eq("id", existing.id);
    if (markError) throw markError;
    return Response.json({ received: true });
  } catch (error) {
    console.error("Stripe event processing failed; Stripe may retry:", event.id, error);
    return new Response("Event processing failed", { status: 500 });
  }
});
