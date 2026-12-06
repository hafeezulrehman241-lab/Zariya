import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_LOAN_LIMIT_PKR,
  MIN_LOAN_LIMIT_PKR,
  calculateLenderSliceReturn,
  evaluateCreditRisk,
  formatCNICInput,
  formatPKR,
  generateAmortizationSchedule,
  simulatePortfolioMonteCarlo,
  validateCNIC,
} from './p2pEngine';
import { generateRequirementsTxt, generateStreamlitAppCode } from './streamlitCodeGen';
import { buildSeedInvestments, INITIAL_KIBOR_CONFIG } from './seedData';

test('enforces strict PKR 500,000 hard loan ceiling even for high-income Tier A borrowers', () => {
  const result = evaluateCreditRisk(
    {
      monthlyIncomePKR: 1_500_000,
      existingMonthlyDebtPKR: 25_000,
      employmentType: 'salaried_verified',
      cleanHistoryMonths: 30,
      peerCircleVouches: 3,
      requestedAmountPKR: 900_000,
      tenureMonths: 12,
    },
    11.75
  );

  assert.equal(result.tier, 'A');
  assert.equal(result.eligible, true);
  assert.equal(result.maxApprovedLimitPKR, MAX_LOAN_LIMIT_PKR);
  assert.equal(result.effectiveLoanPKR, MAX_LOAN_LIMIT_PKR);
  assert.ok(result.rejectionReasons.some((r) => r.includes('PKR 500,000')));
});

test('computes KIBOR + minimal risk premium minus peer circle discount accurately', () => {
  const noVouch = evaluateCreditRisk(
    {
      monthlyIncomePKR: 220_000,
      existingMonthlyDebtPKR: 15_000,
      employmentType: 'salaried_verified',
      cleanHistoryMonths: 24,
      peerCircleVouches: 0,
      requestedAmountPKR: 250_000,
      tenureMonths: 12,
    },
    11.75
  );

  const threeVouches = evaluateCreditRisk(
    {
      monthlyIncomePKR: 220_000,
      existingMonthlyDebtPKR: 15_000,
      employmentType: 'salaried_verified',
      cleanHistoryMonths: 24,
      peerCircleVouches: 3,
      requestedAmountPKR: 250_000,
      tenureMonths: 12,
    },
    11.75
  );

  assert.equal(noVouch.tier, 'A');
  assert.equal(noVouch.baseRiskPremiumPct, 1.5);
  assert.equal(noVouch.peerCircleDiscountPct, 0);
  assert.equal(noVouch.finalAprPct, 13.25);

  assert.equal(threeVouches.tier, 'A');
  assert.equal(threeVouches.peerCircleDiscountPct, 0.75);
  assert.equal(threeVouches.netRiskPremiumPct, 0.75);
  assert.equal(threeVouches.finalAprPct, 12.5);
  assert.ok(threeVouches.totalScore > noVouch.totalScore);
});

test('declines high-DTI and low-income borrowers with clear rejection reasons', () => {
  const declined = evaluateCreditRisk(
    {
      monthlyIncomePKR: 35_000,
      existingMonthlyDebtPKR: 22_000,
      employmentType: 'self_employed_informal',
      cleanHistoryMonths: 2,
      peerCircleVouches: 0,
      requestedAmountPKR: 200_000,
      tenureMonths: 12,
    },
    11.75
  );

  assert.equal(declined.eligible, false);
  assert.equal(declined.effectiveLoanPKR, 0);
  assert.ok(declined.rejectionReasons.length >= 2);
});

test('amortization schedule pays down principal to zero PKR cleanly', () => {
  const schedule = generateAmortizationSchedule(300_000, 13.25, 12);
  assert.equal(schedule.length, 12);
  assert.equal(schedule[schedule.length - 1].closingBalancePKR, 0);

  const sumPrincipal = schedule.reduce((acc, row) => acc + row.principalPKR, 0);
  assert.ok(Math.abs(sumPrincipal - 300_000) <= 15);
  assert.ok(schedule[0].markupPKR > schedule[11].markupPKR);
});

test('CNIC formatter and validator enforce 13-digit Pakistani CNIC format', () => {
  assert.equal(formatCNICInput('4210112345671'), '42101-1234567-1');
  assert.equal(validateCNIC('42101-1234567-1'), true);
  assert.equal(validateCNIC('42101-12345-1'), false);
  assert.equal(formatPKR(500000), 'PKR 500,000');
  assert.equal(MIN_LOAN_LIMIT_PKR, 10_000);
});

test('lender slice return and Monte Carlo portfolio simulation produce consistent positive spreads', () => {
  const proj = calculateLenderSliceReturn(50_000, 14.5, 12, 11.75, 0.25);
  assert.equal(proj.netAnnualYieldPct, 14.25);
  assert.equal(proj.spreadOverKiborPct, 2.5);
  assert.ok(proj.netProfitPKR > 0);

  const invs = buildSeedInvestments(11.75);
  const mc1 = simulatePortfolioMonteCarlo(invs, 0.25, 400, 2026);
  const mc2 = simulatePortfolioMonteCarlo(invs, 0.25, 400, 2026);
  assert.equal(mc1.expectedYieldPct, mc2.expectedYieldPct);
  assert.equal(mc1.bins.length, 8);
  assert.ok(mc1.p90YieldPct >= mc1.p50YieldPct);
});

test('generated Python Streamlit code uses strictly streamlit, numpy, matplotlib and reflects live KIBOR', () => {
  const code = generateStreamlitAppCode({
    ...INITIAL_KIBOR_CONFIG,
    tenor: '6M',
    ratePct: 12.25,
  });
  const reqs = generateRequirementsTxt();

  assert.ok(code.includes('import streamlit as st'));
  assert.ok(code.includes('import numpy as np'));
  assert.ok(code.includes('import matplotlib.pyplot as plt'));
  assert.ok(code.includes('MAX_LOAN_PKR: int = 500_000'));
  assert.ok(code.includes('DEFAULT_KIBOR_RATE: float = 12.25'));
  assert.ok(reqs.includes('streamlit'));
  assert.ok(reqs.includes('numpy'));
  assert.ok(reqs.includes('matplotlib'));
});
