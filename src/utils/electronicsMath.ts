export const E24_MANTISSAS = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
] as const;

export const E96_MANTISSAS = [
  1.00, 1.02, 1.05, 1.07, 1.10, 1.13, 1.15, 1.18, 1.21, 1.24, 1.27, 1.30,
  1.33, 1.37, 1.40, 1.43, 1.47, 1.50, 1.54, 1.58, 1.62, 1.65, 1.69, 1.74,
  1.78, 1.82, 1.87, 1.91, 1.96, 2.00, 2.05, 2.10, 2.15, 2.21, 2.26, 2.32,
  2.37, 2.43, 2.49, 2.55, 2.61, 2.67, 2.74, 2.80, 2.87, 2.94, 3.01, 3.09,
  3.16, 3.24, 3.32, 3.40, 3.48, 3.57, 3.65, 3.74, 3.83, 3.92, 4.02, 4.12,
  4.22, 4.32, 4.42, 4.53, 4.64, 4.75, 4.87, 4.99, 5.11, 5.23, 5.36, 5.49,
  5.62, 5.76, 5.90, 6.04, 6.19, 6.34, 6.49, 6.65, 6.81, 6.98, 7.15, 7.32,
  7.50, 7.68, 7.87, 8.06, 8.25, 8.45, 8.66, 8.87, 9.09, 9.31, 9.53, 9.76,
] as const;

export interface StandardResistorMatch {
  exactOhms: number;
  standardOhms: number;
  formatted: string;
  errorPercent: number;
  series: 'E24' | 'E96';
}

export function findNearestSeriesResistor(
  targetOhms: number,
  series: 'E24' | 'E96' = 'E24'
): StandardResistorMatch {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0) {
    return {
      exactOhms: 0,
      standardOhms: 0,
      formatted: '0 Ω',
      errorPercent: 0,
      series,
    };
  }

  const mantissas = series === 'E96' ? E96_MANTISSAS : E24_MANTISSAS;
  const exponent = Math.floor(Math.log10(targetOhms));
  let bestOhms = mantissas[0] * Math.pow(10, exponent);
  let minDiff = Math.abs(bestOhms - targetOhms);

  for (let exp = exponent - 1; exp <= exponent + 1; exp += 1) {
    const scale = Math.pow(10, exp);
    for (const m of mantissas) {
      const candidate = Number((m * scale).toPrecision(4));
      const diff = Math.abs(candidate - targetOhms);
      if (diff < minDiff) {
        minDiff = diff;
        bestOhms = candidate;
      }
    }
  }

  const errorPercent = ((bestOhms - targetOhms) / targetOhms) * 100;
  return {
    exactOhms: targetOhms,
    standardOhms: bestOhms,
    formatted: formatResistance(bestOhms),
    errorPercent,
    series,
  };
}

