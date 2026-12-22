import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import {
  BorrowerActiveLoan,
  KiborConfig,
  LENDER_TIER_POLICIES,
  LenderInvestment,
  TRACK_SPECS,
  formatPKR,
  simulatePortfolioMonteCarlo,
} from '../lib/p2pEngine';
import { AppUser } from '../lib/seedData';
import { MonteCarloChart } from './Charts';
import { EscrowBankCard } from './EscrowBankCard';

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

  const tierLabel = LENDER_TIER_POLICIES[user.riskTier ?? 'balanced'].label;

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6E3] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
            Private Ledger · Tax Year 2026–27
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B1F18]">
            Portfolio, Repayments & Safeguard Ledger
          </h1>
          <p className="mt-1 text-sm text-[#3F4D47]">
            Real-time Raast installment tracker and cash-flow yield ledger with downloadable withholding tax certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadTaxCertificate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E6E3] bg-white px-4 py-2.5 text-xs font-semibold text-[#0D3B2B] hover:border-[#B08D45] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#B08D45]" />
          Download Tax Certificate
        </button>
      </div>

      {paidMessage && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-[#0D3B2B]/20 bg-white px-4 py-3 text-xs font-medium text-[#0B1F18]">
          <CheckCircle2 className="h-4 w-4 text-[#0D3B2B] shrink-0" />
          <span>{paidMessage}</span>
        </div>
      )}

      {/* Escrow Pass + 4-Metric Private Banking Strip */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5">
          <EscrowBankCard
            holderName={user.fullName}
            cnic={user.cnic}
            balancePKR={user.walletPKR}
            label="Escrow Settlement Account"
            tierLabel={tierLabel}
          />
        </div>

        <div className="xl:col-span-7 grid grid-cols-2 divide-x divide-y divide-[#E2E6E3] rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#66756E]">Total Invested Principal</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0B1F18]">
              {formatPKR(portfolio.totalInvested)}
            </p>
            <p className="mt-1 text-[11px] text-[#66756E]">{investments.length} active fractional slices</p>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#66756E]">Cumulative Profit Earned</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0D3B2B]">
              +{formatPKR(portfolio.totalProfitEarned)}
            </p>
            <p className="mt-1 text-[11px] text-[#66756E] font-mono tabular-nums">
              Projected: +{formatPKR(portfolio.projectedProfit)}
            </p>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#66756E]">Weighted Net Lender Yield</p>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0D3B2B]">
              {portfolio.weightedNetYield.toFixed(2)}%
            </p>
            <p className="mt-1 text-[11px] text-[#66756E] font-mono tabular-nums">
              Monte Carlo net: {portfolio.mc.expectedYieldPct.toFixed(2)}%
            </p>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#66756E]">Next Scheduled Payout</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0B1F18]">
              05 Jan 2027
            </p>
            <p className="mt-1 text-[11px] text-[#B08D45] font-mono font-medium tabular-nums">
              Est. {formatPKR(portfolio.monthlyCashflow)} / mo
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: Borrower Repayment Tracker */}
      <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
        <div className="border-b border-[#E2E6E3] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
              Borrower Repayment Tracker (Raast / IBFT)
            </h2>
            <p className="text-xs text-[#66756E] mt-0.5">
              On-time repayments build formal eCIB credit history and unlock lower rates on future loans.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D3B2B]">
            <Award className="h-4 w-4 text-[#B08D45]" />
            On-Time Streak Active
          </span>
        </div>

        <div className="divide-y divide-[#E2E6E3]">
          {borrowerLoans.map((loan) => {
            const pct = Math.min(100, Math.round((loan.paidInstallments / loan.tenureMonths) * 100));
            return (
              <div key={loan.id} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center hover:bg-[#F6F7F5]/60 transition-colors">
                <div className="lg:col-span-5 space-y-1">
                  <p className="font-sans text-[15px] font-semibold text-[#0B1F18]">{loan.purpose}</p>
                  <p className="text-xs text-[#66756E]">
                    <span className="font-mono text-[#0B1F18] font-medium">{loan.id}</span> · Grade {loan.grade} ·{' '}
                    {TRACK_SPECS[loan.track].shortLabel} · {loan.grossAprPct.toFixed(2)}% APR
                  </p>
                  <p className="text-xs font-medium text-[#0D3B2B]">
                    On-time streak: {loan.streakCount} consecutive installment{loan.streakCount === 1 ? '' : 's'}
                    {loan.streakCount >= 4 ? ' (-0.25% loyalty rate unlocked)' : ''}
                  </p>
                </div>

                <div className="lg:col-span-2">
                  <p className="text-[11px] font-medium text-[#66756E]">Remaining Principal</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                    {formatPKR(loan.remainingPrincipalPKR)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-[#F6F7F5] border border-[#E2E6E3] overflow-hidden">
                      <div className="h-full bg-[#0D3B2B]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#66756E]">
                      {loan.paidInstallments}/{loan.tenureMonths}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <p className="text-[11px] font-medium text-[#66756E]">Next Due Date</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#0B1F18]">
                    {loan.status === 'Settled' ? 'Settled' : loan.nextDueDate}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[#3F4D47]">
                    {formatPKR(loan.monthlyInstallmentPKR)} / mo
                  </p>
                </div>

                <div className="lg:col-span-3 flex lg:justify-end">
                  {loan.status === 'Settled' ? (
                    <span className="text-xs font-semibold text-[#0D3B2B] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-[#B08D45]" />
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
                      className="rounded-xl bg-[#0D3B2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#09261C] transition-colors whitespace-nowrap"
                    >
                      Pay via Raast ({formatPKR(loan.monthlyInstallmentPKR)})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Holdings & Loan Health Ledger Table */}
      <div className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
        <div className="border-b border-[#E2E6E3] px-6 py-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
            Lender Cash-Flow & Yield Ledger
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3F4D47]">
            <ShieldCheck className="h-4 w-4 text-[#B08D45]" />
            Shield-Lock Reserve Active
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                <th className="px-6 py-3 text-left font-semibold">Loan / Borrower</th>
                <th className="px-4 py-3 text-left font-semibold">Grade & Track</th>
                <th className="px-4 py-3 text-right font-semibold">Principal</th>
                <th className="px-4 py-3 text-right font-semibold">Net Yield</th>
                <th className="px-4 py-3 text-right font-semibold">Profit Earned</th>
                <th className="px-4 py-3 text-left font-semibold">Next Payout</th>
                <th className="px-6 py-3 text-left font-semibold">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6E3]">
              {investments.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F6F7F5]/70">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-[#0B1F18]">{inv.borrowerName}</p>
                    <p className="text-[11px] text-[#66756E] font-mono">{inv.loanId}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[#3F4D47]">
                    Grade {inv.grade} · {TRACK_SPECS[inv.track].shortLabel}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0B1F18]">
                    {formatPKR(inv.slicePKR)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0D3B2B] font-medium">
                    {inv.netYieldPct.toFixed(2)}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0D3B2B] font-medium">
                    +{formatPKR(inv.profitEarnedToDatePKR)}
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-[#66756E]">
                    {inv.nextPayoutDate}
                  </td>
                  <td className="px-6 py-3.5 font-semibold">
                    {inv.healthStatus === 'Reserve Covered' ? (
                      <span className="text-[#B08D45]">Reserve Covered</span>
                    ) : inv.healthStatus === 'Grace Period' ? (
                      <span className="text-[#9E2A2B]">Grace Period (15d)</span>
                    ) : (
                      <span className="text-[#0D3B2B]">Current</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Monte Carlo Simulation */}
      <div className="rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
            Monte Carlo Safeguard-Adjusted Yield Distribution
          </h2>
          <p className="text-xs text-[#66756E] mt-0.5">
            500 simulated scenarios modeling default probability with Shield-Lock 3-layer recovery (Dynamic Reserve + CGI 40%–50% co-guarantee) against {kibor.tenor} KIBOR ({kibor.ratePct.toFixed(2)}%).
          </p>
        </div>
        <MonteCarloChart summary={portfolio.mc} kiborRatePct={kibor.ratePct} />
      </div>
    </div>
  );
}
