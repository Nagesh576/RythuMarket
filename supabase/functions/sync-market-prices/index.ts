// Supabase Edge Function: sync-market-prices
// Pulls official Telangana mandi prices from data.gov.in (AGMARKNET) when API key is configured.
// Never fabricates fake market prices when live feed is unavailable.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const apiKey = Deno.env.get('DATA_GOV_IN_API_KEY');
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        available: false,
        message: 'Live AGMARKNET API key (DATA_GOV_IN_API_KEY) is not configured. No synthetic prices generated.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const endpoint = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(
      apiKey
    )}&format=json&limit=100&filters[state.keyword]=Telangana`;

    const res = await fetch(endpoint);
    if (!res.ok) {
      return new Response(
        JSON.stringify({ available: false, message: 'AGMARKNET upstream feed temporarily unavailable.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = await res.json();
    const records = Array.isArray(payload.records) ? payload.records : [];
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: districts } = await adminClient.from('districts').select('id, name');
    const districtMap = new Map<string, string>(
      (districts ?? []).map((d: { id: string; name: string }) => [d.name.toLowerCase(), d.id])
    );

    let inserted = 0;
    for (const rec of records) {
      const distId = districtMap.get(String(rec.district ?? '').toLowerCase());
      if (!distId) continue;
      const minPrice = Number(rec.min_price);
      const maxPrice = Number(rec.max_price);
      const modalPrice = Number(rec.modal_price);
      if (!Number.isFinite(minPrice) || !Number.isFinite(maxPrice) || !Number.isFinite(modalPrice)) continue;

      const { error } = await adminClient.from('market_prices').upsert(
        {
          crop_name: String(rec.commodity),
          variety: rec.variety ? String(rec.variety) : null,
          mandi_name: String(rec.market),
          district_id: distId,
          min_price: minPrice,
          max_price: maxPrice,
          modal_price: modalPrice,
          unit: 'quintal',
          price_date: new Date().toISOString().slice(0, 10),
          source: 'AGMARKNET (data.gov.in)',
          source_url: 'https://agmarknet.gov.in/',
        },
        { onConflict: 'crop_name,mandi_name,district_id,price_date' }
      );
      if (!error) inserted += 1;
    }

    return new Response(JSON.stringify({ available: true, synced: inserted }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ available: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
