export type WorkspaceTab =
  | 'assistant'
  | 'tasks'
  | 'electronics'
  | 'music'
  | 'profile';

export type AssistantMode =
  | 'unified'
  | 'general'
  | 'electronics'
  | 'physics'
  | 'cs'
  | 'music';

export type ModelSpeed = 'fast' | 'balanced' | 'deep';

export type CommunicationStyle = 'direct' | 'mentor' | 'concise';
export type UnitsPreference = 'metric_e24' | 'metric_e96' | 'imperial';
export type ElectronicsSkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type MusicSkillLevel = 'listener' | 'producer' | 'theorist';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email?: string;
  communicationStyle: CommunicationStyle;
  unitsPreference: UnitsPreference;
  skillLevelElectronics: ElectronicsSkillLevel;
  skillLevelMusic: MusicSkillLevel;
  customRules: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type InterestCategory =
  | 'electronics'
  | 'electrical'
  | 'physics'
  | 'cs'
  | 'music'
  | 'workflow'
  | 'gear';
export type InterestWeight = 'primary' | 'secondary';

export interface UserInterest {
  id: string;
  ownerId: string;
  name: string;
  category: InterestCategory;
  detail: string;
  weight: InterestWeight;
  createdAtMs?: number;
}

export type TaskCategory =
  | 'electronics'
  | 'electrical'
  | 'physics'
  | 'cs'
  | 'music'
  | 'personal'
  | 'parts';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface DailyTask {
  id: string;
  ownerId: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  completed: boolean;
  dueLabel: string;
  notes: string;
  createdAtMs?: number;
}

export interface KnowledgeNote {
  id: string;
  ownerId: string;
  domain: 'electronics' | 'electrical' | 'physics' | 'cs' | 'music';
  title: string;
  summary: string;
  specLine: string;
  createdAtMs?: number;
}

export interface Conversation {
  id: string;
  ownerId: string;
  title: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SchematicSpec {
  kind:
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
  title?: string;
  type?: 'lowpass' | 'highpass';
  topology?: 'inverting' | 'noninverting';
  resistanceOhms?: number;
  capacitanceNf?: number;
  inductanceMh?: number;
  r1Ohms?: number;
  r2Ohms?: number;
  capacitanceUf?: number;
  rInOhms?: number;
  rFeedbackOhms?: number;
  vInVolts?: number;
  vSupplyVolts?: number;
  loadOhms?: number;
  impedanceOhms?: number;
  crossoverHz?: number;
  order?: 1 | 2;
  voltageRms?: number;
  currentRms?: number;
  powerFactor?: number;
  phases?: 1 | 3;
  cableLengthM?: number;
  cableAreaMm2?: number;
  powerWatts?: number;
  ambientTempC?: number;
  maxJunctionTempC?: number;
  rJcCPerW?: number;
  rCsCPerW?: number;
  frequencyMhz?: number;
  permittivityEr?: number;
  bits?: number;
  vRefVolts?: number;
  sampleRateHz?: number;
  channels?: number;
  clockMhz?: number;
  prescaler?: number;
  arrTop?: number;
}

export interface CalcBlockSpec {
  title: string;
  formula?: string;
  steps?: string[];
  result: string;
  recommendation?: string;
}

export interface ChatMediaItem {
  id: string;
  type: 'link' | 'video' | 'video_file' | 'image' | 'pdf' | 'schematic';
  title: string;
  url?: string;
  videoId?: string;
  domain?: string;
  imageDataUrl?: string;
  fileDataUrl?: string;
  mimeType?: string;
  sizeBytes?: number;
  schematic?: SchematicSpec;
  createdAtMs: number;
  conversationId?: string;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  mode: AssistantMode;
  content: string;
  media?: ChatMediaItem[];
  modelUsed: string;
  createdAtMs: number;
}

export interface ExtractedInsight {
  interests: Array<{
    name: string;
    category: InterestCategory;
    detail: string;
    weight: InterestWeight;
  }>;
  tasks: Array<{
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    dueLabel: string;
  }>;
}
