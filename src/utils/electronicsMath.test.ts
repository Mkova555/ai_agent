import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculate555Astable,
  calculateAcPower,
  calculateAdcDacQuantization,
  calculateBpmTimings,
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
  midiToFrequency,
} from './electronicsMath';

test('RC low-pass filter computes exact cutoff frequency and tau', () => {
  // R = 10 kOhm, C = 10 nF => fc = 1 / (2*pi*1e4*1e-8) = 1591.549 Hz
  const res = calculateRcFilter({
    resistanceOhms: 10_000,
    capacitanceFarads: 10e-9,
    type: 'lowpass',
  });
  assert.ok(Math.abs(res.cutoffHz - 1591.549) < 0.05);
  assert.ok(Math.abs(res.tauSeconds - 0.0001) < 1e-9);
  assert.equal(res.points.length, 25);
  // Midpoint (index 12) is at cutoff frequency: ~ -3.01 dB, -45 deg
  assert.ok(Math.abs(res.points[12].gainDb - -3.0103) < 0.05);
  assert.ok(Math.abs(res.points[12].phaseDeg - -45) < 0.1);
});

test('RLC resonance computes resonant frequency and Q factor', () => {
  // L = 10 mH, C = 100 nF => f0 = 5032.92 Hz
  const res = calculateRlcResonance({
    inductanceHenries: 10e-3,
    capacitanceFarads: 100e-9,
    resistanceOhms: 100,
  });
  assert.ok(Math.abs(res.resonantHz - 5032.92) < 0.5);
  assert.ok(res.qFactor > 3 && res.qFactor < 3.5);
  assert.equal(res.regime, 'underdamped');
});

test('555 astable timer calculates frequency and >50% duty cycle', () => {
  // R1 = 1k, R2 = 10k, C = 10uF => T = 0.693*(1+20)*1e3*1e-5 = 0.14553s => ~6.87 Hz
  const res = calculate555Astable({
    r1Ohms: 1_000,
    r2Ohms: 10_000,
    capacitanceFarads: 10e-6,
  });
  assert.ok(Math.abs(res.frequencyHz - 6.87) < 0.05);
  assert.ok(res.dutyCyclePercent > 52 && res.dutyCyclePercent < 53);
});

test('Op-Amp inverting and non-inverting gain & clipping detection', () => {
  const inv = calculateOpAmp({
    topology: 'inverting',
    rInOhms: 10_000,
    rFeedbackOhms: 47_000,
    vInVolts: 1.0,
    vSupplyVolts: 12,
  });
  assert.equal(inv.voltageGain, -4.7);
  assert.equal(inv.isClipping, false);

  const clipping = calculateOpAmp({
    topology: 'noninverting',
    rInOhms: 1_000,
    rFeedbackOhms: 20_000,
    vInVolts: 1.0,
    vSupplyVolts: 9,
  });
  assert.equal(clipping.voltageGain, 21);
  assert.equal(clipping.isClipping, true);
  assert.ok(clipping.vOutClamped <= 7.81);
});

test('Voltage divider accounts for load resistance', () => {
  const res = calculateVoltageDivider({
    vInVolts: 12,
    r1Ohms: 10_000,
    r2Ohms: 10_000,
    loadOhms: 10_000,
  });
  assert.ok(Math.abs(res.vOutUnloaded - 6) < 1e-6);
  // R2 || Rload = 5k => Vout = 12 * 5 / 15 = 4.0V
  assert.ok(Math.abs(res.vOutLoaded - 4) < 1e-6);
});

test('E24 standard resistor matcher and LED resistor calculator', () => {
  const match = findNearestSeriesResistor(320, 'E24');
  assert.equal(match.standardOhms, 330);
  const led = calculateLedResistor({
    vSupplyVolts: 5,
    vForwardVolts: 2.0,
    targetCurrentMa: 15,
    series: 'E24',
  });
  assert.equal(led.validSupply, true);
  assert.equal(led.exactOhms, 200);
  assert.equal(led.nearestResistor.standardOhms, 200);
});

test('Audio crossover calculator computes 1st and 2nd order L and C', () => {
  const c1 = calculateCrossover({ impedanceOhms: 8, crossoverHz: 2500, order: 1 });
  assert.ok(Math.abs(c1.inductorHenries * 1000 - 0.509) < 0.01);
  assert.ok(Math.abs(c1.capacitorFarads * 1e6 - 7.957) < 0.05);
});

test('Music BPM timings and MIDI note to Hz conversions', () => {
  const rows = calculateBpmTimings(120);
  const quarter = rows.find((r) => r.division.startsWith('1/4 '));
  assert.ok(quarter);
  assert.equal(quarter.ms, 500);
  assert.equal(quarter.hz, 2);

  const a4 = midiToFrequency(69);
  assert.equal(a4.noteName, 'A4');
  assert.equal(a4.frequencyHz, 440);
});

test('AC power, thermal heatsink, EM wave physics, ADC quantization, and PWM timer', () => {
  const ac = calculateAcPower({
    voltageRms: 230,
    currentRms: 10,
    powerFactor: 0.8,
    phases: 1,
    cableLengthM: 20,
    cableAreaMm2: 1.5,
  });
  assert.equal(ac.apparentVa, 2300);
  assert.equal(ac.activeWatts, 1840);
  assert.equal(ac.recommendedAreaMm2, 1.5);

  const th = calculateThermalHeatsink({
    powerWatts: 10,
    ambientTempC: 35,
    maxJunctionTempC: 125,
    rJcCPerW: 1.5,
    rCsCPerW: 0.5,
  });
  // (125 - 35)/10 = 9 C/W total => 9 - 2 = 7 C/W heatsink
  assert.equal(th.maxTotalRthCPerW, 9);
  assert.equal(th.maxHeatsinkRsaCPerW, 7);
  assert.equal(th.feasible, true);

  const em = calculatePhysicsEmWave({ frequencyHz: 2.4e9, permittivityEr: 4.4 });
  assert.ok(Math.abs(em.wavelengthVacuumM - 0.1249) < 0.001);
  assert.ok(em.copperSkinDepthUm > 1 && em.copperSkinDepthUm < 2);

  const adc = calculateAdcDacQuantization({
    bits: 16,
    vRefVolts: 3.3,
    sampleRateHz: 48_000,
    channels: 2,
  });
  assert.equal(adc.levels, 65536);
  assert.equal(adc.nyquistHz, 24_000);
  assert.ok(Math.abs(adc.theoreticalSnrDb - 98.08) < 0.05);

  const pwm = calculateTimerPwm({ clockHz: 80_000_000, prescaler: 80, arrTop: 999 });
  assert.equal(pwm.tickFreqHz, 1_000_000);
  assert.equal(pwm.pwmFreqHz, 1000);
});

