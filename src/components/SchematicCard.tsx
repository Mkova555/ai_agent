import React, { useMemo, useRef, useState } from 'react';
import { FileDown } from 'lucide-react';
import type { SchematicSpec } from '../types/assistant';
import {
  calculate555Astable,
  calculateAcPower,
  calculateAdcDacQuantization,
  calculateCrossover,
  calculateOpAmp,
  calculatePhysicsEmWave,
  calculateRcFilter,
  calculateRlcResonance,
  calculateThermalHeatsink,
  calculateTimerPwm,
  calculateVoltageDivider,
  formatCapacitance,
  formatFrequency,
  formatResistance,
  formatTimeSeconds,
} from '../utils/electronicsMath';
import { exportSchematicAsPdf } from '../utils/pdfExport';
import { schematicDefaultTitle } from '../utils/sidurisParser';
import { OpAmpVisual, RcFilterVisual, Timer555Visual } from './CircuitSchematics';

interface SchematicCardProps {
  spec: SchematicSpec;
  compact?: boolean;
  onExpand?: () => void;
}

export const SchematicCard: React.FC<SchematicCardProps> = ({
  spec,
  compact = false,
  onExpand,
}) => {
  const title = schematicDefaultTitle(spec);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const content = useMemo(() => {
    switch (spec.kind) {
      case 'rc': {
        const type = spec.type === 'highpass' ? 'highpass' : 'lowpass';
        const r = spec.resistanceOhms ?? 10000;
        const cNf = spec.capacitanceNf ?? 10;
        const res = calculateRcFilter({
          resistanceOhms: r,
          capacitanceFarads: cNf * 1e-9,
          type,
        });
        return {
          badge: 'RC Filtar',
          metrics: [
            `fc = ${formatFrequency(res.cutoffHz)}`,
            `τ = ${formatTimeSeconds(res.tauSeconds)}`,
            `R = ${formatResistance(r)} · C = ${cNf} nF`,
          ],
          visual: (
            <RcFilterVisual
              type={type}
              rLabel={formatResistance(r)}
              cLabel={formatCapacitance(cNf * 1e-9)}
              cutoffHz={res.cutoffHz}
              points={res.points}
            />
          ),
        };
      }
      case 'timer555': {
        const r1 = spec.r1Ohms ?? 1000;
        const r2 = spec.r2Ohms ?? 10000;
        const cUf = spec.capacitanceUf ?? 10;
        const res = calculate555Astable({
          r1Ohms: r1,
          r2Ohms: r2,
          capacitanceFarads: cUf * 1e-6,
        });
        return {
          badge: '555 Astabil',
          metrics: [
            `f = ${formatFrequency(res.frequencyHz)}`,
            `Duty = ${res.dutyCyclePercent.toFixed(1)}%`,
            `R1 = ${formatResistance(r1)} · R2 = ${formatResistance(r2)} · C = ${cUf} µF`,
          ],
          visual: (
            <Timer555Visual
              r1Label={formatResistance(r1)}
              r2Label={formatResistance(r2)}
              cLabel={formatCapacitance(cUf * 1e-6)}
              dutyCyclePercent={res.dutyCyclePercent}
              freqLabel={formatFrequency(res.frequencyHz)}
            />
          ),
        };
      }
      case 'opamp': {
        const topology = spec.topology === 'inverting' ? 'inverting' : 'noninverting';
        const rIn = spec.rInOhms ?? 10000;
        const rF = spec.rFeedbackOhms ?? 47000;
        const vIn = spec.vInVolts ?? 1;
        const vSupply = spec.vSupplyVolts ?? 12;
        const res = calculateOpAmp({
          topology,
          rInOhms: rIn,
          rFeedbackOhms: rF,
          vInVolts: vIn,
          vSupplyVolts: vSupply,
        });
        return {
          badge: 'Op-Amp',
          metrics: [
            `Av = ${res.voltageGain.toFixed(2)}× (${res.gainDb.toFixed(1)} dB)`,
            `Vout = ${res.vOutClamped.toFixed(2)} V`,
            `Zin: ${res.inputImpedanceLabel}`,
          ],
          visual: (
            <OpAmpVisual
              topology={topology}
              rInLabel={formatResistance(rIn)}
              rFLabel={formatResistance(rF)}
              gain={res.voltageGain}
              vSupply={vSupply}
            />
          ),
        };
      }
      case 'rlc': {
        const lMh = spec.inductanceMh ?? 10;
        const cNf = spec.capacitanceNf ?? 100;
        const r = spec.resistanceOhms ?? 100;
        const res = calculateRlcResonance({
          inductanceHenries: lMh * 1e-3,
          capacitanceFarads: cNf * 1e-9,
          resistanceOhms: r,
        });
        return {
          badge: 'RLC Rezonancija',
          metrics: [
            `f₀ = ${formatFrequency(res.resonantHz)}`,
            `Q = ${res.qFactor.toFixed(2)}`,
            `BW = ${formatFrequency(res.bandwidthHz)}`,
          ],
          visual: null,
        };
      }
      case 'divider': {
        const vIn = spec.vInVolts ?? 12;
        const r1 = spec.r1Ohms ?? 10000;
        const r2 = spec.r2Ohms ?? 4700;
        const load = spec.loadOhms ?? 100000;
        const res = calculateVoltageDivider({
          vInVolts: vIn,
          r1Ohms: r1,
          r2Ohms: r2,
          loadOhms: load,
        });
        return {
          badge: 'Naponsko djelilo',
          metrics: [
            `Vout = ${res.vOutLoaded.toFixed(2)} V (prazno ${res.vOutUnloaded.toFixed(2)} V)`,
            `I = ${res.currentMa.toFixed(2)} mA`,
            `Preporuka: ${res.recommendedWattage}`,
          ],
          visual: null,
        };
      }
      case 'crossover': {
        const z = spec.impedanceOhms ?? 8;
        const hz = spec.crossoverHz ?? 2500;
        const order = spec.order ?? 2;
        const res = calculateCrossover({
          impedanceOhms: z,
          crossoverHz: hz,
          order,
        });
        return {
          badge: `Skretnica ${order}. reda`,
          metrics: [
            `fc = ${hz} Hz @ ${z} Ω`,
            `L = ${res.inductorLabel}`,
            `C = ${res.capacitorLabel}`,
          ],
          visual: null,
        };
      }
      case 'ac_power': {
        const res = calculateAcPower({
          voltageRms: spec.voltageRms ?? 230,
          currentRms: spec.currentRms ?? 10,
          powerFactor: spec.powerFactor ?? 0.92,
          phases: spec.phases ?? 1,
          cableLengthM: spec.cableLengthM ?? 15,
          cableAreaMm2: spec.cableAreaMm2 ?? 2.5,
        });
        return {
          badge: 'Elektrotehnika AC',
          metrics: [
            `P = ${res.activeWatts.toFixed(0)} W · S = ${res.apparentVa.toFixed(0)} VA`,
            `ΔU = ${res.voltageDropVolts.toFixed(2)} V (${res.voltageDropPercent.toFixed(2)}%)`,
            `Preporučeni presjek: ${res.recommendedAreaMm2} mm²`,
          ],
          visual: null,
        };
      }
      case 'thermal': {
        const res = calculateThermalHeatsink({
          powerWatts: spec.powerWatts ?? 8,
          ambientTempC: spec.ambientTempC ?? 30,
          maxJunctionTempC: spec.maxJunctionTempC ?? 105,
          rJcCPerW: spec.rJcCPerW ?? 2.5,
          rCsCPerW: spec.rCsCPerW ?? 0.8,
        });
        return {
          badge: 'Termalna fizika',
          metrics: [
            `RθSA max = ${res.maxHeatsinkRsaCPerW.toFixed(2)} °C/W`,
            `RθJA ukupno ≤ ${res.maxTotalRthCPerW.toFixed(2)} °C/W`,
            res.needsHeatsink ? 'Potreban hladnjak' : 'Bez dodatnog hladnjaka',
          ],
          visual: null,
        };
      }
      case 'em_wave': {
        const res = calculatePhysicsEmWave({
          frequencyHz: (spec.frequencyMhz ?? 100) * 1e6,
          permittivityEr: spec.permittivityEr ?? 4.3,
        });
        return {
          badge: 'EM & Skin-efekt',
          metrics: [
            `λ(medij) = ${res.wavelengthMediumM.toFixed(3)} m`,
            `λ/4 kritično = ${res.quarterWaveCriticalMm.toFixed(1)} mm`,
            `δ(Cu) = ${res.copperSkinDepthUm.toFixed(2)} µm`,
          ],
          visual: null,
        };
      }
      case 'adc_dac': {
        const res = calculateAdcDacQuantization({
          bits: spec.bits ?? 12,
          vRefVolts: spec.vRefVolts ?? 3.3,
          sampleRateHz: spec.sampleRateHz ?? 48000,
          channels: spec.channels ?? 2,
        });
        return {
          badge: 'ADC / DAC & Nyquist',
          metrics: [
            `1 LSB = ${(res.lsbVolts * 1000).toFixed(3)} mV`,
            `SNR = ${res.theoreticalSnrDb.toFixed(1)} dB`,
            `Nyquist = ${formatFrequency(res.nyquistHz)}`,
          ],
          visual: null,
        };
      }
      case 'pwm_timer': {
        const res = calculateTimerPwm({
          clockHz: (spec.clockMhz ?? 72) * 1e6,
          prescaler: spec.prescaler ?? 1,
          arrTop: spec.arrTop ?? 1023,
        });
        return {
          badge: 'MCU PWM Timer',
          metrics: [
            `f_PWM = ${formatFrequency(res.pwmFreqHz)}`,
            `Rezolucija = ${res.resolutionBits.toFixed(2)} bita`,
            `Tick = ${formatFrequency(res.tickFreqHz)}`,
          ],
          visual: null,
        };
      }
    }
  }, [spec]);

  const handleDownloadPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportSchematicAsPdf(spec, content.metrics, cardRef.current);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      ref={cardRef}
      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 my-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
            {content.badge}
          </div>
          <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={exporting}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:border-blue-500 flex items-center gap-1 whitespace-nowrap"
          >
            <FileDown className="w-3 h-3" />
            <span>{exporting ? 'Pripremam...' : 'Preuzmi PDF'}</span>
          </button>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Povećaj
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
        {content.metrics.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>

      {!compact && content.visual}
    </div>
  );
};
