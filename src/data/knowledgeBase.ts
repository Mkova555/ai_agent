import type {
  DailyTask,
  KnowledgeNote,
  UserInterest,
  UserProfile,
} from '../types/assistant';

export type EngineeringDomain =
  | 'Elektronika'
  | 'Elektrotehnika'
  | 'Fizika'
  | 'Računarstvo';

export interface ElectronicsDoc {
  id: string;
  title: string;
  domain: EngineeringDomain;
  category:
    | 'Pasivne'
    | 'Analogni'
    | 'Napajanje'
    | 'Audio & Synth'
    | 'PCB & MCU'
    | 'Elektrotehnika'
    | 'Fizika'
    | 'Računarstvo';
  formulaSummary: string;
  summary: string;
  keySpecs: string[];
  practicalChecklist: string[];
  schematicPreset?:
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
}

export interface MusicHistoryEntry {
  id: string;
  era:
    | 'Barok i klasicizam'
    | 'Romantizam i impresionizam'
    | 'Blues i jazz'
    | 'Elektronička revolucija'
    | 'Ritam mašine i digitalija'
    | 'Suvremena produkcija';
  period: string;
  title: string;
  keyFigures: string;
  signatureTech: string;
  summary: string;
  harmonicNotes: string[];
  recommendedListening: string;
}

