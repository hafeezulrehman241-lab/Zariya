import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Code2,
  Landmark,
  LogOut,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import {
  KiborConfig,
  LenderInvestment,
  LoanListing,
  calculateLenderSliceReturn,
  formatPKR,
} from './lib/p2pEngine';
import {
  AppUser,
  DEMO_USERS,
  INITIAL_KIBOR_CONFIG,
  buildSeedInvestments,
  buildSeedLoans,
} from './lib/seedData';
import { AuthScreen } from './components/AuthScreen';
import { BorrowerWorkspace } from './components/BorrowerWorkspace';
import { LenderWorkspace } from './components/LenderWorkspace';
import { KiborPolicyView } from './components/KiborPolicyView';
import { StreamlitCodeStudio } from './components/StreamlitCodeStudio';

type NavSection = 'borrower' | 'lender' | 'policy' | 'streamlit';

const STORAGE_KEY = 'zariya_p2p_state_v1';

interface PersistedState {
  users: AppUser[];
  kibor: KiborConfig;
  loans: LoanListing[];
  investments: LenderInvestment[];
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
        Array.isArray(parsed.investments)
      ) {
        return {
          users: parsed.users,
          kibor: parsed.kibor,
          loans: parsed.loans,
          investments: parsed.investments,
        };
      }
    }
  } catch {
    // Ignore corrupt localStorage and use clean seed data
  }
  return {
    users: DEMO_USERS,
    kibor: INITIAL_KIBOR_CONFIG,
    loans: buildSeedLoans(INITIAL_KIBOR_CONFIG.ratePct),
    investments: buildSeedInvestments(INITIAL_KIBOR_CONFIG.ratePct),
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requestedRole = params.get('role');
      return requestedRole === 'lender' ? DEMO_USERS[1].id : DEMO_USERS[0].id;
    }
    return null;
  });
  const [section, setSection] = useState<NavSection>(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'streamlit' || view === 'policy' || view === 'lender' || view === 'borrower') {
      return view;
    }
    return params.get('role') === 'lender' ? 'lender' : 'borrower';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser = state.users.find((u) => u.id === currentUserId) ?? null;

  const handleLogin = (user: AppUser) => {
    setCurrentUserId(user.id);
    setSection(user.role === 'lender' ? 'lender' : 'borrower');
  };

  const handleRegister = (newUser: AppUser) => {
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    setCurrentUserId(newUser.id);
    setSection(newUser.role === 'lender' ? 'lender' : 'borrower');
  };

  const handleJumpToView = (view: NavSection) => {
    const demoUser = view === 'lender' ? state.users[1] : state.users[0];
    setCurrentUserId(demoUser.id);
    setSection(view);
  };

  const handleSwitchRole = () => {
    if (!currentUser) return;
    const nextRole = currentUser.role === 'borrower' ? 'lender' : 'borrower';
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, role: nextRole } : u)),
    }));
    setSection(nextRole);
  };

  const handleKiborChange = (nextKibor: KiborConfig) => {
    setState((prev) => ({
      ...prev,
      kibor: nextKibor,
      loans: prev.loans.map((loan) => ({
        ...loan,
        kiborRatePct: nextKibor.ratePct,
        aprPct: Number((nextKibor.ratePct + loan.riskPremiumPct).toFixed(2)),
      })),
    }));
  };

  const handlePublishLoan = (loan: LoanListing) => {
    setState((prev) => ({
      ...prev,
      loans: [loan, ...prev.loans],
    }));
  };

  const handleFundLoan = (loanId: string, slicePKR: number) => {
    if (!currentUser) return;
    const target = state.loans.find((l) => l.id === loanId);
    if (!target) return;

    const proj = calculateLenderSliceReturn(
      slicePKR,
      target.aprPct,
      target.tenureMonths,
      state.kibor.ratePct,
      state.kibor.servicingFeePct
    );

    const newInv: LenderInvestment = {
      id: `inv-${Date.now()}`,
      loanId: target.id,
      borrowerName: target.borrowerName,
      purpose: target.purpose,
      tier: target.tier,
      slicePKR,
      aprPct: target.aprPct,
      tenureMonths: target.tenureMonths,
      monthlyCashflowPKR: proj.monthlyCashflowPKR,
      projectedProfitPKR: proj.netProfitPKR,
      investedAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, walletPKR: Math.max(0, u.walletPKR - slicePKR) } : u
      ),
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              fundedPKR: Math.min(l.amountPKR, l.fundedPKR + slicePKR),
              lendersCount: l.lendersCount + 1,
            }
          : l
      ),
      investments: [newInv, ...prev.investments],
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
        onLogin={handleLogin}
        onRegister={handleRegister}
        onJumpToView={handleJumpToView}
      />
    );
  }

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'borrower', label: 'Borrower Credit Desk', icon: Landmark },
    { id: 'lender', label: 'Lender Marketplace', icon: Users },
    { id: 'policy', label: 'KIBOR & Risk Policy', icon: SlidersHorizontal },
    { id: 'streamlit', label: 'Streamlit Python Code', icon: Code2 },
  ];

  const sectionBreadcrumb: Record<NavSection, string> = {
    borrower: 'Zariya / Borrower Credit Desk',
    lender: 'Zariya / Lender Marketplace',
    policy: 'Zariya / KIBOR & Risk Policy',
    streamlit: 'Zariya / Refined Spec & Python Code',
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-[248px] lg:shrink-0 lg:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-6 border-b border-slate-200">
          <span className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap">
            Zariya
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-800' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active KIBOR Summary & Account Box */}
        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span>{state.kibor.tenor} KIBOR Base</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-800">
                {state.kibor.ratePct.toFixed(2)}%
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-slate-500">
              <span>Wallet</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatPKR(currentUser.walletPKR)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <p className="text-sm font-semibold text-slate-950 truncate">{currentUser.fullName}</p>
              <p className="text-xs text-slate-500 truncate">
                {currentUser.role === 'borrower' ? 'Borrower' : 'Lender'} · {currentUser.city}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSwitchRole}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Switch Role
              </button>
              <button
                type="button"
                onClick={() => setCurrentUserId(null)}
                aria-label="Sign out"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950 transition-colors"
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
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-white border-r border-slate-200">
            <div className="flex h-14 items-center justify-between px-5 border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-950">Zariya</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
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
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-900">{currentUser.fullName}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSwitchRole();
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Switch Role
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentUserId(null);
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium text-slate-600 truncate">
              {sectionBreadcrumb[section]}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {section !== 'streamlit' ? (
              <button
                type="button"
                onClick={() => setSection('streamlit')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" />
                Get Python Code
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSection(currentUser.role === 'lender' ? 'lender' : 'borrower')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Back to Workspace
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-8 py-8">
          {section === 'borrower' && (
            <BorrowerWorkspace
              user={currentUser}
              kibor={state.kibor}
              loans={state.loans}
              onPublishLoan={handlePublishLoan}
            />
          )}

          {section === 'lender' && (
            <LenderWorkspace
              user={currentUser}
              kibor={state.kibor}
              loans={state.loans}
              investments={state.investments}
              onFundLoan={handleFundLoan}
              onTopUpWallet={handleTopUpWallet}
            />
          )}

          {section === 'policy' && (
            <KiborPolicyView kibor={state.kibor} onChangeKibor={handleKiborChange} />
          )}

          {section === 'streamlit' && <StreamlitCodeStudio kibor={state.kibor} />}
        </main>
      </div>
    </div>
  );
}
