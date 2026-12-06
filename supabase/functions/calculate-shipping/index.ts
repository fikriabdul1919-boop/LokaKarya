const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FALLBACK_COURIERS = [
  { code: 'jne', name: 'JNE Express', service: 'REG', description: 'Layanan Reguler', baseCost: 14000, perKg: 9000, etd: '2-3 hari' },
  { code: 'jne', name: 'JNE Express', service: 'YES', description: 'Yakin Esok Sampai', baseCost: 26000, perKg: 16000, etd: '1 hari' },
  { code: 'jnt', name: 'J&T Express', service: 'EZ', description: 'Reguler Nasional', baseCost: 15000, perKg: 8500, etd: '2-3 hari' },
  { code: 'sicepat', name: 'SiCepat', service: 'BEST', description: 'Besok Sampai Tujuan', baseCost: 22000, perKg: 14000, etd: '1-2 hari' },
  { code: 'anteraja', name: 'AnterAja', service: 'REG', description: 'Layanan Reguler', baseCost: 13000, perKg: 8000, etd: '2-4 hari' },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { destination_city_id, weight_grams = 1000, courier = 'jne' } = await req.json();
    const apiKey = Deno.env.get('RAJAONGKIR_API_KEY');
    const origin = Deno.env.get('RAJAONGKIR_ORIGIN_CITY_ID') ?? '153';
    const weightKg = Math.max(1, Math.ceil(Number(weight_grams) / 1000));

    if (apiKey && destination_city_id) {
      try {
        const res = await fetch('https://api.rajaongkir.com/starter/cost', {
          method: 'POST',
          headers: { key: apiKey, 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            origin,
            destination: String(destination_city_id),
            weight: String(Math.max(100, Number(weight_grams))),
            courier: String(courier),
          }),
        });
        const data = await res.json();
        const costs = data?.rajaongkir?.results?.[0]?.costs;
        if (Array.isArray(costs) && costs.length > 0) {
          const mapped = costs.map((c: { service: string; description: string; cost: Array<{ value: number; etd: string }> }) => ({
            code: courier,
            name: data.rajaongkir.results[0].name,
            service: c.service,
            description: c.description,
            cost: c.cost[0]?.value ?? 18000,
            etd: `${c.cost[0]?.etd ?? '2-3'} hari`,
            source: 'rajaongkir',
          }));
          return new Response(JSON.stringify({ rates: mapped }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      } catch {
        // Fallback below
      }
    }

    const zoneMultiplier = String(destination_city_id).startsWith('15') ? 1 : 1.35;
    const rates = FALLBACK_COURIERS.map((r) => ({
      code: r.code,
      name: r.name,
      service: r.service,
      description: r.description,
      cost: Math.round((r.baseCost + (weightKg - 1) * r.perKg) * zoneMultiplier / 1000) * 1000,
      etd: r.etd,
      source: 'fallback_table',
    }));

    return new Response(JSON.stringify({ rates }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
