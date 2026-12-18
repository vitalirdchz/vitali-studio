import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiXCircle, HiArrowLeft, HiArrowPath } from 'react-icons/hi2';

export default function PaymentCancel() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-20 relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 blur-[120px] rounded-full pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md rounded-2xl bg-[#1A1F2B] border border-[#394150] p-8 text-center shadow-2xl relative z-10"
      >
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-6">
          <HiXCircle className="w-9 h-9" />
        </div>

        <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 font-semibold px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 inline-block mb-3">
          ● Session Annulée
        </span>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F6F8] mb-2">
          Paiement Non Finalisé
        </h1>

        <p className="text-xs sm:text-sm text-[#B6C0D0] leading-relaxed mb-6 font-sans">
          La session Stripe Checkout a été interrompue ou fermée. Aucun montant n'a été débité.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/stripe-test"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8EAFFF] hover:bg-[#B3CAFF] text-[#0B0D12] text-xs font-semibold shadow-md transition"
          >
            <HiArrowPath className="w-4 h-4" />
            <span>Réessayer le test</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#11151D] hover:bg-[#232A38] border border-[#394150] text-xs font-mono text-[#D6DCE6] hover:text-[#F5F6F8] transition"
          >
            <HiArrowLeft className="w-4 h-4" />
            <span>Retour à l'accueil</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
