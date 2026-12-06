import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Cpu, MessageSquare, Search } from 'lucide-react';
import { ELECTRONICS_DOCS, type EngineeringDomain } from '../data/knowledgeBase';
import type { AssistantMode, KnowledgeNote, UnitsPreference } from '../types/assistant';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  calculate555Astable,
  calculateAcPower,
  calculateAdcDacQuantization,
  calculateCrossover,
  calculateLedResistor,
  calculateOpAmp,
  calculatePhysicsEmWave,
  calculateRcFilter,
  calculateRlcResonance,
  calculateThermalHeatsink,
  calculateTimerPwm,
  calculateVoltageDivider,
  findNearestSeriesResistor,
  formatCapacitance,
  formatFrequency,
  formatInductance,
  formatResistance,
  formatTimeSeconds,
} from '../utils/electronicsMath';
import {
  OpAmpVisual,
  RcFilterVisual,
  Timer555Visual,
} from './CircuitSchematics';

interface ElectronicsViewProps {
  unitsPreference: UnitsPreference;
  onSaveNote: (note: Omit<KnowledgeNote, 'id' | 'ownerId'>) => Promise<unknown>;
  onAskAssistant: (
    prompt: string,
    contextLabel: string,
    modeOverride?: AssistantMode
  ) => void;
}

type CalcTool =
  | 'rc'
  | 'rlc'
  | 'timer555'
  | 'opamp'
  | 'divider'
  | 'crossover'
  | 'ac_power'
  | 'thermal'
  | 'em_wave'
  | 'adc_dac'
  | 'pwm_timer';

const CALC_TOOLS: Array<{
  id: CalcTool;
  label: string;
  domainLabel: EngineeringDomain;
}> = [
  { id: 'rc', label: 'RC Filtar & Bode', domainLabel: 'Elektronika' },
  { id: 'rlc', label: 'RLC Rezonancija', domainLabel: 'Elektronika' },
  { id: 'timer555', label: '555 Tajmer & LFO', domainLabel: 'Elektronika' },
  { id: 'opamp', label: 'Op-Amp Pojačalo', domainLabel: 'Elektronika' },
  { id: 'divider', label: 'Djelilo & LED', domainLabel: 'Elektronika' },
  { id: 'crossover', label: 'Audio Skretnica', domainLabel: 'Elektronika' },
  { id: 'ac_power', label: 'AC Snaga & Vodiči', domainLabel: 'Elektrotehnika' },
  { id: 'thermal', label: 'Termalni hladnjak', domainLabel: 'Fizika' },
  { id: 'em_wave', label: 'EM Val & Skin-efekt', domainLabel: 'Fizika' },
  { id: 'adc_dac', label: 'ADC/DAC & Nyquist', domainLabel: 'Računarstvo' },
  { id: 'pwm_timer', label: 'MCU PWM Tajmer', domainLabel: 'Računarstvo' },
];

function mapDomainToNoteDomain(domain: EngineeringDomain): KnowledgeNote['domain'] {
  switch (domain) {
    case 'Elektrotehnika':
      return 'electrical';
    case 'Fizika':
      return 'physics';
    case 'Računarstvo':
      return 'cs';
    default:
      return 'electronics';
  }
}

function mapDomainToAssistantMode(domain: EngineeringDomain): AssistantMode {
  switch (domain) {
    case 'Fizika':
      return 'physics';
    case 'Računarstvo':
      return 'cs';
    default:
      return 'electronics';
  }
}

