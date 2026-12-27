import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Code2,
  Landmark,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BorrowerActiveLoan,
  BorrowerTrack,
  GRADE_POLICIES,
  KiborConfig,
  LenderInvestment,
  LenderRiskTier,
  LoanListing,
  SecondaryNoteListing,
  TRACK_SPECS,
  calculateLenderSliceReturn,
  formatPKR,
} from './lib/p2pEngine';
import { Language } from './lib/i18n';
import {
  AppUser,
  DEMO_USERS,
  INITIAL_BORROWER_ACTIVE_LOANS,
  INITIAL_KIBOR_CONFIG,
  INITIAL_SECONDARY_NOTES,
  buildSeedInvestments,
  buildSeedLoans,
} from './lib/seedData';
import { AuthScreen } from './components/AuthScreen';
import { BorrowerWorkspace } from './components/BorrowerWorkspace';
import { LenderWorkspace } from './components/LenderWorkspace';
import { PortfolioDashboard } from './components/PortfolioDashboard';
import { AdminMonitorView } from './components/AdminMonitorView';
import { StreamlitCodeStudio } from './components/StreamlitCodeStudio';
import { ZariyaLogo } from './components/ZariyaLogo';

type NavSection = 'borrower' | 'lender' | 'portfolio' | 'admin' | 'streamlit';

const STORAGE_KEY = 'zariya_p2p_state_v4';

