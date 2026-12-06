import React, { useMemo, useState } from 'react';
import { BookmarkPlus, MessageSquare, Music, Search } from 'lucide-react';
import { MUSIC_HISTORY_DOCS, type MusicHistoryEntry } from '../data/knowledgeBase';
import type { KnowledgeNote } from '../types/assistant';
import { calculateBpmTimings, midiToFrequency } from '../utils/electronicsMath';
import { resolveAssetUrl } from '../utils/assetUrl';
import { SpeakerTestStudio } from './SpeakerTestStudio';

interface MusicViewProps {
  onSaveNote: (note: Omit<KnowledgeNote, 'id' | 'ownerId'>) => Promise<unknown>;
  onAskAssistant: (prompt: string, contextLabel: string) => void;
}

const ERAS: Array<'Sve' | MusicHistoryEntry['era']> = [
  'Sve',
  'Barok i klasicizam',
  'Romantizam i impresionizam',
  'Blues i jazz',
  'Elektronička revolucija',
  'Ritam mašine i digitalija',
  'Suvremena produkcija',
];

export const MusicView: React.FC<MusicViewProps> = ({
  onSaveNote,
  onAskAssistant,
}) => {
  const [selectedEra, setSelectedEra] = useState<'Sve' | MusicHistoryEntry['era']>('Sve');
  const [search, setSearch] = useState('');
  const [bpm, setBpm] = useState(124);
  const [midiNote, setMidiNote] = useState(69);
  const [a4Hz, setA4Hz] = useState(440);
  const [imgFailed, setImgFailed] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MUSIC_HISTORY_DOCS.filter((entry) => {
      if (selectedEra !== 'Sve' && entry.era !== selectedEra) return false;
      if (
        q &&
        !entry.title.toLowerCase().includes(q) &&
        !entry.keyFigures.toLowerCase().includes(q) &&
        !entry.signatureTech.toLowerCase().includes(q) &&
        !entry.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedEra, search]);

  const bpmRows = useMemo(() => calculateBpmTimings(bpm), [bpm]);
  const noteInfo = useMemo(() => midiToFrequency(midiNote, a4Hz), [midiNote, a4Hz]);

  return (
    <div className="space-y-6">
      {/* Editorial Studio Header */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-44 bg-slate-900">
        {!imgFailed ? (
          <img
            src={resolveAssetUrl('/src/assets/images/analog_synth_studio_1796580894428.jpg')}
            alt="Analogni modularni sintisajzer i vrpčani snimač u studiju"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
            <Music className="w-10 h-10 text-slate-500" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-col justify-end p-5">
          <h2 className="text-lg font-semibold text-white">
            Glazba, referentni studio za test zvučnika i povijest zvuka
          </h2>
          <p className="text-xs text-slate-200 max-w-2xl mt-1">
            Izvorni nekomprimirani PCM uzorci (klasična, instrumentalna, rock, jazz i dijagnostika) za provjeru čistoće zvučnika — uz BPM/MIDI studio i arhivu povijesti glazbe.
          </p>
        </div>
      </div>

      {/* Lossless Speaker Test Database */}
      <SpeakerTestStudio />

      {/* Live Audio/Music Studio Calculators */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                BPM u Delay / Reverb (ms) i LFO (Hz)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Izračun točnih milisekundi za kašnjenje, pre-delay i sinkronizirane LFO filtre.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="bpm-input" className="text-xs text-slate-500">BPM</label>
              <input
                id="bpm-input"
                type="number"
                min={30}
                max={300}
                value={bpm}
                onChange={(e) => setBpm(Math.max(30, Math.min(300, Number(e.target.value) || 120)))}
                className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-sm font-mono tabular-nums text-right"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="bpm-table" className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 text-left font-medium">Podjela</th>
                  <th className="py-2 text-right font-medium">Trajanje (ms)</th>
                  <th className="py-2 text-right font-medium">LFO (Hz)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {bpmRows.map((row) => (
                  <tr key={row.division} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 font-sans text-slate-800 dark:text-slate-200">
                      {row.division}
                    </td>
                    <td className="py-2 text-right text-blue-600 dark:text-blue-400 font-medium">
                      {row.ms.toFixed(1)} ms
                    </td>
                    <td className="py-2 text-right text-slate-600 dark:text-slate-400">
                      {row.hz.toFixed(2)} Hz
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Nota / MIDI u frekvenciju (Hz) i valnu duljinu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Korisno za kalibraciju 1V/Oct VCO oscilatora, rezonancije prostorije i EQ rezova.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="midi-note" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  MIDI nota ({midiNote})
                </label>
                <input
                  id="midi-note"
                  type="range"
                  min={21}
                  max={108}
                  value={midiNote}
                  onChange={(e) => setMidiNote(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>A0 (21)</span>
                  <span>C4 (60)</span>
                  <span>A4 (69)</span>
                  <span>C8 (108)</span>
                </div>
              </div>
              <div>
                <label htmlFor="a4-ref" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Referenca A4 (Hz)
                </label>
                <input
                  id="a4-ref"
                  type="number"
                  min={415}
                  max={460}
                  value={a4Hz}
                  onChange={(e) => setA4Hz(Math.max(415, Math.min(460, Number(e.target.value) || 440)))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500">Nota</div>
                <div data-testid="midi-note-name" className="text-2xl font-semibold font-mono text-slate-900 dark:text-slate-100 mt-1">
                  {noteInfo.noteName}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Frekvencija</div>
                <div data-testid="midi-freq-hz" className="text-2xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                  {noteInfo.frequencyHz.toFixed(2)} Hz
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Valna duljina (λ)</div>
                <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {noteInfo.wavelengthCm >= 100
                    ? `${(noteInfo.wavelengthCm / 100).toFixed(2)} m`
                    : `${noteInfo.wavelengthCm.toFixed(1)} cm`}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Harmonijski niz i oktave (za EQ i sintezu)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">−1 oktava</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {(noteInfo.frequencyHz / 2).toFixed(2)} Hz
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">2. harmonik</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {(noteInfo.frequencyHz * 2).toFixed(1)} Hz
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">3. harmonik</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {(noteInfo.frequencyHz * 3).toFixed(1)} Hz
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">4. harmonik</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {(noteInfo.frequencyHz * 4).toFixed(1)} Hz
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `Radim na traci u ${bpm} BPM (1/4 = ${(60000 / bpm).toFixed(1)} ms) s osnovnom notom ${noteInfo.noteName} (${noteInfo.frequencyHz.toFixed(2)} Hz). Predloži mi harmonijsku progresiju, raspored sub-basa i delay/reverb postavke.`,
                  `BPM ${bpm} · ${noteInfo.noteName} (${noteInfo.frequencyHz.toFixed(1)} Hz)`
                )
              }
              className="px-3.5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Savjet za aranžman i miks
            </button>
          </div>
        </div>
      </section>

      {/* Era Filter & Timeline Archive */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {ERAS.map((era) => (
              <button
                key={era}
                type="button"
                onClick={() => setSelectedEra(era)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedEra === era
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {era}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="music-search" className="sr-only">Pretraži povijest glazbe</label>
            <input
              id="music-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pretraži ere, izvođače, sintove..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        {savedNotice && (
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {savedNotice}
          </div>
        )}

        <div data-testid="music-history-list" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredHistory.map((entry) => (
            <article
              key={entry.id}
              className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {entry.era} <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono">{entry.period}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {entry.title}
                </h3>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">Ključne figure:</span>{' '}
                  {entry.keyFigures}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">Tehnologija i zvuk:</span>{' '}
                  {entry.signatureTech}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                  {entry.summary}
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                  {entry.harmonicNotes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Preporučeno slušanje: <span className="italic">{entry.recommendedListening}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveNote({
                      domain: 'music',
                      title: entry.title,
                      summary: entry.summary,
                      specLine: `${entry.period} · ${entry.signatureTech}`,
                    });
                    setSavedNotice(`Spremljeno u bilješke: ${entry.title}`);
                    setTimeout(() => setSavedNotice(null), 3000);
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md hover:border-blue-500 flex items-center gap-1"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Spremi
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskAssistant(
                      `Ispričaj mi dublju tehničku i glazbenu priču o razdoblju "${entry.title}" (${entry.period}), posebno o instrumentima i produkcijskim tehnikama: ${entry.signatureTech}.`,
                      entry.title
                    )
                  }
                  className="px-3 py-1.5 text-xs bg-slate-900 dark:bg-blue-600 text-white rounded-md hover:bg-slate-800 dark:hover:bg-blue-700"
                >
                  Istraži sa Sidurisom
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