export const ELECTRONICS_DOCS: ElectronicsDoc[] = [
  {
    id: 'doc-passive-e-series',
    title: 'Pasivne komponente, E24/E96 nizovi i tolerancije',
    domain: 'Elektronika',
    category: 'Pasivne',
    formulaSummary: 'P = I²·R = V²/R · Derating ≥ 2× nazivne snage',
    summary:
      'Otpornici u praksi dolaze u standardiziranim logaritamskim nizovima (E12 = ±10%, E24 = ±5%, E96 = ±1%). Metal-film otpornici (1%, 50 ppm/°C) su standard za audio i analogne filtre jer imaju nizak šum (excess noise) u odnosu na karbonske.',
    keySpecs: [
      'Kondenzatori: NP0/C0G keramika ima minimalan naponski koeficijent i idealna je za audio i RC filtre (pF–10 nF).',
      'X7R/X5R gube do 50–70% kapaciteta pri DC prednaponu — koristi ih za decoupling, ne za precizne filtre.',
      'Polipropilen (MKP/FKP) film kondenzatori su zlatni standard za audio skretnice i integratore.',
      'Uvijek računaj najmanje 2× sigurnosnu marginu za napon kondenzatora (npr. 25 V za 12 V granu) i 2× za snagu otpornika.',
    ],
    practicalChecklist: [
      'Provjeri temperaturni koeficijent (ppm/°C) u osjetljivim VCO ili referentnim krugovima.',
      'Za strujne shunt otpornike koristi Kelvin (4-wire) spajanje na PCB-u.',
    ],
    schematicPreset: 'divider',
  },
  {
    id: 'doc-rc-rl-filters',
    title: 'RC, RL i Sallen-Key aktivni filtri (Bode odziv i faza)',
    domain: 'Elektronika',
    category: 'Analogni',
    formulaSummary: 'f_c = 1 / (2π·R·C) · Nagib = ±20 dB/dekada po polu',
    summary:
      'Pasivni RC filtar 1. reda prigušuje signal iznad granične frekvencije za -20 dB po dekadi (-6 dB po oktavi), a na samoj graničnoj frekvenciji amplituda pada za -3.01 dB uz fazni pomak od ±45°.',
    keySpecs: [
      'Izlazna impedancija prethodnog stupnja mora biti barem 10× manja od R filtra da ne pomakne f_c.',
      'Ulazna impedancija sljedećeg stupnja mora biti barem 10× veća od R filtra (ili koristi op-amp buffer).',
      'Sallen-Key 2. reda daje -40 dB/dekada i omogućuje kontrolu Q faktora (Butterworth Q=0.707, Bessel Q=0.577).',
    ],
    practicalChecklist: [
      'Izbjegavaj otpornike > 100 kΩ u audio filtrima zbog Johnsonovog termalnog šuma.',
      'Kaskadiranjem 2 RC člana bez buffera dobivaš gubitke i ne-idealni Q; uvijek stavi op-amp follower između.',
    ],
    schematicPreset: 'rc',
  },
  {
    id: 'doc-opamp-design',
    title: 'Operacijska pojačala: Topologije, Slew Rate i Audio stupnjevi',
    domain: 'Elektronika',
    category: 'Analogni',
    formulaSummary: 'Inv: A_v = -R_f/R_in · Non-Inv: A_v = 1 + R_f/R_g',
    summary:
      'Operacijsko pojačalo s negativnom povratnom vezom održava napon između "+" i "-" ulaza gotovo jednakim nuli (virtualni kratki spoj). Za audio signale ključni su nizak ulazni šum (nV/√Hz), visok Slew Rate i sposobnost tjeranja opterećenja.',
    keySpecs: [
      'NE5532: Klasični niskošumni bipolarni audio op-amp (5 nV/√Hz), odličan za linijska pretpojačala i miksere.',
      'TL072 / TL074: JFET ulaz (10¹² Ω), idealan za gitaru, sintisajzere i integratore, ali pazi na phase inversion blizu negativne šine.',
      'OPA2134 / OPA1612: Vrhunska niskošumna audio pojačala s izuzetno malim THD+N izobličenjem.',
      'Rail-to-rail op-ampovi (npr. MCP6002, OPA340) obavezni su kod jednostrukog 3.3 V ili 5 V napajanja.',
    ],
    practicalChecklist: [
      'Nikada ne ostavljaj neiskorišteni op-amp u kućištu s otvorenim pinovima — spoji ga kao unity-gain buffer na V_ref.',
      'Stavi 100 nF keramički decoupling kondenzator direktno između V+ i V- / GND pinova (< 5 mm od čipa).',
    ],
    schematicPreset: 'opamp',
  },
  {
    id: 'doc-555-timer',
    title: 'NE555 / TLC555 Tajmer: Astabilni LFO, PWM i monostabilni sklopovi',
    domain: 'Elektronika',
    category: 'Analogni',
    formulaSummary: 'f = 1.44 / ((R₁ + 2·R₂)·C) · Duty = (R₁ + R₂)/(R₁ + 2·R₂)',
    summary:
      'Legendarni 555 tajmer koristi dva komparatora na 1/3 Vcc i 2/3 Vcc i SR bistabil. U astabilnom spoju generira pravokutni takt ili LFO, dok CMOS verzija (TLC555 / LMC555) troši mikroampere i ne stvara jake strujne šiljke pri preklapanju.',
    keySpecs: [
      'Bipolarni NE555 povlači ~300 mA strujni šiljak pri preklapanju — obavezno dodaj 100 µF + 100 nF uz pin 8 (Vcc).',
      'Pin 5 (CONT) spoji na masu preko 10 nF kondenzatora kako bi stabilizirao referentne pragove od šuma.',
      'Za duty cycle < 50% dodaj brzu diodu (1N4148) paralelno s R₂ tako da punjenje preskoči R₂.',
    ],
    practicalChecklist: [
      'R₁ ne smije biti manji od 1 kΩ jer pin 7 (DISCH) vuče struju izravno prema masi.',
      'Elektrolitski kondenzatori iznad 100 µF imaju veliko curenje — za duge periode (> 30 s) radije koristi CD4060 ili MCU.',
    ],
    schematicPreset: 'timer555',
  },
  {
    id: 'doc-power-regulators',
    title: 'Regulacija napajanja: LDO vs Buck pretvarači i filtracija za audio',
    domain: 'Elektronika',
    category: 'Napajanje',
    formulaSummary: 'P_LDO = (V_in - V_out)·I_load · ΔV_ripple = I / (f_sw·C)',
    summary:
      'Linearni LDO regulatori (AMS1117, LM317, TPS7A20) pružaju izuzetno čist napon bez preklopnog šuma, ali svu razliku napona pretvaraju u toplinu. Buck (step-down) DC-DC pretvarači imaju iskoristivost > 88%, no unose preklopni valovitost (ripple) na f_sw.',
    keySpecs: [
      'Hibridni pristup za audio: Buck spušta napon (npr. 12 V → 5.5 V) uz LC pi-filtar, a niskošumni LDO spušta na 5.0 V ili 3.3 V.',
      'Kod LM78xx/LM317 obavezno provjeri minimalni dropout napon (~2 V) i dodaj zaštitnu diodu za pražnjenje izlaznog elektrolita.',
      'Koristi TVS diode i Schottky diodu za zaštitu od obrnutog polariteta na ulaznom konektoru.',
    ],
    practicalChecklist: [
      'Izračunaj disipaciju P = (V_in - V_out) · I_max prije izbora SMD kućišta (SOT-223 izdrži ~0.8 W bez bakrenog hladnjaka).',
      'Drži petlju preklopne struje (input cap → SW → dioda/FET) na buck pretvaraču što manjom.',
    ],
    schematicPreset: 'thermal',
  },
  {
    id: 'doc-audio-synth-circuits',
    title: 'Audio elektronika i sintisajzeri: Ladder filtri, VCA i pasivne skretnice',
    domain: 'Elektronika',
    category: 'Audio & Synth',
    formulaSummary: '1V/Oct eksponencijalni odziv · f_c (Ladder) ∝ I_control',
    summary:
      'Analogni sintisajzeri kombiniraju precizno uparene tranzistore (za 1V/oktavi eksponencijalne pretvarače i Moog 24 dB/oct ladder filtre), OTA čipove (LM13700) za VCA/VCF te aktivne ekvalizatore poput Baxandall ton kontrole.',
    keySpecs: [
      'Moog Transistor Ladder: 4 kaskadirana stupnja po -6 dB/oktavi daju -24 dB/oct i karakterističnu toplu saturaciju pri većem ulazu.',
      'LM13700 Dual OTA: Srce mnogih DIY VCF, VCA i LFO modula — izlazna struja proporcionalna je I_abc upravljačkoj struji.',
      'Pasivne zvučničke skretnice zahtijevaju zračne zavojnice (air-core) za visokotonce kako bi se izbjegla magnetska saturacija jezgre.',
    ],
    practicalChecklist: [
      'U 1V/Oct VCO krugovima termički spoji par tranzistora (npr. BCM847BS) i koristi tempco otpornik 3300 ppm/°C.',
      'Kod stereo audio stupnjeva koristi 1% tolerancije otpornika i uparene kondenzatore za identičan fazni odziv.',
    ],
    schematicPreset: 'crossover',
  },
  {
    id: 'doc-pcb-mcu-interfaces',
    title: 'PCB dizajn, uzemljenje (Star Ground) i MCU audio sučelja (I2S / SPI)',
    domain: 'Elektronika',
    category: 'PCB & MCU',
    formulaSummary: 'I2S: BCK = f_s · 2 · bits · Pull-up I2C = 2.2 kΩ – 4.7 kΩ',
    summary:
      'Dobar sklop može propasti zbog lošeg PCB rasporeda. Odvoji povratne struje digitalne logike i napajanja od osjetljive analogne mase kako digitalni taktovi (SPI, I2S, PWM) ne bi curili u audio izlaz kao zujanje ili visokofrekventni šum.',
    keySpecs: [
      'Koristi neprekinutu referentnu masu (Ground Plane) na 2-slojnim i 4-slojnim pločicama; izbjegavaj tanke cik-cak vodove mase.',
      'I2S audio (ESP32 → PCM5102A / UDA1334): Drži BCK, WSEL i DATA vodove kratkim i po potrebi dodaj 33 Ω serijske otpornike za prigušenje zvonjave.',
      'I2C sabirnica na 3.3 V: Standardni pull-up otpornici su 4.7 kΩ (za 100 kHz) ili 2.2 kΩ (za 400 kHz Fast Mode).',
    ],
    practicalChecklist: [
      'Digitalni i analogni dijelovi neka se spajaju u jednoj točki (Star Ground) blizu glavnog filtarskog kondenzatora.',
      'Nikada ne vodi brze takt linije ispod analognih op-amp ulaza.',
    ],
    schematicPreset: 'adc_dac',
  },
  {
    id: 'doc-ee-ac-power-pf',
    title: 'Elektrotehnika: Jednofazni i trofazni AC sustavi, faktor snage (cos φ)',
    domain: 'Elektrotehnika',
    category: 'Elektrotehnika',
    formulaSummary: 'S = √3·U·I · P = S·cos φ · Q = S·sin φ · S² = P² + Q²',
    summary:
      'U izmjeničnim (AC) mrežama induktivna i kapacitivna trošila (transformatori, motori, ispravljači) stvaraju fazni pomak φ između napona i struje. Radna snaga P obavlja koristan rad, jalova snaga Q oscilira između izvora i trošila, dok prividna snaga S dimenzionira transformatore i kabele.',
    keySpecs: [
      'Trofazni sustav (400 V linijski / 230 V fazni): Linijski napon je √3 puta veći od faznog (U_L = √3 · U_F).',
      'Kompenzacija jalove snage: Paralelni kondenzatori smanjuju kut φ i podižu cos φ prema ≥ 0.95, čime padaju gubici u kabelima.',
      'Nelinearna napajanja bez PFC-a vuku strujne impulse na vrhovima sinusoide (loš THD i niži True Power Factor).',
    ],
    practicalChecklist: [
      'Dimenzioniraj osigurače, transformatore i vodiče prema prividnoj snazi S (VA) i vršnoj struji, ne samo prema radnoj snazi P (W).',
      'Kod mrežnih projekata (230 V) koristi X2 kondenzatore preko faze/nule i Y2 prema zaštitnom uzemljenju (PE).',
    ],
    schematicPreset: 'ac_power',
  },
  {
    id: 'doc-ee-cables-isolation',
    title: 'Elektrotehnika: Dimenzioniranje vodiča, pad napona i galvanska izolacija',
    domain: 'Elektrotehnika',
    category: 'Elektrotehnika',
    formulaSummary: 'ΔU = 2·L·I·ρ·cos φ / A (1f) · ρ_Cu ≈ 0.0175 Ω·mm²/m',
    summary:
      'Odabir presjeka bakrenog vodiča određuju dva kriterija: trajno dopuštena struja zagrijavanja i maksimalni dopušteni pad napona (obično ≤ 3% za rasvjetu i ≤ 5% za napajanje sklopova). Galvanska izolacija štiti korisnika i osjetljivu elektroniku od mrežnog potencijala i petlji mase.',
    keySpecs: [
      'Standardni presjeci: 1.5 mm² (do ~13 A / 10 A osigurač), 2.5 mm² (do ~20 A / 16 A osigurač), 4 mm² (do ~27 A).',
      'Transformator s dvostrukom izolacijom (4 kV probojni test), optokapleri (PC817, 6N137) i izolirani DC-DC moduli prekidaju ground loop.',
      'Za PCB vodove vanjski sloj (1 oz = 35 µm bakra) širine 1 mm nosi ~2.5 A uz ΔT = 10 °C; za veće struje koristi polygon pour ili 2 oz bakar.',
    ],
    practicalChecklist: [
      'Uvijek ugradi serijski osigurač (T spori ili F brzi) neposredno na ulazu mrežnog transformatora.',
      'Razmak puzne staze (creepage) između primara 230 V i sekundara mora biti najmanje 6–8 mm na FR-4 PCB-u.',
    ],
    schematicPreset: 'ac_power',
  },
  {
    id: 'doc-phy-semiconductors',
    title: 'Fizika poluvodiča: PN spoj, MOSFET prag (V_GS(th)) i radna točka',
    domain: 'Fizika',
    category: 'Fizika',
    formulaSummary: 'I_D = I_S·(e^(V/nV_T) - 1) · V_T ≈ 25.85 mV (300 K)',
    summary:
      'Rad svake diode, BJT-a i MOSFET-a proizlazi iz kvantne fizike zona i difuzije nositelja naboja (elektrona i šupljina). Kod silicijevog PN spoja barijera na 25 °C iznosi ~0.7 V i pada za otprilike -2 mV/°C s porastom temperature.',
    keySpecs: [
      'BJT tranzistori imaju negativan temperaturni koeficijent za V_BE — bez emiterskog otpornika može doći do toplinskog bijega (thermal runaway).',
      'Power MOSFET ima pozitivan temperaturni koeficijent R_DS(on), pa se lakše paralelno spaja kod velikih struja.',
      'Logic-level MOSFET (npr. IRLZ44N) potpuno se otvara na 3.3–5 V V_GS; standardni (IRF540) traži 10 V na gateu za nizak R_DS(on).',
    ],
    practicalChecklist: [
      'Pri proračunu gubitaka na MOSFET-u zbroji kondukcijske gubitke (I² · R_DS(on)) i preklopne gubitke (½ · V · I · (t_r + t_f) · f_sw).',
      'Eksponencijalna karakteristika PN spoja temelj je 1V/Oct pretvarača u analognim sintisajzerima.',
    ],
    schematicPreset: 'thermal',
  },
  {
    id: 'doc-phy-thermodynamics',
    title: 'Termalna fizika: Toplinski otpor, spojevi i proračun hladnjaka',
    domain: 'Fizika',
    category: 'Fizika',
    formulaSummary: 'T_J = T_A + P · (R_θJC + R_θCS + R_θSA)',
    summary:
      'Svaki vat električne disipacije pretvara se u toplinu koja putuje kroz termički krug analogan Ohmovom zakonu: temperatura odgovara naponu, toplinski tok snazi P (W), a termički otpor R_θ (°C/W) električnom otporu. Silicijski spoj ne smije prijeći T_J(max) (tipično 125–150 °C).',
    keySpecs: [
      'TO-220 golo kućište bez hladnjaka ima R_θJA ≈ 62 °C/W — već pri 1.5 W temperatura spoja skače preko +90 °C iznad okoline!',
      'Termalna pasta ili silikonski podložak (mica/sil-pad) smanjuje R_θCS između kućišta i aluminijskog hladnjaka na 0.3–1.2 °C/W.',
      'Na PCB-u 1 kvadratni inč bakra (2 oz) s termalnim vijama spušta R_θJA SMD paketa na ~25–35 °C/W.',
    ],
    practicalChecklist: [
      'Ciljaj radnu T_J ispod 100–110 °C radi dugovječnosti elektrolitskih kondenzatora u blizini regulatora.',
      'Provjeri je li metalni tab kućišta TO-220/TO-247 spojen na Drain/Collector ili masu prije montaže na zajednički hladnjak!',
    ],
    schematicPreset: 'thermal',
  },
  {
    id: 'doc-phy-em-waves',
    title: 'Fizika elektromagnetizma: Prijenosne linije, valna duljina i skin-efekt',
    domain: 'Fizika',
    category: 'Fizika',
    formulaSummary: 'λ = c / (f·√ε_r) · δ = √(ρ / (π·f·μ₀))',
    summary:
      'Kada je duljina bakrenog voda veća od ~λ/10 signala (ili vrijeme uspona t_r kraće od 2× vremena propagacije), vod se više ne ponaša kao jednostavna žica nego kao prijenosna linija s valnom impedancijom (obično 50 Ω). Istovremeno, na visokim frekvencijama skin-efekt potiskuje struju uz samu površinu vodiča.',
    keySpecs: [
      'Na standardnom FR-4 supstratu (ε_r ≈ 4.3), signal putuje brzinom ~14.5 cm/ns (~150 mm/ns), pa je λ/4 za 2.4 GHz Wi-Fi/BLE oko 15 mm.',
      'Skin-dubina bakra iznosi ~660 µm na 10 kHz (važno za zvučničke kabele i transformatore), ~6.6 µm na 100 MHz i ~1.3 µm na 2.4 GHz.',
      'Brzi digitalni rubovi (t_r = 1 ns na SPI/clock liniji) sadrže harmonike do f_knee ≈ 0.35 / t_r = 350 MHz, bez obzira na niski osnovni takt!',
    ],
    practicalChecklist: [
      'Drži antenske 50 Ω vodove na PCB-u što kraćima, bez pravih kutova i s neprekinutim ground slojem (osim ispod same antene).',
      'Za smanjenje skin i proximity gubitaka u visoko-frekventnim transformatorima koristi Litz žicu.',
    ],
    schematicPreset: 'em_wave',
  },
  {
    id: 'doc-cs-dsp-adc',
    title: 'Računarstvo i DSP: Nyquist, kvantizacija (ADC/DAC) i digitalni filtri',
    domain: 'Računarstvo',
    category: 'Računarstvo',
    formulaSummary: 'f_s ≥ 2·f_max · SNR ≈ 6.02·N + 1.76 dB · LSB = V_ref / 2^N',
    summary:
      'Pretvorba analognog napona u digitalne uzorke zahtijeva diskretizaciju u vremenu (uzorkovanje brzinom f_s) i amplitudi (kvantizacija na N bita). Svaka frekvencija iznad Nyquistove granice (f_s / 2) preslikava se natrag u korisni pojas kao aliasing izobličenje ako ispred ADC-a nema analognog anti-aliasing filtra.',
    keySpecs: [
      '12-bitni MCU ADC (3.3 V): 4096 razina, 1 LSB = 0.806 mV, teoretski SNR = 74 dB (u praksi ENOB ~10–11 bita zbog šuma).',
      '24-bitni audio I2S kodek (48 kHz): teoretski dinamički raspon 146 dB (stvarni ~105–120 dB), stream = 2.304 Mbps za stereo.',
      'FIR filtri imaju linearnu fazu i uvijek su stabilni, dok IIR (biquad) filtri oponašaju analogne RC/Butterworth filtre uz puno manje računanja.',
    ],
    practicalChecklist: [
      'Uvijek stavi RC anti-aliasing filtar na ADC ulaz prije uzorkovanja senzora ili zvuka.',
      'Za audio DSP na STM32/ESP32 koristi fixed-point (Q15/Q31) ili hardverski FPU (float32) i DMA ping-pong buffere.',
    ],
    schematicPreset: 'adc_dac',
  },
  {
    id: 'doc-cs-mcu-buses',
    title: 'Računarstvo i ugrađeni sustavi: MCU tajmeri, PWM, DMA i sabirnice',
    domain: 'Računarstvo',
    category: 'Računarstvo',
    formulaSummary: 'f_PWM = f_CLK / (PSC · (ARR + 1)) · Rezolucija = log₂(ARR + 1)',
    summary:
      'Moderan rad s elektroničkim komponentama oslanja se na mikrokontrolere (STM32, ESP32, RP2040). Hardverski tajmeri i DMA (Direct Memory Access) omogućuju generiranje preciznog PWM-a, čitanje ADC-a i slanje audio/display okvira bez blokiranja glavne petlje procesora.',
    keySpecs: [
      'PWM i razlučivost: Veći ARR daje finiju regulaciju (npr. ARR=1023 → 10 bita), ali spušta f_PWM; kod 168 MHz takta 12-bit PWM radi na 41 kHz (iznad čujnog praga).',
      'Prekidi (ISR): U prekidnu rutinu stavi samo postavljanje zastavice ili upis u ring-buffer; nikad ne zovi printf, delay ili sporu I2C komunikaciju iz ISR-a.',
      'Sabirnice: UART (asinkrono, TX/RX), I2C (2 žice, adrese, do ~1 MHz), SPI (4 žice, full-duplex, 10–80 MHz), I2S (kontinuirani stereo PCM).',
    ],
    practicalChecklist: [
      'Postavi RC niskopropusni filtar ako PWM koristiš kao jednostavni DAC (biraj f_PWM najmanje 20× veću od željene širine pojasa).',
      'Kod SPI-ja na 20+ MHz koristi kratke žice i provjeri CPOL/CPHA mod u datasheetu čipa.',
    ],
    schematicPreset: 'pwm_timer',
  },
];

