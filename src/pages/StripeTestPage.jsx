import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  HiCreditCard,
  HiCheckCircle,
  HiExclamationCircle,
  HiArrowTopRightOnSquare,
  HiLockClosed,
  HiCommandLine,
} from 'react-icons/hi2';

export default function StripeTestPage() {
  const [status, setStatus] = useState({ loading: true, configured: false, keyPrefix: '' });
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Custom payload test
  const [testTitle, setTestTitle] = useState('Test Prestation — Vitali Studio');
  const [testAmount, setTestAmount] = useState('1.00'); // 1 €
  const [testMetadata, setTestMetadata] = useState('{"client": "Test Local", "format": "9:16"}');

  useEffect(() => {
    fetch('/api/stripe/status')
      .then((res) => res.json())
      .then((data) => {
        setStatus({
          loading: false,
          configured: Boolean(data?.configured),
          keyPrefix: data?.keyPrefix || '',
        });
      })
      .catch(() => {
        setStatus({ loading: false, configured: false, keyPrefix: '' });
      });
  }, []);

  const handleLaunchCheckout = async (e, customParams = null) => {
    if (e) e.preventDefault();
    setLoadingCheckout(true);
    setErrorMsg('');

    try {
      let parsedMetadata = {};
      try {
        parsedMetadata = JSON.parse(testMetadata);
      } catch {
        parsedMetadata = { raw_metadata: testMetadata };
      }

      const payload = customParams || {
        title: testTitle || 'Test Prestation — Vitali Studio',
        amount_cents: Math.round(parseFloat(testAmount || '1') * 100),
        currency: 'eur',
        metadata: {
          ...parsedMetadata,
          test_mode: 'local',
          timestamp: new Date().toISOString(),
        },
      };

      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Impossible de créer la session Stripe Checkout');
      }

      // Redirection immédiate vers Stripe Checkout
      window.location.href = data.url;
    } catch (err) {
      console.error('[Stripe Test Error]', err);
      setErrorMsg(err.message || 'Erreur de connexion avec l’API Stripe locale');
      setLoadingCheckout(false);
    }
  };

  return (
    <div className="relative min-h-screen pt-28 pb-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      {/* Background glow */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 w-full max-w-3xl h-96 bg-[#8EAFFF]/10 blur-[130px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 space-y-8"
      >
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1A1F2B] border border-[#8EAFFF]/30 text-xs font-mono text-[#8EAFFF] mb-3">
            <HiCommandLine className="w-3.5 h-3.5 text-[#8EAFFF]" />
            <span>ROUTE ISOLÉE DE TEST // STRIPE CHECKOUT</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F6F8] tracking-tight mb-3">
            Banc d'Essai Technique Stripe
          </h1>
          <p className="text-xs sm:text-sm text-[#B6C0D0] leading-relaxed font-sans">
            Page de test fermée et isolée (hors navigation publique). Elle permet de valider le bon fonctionnement du flux Stripe Checkout en mode Test avant tout branchement futur.
          </p>
        </div>

        {/* Configuration Status Card */}
        <div className="rounded-2xl bg-[#1A1F2B] border border-[#394150] p-6 sm:p-7 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#394150]">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#717F9A] block mb-1">
                ÉTAT DE LA CLÉ SECRÈTE
              </span>
              <div className="flex items-center gap-2.5">
                {status.loading ? (
                  <span className="text-xs font-mono text-[#B6C0D0]">Vérification...</span>
                ) : status.configured ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-sm font-semibold text-emerald-400 font-mono">
                      Clé Test Détectée ({status.keyPrefix}...)
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="text-sm font-semibold text-amber-300 font-mono">
                      Clé Stripe manquante (sk_test_...)
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="text-right text-[11px] font-mono text-[#717F9A]">
              <span>Environnement : </span>
              <span className="text-[#8EAFFF] font-bold">100 % Local (Sandbox)</span>
            </div>
          </div>

          {!status.configured && !status.loading && (
            <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 font-bold font-mono">
                <HiExclamationCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Configuration requise pour tester :</span>
              </div>
              <p>
                Renseignez votre clé secrète de test dans votre fichier <code className="px-1.5 py-0.5 rounded bg-black/40 text-amber-300 font-mono">.env</code> :
              </p>
              <pre className="p-2.5 rounded-lg bg-[#11151D] text-[11px] font-mono text-[#8EAFFF] overflow-x-auto">
                STRIPE_SECRET_KEY=sk_test_VOTRE_CLE_STRIPE
              </pre>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-start gap-2.5">
              <HiExclamationCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold font-mono block">Erreur renvoyée par Stripe :</span>
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Quick Launch Button */}
          <div className="mt-6 pt-2">
            <button
              type="button"
              onClick={() =>
                handleLaunchCheckout(null, {
                  title: 'Test Express Vitali Studio (1 €)',
                  amount_cents: 100,
                  currency: 'eur',
                  metadata: { test_type: 'quick_1_euro', source: 'stripe-test-page' },
                })
              }
              disabled={loadingCheckout}
              className="w-full py-4 rounded-xl bg-[#8EAFFF] hover:bg-[#B3CAFF] text-[#0B0D12] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-3 transition shadow-lg shadow-[#8EAFFF]/15 disabled:opacity-50 active:scale-[0.99]"
            >
              <HiCreditCard className="w-5 h-5 text-[#0B0D12]" />
              <span>
                {loadingCheckout
                  ? 'Génération de la session Stripe...'
                  : 'Tester Stripe (1 € - Mode Test)'}
              </span>
              <HiArrowTopRightOnSquare className="w-4 h-4 text-[#0B0D12]" />
            </button>
          </div>
        </div>

        {/* Custom Test Simulation Form */}
        <div className="rounded-2xl bg-[#1A1F2B] border border-[#394150] p-6 sm:p-7 shadow-2xl space-y-5">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#8EAFFF] block mb-1">
              SIMULATEUR DE CHARGE // MODULABLE
            </span>
            <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
              Personnaliser les métadonnées et le montant
            </h2>
            <p className="text-xs text-[#B6C0D0] mt-1 font-sans">
              Vérifiez la flexibilité de l'endpoint générique en lui passant n'importe quel intitulé ou dictionnaire de métadonnées.
            </p>
          </div>

          <form onSubmit={handleLaunchCheckout} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-mono uppercase text-[#D6DCE6] mb-1.5 font-medium">
                  Titre du produit / prestation
                </label>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="w-full bg-[#11151D] border border-[#394150] rounded-xl px-4 py-2.5 text-xs text-[#F5F6F8] font-mono focus:border-[#8EAFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#D6DCE6] mb-1.5 font-medium">
                  Montant en euros (€)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0.50"
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value)}
                  className="w-full bg-[#11151D] border border-[#394150] rounded-xl px-4 py-2.5 text-xs text-[#F5F6F8] font-mono focus:border-[#8EAFFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#D6DCE6] mb-1.5 font-medium">
                Métadonnées libres (format JSON)
              </label>
              <textarea
                rows={2}
                value={testMetadata}
                onChange={(e) => setTestMetadata(e.target.value)}
                className="w-full bg-[#11151D] border border-[#394150] rounded-xl px-4 py-2.5 text-xs text-[#8EAFFF] font-mono focus:border-[#8EAFFF] focus:outline-none"
              />
              <span className="text-[10px] text-[#717F9A] font-mono block mt-1">
                Ces métadonnées sont transmises à Stripe et reçues de façon sécurisée par le webhook après paiement.
              </span>
            </div>

            <button
              type="submit"
              disabled={loadingCheckout}
              className="px-6 py-3 rounded-xl bg-[#11151D] hover:bg-[#232A38] border border-[#394150] hover:border-[#8EAFFF]/50 text-xs font-mono text-[#F5F6F8] font-semibold transition flex items-center gap-2 disabled:opacity-50"
            >
              <span>Lancer le Checkout personnalisé</span>
              <HiArrowTopRightOnSquare className="w-3.5 h-3.5 text-[#8EAFFF]" />
            </button>
          </form>
        </div>

        {/* Technical architecture notes */}
        <div className="p-6 rounded-2xl bg-[#11151D] border border-[#394150] text-xs font-mono text-[#717F9A] space-y-2">
          <span className="text-[#F5F6F8] font-bold block mb-1">Endpoints techniques actifs :</span>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-black/40 text-emerald-400">POST</span>
            <code className="text-[#B6C0D0]">/api/stripe/create-checkout-session</code>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-black/40 text-emerald-400">POST</span>
            <code className="text-[#B6C0D0]">/api/stripe/webhook</code>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-black/40 text-[#8EAFFF]">GET</span>
            <code className="text-[#B6C0D0]">/payment-success</code> &nbsp;•&nbsp; <code className="text-[#B6C0D0]">/payment-cancel</code>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
