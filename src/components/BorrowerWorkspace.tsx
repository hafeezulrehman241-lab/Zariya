import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  GraduationCap,
  PlusCircle,
  Rocket,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import {
  BorrowerApplicationInput,
  BorrowerTrack,
  LoanListing,
  KiborConfig,
  TRACK_SPECS,
  evaluateBorrowerApplication,
  formatCNICInput,
  formatPKR,
  generateAmortizationSchedule,
} from '../lib/p2pEngine';
import { Language, UI_COPY } from '../lib/i18n';
import { AppUser } from '../lib/seedData';
import { AmortizationChart, RiskFactorChart } from './Charts';

const TENURE_OPTIONS = [3, 6, 9, 12, 18, 24] as const;

const TRACK_ICONS: Record<BorrowerTrack, React.ComponentType<{ className?: string }>> = {
  salaried: Users,
  student: GraduationCap,
  sme: Briefcase,
  startup: Rocket,
};

interface BorrowerWorkspaceProps {
  user: AppUser;
  kibor: KiborConfig;
  lang: Language;
  initialTrack?: BorrowerTrack;
  loans: LoanListing[];
  onPublishLoan: (loan: LoanListing) => void;
  onToggleLang: () => void;
}

export function BorrowerWorkspace({
  user,
  kibor,
  lang,
  initialTrack = 'sme',
  loans,
  onPublishLoan,
  onToggleLang,
}: BorrowerWorkspaceProps) {
  const [input, setInput] = useState<BorrowerApplicationInput>({
    track: initialTrack,
    monthlyIncomePKR: TRACK_SPECS[initialTrack].defaultIncomePKR,
    existingMonthlyDebtPKR: 15_000,
    tenureMonths: TRACK_SPECS[initialTrack].defaultTenureMonths,
    requestedAmountPKR: TRACK_SPECS[initialTrack].defaultAmountPKR,
    employerOrOrgName:
      initialTrack === 'salaried'
        ? 'Systems Limited'
        : initialTrack === 'student'
          ? 'COMSATS University Islamabad, Lahore Campus'
          : initialTrack === 'sme'
            ? 'Sana Apparel & Trading'
            : 'KhetLink Technologies Pvt. Ltd.',
    jobOrBusinessMonths: 18,
    coSignerName: 'Tariq Mahmood',
    coSignerCnic: '35202-5910234-1',
    vendorOrUniversityName:
      initialTrack === 'student' ? 'University Treasurer Escrow' : 'Verified Wholesale Supplier',
    b2bContractValuePKR: 1_200_000,
    kycVerified: true,
    ecibOverdueDays: 0,
    ecibActiveLoans: 1,
    ecibScore: 718,
    docUploaded: true,
    onTimeStreakDiscountPct: 0,
  });

  const [purpose, setPurpose] = useState(
    initialTrack === 'sme'
      ? 'Winter retail inventory restocking against supplier invoice'
      : initialTrack === 'student'
        ? 'Semester tuition & software development laptop'
        : initialTrack === 'startup'
          ? 'B2B order fulfillment & working capital milestone'
          : '3kW solar inverter & household medical backup'
  );
  const [kfsAccepted, setKfsAccepted] = useState(false);
  const [ecibRunning, setEcibRunning] = useState(false);
  const [ecibCheckedAt, setEcibCheckedAt] = useState('12:04 PM PKT');
  const [uploadedFileName, setUploadedFileName] = useState<string>(TRACK_SPECS[initialTrack].defaultDocs[0]);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [showScheduleTable, setShowScheduleTable] = useState(true);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setInput((prev) => ({
      ...prev,
      track: initialTrack,
      requestedAmountPKR: TRACK_SPECS[initialTrack].defaultAmountPKR,
      monthlyIncomePKR: TRACK_SPECS[initialTrack].defaultIncomePKR,
      tenureMonths: TRACK_SPECS[initialTrack].defaultTenureMonths,
    }));
    setUploadedFileName(TRACK_SPECS[initialTrack].defaultDocs[0]);
  }, [initialTrack]);

  const spec = TRACK_SPECS[input.track];
  const isUr = lang === 'ur';

  const assessment = useMemo(
    () => evaluateBorrowerApplication(input, kibor.ratePct, kibor.servicingFeePct),
    [input, kibor.ratePct, kibor.servicingFeePct]
  );

  const schedule = useMemo(
    () =>
      assessment.eligible
        ? generateAmortizationSchedule(
            assessment.effectiveLoanPKR,
            assessment.grossAprPct,
            input.tenureMonths,
            kibor.servicingFeePct
          )
        : [],
    [assessment, input.tenureMonths, kibor.servicingFeePct]
  );

  const handleTrackSwitch = (nextTrack: BorrowerTrack) => {
    const nextSpec = TRACK_SPECS[nextTrack];
    setInput((prev) => ({
      ...prev,
      track: nextTrack,
      monthlyIncomePKR: nextSpec.defaultIncomePKR,
      requestedAmountPKR: nextSpec.defaultAmountPKR,
      tenureMonths: nextSpec.defaultTenureMonths,
      employerOrOrgName:
        nextTrack === 'salaried'
          ? 'Systems Limited'
          : nextTrack === 'student'
            ? 'COMSATS University Islamabad'
            : nextTrack === 'sme'
              ? 'Lahore Retail & Distribution'
              : 'PakTech Ventures Pvt. Ltd.',
      vendorOrUniversityName:
        nextTrack === 'student'
          ? 'COMSATS Treasurer Office'
          : nextTrack === 'sme'
            ? 'Verified Supplier Escrow'
            : 'Milestone Vendor Account',
    }));
    setPurpose(
      nextTrack === 'salaried'
        ? 'Medical & solar inverter financing via salary-aligned installments'
        : nextTrack === 'student'
          ? 'Semester tuition fee & laptop financing'
          : nextTrack === 'sme'
            ? 'Seasonal inventory restocking against verified supplier invoice'
            : 'B2B contract fulfillment & operational milestone capital'
    );
    setUploadedFileName(nextSpec.defaultDocs[0]);
    setKfsAccepted(false);
    setPublishedId(null);
    setFormError('');
  };

  const handleRunEcibCheck = () => {
    setEcibRunning(true);
    window.setTimeout(() => {
      setEcibRunning(false);
      setEcibCheckedAt(new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }) + ' PKT');
    }, 450);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!assessment.eligible || assessment.grade === 'D') return;
    if (!kfsAccepted) {
      setFormError('Confirm acceptance of the Bilingual Key Fact Statement (KFS) and 24-hour cooling-off notice before publishing.');
      return;
    }
    if (purpose.trim().length < 6) {
      setFormError('Describe your loan purpose clearly (at least 6 characters).');
      return;
    }

    const newId = `ZR-${2047 + loans.length}`;
    const newLoan: LoanListing = {
      id: newId,
      borrowerName: user.fullName,
      borrowerCity: user.city,
      track: input.track,
      purpose: purpose.trim(),
      amountPKR: assessment.effectiveLoanPKR,
      fundedPKR: 0,
      tenureMonths: input.tenureMonths,
      grade: assessment.grade,
      trustScore: assessment.totalScore,
      kiborRatePct: kibor.ratePct,
      spreadPct: assessment.spreadPct,
      grossAprPct: assessment.grossAprPct,
      netLenderYieldPct: assessment.netLenderYieldPct,
      originationFeePct: assessment.originationFeePct,
      lendersCount: 0,
      fundingWindowDaysLeft: 7,
      shieldLockLayers: {
        reservePct: assessment.grade === 'A' ? 1.0 : assessment.grade === 'B' ? 2.0 : 3.5,
        directEscrowTarget:
          input.track === 'salaried' ? undefined : input.vendorOrUniversityName || 'Verified Escrow Counterparty',
        cgiGuaranteePct: assessment.cgiGuaranteePct,
      },
      healthStatus: 'Current',
      createdAt: new Date().toISOString().slice(0, 10),
      isUserCreated: true,
    };

    onPublishLoan(newLoan);
    setPublishedId(newId);
  };

  const stepItems = [
    { step: 1, title: 'CNIC & NADRA Selfie KYC', done: input.kycVerified, meta: user.cnic },
    {
      step: 2,
      title: 'eCIB Credit Bureau Check',
      done: input.ecibOverdueDays <= 30,
      meta: `CIR ${input.ecibScore} · Checked ${ecibCheckedAt}`,
    },
    {
      step: 3,
      title: 'Segment Document Upload',
      done: input.docUploaded,
      meta: uploadedFileName,
    },
    {
      step: 4,
      title: 'Key Fact Statement Approval',
      done: kfsAccepted,
      meta: 'English & Urdu · 24h Cooling-Off',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Borrower Application & Credit Check Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dynamic underwriting for {spec.label} priced against {kibor.tenor} KIBOR ({kibor.ratePct.toFixed(2)}% p.a.) with mandatory bilingual Key Fact Statement.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="font-mono text-slate-500 whitespace-nowrap">
            {user.fullName} · {user.cnic}
          </span>
          <button
            type="button"
            onClick={onToggleLang}
            className="font-semibold text-[#144D38] hover:underline whitespace-nowrap shrink-0"
          >
            {isUr ? 'English View' : 'اردو KFS'}
          </button>
        </div>
      </div>

      {/* Step-by-Step Verification Bar (Screen 2) */}
      <section
        aria-label="Verification progress"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white"
      >
        {stepItems.map((s) => (
          <div key={s.step} className="p-4 flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                s.done ? 'bg-[#144D38] text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {s.step}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-950">{s.title}</p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">{s.meta}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Track Switcher */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" role="tablist" aria-label="Borrower segment track">
        {(['salaried', 'student', 'sme', 'startup'] as BorrowerTrack[]).map((t) => {
          const Icon = TRACK_ICONS[t];
          const active = input.track === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTrackSwitch(t)}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                active
                  ? 'border-[#144D38] bg-emerald-50/70 text-[#144D38]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-mono text-[11px] tabular-nums text-slate-500">
                  up to {formatPKR(TRACK_SPECS[t].maxAmountPKR)}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold">{TRACK_SPECS[t].label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{TRACK_SPECS[t].disbursementMode}</p>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Portal Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Segment-Specific Form */}
        <form
          onSubmit={handlePublish}
          noValidate
          className="xl:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200"
        >
          {/* Section 1: Segment Identity & Income */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-950">
                1. {spec.shortLabel} Profile & eCIB Inputs
              </h2>
              <button
                type="button"
                onClick={handleRunEcibCheck}
                className="text-xs font-semibold text-[#144D38] hover:underline whitespace-nowrap"
              >
                {ecibRunning ? 'Checking eCIB...' : 'Re-run eCIB Pull'}
              </button>
            </div>

            <div>
              <label htmlFor="org-name" className="block text-xs font-medium text-slate-700">
                {input.track === 'salaried'
                  ? 'Employer Organization'
                  : input.track === 'student'
                    ? 'HEC-Recognized University'
                    : input.track === 'sme'
                      ? 'Registered Business / Shop Name'
                      : 'SECP-Registered Startup Name'}
              </label>
              <input
                id="org-name"
                type="text"
                value={input.employerOrOrgName}
                onChange={(e) => setInput((p) => ({ ...p, employerOrOrgName: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#144D38] focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
              />
            </div>

            {input.track === 'student' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cosigner-name" className="block text-xs font-medium text-slate-700">
                    Guardian Co-Signer Name
                  </label>
                  <input
                    id="cosigner-name"
                    type="text"
                    value={input.coSignerName ?? ''}
                    onChange={(e) => setInput((p) => ({ ...p, coSignerName: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cosigner-cnic" className="block text-xs font-medium text-slate-700">
                    Co-Signer CNIC
                  </label>
                  <input
                    id="cosigner-cnic"
                    type="text"
                    value={input.coSignerCnic ?? ''}
                    onChange={(e) => setInput((p) => ({ ...p, coSignerCnic: formatCNICInput(e.target.value) }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
            )}

            {input.track !== 'salaried' && (
              <div>
                <label htmlFor="escrow-target" className="block text-xs font-medium text-slate-700">
                  {input.track === 'student'
                    ? 'University Treasurer Account (Direct Escrow)'
                    : 'Verified Supplier / Vendor Invoice Name (Shield-Lock Layer 2)'}
                </label>
                <input
                  id="escrow-target"
                  type="text"
                  value={input.vendorOrUniversityName ?? ''}
                  onChange={(e) => setInput((p) => ({ ...p, vendorOrUniversityName: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {input.track === 'startup' && (
              <div>
                <label htmlFor="b2b-contract" className="block text-xs font-medium text-slate-700">
                  Verified B2B Contract / PO Value (PKR)
                </label>
                <input
                  id="b2b-contract"
                  type="number"
                  min={0}
                  step={50_000}
                  value={input.b2bContractValuePKR ?? 0}
                  onChange={(e) => setInput((p) => ({ ...p, b2bContractValuePKR: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="monthly-income" className="block text-xs font-medium text-slate-700">
                  {input.track === 'student' ? 'Guardian Income (PKR)' : 'Net Monthly Cash Flow (PKR)'}
                </label>
                <input
                  id="monthly-income"
                  type="number"
                  min={0}
                  step={5_000}
                  value={input.monthlyIncomePKR}
                  onChange={(e) => setInput((p) => ({ ...p, monthlyIncomePKR: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="existing-debt" className="block text-xs font-medium text-slate-700">
                  Existing Monthly Debt (PKR)
                </label>
                <input
                  id="existing-debt"
                  type="number"
                  min={0}
                  step={2_000}
                  value={input.existingMonthlyDebtPKR}
                  onChange={(e) => setInput((p) => ({ ...p, existingMonthlyDebtPKR: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ecib-score" className="block text-xs font-medium text-slate-700">
                  eCIB CIR Score (550–850)
                </label>
                <input
                  id="ecib-score"
                  type="number"
                  min={500}
                  max={850}
                  value={input.ecibScore}
                  onChange={(e) => setInput((p) => ({ ...p, ecibScore: Number(e.target.value) || 550 }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="tenure-months" className="block text-xs font-medium text-slate-700">
                  {input.track === 'salaried' ? 'Job Tenure (Months)' : 'Operating History (Months)'}
                </label>
                <input
                  id="tenure-months"
                  type="number"
                  min={0}
                  max={120}
                  value={input.jobOrBusinessMonths}
                  onChange={(e) => setInput((p) => ({ ...p, jobOrBusinessMonths: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Document Upload Control */}
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">Required {spec.shortLabel} Documents</span>
                <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#144D38] hover:underline">
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setUploadedFileName(file.name);
                        setInput((p) => ({ ...p, docUploaded: true }));
                      }
                    }}
                  />
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                {spec.defaultDocs.join(' · ')}
              </p>
              <p className="text-[11px] font-medium text-emerald-800 inline-flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5" />
                Verified: {uploadedFileName}
              </p>
            </div>
          </div>

          {/* Section 2: Loan Terms & Consent */}
          <div className="p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-950">
              2. Loan Amount & Repayment Tenure
            </h2>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="req-amount" className="font-medium text-slate-700">
                  Requested Amount ({formatPKR(spec.minAmountPKR)} – {formatPKR(spec.maxAmountPKR)})
                </label>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#144D38]">
                  {formatPKR(input.requestedAmountPKR)}
                </span>
              </div>
              <input
                id="req-amount"
                type="range"
                min={spec.minAmountPKR}
                max={spec.maxAmountPKR}
                step={5_000}
                value={Math.min(spec.maxAmountPKR, Math.max(spec.minAmountPKR, input.requestedAmountPKR))}
                onChange={(e) => setInput((p) => ({ ...p, requestedAmountPKR: Number(e.target.value) }))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Tenure (Months)</span>
              <div className="grid grid-cols-6 gap-1 rounded-lg bg-slate-100 p-1">
                {TENURE_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, tenureMonths: m }))}
                    className={`rounded-md py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      input.tenureMonths === m
                        ? 'bg-white text-[#144D38] shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="loan-purpose" className="block text-xs font-medium text-slate-700">
                Specific Purpose
              </label>
              <input
                id="loan-purpose"
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={kfsAccepted}
                onChange={(e) => {
                  setKfsAccepted(e.target.checked);
                  setFormError('');
                }}
                className="mt-0.5 h-4 w-4 accent-[#144D38]"
              />
              <span>
                I accept the Bilingual Key Fact Statement (English/Urdu), 24-hour cooling-off right, and mandatory eCIB repayment reporting.
              </span>
            </label>

            {formError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={!assessment.eligible}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#144D38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3C2B] disabled:bg-slate-300 disabled:text-slate-600 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Publish Approved Request ({formatPKR(assessment.effectiveLoanPKR)})
            </button>

            {publishedId && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#144D38] mt-0.5" />
                <span>
                  Listing <strong className="font-mono">{publishedId}</strong> is live in the Lender Marketplace with a 7-day funding window.
                </span>
              </div>
            )}
          </div>
        </form>

        {/* Right: Instant Risk Grade & Bilingual Key Fact Statement (KFS) */}
        <div className="xl:col-span-7 space-y-6">
          {/* Bilingual KFS Card */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="bg-[#144D38] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs text-emerald-200 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? UI_COPY.kfsTitle.ur : UI_COPY.kfsTitle.en}
                </p>
                <p className="font-display text-lg font-bold mt-0.5">
                  {assessment.gradeLabel}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                {assessment.eligible ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-200" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-300" />
                )}
                <span>{assessment.eligible ? 'Eligible · Shield-Lock Ready' : 'Review Required'}</span>
              </div>
            </div>

            {/* Key Metric Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200">
              <div className="p-4">
                <p className="text-[11px] text-slate-500">
                  {isUr ? UI_COPY.kfsLabels.principal.ur : UI_COPY.kfsLabels.principal.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-950">
                  {formatPKR(assessment.effectiveLoanPKR)}
                </p>
                <p className="text-[11px] text-slate-500 font-mono">
                  DSTI {assessment.projectedDstiPct}% / {assessment.maxAllowedDstiPct || 35}%
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] text-slate-500">
                  {isUr ? UI_COPY.kfsLabels.apr.ur : UI_COPY.kfsLabels.apr.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#144D38]">
                  {assessment.eligible ? `${assessment.grossAprPct.toFixed(2)}%` : '—'}
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {assessment.eligible ? `${kibor.ratePct.toFixed(2)}% + ${assessment.spreadPct.toFixed(2)}%` : 'Declined'}
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] text-slate-500">
                  {isUr ? UI_COPY.kfsLabels.netDisbursed.ur : UI_COPY.kfsLabels.netDisbursed.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-950">
                  {assessment.eligible ? formatPKR(assessment.netDisbursedPKR) : '—'}
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Fee {assessment.originationFeePct}% ({formatPKR(assessment.originationFeePKR)})
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] text-slate-500">
                  {isUr ? UI_COPY.kfsLabels.installment.ur : UI_COPY.kfsLabels.installment.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-950">
                  {assessment.eligible ? formatPKR(assessment.monthlyInstallmentPKR) : '—'}
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {input.tenureMonths} equal installments
                </p>
              </div>
            </div>

            {assessment.rejectionReasons.length > 0 && (
              <div className="bg-amber-50 border-b border-amber-200 px-6 py-3.5 space-y-1 text-xs text-amber-950">
                {assessment.rejectionReasons.map((r) => (
                  <p key={r} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <span>{r}</span>
                  </p>
                ))}
              </div>
            )}

            {/* Shield-Lock & Cooling-Off Disclosures */}
            <div className="px-6 py-4 space-y-2 text-xs text-slate-600 bg-slate-50/60">
              <p className={isUr ? 'font-urdu text-right' : ''} dir={isUr ? 'rtl' : 'ltr'}>
                <strong className="text-slate-900">
                  {isUr ? UI_COPY.kfsLabels.shieldLock.ur : UI_COPY.kfsLabels.shieldLock.en}:
                </strong>{' '}
                Dynamic reserve ({formatPKR(assessment.shieldLockReservePKR)}) · {assessment.disbursementMode}
                {assessment.cgiGuaranteePct > 0 ? ` · ${assessment.cgiGuaranteePct}% SECP CGI partial-loss guarantee` : ''}
              </p>
              <p className={isUr ? 'font-urdu text-right' : ''} dir={isUr ? 'rtl' : 'ltr'}>
                {isUr ? UI_COPY.kfsCoolingOff.ur : UI_COPY.kfsCoolingOff.en}
              </p>
              <p className={`text-slate-500 ${isUr ? 'font-urdu text-right' : ''}`} dir={isUr ? 'rtl' : 'ltr'}>
                {isUr ? UI_COPY.kfsCollectionHours.ur : UI_COPY.kfsCollectionHours.en}
              </p>
            </div>
          </div>

          {/* Amortization & Full Month-by-Month Schedule */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-950">
                  {isUr ? UI_COPY.kfsLabels.schedule.ur : UI_COPY.kfsLabels.schedule.en}
                </h2>
                <p className="text-xs text-slate-500">
                  Reducing-balance amortization · Total markup {formatPKR(assessment.totalGrossInterestPKR)} · Net lender interest {formatPKR(assessment.netInterestToLendersPKR)}
                </p>
              </div>
              {schedule.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowScheduleTable((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#144D38] whitespace-nowrap shrink-0"
                >
                  {showScheduleTable ? 'Hide Table' : 'Show Table'}
                  {showScheduleTable ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>

            <AmortizationChart schedule={schedule} />

            {showScheduleTable && schedule.length > 0 && (
              <div className="overflow-x-auto border-t border-slate-200 pt-4 max-h-72 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 text-left font-medium">Month</th>
                      <th className="py-2 text-right font-medium">Opening</th>
                      <th className="py-2 text-right font-medium">Principal</th>
                      <th className="py-2 text-right font-medium">Gross Markup</th>
                      <th className="py-2 text-right font-medium">Installment</th>
                      <th className="py-2 text-right font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {schedule.map((row) => (
                      <tr key={row.month} className="hover:bg-slate-50">
                        <td className="py-2 text-slate-700">M{row.month}</td>
                        <td className="py-2 text-right text-slate-600">{formatPKR(row.openingBalancePKR)}</td>
                        <td className="py-2 text-right text-[#144D38]">{formatPKR(row.principalPKR)}</td>
                        <td className="py-2 text-right text-slate-600">{formatPKR(row.markupPKR)}</td>
                        <td className="py-2 text-right font-semibold text-slate-900">{formatPKR(row.installmentPKR)}</td>
                        <td className="py-2 text-right text-slate-700">{formatPKR(row.closingBalancePKR)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 5-Factor Underwriting Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Credit Underwriting Scorecard ({assessment.totalScore}/100)
            </h2>
            <RiskFactorChart factors={assessment.factors} />
          </div>
        </div>
      </div>
    </div>
  );
}
