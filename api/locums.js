function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const { name, email, dates, message, placement, website } = body || {};

  if (website) return res.status(200).json({ ok: true }); // honeypot
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Invalid email' });
  if (String(name).length > 100 || String(email).length > 200 || String(dates || '').length > 200 || String(message || '').length > 3000) {
    return res.status(400).json({ error: 'Input too long' });
  }

  const cleanName = String(name).replace(/[\r\n]+/g, ' ').trim();
  const cleanEmail = String(email).replace(/[\r\n]+/g, '').trim();
  const src = ['landing', 'dashboard'].includes(placement) ? placement : 'unknown';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'irrad8u Locums <noreply@irrad8u.com>',
        to: [process.env.CONTACT_EMAIL],
        reply_to: cleanEmail,
        subject: `Locums inquiry from ${cleanName}`,
        html: `<p><strong>Name:</strong> ${esc(cleanName)}</p>
<p><strong>Email:</strong> ${esc(cleanEmail)}</p>
<p><strong>Dates needed:</strong> ${esc(dates)}</p>
<p><strong>Source:</strong> banner (${esc(src)})</p>
<p><strong>Details:</strong></p>
<p>${esc(message).replace(/\n/g, '<br>')}</p>`
      })
    });
    if (!response.ok) {
      console.error('Resend error', await response.text());
      return res.status(500).json({ error: 'Send failed' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Send failed' });
  }
};
