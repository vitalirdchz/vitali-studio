import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiCheckCircle, HiArrowLeft, HiArrowPath } from 'react-icons/hi2';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-20 relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md rounded-2xl bg-[#1A1F2B] border border-[#394150] p-8 text-center shadow-2xl relative z-10"
      >
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-6">
          <HiCheckCircle className="w-9 h-9" />
        </div>

        <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-semibold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 inline-block mb-3">
          ● Mode Test Stripe
        </span>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F6F8] mb-2">
          Paiement Confirmé
        </h1>

        <p className="text-xs sm:text-sm text-[#B6C0D0] leading-relaxed mb-6 font-sans">
          Votre session Stripe Checkout a été traitée avec succès. L'infrastructure de paiement est opérationnelle.
        </p>

        {sessionId && (
          <div className="mb-6 p-3 rounded-xl bg-[#11151D] border border-[#394150] text-left">
            <span className="text-[10px] font-mono uppercase text-[#717F9A] block mb-1">
              ID de Session Stripe
            </span>
            <code className="text-[11px] font-mono text-[#8EAFFF] break-all block">
              {sessionId}
            </code>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/stripe-test"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#11151D] hover:bg-[#232A38] border border-[#394150] text-xs font-mono text-[#D6DCE6] hover:text-[#F5F6F8] transition"
          >
            <HiArrowPath className="w-4 h-4" />
            <span>Autre test</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8EAFFF] hover:bg-[#B3CAFF] text-[#0B0D12] text-xs font-semibold shadow-md transition"
          >
            <HiArrowLeft className="w-4 h-4" />
            <span>Retour à l'accueil</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
