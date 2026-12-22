import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  GraduationCap,
  Rocket,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BorrowerTrack,
  GRADE_POLICIES,
  KiborConfig,
  MIN_LENDER_SLICE_PKR,
  RiskGrade,
  TRACK_SPECS,
  UserRole,
  calculateQuickPreview,
  formatCNICInput,
  formatPKR,
  validateCNIC,
} from '../lib/p2pEngine';
import { Language, UI_COPY } from '../lib/i18n';
import { AppUser, PAKISTAN_CITIES } from '../lib/seedData';

const HERO_PANEL_IMAGE = '/src/assets/images/zariya_architecture_panel_1796573766107.jpg';

const TRACK_ICONS: Record<BorrowerTrack, React.ComponentType<{ className?: string }>> = {
  salaried: Users,
  student: GraduationCap,
  sme: Briefcase,
  startup: Rocket,
};

interface AuthScreenProps {
  users: AppUser[];
  kibor: KiborConfig;
  lang: Language;
  onToggleLang: () => void;
  totalFundedPKR: number;
  avgNetYieldPct: number;
  onLogin: (user: AppUser, initialTrack?: BorrowerTrack) => void;
  onRegister: (user: AppUser) => void;
  onJumpToView: (view: 'borrower' | 'lender' | 'portfolio' | 'admin' | 'streamlit', track?: BorrowerTrack) => void;
}

