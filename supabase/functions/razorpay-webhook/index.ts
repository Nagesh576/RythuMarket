// Supabase Edge Function: razorpay-webhook
// Verifies Razorpay webhook HMAC-SHA256 signature and reconciles payment/refund events
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

async function computeHmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';
  if (!webhookSecret) {
    return new Response('Webhook secret not configured', { status: 503 });
  }

  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const rawBody = await req.text();
  const expected = await computeHmacSha256Hex(webhookSecret, rawBody);

  if (expected !== signature) {
    return new Response('Invalid webhook signature', { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const adminClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const paymentEntity = event?.payload?.payment?.entity;
  if (event.event === 'payment.captured' && paymentEntity?.order_id) {
    await adminClient
      .from('payments')
      .update({
        provider_payment_id: paymentEntity.id,
        status: 'captured',
        verified_at: new Date().toISOString(),
        raw_payload: event,
      })
      .eq('provider_order_id', paymentEntity.order_id);
  } else if (event.event === 'payment.failed' && paymentEntity?.order_id) {
    await adminClient
      .from('payments')
      .update({
        status: 'failed',
        failure_reason: paymentEntity.error_description ?? 'Payment failed',
        raw_payload: event,
      })
      .eq('provider_order_id', paymentEntity.order_id);
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