export function formatResistance(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return '—';
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(2).replace(/\.00$/, '')} MΩ`;
  if (ohms >= 1_000) return `${(ohms / 1_000).toFixed(2).replace(/\.00$/, '')} kΩ`;
  return `${ohms.toFixed(2).replace(/\.00$/, '')} Ω`;
}

export function formatCapacitance(farads: number): string {
  if (!Number.isFinite(farads) || farads <= 0) return '—';
  if (farads >= 1e-3) return `${(farads * 1e3).toFixed(2).replace(/\.00$/, '')} mF`;
  if (farads >= 1e-6) return `${(farads * 1e6).toFixed(2).replace(/\.00$/, '')} µF`;
  if (farads >= 1e-9) return `${(farads * 1e9).toFixed(2).replace(/\.00$/, '')} nF`;
  return `${(farads * 1e12).toFixed(1).replace(/\.0$/, '')} pF`;
}

export function formatInductance(henries: number): string {
  if (!Number.isFinite(henries) || henries <= 0) return '—';
  if (henries >= 1) return `${henries.toFixed(2)} H`;
  if (henries >= 1e-3) return `${(henries * 1e3).toFixed(2)} mH`;
  return `${(henries * 1e6).toFixed(1)} µH`;
}

export function formatFrequency(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return '—';
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(3)} MHz`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(2)} kHz`;
  return `${hz.toFixed(2)} Hz`;
}

export function formatTimeSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds >= 1) return `${seconds.toFixed(3)} s`;
  if (seconds >= 1e-3) return `${(seconds * 1e3).toFixed(2)} ms`;
  return `${(seconds * 1e6).toFixed(1)} µs`;
}

export interface RcFilterInput {
  resistanceOhms: number;
  capacitanceFarads: number;
  type: 'lowpass' | 'highpass';
}

export interface BodePoint {
  freqHz: number;
  gainDb: number;
  phaseDeg: number;
}

export interface RcFilterResult {
  cutoffHz: number;
  tauSeconds: number;
  reactanceAtCutoffOhms: number;
  points: BodePoint[];
}

export function calculateRcFilter(input: RcFilterInput): RcFilterResult {
  const r = Math.max(1e-3, input.resistanceOhms);
  const c = Math.max(1e-15, input.capacitanceFarads);
  const tauSeconds = r * c;
  const cutoffHz = 1 / (2 * Math.PI * tauSeconds);
  const reactanceAtCutoffOhms = 1 / (2 * Math.PI * cutoffHz * c);

  const points: BodePoint[] = [];
  const startExp = Math.log10(cutoffHz) - 2;
  const endExp = Math.log10(cutoffHz) + 2;
  const steps = 24;

  for (let i = 0; i <= steps; i += 1) {
    const exp = startExp + ((endExp - startExp) * i) / steps;
    const freqHz = Math.pow(10, exp);
    const ratio = freqHz / cutoffHz;
    if (input.type === 'lowpass') {
      const mag = 1 / Math.sqrt(1 + ratio * ratio);
      const gainDb = 20 * Math.log10(mag);
      const phaseDeg = (-Math.atan(ratio) * 180) / Math.PI;
      points.push({ freqHz, gainDb, phaseDeg });
    } else {
      const mag = ratio / Math.sqrt(1 + ratio * ratio);
      const gainDb = 20 * Math.log10(mag);
      const phaseDeg = (Math.atan(1 / ratio) * 180) / Math.PI;
      points.push({ freqHz, gainDb, phaseDeg });
    }
  }

  return {
    cutoffHz,
    tauSeconds,
    reactanceAtCutoffOhms,
    points,
  };
}

export interface RlcResonanceInput {
  inductanceHenries: number;
  capacitanceFarads: number;
  resistanceOhms: number;
}

export interface RlcResonanceResult {
  resonantHz: number;
  qFactor: number;
  bandwidthHz: number;
  dampingRatio: number;
  regime: 'underdamped' | 'critically_damped' | 'overdamped';
}

export function calculateRlcResonance(input: RlcResonanceInput): RlcResonanceResult {
  const l = Math.max(1e-12, input.inductanceHenries);
  const c = Math.max(1e-15, input.capacitanceFarads);
  const r = Math.max(1e-3, input.resistanceOhms);

  const resonantHz = 1 / (2 * Math.PI * Math.sqrt(l * c));
  const characteristicZ = Math.sqrt(l / c);
  const qFactor = characteristicZ / r;
  const dampingRatio = 1 / (2 * qFactor);
  const bandwidthHz = resonantHz / qFactor;

  let regime: RlcResonanceResult['regime'] = 'underdamped';
  if (Math.abs(dampingRatio - 1) < 0.02) {
    regime = 'critically_damped';
  } else if (dampingRatio > 1) {
    regime = 'overdamped';
  }

  return {
    resonantHz,
    qFactor,
    bandwidthHz,
    dampingRatio,
    regime,
  };
}

export interface Timer555Input {
  r1Ohms: number;
  r2Ohms: number;
  capacitanceFarads: number;
}

export interface Timer555Result {
  frequencyHz: number;
  periodSeconds: number;
  highTimeSeconds: number;
  lowTimeSeconds: number;
  dutyCyclePercent: number;
}

export function calculate555Astable(input: Timer555Input): Timer555Result {
  const r1 = Math.max(10, input.r1Ohms);
  const r2 = Math.max(10, input.r2Ohms);
  const c = Math.max(1e-12, input.capacitanceFarads);

  const highTimeSeconds = 0.693 * (r1 + r2) * c;
  const lowTimeSeconds = 0.693 * r2 * c;
  const periodSeconds = highTimeSeconds + lowTimeSeconds;
  const frequencyHz = 1 / periodSeconds;
  const dutyCyclePercent = (highTimeSeconds / periodSeconds) * 100;

  return {
    frequencyHz,
    periodSeconds,
    highTimeSeconds,
    lowTimeSeconds,
    dutyCyclePercent,
  };
}

export interface OpAmpInput {
  topology: 'inverting' | 'noninverting';
  rInOhms: number;
  rFeedbackOhms: number;
  vInVolts: number;
  vSupplyVolts: number;
}

export interface OpAmpResult {
  voltageGain: number;
  gainDb: number;
  vOutIdeal: number;
  vOutClamped: number;
  isClipping: boolean;
  inputImpedanceLabel: string;
}

export function calculateOpAmp(input: OpAmpInput): OpAmpResult {
  const rIn = Math.max(1, input.rInOhms);
  const rF = Math.max(0, input.rFeedbackOhms);
  const vSupply = Math.max(1, Math.abs(input.vSupplyVolts));

  const voltageGain =
    input.topology === 'inverting' ? -(rF / rIn) : 1 + rF / rIn;
  const absGain = Math.max(1e-6, Math.abs(voltageGain));
  const gainDb = 20 * Math.log10(absGain);
  const vOutIdeal = input.vInVolts * voltageGain;
  const maxSwing = Math.max(0.5, vSupply - 1.2);
  const isClipping = Math.abs(vOutIdeal) > maxSwing;
  const vOutClamped = Math.max(-maxSwing, Math.min(maxSwing, vOutIdeal));

  return {
    voltageGain,
    gainDb,
    vOutIdeal,
    vOutClamped,
    isClipping,
    inputImpedanceLabel:
      input.topology === 'inverting' ? formatResistance(rIn) : '> 10 MΩ (JFET/CMOS)',
  };
}

export interface VoltageDividerInput {
  vInVolts: number;
  r1Ohms: number;
  r2Ohms: number;
  loadOhms?: number;
}

export interface VoltageDividerResult {
  vOutUnloaded: number;
  vOutLoaded: number;
  currentMa: number;
  powerR1Mw: number;
  powerR2Mw: number;
  recommendedWattage: string;
}

export function calculateVoltageDivider(
  input: VoltageDividerInput
): VoltageDividerResult {
  const r1 = Math.max(1, input.r1Ohms);
  const r2 = Math.max(1, input.r2Ohms);
  const rLoad = input.loadOhms && input.loadOhms > 0 ? input.loadOhms : Infinity;

  const vOutUnloaded = input.vInVolts * (r2 / (r1 + r2));
  const r2Effective = Number.isFinite(rLoad) ? (r2 * rLoad) / (r2 + rLoad) : r2;
  const totalR = r1 + r2Effective;
  const currentA = input.vInVolts / totalR;
  const vOutLoaded = input.vInVolts * (r2Effective / totalR);

  const vR1 = input.vInVolts - vOutLoaded;
  const powerR1Mw = ((vR1 * vR1) / r1) * 1000;
  const powerR2Mw = ((vOutLoaded * vOutLoaded) / r2) * 1000;
  const peakPowerW = Math.max(powerR1Mw, powerR2Mw) / 1000;

  let recommendedWattage = '0.125 W (1/8 W)';
  if (peakPowerW > 0.06 && peakPowerW <= 0.15) recommendedWattage = '0.25 W (1/4 W)';
  else if (peakPowerW > 0.15 && peakPowerW <= 0.35) recommendedWattage = '0.5 W (1/2 W)';
  else if (peakPowerW > 0.35 && peakPowerW <= 1.2) recommendedWattage = '2 W';
  else if (peakPowerW > 1.2) recommendedWattage = '5 W+ (žično motani)';

  return {
    vOutUnloaded,
    vOutLoaded,
    currentMa: currentA * 1000,
    powerR1Mw,
    powerR2Mw,
    recommendedWattage,
  };
}

export interface LedResistorInput {
  vSupplyVolts: number;
  vForwardVolts: number;
  targetCurrentMa: number;
  series?: 'E24' | 'E96';
}

export interface LedResistorResult {
  exactOhms: number;
  nearestResistor: StandardResistorMatch;
  actualCurrentMa: number;
  powerMw: number;
  validSupply: boolean;
}

export function calculateLedResistor(input: LedResistorInput): LedResistorResult {
  const drop = input.vSupplyVolts - input.vForwardVolts;
  const currentA = Math.max(0.0005, input.targetCurrentMa / 1000);
  if (drop <= 0) {
    return {
      exactOhms: 0,
      nearestResistor: findNearestSeriesResistor(0, input.series ?? 'E24'),
      actualCurrentMa: 0,
      powerMw: 0,
      validSupply: false,
    };
  }

  const exactOhms = drop / currentA;
  const nearestResistor = findNearestSeriesResistor(exactOhms, input.series ?? 'E24');
  const actualCurrentA = drop / Math.max(1, nearestResistor.standardOhms);
  const powerMw = drop * actualCurrentA * 1000;

  return {
    exactOhms,
    nearestResistor,
    actualCurrentMa: actualCurrentA * 1000,
    powerMw,
    validSupply: true,
  };
}

export interface CrossoverInput {
  impedanceOhms: number;
  crossoverHz: number;
  order: 1 | 2;
}

export interface CrossoverResult {
  inductorHenries: number;
  capacitorFarads: number;
  inductorLabel: string;
  capacitorLabel: string;
  topologyNote: string;
}

export function calculateCrossover(input: CrossoverInput): CrossoverResult {
  const z = Math.max(1, input.impedanceOhms);
  const f = Math.max(20, input.crossoverHz);

  if (input.order === 1) {
    const l = z / (2 * Math.PI * f);
    const c = 1 / (2 * Math.PI * f * z);
    return {
      inductorHenries: l,
      capacitorFarads: c,
      inductorLabel: formatInductance(l),
      capacitorLabel: formatCapacitance(c),
      topologyNote: '1. red (6 dB/oktavi) · Niskopropusni L u seriji, visokopropusni C u seriji',
    };
  }

  // 2nd-order Linkwitz-Riley (Q = 0.5, flat sum at crossover)
  const l = z / (Math.PI * f);
  const c = 1 / (4 * Math.PI * f * z);
  return {
    inductorHenries: l,
    capacitorFarads: c,
    inductorLabel: formatInductance(l),
    capacitorLabel: formatCapacitance(c),
    topologyNote: '2. red Linkwitz-Riley (12 dB/oktavi) · Obrnuti polaritet visokotonca za ravnu fazu',
  };
}

export interface BpmTimingRow {
  division: string;
  ms: number;
  hz: number;
}

export function calculateBpmTimings(bpm: number): BpmTimingRow[] {
  const safeBpm = Math.max(20, Math.min(320, bpm));
  const quarterMs = 60_000 / safeBpm;
  const divisions: Array<{ division: string; multiplier: number }> = [
    { division: '1/1 (Cijela nota)', multiplier: 4 },
    { division: '1/2 (Polovinka)', multiplier: 2 },
    { division: '1/4 (Četvrtinka)', multiplier: 1 },
    { division: '1/4T (Triola)', multiplier: 2 / 3 },
    { division: '1/8D (Točkasta osminka)', multiplier: 0.75 },
    { division: '1/8 (Osminka)', multiplier: 0.5 },
    { division: '1/8T (Osminska triola)', multiplier: 1 / 3 },
    { division: '1/16 (Šesnaestinka)', multiplier: 0.25 },
    { division: '1/32 (Tridesetdruginka)', multiplier: 0.125 },
  ];

  return divisions.map((d) => {
    const ms = quarterMs * d.multiplier;
    const hz = 1000 / ms;
    return {
      division: d.division,
      ms,
      hz,
    };
  });
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function midiToFrequency(midiNote: number, a4Hz = 440): {
  noteName: string;
  octave: number;
  frequencyHz: number;
  wavelengthCm: number;
} {
  const clamped = Math.max(0, Math.min(127, Math.round(midiNote)));
  const frequencyHz = a4Hz * Math.pow(2, (clamped - 69) / 12);
  const noteName = NOTE_NAMES[clamped % 12];
  const octave = Math.floor(clamped / 12) - 1;
  // Speed of sound in air at 20C ~ 34300 cm/s
  const wavelengthCm = 34300 / frequencyHz;
  return {
    noteName: `${noteName}${octave}`,
    octave,
    frequencyHz,
    wavelengthCm,
  };
}

export interface AcPowerInput {
  voltageRms: number;
  currentRms: number;
  powerFactor: number;
  phases: 1 | 3;
  cableLengthM: number;
  cableAreaMm2: number;
}

export interface AcPowerResult {
  apparentVa: number;
  activeWatts: number;
  reactiveVar: number;
  phaseAngleDeg: number;
  voltageDropVolts: number;
  voltageDropPercent: number;
  recommendedAreaMm2: number;
}

export function calculateAcPower(input: AcPowerInput): AcPowerResult {
  const v = Math.max(1, input.voltageRms);
  const i = Math.max(0.01, input.currentRms);
  const pf = Math.max(0.1, Math.min(1, input.powerFactor));
  const len = Math.max(0.1, input.cableLengthM);
  const area = Math.max(0.25, input.cableAreaMm2);

  const factor = input.phases === 3 ? Math.sqrt(3) : 1;
  const apparentVa = factor * v * i;
  const activeWatts = apparentVa * pf;
  const sinPhi = Math.sqrt(Math.max(0, 1 - pf * pf));
  const reactiveVar = apparentVa * sinPhi;
  const phaseAngleDeg = (Math.acos(pf) * 180) / Math.PI;

  // Copper resistivity ~ 0.0175 Ohm * mm2 / m
  const rhoCu = 0.0175;
  const loopFactor = input.phases === 3 ? Math.sqrt(3) : 2;
  const voltageDropVolts = (loopFactor * len * i * rhoCu * pf) / area;
  const voltageDropPercent = (voltageDropVolts / v) * 100;

  // Standard IEC conductor sizes based on continuous ampacity
  const standardSizes = [
    { area: 0.75, maxA: 6 },
    { area: 1.5, maxA: 13 },
    { area: 2.5, maxA: 20 },
    { area: 4, maxA: 27 },
    { area: 6, maxA: 36 },
    { area: 10, maxA: 50 },
    { area: 16, maxA: 68 },
    { area: 25, maxA: 89 },
  ];
  const matched = standardSizes.find((s) => i <= s.maxA);
  const recommendedAreaMm2 = matched ? matched.area : 35;

  return {
    apparentVa,
    activeWatts,
    reactiveVar,
    phaseAngleDeg,
    voltageDropVolts,
    voltageDropPercent,
    recommendedAreaMm2,
  };
}

export interface ThermalHeatsinkInput {
  powerWatts: number;
  ambientTempC: number;
  maxJunctionTempC: number;
  rJcCPerW: number;
  rCsCPerW: number;
}

export interface ThermalHeatsinkResult {
  maxTotalRthCPerW: number;
  maxHeatsinkRsaCPerW: number;
  needsHeatsink: boolean;
  feasible: boolean;
}

export function calculateThermalHeatsink(
  input: ThermalHeatsinkInput
): ThermalHeatsinkResult {
  const p = Math.max(0.05, input.powerWatts);
  const deltaT = input.maxJunctionTempC - input.ambientTempC;
  const maxTotalRthCPerW = deltaT / p;
  const maxHeatsinkRsaCPerW = maxTotalRthCPerW - input.rJcCPerW - input.rCsCPerW;
  const feasible = maxHeatsinkRsaCPerW > 0;
  // Typical bare TO-220 ambient R_ja is ~62 C/W
  const needsHeatsink = maxTotalRthCPerW < 55;

  return {
    maxTotalRthCPerW,
    maxHeatsinkRsaCPerW,
    needsHeatsink,
    feasible,
  };
}

export interface EmWaveInput {
  frequencyHz: number;
  permittivityEr: number;
}

export interface EmWaveResult {
  wavelengthVacuumM: number;
  wavelengthMediumM: number;
  quarterWaveCriticalMm: number;
  copperSkinDepthUm: number;
  photonEnergyEv: number;
}

export function calculatePhysicsEmWave(input: EmWaveInput): EmWaveResult {
  const f = Math.max(1, input.frequencyHz);
  const er = Math.max(1, input.permittivityEr);
  const c = 299_792_458; // m/s
  const hEvS = 4.135667696e-15; // Planck constant in eV*s
  const mu0 = 4 * Math.PI * 1e-7;
  const rhoCu = 1.68e-8; // Ohm*m

  const wavelengthVacuumM = c / f;
  const wavelengthMediumM = wavelengthVacuumM / Math.sqrt(er);
  // Critical transmission-line length threshold ~ lambda/10 or quarter-wave lambda/4 in mm
  const quarterWaveCriticalMm = (wavelengthMediumM / 4) * 1000;
  const copperSkinDepthUm = Math.sqrt(rhoCu / (Math.PI * f * mu0)) * 1e6;
  const photonEnergyEv = hEvS * f;

  return {
    wavelengthVacuumM,
    wavelengthMediumM,
    quarterWaveCriticalMm,
    copperSkinDepthUm,
    photonEnergyEv,
  };
}

export interface AdcQuantizationInput {
  bits: number;
  vRefVolts: number;
  sampleRateHz: number;
  channels: number;
}

export interface AdcQuantizationResult {
  levels: number;
  lsbVolts: number;
  theoreticalSnrDb: number;
  nyquistHz: number;
  bitrateBps: number;
}

export function calculateAdcDacQuantization(
  input: AdcQuantizationInput
): AdcQuantizationResult {
  const bits = Math.max(1, Math.min(32, Math.round(input.bits)));
  const vRef = Math.max(0.1, input.vRefVolts);
  const fs = Math.max(1, input.sampleRateHz);
  const ch = Math.max(1, Math.round(input.channels));

  const levels = Math.pow(2, bits);
  const lsbVolts = vRef / levels;
  const theoreticalSnrDb = 6.02 * bits + 1.76;
  const nyquistHz = fs / 2;
  const bitrateBps = fs * bits * ch;

  return {
    levels,
    lsbVolts,
    theoreticalSnrDb,
    nyquistHz,
    bitrateBps,
  };
}

export interface TimerPwmInput {
  clockHz: number;
  prescaler: number;
  arrTop: number;
}

export interface TimerPwmResult {
  tickFreqHz: number;
  pwmFreqHz: number;
  periodSeconds: number;
  resolutionBits: number;
}

export function calculateTimerPwm(input: TimerPwmInput): TimerPwmResult {
  const clk = Math.max(1000, input.clockHz);
  const psc = Math.max(1, Math.round(input.prescaler));
  const arr = Math.max(1, Math.round(input.arrTop));

  const tickFreqHz = clk / psc;
  const pwmFreqHz = tickFreqHz / (arr + 1);
  const periodSeconds = 1 / pwmFreqHz;
  const resolutionBits = Math.log2(arr + 1);

  return {
    tickFreqHz,
    pwmFreqHz,
    periodSeconds,
    resolutionBits,
  };
}

