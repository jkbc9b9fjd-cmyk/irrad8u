function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, email, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (String(name).length > 100 || String(email).length > 200 || String(message).length > 5000) {
    return res.status(400).json({ error: 'Input too long' });
  }
  const cleanName = String(name).replace(/[\r\n]+/g, ' ').trim();
  const cleanEmail = String(email).replace(/[\r\n]+/g, '').trim();

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'irrad8u Contact Form <noreply@irrad8u.com>',
        to: [process.env.CONTACT_EMAIL],
        reply_to: cleanEmail,
        subject: `irrad8u contact from ${cleanName}`,
        html: `<p><strong>Name:</strong> ${esc(cleanName)}</p><p><strong>Email:</strong> ${esc(cleanEmail)}</p><p><strong>Message:</strong></p><p>${esc(message).replace(/\n/g, '<br>')}</p>`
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
