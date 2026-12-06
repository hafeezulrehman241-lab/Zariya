import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, PlusCircle } from 'lucide-react';
import {
  BorrowerRiskProfile,
  EMPLOYMENT_LABELS,
  EmploymentType,
  KiborConfig,
  LoanListing,
  MAX_LOAN_LIMIT_PKR,
  MIN_LOAN_LIMIT_PKR,
  evaluateCreditRisk,
  formatPKR,
  generateAmortizationSchedule,
} from '../lib/p2pEngine';
import { AppUser } from '../lib/seedData';
import { AmortizationChart, RiskFactorChart } from './Charts';

const TENURE_OPTIONS = [3, 6, 9, 12, 18, 24] as const;
const CATEGORY_OPTIONS: LoanListing['category'][] = [
  'Solar & Energy',
  'Small Business',
  'Education & Skills',
  'Healthcare',
  'Agri & Equipment',
];

interface BorrowerWorkspaceProps {
  user: AppUser;
  kibor: KiborConfig;
  loans: LoanListing[];
  onPublishLoan: (loan: LoanListing) => void;
}

export function BorrowerWorkspace({
  user,
  kibor,
  loans,
  onPublishLoan,
}: BorrowerWorkspaceProps) {
  const [profile, setProfile] = useState<BorrowerRiskProfile>({
    monthlyIncomePKR: 165_000,
    existingMonthlyDebtPKR: 18_000,
    employmentType: 'salaried_verified',
    cleanHistoryMonths: 18,
    peerCircleVouches: 2,
    requestedAmountPKR: 300_000,
    tenureMonths: 12,
  });

  const [category, setCategory] = useState<LoanListing['category']>('Solar & Energy');
  const [purpose, setPurpose] = useState('3kW Solar Inverter & Lithium Backup for Home Office');
  const [purposeError, setPurposeError] = useState('');
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [showScheduleTable, setShowScheduleTable] = useState(false);

  const assessment = useMemo(
    () => evaluateCreditRisk(profile, kibor.ratePct, kibor.originationFeePct),
    [profile, kibor.ratePct, kibor.originationFeePct]
  );

  const schedule = useMemo(
    () =>
      assessment.eligible
        ? generateAmortizationSchedule(
            assessment.effectiveLoanPKR,
            assessment.finalAprPct,
            profile.tenureMonths
          )
        : [],
    [assessment, profile.tenureMonths]
  );

  const myListings = useMemo(
    () => loans.filter((l) => l.isUserCreated || l.borrowerName === user.fullName),
    [loans, user.fullName]
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setPurposeError('');
    if (!assessment.eligible || assessment.tier === 'D') return;
    if (purpose.trim().length < 6) {
      setPurposeError('Provide a clear loan purpose (at least 6 characters) for lenders.');
      return;
    }

    const newId = `ZR-${1046 + loans.length}`;
    const listing: LoanListing = {
      id: newId,
      borrowerName: user.fullName,
      borrowerCity: user.city,
      purpose: purpose.trim(),
      category,
      amountPKR: assessment.effectiveLoanPKR,
      fundedPKR: 0,
      tenureMonths: profile.tenureMonths,
      tier: assessment.tier,
      trustScore: assessment.totalScore,
      kiborRatePct: kibor.ratePct,
      riskPremiumPct: assessment.netRiskPremiumPct,
      aprPct: assessment.finalAprPct,
      peerCircleVouches: profile.peerCircleVouches,
      lendersCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      isUserCreated: true,
    };

    onPublishLoan(listing);
    setPublishedId(newId);
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Borrower Credit Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Instant 5-factor credit risk evaluation priced at {kibor.tenor} KIBOR (
            <span className="font-mono tabular-nums">{kibor.ratePct.toFixed(2)}%</span>) plus
            minimal risk premium. Hard platform ceiling:{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {formatPKR(MAX_LOAN_LIMIT_PKR)}
            </span>
            .
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          Applicant: {user.fullName} · CNIC {user.cnic}
        </div>
      </div>

      {/* Main 2-column Configurator & Decision Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Risk Inputs & Loan Controls */}
        <form
          onSubmit={handlePublish}
          noValidate
          className="xl:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200"
        >
          {/* Financial & Underwriting Profile */}
          <div className="p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                1. Credit Risk & Income Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every field recalculates your Trust Score, Tier Limit, and KIBOR spread live.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="monthly-income"
                  className="block text-xs font-medium text-slate-700"
                >
                  Monthly Income (PKR)
                </label>
                <input
                  id="monthly-income"
                  type="number"
                  min={0}
                  max={2_500_000}
                  step={1}
                  value={profile.monthlyIncomePKR}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      monthlyIncomePKR: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
              <div>
                <label
                  htmlFor="existing-debt"
                  className="block text-xs font-medium text-slate-700"
                >
                  Existing Monthly Debt (PKR)
                </label>
                <input
                  id="existing-debt"
                  type="number"
                  min={0}
                  max={1_000_000}
                  step={1}
                  value={profile.existingMonthlyDebtPKR}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      existingMonthlyDebtPKR: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="employment-type"
                className="block text-xs font-medium text-slate-700"
              >
                Income Verification Category
              </label>
              <select
                id="employment-type"
                value={profile.employmentType}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    employmentType: e.target.value as EmploymentType,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                {(Object.keys(EMPLOYMENT_LABELS) as EmploymentType[]).map((key) => (
                  <option key={key} value={key}>
                    {EMPLOYMENT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="history-months" className="font-medium text-slate-700">
                  Clean Utility & Mobile Wallet Track Record
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {profile.cleanHistoryMonths} months
                </span>
              </div>
              <input
                id="history-months"
                type="range"
                min={0}
                max={36}
                step={1}
                value={profile.cleanHistoryMonths}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, cleanHistoryMonths: Number(e.target.value) }))
                }
                className="mt-2 w-full cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>0m</span>
                <span>12m</span>
                <span>24m+ (Max)</span>
                <span>36m</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">
                  Peer Circle Co-Guarantors (Reduces Risk Premium)
                </span>
                <span className="font-mono tabular-nums text-emerald-800 font-medium">
                  -{assessment.peerCircleDiscountPct.toFixed(2)}% APR
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-slate-100 p-1">
                {[0, 1, 2, 3].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, peerCircleVouches: count }))}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      profile.peerCircleVouches === count
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count === 0 ? 'None' : `${count} ${count === 1 ? 'Peer' : 'Peers'}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loan Parameters */}
          <div className="p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-950">
              2. Loan Terms (PKR 10,000 – PKR 500,000)
            </h2>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="requested-amount" className="font-medium text-slate-700">
                  Requested Loan Amount
                </label>
                <span className="font-mono tabular-nums text-sm font-semibold text-emerald-800">
                  {formatPKR(profile.requestedAmountPKR)}
                </span>
              </div>
              <input
                id="requested-amount"
                type="range"
                min={MIN_LOAN_LIMIT_PKR}
                max={MAX_LOAN_LIMIT_PKR}
                step={5_000}
                value={profile.requestedAmountPKR}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, requestedAmountPKR: Number(e.target.value) }))
                }
                className="mt-2 w-full cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>PKR 10,000</span>
                <span>PKR 250,000</span>
                <span>PKR 500,000 Cap</span>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Repayment Tenure
              </span>
              <div className="grid grid-cols-6 gap-1 rounded-lg bg-slate-100 p-1">
                {TENURE_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, tenureMonths: m }))}
                    className={`rounded-md py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      profile.tenureMonths === m
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="loan-category" className="block text-xs font-medium text-slate-700">
                  Use Category
                </label>
                <select
                  id="loan-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LoanListing['category'])}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="loan-purpose" className="block text-xs font-medium text-slate-700">
                  Specific Purpose
                </label>
                <input
                  id="loan-purpose"
                  type="text"
                  value={purpose}
                  onChange={(e) => {
                    setPurpose(e.target.value);
                    setPurposeError('');
                  }}
                  placeholder="Describe productive use"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
            </div>

            {purposeError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {purposeError}
              </p>
            )}

            <button
              type="submit"
              disabled={!assessment.eligible}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Publish Loan Request ({formatPKR(assessment.effectiveLoanPKR)})
            </button>

            {publishedId && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>
                  Loan <strong className="font-mono">{publishedId}</strong> is now live in the
                  Lender Marketplace and ready for fractional funding.
                </span>
              </div>
            )}
          </div>
        </form>

        {/* Right: Live Underwriting Decision + Charts */}
        <div className="xl:col-span-7 space-y-6">
          {/* Primary Decision KPI Strip */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Automated Underwriting Result</p>
                <p className="mt-0.5 font-display text-lg font-bold text-slate-950">
                  {assessment.tierLabel}
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  assessment.eligible ? 'text-emerald-800' : 'text-red-700'
                }`}
              >
                {assessment.eligible ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <span>{assessment.eligible ? 'Approved for Marketplace' : 'Not Eligible'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-5">
                <p className="text-xs text-slate-500">Zariya Trust Score</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-950">
                  {assessment.totalScore}
                  <span className="text-sm font-normal text-slate-400">/100</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Projected DTI {assessment.projectedDtiPct}%
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">Max Approved Cap</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
                  {formatPKR(assessment.maxApprovedLimitPKR)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Hard ceiling PKR 500,000</p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">Final Annual Rate</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-800">
                  {assessment.eligible ? `${assessment.finalAprPct.toFixed(2)}%` : '—'}
                </p>
                <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                  {assessment.eligible
                    ? `${kibor.ratePct.toFixed(2)}% + ${assessment.netRiskPremiumPct.toFixed(2)}%`
                    : 'Review required'}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">Monthly Installment</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-950">
                  {assessment.eligible ? formatPKR(assessment.monthlyInstallmentPKR) : '—'}
                </p>
                <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                  {assessment.eligible
                    ? `Total markup ${formatPKR(assessment.totalMarkupPKR)}`
                    : 'Adjust inputs'}
                </p>
              </div>
            </div>

            {assessment.rejectionReasons.length > 0 && (
              <div className="border-t border-slate-200 bg-amber-50/70 px-6 py-3.5 text-xs text-amber-950 space-y-1">
                {assessment.rejectionReasons.map((reason) => (
                  <p key={reason} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <span>{reason}</span>
                  </p>
                ))}
              </div>
            )}

            {assessment.eligible && (
              <div className="border-t border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Rate breakdown: <strong className="font-mono">{kibor.tenor} KIBOR</strong> (
                  {kibor.ratePct.toFixed(2)}%) + Base Risk Premium (
                  {assessment.baseRiskPremiumPct.toFixed(2)}%) − Peer Circle Discount (
                  {assessment.peerCircleDiscountPct.toFixed(2)}%)
                </span>
                <span className="font-mono tabular-nums text-slate-700">
                  Origination Fee ({kibor.originationFeePct}%):{' '}
                  {formatPKR(assessment.originationFeePKR)}
                </span>
              </div>
            )}
          </div>

          {/* Amortization Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Repayment Composition & Declining Balance
                </h2>
                <p className="text-xs text-slate-500">
                  Mirrors the NumPy & Matplotlib amortization curve in the exported Streamlit app.
                </p>
              </div>
              {schedule.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowScheduleTable((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 whitespace-nowrap shrink-0"
                >
                  {showScheduleTable ? 'Hide Ledger' : 'View Monthly Ledger'}
                  {showScheduleTable ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>

            <AmortizationChart schedule={schedule} />

            {showScheduleTable && schedule.length > 0 && (
              <div className="overflow-x-auto border-t border-slate-200 pt-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 text-left font-medium">Month</th>
                      <th className="py-2 text-right font-medium">Opening Balance</th>
                      <th className="py-2 text-right font-medium">Principal</th>
                      <th className="py-2 text-right font-medium">KIBOR + Markup</th>
                      <th className="py-2 text-right font-medium">Installment</th>
                      <th className="py-2 text-right font-medium">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {schedule.map((row) => (
                      <tr key={row.month} className="hover:bg-slate-50">
                        <td className="py-2 text-left text-slate-700">Month {row.month}</td>
                        <td className="py-2 text-right text-slate-600">
                          {formatPKR(row.openingBalancePKR)}
                        </td>
                        <td className="py-2 text-right text-emerald-800">
                          {formatPKR(row.principalPKR)}
                        </td>
                        <td className="py-2 text-right text-slate-600">
                          {formatPKR(row.markupPKR)}
                        </td>
                        <td className="py-2 text-right font-semibold text-slate-900">
                          {formatPKR(row.installmentPKR)}
                        </td>
                        <td className="py-2 text-right text-slate-700">
                          {formatPKR(row.closingBalancePKR)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 5-Factor Risk Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                5-Factor Credit Risk Scorecard
              </h2>
              <p className="text-xs text-slate-500">
                Weighted score determines eligibility (minimum 50) and risk tier cap.
              </p>
            </div>
            <RiskFactorChart factors={assessment.factors} />
          </div>
        </div>
      </div>

      {/* Borrower's Published Requests */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-950">
            Your Active Loan Requests
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {myListings.length} active
          </span>
        </div>
        {myListings.length === 0 ? (
          <div className="px-6 py-8 text-sm text-slate-500">
            No loan requests published under {user.fullName} yet. Configure your profile above and
            click <strong className="font-medium text-slate-700">Publish Loan Request</strong> to
            list it in the Lender Marketplace.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {myListings.map((loan) => {
              const pct = Math.min(100, Math.round((loan.fundedPKR / loan.amountPKR) * 100));
              return (
                <div
                  key={loan.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{loan.purpose}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {loan.id} · Tier {loan.tier} · Score {loan.trustScore} · {loan.tenureMonths}{' '}
                      months · {loan.aprPct.toFixed(2)}% APR
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-950">
                      {formatPKR(loan.fundedPKR)} / {formatPKR(loan.amountPKR)} ({pct}%)
                    </p>
                    <div className="mt-1.5 h-1.5 w-44 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-700 transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
