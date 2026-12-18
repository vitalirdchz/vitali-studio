import Stripe from 'stripe';
import { headers } from './utils/auth.js';

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || !secretKey.startsWith('sk_test_') || secretKey.length <= 20) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        error: 'Clé secrète Stripe non configurée ou incomplète.',
        hint: 'Renseignez STRIPE_SECRET_KEY=sk_test_... dans votre environnement.',
      }),
    };
  }

  try {
    const stripe = new Stripe(secretKey);
    const body = typeof event.body === 'string' ? JSON.parse(event.body || '{}') : (event.body || {});

    const title = body.title || 'Prestation — Vitali Studio';
    const amountCents = parseInt(body.amount_cents, 10) || 100;
    const currency = (body.currency || 'eur').toLowerCase();
    const metadata = typeof body.metadata === 'object' && body.metadata !== null ? body.metadata : {};

    const host = event.headers.host || 'localhost:5173';
    const proto = event.headers['x-forwarded-proto'] || 'https';
    const origin = `${proto}://${host}`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: currency,
            product_data: {
              name: title,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      metadata: {
        ...metadata,
        created_at: new Date().toISOString(),
      },
      success_url: body.success_url || `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: body.cancel_url || `${origin}/payment-cancel`,
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        url: session.url,
        id: session.id,
      }),
    };
  } catch (error) {
    console.error('[Stripe Checkout Error]', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || 'Erreur interne Stripe Checkout' }),
    };
  }
};
