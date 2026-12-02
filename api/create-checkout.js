import { Client, Environment } from 'square';
import { randomUUID } from 'crypto';

const client = new Client({
  accessToken: process.env.SQUARE_ACCESS_TOKEN,
  environment: process.env.SQUARE_ENV === 'production'
    ? Environment.Production
    : Environment.Sandbox,
});

// Product catalog — prices in cents
const PRODUCTS = {
  'da-vinci':  { name: 'OLO da Vinci Racquet', price: 19999, category: 'Racquet' },
  'renoir':    { name: 'OLO Renoir Black Racquet', price: 19999, category: 'Racquet' },
  'ball-3':    { name: 'OLO Ball 3-Pack', price: 1499, category: 'Balls' },
  'ball-6':    { name: 'OLO Ball 6-Pack', price: 2799, category: 'Balls' },
  'ball-12':   { name: 'OLO Ball 12-Pack', price: 4999, category: 'Balls' },
  'ball-24':   { name: 'OLO Ball 24-Pack', price: 8999, category: 'Balls' },
  'bag':       { name: 'TYPTI Racquet Bag', price: 8999, category: 'Gear' },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Access-Control-Allow-Origin', 'https://olousa.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  try {
    const { items, variant } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const lineItems = items.map(item => {
      const product = PRODUCTS[item.id];
      if (!product) throw new Error(`Unknown product: ${item.id}`);
      const name = item.id === 'da-vinci' && item.variant
        ? `${product.name} — ${item.variant}`
        : product.name;
      return {
        name,
        quantity: String(item.qty || 1),
        basePriceMoney: { amount: BigInt(product.price), currency: 'USD' },
      };
    });

    const origin = req.headers.origin || 'https://olousa.com';

    const { result } = await client.checkoutApi.createPaymentLink({
      idempotencyKey: randomUUID(),
      order: {
        locationId: process.env.SQUARE_LOCATION_ID,
        lineItems,
      },
      checkoutOptions: {
        redirectUrl: `${origin}/success`,
        askForShippingAddress: true,
        merchantSupportEmail: 'info@typti.com',
      },
      prePopulatedData: {},
    });

    return res.status(200).json({ url: result.paymentLink.url });
  } catch (err) {
    console.error('Square checkout error:', err);
    return res.status(500).json({ error: 'Checkout failed. Please try again.' });
  }
}
