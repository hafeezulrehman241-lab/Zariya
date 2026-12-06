import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { KiborConfig, MAX_LOAN_LIMIT_PKR, formatPKR } from '../lib/p2pEngine';
import { generateRequirementsTxt, generateStreamlitAppCode } from '../lib/streamlitCodeGen';

interface StreamlitCodeStudioProps {
  kibor: KiborConfig;
}

const COMPARISON_ROWS = [
  {
    dimension: 'Brand & Ethos',
    traditional: 'Formal institutional bank (opaque branch processes, lengthy paperwork)',
    zariya: 'Zariya (Za-ree-ya, "bridge") — community-first peer credit cooperative in PKR',
  },
  {
    dimension: 'Loan Ceiling & Sizing',
    traditional: 'High minimum ticket sizes or rigid salary multiples with hidden processing charges',
    zariya: `Strict ethical ceiling of ${formatPKR(MAX_LOAN_LIMIT_PKR)} (min PKR 10,000), dynamically sub-capped by affordability`,
  },
  {
    dimension: 'Interest Rate Formula',
    traditional: 'KIBOR + 8% to 16% bank spread plus insurance, documentation, and early-settlement penalties',
    zariya: 'Transparent KIBOR + Minimal Risk Premium (+1.50% to +5.50%) minus up to 0.75% Peer Circle discount',
  },
  {
    dimension: 'Credit Risk Criteria',
    traditional: 'Heavy reliance on physical property collateral or legacy corporate payroll lists',
    zariya: '5-factor NumPy scorecard: DTI (30%), Income Stability (25%), Digital/Utility History (20%), Peer Vouches (15%), Loan Discipline (10%)',
  },
  {
    dimension: 'Lender Participation',
    traditional: 'Depositors earn below-inflation savings yields while banks keep the spread',
    zariya: 'Everyday PKR lenders fund fractional slices from PKR 5,000 across multiple tiers with Monte Carlo risk analytics',
  },
];

export function StreamlitCodeStudio({ kibor }: StreamlitCodeStudioProps) {
  const [activeFile, setActiveFile] = useState<'app' | 'requirements'>('app');
  const [copied, setCopied] = useState(false);

  const pythonCode = useMemo(() => generateStreamlitAppCode(kibor), [kibor]);
  const requirementsTxt = useMemo(() => generateRequirementsTxt(), []);
  const displayedCode = activeFile === 'app' ? pythonCode : requirementsTxt;
  const lineCount = displayedCode.split('\n').length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy for restricted iframe contexts
      const textarea = document.createElement('textarea');
      textarea.value = displayedCode;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Refined Model & Python Streamlit Code
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete refined specification for <strong className="text-slate-900">Zariya</strong>{' '}
            and standalone Python code built strictly with{' '}
            <code className="font-mono text-xs text-emerald-900">streamlit</code>,{' '}
            <code className="font-mono text-xs text-emerald-900">numpy</code>, and{' '}
            <code className="font-mono text-xs text-emerald-900">matplotlib</code>.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleDownload('zariya_app.py', pythonCode)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download zariya_app.py
          </button>
          <button
            type="button"
            onClick={() => handleDownload('requirements.txt', requirementsTxt)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            requirements.txt
          </button>
        </div>
      </div>

      {/* Part 1: Refined Product Architecture */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-950">
            01. Refined Concept — How Zariya Differs from Traditional Banking
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pronounced <span className="font-medium text-slate-700">Za-ree-ya</span> (Urdu for
            &ldquo;channel&rdquo; or &ldquo;bridge&rdquo;) — memorable, non-bank, and tailored for
            Pakistani PKR peer lending.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-6 py-3 text-left font-medium w-44">Dimension</th>
                <th className="px-5 py-3 text-left font-medium">Traditional Bank Model</th>
                <th className="px-6 py-3 text-left font-medium text-emerald-900">
                  Zariya Refined P2P Model
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-semibold text-slate-900 align-top">
                    {row.dimension}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 leading-relaxed align-top">
                    {row.traditional}
                  </td>
                  <td className="px-6 py-3.5 text-slate-900 leading-relaxed align-top">
                    {row.zariya}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part 2: Quick Local Setup */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-950 mb-3">
          02. Run Locally in Python (3 Steps)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-900">1. Install dependencies</p>
            <pre className="mt-2 font-mono text-[11px] text-slate-700 overflow-x-auto">
              pip install streamlit numpy matplotlib
            </pre>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-900">2. Save source file</p>
            <p className="mt-2 text-slate-600">
              Download <span className="font-mono text-slate-900">zariya_app.py</span> above or copy
              the synced source below.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-900">3. Launch Streamlit</p>
            <pre className="mt-2 font-mono text-[11px] text-slate-700 overflow-x-auto">
              streamlit run zariya_app.py
            </pre>
          </div>
        </div>
      </section>

      {/* Part 3: Live-Synced Python Source Viewer */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'app'}
                onClick={() => setActiveFile('app')}
                className={`rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  activeFile === 'app'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                zariya_app.py
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'requirements'}
                onClick={() => setActiveFile('requirements')}
                className={`rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  activeFile === 'requirements'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                requirements.txt
              </button>
            </div>
            <span className="hidden sm:inline text-xs text-slate-500 font-mono tabular-nums">
              Synced to {kibor.tenor} KIBOR {kibor.ratePct.toFixed(2)}% · {lineCount} lines
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Code
              </>
            )}
          </button>
        </div>

        <div className="max-h-[560px] overflow-auto bg-[#0F172A] p-5">
          <pre
            data-testid="streamlit-code-block"
            className="font-mono text-xs leading-relaxed text-slate-100 whitespace-pre"
          >
            <code>{displayedCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
