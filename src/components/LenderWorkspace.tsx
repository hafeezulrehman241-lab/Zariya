import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Plus, Search, ShieldCheck, Shuffle, X } from 'lucide-react';
import {
  BorrowerTrack,
  KiborConfig,
  LENDER_TIER_POLICIES,
  LenderInvestment,
  LenderRiskTier,
  LoanListing,
  MIN_LENDER_SLICE_PKR,
  SecondaryNoteListing,
  TRACK_SPECS,
  buildAutoSplitPlan,
  calculateLenderSliceReturn,
  formatPKR,
} from '../lib/p2pEngine';
import { AppUser } from '../lib/seedData';

interface LenderWorkspaceProps {
  user: AppUser;
  kibor: KiborConfig;
  loans: LoanListing[];
  investments: LenderInvestment[];
  secondaryNotes: SecondaryNoteListing[];
  onFundLoan: (loanId: string, slicePKR: number) => void;
  onAutoSplitInvest: (plan: { loan: LoanListing; slicePKR: number }[]) => void;
  onBuySecondaryNote: (note: SecondaryNoteListing) => void;
  onChangeRiskTier: (tier: LenderRiskTier) => void;
  onTopUpWallet: (amountPKR: number) => void;
}

export function LenderWorkspace({
  user,
  kibor,
  loans,
  investments,
  secondaryNotes,
  onFundLoan,
  onAutoSplitInvest,
  onBuySecondaryNote,
  onChangeRiskTier,
  onTopUpWallet,
}: LenderWorkspaceProps) {
  const [subView, setSubView] = useState<'primary' | 'secondary'>('primary');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 'A' | 'B' | 'C'>('ALL');
  const [trackFilter, setTrackFilter] = useState<'ALL' | BorrowerTrack>('ALL');
  const [query, setQuery] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<LoanListing | null>(null);
  const [sliceAmount, setSliceAmount] = useState<number>(10_000);
  const [autoSplitAmount, setAutoSplitAmount] = useState<number>(50_000);
  const [showAutoSplitModal, setShowAutoSplitModal] = useState(false);
  const [feedback, setFeedback] = useState('');

  const riskTier: LenderRiskTier = user.riskTier ?? 'balanced';
  const tierPolicy = LENDER_TIER_POLICIES[riskTier];

  const totalDeployedPKR = useMemo(
    () => investments.reduce((sum, inv) => sum + inv.slicePKR, 0),
    [investments]
  );

  const singleLoanExposureCapPKR = Math.max(
    MIN_LENDER_SLICE_PKR,
    Math.floor(((user.walletPKR + totalDeployedPKR) * tierPolicy.maxSingleLoanExposurePct) / 100 / 1_000) * 1_000
  );

  const filteredLoans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans.filter((loan) => {
      if (gradeFilter !== 'ALL' && loan.grade !== gradeFilter) return false;
      if (trackFilter !== 'ALL' && loan.track !== trackFilter) return false;
      if (!q) return true;
      return (
        loan.purpose.toLowerCase().includes(q) ||
        loan.borrowerName.toLowerCase().includes(q) ||
        loan.borrowerCity.toLowerCase().includes(q) ||
        loan.id.toLowerCase().includes(q)
      );
    });
  }, [loans, gradeFilter, trackFilter, query]);

  const autoSplitPreview = useMemo(
    () => buildAutoSplitPlan(Math.min(autoSplitAmount, user.walletPKR), loans, riskTier, totalDeployedPKR),
    [autoSplitAmount, user.walletPKR, loans, riskTier, totalDeployedPKR]
  );

  const sliceProjection = useMemo(() => {
    if (!selectedLoan) return null;
    return calculateLenderSliceReturn(
      sliceAmount,
      selectedLoan.grossAprPct,
      selectedLoan.tenureMonths,
      kibor.ratePct,
      kibor.servicingFeePct
    );
  }, [selectedLoan, sliceAmount, kibor.ratePct, kibor.servicingFeePct]);

  const openFundModal = (loan: LoanListing) => {
    const remaining = Math.max(0, loan.amountPKR - loan.fundedPKR);
    const maxAllowed = Math.min(remaining, user.walletPKR, singleLoanExposureCapPKR);
    setSelectedLoan(loan);
    setSliceAmount(Math.max(MIN_LENDER_SLICE_PKR, Math.min(10_000, maxAllowed)));
    setFeedback('');
  };

  const handleConfirmFund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoan) return;
    const remaining = Math.max(0, selectedLoan.amountPKR - selectedLoan.fundedPKR);
    const maxAllowed = Math.min(remaining, user.walletPKR, singleLoanExposureCapPKR);
    if (sliceAmount < MIN_LENDER_SLICE_PKR || sliceAmount > maxAllowed) return;
    onFundLoan(selectedLoan.id, sliceAmount);
    setFeedback(`Funded ${formatPKR(sliceAmount)} into ${selectedLoan.id} (${selectedLoan.borrowerName}).`);
    setSelectedLoan(null);
  };

  const handleConfirmAutoSplit = () => {
    if (autoSplitPreview.length === 0) return;
    const total = autoSplitPreview.reduce((s, p) => s + p.slicePKR, 0);
    onAutoSplitInvest(autoSplitPreview);
    setFeedback(
      `Auto-Split invested ${formatPKR(total)} across ${autoSplitPreview.length} vetted loans within your ${tierPolicy.label} risk cap.`
    );
    setShowAutoSplitModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Escrow Wallet */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Peer Lender Marketplace & Risk Filter
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Fractional investing from {formatPKR(MIN_LENDER_SLICE_PKR)} · Segregated SBP-regulated escrow · Shield-Lock protected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Available Escrow Wallet</p>
            <p data-testid="lender-wallet-balance" className="font-mono text-lg font-semibold tabular-nums text-slate-950">
              {formatPKR(user.walletPKR)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTopUpWallet(100_000)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Rs100,000
          </button>
        </div>
      </div>

      {/* Lender Risk-Profile Banner (Screen 3) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#144D38]" />
            <span className="font-semibold text-slate-950">Verified Risk Profile: {tierPolicy.label}</span>
            <span className="text-slate-400">·</span>
            <span className="font-mono tabular-nums text-[#144D38]">
              Max single-loan cap: {tierPolicy.maxSingleLoanExposurePct}% ({formatPKR(singleLoanExposureCapPKR)})
            </span>
          </div>
          <p className="text-xs text-slate-600">{tierPolicy.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Select lender risk tier">
            {(['conservative', 'balanced', 'growth'] as LenderRiskTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChangeRiskTier(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  riskTier === t ? 'bg-white text-[#144D38] shadow-xs' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {LENDER_TIER_POLICIES[t].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAutoSplitModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#144D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3C2B] whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Auto-Split Portfolio
          </button>
        </div>
      </section>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#144D38]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Primary vs Secondary Liquidity Board Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'primary'}
            onClick={() => setSubView('primary')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold whitespace-nowrap ${
              subView === 'primary' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            Vetted Primary Loans ({loans.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'secondary'}
            onClick={() => setSubView('secondary')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold whitespace-nowrap ${
              subView === 'secondary' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            Secondary Note-Transfer Board ({secondaryNotes.length})
          </button>
        </div>

        {subView === 'primary' && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by borrower track"
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as 'ALL' | BorrowerTrack)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
            >
              <option value="ALL">All Tracks</option>
              <option value="salaried">Salaried</option>
              <option value="student">Students</option>
              <option value="sme">Small Business</option>
              <option value="startup">Startups</option>
            </select>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {(['ALL', 'A', 'B', 'C'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                    gradeFilter === g ? 'bg-white text-[#144D38] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {g === 'ALL' ? 'All' : `Grade ${g}`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {subView === 'primary' ? (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search loan ID, city, borrower, or purpose..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-[#144D38] focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
            {filteredLoans.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No vetted loan listings match your filters.
              </div>
            ) : (
              filteredLoans.map((loan) => {
                const remaining = Math.max(0, loan.amountPKR - loan.fundedPKR);
                const pct = Math.min(100, Math.round((loan.fundedPKR / loan.amountPKR) * 100));
                const gradeAllowed = tierPolicy.allowedGrades.includes(loan.grade);
                const canFund =
                  gradeAllowed && remaining >= MIN_LENDER_SLICE_PKR && user.walletPKR >= MIN_LENDER_SLICE_PKR;

                return (
                  <article
                    key={loan.id}
                    className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="lg:col-span-5 space-y-1">
                      <h3 className="font-display text-base font-semibold text-slate-950">
                        {loan.purpose}
                      </h3>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono text-slate-700">{loan.id}</span> ·{' '}
                        {TRACK_SPECS[loan.track].shortLabel} · {loan.borrowerCity} ·{' '}
                        <span className="font-semibold text-[#144D38]">Grade {loan.grade}</span> ·{' '}
                        {loan.fundingWindowDaysLeft}d left
                      </p>
                      <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <Layers className="h-3.5 w-3.5 text-[#144D38]" />
                          Shield-Lock:
                        </span>
                        <span>{loan.shieldLockLayers.reservePct.toFixed(1)}% Reserve</span>
                        {loan.shieldLockLayers.directEscrowTarget && (
                          <span>· Direct Escrow ({loan.shieldLockLayers.directEscrowTarget})</span>
                        )}
                        {loan.shieldLockLayers.cgiGuaranteePct > 0 && (
                          <span>· {loan.shieldLockLayers.cgiGuaranteePct}% CGI Guarantee</span>
                        )}
                      </p>
                    </div>

                    <div className="lg:col-span-3">
                      <p className="text-[11px] text-slate-500">Net Lender Yield (after 2.0% fee)</p>
                      <p className="font-mono text-xl font-semibold tabular-nums text-[#144D38]">
                        {loan.netLenderYieldPct.toFixed(2)}%
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500">
                        Borrower APR {loan.grossAprPct.toFixed(2)}% · {loan.tenureMonths}m
                      </p>
                    </div>

                    <div className="lg:col-span-2 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="font-semibold text-slate-900">{pct}% funded</span>
                        <span className="text-slate-500">{loan.lendersCount} peers</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#144D38]" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500">
                        {formatPKR(loan.fundedPKR)} / {formatPKR(loan.amountPKR)}
                      </p>
                    </div>

                    <div className="lg:col-span-2 flex flex-col lg:items-end gap-1">
                      {remaining < MIN_LENDER_SLICE_PKR ? (
                        <span className="text-xs font-semibold text-[#144D38]">Fully Funded</span>
                      ) : !gradeAllowed ? (
                        <span className="text-[11px] text-amber-800 font-medium text-right">
                          Switch to {loan.grade === 'C' ? 'Growth' : 'Balanced'} tier
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canFund}
                          onClick={() => openFundModal(loan)}
                          className="rounded-lg bg-[#144D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3C2B] disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                        >
                          Quick Invest
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Secondary Note-Transfer Board */
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Secondary Note-Transfer Board (Performing Grade A & B Slices)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Provides liquidity for retail lenders needing cash before loan maturity without penalizing borrowers.
            </p>
          </div>
          {secondaryNotes.length === 0 ? (
            <div className="p-8 text-sm text-slate-500">No secondary notes currently listed.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="px-6 py-3 text-left font-medium">Note / Loan</th>
                    <th className="px-4 py-3 text-left font-medium">Grade & Track</th>
                    <th className="px-4 py-3 text-right font-medium">Face Value</th>
                    <th className="px-4 py-3 text-right font-medium">Asking Price</th>
                    <th className="px-4 py-3 text-right font-medium">Remaining</th>
                    <th className="px-4 py-3 text-right font-medium">Net Yield</th>
                    <th className="px-6 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {secondaryNotes.map((note) => (
                    <tr key={note.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900 font-mono">{note.id} ({note.loanId})</p>
                        <p className="text-[11px] text-slate-500">Seller: {note.sellerName} · {note.borrowerCity}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        Grade {note.grade} · {TRACK_SPECS[note.track].shortLabel}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                        {formatPKR(note.faceValuePKR)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-slate-950">
                        {formatPKR(note.askingPricePKR)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                        {note.remainingMonths}m
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#144D38]">
                        {note.netYieldPct.toFixed(1)}%
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={user.walletPKR < note.askingPricePKR}
                          onClick={() => {
                            onBuySecondaryNote(note);
                            setFeedback(`Purchased secondary note ${note.id} for ${formatPKR(note.askingPricePKR)}.`);
                          }}
                          className="rounded-lg bg-[#144D38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3C2B] disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                        >
                          Buy Note
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick Fractional Invest Modal */}
      {selectedLoan && sliceProjection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-950">
                  Quick Invest · {selectedLoan.id}
                </h2>
                <p className="text-xs text-slate-500">
                  Grade {selectedLoan.grade} · {selectedLoan.netLenderYieldPct.toFixed(2)}% net yield · {selectedLoan.tenureMonths}m
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLoan(null)}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmFund} className="p-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="quick-slice" className="font-medium text-slate-700">Slice Amount (PKR)</label>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Cap: {formatPKR(Math.min(selectedLoan.amountPKR - selectedLoan.fundedPKR, user.walletPKR, singleLoanExposureCapPKR))}
                  </span>
                </div>
                <input
                  id="quick-slice"
                  type="number"
                  min={MIN_LENDER_SLICE_PKR}
                  step={1000}
                  value={sliceAmount}
                  onChange={(e) => setSliceAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base font-semibold tabular-nums"
                />
                <div className="mt-2 flex gap-2">
                  {[5_000, 10_000, 25_000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSliceAmount(v)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700 hover:border-[#144D38]"
                    >
                      {formatPKR(v)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-center">
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Monthly Payout</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-slate-950">{formatPKR(sliceProjection.monthlyCashflowPKR)}</p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Net Profit</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#144D38]">+{formatPKR(sliceProjection.netProfitPKR)}</p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">Over KIBOR</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-slate-950">+{sliceProjection.spreadOverKiborPct.toFixed(2)}%</p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLoan(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#144D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3C2B]"
                >
                  Confirm {formatPKR(sliceAmount)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auto-Split Portfolio Modal */}
      {showAutoSplitModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-950">
                  Auto-Split Portfolio ({tierPolicy.label})
                </h2>
                <p className="text-xs text-slate-500">
                  Automatically allocates capital across eligible loans while respecting the {tierPolicy.maxSingleLoanExposurePct}% exposure cap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAutoSplitModal(false)}
                aria-label="Close auto-split modal"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="autosplit-total" className="font-medium text-slate-700">Total Amount to Diversify</label>
                  <span className="font-mono font-semibold tabular-nums text-[#144D38]">{formatPKR(autoSplitAmount)}</span>
                </div>
                <input
                  id="autosplit-total"
                  type="range"
                  min={10_000}
                  max={Math.max(10_000, Math.min(200_000, user.walletPKR))}
                  step={5_000}
                  value={Math.min(autoSplitAmount, Math.max(10_000, user.walletPKR))}
                  onChange={(e) => setAutoSplitAmount(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div className="rounded-lg border border-slate-200 divide-y divide-slate-200 max-h-56 overflow-y-auto">
                {autoSplitPreview.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">Not enough eligible loans or balance to auto-split.</p>
                ) : (
                  autoSplitPreview.map((item) => (
                    <div key={item.loan.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.loan.id} · {item.loan.borrowerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Grade {item.loan.grade} · {TRACK_SPECS[item.loan.track].shortLabel} · {item.loan.netLenderYieldPct.toFixed(1)}% net
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-[#144D38]">
                        {formatPKR(item.slicePKR)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAutoSplitModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={autoSplitPreview.length === 0}
                  onClick={handleConfirmAutoSplit}
                  className="rounded-lg bg-[#144D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3C2B] disabled:bg-slate-300"
                >
                  Invest Across {autoSplitPreview.length} Loans
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
