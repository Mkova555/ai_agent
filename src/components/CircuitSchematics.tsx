import React from 'react';
import type { BodePoint } from '../utils/electronicsMath';
import { formatFrequency } from '../utils/electronicsMath';

export const RcFilterVisual: React.FC<{
  type: 'lowpass' | 'highpass';
  rLabel: string;
  cLabel: string;
  cutoffHz: number;
  points: BodePoint[];
}> = ({ type, rLabel, cLabel, cutoffHz, points }) => {
  const width = 460;
  const height = 180;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minDb = -40;
  const maxDb = 5;

  const pathD = points
    .map((pt, idx) => {
      const x = padL + (idx / Math.max(1, points.length - 1)) * plotW;
      const clampedDb = Math.max(minDb, Math.min(maxDb, pt.gainDb));
      const y = padT + ((maxDb - clampedDb) / (maxDb - minDb)) * plotH;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const fcX = padL + 0.5 * plotW;
  const db3Y = padT + ((maxDb - -3.01) / (maxDb - minDb)) * plotH;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Shema sklopa ({type === 'lowpass' ? 'RC Niskopropusni' : 'RC Visokopropusni'})
        </div>
        <svg viewBox="0 0 360 150" className="w-full h-36 text-slate-800 dark:text-slate-200">
          <line x1="28" y1="45" x2="72" y2="45" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="45" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <text x="12" y="29" fontSize="11" fill="currentColor" fontFamily="JetBrains Mono">
            Vin
          </text>

          {type === 'lowpass' ? (
            <>
              <rect x="72" y="35" width="76" height="20" fill="none" stroke="#2563EB" strokeWidth="2" rx="2" />
              <text x="110" y="27" textAnchor="middle" fontSize="11" fill="#2563EB" fontFamily="JetBrains Mono">
                R = {rLabel}
              </text>
              <line x1="148" y1="45" x2="292" y2="45" stroke="currentColor" strokeWidth="2" />
              <circle cx="212" cy="45" r="3.5" fill="currentColor" />
              <line x1="212" y1="45" x2="212" y2="75" stroke="currentColor" strokeWidth="2" />
              <line x1="194" y1="75" x2="230" y2="75" stroke="#D97706" strokeWidth="2.5" />
              <line x1="194" y1="84" x2="230" y2="84" stroke="#D97706" strokeWidth="2.5" />
              <text x="240" y="84" fontSize="11" fill="#D97706" fontFamily="JetBrains Mono">
                C = {cLabel}
              </text>
              <line x1="212" y1="84" x2="212" y2="115" stroke="currentColor" strokeWidth="2" />
            </>
          ) : (
            <>
              <line x1="94" y1="30" x2="94" y2="60" stroke="#D97706" strokeWidth="2.5" />
              <line x1="104" y1="30" x2="104" y2="60" stroke="#D97706" strokeWidth="2.5" />
              <line x1="72" y1="45" x2="94" y2="45" stroke="currentColor" strokeWidth="2" />
              <text x="99" y="23" textAnchor="middle" fontSize="11" fill="#D97706" fontFamily="JetBrains Mono">
                C = {cLabel}
              </text>
              <line x1="104" y1="45" x2="292" y2="45" stroke="currentColor" strokeWidth="2" />
              <circle cx="212" cy="45" r="3.5" fill="currentColor" />
              <line x1="212" y1="45" x2="212" y2="62" stroke="currentColor" strokeWidth="2" />
              <rect x="202" y="62" width="20" height="40" fill="none" stroke="#2563EB" strokeWidth="2" rx="2" />
              <text x="230" y="86" fontSize="11" fill="#2563EB" fontFamily="JetBrains Mono">
                R = {rLabel}
              </text>
              <line x1="212" y1="102" x2="212" y2="115" stroke="currentColor" strokeWidth="2" />
            </>
          )}

          <circle cx="296" cy="45" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <text x="308" y="49" fontSize="11" fill="currentColor" fontFamily="JetBrains Mono">
            Vout
          </text>
          <line x1="28" y1="115" x2="296" y2="115" stroke="currentColor" strokeWidth="2" />
          <line x1="202" y1="124" x2="222" y2="124" stroke="currentColor" strokeWidth="2" />
          <line x1="207" y1="130" x2="217" y2="130" stroke="currentColor" strokeWidth="2" />
          <text x="232" y="130" fontSize="10" fill="currentColor" opacity="0.7" fontFamily="JetBrains Mono">
            GND
          </text>
        </svg>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Bode amplitudni odziv (fc = {formatFrequency(cutoffHz)})
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 text-slate-700 dark:text-slate-300">
          {[-40, -20, -3, 0].map((db) => {
            const y = padT + ((maxDb - db) / (maxDb - minDb)) * plotH;
            return (
              <g key={db}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={db === -3 ? 0.35 : 0.14}
                  strokeDasharray={db === -3 ? '4 4' : undefined}
                />
                {db !== -3 && (
                  <text x={4} y={y + 4} fontSize="10" fill="currentColor" opacity="0.7" fontFamily="JetBrains Mono">
                    {db} dB
                  </text>
                )}
              </g>
            );
          })}
          <line
            x1={fcX}
            y1={padT}
            x2={fcX}
            y2={height - padB}
            stroke="#D97706"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path d={pathD} fill="none" stroke="#2563EB" strokeWidth="2.5" />
          <circle cx={fcX} cy={db3Y} r="4.5" fill="#D97706" />
          <text x={fcX + 6} y={padT + 12} fontSize="10" fill="#D97706" fontFamily="JetBrains Mono">
            fc = {formatFrequency(cutoffHz)} (-3.01 dB)
          </text>
        </svg>
      </div>
    </div>
  );
};

export const Timer555Visual: React.FC<{
  r1Label: string;
  r2Label: string;
  cLabel: string;
  dutyCyclePercent: number;
  freqLabel: string;
}> = ({ r1Label, r2Label, cLabel, dutyCyclePercent, freqLabel }) => {
  const highFrac = Math.max(0.1, Math.min(0.95, dutyCyclePercent / 100));
  const cycleW = 140;
  const x0 = 20;
  const highW = cycleW * highFrac;

  const wavePath = [
    `M ${x0} 95`,
    `L ${x0} 30`,
    `L ${x0 + highW} 30`,
    `L ${x0 + highW} 95`,
    `L ${x0 + cycleW} 95`,
    `L ${x0 + cycleW} 30`,
    `L ${x0 + cycleW + highW} 30`,
    `L ${x0 + cycleW + highW} 95`,
    `L ${x0 + cycleW * 2} 95`,
  ].join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          NE555 / TLC555 Astabilni spoj
        </div>
        <svg viewBox="0 0 360 155" className="w-full h-36 text-slate-800 dark:text-slate-200">
          <rect x="130" y="34" width="100" height="92" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <text x="180" y="84" textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor" fontFamily="JetBrains Mono">
            555
          </text>
          <text x="136" y="54" fontSize="9.5" fill="currentColor" fontFamily="JetBrains Mono">7 DIS</text>
          <text x="136" y="79" fontSize="9.5" fill="currentColor" fontFamily="JetBrains Mono">6 THR</text>
          <text x="136" y="104" fontSize="9.5" fill="currentColor" fontFamily="JetBrains Mono">2 TRG</text>
          <text x="180" y="48" textAnchor="middle" fontSize="9.5" fill="currentColor" fontFamily="JetBrains Mono">8 VCC</text>
          <text x="180" y="120" textAnchor="middle" fontSize="9.5" fill="currentColor" fontFamily="JetBrains Mono">1 GND</text>
          <text x="224" y="79" textAnchor="end" fontSize="9.5" fill="#2563EB" fontFamily="JetBrains Mono">3 OUT</text>

          <line x1="65" y1="20" x2="180" y2="20" stroke="currentColor" strokeWidth="1.5" />
          <line x1="180" y1="20" x2="180" y2="34" stroke="currentColor" strokeWidth="1.5" />
          <line x1="65" y1="20" x2="65" y2="50" stroke="#2563EB" strokeWidth="2" />
          <text x="16" y="42" fontSize="10.5" fill="#2563EB" fontFamily="JetBrains Mono">R1={r1Label}</text>
          <line x1="65" y1="50" x2="130" y2="50" stroke="currentColor" strokeWidth="1.5" />
          <line x1="65" y1="50" x2="65" y2="75" stroke="#2563EB" strokeWidth="2" />
          <text x="16" y="68" fontSize="10.5" fill="#2563EB" fontFamily="JetBrains Mono">R2={r2Label}</text>
          <line x1="65" y1="75" x2="130" y2="75" stroke="currentColor" strokeWidth="1.5" />
          <line x1="95" y1="75" x2="95" y2="100" stroke="currentColor" strokeWidth="1.5" />
          <line x1="95" y1="100" x2="130" y2="100" stroke="currentColor" strokeWidth="1.5" />
          <line x1="65" y1="75" x2="65" y2="112" stroke="currentColor" strokeWidth="1.5" />
          <line x1="52" y1="112" x2="78" y2="112" stroke="#D97706" strokeWidth="2.5" />
          <line x1="52" y1="120" x2="78" y2="120" stroke="#D97706" strokeWidth="2.5" />
          <text x="14" y="122" fontSize="10.5" fill="#D97706" fontFamily="JetBrains Mono">C={cLabel}</text>
          <line x1="65" y1="120" x2="65" y2="138" stroke="currentColor" strokeWidth="1.5" />
          <line x1="65" y1="138" x2="180" y2="138" stroke="currentColor" strokeWidth="1.5" />
          <line x1="180" y1="126" x2="180" y2="138" stroke="currentColor" strokeWidth="1.5" />
          <line x1="230" y1="75" x2="315" y2="75" stroke="#2563EB" strokeWidth="2" />
          <text x="275" y="66" textAnchor="middle" fontSize="10.5" fill="#2563EB" fontFamily="JetBrains Mono">
            {freqLabel}
          </text>
        </svg>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Izlazni valni oblik (Duty Cycle: {dutyCyclePercent.toFixed(1)}%)
        </div>
        <svg viewBox="0 0 340 130" className="w-full h-36 text-slate-700 dark:text-slate-300">
          <line x1="16" y1="30" x2="320" y2="30" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="4 4" />
          <line x1="16" y1="95" x2="320" y2="95" stroke="currentColor" strokeOpacity="0.2" />
          <path d={wavePath} fill="none" stroke="#2563EB" strokeWidth="2.5" />
          <text x="24" y="20" fontSize="10" fill="#2563EB" fontFamily="JetBrains Mono">
            T_high ({dutyCyclePercent.toFixed(1)}%)
          </text>
          <text x={20 + highW + 8} y="115" fontSize="10" fill="#D97706" fontFamily="JetBrains Mono">
            T_low ({(100 - dutyCyclePercent).toFixed(1)}%)
          </text>
        </svg>
      </div>
    </div>
  );
};

