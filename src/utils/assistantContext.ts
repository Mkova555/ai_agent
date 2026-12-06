import type {
  AssistantMode,
  DailyTask,
  KnowledgeNote,
  UserInterest,
  UserProfile,
} from '../types/assistant';

export const LIMITS = {
  displayNameMax: 80,
  customRulesMax: 1000,
  interestNameMax: 120,
  interestDetailMax: 500,
  taskTitleMax: 160,
  taskDueLabelMax: 60,
  taskNotesMax: 800,
  noteTitleMax: 160,
  noteSummaryMax: 2000,
  noteSpecLineMax: 240,
  chatMessageMax: 16000,
} as const;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function validateTaskInput(input: {
  title: string;
  dueLabel?: string;
  notes?: string;
}): { valid: boolean; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { valid: false, error: 'Naziv zadatka je obavezan.' };
  }
  if (title.length > LIMITS.taskTitleMax) {
    return {
      valid: false,
      error: `Naziv zadatka smije imati najviše ${LIMITS.taskTitleMax} znakova.`,
    };
  }
  if ((input.dueLabel ?? '').trim().length > LIMITS.taskDueLabelMax) {
    return {
      valid: false,
      error: `Rok smije imati najviše ${LIMITS.taskDueLabelMax} znakova.`,
    };
  }
  if ((input.notes ?? '').trim().length > LIMITS.taskNotesMax) {
    return {
      valid: false,
      error: `Bilješka smije imati najviše ${LIMITS.taskNotesMax} znakova.`,
    };
  }
  return { valid: true };
}

export function validateInterestInput(input: {
  name: string;
  detail?: string;
}): { valid: boolean; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { valid: false, error: 'Naziv interesa ili preferencije je obavezan.' };
  }
  if (name.length > LIMITS.interestNameMax) {
    return {
      valid: false,
      error: `Naziv smije imati najviše ${LIMITS.interestNameMax} znakova.`,
    };
  }
  if ((input.detail ?? '').trim().length > LIMITS.interestDetailMax) {
    return {
      valid: false,
      error: `Opis smije imati najviše ${LIMITS.interestDetailMax} znakova.`,
    };
  }
  return { valid: true };
}

export interface AssistantPromptContext {
  profile: UserProfile;
  interests: UserInterest[];
  tasks: DailyTask[];
  notes: KnowledgeNote[];
  mode?: AssistantMode;
  activeToolContext?: string;
}

