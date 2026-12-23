export type DoshaKey = 'vata' | 'pitta' | 'kapha';

export type QualityState = 'good' | 'degraded' | 'rejected' | 'missing';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type BaselineStatus = 'building' | 'ready';

export type DoshaSeverity = 'balanced' | 'mild' | 'elevated';

export type DoshaDirection = 'steady' | 'rising' | 'easing';

export type ThemeMode = 'dark' | 'light';

export type HeroMode = 'dosha_estimates' | 'core_signals';

export type TimeRange = 'W' | 'M' | '6M';

export type MetricId =
  | 'delta_t'
  | 'skin_temp'
  | 'ambient_temp'
  | 'ambient_humidity'
  | 'ambient_light'
  | 'resting_hr'
  | 'heart_rate'
  | 'hrv_trend'
  | 'steps'
  | 'activity_rhythm'
  | 'strap_contact'
  | 'vata_est'
  | 'pitta_est'
  | 'kapha_est';

export type ScenarioId =
  | 'normal_week'
  | 'baseline_building'
  | 'loose_strap'
  | 'missing_sync'
  | 'hot_day_high_ambient'
  | 'warm_skin_cool_ambient'
  | 'missed_checkin'
  | 'low_battery_charging'
  | 'conflicting_retake';

export type ConsentType = 'data_processing' | 'chatbot_context' | 'notifications' | 'location_opt_in';

export interface UserProfile {
  id: string;
  name: string;
  initials: string;
  ageRange: string;
  city: string;
  language: 'en' | 'en-hi';
  createdAt: string;
  routineStreakDays: number;
  onboardingCompleted: boolean;
}

export interface ConsentRecord {
  type: ConsentType;
  label: string;
  description: string;
  granted: boolean;
  timestamp: string;
  version: string;
  required?: boolean;
}

export interface SensorStatusItem {
  id: 'ppg' | 'imu' | 'fsr' | 'tmp119' | 'sht45' | 'veml7700';
  label: string;
  chip: string;
  detail: string;
  quality: QualityState;
  bars: 0 | 1 | 2 | 3;
  statusLabel: string;
}

export type BandPowerMode = 'perf_3led' | 'workout_green50' | 'daily_green25' | 'sleep_lp';

export interface DeviceState {
  id: string;
  name: string;
  firmwareVersion: string;
  hardwareRevision: string;
  pairedAt: string;
  lastSyncAt: string;
  lastSyncLabel: string;
  connectionState: 'connected' | 'syncing' | 'stale' | 'disconnected' | 'charging';
  batteryLevel: number;
  isCharging: boolean;
  usablePpgPercent: number;
  strapFit: QualityState;
  strapFitNote: string;
  locationLogsEnabled: boolean;
  hapticRemindersEnabled: boolean;
  dfuAvailable: string | null;
  powerMode?: BandPowerMode;
  bleMode?: 'simulated' | 'live_ble';
  bleFramesReceived?: number;
  sensors: SensorStatusItem[];
}

export interface QualityFlag {
  type: 'loose_strap' | 'motion' | 'low_signal' | 'vibration' | 'warm_up' | 'not_worn';
  label: string;
  start: string;
  end: string;
}

export interface MetricSample {
  id: string;
  metric: MetricId;
  value: number | null;
  unit: string;
  label: string;
  shortLabel: string;
  windowStart: string;
  windowEnd: string;
  quality: QualityState;
  qualityReason?: string;
  ambientTemp?: number | null;
  skinTemp?: number | null;
  humidity?: number | null;
  source: 'band' | 'derived' | 'checkin' | 'phone';
}

export interface BaselineBand {
  metric: MetricId;
  low: number;
  mid: number;
  high: number;
  unit: string;
  daysOfData: number;
  targetDays: number;
  status: BaselineStatus;
}

export interface MetricSeries {
  metric: MetricId;
  title: string;
  shortTitle: string;
  unit: string;
  sensorLabel: string;
  description: string;
  chartType: 'line' | 'bar';
  colorVar: string;
  disclaimer: string;
  learnLessonId: string;
  baseline: BaselineBand;
  W: MetricSample[];
  M: MetricSample[];
  '6M': MetricSample[];
  priorWeekAvg: number | null;
  priorMonthAvg: number | null;
  narrativeW: string;
  narrativeM: string;
  narrative6M: string;
}

