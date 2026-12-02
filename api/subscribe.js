const ALLOWED_ORIGINS = ['https://olousa.com', 'https://www.olousa.com'];

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];

  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const { email, type = 'general', note = '' } = req.body || {};

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  if (process.env.RESEND_API_KEY) {
    try {
      const subjects = {
        ambassador: '🎾 New OLO Ambassador Application',
        monet:      '🎨 Monet Waitlist Signup',
        general:    '📧 OLO Contact Form',
      };
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'OLO Site <noreply@olousa.com>',
          to: ['info@typti.com'],
          subject: subjects[type] || subjects.general,
          text: `Type: ${type}\nEmail: ${email}\nNote: ${note}\n\nTimestamp: ${new Date().toISOString()}`,
        }),
      });
    } catch (err) {
      console.error('Resend error:', err);
    }
  } else {
    console.log(`[OLO Subscribe] type=${type} email=${email}`);
  }

  return res.status(200).json({ ok: true });
}
