import React from 'react';
import {
  DEFAULT_KIBOR_TENORS,
  KiborConfig,
  KiborTenor,
  MAX_DTI_THRESHOLD_PCT,
  MAX_LOAN_LIMIT_PKR,
  MIN_LENDER_SLICE_PKR,
  MIN_LOAN_LIMIT_PKR,
  RiskTier,
  TIER_POLICIES,
  formatPKR,
} from '../lib/p2pEngine';

interface KiborPolicyViewProps {
  kibor: KiborConfig;
  onChangeKibor: (next: KiborConfig) => void;
}

export function KiborPolicyView({ kibor, onChangeKibor }: KiborPolicyViewProps) {
  const handleTenorSelect = (tenor: KiborTenor) => {
    onChangeKibor({
      ...kibor,
      tenor,
      ratePct: DEFAULT_KIBOR_TENORS[tenor],
    });
  };

  const tiers: RiskTier[] = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
          KIBOR Benchmark & Credit Risk Policy
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Adjust the active State Bank KIBOR benchmark rate below. Every borrower quote, active
          marketplace yield, and exported Python Streamlit default updates automatically.
        </p>
      </div>

      {/* Live KIBOR Benchmark Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Active KIBOR Pricing Base
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pricing formula: Annual Rate = Active KIBOR + Minimal Risk Premium − Peer Circle
              Discount (up to 0.75%).
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              KIBOR Tenor Preset
            </span>
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-100 p-1">
              {(['3M', '6M', '12M'] as KiborTenor[]).map((tenor) => (
                <button
                  key={tenor}
                  type="button"
                  onClick={() => handleTenorSelect(tenor)}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    kibor.tenor === tenor
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tenor} KIBOR ({DEFAULT_KIBOR_TENORS[tenor].toFixed(2)}%)
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="custom-kibor-rate" className="font-medium text-slate-700">
                Custom KIBOR Benchmark Rate (% p.a.)
              </label>
              <span className="font-mono text-base font-semibold tabular-nums text-emerald-800">
                {kibor.ratePct.toFixed(2)}%
              </span>
            </div>
            <input
              id="custom-kibor-rate"
              type="range"
              min={6}
              max={24}
              step={0.05}
              value={kibor.ratePct}
              onChange={(e) =>
                onChangeKibor({
                  ...kibor,
                  ratePct: Number(e.target.value),
                })
              }
              className="w-full cursor-pointer"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>6.00%</span>
              <span>12.00%</span>
              <span>18.00%</span>
              <span>24.00%</span>
            </div>
          </div>
        </div>

        {/* Hard Platform Guardrails */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
          <div className="p-5">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Statutory & Platform Limits (PKR)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enforced identically in TypeScript and NumPy underwriting code.
            </p>
          </div>
          <dl className="divide-y divide-slate-200 text-sm">
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-600">Maximum Loan Limit</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-950">
                {formatPKR(MAX_LOAN_LIMIT_PKR)}
              </dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-600">Minimum Loan Size</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-950">
                {formatPKR(MIN_LOAN_LIMIT_PKR)}
              </dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-600">Minimum Fractional Lender Slice</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-950">
                {formatPKR(MIN_LENDER_SLICE_PKR)}
              </dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-600">Maximum Debt-to-Income (DTI)</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-950">
                {MAX_DTI_THRESHOLD_PCT}%
              </dd>
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <dt className="text-slate-600">Transparent Platform Fees</dt>
              <dd className="font-mono text-xs tabular-nums text-slate-700">
                {kibor.originationFeePct}% borrower · {kibor.servicingFeePct}% lender
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Tier Pricing Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-950">
            Risk Tier Schedule (Live at {kibor.ratePct.toFixed(2)}% {kibor.tenor} KIBOR)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Each verified Peer Circle co-guarantor discounts the risk premium by 0.25% (max 0.75%
            discount with 3 vouchers).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-6 py-3 text-left font-medium">Credit Tier</th>
                <th className="px-4 py-3 text-right font-medium">Trust Score Band</th>
                <th className="px-4 py-3 text-right font-medium">Max Loan Cap (PKR)</th>
                <th className="px-4 py-3 text-right font-medium">Base Risk Premium</th>
                <th className="px-4 py-3 text-right font-medium">Standard APR</th>
                <th className="px-6 py-3 text-right font-medium">Best APR (3 Peer Vouches)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {tiers.map((tier) => {
                const policy = TIER_POLICIES[tier];
                const scoreRange =
                  tier === 'A'
                    ? '80.0 – 100'
                    : tier === 'B'
                      ? '65.0 – 79.9'
                      : tier === 'C'
                        ? '50.0 – 64.9'
                        : '< 50.0';
                const stdApr =
                  tier === 'D' ? 'Declined' : `${(kibor.ratePct + policy.basePremiumPct).toFixed(2)}%`;
                const bestPremium = Math.max(0.75, policy.basePremiumPct - 0.75);
                const bestApr =
                  tier === 'D' ? 'Declined' : `${(kibor.ratePct + bestPremium).toFixed(2)}%`;

                return (
                  <tr key={tier} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-sans font-semibold text-slate-900">
                      {policy.label}
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-600">{scoreRange}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-950">
                      {policy.maxLimitPKR > 0 ? formatPKR(policy.maxLimitPKR) : 'Not eligible'}
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-700">
                      {tier === 'D' ? '—' : `+${policy.basePremiumPct.toFixed(2)}%`}
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-900">{stdApr}</td>
                    <td className="px-6 py-3.5 text-right font-semibold text-emerald-800">
                      {bestApr}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
