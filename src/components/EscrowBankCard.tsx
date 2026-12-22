import React, { useState } from 'react';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { formatPKR } from '../lib/p2pEngine';
import { ZariyaLogo } from './ZariyaLogo';

interface EscrowBankCardProps {
  holderName: string;
  cnic: string;
  balancePKR: number;
  label?: string;
  iban?: string;
  tierLabel?: string;
}

export function EscrowBankCard({
  holderName,
  cnic,
  balancePKR,
  label = 'Segregated SBP Escrow Wallet',
  iban = 'PK42 ZRYA 0000 0481 9203 8841',
  tierLabel = 'Raast Direct',
}: EscrowBankCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyIban = async () => {
    try {
      await navigator.clipboard.writeText(iban.replace(/\s+/g, ''));
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = iban.replace(/\s+/g, '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bank-card-surface relative overflow-hidden rounded-2xl p-6 text-white border border-[#C6A45B]/25">
      {/* Subtle geometric guilloche arc engraving */}
      <svg
        viewBox="0 0 360 220"
        fill="none"
        className="pointer-events-none absolute -right-12 -top-10 h-64 w-64 opacity-[0.14]"
        aria-hidden="true"
      >
        <circle cx="220" cy="110" r="145" stroke="#D2B470" strokeWidth="0.9" />
        <circle cx="220" cy="110" r="120" stroke="#D2B470" strokeWidth="0.7" />
        <circle cx="220" cy="110" r="95" stroke="#FFFFFF" strokeWidth="0.6" />
        <circle cx="220" cy="110" r="70" stroke="#D2B470" strokeWidth="0.6" />
        <circle cx="220" cy="110" r="45" stroke="#FFFFFF" strokeWidth="0.5" />
      </svg>

      <div className="relative flex items-start justify-between gap-4">
        <ZariyaLogo variant="dark" size="sm" />
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E8D5A8]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {tierLabel}
        </span>
      </div>

      <div className="relative mt-7">
        <p className="text-[11px] text-emerald-200/80 tracking-wide">{label}</p>
        <p className="mt-1 font-mono text-2xl sm:text-[1.7rem] font-semibold tabular-nums tracking-tight text-white">
          {formatPKR(balancePKR)}
        </p>
      </div>

      <div className="relative mt-6 pt-4 border-t border-white/12 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] text-emerald-200/70">Account Holder · CNIC {cnic}</p>
          <p className="text-xs font-semibold text-white truncate mt-0.5">{holderName}</p>
        </div>

        <button
          type="button"
          onClick={handleCopyIban}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/18 px-2.5 py-1.5 font-mono text-[11px] text-emerald-50 transition-colors whitespace-nowrap shrink-0"
          title="Copy virtual Raast IBAN"
        >
          <span>{iban.slice(0, 9)}••••{iban.slice(-4)}</span>
          {copied ? <Check className="h-3 w-3 text-[#D2B470]" /> : <Copy className="h-3 w-3 opacity-80" />}
        </button>
      </div>
    </div>
  );
}
