import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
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
import { ZariyaLogo } from './ZariyaLogo';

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
  const [kfsCopied, setKfsCopied] = useState(false);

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

  const buildKfsText = () => {
    const lines = [
      'ZARIYA PEER-TO-PEER CREDIT MARKETPLACE (PAKISTAN)',
      `KEY FACT STATEMENT (KFS) — ${isUr ? 'ENGLISH & URDU SUMMARY' : 'ENGLISH SUMMARY'}`,
      '================================================================',
      `Applicant: ${user.fullName} | CNIC: ${user.cnic}`,
      `Track: ${spec.label} | Organization: ${input.employerOrOrgName}`,
      `Assigned Risk Grade: ${assessment.gradeLabel} (Score ${assessment.totalScore}/100)`,
      `Eligibility: ${assessment.eligible ? 'Eligible · Shield-Lock Ready' : 'Review Required'}`,
      `Purpose: ${purpose.trim()}`,
      '',
      `Approved Principal: ${formatPKR(assessment.effectiveLoanPKR)}`,
      `Benchmark Pricing: ${kibor.tenor} KIBOR (${kibor.ratePct.toFixed(2)}%) + Spread (${assessment.spreadPct.toFixed(2)}%) = ${assessment.grossAprPct.toFixed(2)}% p.a. APR`,
      `Origination Fee: ${assessment.originationFeePct}% (${formatPKR(assessment.originationFeePKR)})`,
      `Net Cash Disbursed: ${formatPKR(assessment.netDisbursedPKR)}`,
      `Monthly Installment: ${formatPKR(assessment.monthlyInstallmentPKR)} x ${input.tenureMonths} months`,
      `Total Gross Markup: ${formatPKR(assessment.totalGrossInterestPKR)}`,
      `Net Interest to Peer Lenders (after ${kibor.servicingFeePct.toFixed(2)}% fee): ${formatPKR(assessment.netInterestToLendersPKR)}`,
      `Projected DSTI: ${assessment.projectedDstiPct}% (Max Allowed: ${assessment.maxAllowedDstiPct || 35}%)`,
      '',
      `Shield-Lock Safeguard: Dynamic Reserve ${formatPKR(assessment.shieldLockReservePKR)} | ${assessment.disbursementMode}${
        assessment.cgiGuaranteePct > 0 ? ` | ${assessment.cgiGuaranteePct}% SECP CGI partial-loss guarantee` : ''
      }`,
      `Cooling-Off Right: ${UI_COPY.kfsCoolingOff.en}`,
      `Ethical Collections: ${UI_COPY.kfsCollectionHours.en}`,
      '',
      'Issued electronically under SECP Digital Lending Circular No. 12 of 2024 & Circular No. 26 of 2026.',
    ];
    return lines.join('\n');
  };

  const handleCopyKfs = async () => {
    const content = buildKfsText();
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setKfsCopied(true);
    window.setTimeout(() => setKfsCopied(false), 2000);
  };

  const handleDownloadKfs = () => {
    const content = buildKfsText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Zariya_KFS_${spec.shortLabel.replace(/\s+/g, '_')}_${input.tenureMonths}m.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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

  const fieldClasses =
    'mt-1 w-full rounded-xl border border-[#E2E6E3] bg-white px-3.5 py-2.5 text-sm text-[#0B1F18] focus:border-[#0D3B2B] focus:outline-none focus:ring-2 focus:ring-[#B08D45]/25 transition-colors';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6E3] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
            Credit Origination Desk · {spec.shortLabel}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B1F18]">
            Borrower Application & Credit Check
          </h1>
          <p className="mt-1 text-sm text-[#3F4D47]">
            Dynamic underwriting priced against {kibor.tenor} KIBOR ({kibor.ratePct.toFixed(2)}% p.a.) with mandatory bilingual Key Fact Statement.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs shrink-0">
          <span className="font-mono text-[#66756E] whitespace-nowrap">
            {user.fullName} · {user.cnic}
          </span>
          <button
            type="button"
            onClick={onToggleLang}
            className="rounded-lg border border-[#E2E6E3] bg-white px-3 py-1.5 font-semibold text-[#0D3B2B] hover:border-[#B08D45] transition-colors whitespace-nowrap shrink-0"
          >
            {isUr ? 'English View' : 'اردو KFS'}
          </button>
        </div>
      </div>

      {/* Step-by-Step Verification Bar */}
      <section
        aria-label="Verification progress"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E3] rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden"
      >
        {stepItems.map((s) => (
          <div key={s.step} className="p-4 flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                s.done ? 'bg-[#0D3B2B] text-[#D2B470]' : 'bg-[#F6F7F5] text-[#66756E] border border-[#E2E6E3]'
              }`}
            >
              {s.step}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0B1F18]">{s.title}</p>
              <p className="text-[11px] text-[#66756E] truncate mt-0.5">{s.meta}</p>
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
              className={`rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#0D3B2B] bg-[#0D3B2B] text-white'
                  : 'border-[#E2E6E3] bg-white text-[#3F4D47] hover:border-[#B08D45]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D2B470]' : 'text-[#0D3B2B]'}`} />
                <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-[#D2B470]' : 'text-[#66756E]'}`}>
                  up to {formatPKR(TRACK_SPECS[t].maxAmountPKR)}
                </span>
              </div>
              <p className={`mt-2.5 text-xs font-semibold ${active ? 'text-white' : 'text-[#0B1F18]'}`}>
                {TRACK_SPECS[t].label}
              </p>
              <p className={`text-[11px] mt-0.5 ${active ? 'text-white/75' : 'text-[#66756E]'}`}>
                {TRACK_SPECS[t].disbursementMode}
              </p>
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
          className="xl:col-span-5 rounded-2xl border border-[#E2E6E3] bg-white divide-y divide-[#E2E6E3] overflow-hidden"
        >
          {/* Section 1 */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                1. {spec.shortLabel} Profile & eCIB
              </h2>
              <button
                type="button"
                onClick={handleRunEcibCheck}
                className="text-xs font-semibold text-[#0D3B2B] hover:text-[#B08D45] transition-colors whitespace-nowrap shrink-0"
              >
                {ecibRunning ? 'Checking eCIB...' : 'Re-run eCIB Pull'}
              </button>
            </div>

            <div>
              <label htmlFor="org-name" className="block text-xs font-semibold text-[#3F4D47]">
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
                className={fieldClasses}
              />
            </div>

            {input.track === 'student' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cosigner-name" className="block text-xs font-semibold text-[#3F4D47]">
                    Guardian Co-Signer Name
                  </label>
                  <input
                    id="cosigner-name"
                    type="text"
                    value={input.coSignerName ?? ''}
                    onChange={(e) => setInput((p) => ({ ...p, coSignerName: e.target.value }))}
                    className={fieldClasses}
                  />
                </div>
                <div>
                  <label htmlFor="cosigner-cnic" className="block text-xs font-semibold text-[#3F4D47]">
                    Co-Signer CNIC
                  </label>
                  <input
                    id="cosigner-cnic"
                    type="text"
                    value={input.coSignerCnic ?? ''}
                    onChange={(e) => setInput((p) => ({ ...p, coSignerCnic: formatCNICInput(e.target.value) }))}
                    className={`${fieldClasses} font-mono`}
                  />
                </div>
              </div>
            )}

            {input.track !== 'salaried' && (
              <div>
                <label htmlFor="escrow-target" className="block text-xs font-semibold text-[#3F4D47]">
                  {input.track === 'student'
                    ? 'University Treasurer Account (Direct Escrow)'
                    : 'Verified Supplier / Vendor Invoice (Shield-Lock Layer 2)'}
                </label>
                <input
                  id="escrow-target"
                  type="text"
                  value={input.vendorOrUniversityName ?? ''}
                  onChange={(e) => setInput((p) => ({ ...p, vendorOrUniversityName: e.target.value }))}
                  className={fieldClasses}
                />
              </div>
            )}

            {input.track === 'startup' && (
              <div>
                <label htmlFor="b2b-contract" className="block text-xs font-semibold text-[#3F4D47]">
                  Verified B2B Contract / PO Value (PKR)
                </label>
                <input
                  id="b2b-contract"
                  type="number"
                  min={0}
                  step={50_000}
                  value={input.b2bContractValuePKR ?? 0}
                  onChange={(e) => setInput((p) => ({ ...p, b2bContractValuePKR: Number(e.target.value) || 0 }))}
                  className={`${fieldClasses} font-mono tabular-nums`}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="monthly-income" className="block text-xs font-semibold text-[#3F4D47]">
                  {input.track === 'student' ? 'Guardian Income (PKR)' : 'Monthly Cash Flow (PKR)'}
                </label>
                <input
                  id="monthly-income"
                  type="number"
                  min={0}
                  step={5_000}
                  value={input.monthlyIncomePKR}
                  onChange={(e) => setInput((p) => ({ ...p, monthlyIncomePKR: Number(e.target.value) || 0 }))}
                  className={`${fieldClasses} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="existing-debt" className="block text-xs font-semibold text-[#3F4D47]">
                  Existing Debt (PKR)
                </label>
                <input
                  id="existing-debt"
                  type="number"
                  min={0}
                  step={2_000}
                  value={input.existingMonthlyDebtPKR}
                  onChange={(e) => setInput((p) => ({ ...p, existingMonthlyDebtPKR: Number(e.target.value) || 0 }))}
                  className={`${fieldClasses} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ecib-score" className="block text-xs font-semibold text-[#3F4D47]">
                  eCIB CIR Score (550–850)
                </label>
                <input
                  id="ecib-score"
                  type="number"
                  min={500}
                  max={850}
                  value={input.ecibScore}
                  onChange={(e) => setInput((p) => ({ ...p, ecibScore: Number(e.target.value) || 550 }))}
                  className={`${fieldClasses} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="tenure-months" className="block text-xs font-semibold text-[#3F4D47]">
                  {input.track === 'salaried' ? 'Job Tenure (Months)' : 'Operating History (Months)'}
                </label>
                <input
                  id="tenure-months"
                  type="number"
                  min={0}
                  max={120}
                  value={input.jobOrBusinessMonths}
                  onChange={(e) => setInput((p) => ({ ...p, jobOrBusinessMonths: Number(e.target.value) || 0 }))}
                  className={`${fieldClasses} font-mono tabular-nums`}
                />
              </div>
            </div>

            {/* Document Upload Control */}
            <div className="rounded-xl border border-dashed border-[#E2E6E3] bg-[#F6F7F5] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0B1F18]">Required {spec.shortLabel} Documents</span>
                <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0D3B2B] hover:text-[#B08D45] transition-colors">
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
              <p className="text-[11px] text-[#66756E]">{spec.defaultDocs.join(' · ')}</p>
              <p className="text-[11px] font-medium text-[#0D3B2B] inline-flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5 text-[#B08D45]" />
                Verified: {uploadedFileName}
              </p>
            </div>
          </div>

          {/* Section 2: Loan Terms & Consent */}
          <div className="p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
              2. Facility Amount & Tenure
            </h2>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="req-amount" className="font-semibold text-[#3F4D47]">
                  Requested Amount ({formatPKR(spec.minAmountPKR)} – {formatPKR(spec.maxAmountPKR)})
                </label>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0D3B2B]">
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
              <span className="block text-xs font-semibold text-[#3F4D47] mb-1.5">Tenure (Months)</span>
              <div className="grid grid-cols-6 gap-1 rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1">
                {TENURE_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, tenureMonths: m }))}
                    className={`rounded-lg py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      input.tenureMonths === m
                        ? 'bg-[#0D3B2B] text-white'
                        : 'text-[#66756E] hover:text-[#0B1F18]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="loan-purpose" className="block text-xs font-semibold text-[#3F4D47]">
                Specific Purpose
              </label>
              <input
                id="loan-purpose"
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className={fieldClasses}
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#3F4D47] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={kfsAccepted}
                onChange={(e) => {
                  setKfsAccepted(e.target.checked);
                  setFormError('');
                }}
                className="mt-0.5 h-4 w-4 accent-[#0D3B2B]"
              />
              <span>
                I accept the Bilingual Key Fact Statement (English/Urdu), 24-hour cooling-off right, and mandatory eCIB repayment reporting.
              </span>
            </label>

            {formError && (
              <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={!assessment.eligible}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D3B2B] px-4 py-3 text-sm font-semibold text-white hover:bg-[#09261C] disabled:bg-[#E2E6E3] disabled:text-[#66756E] transition-colors"
            >
              <PlusCircle className="h-4 w-4 text-[#D2B470]" />
              Publish Approved Request ({formatPKR(assessment.effectiveLoanPKR)})
            </button>

            {publishedId && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-[#0D3B2B]/20 bg-[#F6F7F5] p-3.5 text-xs text-[#0B1F18]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D3B2B] mt-0.5" />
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
          <div className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="bg-[#09261C] border-b-2 border-[#B08D45] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <ZariyaLogo variant="dark" size="sm" />
                <p className={`text-xs text-[#D2B470] ${isUr ? 'font-urdu' : 'font-mono uppercase tracking-[0.1em]'}`}>
                  {isUr ? UI_COPY.kfsTitle.ur : UI_COPY.kfsTitle.en}
                </p>
                <p className="font-display text-xl font-semibold tracking-tight">
                  {assessment.gradeLabel}
                </p>
              </div>
              <div className="flex flex-col sm:items-end gap-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {assessment.eligible ? (
                    <ShieldCheck className="h-4 w-4 text-[#D2B470]" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[#D2B470]" />
                  )}
                  <span>{assessment.eligible ? 'Eligible · Shield-Lock Ready' : 'Review Required'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyKfs}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
                  >
                    {kfsCopied ? <Check className="h-3.5 w-3.5 text-[#D2B470]" /> : <Copy className="h-3.5 w-3.5" />}
                    {kfsCopied ? 'Copied' : 'Copy KFS'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadKfs}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#B08D45] bg-[#B08D45]/15 px-3 py-1.5 text-[11px] font-semibold text-[#D2B470] hover:bg-[#B08D45]/25 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download KFS
                  </button>
                </div>
              </div>
            </div>

            {/* Key Metric Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E3] border-b border-[#E2E6E3]">
              <div className="p-4">
                <p className="text-[11px] font-medium text-[#66756E]">
                  {isUr ? UI_COPY.kfsLabels.principal.ur : UI_COPY.kfsLabels.principal.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                  {formatPKR(assessment.effectiveLoanPKR)}
                </p>
                <p className="text-[11px] text-[#66756E] font-mono tabular-nums">
                  DSTI {assessment.projectedDstiPct}% / {assessment.maxAllowedDstiPct || 35}%
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium text-[#66756E]">
                  {isUr ? UI_COPY.kfsLabels.apr.ur : UI_COPY.kfsLabels.apr.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D3B2B]">
                  {assessment.eligible ? `${assessment.grossAprPct.toFixed(2)}%` : '—'}
                </p>
                <p className="text-[11px] text-[#66756E] font-mono tabular-nums">
                  {assessment.eligible ? `${kibor.ratePct.toFixed(2)}% + ${assessment.spreadPct.toFixed(2)}%` : 'Declined'}
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium text-[#66756E]">
                  {isUr ? UI_COPY.kfsLabels.netDisbursed.ur : UI_COPY.kfsLabels.netDisbursed.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                  {assessment.eligible ? formatPKR(assessment.netDisbursedPKR) : '—'}
                </p>
                <p className="text-[11px] text-[#66756E] font-mono tabular-nums">
                  Fee {assessment.originationFeePct}% ({formatPKR(assessment.originationFeePKR)})
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-medium text-[#66756E]">
                  {isUr ? UI_COPY.kfsLabels.installment.ur : UI_COPY.kfsLabels.installment.en}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                  {assessment.eligible ? formatPKR(assessment.monthlyInstallmentPKR) : '—'}
                </p>
                <p className="text-[11px] text-[#66756E] font-mono tabular-nums">
                  {input.tenureMonths} equal installments
                </p>
              </div>
            </div>

            {assessment.rejectionReasons.length > 0 && (
              <div className="bg-[#FDF4F4] border-b border-[#EED2D2] px-6 py-3.5 space-y-1 text-xs text-[#9E2A2B]">
                {assessment.rejectionReasons.map((r) => (
                  <p key={r} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </p>
                ))}
              </div>
            )}

            {/* Shield-Lock & Cooling-Off Disclosures */}
            <div className="px-6 py-4 space-y-2 text-xs text-[#3F4D47] bg-[#F6F7F5]">
              <p className={isUr ? 'font-urdu text-right' : ''} dir={isUr ? 'rtl' : 'ltr'}>
                <strong className="text-[#0B1F18]">
                  {isUr ? UI_COPY.kfsLabels.shieldLock.ur : UI_COPY.kfsLabels.shieldLock.en}:
                </strong>{' '}
                Dynamic reserve ({formatPKR(assessment.shieldLockReservePKR)}) · {assessment.disbursementMode}
                {assessment.cgiGuaranteePct > 0 ? ` · ${assessment.cgiGuaranteePct}% SECP CGI partial-loss guarantee` : ''}
              </p>
              <p className={isUr ? 'font-urdu text-right' : ''} dir={isUr ? 'rtl' : 'ltr'}>
                {isUr ? UI_COPY.kfsCoolingOff.ur : UI_COPY.kfsCoolingOff.en}
              </p>
              <p className={`text-[#66756E] ${isUr ? 'font-urdu text-right' : ''}`} dir={isUr ? 'rtl' : 'ltr'}>
                {isUr ? UI_COPY.kfsCollectionHours.ur : UI_COPY.kfsCollectionHours.en}
              </p>
            </div>
          </div>

          {/* Amortization & Full Month-by-Month Schedule */}
          <div className="rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  {isUr ? UI_COPY.kfsLabels.schedule.ur : UI_COPY.kfsLabels.schedule.en}
                </h2>
                <p className="text-xs text-[#66756E] font-mono tabular-nums mt-0.5">
                  Reducing-balance amortization · Gross markup {formatPKR(assessment.totalGrossInterestPKR)} · Net lender interest {formatPKR(assessment.netInterestToLendersPKR)}
                </p>
              </div>
              {schedule.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowScheduleTable((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D3B2B] hover:text-[#B08D45] whitespace-nowrap shrink-0"
                >
                  {showScheduleTable ? 'Hide Table' : 'Show Table'}
                  {showScheduleTable ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>

            <AmortizationChart schedule={schedule} />

            {showScheduleTable && schedule.length > 0 && (
              <div className="overflow-x-auto border-t border-[#E2E6E3] pt-4 max-h-72 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-[#E2E6E3] text-[#66756E]">
                      <th className="py-2 text-left font-semibold">Month</th>
                      <th className="py-2 text-right font-semibold">Opening</th>
                      <th className="py-2 text-right font-semibold">Principal</th>
                      <th className="py-2 text-right font-semibold">Gross Markup</th>
                      <th className="py-2 text-right font-semibold">Installment</th>
                      <th className="py-2 text-right font-semibold">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6F7F5] font-mono tabular-nums">
                    {schedule.map((row) => (
                      <tr key={row.month} className="hover:bg-[#F6F7F5]">
                        <td className="py-2 text-[#3F4D47]">M{row.month}</td>
                        <td className="py-2 text-right text-[#66756E]">{formatPKR(row.openingBalancePKR)}</td>
                        <td className="py-2 text-right text-[#0D3B2B] font-medium">{formatPKR(row.principalPKR)}</td>
                        <td className="py-2 text-right text-[#B08D45]">{formatPKR(row.markupPKR)}</td>
                        <td className="py-2 text-right font-semibold text-[#0B1F18]">{formatPKR(row.installmentPKR)}</td>
                        <td className="py-2 text-right text-[#3F4D47]">{formatPKR(row.closingBalancePKR)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 5-Factor Underwriting Breakdown */}
          <div className="rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                Credit Underwriting Scorecard
              </h2>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#0D3B2B]">
                {assessment.totalScore} / 100
              </span>
            </div>
            <RiskFactorChart factors={assessment.factors} />
          </div>
        </div>
      </div>
    </div>
  );
}
