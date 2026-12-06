export type SpeakerTrackId =
  | 'classical'
  | 'instrumental'
  | 'rock'
  | 'jazz'
  | 'sweep'
  | 'pink'
  | 'phase';

export interface SpeakerReferenceTrack {
  id: SpeakerTrackId;
  genre: 'Klasika' | 'Instrumental' | 'Rock' | 'Jazz' | 'Referentni signal';
  title: string;
  subtitle: string;
  durationSeconds: number;
  frequencyFocus: string;
  whatToListenFor: string[];
  goodSpeakerSign: string;
  badSpeakerSign: string;
}

export const SPEAKER_REFERENCE_TRACKS: SpeakerReferenceTrack[] = [
  {
    id: 'classical',
    genre: 'Klasika',
    title: 'Barokni čembalo i gudački kvartet (48 kHz PCM)',
    subtitle: 'Izvorni nekomprimirani harmonijski niz bez MP3/YouTube artefakata',
    durationSeconds: 16,
    frequencyFocus: '220 Hz – 14 kHz · Visoki harmonici i separacija glasova',
    whatToListenFor: [
      'Prati oštrinu trzaja čembala i prijelaz na tople gudačke akorde.',
      'Provjeri ostaju li viši harmonici prozračni bez metalnog "sybilance" zvuka.',
    ],
    goodSpeakerSign: 'Jasan svaki pojedini glas, svilenkasti visoki tonovi, dubok prostor.',
    badSpeakerSign: 'Piskavi ili oštri visoki tonovi, zrnasti šum ili zamućeni akordi.',
  },
  {
    id: 'instrumental',
    genre: 'Instrumental',
    title: 'Koncertna gitara i koncertni klavir (48 kHz PCM)',
    subtitle: 'Prirodni akustički tranzijenti i drvena rezonancija tijela',
    durationSeconds: 16,
    frequencyFocus: '110 Hz – 5 kHz · Srednjetonska prirodnost i stereo slika',
    whatToListenFor: [
      'Fokusiraj se na srednje tonove (ljudski/akustički pojas 300 Hz – 2 kHz).',
      'Klavirski akordi trebaju stajati čvrsto u sredini stereo pozornice.',
    ],
    goodSpeakerSign: 'Prirodan drveni ton bez "kutijastog" prizvuka ili nosnog zvuka.',
    badSpeakerSign: 'Šupalj, plastičan ili prigušen ton kao da svira iz kartonske kutije.',
  },
  {
    id: 'rock',
    genre: 'Rock',
    title: 'Rock dinamika: Kick bubanj, bas i rif gitara (48 kHz PCM)',
    subtitle: 'Test niskofrekventnog udara, kontrole membrane i čistoće pri opterećenju',
    durationSeconds: 16,
    frequencyFocus: '50 Hz – 6 kHz · Dinamički udar i kontrola basa',
    whatToListenFor: [
      'Odvojenost udarca kick bubnja (60 Hz) od linije bas gitare.',
      'Pojačaj malo glasnoću i slušaj ostaje li rif čist bez "gušenja" basa.',
    ],
    goodSpeakerSign: 'Čvrst, brz i kontroliran udar basa bez prelijevanja u srednje tonove.',
    badSpeakerSign: 'Tutnjavi, razvučen "boomy" bas ili krčanje kutije pri udaru bubnja.',
  },
  {
    id: 'jazz',
    genre: 'Jazz',
    title: 'Kontrabas, Rhodes i ride činela (48 kHz PCM)',
    subtitle: 'Sub-bas linearnost (41–110 Hz) uz zvonki metalni odsjaj činele',
    durationSeconds: 16,
    frequencyFocus: '41 Hz – 16 kHz · Duboki bas + fini mikro-detalji',
    whatToListenFor: [
      'Svaki ton hodajućeg kontrabasa mora imati istu glasnoću (nema naglih rupa).',
      'Ride činela na 8–16 kHz mora zvučati sitno i prozračno, ne kao bijeli šum.',
    ],
    goodSpeakerSign: 'Uravnotežen duboki kontrabas i kristalno sitan odsjaj činele.',
    badSpeakerSign: 'Neki tonovi basa glasno bruje dok drugi nestaju; prljava činela.',
  },
  {
    id: 'sweep',
    genre: 'Referentni signal',
    title: 'Logaritamski Sweep 20 Hz → 20 kHz (Čisti sinus)',
    subtitle: 'Otkriva rezonancije kućišta, rupe u skretnici i granicu basa',
    durationSeconds: 14,
    frequencyFocus: '20 Hz – 20 000 Hz · Kontinuirani frekvencijski prolaz',
    whatToListenFor: [
      'Slušaj na kojoj frekvenciji zvučnik počinje gubiti glasnoću ili kutija zveckati.',
      'Provjeri postoje li nagli skokovi glasnoće (rezonantni vrhovi).',
    ],
    goodSpeakerSign: 'Gladak, ujednačen prijelaz bez zveckanja plastike ili drva.',
    badSpeakerSign: 'Zujanje vijaka/kutije ili nagli pad glasnoće oko skretnice.',
  },
  {
    id: 'pink',
    genre: 'Referentni signal',
    title: 'Kalibrirani Ružičasti Šum (Pink Noise, −3 dB/okt)',
    subtitle: 'Jednaka energija po oktavi za brzu procjenu tonalnog balansa',
    durationSeconds: 12,
    frequencyFocus: 'Cijeli spektar · Tonalna neutralnost',
    whatToListenFor: [
      'Šum treba zvučati poput ujednačenog vodopada, ni previše duboko ni previše oštro.',
    ],
    goodSpeakerSign: 'Neutralan, ujednačen zvuk bez naglašenog "ššš" ili "mmm".',
    badSpeakerSign: 'Izražen nazalni prizvuk ili oštar visokofrekventni siktanje.',
  },
  {
    id: 'phase',
    genre: 'Referentni signal',
    title: 'Test polariteta i faze (Lijevo → Desno → U fazi → Protufaza)',
    subtitle: 'Provjera jesu li + i − žice zvučnika ispravno spojene',
    durationSeconds: 12,
    frequencyFocus: '220 Hz + 440 Hz · Provjera faze zvučnika',
    whatToListenFor: [
      'Prve 3 s svira L, sljedeće 3 s svira D, zatim 3 s U FAZI (čvrsta sredina) pa 3 s PROTUFAZA (širok, šupalj zvuk).',
    ],
    goodSpeakerSign: 'Faza "U fazi" fokusirana je točno u sredini između zvučnika.',
    badSpeakerSign: 'Ako je "Protufaza" fokusiranija od "U fazi", zamijeni +/− na jednom zvučniku!',
  },
];

function midiHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function softClip(x: number): number {
  return Math.tanh(x);
}

export function synthesizeReferenceAudioBuffer(
  ctx: BaseAudioContext,
  trackId: SpeakerTrackId
): AudioBuffer {
  const track =
    SPEAKER_REFERENCE_TRACKS.find((t) => t.id === trackId) ??
    SPEAKER_REFERENCE_TRACKS[0];
  const sr = ctx.sampleRate || 48000;
  const totalSamples = Math.floor(track.durationSeconds * sr);
  const buffer = ctx.createBuffer(2, totalSamples, sr);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  if (trackId === 'sweep') {
    const fStart = 20;
    const fEnd = 20000;
    const k = Math.log(fEnd / fStart) / track.durationSeconds;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const phase = (2 * Math.PI * fStart * (Math.exp(k * t) - 1)) / k;
      const fadeIn = Math.min(1, t / 0.1);
      const fadeOut = Math.min(1, (track.durationSeconds - t) / 0.15);
      const s = 0.45 * Math.sin(phase) * fadeIn * fadeOut;
      left[i] = s;
      right[i] = s;
    }
    return buffer;
  }

  if (trackId === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let i = 0; i < totalSamples; i++) {
      const white = rand();
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
      const t = i / sr;
      const env = Math.min(1, t / 0.15) * Math.min(1, (track.durationSeconds - t) / 0.2);
      left[i] = pink * env;
      right[i] = pink * env;
    }
    return buffer;
  }

  if (trackId === 'phase') {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const seg = Math.floor(t / 3); // 0: L, 1: R, 2: In-phase, 3: Out-of-phase
      const segT = t % 3;
      const env = Math.min(1, segT / 0.04) * Math.min(1, (3 - segT) / 0.06);
      const tone =
        0.35 *
        (0.65 * Math.sin(2 * Math.PI * 220 * t) +
          0.35 * Math.sin(2 * Math.PI * 440 * t)) *
        env;
      if (seg === 0) {
        left[i] = tone;
        right[i] = 0;
      } else if (seg === 1) {
        left[i] = 0;
        right[i] = tone;
      } else if (seg === 2) {
        left[i] = tone;
        right[i] = tone;
      } else {
        left[i] = tone;
        right[i] = -tone;
      }
    }
    return buffer;
  }

  // Helper to mix a stereo note into left/right buffers
  const addNote = (
    startTime: number,
    dur: number,
    freq: number,
    amp: number,
    pan: number, // -1 .. +1
    harmonics: number[],
    decayRate: number,
    attackSec = 0.008
  ) => {
    const startIdx = Math.max(0, Math.floor(startTime * sr));
    const endIdx = Math.min(totalSamples, Math.floor((startTime + dur) * sr));
    const lGain = Math.sqrt(0.5 * (1 - pan));
    const rGain = Math.sqrt(0.5 * (1 + pan));

    for (let i = startIdx; i < endIdx; i++) {
      const dt = (i - startIdx) / sr;
      const att = Math.min(1, dt / attackSec);
      const rel = Math.min(1, (dur - dt) / 0.05);
      const env = att * rel * Math.exp(-decayRate * dt);
      let sample = 0;
      for (let h = 0; h < harmonics.length; h++) {
        const hf = freq * (h + 1);
        if (hf >= sr * 0.45) break;
        const hDecay = Math.exp(-h * 0.35 * dt);
        sample += harmonics[h] * hDecay * Math.sin(2 * Math.PI * hf * dt);
      }
      const val = sample * amp * env;
      left[i] += val * lGain;
      right[i] += val * rGain;
    }
  };

  if (trackId === 'classical') {
    // Baroque harpsichord arpeggio (D minor / C major / Bb major / A7) + string quartet sustain
    const progression = [
      [50, 57, 62, 65, 69, 65, 62, 57], // Dm
      [48, 55, 60, 64, 67, 64, 60, 55], // C
      [46, 53, 58, 62, 65, 62, 58, 53], // Bb
      [45, 52, 57, 61, 64, 69, 64, 61], // A7
    ];
    const step = 0.25;
    for (let rep = 0; rep < 2; rep++) {
      progression.forEach((bar, bIdx) => {
        const barStart = rep * 8 + bIdx * 2;
        // String quartet warm pad
        [bar[0], bar[2], bar[3]].forEach((m, vIdx) => {
          addNote(
            barStart,
            1.95,
            midiHz(m),
            0.09,
            vIdx === 0 ? -0.35 : vIdx === 1 ? 0.0 : 0.35,
            [1, 0.55, 0.38, 0.22, 0.14, 0.08],
            0.25,
            0.25
          );
        });
        // Harpsichord crisp upper partials
        bar.forEach((m, nIdx) => {
          addNote(
            barStart + nIdx * step,
            0.65,
            midiHz(m + 12),
            0.08,
            nIdx % 2 === 0 ? -0.25 : 0.25,
            [0.7, 1.0, 0.85, 0.65, 0.5, 0.35, 0.25, 0.16, 0.1],
            3.6,
            0.003
          );
        });
      });
    }
  } else if (trackId === 'instrumental') {
    // Concert acoustic guitar & grand piano motif (G major / Em7 / Cmaj9 / Dsus4)
    const chords = [
      [43, 55, 59, 62, 67, 71],
      [40, 52, 55, 59, 62, 67],
      [48, 55, 60, 62, 64, 67],
      [50, 57, 62, 67, 69, 74],
    ];
    for (let rep = 0; rep < 2; rep++) {
      chords.forEach((ch, cIdx) => {
        const t0 = rep * 8 + cIdx * 2;
        // Piano bass & body
        addNote(t0, 1.9, midiHz(ch[0]), 0.16, -0.15, [1, 0.45, 0.28, 0.15, 0.08], 1.1, 0.005);
        addNote(t0 + 0.02, 1.85, midiHz(ch[1]), 0.12, 0.1, [1, 0.4, 0.22, 0.1], 1.3, 0.005);
        // Fingerpicked acoustic guitar arpeggio
        ch.slice(1).forEach((m, i) => {
          addNote(
            t0 + i * 0.28,
            1.1,
            midiHz(m),
            0.12,
            -0.3 + i * 0.15,
            [1.0, 0.65, 0.38, 0.22, 0.12, 0.06],
            2.1,
            0.004
          );
        });
      });
    }
  } else if (trackId === 'rock') {
    // Punchy kick, tight bassline (E1-G2), snare & tube-driven power chords
    const beat = 0.5; // 120 BPM
    const totalBeats = Math.floor(track.durationSeconds / beat);
    const bassNotes = [28, 28, 31, 33, 28, 28, 35, 33]; // E1, G1, A1, B1

    for (let b = 0; b < totalBeats; b++) {
      const t0 = b * beat;
      // Kick on 1 & 3 (even beats)
      if (b % 2 === 0) {
        const kStart = Math.floor(t0 * sr);
        const kEnd = Math.min(totalSamples, Math.floor((t0 + 0.24) * sr));
        for (let i = kStart; i < kEnd; i++) {
          const dt = (i - kStart) / sr;
          const f = 52 + 95 * Math.exp(-32 * dt);
          const s = 0.42 * Math.sin(2 * Math.PI * f * dt) * Math.exp(-11 * dt);
          left[i] += s;
          right[i] += s;
        }
      } else {
        // Snare body + crack on 2 & 4
        const sStart = Math.floor(t0 * sr);
        const sEnd = Math.min(totalSamples, Math.floor((t0 + 0.18) * sr));
        let seed = b * 7919 + 17;
        for (let i = sStart; i < sEnd; i++) {
          const dt = (i - sStart) / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const noise = (seed / 0xffffffff) * 2 - 1;
          const body = 0.18 * Math.sin(2 * Math.PI * 185 * dt) * Math.exp(-22 * dt);
          const crack = 0.18 * noise * Math.exp(-28 * dt);
          left[i] += body + crack;
          right[i] += body + crack;
        }
      }

      // Driving bass eighth notes
      const rootMidi = bassNotes[Math.floor(b / 2) % bassNotes.length];
      addNote(t0, 0.23, midiHz(rootMidi), 0.24, 0, [1.0, 0.55, 0.3, 0.15], 3.5, 0.004);
      addNote(t0 + 0.25, 0.22, midiHz(rootMidi), 0.2, 0, [1.0, 0.5, 0.25], 3.8, 0.004);

      // Overdriven power chord every 2 beats
      if (b % 2 === 0) {
        const f1 = midiHz(rootMidi + 12);
        const f2 = midiHz(rootMidi + 19);
        const gStart = Math.floor(t0 * sr);
        const gEnd = Math.min(totalSamples, Math.floor((t0 + 0.92) * sr));
        for (let i = gStart; i < gEnd; i++) {
          const dt = (i - gStart) / sr;
          const env = Math.min(1, dt / 0.008) * Math.exp(-2.2 * dt);
          const raw =
            Math.sin(2 * Math.PI * f1 * dt) +
            0.85 * Math.sin(2 * Math.PI * f2 * dt) +
            0.45 * Math.sin(2 * Math.PI * f1 * 2 * dt);
          const driven = 0.11 * softClip(raw * 2.4) * env;
          left[i] += driven * 0.9;
          right[i] += driven * 0.9;
        }
      }
    }
  } else if (trackId === 'jazz') {
    // Walking upright bass (41-130 Hz), Rhodes electric piano (ii-V-I in F), brushed ride cymbal
    const walking = [31, 33, 34, 36, 36, 38, 40, 36, 29, 33, 36, 40, 41, 38, 36, 33];
    const rhodesChords = [
      [55, 58, 62, 65], // Gm7
      [55, 58, 60, 64], // C9
      [53, 57, 60, 64], // Fmaj7
      [53, 56, 59, 62], // D7alt feel
    ];
    const beat = 0.5;
    const totalBeats = Math.floor(track.durationSeconds / beat);

    for (let b = 0; b < totalBeats; b++) {
      const t0 = b * beat;
      const bassM = walking[b % walking.length];
      // Warm upright bass
      addNote(t0, 0.46, midiHz(bassM), 0.25, -0.05, [1, 0.45, 0.2, 0.08], 2.8, 0.01);

      // Ride cymbal ping + swing skip
      const pingTimes = b % 2 === 1 ? [t0, t0 + 0.33] : [t0];
      for (const pt of pingTimes) {
        const pStart = Math.floor(pt * sr);
        const pEnd = Math.min(totalSamples, Math.floor((pt + 0.22) * sr));
        let seed = Math.floor(pt * 1000) + 99;
        for (let i = pStart; i < pEnd; i++) {
          const dt = (i - pStart) / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const hiss = (seed / 0xffffffff) * 2 - 1;
          const shimmer =
            0.035 *
            Math.exp(-16 * dt) *
            (Math.sin(2 * Math.PI * 5240 * dt) * 0.4 +
              Math.sin(2 * Math.PI * 7830 * dt) * 0.35 +
              hiss * 0.45);
          left[i] += shimmer * 0.65;
          right[i] += shimmer * 1.1;
        }
      }

      // Rhodes chord every 4 beats
      if (b % 4 === 0) {
        const ch = rhodesChords[Math.floor(b / 4) % rhodesChords.length];
        ch.forEach((m, idx) => {
          addNote(
            t0 + idx * 0.015,
            1.85,
            midiHz(m),
            0.095,
            -0.25 + idx * 0.16,
            [1.0, 0.32, 0.08, 0.25, 0.04],
            1.4,
            0.006
          );
        });
      }
    }
  }

  // Gentle master peak limiting so nothing ever clips digitally
  for (let i = 0; i < totalSamples; i++) {
    left[i] = softClip(left[i]);
    right[i] = softClip(right[i]);
  }
  return buffer;
}

export function encodeWav24Bit(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 3; // 24-bit PCM lossless WAV
  const dataSize = numFrames * numChannels * bytesPerSample;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 24, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) =>
    buffer.getChannelData(c)
  );
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const clamped = Math.max(-1, Math.min(1, channels[c][i]));
      const int24 = Math.round(clamped * 8388607);
      view.setUint8(offset, int24 & 0xff);
      view.setUint8(offset + 1, (int24 >> 8) & 0xff);
      view.setUint8(offset + 2, (int24 >> 16) & 0xff);
      offset += 3;
    }
  }

  return new Blob([out], { type: 'audio/wav' });
}
