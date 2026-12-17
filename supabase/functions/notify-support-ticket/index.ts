// Supabase Edge Function: notify-support-ticket
// Emails user details & contact message to rythumarket07@gmail.com via Resend API
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEFAULT_NOTIFY_EMAIL = 'rythumarket07@gmail.com';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';
    const notifyTo = Deno.env.get('SUPPORT_NOTIFY_EMAIL') || DEFAULT_NOTIFY_EMAIL;
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'RythuMarket <onboarding@resend.dev>';

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { ticket_id, subject, category, description } = await req.json();
    const { data: profile } = await adminClient
      .from('profiles')
      .select('full_name, email, phone')
      .eq('id', userData.user.id)
      .maybeSingle();

    const senderName = profile?.full_name || 'RythuMarket User';
    const senderEmail = profile?.email || userData.user.email || 'Not provided';
    const senderPhone = profile?.phone || 'Not provided';

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({
          sent: false,
          to: notifyTo,
          message:
            'Ticket saved in database. Set RESEND_API_KEY in Supabase Edge Function secrets to deliver email notifications to rythumarket07@gmail.com.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dcfce7; border-radius: 12px; overflow: hidden;">
        <div style="background: #166534; color: #ffffff; padding: 18px 24px;">
          <h2 style="margin: 0;">New RythuMarket Support Message</h2>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Category: ${String(category ?? 'other')}</p>
        </div>
        <div style="padding: 20px 24px; color: #1f2937;">
          <h3 style="margin-top: 0; color: #14532d;">User Details</h3>
          <p style="margin: 4px 0;"><strong>Name:</strong> ${senderName}</p>
          <p style="margin: 4px 0;"><strong>Email:</strong> ${senderEmail}</p>
          <p style="margin: 4px 0;"><strong>Phone:</strong> ${senderPhone}</p>
          <p style="margin: 4px 0;"><strong>Ticket ID:</strong> ${ticket_id ?? 'N/A'}</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 16px 0;" />
          <h3 style="margin-top: 0; color: #14532d;">Message</h3>
          <p style="margin: 4px 0;"><strong>Subject:</strong> ${String(subject ?? '')}</p>
          <p style="white-space: pre-wrap; background: #fffdf5; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb;">${String(description ?? '')}</p>
        </div>
      </div>
    `;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [notifyTo],
        reply_to: senderEmail !== 'Not provided' ? senderEmail : undefined,
        subject: `[RythuMarket Support] ${String(subject ?? 'New Message')} — ${senderName}`,
        html: htmlBody,
      }),
    });

    const emailPayload = await emailRes.json();
    if (!emailRes.ok) {
      return new Response(
        JSON.stringify({ sent: false, error: emailPayload?.message ?? 'Email delivery failed' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ sent: true, to: notifyTo, email_id: emailPayload.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ sent: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
