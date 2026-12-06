// Commercial Astrology API Proxy (Vercel Serverless Function)
// Supports Navamsha (10,000 free calls/mo, $12/mo commercial) or Prokerala (5,000 free credits/mo, $19/mo commercial)
// Set NAVAMSHA_API_KEY or PROKERALA_CLIENT_ID + PROKERALA_CLIENT_SECRET in Vercel Environment Variables.

interface ReqLike {
  method?: string;
  query?: Record<string, string | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const navamshaKey = process.env.NAVAMSHA_API_KEY?.trim();
  const prokeralaId = process.env.PROKERALA_CLIENT_ID?.trim();
  const prokeralaSecret = process.env.PROKERALA_CLIENT_SECRET?.trim();

  if (!navamshaKey && (!prokeralaId || !prokeralaSecret)) {
    res.status(200).json({
      commercialConfigured: false,
      supportedProviders: ['navamsha', 'prokerala'],
    });
    return;
  }

  const sign = (req.query?.sign ?? 'aries').toLowerCase();

  try {
    if (navamshaKey) {
      const upstream = await fetch(
        `https://api.navamsha.in/v1/horoscope/daily?sign=${encodeURIComponent(sign)}`,
        {
          headers: {
            Accept: 'application/json',
            'x-api-key': navamshaKey,
          },
        }
      );
      if (!upstream.ok) {
        throw new Error(`Navamsha API error (${upstream.status})`);
      }
      const data = await upstream.json();
      res.status(200).json({ commercialConfigured: true, provider: 'navamsha', data });
      return;
    }

    // Prokerala OAuth2 client_credentials token exchange
    const tokenRes = await fetch('https://api.prokerala.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: prokeralaId!,
        client_secret: prokeralaSecret!,
      }).toString(),
    });
    if (!tokenRes.ok) {
      throw new Error(`Prokerala auth failed (${tokenRes.status})`);
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const horoscopeRes = await fetch(
      `https://api.prokerala.com/v2/horoscope/daily?sign=${encodeURIComponent(sign)}&datetime=${encodeURIComponent(new Date().toISOString())}`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tokenJson.access_token}`,
        },
      }
    );
    if (!horoscopeRes.ok) {
      throw new Error(`Prokerala API error (${horoscopeRes.status})`);
    }
    const data = await horoscopeRes.json();
    res.status(200).json({ commercialConfigured: true, provider: 'prokerala', data });
  } catch (err) {
    res.status(502).json({
      commercialConfigured: true,
      error: err instanceof Error ? err.message : 'Commercial astrology API failed',
    });
  }
}
