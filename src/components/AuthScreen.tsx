import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Coins,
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
import { AppUser, PAKISTAN_CITIES, UserCategory, suggestZariyaHandle } from '../lib/seedData';
import { ZariyaLogo } from './ZariyaLogo';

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

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loginEmail, setLoginEmail] = useState('Ayesha@zariya.pk');
  const [loginPassword, setLoginPassword] = useState('zariya123');
  const [loginError, setLoginError] = useState('');

  const [fullName, setFullName] = useState('');
  const [usernameHandle, setUsernameHandle] = useState('');
  const [handleEditedManually, setHandleEditedManually] = useState(false);
  const [cnic, setCnic] = useState('');
  const [city, setCity] = useState<string>('Lahore');
  const [selectedCategory, setSelectedCategory] = useState<Exclude<UserCategory, 'admin'>>('sme');
  const [password, setPassword] = useState('');
  const [signupError, setSignupError] = useState('');

  const calc = useMemo(
    () => calculateQuickPreview(calcAmount, calcTenure, calcGrade, kibor.ratePct, kibor.servicingFeePct),
    [calcAmount, calcTenure, calcGrade, kibor.ratePct, kibor.servicingFeePct]
  );

  const isUr = lang === 'ur';

  const principalSharePct = (calcAmount / Math.max(1, calc.totalRepayablePKR)) * 100;
  const lenderInterestSharePct = (calc.netInterestToLendersPKR / Math.max(1, calc.totalRepayablePKR)) * 100;
  const servicingSharePct = (calc.lenderServicingFeePKR / Math.max(1, calc.totalRepayablePKR)) * 100;

  const resolvedHandle = usernameHandle.replace(/[^a-zA-Z0-9._-]/g, '');
  const resolvedZariyaEmail = resolvedHandle ? `${resolvedHandle}@zariya.pk` : '';

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    if (!handleEditedManually) {
      setUsernameHandle(suggestZariyaHandle(value));
    }
  };

  const openAuthModal = (nextMode: 'login' | 'signup', defaultCat?: Exclude<UserCategory, 'admin'>) => {
    setMode(nextMode);
    setLoginError('');
    setSignupError('');
    if (defaultCat) setSelectedCategory(defaultCat);
    setAuthModalOpen(true);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const raw = loginEmail.trim();
    const normalized = raw.includes('@') ? raw.toLowerCase() : `${raw.toLowerCase()}@zariya.pk`;
    const found = users.find(
      (u) => u.email.toLowerCase() === normalized && (u.password ?? 'zariya123') === loginPassword
    );
    if (!found) {
      setLoginError(
        'Username or password not found. Try Ayesha@zariya.pk, Kamran@zariya.pk, or Admin@zariya.pk (password: zariya123), or create a new account.'
      );
      return;
    }
    setAuthModalOpen(false);
    onLogin(found, found.category && found.category !== 'investor' && found.category !== 'admin' ? found.category : selectedTrack);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    if (fullName.trim().length < 2) {
      setSignupError('Enter your full name to generate your @zariya.pk username.');
      return;
    }
    if (resolvedHandle.length < 2) {
      setSignupError('Enter at least 2 letters or numbers for your @zariya.pk username.');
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
    const finalEmail = `${resolvedHandle}@zariya.pk`;
    if (users.some((u) => u.email.toLowerCase() === finalEmail.toLowerCase())) {
      setSignupError(`${finalEmail} is already registered. Customize the username (e.g., ${resolvedHandle}2@zariya.pk).`);
      return;
    }

    const derivedRole: UserRole = selectedCategory === 'investor' ? 'lender' : 'borrower';
    const newUser: AppUser = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: finalEmail,
      cnic: cnic.trim(),
      city,
      role: derivedRole,
      category: selectedCategory,
      walletPKR: derivedRole === 'lender' ? 350_000 : 100_000,
      riskTier: derivedRole === 'lender' ? 'balanced' : undefined,
      password,
    };
    setAuthModalOpen(false);
    onRegister(newUser);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#0B1F18] flex flex-col">
      {/* Clean 3-Zone Institutional Header */}
      <header className="w-full border-b border-[#E2E6E3] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Zariya Home"
            className="hover:opacity-90 transition-opacity"
          >
            <ZariyaLogo variant="light" size="md" />
          </button>

          <nav
            className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#3F4D47]"
            aria-label="Platform navigation"
          >
            <button
              type="button"
              onClick={() => onJumpToView('borrower', selectedTrack)}
              className="hover:text-[#0B1F18] transition-colors whitespace-nowrap shrink-0"
            >
              Borrower Portal
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('lender')}
              className="hover:text-[#0B1F18] transition-colors whitespace-nowrap shrink-0"
            >
              Lender Marketplace
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('portfolio')}
              className="hover:text-[#0B1F18] transition-colors whitespace-nowrap shrink-0"
            >
              Active Ledger
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('admin')}
              className="hover:text-[#0B1F18] transition-colors whitespace-nowrap shrink-0"
            >
              Shield-Lock
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('signup', selectedTrack)}
              className="rounded-lg border border-[#C9D3CD] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B1F18] hover:border-[#0D3B2B] transition-colors whitespace-nowrap shrink-0"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="rounded-lg bg-[#0D3B2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#09261C] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      {/* Sovereign Emerald Live Benchmark Ribbon */}
      <div className="w-full bg-[#09261C] text-white border-b-2 border-[#B08D45]/70">
        <div className="mx-auto max-w-[1280px] px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span>
              <span className="text-emerald-200/80">{isUr ? UI_COPY.tickerKibor.ur : UI_COPY.tickerKibor.en}:</span>{' '}
              <strong className="font-mono tabular-nums font-semibold text-[#E5CA88]">{kibor.ratePct.toFixed(2)}%</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-white/20">|</span>
            <span>
              <span className="text-emerald-200/80">{isUr ? UI_COPY.tickerFunded.ur : UI_COPY.tickerFunded.en}:</span>{' '}
              <strong className="font-mono tabular-nums font-semibold">{formatPKR(totalFundedPKR)}</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-white/20">|</span>
            <span>
              <span className="text-emerald-200/80">{isUr ? UI_COPY.tickerYield.ur : UI_COPY.tickerYield.en}:</span>{' '}
              <strong className="font-mono tabular-nums font-semibold">{avgNetYieldPct.toFixed(1)}% p.a.</strong>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-white/20">|</span>
            <span>
              <span className="text-emerald-200/80">{isUr ? UI_COPY.tickerDefault.ur : UI_COPY.tickerDefault.en}:</span>{' '}
              <strong className="font-mono tabular-nums font-semibold">1.4%</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="text-xs font-semibold text-[#E5CA88] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isUr ? 'English' : 'اردو'}
          </button>
        </div>
      </div>

      {/* Main Editorial Banking Canvas */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-12 lg:py-14 space-y-14">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p
              className={`text-xs font-semibold tracking-[0.06em] text-[#8F7030] ${isUr ? 'font-urdu text-right tracking-normal' : ''}`}
              dir={isUr ? 'rtl' : 'ltr'}
            >
              {isUr ? UI_COPY.brandSubtitle.ur : UI_COPY.brandSubtitle.en}
            </p>
            <h1
              dir={isUr ? 'rtl' : 'ltr'}
              className={`font-display text-4xl sm:text-[2.85rem] lg:text-[3.35rem] font-semibold tracking-[-0.025em] text-[#0B1F18] leading-[1.1] ${
                isUr ? 'font-urdu text-right leading-[1.45] text-3xl sm:text-4xl' : ''
              }`}
            >
              {isUr ? UI_COPY.heroHeadline.ur : UI_COPY.heroHeadline.en}
            </h1>
            <p
              dir={isUr ? 'rtl' : 'ltr'}
              className={`text-[15.5px] sm:text-base text-[#3F4D47] leading-[1.68] max-w-2xl ${
                isUr ? 'font-urdu text-right' : ''
              }`}
            >
              {isUr ? UI_COPY.heroDescription.ur : UI_COPY.heroDescription.en}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onJumpToView('borrower', selectedTrack)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D3B2B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#09261C] transition-colors whitespace-nowrap"
              >
                Apply as Borrower
                <ArrowRight className="h-4 w-4 text-[#D2B470]" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToView('lender')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#C9D3CD] bg-white px-6 py-3 text-sm font-semibold text-[#0B1F18] hover:border-[#0D3B2B] transition-colors whitespace-nowrap"
              >
                Start Lending from Rs5,000
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-[#DCE2DE] bg-[#EAECE9] h-full min-h-[290px]">
              {!imgFailed ? (
                <img
                  src={HERO_PANEL_IMAGE}
                  alt="Sunlit limestone and emerald glass financial architecture representing Zariya credit infrastructure"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#0D3B2B] p-8 text-center text-white">
                  <Building2 className="h-9 w-9 text-[#D2B470] mb-3" />
                  <p className="font-display text-lg font-semibold">Zariya Credit Exchange</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071D15]/90 via-[#071D15]/50 to-transparent p-6 text-white">
                <p className="font-display text-lg font-medium leading-snug text-white">
                  Zero real-estate collateral. Institutional 3-layer safeguard.
                </p>
                <p className="mt-1.5 text-xs text-emerald-100/80">
                  SBP Raast rails · NADRA e-KYC · eCIB credit bureau integration
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Institutional Trust Rail */}
        <section
          aria-label="Regulatory standards"
          className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6E3] border-y border-[#E2E6E3] py-5"
        >
          <div className="px-4 first:pl-0 py-2">
            <p className="text-[11px] font-medium text-[#66756E]">Regulatory Alignment</p>
            <p className="mt-0.5 text-sm font-semibold text-[#0B1F18]">SECP S.R.O. 2121(I)/2025</p>
          </div>
          <div className="px-4 py-2">
            <p className="text-[11px] font-medium text-[#66756E]">Instant Settlement Rail</p>
            <p className="mt-0.5 text-sm font-semibold text-[#0B1F18]">SBP Raast & Segregated Escrow</p>
          </div>
          <div className="px-4 py-2">
            <p className="text-[11px] font-medium text-[#66756E]">Non-Collateral Protection</p>
            <p className="mt-0.5 text-sm font-semibold text-[#0B1F18]">Shield-Lock 3-Layer Reserve</p>
          </div>
          <div className="px-4 last:pr-0 py-2">
            <p className="text-[11px] font-medium text-[#66756E]">Consumer Disclosure</p>
            <p className="mt-0.5 text-sm font-semibold text-[#0B1F18]">Bilingual KFS · 24h Cooling-Off</p>
          </div>
        </section>

        {/* Target Audience Categories — Who Zariya Is Built For */}
        <section aria-labelledby="audience-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
                Target Audience · Five Core Segments
              </p>
              <h2
                id="audience-heading"
                className={`mt-1 font-display text-2xl sm:text-[1.85rem] font-semibold tracking-tight text-[#0B1F18] ${
                  isUr ? 'font-urdu text-right' : ''
                }`}
                dir={isUr ? 'rtl' : 'ltr'}
              >
                {isUr ? 'ذریعہ کن لوگوں کے لیے بنایا گیا ہے' : 'Who Zariya Is Built For'}
              </h2>
            </div>
            <p className="text-xs text-[#66756E] max-w-md sm:text-right">
              Launch hubs: Lahore · Karachi · Islamabad/Rawalpindi · Faisalabad · Sialkot
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-stretch">
            {(['salaried', 'student', 'sme', 'startup'] as BorrowerTrack[]).map((trackKey, idx) => {
              const spec = TRACK_SPECS[trackKey];
              const Icon = TRACK_ICONS[trackKey];
              const isSelected = selectedTrack === trackKey;
              return (
                <button
                  key={trackKey}
                  type="button"
                  onClick={() => {
                    setSelectedTrack(trackKey);
                    setCalcAmount(spec.defaultAmountPKR);
                    setCalcTenure(spec.defaultTenureMonths);
                    onJumpToView('borrower', trackKey);
                  }}
                  className={`group rounded-2xl border p-5 text-left flex flex-col justify-between gap-5 transition-all bg-white ${
                    isSelected
                      ? 'border-[#0D3B2B] ring-1 ring-[#0D3B2B]/15'
                      : 'border-[#E2E6E3] hover:border-[#B08D45]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-[#B08D45]">
                        0{idx + 1} · Borrower
                      </span>
                      <Icon className="h-4 w-4 text-[#0D3B2B] shrink-0" />
                    </div>
                    <div>
                      <h3 className="font-sans text-[15px] font-semibold text-[#0B1F18] leading-snug">
                        {isUr ? spec.urduLabel : spec.label}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#66756E] leading-relaxed">
                        {spec.audience}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[#E2E6E3] pt-3.5">
                    <p className="font-mono text-xs font-semibold tabular-nums text-[#0D3B2B]">
                      {formatPKR(spec.minAmountPKR)} – {formatPKR(spec.maxAmountPKR)}
                    </p>
                    <p className="text-[11px] text-[#3F4D47] leading-snug">
                      {spec.disbursementMode}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D3B2B] group-hover:text-[#B08D45] transition-colors">
                      Apply in track
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Category 5: Individual Peer Lenders */}
            <button
              type="button"
              onClick={() => onJumpToView('lender')}
              className="group rounded-2xl border border-[#09261C] bg-[#09261C] p-5 text-left text-white flex flex-col justify-between gap-5 hover:border-[#B08D45] transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-[#D2B470]">
                    05 · Investor
                  </span>
                  <Coins className="h-4 w-4 text-[#D2B470] shrink-0" />
                </div>
                <div>
                  <h3 className="font-sans text-[15px] font-semibold text-white leading-snug">
                    {isUr ? 'انفرادی پیئر قرض دہندگان' : 'Individual Peer Lenders'}
                  </h3>
                  <p className="mt-1.5 text-xs text-white/75 leading-relaxed">
                    Retail savers, professionals, and small-ticket investors earning direct KIBOR-plus monthly returns.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-white/15 pt-3.5">
                <p className="font-mono text-xs font-semibold tabular-nums text-[#D2B470]">
                  From {formatPKR(MIN_LENDER_SLICE_PKR)} / slice
                </p>
                <p className="text-[11px] text-white/80 leading-snug font-mono tabular-nums">
                  {(kibor.ratePct + GRADE_POLICIES.A.spreadPct - kibor.servicingFeePct).toFixed(2)}%–
                  {(kibor.ratePct + GRADE_POLICIES.C.spreadPct - kibor.servicingFeePct).toFixed(2)}% net p.a.
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D2B470] group-hover:text-white transition-colors">
                  Explore marketplace
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Dual Role Entry Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Borrower Entry */}
          <div className="rounded-2xl border border-[#E2E6E3] bg-white p-7 flex flex-col justify-between gap-7">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] font-medium text-[#8F7030]">01 · Borrower Financing Tracks</p>
                <h2
                  className={`font-display text-2xl font-semibold text-[#0B1F18] ${isUr ? 'font-urdu text-right' : ''}`}
                  dir={isUr ? 'rtl' : 'ltr'}
                >
                  {isUr ? UI_COPY.roleBorrowerTitle.ur : UI_COPY.roleBorrowerTitle.en}
                </h2>
                <p className="text-sm text-[#3F4D47] leading-relaxed">
                  {isUr ? UI_COPY.roleBorrowerDesc.ur : UI_COPY.roleBorrowerDesc.en}
                </p>
              </div>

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
                      className={`flex flex-col items-start gap-2 rounded-xl border px-3 py-3 text-left transition-colors ${
                        active
                          ? 'border-[#0D3B2B] bg-[#0D3B2B]/[0.04] text-[#0D3B2B]'
                          : 'border-[#E2E6E3] bg-[#F6F7F5]/60 text-[#3F4D47] hover:border-[#C2CBC6]'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#B08D45]' : 'text-[#66756E]'}`} />
                      <span className="text-xs font-semibold leading-tight">
                        {isUr ? TRACK_SPECS[t].urduLabel : TRACK_SPECS[t].shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#E2E6E3] pt-4 text-xs text-[#3F4D47] space-y-1">
                <p className="font-semibold text-[#0B1F18]">
                  {TRACK_SPECS[selectedTrack].label} ·{' '}
                  <span className="font-mono tabular-nums text-[#0D3B2B]">
                    {formatPKR(TRACK_SPECS[selectedTrack].minAmountPKR)} – {formatPKR(TRACK_SPECS[selectedTrack].maxAmountPKR)}
                  </span>
                </p>
                <p>{TRACK_SPECS[selectedTrack].need}</p>
                <p className="text-[#66756E]">
                  Disbursement channel: <span className="text-[#0B1F18] font-medium">{TRACK_SPECS[selectedTrack].disbursementMode}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onJumpToView('borrower', selectedTrack)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D3B2B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#09261C] transition-colors"
            >
              Start {TRACK_SPECS[selectedTrack].shortLabel} Application
              <ArrowRight className="h-4 w-4 text-[#D2B470]" />
            </button>
          </div>

          {/* Lender Entry */}
          <div className="rounded-2xl border border-[#E2E6E3] bg-white p-7 flex flex-col justify-between gap-7">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] font-medium text-[#8F7030]">
                  02 · Retail Investor Allocation (Min {formatPKR(MIN_LENDER_SLICE_PKR)})
                </p>
                <h2
                  className={`font-display text-2xl font-semibold text-[#0B1F18] ${isUr ? 'font-urdu text-right' : ''}`}
                  dir={isUr ? 'rtl' : 'ltr'}
                >
                  {isUr ? UI_COPY.roleLenderTitle.ur : UI_COPY.roleLenderTitle.en}
                </h2>
                <p className="text-sm text-[#3F4D47] leading-relaxed">
                  {isUr ? UI_COPY.roleLenderDesc.ur : UI_COPY.roleLenderDesc.en}
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#E2E6E3] border border-[#E2E6E3] rounded-xl bg-[#F6F7F5]/70">
                <div className="p-4">
                  <p className="text-[11px] text-[#66756E]">Grade A Net</p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D3B2B]">
                    {(kibor.ratePct + GRADE_POLICIES.A.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#66756E]">Grade B Net</p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D3B2B]">
                    {(kibor.ratePct + GRADE_POLICIES.B.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] text-[#66756E]">Grade C Net</p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D3B2B]">
                    {(kibor.ratePct + GRADE_POLICIES.C.spreadPct - kibor.servicingFeePct).toFixed(2)}%
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#3F4D47] leading-relaxed">
                Every loan carries <strong className="text-[#0B1F18]">Shield-Lock</strong> protection: Dynamic First-Loss Reserve (1.0%–3.5% + 15% of origination fees), Direct-to-Vendor Escrow, and SECP-licensed CGI partial-loss co-guarantees (40%–50%) on eligible MSME and startup facilities.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onJumpToView('lender')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#0D3B2B] bg-white px-5 py-3 text-sm font-semibold text-[#0D3B2B] hover:bg-[#0D3B2B]/[0.04] transition-colors"
            >
              Open Lender Marketplace (Demo Wallet Rs450,000)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Institutional Term-Sheet Calculator */}
        <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6E3] px-7 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0B1F18]">
                Interactive Credit & Yield Term Sheet
              </h2>
              <p className="text-xs text-[#66756E] mt-0.5">
                Anchored to 6-Month KIBOR ({kibor.ratePct.toFixed(2)}% p.a., SBP fixing {kibor.fixingDate}). Default mirrors the Rs300,000 Grade B illustration.
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#F1F3F1] p-1" role="group" aria-label="Select risk grade">
              {(['A', 'B', 'C'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setCalcGrade(g)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    calcGrade === g
                      ? 'bg-[#0D3B2B] text-white'
                      : 'text-[#3F4D47] hover:text-[#0B1F18]'
                  }`}
                >
                  Grade {g} · {(kibor.ratePct + GRADE_POLICIES[g].spreadPct).toFixed(0)}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6E3]">
            {/* Left Controls */}
            <div className="lg:col-span-5 p-7 space-y-6">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="calc-amount" className="font-semibold text-[#0B1F18]">
                    Facility Principal (PKR)
                  </label>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#0D3B2B]">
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
                <div className="flex justify-between font-mono text-[11px] text-[#66756E] mt-1.5">
                  <span>Rs50k</span>
                  <span>Rs300k</span>
                  <span>Rs500k</span>
                  <span>Rs1.0M</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="calc-tenure" className="font-semibold text-[#0B1F18]">
                    Repayment Tenure
                  </label>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#0B1F18]">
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
                <div className="flex justify-between font-mono text-[11px] text-[#66756E] mt-1.5">
                  <span>3m</span>
                  <span>6m</span>
                  <span>12m</span>
                  <span>18m</span>
                  <span>24m</span>
                </div>
              </div>

              {/* Visual Rupee Flow Split Bar */}
              <div className="pt-4 border-t border-[#E2E6E3] space-y-2.5">
                <p className="text-[11px] font-semibold text-[#3F4D47]">
                  Total Repayment Allocation ({formatPKR(calc.totalRepayablePKR)})
                </p>
                <div className="h-2.5 w-full rounded-sm overflow-hidden flex bg-[#ECEFED]">
                  <div className="bg-[#0D3B2B]" style={{ width: `${principalSharePct}%` }} title="Principal repaid to lenders" />
                  <div className="bg-[#B08D45]" style={{ width: `${lenderInterestSharePct}%` }} title="Net profit paid to lenders" />
                  <div className="bg-[#94A39B]" style={{ width: `${servicingSharePct}%` }} title="2.0% p.a. platform servicing fee" />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#66756E]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-[1px] bg-[#0D3B2B]" />
                    Principal {principalSharePct.toFixed(0)}%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-[1px] bg-[#B08D45]" />
                    Lender Yield {lenderInterestSharePct.toFixed(1)}%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-[1px] bg-[#94A39B]" />
                    Fee {servicingSharePct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right Dual Summary */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E3]">
              <div className="p-7 space-y-5">
                <p className="text-xs font-semibold text-[#66756E]">Borrower Obligation</p>
                <div>
                  <p className="text-xs text-[#66756E]">Equal Monthly Installment</p>
                  <p data-testid="calc-borrower-emi" className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#0B1F18]">
                    {formatPKR(calc.monthlyInstallmentPKR)}
                  </p>
                  <p className="text-[11px] text-[#66756E] mt-1 font-mono tabular-nums">
                    {kibor.ratePct.toFixed(2)}% + {calc.spreadPct.toFixed(2)}% = {calc.grossAprPct.toFixed(2)}% p.a.
                  </p>
                </div>
                <dl className="space-y-2.5 border-t border-[#E2E6E3] pt-4 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#66756E]">Origination Fee ({calc.originationFeePct}%)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0B1F18]">{formatPKR(calc.originationFeePKR)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#66756E]">Net Cash Disbursed</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0B1F18]">{formatPKR(calc.netDisbursedPKR)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#66756E]">Gross Markup / Profit</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0B1F18]">{formatPKR(calc.totalGrossInterestPKR)}</dd>
                  </div>
                </dl>
              </div>

              <div className="p-7 space-y-5 bg-[#0D3B2B]/[0.025]">
                <p className="text-xs font-semibold text-[#0D3B2B]">Fractional Lender Pool</p>
                <div>
                  <p className="text-xs text-[#3F4D47]">Net Monthly Payout (Pool)</p>
                  <p data-testid="calc-lender-payout" className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#0D3B2B]">
                    {formatPKR(calc.monthlyLenderPayoutPKR)}
                  </p>
                  <p className="text-[11px] text-[#3F4D47] mt-1 font-mono tabular-nums">
                    {calc.netLenderYieldPct.toFixed(2)}% net p.a. (after {kibor.servicingFeePct.toFixed(1)}% fee)
                  </p>
                </div>
                <dl className="space-y-2.5 border-t border-[#DCE3DE] pt-4 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#3F4D47]">Net Interest to Lenders</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0D3B2B]">+{formatPKR(calc.netInterestToLendersPKR)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#3F4D47]">Servicing Fee (2.0% p.a.)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0B1F18]">{formatPKR(calc.lenderServicingFeePKR)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#3F4D47]">Shield-Lock Reserve Add</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0B1F18]">{formatPKR(calc.reserveContributionPKR)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Institutional Footer */}
        <footer className="border-t border-[#E2E6E3] pt-7 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#66756E]">
          <div className="flex items-center gap-3">
            <ZariyaLogo variant="light" size="sm" showWordmark={false} />
            <p>Zariya Peer-to-Peer Credit Marketplace · SECP S.R.O. 2121(I)/2025 & Circular 26 of 2026</p>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => onJumpToView('admin')} className="hover:text-[#0B1F18] transition-colors">
              Governance & Unit Economics
            </button>
            <button type="button" onClick={() => onJumpToView('streamlit')} className="hover:text-[#0B1F18] transition-colors">
              Python Streamlit Code
            </button>
          </div>
        </footer>
      </main>

      {/* Sign In / Sign Up Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061812]/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DCE2DE] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#09261C] text-white px-6 py-4">
              <ZariyaLogo variant="dark" size="sm" />
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close sign in dialog"
                className="rounded-md p-1.5 text-emerald-100 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              <div>
                <h2 id="auth-modal-title" className="font-display text-xl font-semibold text-[#0B1F18]">
                  {mode === 'login' ? 'Sign in with your @zariya.pk ID' : 'Create your @zariya.pk account'}
                </h2>
                <p className="text-xs text-[#66756E] mt-0.5">
                  {mode === 'login'
                    ? 'Enter your Zariya username (e.g., Hafeez@zariya.pk) and password.'
                    : 'Choose your category and claim your personalized Name@zariya.pk username.'}
                </p>
              </div>

              <div className="grid grid-cols-2 rounded-lg bg-[#F1F3F1] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setLoginError('');
                    setSignupError('');
                  }}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'login' ? 'bg-white text-[#0B1F18] shadow-xs' : 'text-[#66756E]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setLoginError('');
                    setSignupError('');
                  }}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'signup' ? 'bg-white text-[#0B1F18] shadow-xs' : 'text-[#66756E]'
                  }`}
                >
                  Sign Up (New User)
                </button>
              </div>

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="modal-email" className="block text-xs font-medium text-[#3F4D47]">
                      Zariya Username
                    </label>
                    <input
                      id="modal-email"
                      type="text"
                      placeholder="Hafeez@zariya.pk"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3.5 py-2 font-mono text-sm focus:border-[#0D3B2B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="modal-password" className="block text-xs font-medium text-[#3F4D47]">
                      Password
                    </label>
                    <input
                      id="modal-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3.5 py-2 text-sm focus:border-[#0D3B2B] focus:outline-none"
                    />
                  </div>
                  {loginError && (
                    <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                      {loginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#0D3B2B] py-2.5 text-sm font-semibold text-white hover:bg-[#09261C] transition-colors"
                  >
                    Sign In
                  </button>

                  <p className="text-center text-xs text-[#66756E]">
                    New to Zariya?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('signup')}
                      className="font-semibold text-[#0D3B2B] hover:text-[#B08D45] underline-offset-2 hover:underline"
                    >
                      Create your Name@zariya.pk account
                    </button>
                  </p>

                  <div className="border-t border-[#E2E6E3] pt-4 space-y-2">
                    <p className="text-[11px] font-medium text-[#66756E]">Instant demo accounts (password: zariya123)</p>
                    <div className="grid grid-cols-3 gap-2">
                      {users.slice(0, 3).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setAuthModalOpen(false);
                            onLogin(u, selectedTrack);
                          }}
                          className="rounded-lg border border-[#E2E6E3] bg-[#F6F7F5] px-2.5 py-2 text-left text-[11px] hover:border-[#0D3B2B] transition-colors"
                        >
                          <p className="font-semibold text-[#0B1F18] truncate">{u.fullName.split(' ')[0]}</p>
                          <p className="font-mono text-[10px] text-[#0D3B2B] truncate">{u.email}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSignupSubmit} className="space-y-4">
                  {/* Category Selector — All 5 Zariya Categories */}
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#0B1F18]">
                      Select Your Category
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Select account category">
                      {(['salaried', 'student', 'sme', 'startup'] as BorrowerTrack[]).map((t) => {
                        const Icon = TRACK_ICONS[t];
                        const active = selectedCategory === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setSelectedCategory(t)}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#0D3B2B] bg-[#0D3B2B]/[0.05] text-[#0D3B2B]'
                                : 'border-[#E2E6E3] bg-[#F6F7F5]/60 text-[#3F4D47] hover:border-[#B08D45]'
                            }`}
                          >
                            <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-[#B08D45]' : 'text-[#66756E]'}`} />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold leading-tight text-[#0B1F18]">
                                {TRACK_SPECS[t].shortLabel}
                              </span>
                              <span className="block text-[10.5px] font-mono text-[#66756E] mt-0.5">
                                {formatPKR(TRACK_SPECS[t].minAmountPKR)}–{formatPKR(TRACK_SPECS[t].maxAmountPKR)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selectedCategory === 'investor'}
                        onClick={() => setSelectedCategory('investor')}
                        className={`sm:col-span-2 flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selectedCategory === 'investor'
                            ? 'border-[#0D3B2B] bg-[#09261C] text-white'
                            : 'border-[#E2E6E3] bg-[#F6F7F5]/60 text-[#3F4D47] hover:border-[#B08D45]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Coins className={`h-4 w-4 shrink-0 ${selectedCategory === 'investor' ? 'text-[#D2B470]' : 'text-[#0D3B2B]'}`} />
                          <span>
                            <span className={`block text-xs font-semibold ${selectedCategory === 'investor' ? 'text-white' : 'text-[#0B1F18]'}`}>
                              Individual Peer Lender (Investor)
                            </span>
                            <span className={`block text-[10.5px] font-mono ${selectedCategory === 'investor' ? 'text-[#D2B470]' : 'text-[#66756E]'}`}>
                              Invest from Rs5,000 · Demo wallet Rs350,000
                            </span>
                          </span>
                        </span>
                        <ShieldCheck className={`h-4 w-4 shrink-0 ${selectedCategory === 'investor' ? 'text-[#D2B470]' : 'text-[#B08D45]'}`} />
                      </button>
                    </div>
                  </div>

                  {/* Name & City */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="signup-name" className="block text-[11px] font-semibold text-[#3F4D47]">
                        Full Name
                      </label>
                      <input
                        id="signup-name"
                        type="text"
                        placeholder="Hafeez Ul Rehman"
                        value={fullName}
                        onChange={(e) => handleFullNameChange(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3 py-2 text-sm focus:border-[#0D3B2B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-city" className="block text-[11px] font-semibold text-[#3F4D47]">
                        City
                      </label>
                      <select
                        id="signup-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3 py-2 text-sm focus:border-[#0D3B2B] focus:outline-none"
                      >
                        {PAKISTAN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Auto-Generated @zariya.pk Username */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="signup-username" className="block text-[11px] font-semibold text-[#3F4D47]">
                        Your Zariya Username
                      </label>
                      {resolvedZariyaEmail && (
                        <span className="font-mono text-[10.5px] font-semibold text-[#0D3B2B]">
                          ID: {resolvedZariyaEmail}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex rounded-lg border border-[#D4DCD7] overflow-hidden focus-within:border-[#0D3B2B]">
                      <input
                        id="signup-username"
                        type="text"
                        placeholder="Hafeez"
                        value={usernameHandle}
                        onChange={(e) => {
                          const v = e.target.value.replace(/@.*/, '');
                          setHandleEditedManually(v.length > 0);
                          setUsernameHandle(v);
                        }}
                        className="flex-1 min-w-0 px-3 py-2 font-mono text-sm text-[#0B1F18] focus:outline-none"
                      />
                      <span className="inline-flex items-center bg-[#F6F7F5] border-l border-[#D4DCD7] px-3 font-mono text-xs font-semibold text-[#0D3B2B] select-none">
                        @zariya.pk
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-[#66756E]">
                      Auto-suggested from your name (e.g., <span className="font-mono text-[#0B1F18]">Hafeez@zariya.pk</span>). You can edit it anytime before creating your account.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="signup-cnic" className="block text-[11px] font-semibold text-[#3F4D47]">
                        CNIC Number
                      </label>
                      <input
                        id="signup-cnic"
                        type="text"
                        placeholder="35202-4819203-1"
                        value={cnic}
                        onChange={(e) => setCnic(formatCNICInput(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3 py-2 font-mono text-sm focus:border-[#0D3B2B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-password" className="block text-[11px] font-semibold text-[#3F4D47]">
                        Password
                      </label>
                      <input
                        id="signup-password"
                        type="password"
                        placeholder="Min 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#D4DCD7] px-3 py-2 text-sm focus:border-[#0D3B2B] focus:outline-none"
                      />
                    </div>
                  </div>

                  {signupError && (
                    <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                      {signupError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#0D3B2B] py-2.5 text-sm font-semibold text-white hover:bg-[#09261C] transition-colors"
                  >
                    Create Account{resolvedZariyaEmail ? ` (${resolvedZariyaEmail})` : ''}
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
