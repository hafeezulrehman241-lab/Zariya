import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import {
  BorrowerActiveLoan,
  KiborConfig,
  LenderInvestment,
  TRACK_SPECS,
  formatPKR,
  simulatePortfolioMonteCarlo,
} from '../lib/p2pEngine';
import { AppUser } from '../lib/seedData';
import { MonteCarloChart } from './Charts';

interface PortfolioDashboardProps {
  user: AppUser;
  kibor: KiborConfig;
  borrowerLoans: BorrowerActiveLoan[];
  investments: LenderInvestment[];
  onPayInstallment: (loanId: string) => void;
}

export function PortfolioDashboard({
  user,
  kibor,
  borrowerLoans,
  investments,
  onPayInstallment,
}: PortfolioDashboardProps) {
  const [paidMessage, setPaidMessage] = useState('');

  const portfolio = useMemo(() => {
    const totalInvested = investments.reduce((s, i) => s + i.slicePKR, 0);
    const totalProfitEarned = investments.reduce((s, i) => s + i.profitEarnedToDatePKR, 0);
    const projectedProfit = investments.reduce((s, i) => s + i.projectedProfitPKR, 0);
    const monthlyCashflow = investments.reduce((s, i) => s + i.monthlyCashflowPKR, 0);
    const weightedNetYield =
      totalInvested > 0
        ? investments.reduce((s, i) => s + i.slicePKR * i.netYieldPct, 0) / totalInvested
        : 0;
    const mc = simulatePortfolioMonteCarlo(investments, 500, 2026);
    return {
      totalInvested,
      totalProfitEarned,
      projectedProfit,
      monthlyCashflow,
      weightedNetYield,
      mc,
    };
  }, [investments]);

  const handleDownloadTaxCertificate = () => {
    const lines = [
      'ZARIYA PEER-TO-PEER CREDIT MARKETPLACE (PAKISTAN)',
      'ANNUAL WITHHOLDING TAX & PROFIT STATEMENT — TAX YEAR 2026-27',
      '================================================================',
      `Investor Name: ${user.fullName}`,
      `CNIC: ${user.cnic}`,
      `City: ${user.city}`,
      `Statement Date: ${new Date().toISOString().slice(0, 10)}`,
      '',
      `Total Principal Deployed: ${formatPKR(portfolio.totalInvested)}`,
      `Cumulative Net Profit Earned to Date: ${formatPKR(portfolio.totalProfitEarned)}`,
      `Projected Full-Cycle Net Profit: ${formatPKR(portfolio.projectedProfit)}`,
      `Estimated Filer Withholding Tax (15% u/s 151): ${formatPKR(Math.round(portfolio.totalProfitEarned * 0.15))}`,
      `Servicing Fee Applied: ${kibor.servicingFeePct.toFixed(2)}% p.a. (reducing balance)`,
      '',
      'Active Holdings Summary:',
      ...investments.map(
        (i) =>
          `- ${i.loanId} | Grade ${i.grade} | ${formatPKR(i.slicePKR)} | ${i.netYieldPct.toFixed(2)}% net | Earned ${formatPKR(i.profitEarnedToDatePKR)} | Status: ${i.healthStatus}`
      ),
      '',
      'Issued electronically under SECP NBFC/P2P Service Provider Rules (S.R.O. 2121(I)/2025).',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Zariya_Tax_Certificate_${user.cnic.replace(/-/g, '')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Active Portfolio, Repayment & Safeguard Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time Raast installment tracker for borrowers and cash-flow yield ledger with downloadable tax certificates for lenders.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadTaxCertificate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Download Tax Certificate
        </button>
      </div>

      {paidMessage && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950">
          <CheckCircle2 className="h-4 w-4 text-[#144D38]" />
          <span>{paidMessage}</span>
        </div>
      )}

      {/* Section 1: Borrower Repayment Tracker */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Borrower Repayment Tracker (Raast / IBFT)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              On-time repayments build your formal eCIB credit history and unlock lower rates on future loans.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#144D38]">
            <Award className="h-4 w-4" />
            On-Time Streak Active
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {borrowerLoans.map((loan) => {
            const pct = Math.min(100, Math.round((loan.paidInstallments / loan.tenureMonths) * 100));
            return (
              <div key={loan.id} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 space-y-1">
                  <p className="font-display text-base font-semibold text-slate-950">{loan.purpose}</p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono text-slate-700">{loan.id}</span> · Grade {loan.grade} ·{' '}
                    {TRACK_SPECS[loan.track].shortLabel} · {loan.grossAprPct.toFixed(2)}% APR
                  </p>
                  <p className="text-xs font-medium text-[#144D38]">
                    On-time streak: {loan.streakCount} consecutive installment{loan.streakCount === 1 ? '' : 's'}
                    {loan.streakCount >= 4 ? ' (-0.25% loyalty rate unlocked)' : ''}
                  </p>
                </div>

                <div className="lg:col-span-2">
                  <p className="text-[11px] text-slate-500">Remaining Principal</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-950">
                    {formatPKR(loan.remainingPrincipalPKR)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {loan.paidInstallments} / {loan.tenureMonths} paid ({pct}%)
                  </p>
                </div>

                <div className="lg:col-span-2">
                  <p className="text-[11px] text-slate-500">Next Due Date</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {loan.status === 'Settled' ? 'Settled' : loan.nextDueDate}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-slate-600">
                    {formatPKR(loan.monthlyInstallmentPKR)} / mo
                  </p>
                </div>

                <div className="lg:col-span-3 flex lg:justify-end">
                  {loan.status === 'Settled' ? (
                    <span className="text-xs font-semibold text-[#144D38] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Fully Repaid
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onPayInstallment(loan.id);
                        setPaidMessage(
                          `Raast installment of ${formatPKR(loan.monthlyInstallmentPKR)} settled for ${loan.id}. eCIB record updated and on-time streak incremented.`
                        );
                      }}
                      className="rounded-lg bg-[#144D38] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F3C2B] whitespace-nowrap"
                    >
                      Pay via Raast / IBFT ({formatPKR(loan.monthlyInstallmentPKR)})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Lender Cash-Flow & Yield Ledger */}
      <section className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
          <div className="p-5">
            <p className="text-xs text-slate-500">Total Invested Principal</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-950">
              {formatPKR(portfolio.totalInvested)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{investments.length} active slices</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Cumulative Profit Earned</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#144D38]">
              +{formatPKR(portfolio.totalProfitEarned)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
              Projected: +{formatPKR(portfolio.projectedProfit)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Weighted Net Lender Yield</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#144D38]">
              {portfolio.weightedNetYield.toFixed(2)}%
            </p>
            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
              Monte Carlo net: {portfolio.mc.expectedYieldPct.toFixed(2)}%
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">Next Scheduled Payout</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
              05 Jan 2027
            </p>
            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
              Est. {formatPKR(portfolio.monthlyCashflow)} / mo
            </p>
          </div>
        </div>

        {/* Holdings & Loan Health Ledger Table */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Lender Cash-Flow & Yield Ledger
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#144D38]" />
              Shield-Lock Reserve Active
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="px-6 py-3 text-left font-medium">Loan / Borrower</th>
                  <th className="px-4 py-3 text-left font-medium">Grade & Track</th>
                  <th className="px-4 py-3 text-right font-medium">Principal</th>
                  <th className="px-4 py-3 text-right font-medium">Net Yield</th>
                  <th className="px-4 py-3 text-right font-medium">Profit Earned</th>
                  <th className="px-4 py-3 text-left font-medium">Next Payout</th>
                  <th className="px-6 py-3 text-left font-medium">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {investments.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{inv.borrowerName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{inv.loanId}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      Grade {inv.grade} · {TRACK_SPECS[inv.track].shortLabel}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-slate-950">
                      {formatPKR(inv.slicePKR)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#144D38]">
                      {inv.netYieldPct.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#144D38]">
                      +{formatPKR(inv.profitEarnedToDatePKR)}
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-slate-600">
                      {inv.nextPayoutDate}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-800">
                      {inv.healthStatus === 'Reserve Covered' ? (
                        <span className="text-amber-800 font-semibold">Reserve Covered</span>
                      ) : inv.healthStatus === 'Grace Period' ? (
                        <span className="text-amber-700">Grace Period (15d)</span>
                      ) : (
                        <span className="text-[#144D38]">Current</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Monte Carlo Simulation */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Monte Carlo Safeguard-Adjusted Yield Distribution (500 Scenarios)
            </h2>
            <p className="text-xs text-slate-500">
              Models default probability alongside Shield-Lock 3-layer recovery (Dynamic Reserve + CGI 40%–50% partial-loss co-guarantee) against {kibor.tenor} KIBOR ({kibor.ratePct.toFixed(2)}%).
            </p>
          </div>
          <MonteCarloChart summary={portfolio.mc} kiborRatePct={kibor.ratePct} />
        </div>
      </section>
    </div>
  );
}
