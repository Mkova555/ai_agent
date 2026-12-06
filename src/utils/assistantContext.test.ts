import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAssistantSystemPrompt,
  validateInterestInput,
  validateTaskInput,
} from './assistantContext';
import type { UserProfile } from '../types/assistant';

const sampleProfile: UserProfile = {
  ownerId: 'user-1',
  displayName: 'Martina',
  communicationStyle: 'direct',
  unitsPreference: 'metric_e24',
  skillLevelElectronics: 'intermediate',
  skillLevelMusic: 'producer',
  customRules: 'Uvijek prikaži disipaciju snage otpornika.',
};

test('validateTaskInput enforces required title and max length', () => {
  assert.equal(validateTaskInput({ title: '   ' }).valid, false);
  assert.equal(
    validateTaskInput({ title: 'Kupiti NE5532 op-ampove', dueLabel: 'Danas' }).valid,
    true
  );
  assert.equal(validateTaskInput({ title: 'x'.repeat(161) }).valid, false);
});

test('validateInterestInput enforces required name and max detail length', () => {
  assert.equal(validateInterestInput({ name: '' }).valid, false);
  assert.equal(
    validateInterestInput({ name: 'Analogna sinteza', detail: 'Moog ladder filter' }).valid,
    true
  );
  assert.equal(
    validateInterestInput({ name: 'Valid', detail: 'a'.repeat(501) }).valid,
    false
  );
});

test('buildAssistantSystemPrompt unifies Siduris across all domains with user memory', () => {
  const prompt = buildAssistantSystemPrompt({
    profile: sampleProfile,
    interests: [
      {
        id: 'i1',
        ownerId: 'user-1',
        name: 'ESP32 Audio DSP',
        category: 'electronics',
        detail: 'I2S DAC PCM5102A',
        weight: 'primary',
      },
    ],
    tasks: [
      {
        id: 't1',
        ownerId: 'user-1',
        title: 'Testirati RC filter na osciloskopu',
        category: 'electronics',
        priority: 'high',
        completed: false,
        dueLabel: '18:00',
        notes: '',
      },
      {
        id: 't2',
        ownerId: 'user-1',
        title: 'Završen zadatak',
        category: 'personal',
        priority: 'low',
        completed: true,
        dueLabel: '',
        notes: '',
      },
    ],
    notes: [],
    mode: 'unified',
    activeToolContext: 'RC Low-pass 10k / 10nF -> 1.59 kHz',
  });

  assert.match(prompt, /Siduris/);
  assert.match(prompt, /Martina/);
  assert.match(prompt, /ESP32 Audio DSP/);
  assert.match(prompt, /Testirati RC filter na osciloskopu/);
  assert.doesNotMatch(prompt, /Završen zadatak/);
  assert.match(prompt, /Uvijek prikaži disipaciju snage otpornika/);
  assert.match(prompt, /E24/);
  assert.match(prompt, /Elektronika i elektrotehnika/i);
  assert.match(prompt, /Primijenjena fizika/i);
  assert.match(prompt, /Računarstvo i ugrađeni sustavi/i);
  assert.match(prompt, /Povijest glazbe/i);
  assert.match(prompt, /siduris-schematic/);
});
