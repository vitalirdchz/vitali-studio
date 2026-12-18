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
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = event.headers['stripe-signature'] || event.headers['Stripe-Signature'];

  let stripeEvent;
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;

  if (webhookSecret && webhookSecret.startsWith('whsec_') && webhookSecret.length > 15 && sig) {
    try {
      const stripe = new Stripe(secretKey || 'sk_test_placeholder');
      stripeEvent = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch (err) {
      console.error('[Stripe Webhook Signature Error]', err.message);
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: `Signature verification failed: ${err.message}` }),
      };
    }
  } else {
    try {
      stripeEvent = JSON.parse(rawBody || '{}');
    } catch {
      stripeEvent = { type: 'unknown' };
    }
  }

  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data?.object || {};
    console.log('====================================================');
    console.log('[Stripe Webhook] 💳 Paiement validé (checkout.session.completed)');
    console.log('Session ID   :', session.id);
    console.log('Client Email :', session.customer_details?.email || 'N/A');
    console.log('Montant      :', session.amount_total ? `${session.amount_total / 100} ${session.currency?.toUpperCase()}` : 'N/A');
    console.log('Metadata     :', JSON.stringify(session.metadata || {}, null, 2));
    console.log('====================================================');
  } else {
    console.log(`[Stripe Webhook] Événement reçu : ${stripeEvent.type}`);
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ received: true, event: stripeEvent.type }),
  };
};
