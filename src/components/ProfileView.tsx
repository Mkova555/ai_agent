import React, { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import type {
  CommunicationStyle,
  ElectronicsSkillLevel,
  InterestCategory,
  InterestWeight,
  KnowledgeNote,
  MusicSkillLevel,
  UnitsPreference,
  UserInterest,
  UserProfile,
} from '../types/assistant';
import { validateInterestInput } from '../utils/assistantContext';

interface ProfileViewProps {
  profile: UserProfile;
  interests: UserInterest[];
  notes: KnowledgeNote[];
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onAddInterest: (item: Omit<UserInterest, 'id' | 'ownerId'>) => Promise<unknown>;
  onDeleteInterest: (id: string) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onAskAssistant: (prompt: string, contextLabel: string) => void;
}

const INTEREST_CAT_LABELS: Record<InterestCategory, string> = {
  electronics: 'Elektronika',
  electrical: 'Elektrotehnika',
  physics: 'Fizika',
  cs: 'Računarstvo',
  music: 'Glazba',
  gear: 'Oprema i alati',
  workflow: 'Radni tok',
};

const NOTE_DOMAIN_LABELS: Record<KnowledgeNote['domain'], string> = {
  electronics: 'Elektronika',
  electrical: 'Elektrotehnika',
  physics: 'Fizika',
  cs: 'Računarstvo',
  music: 'Glazba',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  interests,
  notes,
  onUpdateProfile,
  onAddInterest,
  onDeleteInterest,
  onDeleteNote,
  onAskAssistant,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [communicationStyle, setCommunicationStyle] = useState<CommunicationStyle>(
    profile.communicationStyle
  );
  const [unitsPreference, setUnitsPreference] = useState<UnitsPreference>(
    profile.unitsPreference
  );
  const [skillElectronics, setSkillElectronics] = useState<ElectronicsSkillLevel>(
    profile.skillLevelElectronics
  );
  const [skillMusic, setSkillMusic] = useState<MusicSkillLevel>(
    profile.skillLevelMusic
  );
  const [customRules, setCustomRules] = useState(profile.customRules);
  const [profileSaved, setProfileSaved] = useState(false);

  const [newIntName, setNewIntName] = useState('');
  const [newIntCat, setNewIntCat] = useState<InterestCategory>('electronics');
  const [newIntWeight, setNewIntWeight] = useState<InterestWeight>('primary');
  const [newIntDetail, setNewIntDetail] = useState('');
  const [intError, setIntError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      displayName,
      communicationStyle,
      unitsPreference,
      skillLevelElectronics: skillElectronics,
      skillLevelMusic: skillMusic,
      customRules,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleAddInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateInterestInput({ name: newIntName, detail: newIntDetail });
    if (!check.valid) {
      setIntError(check.error || 'Neispravan unos.');
      return;
    }
    setIntError(null);
    await onAddInterest({
      name: newIntName.trim(),
      category: newIntCat,
      detail: newIntDetail.trim(),
      weight: newIntWeight,
    });
    setNewIntName('');
    setNewIntDetail('');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Personal Profile & Behavior Preferences */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Osobne preferencije i ponašanje asistenta
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sve promjene ovdje automatski oblikuju način na koji ti Siduris odgovara i računa komponente.
            </p>
          </div>
          {profileSaved && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Preferencije su spremljene
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pref-name" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Ime / Nadimak
            </label>
            <input
              id="pref-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pref-style" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Stil razgovora
            </label>
            <select
              id="pref-style"
              value={communicationStyle}
              onChange={(e) => setCommunicationStyle(e.target.value as CommunicationStyle)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="direct">Izravan prijatelj (bez gluposti)</option>
              <option value="mentor">Detaljan mentor (s objašnjenjima)</option>
              <option value="concise">Ultra sažet (samo formule i koraci)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-units" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Standard komponenti
            </label>
            <select
              id="pref-units"
              value={unitsPreference}
              onChange={(e) => setUnitsPreference(e.target.value as UnitsPreference)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="metric_e24">Metrički SI + E24 (5%)</option>
              <option value="metric_e96">Metrički SI + E96 (1%)</option>
              <option value="imperial">SI + Imperijalni PCB (mil/inch)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-elec-lvl" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Razina u elektronici
            </label>
            <select
              id="pref-elec-lvl"
              value={skillElectronics}
              onChange={(e) => setSkillElectronics(e.target.value as ElectronicsSkillLevel)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="beginner">Početnik (jasne osnove i sigurnost)</option>
              <option value="intermediate">Srednja (samostalna izrada PCB-a i sklopova)</option>
              <option value="advanced">Napredna (inženjerska dubina i tolerancije)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-music-lvl" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Razina u glazbi
            </label>
            <select
              id="pref-music-lvl"
              value={skillMusic}
              onChange={(e) => setSkillMusic(e.target.value as MusicSkillLevel)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="listener">Entuzijast / slušatelj</option>
              <option value="producer">Glazbeni producent / instrumentalist</option>
              <option value="theorist">Teoretičar i povjesničar</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="pref-rules" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Stalna uputa asistentu (što uvijek mora poštivati)
          </label>
          <textarea
            id="pref-rules"
            rows={3}
            value={customRules}
            onChange={(e) => setCustomRules(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Spremi preferencije
          </button>
        </div>
      </form>

      {/* Interests & Hardware Database */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Baza interesa, opreme i preferencija ({interests.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dodaj komponente koje koristiš, mikrokontrolere, sintisajzere ili glazbene žanrove kako bi savjeti bili skrojeni za tvoj stol.
          </p>
        </div>

        <form onSubmit={(e) => void handleAddInterest(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label htmlFor="int-name" className="sr-only">Naziv interesa</label>
            <input
              id="int-name"
              type="text"
              value={newIntName}
              onChange={(e) => setNewIntName(e.target.value)}
              placeholder="Npr. Modularni sintisajzeri ili KiCad 8"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="int-cat" className="sr-only">Kategorija</label>
            <select
              id="int-cat"
              value={newIntCat}
              onChange={(e) => setNewIntCat(e.target.value as InterestCategory)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="electronics">Elektronika</option>
              <option value="electrical">Elektrotehnika</option>
              <option value="physics">Fizika</option>
              <option value="cs">Računarstvo</option>
              <option value="music">Glazba</option>
              <option value="gear">Oprema</option>
              <option value="workflow">Radni tok</option>
            </select>
          </div>
          <div className="md:col-span-4">
            <label htmlFor="int-detail" className="sr-only">Detalji</label>
            <input
              id="int-detail"
              type="text"
              value={newIntDetail}
              onChange={(e) => setNewIntDetail(e.target.value)}
              placeholder="Detalji (npr. napon, čipovi, omiljeni zvuk)..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <select
              aria-label="Važnost interesa"
              value={newIntWeight}
              onChange={(e) => setNewIntWeight(e.target.value as InterestWeight)}
              className="hidden"
            >
              <option value="primary">Primarno</option>
              <option value="secondary">Sekundarno</option>
            </select>
            <button
              type="submit"
              className="w-full px-3 py-2 bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Dodaj
            </button>
          </div>
        </form>
        {intError && <p role="alert" className="text-xs text-rose-600">{intError}</p>}

        <ul data-testid="interests-list" className="divide-y divide-slate-200 dark:divide-slate-800">
          {interests.map((item) => (
            <li
              key={item.id}
              className="py-3 flex items-start justify-between gap-4"
            >
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {item.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {INTEREST_CAT_LABELS[item.category]}
                  {item.detail ? ` · ${item.detail}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onDeleteInterest(item.id)}
                aria-label={`Ukloni interes '${item.name}'`}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Saved Knowledge Notes */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Spremljene bilješke iz proračuna i povijesti glazbe ({notes.length})
        </h2>
        {notes.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Još nema spremljenih bilješki. Možeš ih spremiti iz modula Elektronika ili Povijest glazbe.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {notes.map((note) => (
              <li key={note.id} className="py-3 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-mono">
                    {NOTE_DOMAIN_LABELS[note.domain] ?? 'Bilješka'}
                    {note.specLine ? ` · ${note.specLine}` : ''}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {note.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{note.summary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAssistant(
                        `Podsjeti me i nadogradi ovu moju bilješku "${note.title}" (${note.specLine}): ${note.summary}`,
                        note.title
                      )
                    }
                    className="text-xs text-blue-600 hover:underline whitespace-nowrap"
                  >
                    Pitaj Siduris
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteNote(note.id)}
                    aria-label={`Obriši bilješku '${note.title}'`}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