interface PersistedState {
  users: AppUser[];
  kibor: KiborConfig;
  loans: LoanListing[];
  investments: LenderInvestment[];
  borrowerActiveLoans: BorrowerActiveLoan[];
  secondaryNotes: SecondaryNoteListing[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.users) &&
        parsed.users.length >= 2 &&
        parsed.kibor &&
        Array.isArray(parsed.loans) &&
        Array.isArray(parsed.investments) &&
        Array.isArray(parsed.borrowerActiveLoans) &&
        Array.isArray(parsed.secondaryNotes)
      ) {
        return {
          users: parsed.users,
          kibor: parsed.kibor,
          loans: parsed.loans,
          investments: parsed.investments,
          borrowerActiveLoans: parsed.borrowerActiveLoans,
          secondaryNotes: parsed.secondaryNotes,
        };
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return {
    users: DEMO_USERS,
    kibor: INITIAL_KIBOR_CONFIG,
    loans: buildSeedLoans(INITIAL_KIBOR_CONFIG.ratePct, INITIAL_KIBOR_CONFIG.servicingFeePct),
    investments: buildSeedInvestments(INITIAL_KIBOR_CONFIG.ratePct, INITIAL_KIBOR_CONFIG.servicingFeePct),
    borrowerActiveLoans: INITIAL_BORROWER_ACTIVE_LOANS,
    secondaryNotes: INITIAL_SECONDARY_NOTES,
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [lang, setLang] = useState<Language>('en');
  const [selectedBorrowerTrack, setSelectedBorrowerTrack] = useState<BorrowerTrack>('sme');
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requestedRole = params.get('role');
      if (requestedRole === 'lender') return DEMO_USERS[1].id;
      if (requestedRole === 'admin') return DEMO_USERS[2].id;
      return DEMO_USERS[0].id;
    }
    return null;
  });
  const [section, setSection] = useState<NavSection>(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'borrower' || view === 'lender' || view === 'portfolio' || view === 'admin' || view === 'streamlit') {
      return view;
    }
    return params.get('role') === 'lender' ? 'lender' : 'borrower';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const currentUser = state.users.find((u) => u.id === currentUserId) ?? null;

  const totalFundedPKR = useMemo(
    () => state.loans.reduce((sum, l) => sum + l.fundedPKR, 0),
    [state.loans]
  );

  const avgNetYieldPct = useMemo(() => {
    if (state.loans.length === 0) return 18.4;
    const sum = state.loans.reduce((acc, l) => acc + l.netLenderYieldPct, 0);
    return Number((sum / state.loans.length).toFixed(1));
  }, [state.loans]);

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ur' : 'en'));

  const handleLogin = (user: AppUser, initialTrack?: BorrowerTrack) => {
    if (initialTrack) {
      setSelectedBorrowerTrack(initialTrack);
    } else if (user.category && user.category !== 'investor' && user.category !== 'admin') {
      setSelectedBorrowerTrack(user.category);
    }
    setCurrentUserId(user.id);
    if (user.role === 'lender') setSection('lender');
    else if (user.role === 'admin') setSection('admin');
    else setSection('borrower');
  };

  const handleRegister = (newUser: AppUser) => {
    setState((prev) => ({ ...prev, users: [...prev.users, newUser] }));
    if (newUser.category && newUser.category !== 'investor' && newUser.category !== 'admin') {
      setSelectedBorrowerTrack(newUser.category);
    }
    setCurrentUserId(newUser.id);
    setSection(newUser.role === 'lender' ? 'lender' : 'borrower');
  };

  const handleJumpToView = (view: NavSection, track?: BorrowerTrack) => {
    if (track) setSelectedBorrowerTrack(track);
    const demoUser =
      view === 'lender'
        ? state.users.find((u) => u.role === 'lender') ?? state.users[1]
        : view === 'admin'
          ? state.users.find((u) => u.role === 'admin') ?? state.users[2] ?? state.users[0]
          : state.users.find((u) => u.role === 'borrower') ?? state.users[0];
    setCurrentUserId(demoUser.id);
    setSection(view);
  };

  const handleSwitchPersona = () => {
    if (!currentUser) return;
    const nextRole =
      currentUser.role === 'borrower' ? 'lender' : currentUser.role === 'lender' ? 'admin' : 'borrower';
    const nextUser = state.users.find((u) => u.role === nextRole) ?? currentUser;
    setCurrentUserId(nextUser.id);
    setSection(nextRole === 'borrower' ? 'borrower' : nextRole === 'lender' ? 'lender' : 'admin');
  };

  const handleKiborChange = (nextKibor: KiborConfig) => {
    setState((prev) => ({
      ...prev,
      kibor: nextKibor,
      loans: prev.loans.map((loan) => {
        const spread = GRADE_POLICIES[loan.grade].spreadPct;
        const gross = Number((nextKibor.ratePct + spread).toFixed(2));
        return {
          ...loan,
          kiborRatePct: nextKibor.ratePct,
          spreadPct: spread,
          grossAprPct: gross,
          netLenderYieldPct: Number((gross - nextKibor.servicingFeePct).toFixed(2)),
        };
      }),
    }));
  };

  const handlePublishLoan = (loan: LoanListing) => {
    setState((prev) => ({ ...prev, loans: [loan, ...prev.loans] }));
  };

  const handleFundLoan = (loanId: string, slicePKR: number) => {
    if (!currentUser) return;
    const target = state.loans.find((l) => l.id === loanId);
    if (!target) return;

    const proj = calculateLenderSliceReturn(
      slicePKR,
      target.grossAprPct,
      target.tenureMonths,
      state.kibor.ratePct,
      state.kibor.servicingFeePct
    );

    const newInv: LenderInvestment = {
      id: `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      loanId: target.id,
      borrowerName: target.borrowerName,
      track: target.track,
      purpose: target.purpose,
      grade: target.grade,
      slicePKR,
      grossAprPct: target.grossAprPct,
      netYieldPct: target.netLenderYieldPct,
      tenureMonths: target.tenureMonths,
      monthlyCashflowPKR: proj.monthlyCashflowPKR,
      projectedProfitPKR: proj.netProfitPKR,
      profitEarnedToDatePKR: 0,
      healthStatus: 'Current',
      nextPayoutDate: '05 Jan 2027',
      investedAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, walletPKR: Math.max(0, u.walletPKR - slicePKR) } : u
      ),
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? { ...l, fundedPKR: Math.min(l.amountPKR, l.fundedPKR + slicePKR), lendersCount: l.lendersCount + 1 }
          : l
      ),
      investments: [newInv, ...prev.investments],
    }));
  };

  const handleAutoSplitInvest = (plan: { loan: LoanListing; slicePKR: number }[]) => {
    if (!currentUser || plan.length === 0) return;
    const totalSpend = plan.reduce((s, p) => s + p.slicePKR, 0);
    const spendMap = new Map(plan.map((p) => [p.loan.id, p.slicePKR]));

    const newInvs: LenderInvestment[] = plan.map(({ loan, slicePKR }, idx) => {
      const proj = calculateLenderSliceReturn(
        slicePKR,
        loan.grossAprPct,
        loan.tenureMonths,
        state.kibor.ratePct,
        state.kibor.servicingFeePct
      );
      return {
        id: `inv-${Date.now()}-${idx}`,
        loanId: loan.id,
        borrowerName: loan.borrowerName,
        track: loan.track,
        purpose: loan.purpose,
        grade: loan.grade,
        slicePKR,
        grossAprPct: loan.grossAprPct,
        netYieldPct: loan.netLenderYieldPct,
        tenureMonths: loan.tenureMonths,
        monthlyCashflowPKR: proj.monthlyCashflowPKR,
        projectedProfitPKR: proj.netProfitPKR,
        profitEarnedToDatePKR: 0,
        healthStatus: 'Current',
        nextPayoutDate: '05 Jan 2027',
        investedAt: new Date().toISOString().slice(0, 10),
      };
    });

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, walletPKR: Math.max(0, u.walletPKR - totalSpend) } : u
      ),
      loans: prev.loans.map((l) => {
        const add = spendMap.get(l.id);
        return add
          ? { ...l, fundedPKR: Math.min(l.amountPKR, l.fundedPKR + add), lendersCount: l.lendersCount + 1 }
          : l;
      }),
      investments: [...newInvs, ...prev.investments],
    }));
  };

  const handleBuySecondaryNote = (note: SecondaryNoteListing) => {
    if (!currentUser || currentUser.walletPKR < note.askingPricePKR) return;
    const grossApr = Number((note.netYieldPct + state.kibor.servicingFeePct).toFixed(2));
    const proj = calculateLenderSliceReturn(
      note.faceValuePKR,
      grossApr,
      note.remainingMonths,
      state.kibor.ratePct,
      state.kibor.servicingFeePct
    );
    const newInv: LenderInvestment = {
      id: `inv-sec-${Date.now()}`,
      loanId: note.loanId,
      borrowerName: `${note.sellerName} (Secondary Transfer)`,
      track: note.track,
      purpose: `Performing Grade ${note.grade} secondary note (${note.id})`,
      grade: note.grade,
      slicePKR: note.faceValuePKR,
      grossAprPct: grossApr,
      netYieldPct: note.netYieldPct,
      tenureMonths: note.remainingMonths,
      monthlyCashflowPKR: proj.monthlyCashflowPKR,
      projectedProfitPKR: proj.netProfitPKR,
      profitEarnedToDatePKR: 0,
      healthStatus: 'Current',
      nextPayoutDate: '05 Jan 2027',
      investedAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, walletPKR: Math.max(0, u.walletPKR - note.askingPricePKR) } : u
      ),
      secondaryNotes: prev.secondaryNotes.filter((n) => n.id !== note.id),
      investments: [newInv, ...prev.investments],
    }));
  };

  const handlePayInstallment = (loanId: string) => {
    setState((prev) => ({
      ...prev,
      borrowerActiveLoans: prev.borrowerActiveLoans.map((loan) => {
        if (loan.id !== loanId || loan.status === 'Settled') return loan;
        const paid = loan.paidInstallments + 1;
        const isLast = paid >= loan.tenureMonths;
        const estPrincipalPortion = Math.round(loan.principalPKR / loan.tenureMonths);
        const remaining = isLast ? 0 : Math.max(0, loan.remainingPrincipalPKR - estPrincipalPortion);
        return {
          ...loan,
          paidInstallments: paid,
          remainingPrincipalPKR: remaining,
          streakCount: loan.streakCount + 1,
          status: isLast ? 'Settled' : 'Current',
        };
      }),
    }));
  };

  const handleChangeRiskTier = (tier: LenderRiskTier) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, riskTier: tier } : u)),
    }));
  };

  const handleTopUpWallet = (amountPKR: number) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, walletPKR: u.walletPKR + amountPKR } : u
      ),
    }));
  };

  if (!currentUser) {
    return (
      <AuthScreen
        users={state.users}
        kibor={state.kibor}
        lang={lang}
        onToggleLang={toggleLang}
        totalFundedPKR={totalFundedPKR}
        avgNetYieldPct={avgNetYieldPct}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onJumpToView={handleJumpToView}
      />
    );
  }

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'borrower', label: 'Borrower Portal', icon: Landmark },
    { id: 'lender', label: 'Lender Marketplace', icon: Users },
    { id: 'portfolio', label: 'Active Ledger', icon: Activity },
    { id: 'admin', label: 'Shield-Lock & Policy', icon: ShieldCheck },
    { id: 'streamlit', label: 'Streamlit Code', icon: Code2 },
  ];

  const breadcrumbs: Record<NavSection, string> = {
    borrower: 'Borrower Application & KFS Portal',
    lender: 'Peer Lender Marketplace',
    portfolio: 'Active Portfolio & Repayment Ledger',
    admin: 'Admin Risk, Shield-Lock & Unit Economics',
    streamlit: 'Python Streamlit Studio',
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#0B1F18] flex">
      {/* Deep Sovereign Emerald Private-Banking Sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-[258px] lg:shrink-0 lg:flex-col bg-[#09261C] text-white border-r border-[#0D3B2B]">
        <div className="flex h-16 items-center px-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => setCurrentUserId(null)}
            aria-label="Return to Zariya Overview"
            className="hover:opacity-90 transition-opacity"
          >
            <ZariyaLogo variant="dark" size="md" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-emerald-100/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D2B470]' : 'text-emerald-300/60'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Private-Banking Policy & Account Summary */}
        <div className="border-t border-white/10 p-4 space-y-4">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between text-emerald-100/70">
              <span>{state.kibor.tenor} KIBOR Base</span>
              <span className="font-mono font-semibold tabular-nums text-[#E5CA88]">
                {state.kibor.ratePct.toFixed(2)}%
              </span>
            </div>
            <div className="h-px bg-white/10" />
            <div className="flex items-center justify-between text-emerald-100/70">
              <span>Escrow Wallet</span>
              <span className="font-mono font-semibold tabular-nums text-white">
                {formatPKR(currentUser.walletPKR)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 px-0.5">
            <div>
              <p className="text-[13px] font-semibold text-white truncate">{currentUser.fullName}</p>
              <p className="font-mono text-[10.5px] text-[#E5CA88] truncate">{currentUser.email}</p>
              <p className="text-[11px] text-emerald-200/70 truncate mt-0.5">
                {currentUser.category === 'investor'
                  ? 'Peer Lender'
                  : currentUser.category === 'admin'
                    ? 'Risk & Escrow Admin'
                    : currentUser.category
                      ? TRACK_SPECS[currentUser.category].shortLabel
                      : currentUser.role}{' '}
                · {currentUser.city}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSwitchPersona}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-emerald-50 hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#D2B470]" />
                Switch Role
              </button>
              <button
                type="button"
                onClick={() => setCurrentUserId(null)}
                aria-label="Return to landing hub"
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-1.5 text-emerald-100 hover:bg-white/12 hover:text-white transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#05150F]/60" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 flex w-68 max-w-[82vw] flex-col bg-[#09261C] text-white">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
              <ZariyaLogo variant="dark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-emerald-100 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      active ? 'bg-white/10 text-white font-semibold' : 'text-emerald-100/80'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D2B470]' : 'text-emerald-300/60'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4 space-y-2">
              <p className="text-xs font-semibold text-white">{currentUser.fullName}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSwitchPersona();
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-emerald-50"
                >
                  Switch Role
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentUserId(null);
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-emerald-50"
                >
                  Overview
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E6E3] bg-white/95 backdrop-blur-xs px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-1.5 text-[#3F4D47] hover:bg-[#F6F7F5]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm text-[#66756E] truncate">
              <span className="hidden sm:inline font-medium text-[#0B1F18]">Zariya</span>
              <span className="hidden sm:inline mx-2 text-[#C2CBC6]">/</span>
              <span className="text-[#3F4D47] font-medium">{breadcrumbs[section]}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="text-xs font-semibold text-[#3F4D47] hover:text-[#0D3B2B] px-2 py-1.5 whitespace-nowrap"
            >
              {lang === 'ur' ? 'English' : 'اردو'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentUserId(null)}
              className="rounded-lg border border-[#D4DCD7] bg-white px-4 py-2 text-xs font-semibold text-[#0B1F18] hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
            >
              Overview Hub
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1220px] px-4 sm:px-8 py-8 lg:py-10">
          {section === 'borrower' && (
            <BorrowerWorkspace
              user={currentUser}
              kibor={state.kibor}
              lang={lang}
              initialTrack={selectedBorrowerTrack}
              loans={state.loans}
              onPublishLoan={handlePublishLoan}
              onToggleLang={toggleLang}
            />
          )}

          {section === 'lender' && (
            <LenderWorkspace
              user={currentUser}
              kibor={state.kibor}
              loans={state.loans}
              investments={state.investments}
              secondaryNotes={state.secondaryNotes}
              onFundLoan={handleFundLoan}
              onAutoSplitInvest={handleAutoSplitInvest}
              onBuySecondaryNote={handleBuySecondaryNote}
              onChangeRiskTier={handleChangeRiskTier}
              onTopUpWallet={handleTopUpWallet}
            />
          )}

          {section === 'portfolio' && (
            <PortfolioDashboard
              user={currentUser}
              kibor={state.kibor}
              borrowerLoans={state.borrowerActiveLoans}
              investments={state.investments}
              onPayInstallment={handlePayInstallment}
            />
          )}

          {section === 'admin' && (
            <AdminMonitorView
              kibor={state.kibor}
              loans={state.loans}
              onChangeKibor={handleKiborChange}
            />
          )}

          {section === 'streamlit' && <StreamlitCodeStudio kibor={state.kibor} />}
        </main>
      </div>
    </div>
  );
}