export const ElectronicsView: React.FC<ElectronicsViewProps> = ({
  unitsPreference,
  onSaveNote,
  onAskAssistant,
}) => {
  const [sectionTab, setSectionTab] = useState<'calc' | 'docs'>('calc');
  const [activeTool, setActiveTool] = useState<CalcTool>('rc');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // RC Filter state
  const [rcType, setRcType] = useState<'lowpass' | 'highpass'>('lowpass');
  const [rcResistance, setRcResistance] = useState(10000);
  const [rcCapNf, setRcCapNf] = useState(10);

  // RLC state
  const [rlcInductanceMh, setRlcInductanceMh] = useState(10);
  const [rlcCapNf, setRlcCapNf] = useState(100);
  const [rlcResistance, setRlcResistance] = useState(100);

  // 555 Timer state
  const [t555R1, setT555R1] = useState(1000);
  const [t555R2, setT555R2] = useState(10000);
  const [t555CapUf, setT555CapUf] = useState(10);

  // Op-Amp state
  const [opTopology, setOpTopology] = useState<'inverting' | 'noninverting'>('noninverting');
  const [opRIn, setOpRIn] = useState(10000);
  const [opRF, setOpRF] = useState(47000);
  const [opVIn, setOpVIn] = useState(1.0);
  const [opVSupply, setOpVSupply] = useState(12);

  // Divider + LED state
  const [divVIn, setDivVIn] = useState(12);
  const [divR1, setDivR1] = useState(10000);
  const [divR2, setDivR2] = useState(4700);
  const [divLoad, setDivLoad] = useState(100000);
  const [ledVf, setLedVf] = useState(2.1);
  const [ledMa, setLedMa] = useState(15);

  // Crossover state
  const [xoverZ, setXoverZ] = useState(8);
  const [xoverHz, setXoverHz] = useState(2500);
  const [xoverOrder, setXoverOrder] = useState<1 | 2>(2);

  // AC Power & Cable state (Elektrotehnika)
  const [acPhases, setAcPhases] = useState<1 | 3>(1);
  const [acVoltage, setAcVoltage] = useState(230);
  const [acCurrent, setAcCurrent] = useState(10);
  const [acPf, setAcPf] = useState(0.92);
  const [acLengthM, setAcLengthM] = useState(15);
  const [acAreaMm2, setAcAreaMm2] = useState(2.5);

  // Thermal Physics state (Fizika)
  const [thPowerW, setThPowerW] = useState(8);
  const [thAmbientC, setThAmbientC] = useState(30);
  const [thMaxTjC, setThMaxTjC] = useState(110);
  const [thRjc, setThRjc] = useState(2.5);
  const [thRcs, setThRcs] = useState(0.8);

  // EM Wave & Skin Depth state (Fizika)
  const [emFreqMhz, setEmFreqMhz] = useState(100);
  const [emPermittivity, setEmPermittivity] = useState(4.3);

  // ADC/DAC Quantization & DSP state (Računarstvo)
  const [adcBits, setAdcBits] = useState(12);
  const [adcVref, setAdcVref] = useState(3.3);
  const [adcFsHz, setAdcFsHz] = useState(48000);
  const [adcChannels, setAdcChannels] = useState(2);

  // MCU Timer PWM state (Računarstvo)
  const [pwmClkMhz, setPwmClkMhz] = useState(72);
  const [pwmPsc, setPwmPsc] = useState(1);
  const [pwmArr, setPwmArr] = useState(1023);

  // Docs search/filter
  const [docSearch, setDocSearch] = useState('');
  const [docDomain, setDocDomain] = useState<'Sve' | EngineeringDomain>('Sve');

  const series = unitsPreference === 'metric_e96' ? 'E96' : 'E24';

  const rcResult = useMemo(
    () =>
      calculateRcFilter({
        resistanceOhms: rcResistance,
        capacitanceFarads: rcCapNf * 1e-9,
        type: rcType,
      }),
    [rcResistance, rcCapNf, rcType]
  );

  const rlcResult = useMemo(
    () =>
      calculateRlcResonance({
        inductanceHenries: rlcInductanceMh * 1e-3,
        capacitanceFarads: rlcCapNf * 1e-9,
        resistanceOhms: rlcResistance,
      }),
    [rlcInductanceMh, rlcCapNf, rlcResistance]
  );

  const timerResult = useMemo(
    () =>
      calculate555Astable({
        r1Ohms: t555R1,
        r2Ohms: t555R2,
        capacitanceFarads: t555CapUf * 1e-6,
      }),
    [t555R1, t555R2, t555CapUf]
  );

  const opResult = useMemo(
    () =>
      calculateOpAmp({
        topology: opTopology,
        rInOhms: opRIn,
        rFeedbackOhms: opRF,
        vInVolts: opVIn,
        vSupplyVolts: opVSupply,
      }),
    [opTopology, opRIn, opRF, opVIn, opVSupply]
  );

  const divResult = useMemo(
    () =>
      calculateVoltageDivider({
        vInVolts: divVIn,
        r1Ohms: divR1,
        r2Ohms: divR2,
        loadOhms: divLoad,
      }),
    [divVIn, divR1, divR2, divLoad]
  );

  const ledResult = useMemo(
    () =>
      calculateLedResistor({
        vSupplyVolts: divVIn,
        vForwardVolts: ledVf,
        targetCurrentMa: ledMa,
        series,
      }),
    [divVIn, ledVf, ledMa, series]
  );

  const xoverResult = useMemo(
    () =>
      calculateCrossover({
        impedanceOhms: xoverZ,
        crossoverHz: xoverHz,
        order: xoverOrder,
      }),
    [xoverZ, xoverHz, xoverOrder]
  );

  const acResult = useMemo(
    () =>
      calculateAcPower({
        voltageRms: acVoltage,
        currentRms: acCurrent,
        powerFactor: acPf,
        phases: acPhases,
        cableLengthM: acLengthM,
        cableAreaMm2: acAreaMm2,
      }),
    [acVoltage, acCurrent, acPf, acPhases, acLengthM, acAreaMm2]
  );

  const thermalResult = useMemo(
    () =>
      calculateThermalHeatsink({
        powerWatts: thPowerW,
        ambientTempC: thAmbientC,
        maxJunctionTempC: thMaxTjC,
        rJcCPerW: thRjc,
        rCsCPerW: thRcs,
      }),
    [thPowerW, thAmbientC, thMaxTjC, thRjc, thRcs]
  );

  const emResult = useMemo(
    () =>
      calculatePhysicsEmWave({
        frequencyHz: emFreqMhz * 1e6,
        permittivityEr: emPermittivity,
      }),
    [emFreqMhz, emPermittivity]
  );

  const adcResult = useMemo(
    () =>
      calculateAdcDacQuantization({
        bits: adcBits,
        vRefVolts: adcVref,
        sampleRateHz: adcFsHz,
        channels: adcChannels,
      }),
    [adcBits, adcVref, adcFsHz, adcChannels]
  );

  const pwmResult = useMemo(
    () =>
      calculateTimerPwm({
        clockHz: pwmClkMhz * 1e6,
        prescaler: pwmPsc,
        arrTop: pwmArr,
      }),
    [pwmClkMhz, pwmPsc, pwmArr]
  );

  const rcMatch = useMemo(
    () => findNearestSeriesResistor(rcResistance, series),
    [rcResistance, series]
  );

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return ELECTRONICS_DOCS.filter((doc) => {
      if (docDomain !== 'Sve' && doc.domain !== docDomain) return false;
      if (
        q &&
        !doc.title.toLowerCase().includes(q) &&
        !doc.summary.toLowerCase().includes(q) &&
        !doc.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [docSearch, docDomain]);

  const currentSummaryForSave = (): {
    title: string;
    summary: string;
    specLine: string;
    noteDomain: KnowledgeNote['domain'];
    assistantMode: AssistantMode;
  } => {
    switch (activeTool) {
      case 'rc':
        return {
          title: `RC ${rcType === 'lowpass' ? 'Niskopropusni' : 'Visokopropusni'} filtar`,
          summary: `Granična frekvencija fc = ${formatFrequency(rcResult.cutoffHz)}, vremenska konstanta τ = ${formatTimeSeconds(rcResult.tauSeconds)}. Najbliži ${series} otpornik: ${rcMatch.formatted}.`,
          specLine: `R=${formatResistance(rcResistance)} · C=${rcCapNf} nF · fc=${formatFrequency(rcResult.cutoffHz)}`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'rlc':
        return {
          title: 'Serijski RLC rezonantni krug',
          summary: `Rezonantna frekvencija f0 = ${formatFrequency(rlcResult.resonantHz)}, Q faktor = ${rlcResult.qFactor.toFixed(2)}, širina pojasa = ${formatFrequency(rlcResult.bandwidthHz)}.`,
          specLine: `L=${rlcInductanceMh} mH · C=${rlcCapNf} nF · R=${rlcResistance} Ω · f0=${formatFrequency(rlcResult.resonantHz)}`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'timer555':
        return {
          title: 'NE555 Astabilni oscilator',
          summary: `Frekvencija ${formatFrequency(timerResult.frequencyHz)}, Duty Cycle ${timerResult.dutyCyclePercent.toFixed(1)}%, T_high = ${formatTimeSeconds(timerResult.highTimeSeconds)}.`,
          specLine: `R1=${formatResistance(t555R1)} · R2=${formatResistance(t555R2)} · C=${t555CapUf} µF · f=${formatFrequency(timerResult.frequencyHz)}`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'opamp':
        return {
          title: `Op-Amp (${opTopology === 'inverting' ? 'Invertirajuće' : 'Neinvertirajuće'})`,
          summary: `Pojačanje Av = ${opResult.voltageGain.toFixed(2)}× (${opResult.gainDb.toFixed(1)} dB), Vout = ${opResult.vOutClamped.toFixed(2)} V uz ±${opVSupply} V napajanje.`,
          specLine: `Rin=${formatResistance(opRIn)} · Rf=${formatResistance(opRF)} · Av=${opResult.voltageGain.toFixed(2)}×`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'divider':
        return {
          title: 'Naponsko djelilo i LED otpornik',
          summary: `Vout bez opterećenja = ${divResult.vOutUnloaded.toFixed(2)} V, s opterećenjem = ${divResult.vOutLoaded.toFixed(2)} V (${divResult.recommendedWattage}). LED otpornik: ${ledResult.nearestResistor.formatted}.`,
          specLine: `Vin=${divVIn} V · R1=${formatResistance(divR1)} · R2=${formatResistance(divR2)} · Vout=${divResult.vOutLoaded.toFixed(2)} V`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'crossover':
        return {
          title: `Pasivna audio skretnica (${xoverOrder}. red)`,
          summary: `Rezna frekvencija ${xoverHz} Hz za ${xoverZ} Ω zvučnik: L = ${xoverResult.inductorLabel}, C = ${xoverResult.capacitorLabel}.`,
          specLine: `Z=${xoverZ} Ω · fc=${xoverHz} Hz · L=${xoverResult.inductorLabel} · C=${xoverResult.capacitorLabel}`,
          noteDomain: 'electronics',
          assistantMode: 'electronics',
        };
      case 'ac_power':
        return {
          title: `AC snaga i vodič (${acPhases === 3 ? '3-fazno' : '1-fazno'})`,
          summary: `Radna snaga P = ${acResult.activeWatts.toFixed(0)} W, prividna S = ${acResult.apparentVa.toFixed(0)} VA, pad napona ${acResult.voltageDropVolts.toFixed(2)} V (${acResult.voltageDropPercent.toFixed(2)}%). Preporučeni presjek: ${acResult.recommendedAreaMm2} mm².`,
          specLine: `${acVoltage} V · ${acCurrent} A · cosφ=${acPf} · A=${acAreaMm2} mm²`,
          noteDomain: 'electrical',
          assistantMode: 'electronics',
        };
      case 'thermal':
        return {
          title: 'Termalni proračun hladnjaka (Tj)',
          summary: `Za P = ${thPowerW} W i ciljnu T_J = ${thMaxTjC} °C (okolina ${thAmbientC} °C), maksimalni ukupni termički otpor iznosi ${thermalResult.maxTotalRthCPerW.toFixed(2)} °C/W, a hladnjak mora imati R_θSA ≤ ${thermalResult.maxHeatsinkRsaCPerW.toFixed(2)} °C/W.`,
          specLine: `P=${thPowerW} W · ΔT=${thMaxTjC - thAmbientC}°C · RθSA≤${thermalResult.maxHeatsinkRsaCPerW.toFixed(2)} °C/W`,
          noteDomain: 'physics',
          assistantMode: 'physics',
        };
      case 'em_wave':
        return {
          title: 'EM valna duljina i skin-efekt na PCB-u',
          summary: `Na ${emFreqMhz} MHz (εr=${emPermittivity}), valna duljina u mediju je ${emResult.wavelengthMediumM.toFixed(3)} m, četvrtvalna kritična duljina voda λ/4 = ${emResult.quarterWaveCriticalMm.toFixed(1)} mm, a skin-dubina bakra iznosi ${emResult.copperSkinDepthUm.toFixed(2)} µm.`,
          specLine: `f=${emFreqMhz} MHz · εr=${emPermittivity} · λ/4=${emResult.quarterWaveCriticalMm.toFixed(1)} mm · δ=${emResult.copperSkinDepthUm.toFixed(2)} µm`,
          noteDomain: 'physics',
          assistantMode: 'physics',
        };
      case 'adc_dac':
        return {
          title: `${adcBits}-bit ADC/DAC kvantizacija i Nyquist`,
          summary: `${adcResult.levels.toLocaleString('hr-HR')} razina, 1 LSB = ${(adcResult.lsbVolts * 1000).toFixed(3)} mV, teoretski SNR = ${adcResult.theoreticalSnrDb.toFixed(1)} dB, Nyquist granica ${formatFrequency(adcResult.nyquistHz)}, bitrate ${(adcResult.bitrateBps / 1000).toFixed(1)} kbps.`,
          specLine: `${adcBits} bita · Vref=${adcVref} V · fs=${formatFrequency(adcFsHz)} · SNR=${adcResult.theoreticalSnrDb.toFixed(1)} dB`,
          noteDomain: 'cs',
          assistantMode: 'cs',
        };
      case 'pwm_timer':
        return {
          title: 'MCU Hardverski Timer PWM proračun',
          summary: `Pri taktu ${pwmClkMhz} MHz, PSC=${pwmPsc} i ARR=${pwmArr}, takt brojača je ${formatFrequency(pwmResult.tickFreqHz)}, PWM frekvencija ${formatFrequency(pwmResult.pwmFreqHz)}, razlučivost ${pwmResult.resolutionBits.toFixed(2)} bita.`,
          specLine: `CLK=${pwmClkMhz} MHz · PSC=${pwmPsc} · ARR=${pwmArr} · fPWM=${formatFrequency(pwmResult.pwmFreqHz)}`,
          noteDomain: 'cs',
          assistantMode: 'cs',
        };
    }
  };

  const handleSaveCurrent = async () => {
    const payload = currentSummaryForSave();
    await onSaveNote({
      domain: payload.noteDomain,
      title: payload.title,
      summary: payload.summary,
      specLine: payload.specLine,
    });
    setSavedFeedback(`Spremljeno u bilješke: ${payload.title}`);
    setTimeout(() => setSavedFeedback(null), 3500);
  };

  const handleAskWithCurrent = () => {
    const payload = currentSummaryForSave();
    onAskAssistant(
      `Analiziraj ovaj moj proračun (${payload.title}): ${payload.specLine}. ${payload.summary} Provjeri ima li praktičnih ograničenja u stvarnoj izradi i preporuči konkretne parametre ili komponente.`,
      `${payload.title} (${payload.specLine})`,
      payload.assistantMode
    );
  };

  return (
    <div className="space-y-6">
      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg max-w-full">
          <button
            type="button"
            onClick={() => setSectionTab('calc')}
            className={`px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              sectionTab === 'calc'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Proračuni i sheme
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('docs')}
            className={`px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              sectionTab === 'docs'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Tehnička dokumentacija ({ELECTRONICS_DOCS.length})
          </button>
        </div>

        {savedFeedback && (
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {savedFeedback}
          </div>
        )}
      </div>

      {sectionTab === 'calc' ? (
        <div className="space-y-5">
          {/* Calculator Selector */}
          <div className="flex flex-wrap gap-2">
            {CALC_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTool === tool.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                }`}
              >
                <span>{tool.label}</span>
                <span
                  className={`text-[10px] font-mono ${
                    activeTool === tool.id
                      ? 'text-blue-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  · {tool.domainLabel === 'Elektronika' ? 'EL' : tool.domainLabel === 'Elektrotehnika' ? 'ET' : tool.domainLabel === 'Fizika' ? 'FIZ' : 'RAČ'}
                </span>
              </button>
            ))}
          </div>

          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-5">
            {/* Calculator Specific Inputs & Live Readouts */}
            {activeTool === 'rc' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Tip filtra
                    </label>
                    <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setRcType('lowpass')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                          rcType === 'lowpass'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Niskopropusni (LPF)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRcType('highpass')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                          rcType === 'highpass'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Visokopropusni (HPF)
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="rc-r" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Otpor R (Ω)
                    </label>
                    <input
                      id="rc-r"
                      type="number"
                      min={1}
                      max={10000000}
                      value={rcResistance}
                      onChange={(e) => setRcResistance(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="rc-c" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Kapacitet C (nF)
                    </label>
                    <input
                      id="rc-c"
                      type="number"
                      min={0.01}
                      step="0.1"
                      value={rcCapNf}
                      onChange={(e) => setRcCapNf(Math.max(0.01, Number(e.target.value) || 0.01))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Granična frekvencija (fc)</div>
                    <div data-testid="rc-cutoff-output" className="text-2xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {formatFrequency(rcResult.cutoffHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Vremenska konstanta (τ = R·C)</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                      {formatTimeSeconds(rcResult.tauSeconds)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Najbliži {series} otpornik</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                      {rcMatch.formatted}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Odstupanje: {rcMatch.errorPercent >= 0 ? '+' : ''}{rcMatch.errorPercent.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <RcFilterVisual
                  type={rcType}
                  rLabel={formatResistance(rcResistance)}
                  cLabel={formatCapacitance(rcCapNf * 1e-9)}
                  cutoffHz={rcResult.cutoffHz}
                  points={rcResult.points}
                />
              </>
            )}

            {activeTool === 'rlc' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="rlc-l" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Induktivitet L (mH)
                    </label>
                    <input
                      id="rlc-l"
                      type="number"
                      min={0.001}
                      step="0.1"
                      value={rlcInductanceMh}
                      onChange={(e) => setRlcInductanceMh(Math.max(0.001, Number(e.target.value) || 0.001))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="rlc-c" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Kapacitet C (nF)
                    </label>
                    <input
                      id="rlc-c"
                      type="number"
                      min={0.01}
                      step="1"
                      value={rlcCapNf}
                      onChange={(e) => setRlcCapNf(Math.max(0.01, Number(e.target.value) || 0.01))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="rlc-r" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Otpor R (Ω)
                    </label>
                    <input
                      id="rlc-r"
                      type="number"
                      min={0.1}
                      step="1"
                      value={rlcResistance}
                      onChange={(e) => setRlcResistance(Math.max(0.1, Number(e.target.value) || 0.1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Rezonantna f₀</div>
                    <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {formatFrequency(rlcResult.resonantHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Faktor dobrote (Q)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {rlcResult.qFactor.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Širina pojasa (-3 dB)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatFrequency(rlcResult.bandwidthHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Režim prigušenja</div>
                    <div className="text-sm font-medium mt-2">
                      {rlcResult.regime === 'underdamped'
                        ? 'Podprigušeno (oscilatorno)'
                        : rlcResult.regime === 'critically_damped'
                          ? 'Kritično prigušeno'
                          : 'Preprigušeno'}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'timer555' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="t555-r1" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Otpor R₁ (Ω)
                    </label>
                    <input
                      id="t555-r1"
                      type="number"
                      min={100}
                      value={t555R1}
                      onChange={(e) => setT555R1(Math.max(100, Number(e.target.value) || 100))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t555-r2" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Otpor R₂ (Ω)
                    </label>
                    <input
                      id="t555-r2"
                      type="number"
                      min={100}
                      value={t555R2}
                      onChange={(e) => setT555R2(Math.max(100, Number(e.target.value) || 100))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t555-c" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Kondenzator C (µF)
                    </label>
                    <input
                      id="t555-c"
                      type="number"
                      min={0.001}
                      step="0.1"
                      value={t555CapUf}
                      onChange={(e) => setT555CapUf(Math.max(0.001, Number(e.target.value) || 0.001))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Frekvencija</div>
                    <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {formatFrequency(timerResult.frequencyHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Duty Cycle</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {timerResult.dutyCyclePercent.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">T_high</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatTimeSeconds(timerResult.highTimeSeconds)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">T_low</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatTimeSeconds(timerResult.lowTimeSeconds)}
                    </div>
                  </div>
                </div>

                <Timer555Visual
                  r1Label={formatResistance(t555R1)}
                  r2Label={formatResistance(t555R2)}
                  cLabel={formatCapacitance(t555CapUf * 1e-6)}
                  dutyCyclePercent={timerResult.dutyCyclePercent}
                  freqLabel={formatFrequency(timerResult.frequencyHz)}
                />
              </>
            )}

            {activeTool === 'opamp' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Topologija
                    </label>
                    <select
                      value={opTopology}
                      onChange={(e) => setOpTopology(e.target.value as 'inverting' | 'noninverting')}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="noninverting">Neinvertirajuće</option>
                      <option value="inverting">Invertirajuće</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="op-rin" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {opTopology === 'inverting' ? 'R_in (Ω)' : 'R_g (Ω)'}
                    </label>
                    <input
                      id="op-rin"
                      type="number"
                      min={10}
                      value={opRIn}
                      onChange={(e) => setOpRIn(Math.max(10, Number(e.target.value) || 10))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-rf" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      R_f povratni (Ω)
                    </label>
                    <input
                      id="op-rf"
                      type="number"
                      min={0}
                      value={opRF}
                      onChange={(e) => setOpRF(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-vin" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Ulaz V_in (V)
                    </label>
                    <input
                      id="op-vin"
                      type="number"
                      step="0.1"
                      value={opVIn}
                      onChange={(e) => setOpVIn(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-vcc" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Šine ±Vcc (V)
                    </label>
                    <input
                      id="op-vcc"
                      type="number"
                      min={3}
                      max={30}
                      value={opVSupply}
                      onChange={(e) => setOpVSupply(Math.max(3, Number(e.target.value) || 3))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Naponsko pojačanje (Av)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {opResult.voltageGain.toFixed(2)}× ({opResult.gainDb.toFixed(1)} dB)
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Izlaz V_out</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {opResult.vOutClamped.toFixed(2)} V
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Ulazna impedancija</div>
                    <div className="text-sm font-mono mt-2">{opResult.inputImpedanceLabel}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Status zasićenja</div>
                    <div
                      className={`text-sm font-medium mt-2 ${
                        opResult.isClipping
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {opResult.isClipping
                        ? `Clipping! (Idealno ${opResult.vOutIdeal.toFixed(1)} V)`
                        : 'Linearno područje'}
                    </div>
                  </div>
                </div>

                <OpAmpVisual
                  topology={opTopology}
                  rInLabel={formatResistance(opRIn)}
                  rFLabel={formatResistance(opRF)}
                  gain={opResult.voltageGain}
                  vSupply={opVSupply}
                />
              </>
            )}

            {activeTool === 'divider' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="div-vin" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Napajanje V_in (V)
                    </label>
                    <input
                      id="div-vin"
                      type="number"
                      step="0.1"
                      min={0.5}
                      value={divVIn}
                      onChange={(e) => setDivVIn(Math.max(0.5, Number(e.target.value) || 0.5))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="div-r1" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Gornji R₁ (Ω)
                    </label>
                    <input
                      id="div-r1"
                      type="number"
                      min={1}
                      value={divR1}
                      onChange={(e) => setDivR1(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="div-r2" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Donji R₂ (Ω)
                    </label>
                    <input
                      id="div-r2"
                      type="number"
                      min={1}
                      value={divR2}
                      onChange={(e) => setDivR2(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="div-load" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Opterećenje R_load (Ω)
                    </label>
                    <input
                      id="div-load"
                      type="number"
                      min={10}
                      value={divLoad}
                      onChange={(e) => setDivLoad(Math.max(10, Number(e.target.value) || 10))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">V_out neopterećeno / opterećeno</div>
                    <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {divResult.vOutUnloaded.toFixed(2)} V / {divResult.vOutLoaded.toFixed(2)} V
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Struja i disipacija</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {divResult.currentMa.toFixed(2)} mA
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      P(R1)={divResult.powerR1Mw.toFixed(1)} mW · Preporuka: {divResult.recommendedWattage}
                    </div>
                  </div>
                  <div className="space-y-2 border-l-0 sm:border-l sm:pl-4 border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      LED otpornik za V_in = {divVIn} V
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="led-vf" className="block text-[11px] text-slate-500">Vf (V)</label>
                        <input
                          id="led-vf"
                          type="number"
                          step="0.1"
                          value={ledVf}
                          onChange={(e) => setLedVf(Number(e.target.value) || 1.8)}
                          className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="led-ma" className="block text-[11px] text-slate-500">I (mA)</label>
                        <input
                          id="led-ma"
                          type="number"
                          min={1}
                          value={ledMa}
                          onChange={(e) => setLedMa(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div className="text-xs font-mono text-slate-900 dark:text-slate-100">
                      {ledResult.validSupply
                        ? `${series}: ${ledResult.nearestResistor.formatted} (${ledResult.actualCurrentMa.toFixed(1)} mA, ${ledResult.powerMw.toFixed(0)} mW)`
                        : 'Napon napajanja mora biti veći od Vf.'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTool === 'crossover' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="xover-z" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Impedancija zvučnika Z (Ω)
                    </label>
                    <input
                      id="xover-z"
                      type="number"
                      min={2}
                      max={32}
                      value={xoverZ}
                      onChange={(e) => setXoverZ(Math.max(2, Number(e.target.value) || 4))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="xover-hz" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Rezna frekvencija (Hz)
                    </label>
                    <input
                      id="xover-hz"
                      type="number"
                      min={50}
                      max={15000}
                      step="50"
                      value={xoverHz}
                      onChange={(e) => setXoverHz(Math.max(50, Number(e.target.value) || 1000))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="xover-order" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Nagib skretnice
                    </label>
                    <select
                      id="xover-order"
                      value={xoverOrder}
                      onChange={(e) => setXoverOrder(Number(e.target.value) as 1 | 2)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value={1}>1. red (6 dB/okt)</option>
                      <option value={2}>2. red Linkwitz-Riley (12 dB/okt)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Zavojnica (L)</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {xoverResult.inductorLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Kondenzator (C)</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                      {xoverResult.capacitorLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Napomena o fazi</div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 mt-2">
                      {xoverResult.topologyNote}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'ac_power' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label htmlFor="ac-phases" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Sustav
                    </label>
                    <select
                      id="ac-phases"
                      value={acPhases}
                      onChange={(e) => {
                        const p = Number(e.target.value) as 1 | 3;
                        setAcPhases(p);
                        setAcVoltage(p === 3 ? 400 : 230);
                      }}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value={1}>1-fazni (230 V)</option>
                      <option value={3}>3-fazni (400 V)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ac-v" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Napon U_rms (V)
                    </label>
                    <input
                      id="ac-v"
                      type="number"
                      min={1}
                      value={acVoltage}
                      onChange={(e) => setAcVoltage(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-i" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Struja I_rms (A)
                    </label>
                    <input
                      id="ac-i"
                      type="number"
                      min={0.1}
                      step="0.5"
                      value={acCurrent}
                      onChange={(e) => setAcCurrent(Math.max(0.1, Number(e.target.value) || 0.1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-pf" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Faktor snage (cos φ)
                    </label>
                    <input
                      id="ac-pf"
                      type="number"
                      min={0.1}
                      max={1}
                      step="0.01"
                      value={acPf}
                      onChange={(e) => setAcPf(Math.max(0.1, Math.min(1, Number(e.target.value) || 0.9)))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-len" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Duljina kabela (m)
                    </label>
                    <input
                      id="ac-len"
                      type="number"
                      min={1}
                      value={acLengthM}
                      onChange={(e) => setAcLengthM(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-area" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Presjek Cu (mm²)
                    </label>
                    <input
                      id="ac-area"
                      type="number"
                      min={0.5}
                      step="0.5"
                      value={acAreaMm2}
                      onChange={(e) => setAcAreaMm2(Math.max(0.5, Number(e.target.value) || 1.5))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Radna snaga (P)</div>
                    <div data-testid="ac-power-output" className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {acResult.activeWatts.toFixed(0)} W
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Prividna (S) / Jalova (Q)</div>
                    <div className="text-lg font-semibold font-mono tabular-nums mt-1">
                      {acResult.apparentVa.toFixed(0)} VA · {acResult.reactiveVar.toFixed(0)} var
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Pad napona (ΔU)</div>
                    <div className={`text-lg font-semibold font-mono tabular-nums mt-1 ${acResult.voltageDropPercent > 3 ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                      {acResult.voltageDropVolts.toFixed(2)} V ({acResult.voltageDropPercent.toFixed(2)}%)
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Min. IEC Cu presjek</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {acResult.recommendedAreaMm2} mm²
                    </div>
                    <div className="text-xs text-slate-500 font-mono">φ = {acResult.phaseAngleDeg.toFixed(1)}°</div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'thermal' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label htmlFor="th-p" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Disipacija P (W)
                    </label>
                    <input
                      id="th-p"
                      type="number"
                      min={0.1}
                      step="0.5"
                      value={thPowerW}
                      onChange={(e) => setThPowerW(Math.max(0.1, Number(e.target.value) || 0.1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="th-ta" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Okolina T_A (°C)
                    </label>
                    <input
                      id="th-ta"
                      type="number"
                      value={thAmbientC}
                      onChange={(e) => setThAmbientC(Number(e.target.value) || 25)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="th-tj" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Ciljna T_J (°C)
                    </label>
                    <input
                      id="th-tj"
                      type="number"
                      min={50}
                      max={175}
                      value={thMaxTjC}
                      onChange={(e) => setThMaxTjC(Math.max(50, Number(e.target.value) || 100))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="th-rjc" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      R_θJC (°C/W)
                    </label>
                    <input
                      id="th-rjc"
                      type="number"
                      min={0.1}
                      step="0.1"
                      value={thRjc}
                      onChange={(e) => setThRjc(Math.max(0.1, Number(e.target.value) || 0.1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="th-rcs" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Pasta R_θCS (°C/W)
                    </label>
                    <input
                      id="th-rcs"
                      type="number"
                      min={0.05}
                      step="0.1"
                      value={thRcs}
                      onChange={(e) => setThRcs(Math.max(0.05, Number(e.target.value) || 0.1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Maks. ukupni R_θJA</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {thermalResult.maxTotalRthCPerW.toFixed(2)} °C/W
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Traženi hladnjak (R_θSA ≤)</div>
                    <div
                      data-testid="thermal-rsa-output"
                      className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                        thermalResult.feasible
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {thermalResult.feasible
                        ? `${thermalResult.maxHeatsinkRsaCPerW.toFixed(2)} °C/W`
                        : 'Nedovoljno (T_J premašeno)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Preporuka hlađenja</div>
                    <div className="text-sm font-medium mt-2">
                      {!thermalResult.feasible
                        ? 'Smanji snagu ili koristi aktivno hlađenje / paralelan tranzistor.'
                        : thermalResult.needsHeatsink
                          ? 'Obavezan aluminijski hladnjak s termalnom pastom.'
                          : 'Golo TO-220 kućište je dovoljno u otvorenom zraku.'}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'em_wave' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="em-f" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Frekvencija signala (MHz)
                    </label>
                    <input
                      id="em-f"
                      type="number"
                      min={0.001}
                      step="1"
                      value={emFreqMhz}
                      onChange={(e) => setEmFreqMhz(Math.max(0.001, Number(e.target.value) || 0.001))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="em-er" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Relativna permitivnost ε_r (FR-4 ≈ 4.3, zrak = 1.0)
                    </label>
                    <input
                      id="em-er"
                      type="number"
                      min={1}
                      step="0.1"
                      value={emPermittivity}
                      onChange={(e) => setEmPermittivity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Valna duljina λ (medij)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {emResult.wavelengthMediumM >= 1
                        ? `${emResult.wavelengthMediumM.toFixed(3)} m`
                        : `${(emResult.wavelengthMediumM * 1000).toFixed(1)} mm`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Četvrtvalna duljina (λ/4)</div>
                    <div data-testid="em-quarterwave-output" className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {emResult.quarterWaveCriticalMm.toFixed(1)} mm
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Skin-dubina bakra (δ)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {emResult.copperSkinDepthUm.toFixed(2)} µm
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Energija fotona (E = h·f)</div>
                    <div className="text-base font-semibold font-mono tabular-nums mt-2">
                      {emResult.photonEnergyEv.toExponential(2)} eV
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'adc_dac' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="adc-bits" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Rezolucija (bita)
                    </label>
                    <input
                      id="adc-bits"
                      type="number"
                      min={4}
                      max={32}
                      value={adcBits}
                      onChange={(e) => setAdcBits(Math.max(4, Math.min(32, Number(e.target.value) || 12)))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="adc-vref" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Referentni napon V_ref (V)
                    </label>
                    <input
                      id="adc-vref"
                      type="number"
                      min={0.5}
                      step="0.1"
                      value={adcVref}
                      onChange={(e) => setAdcVref(Math.max(0.5, Number(e.target.value) || 3.3))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="adc-fs" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Frekvencija uzorkovanja f_s (Hz)
                    </label>
                    <input
                      id="adc-fs"
                      type="number"
                      min={100}
                      step="1000"
                      value={adcFsHz}
                      onChange={(e) => setAdcFsHz(Math.max(100, Number(e.target.value) || 48000))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="adc-ch" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Broj kanala
                    </label>
                    <input
                      id="adc-ch"
                      type="number"
                      min={1}
                      max={32}
                      value={adcChannels}
                      onChange={(e) => setAdcChannels(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">1 LSB korak ({adcResult.levels.toLocaleString('hr-HR')} razina)</div>
                    <div data-testid="adc-lsb-output" className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {adcResult.lsbVolts >= 1e-3
                        ? `${(adcResult.lsbVolts * 1000).toFixed(3)} mV`
                        : `${(adcResult.lsbVolts * 1e6).toFixed(2)} µV`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Teoretski SNR</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {adcResult.theoreticalSnrDb.toFixed(1)} dB
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Nyquist granica (f_s/2)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatFrequency(adcResult.nyquistHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Protok podataka (PCM)</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {adcResult.bitrateBps >= 1_000_000
                        ? `${(adcResult.bitrateBps / 1_000_000).toFixed(3)} Mbps`
                        : `${(adcResult.bitrateBps / 1000).toFixed(1)} kbps`}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTool === 'pwm_timer' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="pwm-clk" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Takt tajmera f_CLK (MHz)
                    </label>
                    <input
                      id="pwm-clk"
                      type="number"
                      min={1}
                      max={600}
                      value={pwmClkMhz}
                      onChange={(e) => setPwmClkMhz(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pwm-psc" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Prescaler (PSC)
                    </label>
                    <input
                      id="pwm-psc"
                      type="number"
                      min={1}
                      max={65536}
                      value={pwmPsc}
                      onChange={(e) => setPwmPsc(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pwm-arr" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Period registar (ARR)
                    </label>
                    <input
                      id="pwm-arr"
                      type="number"
                      min={1}
                      max={65535}
                      value={pwmArr}
                      onChange={(e) => setPwmArr(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">PWM frekvencija</div>
                    <div data-testid="pwm-freq-output" className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                      {formatFrequency(pwmResult.pwmFreqHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Takt brojača</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatFrequency(pwmResult.tickFreqHz)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Period PWM-a</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {formatTimeSeconds(pwmResult.periodSeconds)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Efektivna rezolucija</div>
                    <div className="text-xl font-semibold font-mono tabular-nums mt-1">
                      {pwmResult.resolutionBits.toFixed(2)} bita
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => void handleSaveCurrent()}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <BookmarkPlus className="w-4 h-4" />
                Spremi proračun u bilješke
              </button>
              <button
                type="button"
                onClick={handleAskWithCurrent}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Provjeri sklop s asistentom
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Editorial Workbench Banner */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 bg-slate-900">
            {!imgFailed ? (
              <img
                src={resolveAssetUrl('/src/assets/images/electronics_lab_bench_1796580886902.jpg')}
                alt="Elektronički radni stol s PCB prototipom i osciloskopom"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
                <Cpu className="w-10 h-10 text-slate-500" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-5">
              <h2 className="text-lg font-semibold text-white">
                Tehnička dokumentacija: Elektronika, Elektrotehnika, Fizika i Računarstvo
              </h2>
              <p className="text-xs text-slate-200 max-w-2xl mt-1">
                Povezana pravila izrade komponenti: od fizike poluvodiča, termodinamike i elektromagnetizma, preko AC energetike i analognih shema do MCU/DSP algoritama.
              </p>
            </div>
          </div>

          {/* Search & Domain Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              {(
                ['Sve', 'Elektronika', 'Elektrotehnika', 'Fizika', 'Računarstvo'] as const
              ).map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setDocDomain(dom)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    docDomain === dom
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {dom}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="doc-search" className="sr-only">Pretraži dokumentaciju</label>
              <input
                id="doc-search"
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Pretraži dokumentaciju..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {doc.domain} · {doc.category} · {doc.formulaSummary}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {doc.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {doc.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {doc.keySpecs.map((spec) => (
                      <li key={spec}>{spec}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    {doc.schematicPreset && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool(doc.schematicPreset!);
                          setSectionTab('calc');
                        }}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Otvori kalkulator →
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onSaveNote({
                          domain: mapDomainToNoteDomain(doc.domain),
                          title: doc.title,
                          summary: doc.summary,
                          specLine: doc.formulaSummary,
                        });
                        setSavedFeedback(`Spremljeno: ${doc.title}`);
                        setTimeout(() => setSavedFeedback(null), 3000);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md hover:border-blue-500"
                    >
                      Spremi
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAssistant(
                          `Pojasni mi detaljnije temu "${doc.title}" (${doc.formulaSummary}) i kako je primijeniti na moj projekt izrade komponenti.`,
                          doc.title,
                          mapDomainToAssistantMode(doc.domain)
                        )
                      }
                      className="px-2.5 py-1.5 text-xs bg-slate-900 dark:bg-blue-600 text-white rounded-md"
                    >
                      Pitaj Siduris
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
