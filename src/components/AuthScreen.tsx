import React, { useState } from 'react';
import { ArrowRight, Building2, ShieldCheck, Users } from 'lucide-react';
import {
  KiborConfig,
  MAX_LOAN_LIMIT_PKR,
  MIN_LENDER_SLICE_PKR,
  UserRole,
  formatCNICInput,
  formatPKR,
  validateCNIC,
} from '../lib/p2pEngine';
import { AppUser, PAKISTAN_CITIES } from '../lib/seedData';

const HERO_PANEL_IMAGE = '/src/assets/images/zariya_architecture_panel_1796573766107.jpg';

interface AuthScreenProps {
  users: AppUser[];
  kibor: KiborConfig;
  onLogin: (user: AppUser) => void;
  onRegister: (user: AppUser) => void;
  onJumpToView: (view: 'borrower' | 'lender' | 'policy' | 'streamlit') => void;
}

export function AuthScreen({
  users,
  kibor,
  onLogin,
  onRegister,
  onJumpToView,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [imgFailed, setImgFailed] = useState(false);

  // Log In form state
  const [loginEmail, setLoginEmail] = useState('ayesha@zariya.pk');
  const [loginPassword, setLoginPassword] = useState('zariya123');
  const [loginError, setLoginError] = useState('');

  // Sign Up form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [cnic, setCnic] = useState('');
  const [city, setCity] = useState<string>('Lahore');
  const [role, setRole] = useState<UserRole>('borrower');
  const [password, setPassword] = useState('');
  const [signupError, setSignupError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const normalized = loginEmail.trim().toLowerCase();
    if (!normalized || !loginPassword) {
      setLoginError('Enter both your email address and password to continue.');
      return;
    }
    const found = users.find(
      (u) => u.email.toLowerCase() === normalized && (u.password ?? 'zariya123') === loginPassword
    );
    if (!found) {
      setLoginError(
        'Credentials do not match any account. Use ayesha@zariya.pk or kamran@zariya.pk (password: zariya123), or create a new account.'
      );
      return;
    }
    onLogin(found);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    if (fullName.trim().length < 2) {
      setSignupError('Enter your full legal name as shown on your CNIC.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setSignupError('Enter a valid email address.');
      return;
    }
    if (!validateCNIC(cnic)) {
      setSignupError('Enter a valid 13-digit Pakistani CNIC in the format XXXXX-XXXXXXX-X.');
      return;
    }
    if (password.length < 6) {
      setSignupError('Password must be at least 6 characters long.');
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      setSignupError('An account with this email already exists. Switch to Log In.');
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
      password,
    };
    onRegister(newUser);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Minimal 3-zone top bar */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
            Zariya
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Quick preview navigation">
            <button
              type="button"
              onClick={() => onJumpToView('borrower')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Borrower Desk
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
              onClick={() => onJumpToView('policy')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              KIBOR Policy
            </button>
            <button
              type="button"
              onClick={() => onJumpToView('streamlit')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Refined Spec
            </button>
          </nav>
          <button
            type="button"
            onClick={() => onJumpToView('streamlit')}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Python Code
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="mx-auto grid w-full max-w-[1280px] flex-1 grid-cols-1 lg:grid-cols-12 items-stretch gap-10 px-6 py-10 lg:py-12">
        {/* Left Editorial Context Column */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-emerald-800">
              Direct Community Credit · Pakistani Rupee (PKR)
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.015em] text-slate-950 leading-[1.18]">
              Peer-to-peer lending priced transparently at KIBOR plus minimal risk premium.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Zariya replaces opaque bank spreads with direct community funding. Borrowers access
              up to {formatPKR(MAX_LOAN_LIMIT_PKR)} using a 5-factor credit risk model and Peer
              Circle vouching, while lenders diversify from {formatPKR(MIN_LENDER_SLICE_PKR)} per
              slice.
            </p>
          </div>

          {/* Architectural Visual Frame */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-[16/10]">
            {!imgFailed ? (
              <img
                src={HERO_PANEL_IMAGE}
                alt="Sunlit limestone and emerald glass architecture representing Zariya financial infrastructure"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-emerald-50 p-6 text-center">
                <Building2 className="h-8 w-8 text-emerald-800 mb-2" />
                <p className="font-display text-sm font-semibold text-slate-900">
                  Zariya Peer Credit Network
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5 text-white">
              <p className="text-xs text-slate-200">
                Built for transparent underwriting · Live interactive preview + full Python
                Streamlit source
              </p>
            </div>
          </div>

          {/* 3-Column Policy Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <div className="p-4">
              <p className="text-xs text-slate-500">Hard Loan Ceiling</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-950">
                {formatPKR(MAX_LOAN_LIMIT_PKR)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">{kibor.tenor} KIBOR Base</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-800">
                {kibor.ratePct.toFixed(2)}%
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Min Lender Slice</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-950">
                {formatPKR(MIN_LENDER_SLICE_PKR)}
              </p>
            </div>
          </div>
        </section>

        {/* Right Interactive Auth Card */}
        <section className="lg:col-span-6 flex items-center">
          <div className="w-full rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950">
                  {mode === 'login' ? 'Sign in to Zariya' : 'Create your Zariya account'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === 'login'
                    ? 'Access your borrower credit desk or lender marketplace.'
                    : 'Register with your CNIC and choose Borrower or Lender role.'}
                </p>
              </div>
              <div
                className="inline-flex rounded-lg bg-slate-100 p-1 shrink-0"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setLoginError('');
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'login'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setSignupError('');
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'signup'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@zariya.pk"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                    required
                  />
                </div>

                {loginError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  Log In to Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>

                {/* Instant Demo Persona Access */}
                <div className="pt-5 border-t border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-3">
                    Or enter instantly with a verified demo profile
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onLogin(users[0])}
                      className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 p-3 text-left hover:border-emerald-700 hover:bg-emerald-50/40 transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-900">
                        Demo Borrower · Ayesha
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        Lahore · Test credit risk & PKR 500k cap
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onLogin(users[1])}
                      className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 p-3 text-left hover:border-emerald-700 hover:bg-emerald-50/40 transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-900">
                        Demo Lender · Kamran
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        Karachi · PKR 450,000 wallet ready
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-4" noValidate>
                {/* Role Picker */}
                <fieldset>
                  <legend className="block text-sm font-medium text-slate-700 mb-2">
                    Select your primary role
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('borrower')}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                        role === 'borrower'
                          ? 'border-emerald-700 bg-emerald-50/60 text-slate-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-emerald-800" />
                      <div>
                        <p className="text-sm font-semibold">Borrower</p>
                        <p className="text-[11px] text-slate-500">
                          Apply up to PKR 500,000 at KIBOR + premium
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('lender')}
                      className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                        role === 'lender'
                          ? 'border-emerald-700 bg-emerald-50/60 text-slate-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Users className="h-4 w-4 mt-0.5 shrink-0 text-emerald-800" />
                      <div>
                        <p className="text-sm font-semibold">Lender</p>
                        <p className="text-[11px] text-slate-500">
                          Fund fractional slices from PKR 5,000
                        </p>
                      </div>
                    </button>
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Hamza Raza"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="signup-city"
                      className="block text-sm font-medium text-slate-700"
                    >
                      City
                    </label>
                    <select
                      id="signup-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Email address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hamza@example.pk"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="signup-cnic"
                      className="block text-sm font-medium text-slate-700"
                    >
                      CNIC Number
                    </label>
                    <input
                      id="signup-cnic"
                      type="text"
                      value={cnic}
                      onChange={(e) => setCnic(formatCNICInput(e.target.value))}
                      placeholder="42101-1234567-1"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password (minimum 6 characters)
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a secure password"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                    required
                  />
                </div>

                {signupError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {signupError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  Create {role === 'borrower' ? 'Borrower' : 'Lender'} Account
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
