import React, { useMemo, useState } from 'react';
import {
  DEFAULT_KIBOR_TENORS,
  GRADE_POLICIES,
  KiborConfig,
  KiborTenor,
  LoanListing,
  RiskGrade,
  calculateQuickPreview,
  calculateUnitEconomics,
  formatPKR,
} from '../lib/p2pEngine';
import { COMPETITIVE_BENCHMARKS, RISK_GOVERNANCE_ROWS } from '../lib/seedData';
import { BreakEvenChart } from './Charts';

interface AdminMonitorViewProps {
  kibor: KiborConfig;
  loans: LoanListing[];
  onChangeKibor: (next: KiborConfig) => void;
}

export function AdminMonitorView({ kibor, loans, onChangeKibor }: AdminMonitorViewProps) {
  const [activeTab, setActiveTab] = useState<'safeguard' | 'economics' | 'benchmarks'>('safeguard');
  const [blendedLoanSize, setBlendedLoanSize] = useState(250_000);
  const [annualFixedOpex, setAnnualFixedOpex] = useState(28_000_000);

  const workedExample = useMemo(
    () => calculateQuickPreview(300_000, 12, 'B', kibor.ratePct, kibor.servicingFeePct),
    [kibor.ratePct, kibor.servicingFeePct]
  );

  const unitEcon = useMemo(
    () => calculateUnitEconomics(blendedLoanSize, 12, annualFixedOpex, kibor.blendedOriginationFeePct, kibor.servicingFeePct),
    [blendedLoanSize, annualFixedOpex, kibor.blendedOriginationFeePct, kibor.servicingFeePct]
  );

  const platformMetrics = useMemo(() => {
    const totalFunded = loans.reduce((s, l) => s + l.fundedPKR, 0);
    const totalReservePool = loans.reduce((s, l) => {
      const origFee = (l.amountPKR * l.originationFeePct) / 100;
      return s + (l.amountPKR * l.shieldLockLayers.reservePct) / 100 + origFee * 0.15;
    }, 0);
    const directEscrowCount = loans.filter((l) => Boolean(l.shieldLockLayers.directEscrowTarget)).length;
    const cgiCoveredPKR = loans.reduce(
      (s, l) => s + (l.amountPKR * l.shieldLockLayers.cgiGuaranteePct) / 100,
      0
    );
    return { totalFunded, totalReservePool: Math.round(totalReservePool), directEscrowCount, cgiCoveredPKR: Math.round(cgiCoveredPKR) };
  }, [loans]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6E3] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
            Governance & Risk Console · S.R.O. 2121(I)/2025
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B1F18]">
            Admin Risk, Shield-Lock & Economics
          </h1>
          <p className="mt-1 text-sm text-[#3F4D47]">
            Live KIBOR policy base, 3-layer safeguard monitor, operational break-even model, and SECP compliance ledger.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1 shrink-0" role="tablist">
          {[
            { id: 'safeguard', label: 'Shield-Lock & KIBOR' },
            { id: 'economics', label: 'Unit Economics' },
            { id: 'benchmarks', label: 'Benchmarks & SECP' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'safeguard' && (
        <div className="space-y-6">
          {/* Live Safeguard Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6E3] rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="p-5">
              <p className="text-xs font-medium text-[#66756E]">Contingent Reserve Pool</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0D3B2B]">
                {formatPKR(platformMetrics.totalReservePool)}
              </p>
              <p className="text-[11px] text-[#66756E] mt-1">Layer 1 · Segregated Trustee Bank</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#66756E]">Direct Vendor / Uni Escrow</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B1F18]">
                {platformMetrics.directEscrowCount} / {loans.length}
              </p>
              <p className="text-[11px] text-[#66756E] mt-1">Layer 2 · Zero loan diversion</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#66756E]">CGI / NCGCL Guaranteed</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B08D45]">
                {formatPKR(platformMetrics.cgiCoveredPKR)}
              </p>
              <p className="text-[11px] text-[#66756E] mt-1">Layer 3 · 40%–50% SME/Startup</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#66756E]">Active Escrow Volume</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0B1F18]">
                {formatPKR(platformMetrics.totalFunded)}
              </p>
              <p className="text-[11px] text-[#66756E] mt-1">SBP Raast settlement rail</p>
            </div>
          </div>

          {/* Shield-Lock 3-Layer Table */}
          <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6E3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                Shield-Lock: 3-Layer Non-Collateral Lender Protection
              </h2>
              <p className="text-xs text-[#66756E] mt-0.5">
                Protects retail lenders without relying on real-estate mortgages or depleted standalone provision pots.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                    <th className="px-6 py-3 text-left font-semibold w-60">Shield-Lock Layer</th>
                    <th className="px-5 py-3 text-left font-semibold">How It Works Without Property Collateral</th>
                    <th className="px-6 py-3 text-left font-semibold">Advantage Over Banks & Old P2P</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3]">
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0B1F18] align-top">
                      Layer 1: Dynamic First-Loss Contingent Reserve
                    </td>
                    <td className="px-5 py-4 text-[#3F4D47] leading-relaxed align-top">
                      Ring-fenced trust reserve funded automatically from every loan’s credit spread (1.0% Grade A, 2.0% Grade B, 3.5% Grade C) plus 15% of Zariya’s origination fees. Covers missed installments after a 15-day grace window.
                    </td>
                    <td className="px-6 py-4 text-[#3F4D47] leading-relaxed align-top">
                      Scales dynamically with borrower risk grade and sits in a segregated trustee bank account (SECP S.R.O. 2121(I)/2025 compliant).
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0B1F18] align-top">
                      Layer 2: Cash-Flow Intercept & Direct-to-Vendor Escrow
                    </td>
                    <td className="px-5 py-4 text-[#3F4D47] leading-relaxed align-top">
                      SME, startup, and student loans disburse directly to verified suppliers or universities against invoices; repayments link via Raast standing instructions / POS settlement sweep on salary or sales days.
                    </td>
                    <td className="px-6 py-4 text-[#3F4D47] leading-relaxed align-top">
                      Prevents loan diversion (moral hazard) and captures repayment at source of cash inflow instead of waiting for property foreclosure.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#0B1F18] align-top">
                      Layer 3: Institutional Credit Guarantee Co-Sharing & eCIB
                    </td>
                    <td className="px-5 py-4 text-[#3F4D47] leading-relaxed align-top">
                      Partners with SECP-licensed Credit Guarantee Institutions (CGIs) alongside NCGCL’s SME risk-sharing model to guarantee 40%–50% of principal on verified MSME/startup loans, backed by real-time eCIB reporting.
                    </td>
                    <td className="px-6 py-4 text-[#3F4D47] leading-relaxed align-top">
                      Gives retail lenders institutional partial-loss protection without forcing small businesses or students to pledge real-estate deeds.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Live KIBOR Benchmark Control + Pricing Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  Live KIBOR Benchmark Control
                </h2>
                <p className="text-xs text-[#66756E] mt-0.5">
                  SBP Daily Fixing ({kibor.fixingDate}). Updates every quote and exported Python script immediately.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F6F7F5] border border-[#E2E6E3] p-1">
                {(['3M', '6M', '12M'] as KiborTenor[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChangeKibor({ ...kibor, tenor: t, ratePct: DEFAULT_KIBOR_TENORS[t] })}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      kibor.tenor === t ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
                    }`}
                  >
                    {t} ({DEFAULT_KIBOR_TENORS[t]}%)
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="admin-kibor" className="font-semibold text-[#3F4D47]">
                    Active KIBOR Rate (% p.a.)
                  </label>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#0D3B2B]">
                    {kibor.ratePct.toFixed(2)}%
                  </span>
                </div>
                <input
                  id="admin-kibor"
                  type="range"
                  min={7}
                  max={22}
                  step={0.01}
                  value={kibor.ratePct}
                  onChange={(e) => onChangeKibor({ ...kibor, ratePct: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6E3] px-6 py-4">
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  Risk-Grade Pricing Matrix ({kibor.tenor} KIBOR = {kibor.ratePct.toFixed(2)}%)
                </h2>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                    <th className="px-5 py-2.5 text-left font-semibold">Grade</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Eligible Segment</th>
                    <th className="px-3 py-2.5 text-right font-semibold">KIBOR + Spread</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Gross APR</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Net Yield</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3] font-mono tabular-nums">
                  {(['A', 'B', 'C'] as Exclude<RiskGrade, 'D'>[]).map((g) => {
                    const p = GRADE_POLICIES[g];
                    const apr = kibor.ratePct + p.spreadPct;
                    const net = apr - kibor.servicingFeePct;
                    return (
                      <tr key={g} className="hover:bg-[#F6F7F5]/60">
                        <td className="px-5 py-3.5 font-sans font-semibold text-[#0B1F18]">Grade {g}</td>
                        <td className="px-3 py-3.5 font-sans text-[#3F4D47]">{p.segmentSummary}</td>
                        <td className="px-3 py-3.5 text-right text-[#66756E]">+{p.spreadPct.toFixed(2)}%</td>
                        <td className="px-3 py-3.5 text-right text-[#0B1F18]">{apr.toFixed(2)}%</td>
                        <td className="px-5 py-3.5 text-right font-semibold text-[#0D3B2B]">{net.toFixed(2)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Worked Example Verification */}
          <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="bg-[#09261C] border-b-2 border-[#B08D45] px-6 py-4 text-white">
              <h2 className="font-display text-lg font-semibold">
                Worked Illustration — Small Business Working Capital Loan
              </h2>
              <p className="text-xs text-[#D2B470] font-mono tabular-nums mt-0.5">
                Rs300,000 Principal · 12 Months · Grade B ({workedExample.grossAprPct.toFixed(2)}% APR)
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E3] text-xs">
              <div className="p-5">
                <p className="text-[#66756E] font-medium">Origination Fee (2.5%)</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                  {formatPKR(workedExample.originationFeePKR)}
                </p>
                <p className="text-[11px] text-[#66756E]">Net disbursed: {formatPKR(workedExample.netDisbursedPKR)}</p>
              </div>
              <div className="p-5">
                <p className="text-[#66756E] font-medium">Borrower Installment</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0B1F18]">
                  {formatPKR(workedExample.monthlyInstallmentPKR)} / mo
                </p>
                <p className="text-[11px] text-[#66756E]">Total repaid: {formatPKR(workedExample.totalRepayablePKR)}</p>
              </div>
              <div className="p-5">
                <p className="text-[#66756E] font-medium">Lender Servicing Fee (2.0%)</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#B08D45]">
                  {formatPKR(workedExample.lenderServicingFeePKR)}
                </p>
                <p className="text-[11px] text-[#66756E]">Gross markup: {formatPKR(workedExample.totalGrossInterestPKR)}</p>
              </div>
              <div className="p-5 bg-[#F6F7F5]">
                <p className="text-[#0D3B2B] font-semibold">Net Interest to Lenders</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0D3B2B]">
                  {formatPKR(workedExample.netInterestToLendersPKR)}
                </p>
                <p className="text-[11px] text-[#3F4D47] font-mono tabular-nums">{workedExample.netLenderYieldPct.toFixed(2)}% p.a. net</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'economics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  Break-Even Simulator
                </h2>
                <p className="text-xs text-[#66756E] mt-0.5">
                  Adjust average blended loan size and annual fixed operating expenses to model operational break-even.
                </p>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="econ-loan-size" className="font-semibold text-[#3F4D47]">
                    Blended Loan Size (PKR)
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#0D3B2B]">
                    {formatPKR(blendedLoanSize)}
                  </span>
                </div>
                <input
                  id="econ-loan-size"
                  type="range"
                  min={150_000}
                  max={500_000}
                  step={25_000}
                  value={blendedLoanSize}
                  onChange={(e) => setBlendedLoanSize(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="econ-opex" className="font-semibold text-[#3F4D47]">
                    Annual Fixed OpEx (PKR)
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F18]">
                    {formatPKR(annualFixedOpex)}
                  </span>
                </div>
                <input
                  id="econ-opex"
                  type="range"
                  min={15_000_000}
                  max={60_000_000}
                  step={1_000_000}
                  value={annualFixedOpex}
                  onChange={(e) => setAnnualFixedOpex(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div className="rounded-xl bg-[#09261C] border-b-2 border-[#B08D45] p-5 text-white space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D2B470]">
                  Operational Break-Even Threshold
                </p>
                <p className="font-mono text-2xl font-semibold tabular-nums">
                  {unitEcon.breakEvenLoansPerYear.toLocaleString('en-US')} loans / year
                </p>
                <p className="font-mono text-xs tabular-nums text-white/75">
                  {formatPKR(unitEcon.breakEvenVolumePKR)} annual credit facilitation
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6E3] px-6 py-4">
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  Unit Economics per Funded Loan ({formatPKR(blendedLoanSize)}, 12m)
                </h2>
              </div>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[#E2E6E3]">
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">Borrower Origination Fee (2.5% blended)</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0B1F18]">{formatPKR(unitEcon.originationRevenuePKR)}</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">Lender Servicing Fee (2.0% p.a. reducing balance)</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0B1F18]">{formatPKR(unitEcon.servicingRevenuePKR)}</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">SME / Startup Verification & Escrow Fee (35% share)</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0B1F18]">{formatPKR(unitEcon.verificationEscrowRevenuePKR)}</td>
                  </tr>
                  <tr className="bg-[#F6F7F5] font-semibold">
                    <td className="px-6 py-3 text-[#0B1F18]">Gross Platform Revenue per Funded Loan</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0B1F18]">{formatPKR(unitEcon.grossRevenuePKR)}</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">Shield-Lock Contingent Reserve (1.0% + 15% of fee)</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#9E2A2B]">({formatPKR(unitEcon.shieldLockReserveCostPKR)})</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">NADRA e-KYC, eCIB Bureau & Raast/Escrow Costs</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#9E2A2B]">({formatPKR(unitEcon.kycBureauRaastCostPKR)})</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-[#3F4D47]">Customer Acquisition & Underwriting Review</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#9E2A2B]">({formatPKR(unitEcon.cacUnderwritingCostPKR)})</td>
                  </tr>
                  <tr className="bg-[#F6F7F5] font-semibold border-t-2 border-[#0D3B2B]">
                    <td className="px-6 py-3.5 text-[#0D3B2B]">Net Contribution Profit per Loan</td>
                    <td className="px-6 py-3.5 text-right font-mono text-sm tabular-nums text-[#0D3B2B]">{formatPKR(unitEcon.netContributionPKR)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Break-Even Crossover Chart */}
          <section className="rounded-2xl border border-[#E2E6E3] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                  Annual Contribution vs. Fixed Operating Expenses
                </h2>
                <p className="text-xs text-[#66756E] mt-0.5">
                  Tracks cumulative net contribution profit against fixed engineering, SECP compliance, and cloud infrastructure OpEx.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#B08D45]">
                Crossover: {unitEcon.breakEvenLoansPerYear.toLocaleString('en-US')} loans/yr
              </span>
            </div>
            <BreakEvenChart
              annualFixedOpexPKR={unitEcon.annualFixedOpexPKR}
              netContributionPKR={unitEcon.netContributionPKR}
              breakEvenLoansPerYear={unitEcon.breakEvenLoansPerYear}
            />
          </section>
        </div>
      )}

      {activeTab === 'benchmarks' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6E3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                Competitive Landscape — Pakistan & International P2P Benchmarks
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                    <th className="px-6 py-3 text-left font-semibold w-56">Platform & Market</th>
                    <th className="px-4 py-3 text-left font-semibold">Model & Focus</th>
                    <th className="px-4 py-3 text-left font-semibold">Underwriting & Protection</th>
                    <th className="px-6 py-3 text-left font-semibold">Key Gap / Lesson</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3]">
                  {COMPETITIVE_BENCHMARKS.map((b) => (
                    <tr key={b.platform} className={b.platform.startsWith('Zariya') ? 'bg-[#F6F7F5]' : 'hover:bg-[#F6F7F5]/50'}>
                      <td className="px-6 py-3.5 font-semibold text-[#0B1F18] align-top">{b.platform}</td>
                      <td className="px-4 py-3.5 text-[#3F4D47] align-top">{b.model}</td>
                      <td className="px-4 py-3.5 text-[#3F4D47] align-top">{b.underwriting}</td>
                      <td className="px-6 py-3.5 text-[#0B1F18] align-top">{b.lesson}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6E3] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
                Risk Governance & Pakistan Regulatory Compliance (SECP / SBP)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                    <th className="px-6 py-3 text-left font-semibold w-48">Risk Category</th>
                    <th className="px-4 py-3 text-left font-semibold">Core Risk Exposure</th>
                    <th className="px-6 py-3 text-left font-semibold">Zariya Mitigation & Regulatory Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3]">
                  {RISK_GOVERNANCE_ROWS.map((r) => (
                    <tr key={r.category} className="hover:bg-[#F6F7F5]/50">
                      <td className="px-6 py-3.5 font-semibold text-[#0B1F18] align-top">{r.category}</td>
                      <td className="px-4 py-3.5 text-[#66756E] align-top">{r.exposure}</td>
                      <td className="px-6 py-3.5 text-[#0B1F18] align-top">{r.control}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
