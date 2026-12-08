const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const { event, placement, sponsor } = body || {};

  if (!['visit', 'view', 'click', 'lead'].includes(event)) return res.status(400).json({ error: 'Bad event' });
  if (!['landing', 'dashboard'].includes(placement)) return res.status(400).json({ error: 'Bad placement' });
  if (!/^[a-z0-9-]{1,40}$/.test(sponsor || '')) return res.status(400).json({ error: 'Bad sponsor' });

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/ad_events`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ sponsor, placement, event })
    });
    if (!r.ok) return res.status(500).json({ error: 'Track failed' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Track failed' });
  }
};
