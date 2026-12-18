import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';

function localNetlifyFunctions() {
  const devDbPath = path.resolve(process.cwd(), '.dev-db.json');

  const getLocalEnv = () => {
    const env = { ...process.env };
    const envFiles = ['.env.local', '.env'];
    for (const file of envFiles) {
      const fullPath = path.resolve(process.cwd(), file);
      if (fs.existsSync(fullPath)) {
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          for (const line of content.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx !== -1) {
              const key = trimmed.slice(0, eqIdx).trim();
              const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
              if (!env[key] || env[key] === 'sk_test_' || env[key] === 'pk_test_' || env[key] === 'whsec_') {
                env[key] = val;
              }
            }
          }
        } catch {}
      }
    }
    return env;
  };

  const getDevDb = () => {
    try {
      if (fs.existsSync(devDbPath)) {
        return JSON.parse(fs.readFileSync(devDbPath, 'utf8'));
      }
    } catch {}
    return {
      settings: {
        fiverrUrl: 'https://www.fiverr.com',
        heroTitle: 'Montage Vidéo & Clipping IA Premium',
        heroSubtitle:
          'Transformez vos contenus longs en clips viraux optimisés pour TikTok, Reels & Shorts — propulsés par l’intelligence artificielle.',
        contactEmail: 'vitali.studio.contact@gmail.com',
        imagekitUrlEndpoint: '',
        imagekitPublicKey: '',
        imagekitPrivateKey: '',
      },
      realisations: [],
    };
  };

  const saveDevDb = (data) => {
    try {
      fs.writeFileSync(devDbPath, JSON.stringify(data, null, 2), 'utf8');
    } catch {}
  };

  return {
    name: 'local-netlify-functions',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const isNetlifyFunc = req.url?.startsWith('/.netlify/functions/');
        const isStripeApi = req.url?.startsWith('/api/stripe/');

        if (!isNetlifyFunc && !isStripeApi) {
          return next();
        }

        let endpoint = '';
        if (isStripeApi) {
          endpoint = 'stripe-' + req.url.replace('/api/stripe/', '').split('?')[0];
        } else {
          endpoint = req.url.replace('/.netlify/functions/', '').split('?')[0];
        }

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-code, stripe-signature');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }

        // Lecture du corps (raw buffer et JSON parsé)
        let body = {};
        let rawBuffer = Buffer.from([]);
        if (req.method === 'POST' || req.method === 'PUT') {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          rawBuffer = Buffer.concat(buffers);
          try {
            body = JSON.parse(rawBuffer.toString('utf8') || '{}');
          } catch {}
        }

        // --- STRIPE 1. Statut technique local ---
        if (endpoint === 'stripe-status') {
          const env = getLocalEnv();
          const secretKey = env.STRIPE_SECRET_KEY || '';
          const pubKey = env.STRIPE_PUBLISHABLE_KEY || '';
          const whSec = env.STRIPE_WEBHOOK_SECRET || '';

          const isConfigured = Boolean(
            secretKey &&
            secretKey.startsWith('sk_test_') &&
            secretKey.length > 20
          );

          res.statusCode = 200;
          return res.end(
            JSON.stringify({
              configured: isConfigured,
              keyPrefix: isConfigured ? secretKey.substring(0, 14) + '...' : '',
              publishableConfigured: Boolean(pubKey && pubKey.startsWith('pk_test_') && pubKey.length > 20),
              webhookConfigured: Boolean(whSec && whSec.startsWith('whsec_') && whSec.length > 15),
            })
          );
        }

        // --- STRIPE 2. Création de session Checkout générique ---
        if (endpoint === 'stripe-create-checkout-session') {
          const env = getLocalEnv();
          const secretKey = env.STRIPE_SECRET_KEY || '';

          if (!secretKey || !secretKey.startsWith('sk_test_') || secretKey.length <= 20) {
            res.statusCode = 400;
            return res.end(
              JSON.stringify({
                error: 'Clé secrète Stripe non configurée ou incomplète dans .env.',
                hint: 'Renseignez STRIPE_SECRET_KEY=sk_test_... dans votre fichier .env ou .env.local',
              })
            );
          }

          try {
            const stripe = new Stripe(secretKey);
            const title = body.title || 'Prestation — Vitali Studio';
            const amountCents = parseInt(body.amount_cents, 10) || 100;
            const currency = (body.currency || 'eur').toLowerCase();
            const metadata = typeof body.metadata === 'object' && body.metadata !== null ? body.metadata : {};

            const host = req.headers.host || 'localhost:5173';
            const protocol = req.headers['x-forwarded-proto'] || 'http';
            const origin = `${protocol}://${host}`;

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

            res.statusCode = 200;
            return res.end(
              JSON.stringify({
                url: session.url,
                id: session.id,
              })
            );
          } catch (err) {
            console.error('[Stripe Checkout Error]', err);
            res.statusCode = 500;
            return res.end(
              JSON.stringify({
                error: err.message || 'Erreur lors de la création de la session Stripe Checkout',
              })
            );
          }
        }

        // --- STRIPE 3. Webhook de confirmation ---
        if (endpoint === 'stripe-webhook') {
          const env = getLocalEnv();
          const secretKey = env.STRIPE_SECRET_KEY || '';
          const webhookSecret = env.STRIPE_WEBHOOK_SECRET || '';
          const sig = req.headers['stripe-signature'];

          let event;
          if (webhookSecret && webhookSecret.startsWith('whsec_') && webhookSecret.length > 15 && sig) {
            try {
              const stripe = new Stripe(secretKey || 'sk_test_placeholder');
              event = stripe.webhooks.constructEvent(rawBuffer, sig, webhookSecret);
            } catch (err) {
              console.error('[Stripe Webhook Signature Error]', err.message);
              res.statusCode = 400;
              return res.end(
                JSON.stringify({ error: `Signature verification failed: ${err.message}` })
              );
            }
          } else {
            try {
              event = JSON.parse(rawBuffer.toString('utf8') || '{}');
            } catch {
              event = { type: 'unknown' };
            }
          }

          if (event.type === 'checkout.session.completed') {
            const session = event.data?.object || {};
            console.log('====================================================');
            console.log('[Stripe Webhook Local] 💳 Paiement validé (checkout.session.completed)');
            console.log('Session ID   :', session.id);
            console.log('Client Email :', session.customer_details?.email || 'N/A');
            console.log('Montant      :', session.amount_total ? `${session.amount_total / 100} ${session.currency?.toUpperCase()}` : 'N/A');
            console.log('Metadata     :', JSON.stringify(session.metadata || {}, null, 2));
            console.log('====================================================');
          } else {
            console.log(`[Stripe Webhook Local] Événement reçu : ${event.type}`);
          }

          res.statusCode = 200;
          return res.end(JSON.stringify({ received: true, event: event.type }));
        }

        const db = getDevDb();

        // 1. Auth Check (accepte le mot de passe en local)
        if (endpoint === 'auth-check') {
          res.statusCode = 200;
          return res.end(
            JSON.stringify({
              success: true,
              message: 'Connexion locale validée avec succès',
            })
          );
        }

        // 2. Settings (ImageKit, Fiverr, email)
        if (endpoint === 'settings') {
          const env = getLocalEnv();
          if (req.method === 'GET') {
            res.statusCode = 200;
            return res.end(
              JSON.stringify({
                ...db.settings,
                imagekitUrlEndpoint:
                  db.settings.imagekitUrlEndpoint || env.IMAGEKIT_URL_ENDPOINT || '',
                imagekitPublicKey:
                  db.settings.imagekitPublicKey || env.IMAGEKIT_PUBLIC_KEY || '',
                imagekitPrivateKey:
                  db.settings.imagekitPrivateKey || env.IMAGEKIT_PRIVATE_KEY || '',
              })
            );
          }
          if (req.method === 'POST' || req.method === 'PUT') {
            db.settings = { ...db.settings, ...body };
            saveDevDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify(db.settings));
          }
        }

        // 3. ImageKit Auth (génère la signature officielle)
        if (endpoint === 'imagekit-auth') {
          const env = getLocalEnv();
          const privateKey =
            (env.IMAGEKIT_PRIVATE_KEY || db.settings.imagekitPrivateKey || '').trim();
          const publicKey =
            (env.IMAGEKIT_PUBLIC_KEY || db.settings.imagekitPublicKey || '').trim();
          const urlEndpoint =
            (env.IMAGEKIT_URL_ENDPOINT || db.settings.imagekitUrlEndpoint || '').trim();

          if (!privateKey || !publicKey) {
            res.statusCode = 400;
            return res.end(
              JSON.stringify({
                error:
                  'ImageKit n’est pas configuré. Veuillez renseigner vos clés dans l’onglet Paramètres.',
              })
            );
          }

          const token = crypto.randomUUID
            ? crypto.randomUUID()
            : crypto.randomBytes(16).toString('hex');
          const expire = Math.floor(Date.now() / 1000) + 1800;
          const signature = crypto
            .createHmac('sha1', privateKey)
            .update(token + expire)
            .digest('hex');

          res.statusCode = 200;
          return res.end(
            JSON.stringify({ token, expire, signature, publicKey, urlEndpoint })
          );
        }

        // 4. Réalisations (GET, POST, PUT, DELETE)
        if (endpoint === 'realisations') {
          if (req.method === 'GET') {
            const adminCode = req.headers['x-admin-code'];
            const isAdmin = Boolean(adminCode);
            const urlObj = new URL(req.url, 'http://localhost');
            const shareId = urlObj.searchParams.get('share') || urlObj.searchParams.get('id');

            let list = db.realisations || [];
            if (!isAdmin) {
              if (shareId) {
                list = list.filter((r) => r._id === shareId && r.visibility !== 'draft');
              } else {
                list = list.filter(
                  (r) =>
                    r.active !== false &&
                    (r.visibility === 'public' || !r.visibility)
                );
              }
            }
            res.statusCode = 200;
            return res.end(JSON.stringify(list));
          }
          if (req.method === 'POST') {
            const newItem = {
              _id: 'real_' + Date.now(),
              createdAt: new Date().toISOString(),
              ...body,
            };
            db.realisations = [newItem, ...(db.realisations || [])];
            saveDevDb(db);
            res.statusCode = 201;
            return res.end(JSON.stringify(newItem));
          }
          if (req.method === 'PUT') {
            const urlObj = new URL(req.url, 'http://localhost');
            const id = urlObj.searchParams.get('id') || body.id || body._id;
            db.realisations = (db.realisations || []).map((r) =>
              r._id === id ? { ...r, ...body } : r
            );
            saveDevDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify(body));
          }
          if (req.method === 'DELETE') {
            const urlObj = new URL(req.url, 'http://localhost');
            const id = urlObj.searchParams.get('id') || body.id;
            db.realisations = (db.realisations || []).filter((r) => r._id !== id);
            saveDevDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true }));
          }
        }

        // 5. Unread Counts
        if (endpoint === 'unread-counts') {
          res.statusCode = 200;
          return res.end(
            JSON.stringify({
              total: 0,
              proposals: 0,
              messages: 0,
              testimonials: 0,
            })
          );
        }

        // Endpoint générique
        res.statusCode = 200;
        return res.end(JSON.stringify([]));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localNetlifyFunctions()],
});