export interface PrakritiQuestion {
  id: string;
  domain: 'Body frame' | 'Skin & hair' | 'Digestion & appetite' | 'Sleep' | 'Energy & temperament' | 'Response to climate';
  weight: number;
  prompt: string;
  options: {
    id: string;
    label: string;
    hint: string;
    dosha: DoshaKey;
  }[];
}

export interface PrakritiResult {
  id: string;
  vata: number;
  pitta: number;
  kapha: number;
  typeLabel: string;
  classification: 'single' | 'dual' | 'tridoshic';
  questionnaireVersion: string;
  takenAt: string;
  takenLabel: string;
  source: 'questionnaire' | 'practitioner_reviewed';
  summary: string;
  answers: Record<string, string>;
  conflictNote?: string;
}

export interface CheckInQuestion {
  id: 'digestion' | 'bowels' | 'sleep' | 'energy' | 'mind' | 'skin_body';
  title: string;
  prompt: string;
  options: {
    id: string;
    label: string;
    detail: string;
    weights: Partial<Record<DoshaKey, number>>;
  }[];
}

export interface WeeklyCheckIn {
  id: string;
  weekStart: string;
  completedAt: string;
  displayDate: string;
  windowDays: 7 | 14;
  answers: Record<string, string>;
  notes?: string;
}

export interface VikritiAssessment {
  id: string;
  generatedAt: string;
  displayDate: string;
  status: 'active' | 'still_learning';
  confidence: ConfidenceLevel;
  confidenceReason: string;
  directions: Record<DoshaKey, DoshaDirection>;
  estimates: Record<DoshaKey, number>;
  severity: Record<DoshaKey, DoshaSeverity>;
  contributingAnswers: string[];
  contributingBandTrends: string[];
  summary: string;
  limits: string;
}

export interface ContributorItem {
  id: string;
  label: string;
  subtitle: string;
  valueLabel: string;
  bars: 1 | 2 | 3;
  tone: 'sage' | 'sand' | 'terracotta' | 'muted';
  linkedMetric?: MetricId;
  linkedSource: 'band' | 'checkin';
}

export interface InsightCardData {
  id: string;
  dosha?: DoshaKey;
  title: string;
  headline: string;
  observed: string;
  userReported: string;
  comparedWith: string;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  mayMean: string;
  doesNotMean: string;
  suggestions: string[];
  learnLessonId: string;
  whenToSeekCare: string;
  updatedLabel: string;
  helpful?: boolean | null;
}

export type ActivityCategory =
  | 'walking'
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'weightlifting'
  | 'strength'
  | 'hiit'
  | 'badminton'
  | 'cricket'
  | 'football'
  | 'basketball'
  | 'tennis'
  | 'hiking'
  | 'yoga'
  | 'pranayama'
  | 'rest'
  | 'outdoor';

export interface ActivityEntry {
  id: string;
  title: string;
  category: ActivityCategory;
  valueChip: string;
  chipTone: 'sage' | 'sand' | 'terracotta';
  timeRange: string;
  durationMin: number;
  steps?: number;
  avgHr?: number;
  caloriesEst?: number;
  distanceKm?: number;
  laps?: number;
  setsCount?: number;
  gamesCount?: number;
  intensity?: 'easy' | 'moderate' | 'vigorous';
  locationTagged?: boolean;
  wornOn?: 'left_wrist' | 'right_wrist';
  notes?: string;
  dateOffset: number;
}

export interface RhythmLogItem {
  id: string;
  section: 'daytime' | 'nighttime' | 'status';
  label: string;
  detail: string;
  done: boolean;
  linkedDosha?: DoshaKey;
  followUp?: string;
}

export interface DailyRhythmLog {
  dateKey: string;
  items: RhythmLogItem[];
  notes: string;
  savedAt: string;
}

export interface WeeklyPlanItem {
  id: string;
  title: string;
  cadence: string;
  daysDone: number;
  targetDays: number;
  doneToday: boolean;
  description: string;
}

export interface HapticReminder {
  id: string;
  label: string;
  time: string;
  pattern: 'gentle_pulse' | 'double_tap' | 'long_wave';
  enabled: boolean;
  days: string;
  description: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  type: 'insight' | 'sync' | 'checkin' | 'lesson' | 'fit' | 'battery';
  read: boolean;
  actionRoute?: ScreenRoute;
  actionLabel?: string;
}