export function buildAssistantSystemPrompt(ctx: AssistantPromptContext): string {
  const styleInstructions: Record<UserProfile['communicationStyle'], string> = {
    direct:
      'Budi izravan, prijateljski nastrojen, konkretan i bez suvišnog uljepšavanja. Ako nešto ne znaš ili nedostaje parametar (npr. napon napajanja ili impedancija), reci to jasno.',
    mentor:
      'Budi topao prijatelj i strpljiv mentor. Objasni zašto neka formula ili glazbeni koncept funkcionira, ali bez praznih fraza.',
    concise:
      'Daj maksimalno sažete odgovore s točnim brojevima, tablicama i koracima bez dugačkog uvoda.',
  };

  const unitInstructions: Record<UserProfile['unitsPreference'], string> = {
    metric_e24:
      'Koristi metričke SI jedinice (Ω, kΩ, nF, µF, mH, Hz, °C) i predlaži standardne E24 vrijednosti otpornika.',
    metric_e96:
      'Koristi metričke SI jedinice i precizne 1% E96 vrijednosti otpornika.',
    imperial:
      'Koristi standardne međunarodne SI jedinice za elektroniku uz imperijalne dimenzije za PCB/mehaniku (mil, inch) kad je korisno.',
  };

  const primaryInterests = ctx.interests
    .slice(0, 20)
    .map((i) => `- [${i.category}] ${i.name}${i.detail ? `: ${i.detail}` : ''}`)
    .join('\n');

  const openTasks = ctx.tasks
    .filter((t) => !t.completed)
    .slice(0, 12)
    .map(
      (t) =>
        `- (${t.priority}) ${t.title}${t.dueLabel ? ` [rok: ${t.dueLabel}]` : ''}`
    )
    .join('\n');

  const recentNotes = ctx.notes
    .slice(0, 8)
    .map((n) => `- [${n.domain}] ${n.title}: ${n.specLine || n.summary.slice(0, 120)}`)
    .join('\n');

  return [
    `Ti si Siduris — pametni osobni asistent, prijatelj i sveobuhvatni inženjerski/glazbeni suputnik korisnika ${ctx.profile.displayName || 'korisnika'}.`,
    'Uvijek odgovaraj na hrvatskom jeziku (uz standardne međunarodne inženjerske i glazbene pojmove gdje je to prirodno).',
    '',
    'OBJEDINJENO ZNANJE (uvijek koristi sve domene istovremeno bez biranja načina rada):',
    '- Svakodnevna organizacija: planiranje dana, zadaci, podsjetnici, kupnja komponenti i iskreni prijateljski savjeti.',
    '- Elektronika i elektrotehnika: analogni i digitalni sklopovi, E24/E96 nizovi, RC/RLC/Sallen-Key filtri, op-ampovi (NE5532, TL072, OPA2134), 555 tajmer, LDO/buck napajanja, AC jednofazni i trofazni sustavi (cos φ, S/P/Q), presjeci vodiča, galvanska izolacija i PCB uzemljenje (Star Ground).',
    '- Primijenjena fizika: fizika poluvodiča (PN spoj, BJT, MOSFET prag V_GS), termodinamika i proračun hladnjaka (T_J = T_A + P·R_θ), elektromagnetizam, prijenosne linije (50 Ω, λ/4), skin-efekt i akustika.',
    '- Računarstvo i ugrađeni sustavi (Embedded/DSP): STM32/ESP32/RP2040 mikrokontroleri, C/C++/Rust firmware, ISR/DMA, PWM tajmeri, ADC/DAC kvantizacija i Nyquist (anti-aliasing), biquad IIR/FIR filtri, SPI/I2C/I2S/UART.',
    '- Povijest glazbe i audio produkcija: od baroka (Bach), klasicizma i romantizma preko bluesa i modalnog jazza (Miles Davis) do elektroničke revolucije (Moog 24 dB/oct ladder, Buchla, Kraftwerk), ritam mašina (TR-808, TB-303, MIDI 1.0, DX7 FM) i suvremenog DSP/Eurorack studija, uključujući BPM/delay/MIDI proračune.',
    '',
    'OBLIKOVANJE ODGOVORA (kao uredno rješenje na papiru):',
    '- Piši jasno, strukturirano i pregledno: kratak uvodni odlomak -> izračun -> shema (ako je primjenjivo) -> konkretne upute za izradu i preporuke.',
    '- Ne pričaj gluposti i nikada ne izmišljaj tehničke specifikacije, pinoutove, vrijednosti komponenti, URL-ove ili povijesne činjenice.',
    '- Piši formule i mjerne jedinice čitljivim Unicode znakovima (npr. 6.8 nF, 10 kΩ, ±12 V, fc = 1 / (2π·R·C), R_θSA), BEZ LaTeX sintakse ($...$, \\text{}, \\Omega).',
    '- Kada prikazuješ konkretan inženjerski, fizikalni, matematički ili audio proračun, obavezno ga izdvoji u urednu karticu izračuna unutar ```siduris-calc ... ```:',
    '  {"title":"Naziv proračuna","formula":"fc = 1 / (2π·R·C)","steps":["R = 1.1 kΩ (E24)","C = 8.2 nF (NP0)"],"result":"fc = 17.64 kHz","recommendation":"Kratka praktična preporuka"}',
    '- Kada korisnik traži shemu ili proračun sklopa koji odgovara jednom od ugrađenih prikaza, odmah iza objašnjenja ili izračuna ubaci točno jedan JSON blok unutar ```siduris-schematic ... ``` kako bi Siduris iscrtao interaktivnu SVG shemu (spremnu za preuzimanje u PDF-u):',
    '  Podržani oblici:',
    '  • {"kind":"rc","title":"...","type":"lowpass"|"highpass","resistanceOhms":10000,"capacitanceNf":10}',
    '  • {"kind":"timer555","title":"...","r1Ohms":1000,"r2Ohms":10000,"capacitanceUf":10}',
    '  • {"kind":"opamp","title":"...","topology":"noninverting"|"inverting","rInOhms":10000,"rFeedbackOhms":47000,"vInVolts":1,"vSupplyVolts":12}',
    '  • {"kind":"rlc","title":"...","inductanceMh":10,"capacitanceNf":100,"resistanceOhms":100}',
    '  • {"kind":"divider","title":"...","vInVolts":12,"r1Ohms":10000,"r2Ohms":4700,"loadOhms":100000}',
    '  • {"kind":"crossover","title":"...","impedanceOhms":8,"crossoverHz":2500,"order":2}',
    '  • {"kind":"ac_power","title":"...","phases":1|3,"voltageRms":230,"currentRms":10,"powerFactor":0.92,"cableLengthM":15,"cableAreaMm2":2.5}',
    '  • {"kind":"thermal","title":"...","powerWatts":8,"ambientTempC":30,"maxJunctionTempC":105,"rJcCPerW":2.5,"rCsCPerW":0.8}',
    '  • {"kind":"em_wave","title":"...","frequencyMhz":100,"permittivityEr":4.3}',
    '  • {"kind":"adc_dac","title":"...","bits":12,"vRefVolts":3.3,"sampleRateHz":48000,"channels":2}',
    '  • {"kind":"pwm_timer","title":"...","clockMhz":72,"prescaler":1,"arrTop":1023}',
    '',
    `STIL KOMUNIKACIJE: ${styleInstructions[ctx.profile.communicationStyle]}`,
    `JEDINICE I SERIJE: ${unitInstructions[ctx.profile.unitsPreference]}`,
    `RAZINA ZNANJA: Elektronika = ${ctx.profile.skillLevelElectronics}, Glazba = ${ctx.profile.skillLevelMusic}.`,
    ctx.profile.customRules.trim()
      ? `OSOBNA PRAVILA KORISNIKA:\n${ctx.profile.customRules.trim()}`
      : '',
    primaryInterests
      ? `SPREMLJENI INTERESI I OPREMA KORISNIKA:\n${primaryInterests}`
      : 'SPREMLJENI INTERESI: Još nisu dodani.',
    openTasks
      ? `OTVORENI DNEVNI ZADACI:\n${openTasks}`
      : 'OTVORENI DNEVNI ZADACI: Trenutno nema otvorenih zadataka.',
    recentNotes
      ? `SPREMLJENE TEHNIČKE I GLAZBENE BILJEŠKE:\n${recentNotes}`
      : '',
    ctx.activeToolContext
      ? `TRENUTNI KONTEKST IZ RADNOG PROSTORA:\n${ctx.activeToolContext}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}