export const MUSIC_HISTORY_DOCS: MusicHistoryEntry[] = [
  {
    id: 'mus-baroque',
    era: 'Barok i klasicizam',
    period: '1600. – 1750.',
    title: 'Barok, polifonija i temperirana ugodba',
    keyFigures: 'Johann Sebastian Bach, Claudio Monteverdi, Antonio Vivaldi, George Frideric Handel',
    signatureTech: 'Čembalo, orgulje s cijevima, basso continuo, dobro ugođena temperacija',
    summary:
      'Barok je uspostavio tonalitet kakav danas poznajemo i doveo kontrapunkt (višeglasje neovisnih melodijskih linija) do matematičke savršenosti. Bachov "Dobro ugođeni klavir" dokazao je da ugodba podjelom oktave na 12 jednakih polutonova omogućuje sviranje u svim 24 dur i mol tonaliteta.',
    harmonicNotes: [
      'Fuga: stroga imitacijska forma temeljena na temi (dux), odgovoru (comes) na kvinti i kontrasubjektu.',
      'Basso continuo: basovska linija s brojčanim oznakama akorada (preteča modernih chord chartova).',
      'Sekvence u krugu kvinti postale su temelj i u današnjoj pop, jazz i elektroničkoj glazbi.',
    ],
    recommendedListening: 'J.S. Bach — Toccata i fuga u d-molu; Goldberg varijacije (BWV 988)',
  },
  {
    id: 'mus-classical',
    era: 'Barok i klasicizam',
    period: '1750. – 1820.',
    title: 'Klasicizam, sonatna forma i simfonijski orkestar',
    keyFigures: 'Wolfgang Amadeus Mozart, Joseph Haydn, Ludwig van Beethoven',
    signatureTech: 'Fortepiano (dinamički udarni mehanizam), standardizacija gudačkog kvarteta i puhačke sekcije',
    summary:
      'Klasicizam zamjenjuje gusti barokni kontrapunkt jasnom homofonijom — pjevnom melodijom uz strukturiranu pratnju — i uvodi sonatnu formu (ekspozicija, provedba, repriza), koja po dramatskoj napetosti odgovara strukturi suvremene filmske glazbe.',
    harmonicNotes: [
      'Kontrast tonike (I) i dominante (V) kao glavni motor glazbene drame.',
      'Beethoven širi dinamički raspon i modulira u udaljene tercne srodne tonalitete.',
    ],
    recommendedListening: 'W.A. Mozart — Simfonija br. 40 u g-molu; L. van Beethoven — Simfonija br. 5 i br. 9',
  },
  {
    id: 'mus-romantic',
    era: 'Romantizam i impresionizam',
    period: '1820. – 1910.',
    title: 'Romantičarski kromatizam i Debussyjeva zvučna boja',
    keyFigures: 'Frédéric Chopin, Franz Liszt, Richard Wagner, Claude Debussy, Maurice Ravel',
    signatureTech: 'Moderni koncertni klavir sa željeznim okvirom, prošireni limeni puhači',
    summary:
      'Romantizam oslobađa ritam (rubato) i harmoniju gura do ruba tonaliteta kroz kromatske alteracije. Na prijelazu stoljeća Claude Debussy i Ravel fokus prebacuju na samu boju zvuka (timbre), cjelostepene ljestvice i paralelne akorde — izravna preteča ambijentalne glazbe.',
    harmonicNotes: [
      'Wagnerov "Tristan akord" odgađa razrješenje kroz višestruke disonance.',
      'Impresionizam koristi pentatoniku, cjelostepenu ljestvicu i nonine/undecime akorde bez klasične kadence.',
    ],
    recommendedListening: 'C. Debussy — Prélude à l’après-midi d’un faune; F. Chopin — Balada br. 1 u g-molu',
  },
  {
    id: 'mus-blues-jazz',
    era: 'Blues i jazz',
    period: '1900. – 1965.',
    title: 'Blues forma, Bebop i modalna jazz revolucija',
    keyFigures: 'Robert Johnson, Charlie Parker, Miles Davis, John Coltrane, Bill Evans',
    signatureTech: 'Fender Rhodes, Hammond B3 (tonewheel), cijevna pojačala, vrpčani snimači (Ampex)',
    summary:
      'Afroamerička tradicija uvela je 12-taktni blues, sinkopu (swing) i "blue notes" (snižena 3., 5. i 7. stupanj). Jazz se razvio od plesnog swinga preko brzog bebopa (II-V-I progresije) do modalnog jazza gdje se improvizira na jednom modusu (Dorian, Lydian) dulje vrijeme.',
    harmonicNotes: [
      'Tritonska supstitucija: zamjena dominantnog septakorda akordom udaljenim za triton (npr. G7 → Db7).',
      'Miles Davisov "Kind of Blue" (1959.) definira modalni pristup (So What koristi D Dorian i Eb Dorian).',
      'Blue Note zvuk inženjera Rudyja Van Geldera postavio je standard za blisku mikrofoniju i toplinu trake.',
    ],
    recommendedListening: 'Miles Davis — Kind of Blue; John Coltrane — A Love Supreme',
  },
  {
    id: 'mus-electronic-moog',
    era: 'Elektronička revolucija',
    period: '1960. – 1977.',
    title: 'Musique Concrète, Buchla, Minimoog i Krautrock',
    keyFigures: 'Pierre Schaeffer, Wendy Carlos, Robert Moog, Don Buchla, Kraftwerk, Tangerine Dream',
    signatureTech: 'Minimoog Model D (24 dB/oct ladder VCF), ARP 2600, Mellotron, analogni sekvenceri',
    summary:
      'Elektronika prestaje biti samo laboratorijski eksperiment i postaje ekspresivni instrument. Robert Moog spaja naponski upravljane oscilatore (VCO), legendarni tranzistorski niskopropusni filtar (VCF) i ADSR ovojnice s klavijaturom, dok Don Buchla razvija West Coast sintezu (wavefolding, low-pass gate).',
    harmonicNotes: [
      'East Coast (Moog): suptraktivna sinteza — bogati valni oblici (saw/square) oblikovani rezonantnim filtrom.',
      'West Coast (Buchla): aditivno/FM oblikovanje jednostavnog sinusnog vala putem wavefoldera.',
      'Kraftwerk uvodi motorik puls i preciznu sekvenciranu repetitivnost koja rađa techno, synth-pop i electro.',
    ],
    recommendedListening: 'Wendy Carlos — Switched-On Bach; Kraftwerk — Autobahn & Trans-Europe Express',
  },
  {
    id: 'mus-drum-machines-fm',
    era: 'Ritam mašine i digitalija',
    period: '1978. – 1989.',
    title: 'Roland TR-808/909, MIDI standard i Yamaha DX7 FM sinteza',
    keyFigures: 'Ikutaro Kakehashi, Dave Smith, John Chowning, Juan Atkins, Yellow Magic Orchestra',
    signatureTech: 'Roland TR-808 (Bridge-T oscilatori), TB-303, MIDI 1.0 (1983.), Yamaha DX7 (6-OP FM)',
    summary:
      'Godina 1983. donosi MIDI 1.0 protokol (31.25 kBaud serijska strujna petlja s optokaplerom) kojim instrumenti različitih proizvođača napokon komuniciraju. Istovremeno, "neuspješna" analogna ritam mašina TR-808 zbog svog masivnog sub-basa iz bridged-T oscilatora postaje temelj hip-hopa i elektroničke glazbe.',
    harmonicNotes: [
      'TR-808 kick koristi prigušeni sinusni bridged-T oscilator s kratkim klikom na početku.',
      'TB-303 koristi 18 dB/oct (3-polni efektivno) diodni ladder filtar koji stvara acid squelch rezonanciju.',
      'FM sinteza (Yamaha DX7): modulacija faze/frekvencije nositelja stvara kompleksne metalne i zvonaste harmonike.',
    ],
    recommendedListening: 'Yellow Magic Orchestra — Solid State Survivor; Derrick May — Strings of Life',
  },
  {
    id: 'mus-modern-dsp',
    era: 'Suvremena produkcija',
    period: '1990. – danas',
    title: 'Sampling, Akai MPC, DAW DSP i Eurorack preporod',
    keyFigures: 'J Dilla, Aphex Twin, Boards of Canada, Daft Punk, Dieter Doepfer',
    signatureTech: 'Akai MPC3000 (12-bit/16-bit swing), VST/DSP algoritmi, Eurorack (3U ±12V), hibridni analogni studiji',
    summary:
      'Digitalni sampler (Akai MPC, E-mu SP-1200) pretvorio je kratke isječke vinila u nove instrumente s ljudskim mikro-tajmingom ("unquantized swing"). Danas produkcija spaja precizan DAW DSP i oživljeni modularni Eurorack format (±12 V napajanje, 1V/Oct CV/Gate).',
    harmonicNotes: [
      'Microtiming (J Dilla feel): namjerno pomicanje snare/kick udaraca nekoliko milisekundi ispred ili iza mreže.',
      'Eurorack standard: 3U visina, ±12 V i +5 V napajanje, 3.5 mm mono patch kabeli za CV i audio.',
      'Sidechain kompresija i paralelna saturacija postaju standard za prostornu čistoću miksa.',
    ],
    recommendedListening: 'J Dilla — Donuts; Boards of Canada — Music Has the Right to Children',
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  ownerId: 'local-guest',
  displayName: 'Prijatelj',
  communicationStyle: 'direct',
  unitsPreference: 'metric_e24',
  skillLevelElectronics: 'intermediate',
  skillLevelMusic: 'producer',
  customRules:
    'Daj točne tehničke podatke bez uljepšavanja. Uvijek predloži standardne E24 vrijednosti, provjeri snagu otpornika i poveži savjete s mojim projektima.',
};

export const DEFAULT_INTERESTS: UserInterest[] = [
  {
    id: 'int-1',
    ownerId: 'local-guest',
    name: 'Analogni sintisajzeri i VCF filtri',
    category: 'electronics',
    detail: 'DIY Eurorack moduli, 12V/±12V napajanja, op-amp i OTA topologije.',
    weight: 'primary',
  },
  {
    id: 'int-2',
    ownerId: 'local-guest',
    name: 'ESP32 i I2S audio elektronika',
    category: 'gear',
    detail: 'Mikrokontroleri za MIDI kontrolere, OLED ekrane i PCM5102A DAC.',
    weight: 'primary',
  },
  {
    id: 'int-3',
    ownerId: 'local-guest',
    name: 'Elektronička glazba 70-ih i analogna produkcija',
    category: 'music',
    detail: 'Krautrock, rani Moog, Roland TR-808/909, modularni sekvenceri i modalni jazz.',
    weight: 'primary',
  },
];

export const DEFAULT_TASKS: DailyTask[] = [
  {
    id: 'task-1',
    ownerId: 'local-guest',
    title: 'Izračunati RC niskopropusni filtar za DAC izlaz (fc ≈ 22 kHz)',
    category: 'electronics',
    priority: 'high',
    completed: false,
    dueLabel: 'Danas · 17:00',
    notes: 'Koristiti metal-film otpornike i NP0/C0G kondenzator da nema izobličenja.',
  },
  {
    id: 'task-2',
    ownerId: 'local-guest',
    title: 'Naručiti TL072, NE5532 i 100 nF keramičke kondenzatore',
    category: 'parts',
    priority: 'medium',
    completed: false,
    dueLabel: 'Sutra',
    notes: 'Provjeriti zalihe 10 kΩ i 4.7 kΩ E24 otpornika.',
  },
  {
    id: 'task-3',
    ownerId: 'local-guest',
    title: 'Proučiti Roland TR-808 bridged-T shemu i postaviti 124 BPM delay',
    category: 'music',
    priority: 'low',
    completed: false,
    dueLabel: 'Vikend',
    notes: 'Spojiti u DAW-u i testirati 1/8D delay na sint liniji.',
  },
];

export const DEFAULT_NOTES: KnowledgeNote[] = [
  {
    id: 'note-1',
    ownerId: 'local-guest',
    domain: 'electronics',
    title: 'Audio RC rekonstrukcijski filtar na izlazu DAC-a',
    summary:
      'R = 1.5 kΩ (E24) + C = 4.7 nF NP0 daje graničnu frekvenciju 22.57 kHz uz nisku izlaznu impedanciju i minimalan fazni pomak u čujnom pojasu.',
    specLine: 'R = 1.5 kΩ · C = 4.7 nF · fc = 22.57 kHz',
  },
  {
    id: 'note-2',
    ownerId: 'local-guest',
    domain: 'music',
    title: 'Switched-On Bach & Moog 24 dB/oct Ladder Filter',
    summary:
      'Wendy Carlos je 1968. pokazala da se polifoni barokni kontrapunkt može oblikovati suptraktivnom sintezom pomoću 4-polnog tranzistorskog filtra.',
    specLine: '1968 · Moog Modular · -24 dB/oktavi',
  },
];
