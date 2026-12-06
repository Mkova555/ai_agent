import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMathExpression,
  formatCalcNumber,
  formatWithEngineeringPrefix,
} from './scientificCalc';

test('evaluateMathExpression handles standard arithmetic and precedence', () => {
  assert.equal(evaluateMathExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateMathExpression('(2 + 3) * 4'), 20);
  assert.equal(evaluateMathExpression('2^3^2'), 512);
  assert.equal(evaluateMathExpression('1 / (2 * pi * 10000 * 10e-9)').toFixed(2), '1591.55');
});

test('evaluateMathExpression supports trig modes, logs, and constants', () => {
  assert.ok(Math.abs(evaluateMathExpression('sin(30)', 'deg') - 0.5) < 1e-9);
  assert.ok(Math.abs(evaluateMathExpression('cos(pi)', 'rad') + 1) < 1e-9);
  assert.equal(evaluateMathExpression('log(1000)'), 3);
  assert.equal(evaluateMathExpression('sqrt(144)'), 12);
});

test('evaluateMathExpression guards division by zero and invalid tokens', () => {
  assert.throws(() => evaluateMathExpression('10 / 0'));
  assert.throws(() => evaluateMathExpression('sqrt(-4)'));
  assert.throws(() => evaluateMathExpression('2 + * 3'));
});

test('formatCalcNumber and engineering prefix formatting work cleanly', () => {
  assert.equal(formatCalcNumber(0.1 + 0.2), '0.3');
  assert.equal(formatWithEngineeringPrefix(0.0000047), '4.7 µ');
  assert.equal(formatWithEngineeringPrefix(22000), '22 k');
});
