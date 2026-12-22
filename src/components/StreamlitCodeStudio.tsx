import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { KiborConfig } from '../lib/p2pEngine';
import { generateRequirementsTxt, generateStreamlitAppCode } from '../lib/streamlitCodeGen';

interface StreamlitCodeStudioProps {
  kibor: KiborConfig;
}

const COMPARISON_ROWS = [
  {
    dimension: 'Pricing & KIBOR Anchor',
    traditional: 'Opaque bank spreads (KIBOR + 8% to 16%) plus insurance, documentation, and early-settlement penalties',
    zariya: '6-Month KIBOR (12.00% current rate) + clear grade spread (Grade A 17.41%, Grade B 21.41%, Grade C 25.41% APR)',
  },
  {
    dimension: 'Borrower Segments',
    traditional: 'Property mortgage and audited financial statements exclude students, startups, and small shops',
    zariya: '4 tracks: Salaried (Rs100k–400k), Students (Rs50k–150k), MSMEs (Rs250k–800k), and Startups (Rs300k–1M)',
  },
  {
    dimension: 'Collateral & Protection',
    traditional: 'Immovable real-estate deeds or cash margins; old P2P relied on single static provision pots',
    zariya: 'Shield-Lock 3-layer safeguard: Dynamic First-Loss Reserve, Direct-to-Vendor Escrow, and SECP CGI 40%–50% co-guarantee',
  },
  {
    dimension: 'Lender Participation',
    traditional: 'Low bank deposit yields with zero visibility into who borrows depositor funds',
    zariya: 'Fractional slices from Rs5,000, Auto-Split diversification, 16%–24% p.a. net monthly yield (after 2.0% fee), and note-transfer board',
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E6E3] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B08D45]">
            Deployment Artifact · zariya.streamlit.app
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B1F18]">
            Python Streamlit Studio
          </h1>
          <p className="mt-1 text-sm text-[#3F4D47]">
            Standalone Streamlit source synced with {kibor.tenor} KIBOR{' '}
            <span className="font-mono tabular-nums font-medium text-[#0B1F18]">{kibor.ratePct.toFixed(2)}%</span>, Shield-Lock 3-layer safeguard, 4 borrower tracks, and bilingual KFS.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleDownload('streamlit_app.py', pythonCode)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#09261C] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#D2B470]" />
            Download streamlit_app.py
          </button>
          <button
            type="button"
            onClick={() => handleDownload('requirements.txt', requirementsTxt)}
            className="rounded-xl border border-[#E2E6E3] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0B1F18] hover:border-[#B08D45] transition-colors whitespace-nowrap"
          >
            requirements.txt
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
        <div className="border-b border-[#E2E6E3] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#0B1F18]">
            Zariya Model Architecture vs. Traditional Banking
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2E6E3] bg-[#F6F7F5] text-[#66756E]">
                <th className="px-6 py-3 text-left font-semibold w-44">Dimension</th>
                <th className="px-5 py-3 text-left font-semibold">Traditional Banks / Legacy P2P</th>
                <th className="px-6 py-3 text-left font-semibold text-[#0D3B2B]">Zariya (Shield-Lock P2P)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6E3]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension} className="hover:bg-[#F6F7F5]/50">
                  <td className="px-6 py-3.5 font-semibold text-[#0B1F18] align-top">{row.dimension}</td>
                  <td className="px-5 py-3.5 text-[#66756E] align-top">{row.traditional}</td>
                  <td className="px-6 py-3.5 text-[#0B1F18] align-top">{row.zariya}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#E2E6E3] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6E3] px-5 py-3.5 bg-[#F6F7F5]">
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl bg-white border border-[#E2E6E3] p-0.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'app'}
                onClick={() => setActiveFile('app')}
                className={`rounded-lg px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  activeFile === 'app' ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
                }`}
              >
                streamlit_app.py
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'requirements'}
                onClick={() => setActiveFile('requirements')}
                className={`rounded-lg px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  activeFile === 'requirements' ? 'bg-[#0D3B2B] text-white' : 'text-[#66756E] hover:text-[#0B1F18]'
                }`}
              >
                requirements.txt
              </button>
            </div>
            <span className="hidden sm:inline text-xs text-[#66756E] font-mono tabular-nums">
              {kibor.tenor} KIBOR {kibor.ratePct.toFixed(2)}% · {lineCount} lines
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E6E3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1F18] hover:border-[#B08D45] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0D3B2B]" /> : <Copy className="h-3.5 w-3.5 text-[#B08D45]" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
        </div>

        <div className="max-h-[560px] overflow-auto bg-[#09261C] p-5 border-t-2 border-[#B08D45]">
          <pre data-testid="streamlit-code-block" className="font-mono text-xs leading-relaxed text-[#E9EFEA] whitespace-pre">
            <code>{displayedCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
