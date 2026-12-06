import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, X } from 'lucide-react';
import {
  KiborConfig,
  LenderInvestment,
  LoanListing,
  MIN_LENDER_SLICE_PKR,
  calculateLenderSliceReturn,
  formatPKR,
  simulatePortfolioMonteCarlo,
} from '../lib/p2pEngine';
import { AppUser } from '../lib/seedData';
import { MonteCarloChart } from './Charts';

interface LenderWorkspaceProps {
  user: AppUser;
  kibor: KiborConfig;
  loans: LoanListing[];
  investments: LenderInvestment[];
  onFundLoan: (loanId: string, slicePKR: number) => void;
  onTopUpWallet: (amountPKR: number) => void;
}

export function LenderWorkspace({
  user,
  kibor,
  loans,
  investments,
  onFundLoan,
  onTopUpWallet,
}: LenderWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'marketplace' | 'portfolio'>('marketplace');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'A' | 'B' | 'C'>('ALL');
  const [query, setQuery] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<LoanListing | null>(null);
  const [sliceAmount, setSliceAmount] = useState<number>(25_000);
  const [fundingFeedback, setFundingFeedback] = useState<string>('');

  const filteredLoans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans.filter((loan) => {
      if (tierFilter !== 'ALL' && loan.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        loan.purpose.toLowerCase().includes(q) ||
        loan.borrowerName.toLowerCase().includes(q) ||
        loan.borrowerCity.toLowerCase().includes(q) ||
        loan.id.toLowerCase().includes(q)
      );
    });
  }, [loans, tierFilter, query]);

  const portfolioStats = useMemo(() => {
    const totalDeployed = investments.reduce((sum, i) => sum + i.slicePKR, 0);
    const weightedApr =
      totalDeployed > 0
        ? investments.reduce((sum, i) => sum + i.slicePKR * i.aprPct, 0) / totalDeployed
        : 0;
    const monthlyCashflow = investments.reduce((sum, i) => sum + i.monthlyCashflowPKR, 0);
    const projectedProfit = investments.reduce((sum, i) => sum + i.projectedProfitPKR, 0);
    const monteCarlo = simulatePortfolioMonteCarlo(investments, kibor.servicingFeePct, 500, 2026);
    return {
      totalDeployed,
      weightedApr,
      monthlyCashflow,
      projectedProfit,
      monteCarlo,
    };
  }, [investments, kibor.servicingFeePct]);

  const openFundingModal = (loan: LoanListing) => {
    const remaining = Math.max(0, loan.amountPKR - loan.fundedPKR);
    const maxAllowed = Math.min(remaining, user.walletPKR);
    setSelectedLoan(loan);
    setSliceAmount(Math.max(MIN_LENDER_SLICE_PKR, Math.min(25_000, maxAllowed)));
    setFundingFeedback('');
  };

  const activeLoanRemaining = selectedLoan
    ? Math.max(0, selectedLoan.amountPKR - selectedLoan.fundedPKR)
    : 0;
  const maxFundableSlice = Math.min(activeLoanRemaining, user.walletPKR);

  const sliceProjection = useMemo(() => {
    if (!selectedLoan) return null;
    return calculateLenderSliceReturn(
      sliceAmount,
      selectedLoan.aprPct,
      selectedLoan.tenureMonths,
      kibor.ratePct,
      kibor.servicingFeePct
    );
  }, [selectedLoan, sliceAmount, kibor.ratePct, kibor.servicingFeePct]);

  const handleConfirmFunding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoan) return;
    if (sliceAmount < MIN_LENDER_SLICE_PKR || sliceAmount > maxFundableSlice) return;
    onFundLoan(selectedLoan.id, sliceAmount);
    setFundingFeedback(
      `Funded ${formatPKR(sliceAmount)} into ${selectedLoan.id} (${selectedLoan.borrowerName}).`
    );
    setSelectedLoan(null);
  };

  return (
    <div className="space-y-8">
      {/* Header & Wallet Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Lender Marketplace & Portfolio
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Co-fund verified PKR borrowers from {formatPKR(MIN_LENDER_SLICE_PKR)} per slice and
            earn {kibor.tenor} KIBOR + risk-adjusted peer yield.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Available PKR Wallet</p>
            <p
              data-testid="lender-wallet-balance"
              className="font-mono text-lg font-semibold tabular-nums text-slate-950"
            >
              {formatPKR(user.walletPKR)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTopUpWallet(100_000)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add PKR 100,000
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'marketplace'}
            onClick={() => setActiveTab('marketplace')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'marketplace'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active Loan Requests ({loans.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'portfolio'}
            onClick={() => setActiveTab('portfolio')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'portfolio'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Portfolio ({investments.length})
          </button>
        </div>

        {fundingFeedback && (
          <div
            role="status"
            className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{fundingFeedback}</span>
          </div>
        )}
      </div>

      {activeTab === 'marketplace' ? (
        <div className="space-y-4">
          {/* Search & Tier Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <label htmlFor="loan-search" className="sr-only">
                Search verified loan requests
              </label>
              <input
                id="loan-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by purpose, borrower, city, or ID..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-1 shrink-0" role="group" aria-label="Filter by risk tier">
              {(['ALL', 'A', 'B', 'C'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    tierFilter === tier
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier === 'ALL' ? 'All Tiers' : `Tier ${tier}`}
                </button>
              ))}
            </div>
          </div>

          {/* Marketplace Table / Structured List */}
          {filteredLoans.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                No loan requests match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTierFilter('ALL');
                  setQuery('');
                }}
                className="mt-3 text-xs font-semibold text-emerald-800 hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
              {filteredLoans.map((loan) => {
                const remaining = Math.max(0, loan.amountPKR - loan.fundedPKR);
                const pct = Math.min(100, Math.round((loan.fundedPKR / loan.amountPKR) * 100));
                const canFund =
                  remaining >= MIN_LENDER_SLICE_PKR && user.walletPKR >= MIN_LENDER_SLICE_PKR;

                return (
                  <article
                    key={loan.id}
                    className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center hover:bg-slate-50/70 transition-colors"
                  >
                    {/* Borrower & Purpose */}
                    <div className="lg:col-span-5 space-y-1">
                      <h3 className="font-display text-base font-semibold text-slate-950">
                        {loan.purpose}
                      </h3>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono text-slate-700">{loan.id}</span> ·{' '}
                        {loan.borrowerName} ({loan.borrowerCity}) · {loan.category}
                      </p>
                      <p className="text-xs text-slate-600">
                        <span
                          className={
                            loan.tier === 'A'
                              ? 'font-semibold text-emerald-800'
                              : loan.tier === 'B'
                                ? 'font-semibold text-amber-800'
                                : 'font-semibold text-slate-700'
                          }
                        >
                          Tier {loan.tier}
                        </span>{' '}
                        · Trust Score{' '}
                        <span className="font-mono tabular-nums">{loan.trustScore}</span> ·{' '}
                        {loan.peerCircleVouches} Peer Circle{' '}
                        {loan.peerCircleVouches === 1 ? 'Vouch' : 'Vouches'}
                      </p>
                    </div>

                    {/* Rate & Tenure */}
                    <div className="lg:col-span-3 flex lg:flex-col justify-between gap-1">
                      <div>
                        <p className="text-[11px] text-slate-500">Annual Yield (APR)</p>
                        <p className="font-mono text-lg font-semibold tabular-nums text-emerald-800">
                          {loan.aprPct.toFixed(2)}%
                        </p>
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500">
                        KIBOR +{loan.riskPremiumPct.toFixed(2)}% · {loan.tenureMonths} months
                      </p>
                    </div>

                    {/* Progress */}
                    <div className="lg:col-span-2 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="font-semibold text-slate-900">{pct}%</span>
                        <span className="text-slate-500">{loan.lendersCount} peers</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500">
                        {formatPKR(loan.fundedPKR)} / {formatPKR(loan.amountPKR)}
                      </p>
                    </div>

                    {/* Action */}
                    <div className="lg:col-span-2 flex lg:justify-end">
                      {remaining < MIN_LENDER_SLICE_PKR ? (
                        <span className="text-xs font-semibold text-emerald-800 whitespace-nowrap">
                          Fully Funded
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canFund}
                          onClick={() => openFundingModal(loan)}
                          aria-label={`Fund slice for ${loan.id} ${loan.borrowerName}`}
                          className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
                        >
                          Fund Slice
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Lender Portfolio & Monte Carlo Analytics */
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <div className="p-5">
              <p className="text-xs text-slate-500">Capital Deployed</p>
              <p
                data-testid="portfolio-deployed-total"
                className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-950"
              >
                {formatPKR(portfolioStats.totalDeployed)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Across {investments.length} active slices
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Weighted Gross APR</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-800">
                {portfolioStats.weightedApr.toFixed(2)}%
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                +{Math.max(0, portfolioStats.weightedApr - kibor.ratePct).toFixed(2)}% over KIBOR
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Monte Carlo Expected Net</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-950">
                {portfolioStats.monteCarlo.expectedYieldPct.toFixed(2)}%
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                P10 downside {portfolioStats.monteCarlo.p10YieldPct.toFixed(2)}%
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Est. Monthly Cashflow</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-950">
                {formatPKR(portfolioStats.monthlyCashflow)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                Net profit {formatPKR(portfolioStats.projectedProfit)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Monte Carlo Net Yield Distribution (500 Scenarios)
              </h2>
              <p className="text-xs text-slate-500">
                Simulates tier-specific default probabilities and Peer Circle recoveries against the{' '}
                {kibor.tenor} KIBOR benchmark ({kibor.ratePct.toFixed(2)}%).
              </p>
            </div>
            <MonteCarloChart
              summary={portfolioStats.monteCarlo}
              kiborRatePct={kibor.ratePct}
            />
          </div>

          {/* Holdings Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Funded Loan Slices
              </h2>
              <span className="font-mono text-xs text-slate-500">
                Servicing fee {kibor.servicingFeePct.toFixed(2)}% p.a.
              </span>
            </div>
            {investments.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">
                You have not funded any slices yet. Switch to Active Loan Requests to invest from{' '}
                {formatPKR(MIN_LENDER_SLICE_PKR)}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-6 py-3 text-left font-medium">Loan / Borrower</th>
                      <th className="px-4 py-3 text-left font-medium">Tier</th>
                      <th className="px-4 py-3 text-right font-medium">Slice Funded</th>
                      <th className="px-4 py-3 text-right font-medium">APR</th>
                      <th className="px-4 py-3 text-right font-medium">Tenure</th>
                      <th className="px-6 py-3 text-right font-medium">Est. Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {investments.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-slate-900">{inv.borrowerName}</p>
                          <p className="text-[11px] text-slate-500">
                            {inv.loanId} · {inv.purpose}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-700">
                          Tier {inv.tier}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-slate-950">
                          {formatPKR(inv.slicePKR)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-emerald-800">
                          {inv.aprPct.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                          {inv.tenureMonths}m
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-emerald-800">
                          +{formatPKR(inv.projectedProfitPKR)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fractional Funding Dialog */}
      {selectedLoan && sliceProjection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fund-dialog-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 id="fund-dialog-title" className="font-display text-lg font-bold text-slate-950">
                  Fund Fractional Slice · {selectedLoan.id}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedLoan.borrowerName} ({selectedLoan.borrowerCity}) · Tier{' '}
                  {selectedLoan.tier} · {selectedLoan.aprPct.toFixed(2)}% APR
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLoan(null)}
                aria-label="Close funding dialog"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmFunding} noValidate className="p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slice-amount" className="font-medium text-slate-700">
                    Slice Amount (PKR)
                  </label>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Max available: {formatPKR(maxFundableSlice)}
                  </span>
                </div>
                <input
                  id="slice-amount"
                  type="number"
                  min={MIN_LENDER_SLICE_PKR}
                  max={maxFundableSlice}
                  step={1}
                  value={sliceAmount}
                  onChange={(e) =>
                    setSliceAmount(
                      Math.min(maxFundableSlice, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base font-semibold tabular-nums text-slate-950 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[10_000, 25_000, 50_000, maxFundableSlice].map((preset, idx) => {
                    if (preset < MIN_LENDER_SLICE_PKR || preset > maxFundableSlice) return null;
                    return (
                      <button
                        key={`${preset}-${idx}`}
                        type="button"
                        onClick={() => setSliceAmount(preset)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700 hover:border-emerald-700 hover:text-emerald-900"
                      >
                        {idx === 3 ? 'Max' : formatPKR(preset)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-center">
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Est. Monthly Cash</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-950">
                    {formatPKR(sliceProjection.monthlyCashflowPKR)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Est. Net Profit</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-800">
                    +{formatPKR(sliceProjection.netProfitPKR)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Net Yield vs KIBOR</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-950">
                    +{sliceProjection.spreadOverKiborPct.toFixed(2)}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedLoan(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sliceAmount < MIN_LENDER_SLICE_PKR || sliceAmount > maxFundableSlice}
                  className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:bg-slate-300"
                >
                  Confirm {formatPKR(sliceAmount)} Funding
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