export function AuthScreen({
  users,
  kibor,
  lang,
  onToggleLang,
  totalFundedPKR,
  avgNetYieldPct,
  onLogin,
  onRegister,
  onJumpToView,
}: AuthScreenProps) {
  const [selectedTrack, setSelectedTrack] = useState<BorrowerTrack>('sme');
  const [calcAmount, setCalcAmount] = useState<number>(300_000);
  const [calcTenure, setCalcTenure] = useState<number>(12);
  const [calcGrade, setCalcGrade] = useState<Exclude<RiskGrade, 'D'>>('B');
  const [imgFailed, setImgFailed] = useState(false);

  // Auth modal drawer
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loginEmail, setLoginEmail] = useState('ayesha@zariya.pk');
  const [loginPassword, setLoginPassword] = useState('zariya123');
  const [loginError, setLoginError] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [cnic, setCnic] = useState('');
  const [city, setCity] = useState<string>('Lahore');
  const [role, setRole] = useState<UserRole>('borrower');
  const [password, setPassword] = useState('');
  const [signupError, setSignupError] = useState('');

  const calc = useMemo(
    () => calculateQuickPreview(calcAmount, calcTenure, calcGrade, kibor.ratePct, kibor.servicingFeePct),
    [calcAmount, calcTenure, calcGrade, kibor.ratePct, kibor.servicingFeePct]
  );

  const isUr = lang === 'ur';

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const normalized = loginEmail.trim().toLowerCase();
    const found = users.find(
      (u) => u.email.toLowerCase() === normalized && (u.password ?? 'zariya123') === loginPassword
    );
    if (!found) {
      setLoginError(
        'Credentials not found. Use ayesha@zariya.pk, kamran@zariya.pk, or admin@zariya.pk (password: zariya123).'
      );
      return;
    }
    setAuthModalOpen(false);
    onLogin(found, selectedTrack);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    if (fullName.trim().length < 2) {
      setSignupError('Enter your full legal name as printed on your CNIC.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setSignupError('Enter a valid email address.');
      return;
    }
    if (!validateCNIC(cnic)) {
      setSignupError('Enter a valid 13-digit Pakistani CNIC (XXXXX-XXXXXXX-X).');
      return;
    }
    if (password.length < 6) {
      setSignupError('Password must be at least 6 characters.');
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      setSignupError('An account with this email already exists.');
      return;
    }

    const newUser: AppUser = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      cnic: cnic.trim(),
      city,
      role,
      walletPKR: role === 'lender' ? 350_000 : 100_000,
      riskTier: role === 'lender' ? 'balanced' : undefined,
      password,
    };
    setAuthModalOpen(false);
    onRegister(newUser);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="w-full border-b border-slate-200 bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-xl font-bold tracking-tight text-[#144D38] whitespace-nowrap shrink-0"
          >
            Zariya
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Platform sections"
          >
            <button
              type="button"
              onClick={() => onJumpToView('borrower', selectedTrack)}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Borrower Portal
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('lender')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Lender Marketplace
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('portfolio')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Active Ledger
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('admin')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Shield-Lock Monitor
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="rounded-lg bg-[#144D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3C2B] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Live Marketplace Ticker Strip (Screen 1) */}
      <div className="w-full border-b border-slate-200 bg-[#144D38] text-white">
        <div className="mx-auto max-w-[1280px] px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span className="inline-flex items-center gap-2">
              <span className="text-emerald-200">{isUr ? UI_COPY.tickerKibor.ur : UI_COPY.tickerKibor.en}:</span>
              <strong className="font-mono tabular-nums font-semibold">{kibor.ratePct.toFixed(2)}% p.a.</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-emerald-500/60">·</span>
            <span className="inline-flex items-center gap-2">
              <span className="text-emerald-200">{isUr ? UI_COPY.tickerFunded.ur : UI_COPY.tickerFunded.en}:</span>
              <strong className="font-mono tabular-nums font-semibold">{formatPKR(totalFundedPKR)}</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-emerald-500/60">·</span>
            <span className="inline-flex items-center gap-2">
              <span className="text-emerald-200">{isUr ? UI_COPY.tickerYield.ur : UI_COPY.tickerYield.en}:</span>
              <strong className="font-mono tabular-nums font-semibold">{avgNetYieldPct.toFixed(1)}% p.a.</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-emerald-500/60">·</span>
            <span className="inline-flex items-center gap-2">
              <span className="text-emerald-200">{isUr ? UI_COPY.tickerDefault.ur : UI_COPY.tickerDefault.en}:</span>
              <strong className="font-mono tabular-nums font-semibold">1.4%</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="text-xs font-semibold text-emerald-100 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {isUr ? 'Switch to English' : 'اردو میں دیکھیں'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 space-y-10">
        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className={`text-xs font-medium text-[#144D38] ${isUr ? 'font-urdu text-right' : ''}`} dir={isUr ? 'rtl' : 'ltr'}>
              {isUr ? UI_COPY.brandSubtitle.ur : UI_COPY.brandSubtitle.en}
            </p>
            <h1
              dir={isUr ? 'rtl' : 'ltr'}
              className={`font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-[-0.02em] text-slate-950 leading-[1.16] ${
                isUr ? 'font-urdu text-right leading-[1.45]' : ''
              }`}
            >
              {isUr ? UI_COPY.heroHeadline.ur : UI_COPY.heroHeadline.en}
            </h1>
            <p
              dir={isUr ? 'rtl' : 'ltr'}
              className={`text-base text-slate-600 leading-relaxed max-w-2xl ${
                isUr ? 'font-urdu text-right' : ''
              }`}
            >
              {isUr ? UI_COPY.heroDescription.ur : UI_COPY.heroDescription.en}
            </p>

            {/* Quick Persona Launch Links */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onJumpToView('borrower', selectedTrack)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#144D38] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3C2B] transition-colors whitespace-nowrap"
              >
                Apply as Borrower
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToView('lender')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Explore Lender Marketplace
              </button>
              <button
                type="button"
                onClick={() => onJumpToView('streamlit')}
                className="text-sm font-semibold text-[#144D38] hover:underline px-2 py-2 whitespace-nowrap"
              >
                View Streamlit Code
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 h-full min-h-[260px]">
              {!imgFailed ? (
                <img
                  src={HERO_PANEL_IMAGE}
                  alt="Modern architectural limestone and deep emerald glass facade representing Zariya credit infrastructure"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-emerald-50 p-6 text-center">
                  <Building2 className="h-8 w-8 text-[#144D38] mb-2" />
                  <p className="font-display text-sm font-semibold text-slate-900">Zariya Credit Network</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-5 text-white">
                <p className="text-xs text-emerald-100">
                  SECP S.R.O. 2121(I)/2025 Aligned · Raast Settlement · 3-Layer Shield-Lock
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Dual Role Entry Cards (Screen 1) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Borrower Role Card with Track Selector */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#144D38]">Four Borrower Tracks · Zero Property Mortgage</p>
                <h2 className={`font-display text-xl font-bold text-slate-950 ${isUr ? 'font-urdu text-right' : ''}`} dir={isUr ? 'rtl' : 'ltr'}>
                  {isUr ? UI_COPY.roleBorrowerTitle.ur : UI_COPY.roleBorrowerTitle.en}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isUr ? UI_COPY.roleBorrowerDesc.ur : UI_COPY.roleBorrowerDesc.en}
                </p>
              </div>

              {/* Track Selector Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Select borrower track">
                {(['salaried', 'student', 'sme', 'startup'] as BorrowerTrack[]).map((t) => {
                  const Icon = TRACK_ICONS[t];
                  const active = selectedTrack === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSelectedTrack(t);
                        setCalcAmount(TRACK_SPECS[t].defaultAmountPKR);
                        setCalcTenure(TRACK_SPECS[t].defaultTenureMonths);
                      }}
                      className={`flex flex-col items-start gap-1.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#144D38] bg-emerald-50/70 text-[#144D38]'
                          : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-semibold leading-tight">
                        {isUr ? TRACK_SPECS[t].urduLabel : TRACK_SPECS[t].shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Track Summary */}
              <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-900">
                  {TRACK_SPECS[selectedTrack].label} ·{' '}
                  <span className="font-mono tabular-nums text-[#144D38]">
                    {formatPKR(TRACK_SPECS[selectedTrack].minAmountPKR)} – {formatPKR(TRACK_SPECS[selectedTrack].maxAmountPKR)}
                  </span>
                </p>
                <p>{TRACK_SPECS[selectedTrack].need}</p>
                <p className="text-slate-500">
                  Disbursement: <span className="text-slate-700 font-medium">{TRACK_SPECS[selectedTrack].disbursementMode}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onJumpToView('borrower', selectedTrack)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#144D38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3C2B] transition-colors"
            >
              Start {TRACK_SPECS[selectedTrack].shortLabel} Application
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Lender Role Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#144D38]">Fractional Co-Lending from {formatPKR(MIN_LENDER_SLICE_PKR)}</p>
                <h2 className={`font-display text-xl font-bold text-slate-950 ${isUr ? 'font-urdu text-right' : ''}`} dir={isUr ? 'rtl' : 'ltr'}>
                  {isUr ? UI_COPY.roleLenderTitle.ur : UI_COPY.roleLenderTitle.en}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isUr ? UI_COPY.roleLenderDesc.ur : UI_COPY.roleLenderDesc.en}
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/70">
                <div className="p-3.5">
                  <p className="text-[11px] text-slate-500">Grade A Net Yield</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#144D38]">
                    {(kibor.ratePct + GRADE_POLICIES.A.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] text-slate-500">Grade B Net Yield</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#144D38]">
                    {(kibor.ratePct + GRADE_POLICIES.B.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] text-slate-500">Grade C Net Yield</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#144D38]">
                    {(kibor.ratePct + GRADE_POLICIES.C.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Protected by <strong className="text-slate-900">Shield-Lock</strong>: Dynamic First-Loss Contingent Reserve (1.0%–3.5% + 15% of origination fee), Direct-to-Vendor Escrow, and SECP-licensed CGI partial-loss guarantees (40%–50%) on eligible MSME and startup loans.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onJumpToView('lender')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-slate-50 transition-colors"
            >
              Open Lender Marketplace (Demo Wallet Rs450,000)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Interactive Loan & Return Calculator (Screen 1) */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Interactive Loan & Return Calculator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Anchored to 6-Month KIBOR ({kibor.ratePct.toFixed(2)}% p.a., SBP fixing {kibor.fixingDate}). Default illustrates the Rs300,000 Grade B worked example.
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Select risk grade">
              {(['A', 'B', 'C'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setCalcGrade(g)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    calcGrade === g
                      ? 'bg-white text-[#144D38] shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  Grade {g} ({(kibor.ratePct + GRADE_POLICIES[g].spreadPct).toFixed(0)}%)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Sliders */}
            <div className="lg:col-span-5 p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="calc-amount" className="font-medium text-slate-700">
                    Loan Amount (PKR)
                  </label>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#144D38]">
                    {formatPKR(calcAmount)}
                  </span>
                </div>
                <input
                  id="calc-amount"
                  type="range"
                  min={50_000}
                  max={1_000_000}
                  step={10_000}
                  value={calcAmount}
                  onChange={(e) => setCalcAmount(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between font-mono text-[11px] text-slate-400 mt-1">
                  <span>Rs50k</span>
                  <span>Rs300k</span>
                  <span>Rs500k</span>
                  <span>Rs1.0M</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="calc-tenure" className="font-medium text-slate-700">
                    Repayment Tenure
                  </label>
                  <span className="font-mono text-base font-semibold tabular-nums text-slate-950">
                    {calcTenure} months
                  </span>
                </div>
                <input
                  id="calc-tenure"
                  type="range"
                  min={3}
                  max={24}
                  step={3}
                  value={calcTenure}
                  onChange={(e) => setCalcTenure(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between font-mono text-[11px] text-slate-400 mt-1">
                  <span>3m</span>
                  <span>6m</span>
                  <span>12m</span>
                  <span>18m</span>
                  <span>24m</span>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-200">
                <p>
                  Borrower Rate:{' '}
                  <strong className="font-mono tabular-nums text-slate-950">
                    {kibor.ratePct.toFixed(2)}% + {calc.spreadPct.toFixed(2)}% = {calc.grossAprPct.toFixed(2)}% p.a.
                  </strong>
                </p>
                <p>
                  One-time Origination Fee ({calc.originationFeePct}%):{' '}
                  <strong className="font-mono tabular-nums text-slate-950">{formatPKR(calc.originationFeePKR)}</strong>
                </p>
                <p>
                  Lender Servicing Fee ({kibor.servicingFeePct.toFixed(1)}% p.a.):{' '}
                  <strong className="font-mono tabular-nums text-slate-950">{formatPKR(calc.lenderServicingFeePKR)}</strong>
                </p>
              </div>
            </div>

            {/* Dual Borrower & Lender Live Results */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-6 space-y-4">
                <p className="text-xs font-medium text-slate-500">Borrower Repayment View</p>
                <div>
                  <p className="text-xs text-slate-500">Monthly Installment</p>
                  <p
                    data-testid="calc-borrower-emi"
                    className="mt-1 font-mono text-3xl font-semibold tabular-nums text-slate-950"
                  >
                    {formatPKR(calc.monthlyInstallmentPKR)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {calcTenure} equal reducing-balance installments
                  </p>
                </div>
                <dl className="space-y-2 border-t border-slate-200 pt-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Net Cash Disbursed</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPKR(calc.netDisbursedPKR)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Gross Interest / Profit</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPKR(calc.totalGrossInterestPKR)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Total Repayment</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-950">
                      {formatPKR(calc.totalRepayablePKR)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="p-6 space-y-4 bg-emerald-50/35">
                <p className="text-xs font-medium text-[#144D38]">Fractional Lender Pool View</p>
                <div>
                  <p className="text-xs text-slate-600">Net Monthly Payout (Pool)</p>
                  <p
                    data-testid="calc-lender-payout"
                    className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#144D38]"
                  >
                    {formatPKR(calc.monthlyLenderPayoutPKR)}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {calc.netLenderYieldPct.toFixed(2)}% p.a. net yield (after {kibor.servicingFeePct.toFixed(1)}% fee)
                  </p>
                </div>
                <dl className="space-y-2 border-t border-emerald-200/70 pt-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Net Interest to Lenders</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#144D38]">
                      +{formatPKR(calc.netInterestToLendersPKR)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Shield-Lock Reserve Add</dt>
                    <dd className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPKR(calc.reserveContributionPKR)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Per Rs10,000 Slice Profit</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#144D38]">
                      +{formatPKR(Math.round((calc.netInterestToLendersPKR / calcAmount) * 10_000))}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 pt-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Zariya Peer-to-Peer Credit Marketplace · Aligned with SECP S.R.O. 2121(I)/2025 & Circular 26 of 2026
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onJumpToView('admin')}
              className="hover:text-slate-900 transition-colors"
            >
              Regulatory & Unit Economics
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('streamlit')}
              className="hover:text-slate-900 transition-colors"
            >
              Python Streamlit Export
            </button>
          </div>
        </footer>
      </main>

      {/* Sign In / Sign Up Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 id="auth-modal-title" className="font-display text-lg font-bold text-slate-950">
                {mode === 'login' ? 'Sign in to Zariya' : 'Create Zariya Account'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close sign in dialog"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'login' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'signup' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="modal-email" className="block text-xs font-medium text-slate-700">
                      Email address
                    </label>
                    <input
                      id="modal-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#144D38] focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="modal-password" className="block text-xs font-medium text-slate-700">
                      Password
                    </label>
                    <input
                      id="modal-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#144D38] focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
                    />
                  </div>
                  {loginError && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {loginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#144D38] py-2.5 text-sm font-semibold text-white hover:bg-[#0F3C2B]"
                  >
                    Log In
                  </button>

                  <div className="border-t border-slate-200 pt-4 space-y-2">
                    <p className="text-[11px] font-medium text-slate-500">Quick demo access</p>
                    <div className="grid grid-cols-3 gap-2">
                      {users.slice(0, 3).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setAuthModalOpen(false);
                            onLogin(u, selectedTrack);
                          }}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-[11px] hover:border-[#144D38] transition-colors"
                        >
                          <p className="font-semibold text-slate-900 capitalize">{u.role}</p>
                          <p className="text-slate-500 truncate">{u.fullName.split(' ')[0]}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    {(['borrower', 'lender'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                          role === r
                            ? 'border-[#144D38] bg-emerald-50/70 text-[#144D38]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {r === 'borrower' ? 'Borrower' : 'Lender'}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="CNIC (XXXXX-XXXXXXX-X)"
                    value={cnic}
                    onChange={(e) => setCnic(formatCNICInput(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  <input
                    type="password"
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {signupError && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {signupError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#144D38] py-2.5 text-sm font-semibold text-white hover:bg-[#0F3C2B]"
                  >
                    Create Account
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
