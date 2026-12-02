export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  res.setHeader('Access-Control-Allow-Origin', 'https://olousa.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const { email, type = 'general', note = '' } = req.body || {};

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  // Forward via Resend if key is set, otherwise log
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