export interface EvidenceRef {
  label: string;
  detail: string;
  freshness: string;
  confidence: ConfidenceLevel;
  qualityNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  evidence?: EvidenceRef;
  limits?: string;
  escalation?: boolean;
  quickReplies?: string[];
  lessonId?: string;
  lessonTitle?: string;
  glossaryTerm?: string;
  feedback?: 'up' | 'down' | null;
}

export interface ChatThread {
  id: string;
  title: string;
  contextLabel: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface AskContext {
  label: string;
  screenName: string;
  dosha?: DoshaKey;
  metric?: MetricId;
  insightId?: string;
  lessonId?: string;
  prefillPrompt?: string;
}

export interface LessonQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonItem {
  id: string;
  code: string; // E01..E12
  title: string;
  category: 'Basics' | 'Constitution' | 'Your Data' | 'Daily Rhythm' | 'Seasons';
  format: 'Micro-lesson' | 'Article' | 'Guide' | 'Card';
  durationLabel: string;
  triggerLabel: string;
  status: 'Draft · Pending practitioner review' | 'Draft';
  summary: string;
  bodyParagraphs: string[];
  keyTakeaways: string[];
  relatedTerms: string[];
  quiz: LessonQuiz;
}

export interface LessonProgress {
  completed: boolean;
  quizAnswered?: number;
  quizCorrect?: boolean;
  completedAt?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  devanagari?: string;
  pronunciation: string;
  shortDef: string;
  fullDef: string;
  category: 'Ayurveda' | 'Band & Signals' | 'App Concepts';
  relatedLessonId?: string;
}

export interface TodayConfig {
  heroMode: HeroMode;
  showSignalAndPrakriti: boolean;
  showCoachNote: boolean;
  showCoreVitals: boolean;
  showDailyOutlook: boolean;
  showActivities: boolean;
  showSeasonalNote: boolean;
  showWeeklyCheckInCard: boolean;
}

export type MainTab = 'today' | 'trends' | 'learn' | 'you' | 'activities';

export type TasteTag = 'sweet' | 'sour' | 'salty' | 'pungent' | 'bitter' | 'astringent';

export interface FoodLogEntry {
  id: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  time: string;
  description: string;
  hasPhotoPreview?: boolean;
  heaviness: 'light' | 'balanced' | 'heavy';
  tastes: TasteTag[];
  spicy: number;
  oily: number;
  dairy: boolean;
  caffeine: boolean;
  highSugar: boolean;
  alcohol: boolean;
  dateKey: string;
}

export interface MorningCheckIn {
  dateKey: string;
  refreshed: number;
  sleepFeel: number;
  wokeAtNight: boolean;
  energy: number;
  mood: 'Calm' | 'Steady' | 'Restless' | 'Low' | 'Focused';
  state: 'Rested' | 'Neutral' | 'Tired';
  savedAt: string;
}

export interface EveningCheckIn {
  dateKey: string;
  stress: number;
  anxiety: number;
  irritability: number;
  digestion: 'Comfortable' | 'Irregular' | 'Sharp / Acidic' | 'Heavy / Slow';
  bloating: boolean;
  acidity: boolean;
  bowels: 'Regular' | 'Dry / Slow' | 'Loose / Urgent' | 'Heavy';
  motivation: number;
  activeFeel: number;
  followedRoutine: boolean;
  notes?: string;
  savedAt: string;
}

export interface SleepSnapshot {
  durationLabel: string;
  durationHours: number;
  bedTime: string;
  wakeTime: string;
  regularityLabel: string;
  movementEvents: number;
  overnightRhr: number;
  overnightHrv: number;
  overnightSkinDelta: string;
  weeklyHours: { day: string; hours: number | null }[];
}

export interface DoshaFactorItem {
  id: string;
  category: string;
  label: string;
  source: 'wearable' | 'reported' | 'environment';
  detail: string;
}

export type ScreenRoute =
  | { name: 'onboarding'; step?: number }
  | { name: 'today' }
  | { name: 'trends'; metric?: MetricId; range?: TimeRange }
  | { name: 'learn'; category?: string }
  | { name: 'you' }
  | { name: 'dosha_detail'; dosha: DoshaKey }
  | { name: 'ring_detail'; ring: 'readiness' | 'movement' | 'routine' }
  | { name: 'metric_detail'; metric: MetricId }
  | { name: 'insight_detail'; insightId: string }
  | { name: 'weekly_checkin' }
  | { name: 'daily_checkin'; period?: 'morning' | 'evening' }
  | { name: 'food_diary' }
  | { name: 'sleep' }
  | { name: 'mood_wellness' }
  | { name: 'reports'; period?: 'weekly' | 'monthly' }
  | { name: 'blueprint' }
  | { name: 'vikriti_result' }
  | { name: 'daily_outlook' }
  | { name: 'lesson'; lessonId: string }
  | { name: 'glossary'; highlightTerm?: string }
  | { name: 'flashcards'; initialTab?: 'study' | 'match' | 'quiz'; initialDeck?: string }
  | { name: 'rhythm_log' }
  | { name: 'live_activity'; category?: ActivityCategory }
  | { name: 'add_activity'; category?: ActivityCategory }
  | { name: 'activity_detail'; activityId: string }
  | { name: 'prakriti_quiz'; isRetake?: boolean }
  | { name: 'prakriti_result' }
  | { name: 'balance_history' }
  | { name: 'device' }
  | { name: 'fit_calibration' }
  | { name: 'ble_contract' }
  | { name: 'hardware_cad' }
  | { name: 'engineering_lab'; tab?: 'replay' | 'power' | 'experiments' | 'spice' | 'pcb' }
  | { name: 'ayurveda_hub'; tab?: 'clock' | 'agni' | 'seasons' | 'kitchen' | 'breath' }
  | { name: 'haptics' }
  | { name: 'notifications' }
  | { name: 'privacy' }
  | { name: 'customize_today' }
  | { name: 'weekly_plan' }
  | { name: 'seasonal_note' }
  | { name: 'ask_full'; threadId?: string }
  | { name: 'activities' };

export interface DaySummarySnapshot {
  offset: number; // 0 = Today, -1 = Yesterday, etc.
  label: string;
  dateShort: string;
  hasData: boolean;
  missingReason?: string;
  vataPct: number | null;
  pittaPct: number | null;
  kaphaPct: number | null;
  restingHr: number | null;
  hrvTrend: number | null;
  skinTemp: number | null;
  ambientTemp: number | null;
  humidity: number | null;
  deltaT: number | null;
  steps: number | null;
  activeMinutes: number | null;
  readiness: number | null;
  routinePct: number;
  usablePpgPct: number;
  activityPattern: 'Steady' | 'Slightly uneven' | 'Uneven' | 'No data';
}

export interface AroviaState {
  theme: ThemeMode;
  scenario: ScenarioId;
  user: UserProfile;
  consents: ConsentRecord[];
  device: DeviceState;
  prakriti: PrakritiResult;
  prakritiHistory: PrakritiResult[];
  checkIns: WeeklyCheckIn[];
  vikriti: VikritiAssessment;
  vikritiHistory: VikritiAssessment[];
  rhythmLogs: Record<string, DailyRhythmLog>;
  activities: ActivityEntry[];
  weeklyPlan: WeeklyPlanItem[];
  haptics: HapticReminder[];
  notifications: AppNotification[];
  chatThreads: ChatThread[];
  activeThreadId: string;
  lessonProgress: Record<string, LessonProgress>;
  insightRatings: Record<string, boolean | null>;
  todayConfig: TodayConfig;
  selectedDateOffset: number;
  hintDevanagari: boolean;
  hydrationMl: number;
  hydrationHistory: number[];
  sleepTargetTime: string;
  unitSystem: 'metric' | 'imperial';
  foodLogs: FoodLogEntry[];
  morningCheckIn: MorningCheckIn | null;
  eveningCheckIn: EveningCheckIn | null;
  blueprintChecked: Record<string, boolean>;
  manualSleepOverride?: {
    dateKey: string;
    durationHours: number;
    bedTime: string;
    wakeTime: string;
    note?: string;
  } | null;
  agniState?: 'sama' | 'vishama' | 'tikshna' | 'manda';
  tongueObservation?: { id: string; dateKey: string; label: string } | null;
  backendSyncEnabled?: boolean;
}
