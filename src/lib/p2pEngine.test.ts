import assert from 'node:assert/strict';
import {
  calculateQuickPreview,
  calculateUnitEconomics,
  evaluateBorrowerApplication,
  generateAmortizationSchedule,
  validateCNIC,
} from './p2pEngine';

// 1. Validate exact Assignment 3 PDF Worked Illustration (Page 4)
// Rs300,000, 12 months, Grade B (12.59% 6M KIBOR + 9.41% = 22.00% APR), 2.5% origination, 2.0% servicing
const worked = calculateQuickPreview(300_000, 12, 'B', 12.59, 2.0);
assert.equal(worked.grossAprPct, 22.0);
assert.equal(worked.netLenderYieldPct, 20.0);
assert.equal(worked.originationFeePKR, 7_500);
assert.equal(worked.netDisbursedPKR, 292_500);
assert.equal(worked.monthlyInstallmentPKR, 28_078);
assert.equal(worked.totalRepayablePKR, 336_936);
assert.equal(worked.totalGrossInterestPKR, 36_936);
assert.equal(worked.lenderServicingFeePKR, 3_358);
assert.equal(worked.netInterestToLendersPKR, 33_578);

// 2. Validate amortization closes cleanly at Rs0
const schedule = generateAmortizationSchedule(300_000, 22.0, 12, 2.0);
assert.equal(schedule.length, 12);
assert.equal(schedule[11].closingBalancePKR, 0);

// 3. Validate Assignment 3 Unit Economics & Break-Even (Page 6)
const econ = calculateUnitEconomics(250_000, 12, 28_000_000, 2.5, 2.0);
assert.equal(econ.originationRevenuePKR, 6_250);
assert.ok(Math.abs(econ.servicingRevenuePKR - 2_795) <= 5);
assert.equal(econ.verificationEscrowRevenuePKR, 700);
assert.ok(Math.abs(econ.grossRevenuePKR - 9_745) <= 5);
assert.equal(econ.shieldLockReserveCostPKR, 3_438);
assert.equal(econ.kycBureauRaastCostPKR, 1_450);
assert.equal(econ.cacUnderwritingCostPKR, 1_357);
assert.ok(Math.abs(econ.netContributionPKR - 3_500) <= 5);
assert.ok(econ.breakEvenLoansPerYear >= 7_980 && econ.breakEvenLoansPerYear <= 8_020);

// 4. Validate CNIC format & DSTI 35% ceiling
assert.equal(validateCNIC('35202-4819203-2'), true);
assert.equal(validateCNIC('3520248192032'), false);

const rejectedHighDsti = evaluateBorrowerApplication(
  {
    track: 'salaried',
    monthlyIncomePKR: 100_000,
    existingMonthlyDebtPKR: 45_000,
    tenureMonths: 12,
    requestedAmountPKR: 150_000,
    employerOrOrgName: 'Demo Corp',
    jobOrBusinessMonths: 18,
    kycVerified: true,
    ecibOverdueDays: 0,
    ecibActiveLoans: 2,
    ecibScore: 720,
    docUploaded: true,
  },
  12.59,
  2.0
);
assert.equal(rejectedHighDsti.eligible, false);

console.log('All Zariya Assignment 3 financial engine assertions passed.');
