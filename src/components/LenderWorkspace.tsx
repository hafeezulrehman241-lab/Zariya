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
import { EscrowBankCard } from './EscrowBankCard';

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
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6E3] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
            Capital Deployment · Segregated Raast Escrow
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B1F18]">
            Peer Lender Marketplace
          </h1>
          <p className="mt-1 text-sm text-[#3F4D47]">
            Fractional notes from {formatPKR(MIN_LENDER_SLICE_PKR)} · {kibor.tenor} KIBOR ({kibor.ratePct.toFixed(2)}%) plus risk-grade spread · Shield-Lock protected.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <p className="text-[11px] text-[#66756E]">Escrow Available</p>
            <p data-testid="lender-wallet-balance" className="font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
              {formatPKR(user.walletPKR)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTopUpWallet(100_000)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E6E3] bg-white px-4 py-2.5 text-xs font-semibold text-[#0D3B2B] hover:border-[#B08D45] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-[#B08D45]" />
            Add Rs100,000
          </button>
        </div>
      </div>

      {/* Private Banking Escrow Pass + Risk-Profile Banner */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5">
          <EscrowBankCard
            holderName={user.fullName}
            cnic={user.cnic}
            balancePKR={user.walletPKR}
            label="Raast Escrow Pass"
            tierLabel={tierPolicy.label}
          />
        </div>

        <div className="xl:col-span-7 rounded-2xl border border-[#E2E6E3] bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <ShieldCheck className="h-4 w-4 text-[#B08D45]" />
              <span className="font-semibold text-[#0B1F18]">Verified Risk Mandate: {tierPolicy.label}</span>
              <span className="text-[#E2E6E3]">·</span>
              <span className="font-mono tabular-nums text-[#0D3B2B]">
                Max single-loan cap: {tierPolicy.maxSingleLoanExposurePct}% ({formatPKR(singleLoanExposureCapPKR)})
              </span>
            </div>
            <p className="text-sm text-[#3F4D47] leading-relaxed">{tierPolicy.description}</p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#E2E6E3] rounded-xl border border-[#E2E6E3] bg-[#F6F7F5] py-3 text-center">
            <div>
              <p className="text-[11px] text-[#66756E]">Deployed Principal</p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0B1F18]">
                {formatPKR(totalDeployedPKR)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#66756E]">Allowed Grades</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#0D3B2B]">
                {tierPolicy.allowedGrades.join(' / ')}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#66756E]">Active Notes</p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0B1F18]">
                {investments.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1" role="group" aria-label="Select lender risk tier">
              {(['conservative', 'balanced', 'growth'] as LenderRiskTier[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChangeRiskTier(t)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    riskTier === t ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
                  }`}
                >
                  {LENDER_TIER_POLICIES[t].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAutoSplitModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#09261C] transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#D2B470]" />
              Auto-Split Portfolio
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-[#0D3B2B]/20 bg-white px-4 py-3 text-xs font-medium text-[#0B1F18]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D3B2B]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Primary vs Secondary Liquidity Board Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'primary'}
            onClick={() => setSubView('primary')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              subView === 'primary' ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
            }`}
          >
            Vetted Primary Loans ({loans.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'secondary'}
            onClick={() => setSubView('secondary')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              subView === 'secondary' ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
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
              className="rounded-xl border border-[#E2E6E3] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1F18] focus:border-[#0D3B2B] focus:outline-none"
            >
              <option value="ALL">All Tracks</option>
              <option value="salaried">Salaried</option>
              <option value="student">Students</option>
              <option value="sme">Small Business</option>
              <option value="startup">Startups</option>
            </select>
            <div className="inline-flex rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1">
              {(['ALL', 'A', 'B', 'C'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                    gradeFilter === g ? 'bg-white text-[#0D3B2B] border border-[#E2E6E3]' : 'text-[#66756E]'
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
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66756E]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search loan ID, city, borrower, or purpose..."
              className="w-full rounded-xl border border-[#E2E6E3] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0B1F18] focus:border-[#0D3B2B] focus:outline-none focus:ring-2 focus:ring-[#B08D45]/25"
            />
          </div>

          <div className="rounded-2xl border border-[#E2E6E3] bg-white divide-y divide-[#E2E6E3] overflow-hidden">
            {filteredLoans.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#66756E]">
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
                    className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center hover:bg-[#F6F7F5]/75 transition-colors"
                  >
                    <div className="lg:col-span-5 space-y-1.5">
                      <h3 className="font-sans text-[15px] font-semibold text-[#0B1F18]">
                        {loan.purpose}
                      </h3>
                      <p className="text-xs text-[#66756E]">
                        <span className="font-mono text-[#0B1F18] font-medium">{loan.id}</span> ·{' '}
                        {TRACK_SPECS[loan.track].shortLabel} · {loan.borrowerCity} ·{' '}
                        <span className="font-semibold text-[#0D3B2B]">Grade {loan.grade}</span> ·{' '}
                        {loan.fundingWindowDaysLeft}d left
                      </p>
                      <p className="text-xs text-[#3F4D47] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F18]">
                          <Layers className="h-3.5 w-3.5 text-[#B08D45]" />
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
                      <p className="text-[11px] font-medium text-[#66756E]">Net Lender Yield (after 2.0% fee)</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-[#0D3B2B]">
                        {loan.netLenderYieldPct.toFixed(2)}%
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-[#66756E]">
                        Borrower APR {loan.grossAprPct.toFixed(2)}% · {loan.tenureMonths}m
                      </p>
                    </div>

                    <div className="lg:col-span-2 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="font-semibold text-[#0B1F18]">{pct}% funded</span>
                        <span className="text-[#66756E]">{loan.lendersCount} peers</span>
                      </div>
                      <div className="h-2 w-full bg-[#F6F7F5] border border-[#E2E6E3] rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct >= 75 ? '#B08D45' : '#0D3B2B',
                          }}
                        />
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-[#66756E]">
                        {formatPKR(loan.fundedPKR)} / {formatPKR(loan.amountPKR)}
                      </p>
                    </div>

                    <div className="lg:col-span-2 flex flex-col lg:items-end gap-1">
                      {remaining < MIN_LENDER_SLICE_PKR ? (
                        <span className="text-xs font-semibold text-[#0D3B2B]">Fully Funded</span>
                      ) : !gradeAllowed ? (
                        <span className="text-[11px] text-[#B08D45] font-semibold text-right">
                          Switch to {loan.grade === 'C' ? 'Growth' : 'Balanced'} tier
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canFund}
                          onClick={() => openFundModal(loan)}
                          className="rounded-xl bg-[#0D3B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09261C] disabled:bg-[#E2E6E3] disabled:text-[#66756E] transition-colors whitespace-nowrap"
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
        <div className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6E3] px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
              Secondary Note-Transfer Board
            </h2>
            <p className="text-xs text-[#66756E] mt-0.5">
              Liquidity for performing Grade A & B slices prior to maturity without penalizing borrowers.
            </p>
          </div>
          {secondaryNotes.length === 0 ? (
            <div className="p-8 text-sm text-[#66756E]">No secondary notes currently listed.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                    <th className="px-6 py-3 text-left font-semibold">Note / Loan</th>
                    <th className="px-4 py-3 text-left font-semibold">Grade & Track</th>
                    <th className="px-4 py-3 text-right font-semibold">Face Value</th>
                    <th className="px-4 py-3 text-right font-semibold">Asking Price</th>
                    <th className="px-4 py-3 text-right font-semibold">Remaining</th>
                    <th className="px-4 py-3 text-right font-semibold">Net Yield</th>
                    <th className="px-6 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3]">
                  {secondaryNotes.map((note) => (
                    <tr key={note.id} className="hover:bg-[#F6F7F5]/70">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-[#0B1F18] font-mono">
                          {note.id} ({note.loanId})
                        </p>
                        <p className="text-[11px] text-[#66756E]">
                          Seller: {note.sellerName} · {note.borrowerCity}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#3F4D47]">
                        Grade {note.grade} · {TRACK_SPECS[note.track].shortLabel}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#66756E]">
                        {formatPKR(note.faceValuePKR)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0B1F18]">
                        {formatPKR(note.askingPricePKR)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#3F4D47]">
                        {note.remainingMonths}m
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0D3B2B]">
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
                          className="rounded-xl bg-[#0D3B2B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#09261C] disabled:bg-[#E2E6E3] disabled:text-[#66756E] whitespace-nowrap"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09261C]/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6E3] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between bg-[#09261C] border-b-2 border-[#B08D45] px-6 py-4 text-white">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Quick Invest · {selectedLoan.id}
                </h2>
                <p className="text-xs text-[#D2B470] font-mono tabular-nums mt-0.5">
                  Grade {selectedLoan.grade} · {selectedLoan.netLenderYieldPct.toFixed(2)}% net yield · {selectedLoan.tenureMonths}m
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLoan(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmFund} className="p-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="quick-slice" className="font-semibold text-[#3F4D47]">
                    Slice Amount (PKR)
                  </label>
                  <span className="font-mono text-[#66756E] tabular-nums">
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
                  className="w-full rounded-xl border border-[#E2E6E3] px-3.5 py-2.5 font-mono text-base font-semibold tabular-nums text-[#0B1F18] focus:border-[#0D3B2B] focus:outline-none focus:ring-2 focus:ring-[#B08D45]/25"
                />
                <div className="mt-2 flex gap-2">
                  {[5_000, 10_000, 25_000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSliceAmount(v)}
                      className="rounded-lg border border-[#E2E6E3] bg-[#F6F7F5] px-3 py-1 font-mono text-xs font-medium text-[#0B1F18] hover:border-[#B08D45]"
                    >
                      {formatPKR(v)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#E2E6E3] rounded-xl border border-[#E2E6E3] bg-[#F6F7F5] text-center">
                <div className="p-3">
                  <p className="text-[11px] text-[#66756E]">Monthly Payout</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#0B1F18]">
                    {formatPKR(sliceProjection.monthlyCashflowPKR)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-[#66756E]">Net Profit</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#0D3B2B]">
                    +{formatPKR(sliceProjection.netProfitPKR)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-[#66756E]">Over KIBOR</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#B08D45]">
                    +{sliceProjection.spreadOverKiborPct.toFixed(2)}%
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLoan(null)}
                  className="rounded-xl border border-[#E2E6E3] px-4 py-2 text-xs font-semibold text-[#3F4D47] hover:bg-[#F6F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0D3B2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09261C]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09261C]/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E6E3] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between bg-[#09261C] border-b-2 border-[#B08D45] px-6 py-4 text-white">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Auto-Split Portfolio ({tierPolicy.label})
                </h2>
                <p className="text-xs text-[#D2B470] mt-0.5">
                  Diversifies across eligible notes within the {tierPolicy.maxSingleLoanExposurePct}% exposure cap.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAutoSplitModal(false)}
                aria-label="Close auto-split modal"
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="autosplit-total" className="font-semibold text-[#3F4D47]">
                    Total Amount to Diversify
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#0D3B2B]">
                    {formatPKR(autoSplitAmount)}
                  </span>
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

              <div className="rounded-xl border border-[#E2E6E3] divide-y divide-[#E2E6E3] max-h-56 overflow-y-auto">
                {autoSplitPreview.length === 0 ? (
                  <p className="p-4 text-xs text-[#66756E]">Not enough eligible loans or balance to auto-split.</p>
                ) : (
                  autoSplitPreview.map((item) => (
                    <div key={item.loan.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#0B1F18]">
                          {item.loan.id} · {item.loan.borrowerName}
                        </p>
                        <p className="text-[11px] text-[#66756E]">
                          Grade {item.loan.grade} · {TRACK_SPECS[item.loan.track].shortLabel} · {item.loan.netLenderYieldPct.toFixed(1)}% net
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-[#0D3B2B]">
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
                  className="rounded-xl border border-[#E2E6E3] px-4 py-2 text-xs font-semibold text-[#3F4D47] hover:bg-[#F6F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={autoSplitPreview.length === 0}
                  onClick={handleConfirmAutoSplit}
                  className="rounded-xl bg-[#0D3B2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09261C] disabled:bg-[#E2E6E3] disabled:text-[#66756E]"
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
