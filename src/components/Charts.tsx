import React from 'react';
import { AmortizationRow, FactorScore, MonteCarloSummary, formatPKR } from '../lib/p2pEngine';

export function RiskFactorChart({ factors }: { factors: FactorScore[] }) {
  return (
    <div className="space-y-4" aria-label="Five-factor credit risk breakdown">
      {factors.map((factor) => {
        const barColor =
          factor.rawScore >= 75
            ? 'bg-[#0D3B2B]'
            : factor.rawScore >= 50
              ? 'bg-[#B08D45]'
              : 'bg-[#9E2A2B]';

        return (
          <div key={factor.id} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0B1F18]">
                {factor.label}{' '}
                <span className="font-normal text-[#66756E]">({factor.weightPct}%)</span>
              </span>
              <span className="font-mono tabular-nums text-[#3F4D47] shrink-0">
                {factor.rawScore}/100 · +{factor.weightedPoints} pts
              </span>
            </div>
            <div className="h-2 w-full bg-[#ECEFED] rounded-sm overflow-hidden">
              <div
                className={`h-full ${barColor} transition-all duration-200`}
                style={{ width: `${Math.max(2, factor.rawScore)}%` }}
              />
            </div>
            <p className="text-[11px] text-[#66756E]">{factor.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

export function AmortizationChart({ schedule }: { schedule: AmortizationRow[] }) {
  if (schedule.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#D6DDD9] bg-[#F6F7F5] text-sm text-[#66756E]">
        Adjust income or loan amount to generate an eligible repayment curve.
      </div>
    );
  }

  const width = 640;
  const height = 240;
  const padLeft = 56;
  const padRight = 54;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxInstallment = Math.max(...schedule.map((r) => r.installmentPKR), 1);
  const maxBalance = Math.max(...schedule.map((r) => r.openingBalancePKR), 1);
  const barSlot = innerW / schedule.length;
  const barW = Math.max(6, Math.min(28, barSlot * 0.62));

  const linePoints = schedule
    .map((row, idx) => {
      const x = padLeft + idx * barSlot + barSlot / 2;
      const y = padTop + innerH - (row.closingBalancePKR / maxBalance) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const yTicks = [0, 0.5, 1];

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-[#3F4D47]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0D3B2B] inline-block" />
            Principal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#C6A45B] inline-block" />
            KIBOR + Spread
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-[#0B1F18] inline-block" />
            Remaining Balance
          </span>
        </div>
        <span className="font-mono tabular-nums text-[11px] text-[#66756E]">
          Values in PKR · {schedule.length} monthly installments
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Monthly principal, markup, and declining loan balance chart"
      >
        {yTicks.map((t) => {
          const y = padTop + innerH - t * innerH;
          const leftVal = Math.round((maxInstallment * t) / 1000);
          const rightVal = Math.round((maxBalance * t) / 1000);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E2E6E3"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-[#66756E] text-[10px] font-mono">
                {leftVal}k
              </text>
              <text x={width - padRight + 8} y={y + 4} textAnchor="start" className="fill-[#66756E] text-[10px] font-mono">
                {rightVal}k
              </text>
            </g>
          );
        })}

        {schedule.map((row, idx) => {
          const x = padLeft + idx * barSlot + (barSlot - barW) / 2;
          const principalH = (row.principalPKR / maxInstallment) * innerH;
          const markupH = (row.markupPKR / maxInstallment) * innerH;
          const principalY = padTop + innerH - principalH;
          const markupY = principalY - markupH;
          const showLabel =
            schedule.length <= 12 || idx === 0 || (idx + 1) % 3 === 0 || idx === schedule.length - 1;

          return (
            <g key={row.month}>
              <rect x={x} y={principalY} width={barW} height={Math.max(0, principalH)} fill="#0D3B2B">
                <title>
                  Month {row.month}: Principal {formatPKR(row.principalPKR)}, Markup {formatPKR(row.markupPKR)}, Balance {formatPKR(row.closingBalancePKR)}
                </title>
              </rect>
              <rect x={x} y={markupY} width={barW} height={Math.max(0, markupH)} fill="#C6A45B">
                <title>Month {row.month}: Markup {formatPKR(row.markupPKR)}</title>
              </rect>
              {showLabel && (
                <text x={x + barW / 2} y={height - 10} textAnchor="middle" className="fill-[#66756E] text-[10px] font-mono">
                  M{row.month}
                </text>
              )}
            </g>
          );
        })}

        <polyline fill="none" stroke="#0B1F18" strokeWidth="1.9" points={linePoints} />
        {schedule.map((row, idx) => {
          const cx = padLeft + idx * barSlot + barSlot / 2;
          const cy = padTop + innerH - (row.closingBalancePKR / maxBalance) * innerH;
          return <circle key={`pt-${row.month}`} cx={cx} cy={cy} r="2.5" fill="#0B1F18" />;
        })}
      </svg>
    </div>
  );
}

export function MonteCarloChart({
  summary,
  kiborRatePct,
}: {
  summary: MonteCarloSummary;
  kiborRatePct: number;
}) {
  if (summary.bins.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[#D6DDD9] bg-[#F6F7F5] text-sm text-[#66756E]">
        Fund at least one loan slice to run the Monte Carlo portfolio yield simulation.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxCount = Math.max(...summary.bins.map((b) => b.count), 1);
  const minYield = summary.bins[0].minReturnPct;
  const maxYield = summary.bins[summary.bins.length - 1].maxReturnPct;
  const span = Math.max(1, maxYield - minYield);

  const mapX = (val: number) => padLeft + Math.max(0, Math.min(1, (val - minYield) / span)) * innerW;

  const barW = innerW / summary.bins.length - 6;
  const kiborX = mapX(kiborRatePct);
  const meanX = mapX(summary.expectedYieldPct);

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-[#3F4D47]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0D3B2B] inline-block" />
            Simulated Annual Return ({summary.trials} trials)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#B08D45] inline-block" />
            KIBOR ({kiborRatePct.toFixed(2)}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-[#0B1F18] inline-block" />
            Expected Net ({summary.expectedYieldPct.toFixed(2)}%)
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Monte Carlo simulated lender portfolio yield histogram"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padTop + innerH - t * innerH;
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E2E6E3"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text x={padLeft - 6} y={y + 4} textAnchor="end" className="fill-[#66756E] text-[10px] font-mono">
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {summary.bins.map((bin, idx) => {
          const x = padLeft + idx * (innerW / summary.bins.length) + 3;
          const h = (bin.count / maxCount) * innerH;
          const y = padTop + innerH - h;
          const isNegative = bin.maxReturnPct <= 0;
          return (
            <g key={`${bin.label}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={Math.max(10, barW)}
                height={Math.max(1, h)}
                rx="2"
                fill={isNegative ? '#9E2A2B' : '#0D3B2B'}
                fillOpacity={isNegative ? 0.82 : 0.88}
              >
                <title>
                  Return {bin.minReturnPct}% to {bin.maxReturnPct}%: {bin.count} scenarios
                </title>
              </rect>
              <text
                x={x + Math.max(10, barW) / 2}
                y={height - 10}
                textAnchor="middle"
                className="fill-[#66756E] text-[10px] font-mono"
              >
                {bin.label}
              </text>
            </g>
          );
        })}

        <line
          x1={kiborX}
          x2={kiborX}
          y1={padTop}
          y2={padTop + innerH}
          stroke="#B08D45"
          strokeWidth="1.75"
          strokeDasharray="4 3"
        />
        <line x1={meanX} x2={meanX} y1={padTop} y2={padTop + innerH} stroke="#0B1F18" strokeWidth="2" />
      </svg>
    </div>
  );
}

export function BreakEvenChart({
  annualFixedOpexPKR,
  netContributionPKR,
  breakEvenLoansPerYear,
}: {
  annualFixedOpexPKR: number;
  netContributionPKR: number;
  breakEvenLoansPerYear: number;
}) {
  const maxLoans = Math.max(2000, Math.ceil((breakEvenLoansPerYear * 1.5) / 1000) * 1000);
  const maxValue = Math.max(annualFixedOpexPKR * 1.2, maxLoans * netContributionPKR);

  const width = 620;
  const height = 210;
  const padLeft = 58;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const mapX = (loans: number) => padLeft + (loans / maxLoans) * innerW;
  const mapY = (val: number) => padTop + innerH - (val / maxValue) * innerH;

  const beX = mapX(breakEvenLoansPerYear);
  const beY = mapY(annualFixedOpexPKR);

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex flex-wrap items-center gap-4 mb-2 text-xs text-[#3F4D47]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[#0D3B2B] inline-block" />
          Net Contribution ({formatPKR(netContributionPKR)}/loan)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[#B08D45] inline-block" />
          Fixed OpEx ({formatPKR(annualFixedOpexPKR)})
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Operational break-even chart">
        {[0, 0.5, 1].map((t) => {
          const y = padTop + innerH - t * innerH;
          const millions = ((maxValue * t) / 1_000_000).toFixed(0);
          return (
            <g key={t}>
              <line x1={padLeft} x2={width - padRight} y1={y} y2={y} stroke="#E2E6E3" strokeDasharray={t === 0 ? undefined : '3 3'} />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-[#66756E] text-[10px] font-mono">
                {millions}M
              </text>
            </g>
          );
        })}

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = Math.round(maxLoans * t);
          return (
            <text key={t} x={mapX(val)} y={height - 10} textAnchor="middle" className="fill-[#66756E] text-[10px] font-mono">
              {(val / 1000).toFixed(1)}k
            </text>
          );
        })}

        {/* Fixed OpEx line */}
        <line x1={padLeft} x2={width - padRight} y1={beY} y2={beY} stroke="#B08D45" strokeWidth="1.8" strokeDasharray="5 4" />
        {/* Contribution line */}
        <line
          x1={mapX(0)}
          y1={mapY(0)}
          x2={mapX(maxLoans)}
          y2={mapY(maxLoans * netContributionPKR)}
          stroke="#0D3B2B"
          strokeWidth="2.2"
        />
        {/* Break-even point */}
        <circle cx={beX} cy={beY} r="5" fill="#0D3B2B" stroke="#FFFFFF" strokeWidth="2" />
        <text x={beX} y={beY - 11} textAnchor="middle" className="fill-[#0B1F18] text-[10px] font-mono font-semibold">
          {breakEvenLoansPerYear.toLocaleString('en-US')} loans
        </text>
      </svg>
    </div>
  );
}
