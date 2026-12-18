import { headers } from './utils/auth.js';

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  const pubKey = process.env.STRIPE_PUBLISHABLE_KEY || '';
  const whSec = process.env.STRIPE_WEBHOOK_SECRET || '';

  const isConfigured = Boolean(
    secretKey &&
    secretKey.startsWith('sk_test_') &&
    secretKey.length > 20
  );

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      configured: isConfigured,
      keyPrefix: isConfigured ? secretKey.substring(0, 14) + '...' : '',
      publishableConfigured: Boolean(pubKey && pubKey.startsWith('pk_test_') && pubKey.length > 20),
      webhookConfigured: Boolean(whSec && whSec.startsWith('whsec_') && whSec.length > 15),
    }),
  };
};
