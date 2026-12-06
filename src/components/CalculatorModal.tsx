import React, { useState } from 'react';
import { ArrowDownLeft, Delete, X } from 'lucide-react';
import {
  evaluateMathExpression,
  formatCalcNumber,
  formatWithEngineeringPrefix,
  type AngleMode,
} from '../utils/scientificCalc';

interface CalculatorModalProps {
  open: boolean;
  onClose: () => void;
  onInsertIntoChat?: (text: string) => void;
}

interface CalcHistoryEntry {
  expr: string;
  result: string;
  eng: string;
}

const KEY_ROWS: Array<Array<{ label: string; insert: string; kind?: 'op' | 'fn' | 'eq' | 'clear' }>> = [
  [
    { label: 'sin', insert: 'sin(', kind: 'fn' },
    { label: 'cos', insert: 'cos(', kind: 'fn' },
    { label: 'tan', insert: 'tan(', kind: 'fn' },
    { label: 'log', insert: 'log(', kind: 'fn' },
    { label: 'ln', insert: 'ln(', kind: 'fn' },
  ],
  [
    { label: '√', insert: 'sqrt(', kind: 'fn' },
    { label: 'x²', insert: '^2', kind: 'fn' },
    { label: 'xʸ', insert: '^', kind: 'fn' },
    { label: '1/x', insert: 'inv(', kind: 'fn' },
    { label: 'π', insert: 'pi', kind: 'fn' },
  ],
  [
    { label: '(', insert: '(' },
    { label: ')', insert: ')' },
    { label: '10ˣ', insert: '10^', kind: 'fn' },
    { label: '×10⁻³ (m)', insert: 'e-3', kind: 'fn' },
    { label: '÷', insert: '/', kind: 'op' },
  ],
  [
    { label: '7', insert: '7' },
    { label: '8', insert: '8' },
    { label: '9', insert: '9' },
    { label: '×10⁻⁶ (µ)', insert: 'e-6', kind: 'fn' },
    { label: '×', insert: '*', kind: 'op' },
  ],
  [
    { label: '4', insert: '4' },
    { label: '5', insert: '5' },
    { label: '6', insert: '6' },
    { label: '×10⁻⁹ (n)', insert: 'e-9', kind: 'fn' },
    { label: '−', insert: '-', kind: 'op' },
  ],
  [
    { label: '1', insert: '1' },
    { label: '2', insert: '2' },
    { label: '3', insert: '3' },
    { label: '×10³ (k)', insert: 'e3', kind: 'fn' },
    { label: '+', insert: '+', kind: 'op' },
  ],
  [
    { label: '0', insert: '0' },
    { label: '.', insert: '.' },
    { label: 'e', insert: 'e', kind: 'fn' },
    { label: '2π', insert: '2*pi*', kind: 'fn' },
    { label: '=', insert: '=', kind: 'eq' },
  ],
];

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  open,
  onClose,
  onInsertIntoChat,
}) => {
  const [expr, setExpr] = useState('');
  const [angleMode, setAngleMode] = useState<AngleMode>('deg');
  const [result, setResult] = useState<string>('0');
  const [engResult, setEngResult] = useState<string>('0');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);

  if (!open) return null;

  const evaluateCurrent = () => {
    const target = expr.trim();
    if (!target) return;
    try {
      const val = evaluateMathExpression(target, angleMode);
      const formatted = formatCalcNumber(val);
      const eng = formatWithEngineeringPrefix(val);
      setResult(formatted);
      setEngResult(eng);
      setError(null);
      setHistory((prev) => [{ expr: target, result: formatted, eng }, ...prev].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Neispravan izraz.');
    }
  };

  const handleKey = (insert: string, kind?: string) => {
    if (kind === 'eq') {
      evaluateCurrent();
      return;
    }
    setError(null);
    setExpr((prev) => prev + insert);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Znanstveni i inženjerski kalkulator"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold font-display text-slate-900 dark:text-slate-100">
              Kalkulator
            </h3>
            <button
              type="button"
              onClick={() => setAngleMode((m) => (m === 'deg' ? 'rad' : 'deg'))}
              className="px-2 py-0.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500"
            >
              {angleMode.toUpperCase()}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori kalkulator"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Display */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={expr}
                onChange={(e) => {
                  setError(null);
                  setExpr(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    evaluateCurrent();
                  }
                }}
                placeholder="Npr. 1/(2*pi*10e3*10e-9)"
                aria-label="Matematički izraz"
                className="w-full bg-transparent text-xs sm:text-sm font-mono text-slate-700 dark:text-slate-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setExpr((p) => p.slice(0, -1))}
                aria-label="Obriši znak"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpr('');
                  setResult('0');
                  setEngResult('0');
                  setError(null);
                }}
                className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                C
              </button>
            </div>

            {error ? (
              <div className="text-xs text-rose-600 dark:text-rose-400">{error}</div>
            ) : (
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                  SI: {engResult}
                </span>
                <div
                  data-testid="calc-display-result"
                  className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 truncate"
                >
                  {result}
                </div>
              </div>
            )}
          </div>

          {/* Keypad */}
          <div className="grid gap-1.5">
            {KEY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-5 gap-1.5">
                {row.map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => handleKey(btn.insert, btn.kind)}
                    className={`py-2 px-1 rounded-lg text-xs font-medium font-mono transition-colors ${
                      btn.kind === 'eq'
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : btn.kind === 'op'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900 hover:border-blue-500'
                          : btn.kind === 'fn'
                            ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px]'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-blue-500'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            ))}
          </div>

          {/* History + Insert */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {onInsertIntoChat && (
              <button
                type="button"
                onClick={() => {
                  const snippet = expr.trim() ? `${expr.trim()} = ${result}` : result;
                  onInsertIntoChat(snippet);
                  onClose();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1.5"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-blue-600" />
                Ubaci u razgovor
              </button>
            )}
            <span className="text-[11px] text-slate-400 font-mono">
              {history.length > 0 ? `Zadnje: ${history[0].expr} = ${history[0].result}` : 'Podržava e-6, pi, sin, log'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