export const OpAmpVisual: React.FC<{
  topology: 'inverting' | 'noninverting';
  rInLabel: string;
  rFLabel: string;
  gain: number;
  vSupply: number;
}> = ({ topology, rInLabel, rFLabel, gain, vSupply }) => {
  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/70 dark:bg-slate-950/60">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
        Shema: {topology === 'inverting' ? 'Invertirajuće pojačalo' : 'Neinvertirajuće pojačalo'} (Av = {gain.toFixed(2)}×)
      </div>
      <svg viewBox="0 0 420 155" className="w-full h-40 text-slate-800 dark:text-slate-200">
        {/* Op-Amp Triangle */}
        <polygon points="180,45 180,115 255,80" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="190" y="68" fontSize="13" fill="currentColor" fontFamily="JetBrains Mono">
          {topology === 'inverting' ? '−' : '+'}
        </text>
        <text x="190" y="102" fontSize="13" fill="currentColor" fontFamily="JetBrains Mono">
          {topology === 'inverting' ? '+' : '−'}
        </text>
        {/* Supply rails */}
        <line x1="215" y1="24" x2="215" y2="61" stroke="currentColor" strokeWidth="1.5" />
        <text x="222" y="29" fontSize="10" fill="currentColor" fontFamily="JetBrains Mono">+{vSupply}V</text>
        <line x1="215" y1="99" x2="215" y2="136" stroke="currentColor" strokeWidth="1.5" />
        <text x="222" y="138" fontSize="10" fill="currentColor" fontFamily="JetBrains Mono">−{vSupply}V</text>

        {/* Feedback loop */}
        <line x1="150" y1="64" x2="180" y2="64" stroke="currentColor" strokeWidth="1.8" />
        {topology === 'inverting' ? (
          <>
            <rect x="75" y="54" width="60" height="20" fill="none" stroke="#2563EB" strokeWidth="2" rx="2" />
            <text x="105" y="48" textAnchor="middle" fontSize="10.5" fill="#2563EB" fontFamily="JetBrains Mono">Rin={rInLabel}</text>
            <line x1="30" y1="64" x2="75" y2="64" stroke="currentColor" strokeWidth="1.8" />
            <line x1="135" y1="64" x2="150" y2="64" stroke="currentColor" strokeWidth="1.8" />
            <line x1="150" y1="96" x2="180" y2="96" stroke="currentColor" strokeWidth="1.8" />
            <line x1="150" y1="96" x2="150" y2="122" stroke="currentColor" strokeWidth="1.8" />
            <text x="150" y="136" textAnchor="middle" fontSize="10" fill="currentColor" fontFamily="JetBrains Mono">GND</text>
            <line x1="150" y1="64" x2="150" y2="28" stroke="currentColor" strokeWidth="1.5" />
            <rect x="175" y="18" width="65" height="20" fill="none" stroke="#D97706" strokeWidth="2" rx="2" />
            <text x="207" y="13" textAnchor="middle" fontSize="10.5" fill="#D97706" fontFamily="JetBrains Mono">Rf={rFLabel}</text>
            <line x1="150" y1="28" x2="175" y2="28" stroke="currentColor" strokeWidth="1.5" />
            <line x1="240" y1="28" x2="290" y2="28" stroke="currentColor" strokeWidth="1.5" />
            <line x1="290" y1="28" x2="290" y2="80" stroke="currentColor" strokeWidth="1.5" />
          </>
        ) : (
          <>
            <line x1="30" y1="64" x2="150" y2="64" stroke="currentColor" strokeWidth="1.8" />
            <text x="26" y="54" fontSize="10.5" fill="currentColor" fontFamily="JetBrains Mono">Vin</text>
            <line x1="145" y1="96" x2="180" y2="96" stroke="currentColor" strokeWidth="1.8" />
            <line x1="145" y1="96" x2="145" y2="120" stroke="currentColor" strokeWidth="1.5" />
            <rect x="75" y="110" width="55" height="20" fill="none" stroke="#2563EB" strokeWidth="2" rx="2" />
            <text x="102" y="144" textAnchor="middle" fontSize="10.5" fill="#2563EB" fontFamily="JetBrains Mono">Rg={rInLabel}</text>
            <line x1="50" y1="120" x2="75" y2="120" stroke="currentColor" strokeWidth="1.5" />
            <line x1="130" y1="120" x2="145" y2="120" stroke="currentColor" strokeWidth="1.5" />
            <text x="34" y="124" fontSize="10" fill="currentColor" fontFamily="JetBrains Mono">GND</text>
            <rect x="195" y="110" width="60" height="20" fill="none" stroke="#D97706" strokeWidth="2" rx="2" />
            <text x="225" y="144" textAnchor="middle" fontSize="10.5" fill="#D97706" fontFamily="JetBrains Mono">Rf={rFLabel}</text>
            <line x1="145" y1="120" x2="195" y2="120" stroke="currentColor" strokeWidth="1.5" />
            <line x1="255" y1="120" x2="290" y2="120" stroke="currentColor" strokeWidth="1.5" />
            <line x1="290" y1="80" x2="290" y2="120" stroke="currentColor" strokeWidth="1.5" />
          </>
        )}

        {/* Output */}
        <line x1="255" y1="80" x2="355" y2="80" stroke="currentColor" strokeWidth="2" />
        <circle cx="360" cy="80" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="372" y="84" fontSize="11" fill="currentColor" fontFamily="JetBrains Mono">Vout</text>
      </svg>
    </div>
  );
};
