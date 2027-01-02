export type Lang = 'hi' | 'en';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  language: Lang;
  district: string | null;
  targetExam: string | null;
  showOnLeaderboard: boolean;
}
export interface Me extends User {
  entitlements: Array<{ id: string; planId: string; endsAt: string }>;
}
export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
  endedOtherSession: boolean;
}
export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ExamPaper {
  id: string;
  code: string;
  stage: string;
  nameEn: string;
  nameHi: string;
  questionCount: number;
  totalMarks: number;
  durationMin: number;
  correctMarks: number;
  negativeFraction: number;
  qualifyingPct: number | null;
  qualifyingPctReserved: number | null;
  countsTowardMerit: boolean;
}
export interface Exam {
  id: string;
  nameEn: string;
  nameHi: string;
  shortEn: string;
  shortHi: string;
  hasMains: boolean;
  patternVerified: boolean;
  papers: ExamPaper[];
}

export type TestKind = 'diagnostic' | 'mock' | 'topic' | 'subject' | 'pyq' | 'csat' | 'sectional' | 'daily' | 'live';

export interface TestListItem {
  id: string;
  titleEn: string;
  titleHi: string;
  examId: string;
  kind: TestKind;
  mode: 'static' | 'live';
  access: 'free' | 'paid';
  subjectCode: string | null;
  topicCode: string | null;
  pyqYear: number | null;
  area?: string | null;
  sort?: number;
  durationMin: number;
  questionCount: number;
  maxScore: number;
  sectionalTimers: boolean;
  startsAt: string | null;
  endsAt: string | null;
  resultReleaseAt: string | null;
  live: boolean;
  /** Pay-per-test price in paise; set = this test is bought on its own (a plan does not open it). */
  pricePaise?: number | null;
  purchased?: boolean;
  locked: boolean;
  mine: { attempts: number; inProgressAttemptId: string | null; bestScore: number | null };
}
export interface Page<T> {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
}
export interface TestDetail {
  finishAt?: string | null;
  leaderboardAt?: string | null;
  id: string;
  titleEn: string;
  titleHi: string;
  examId: string;
  kind: TestKind;
  mode: 'static' | 'live';
  access: 'free' | 'paid';
  pricePaise?: number | null;
  locked: boolean;
  version: number;
  durationMin: number;
  questionCount: number;
  maxScore: number;
  scheme: { correctMarks: number; negativeFraction: number; qualifyingPct: number | null; qualifyingPctReserved: number | null; countsTowardMerit: boolean };
  sectionalTimers: boolean;
  sections: Array<{ position: number; nameEn: string; nameHi: string; durationMin: number | null; count: number }>;
  attemptLimit: number | null;
  startsAt: string | null;
  endsAt: string | null;
  resultReleaseAt: string | null;
  instructions: { en: string | null; hi: string | null };
  myAttempts: Array<{ id: string; status: string; attemptNo: number; isRanked: boolean; startedAt: string; submittedAt: string | null }>;
}

/** One language of a question as served during an attempt (no explanation, never the answer). */
export interface QuestionLang {
  stem?: string;
  options: string[];
  statements?: string[];
  prompt?: string;
  listA?: string[];
  listB?: string[];
  items?: string[];
  assertion?: string;
  reason?: string;
  /** only present in review (after the result is released) */
  explanation?: string;
}
export interface AttemptQuestion {
  qid: string;
  position: number;
  sectionPos: number;
  marks: number;
  type: 'single' | 'multi_statement' | 'match' | 'assertion_reason' | 'chronology' | 'passage';
  en?: QuestionLang;
  hi?: QuestionLang;
  passage: { en?: string; hi?: string } | null;
}
export interface AnswerState {
  qid: string;
  selected: number | null;
  visited: boolean;
  marked: boolean;
  timeSpentSec: number;
  seq: number;
}
export interface SectionWindow {
  position: number;
  start: string;
  end: string;
}
export interface AttemptView {
  attemptId: string;
  testId: string;
  versionId: string;
  title: { en: string; hi: string };
  status: 'in_progress' | 'submitted' | 'auto_submitted';
  isRanked: boolean;
  isPractice: boolean;
  serverTime: string;
  startedAt: string;
  deadlineAt: string;
  remainingSec: number;
  scheme: { correctMarks: number; negativeFraction: number; sectionalTimers: boolean };
  instructions: { en: string | null; hi: string | null };
  sections: Array<{ position: number; nameEn: string; nameHi: string; durationMin: number | null; count: number }>;
  sectionWindows: SectionWindow[] | null;
  openSection: number | null;
  state: { currentIndex: number; currentSection: number; language: Lang; seq: number; answers: AnswerState[] };
  questions: AttemptQuestion[];
}
export interface AnswerWrite {
  qid: string;
  selected?: number | null;
  visited?: boolean;
  marked?: boolean;
  timeSpentSec?: number;
  seq: number;
}
export interface SaveStateBody {
  seq: number;
  currentIndex?: number;
  currentSection?: number;
  language?: Lang;
  answers: AnswerWrite[];
}
export interface SaveStateResult {
  saved: number;
  rejected: Array<{ qid: string; reason: string }>;
  serverTime: string;
  deadlineAt: string;
  remainingSec: number;
  openSection: number | null;
  sectionWindows: SectionWindow[] | null;
}

export interface ResultNotReleased {
  attemptId: string;
  testId: string;
  status: string;
  released: false;
  resultReleaseAt: string;
  isRanked: boolean;
  submittedAt: string | null;
}
export interface ResultReleased {
  attemptId: string;
  testId: string;
  status: string;
  finalizedBy: string | null;
  submittedAt: string | null;
  isRanked: boolean;
  released: true;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  attempted: number;
  negativeDeducted: number;
  accuracyPct: number;
  timeSpentSec: number;
  qualifying: { requiredPct: number; requiredPctReserved: number | null; general: boolean | null; reserved: boolean | null; countsTowardMerit: boolean } | null;
  rank: number | null;
  percentile: number | null;
  rankedAttempters: number;
  comparison: { topperScore: number | null; averageScore: number | null; averageAccuracyPct: number | null };
  sections: Array<{ position: number; nameEn: string; nameHi: string; score: number; maxScore: number; correct: number; wrong: number; skipped: number }>;
  topics: Array<{ code: string; nameEn: string; nameHi: string; attempted: number; correct: number; wrong: number; marks: number; timeSec: number; accuracyPct: number | null }>;
  questionTimes: Array<{ qid: string; position: number; timeSpentSec: number }>;
}
export type AttemptResultView = ResultNotReleased | ResultReleased;

export interface ReviewQuestion extends Omit<AttemptQuestion, 'en' | 'hi'> {
  questionId: string;
  en?: QuestionLang;
  hi?: QuestionLang;
  correctOption: number;
  selected: number | null;
  marked: boolean;
  timeSpentSec: number;
  outcome: 'correct' | 'wrong' | 'skipped';
  marksAwarded: number;
  topicCode: string;
  difficulty: number;
}
export interface Review {
  attemptId: string;
  questions: ReviewQuestion[];
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatarUrl: string | null;
  score: number;
  maxScore?: number;
  tests?: number;
  timeSpentSec: number;
  isMe: boolean;
}

// ---------------------------------------------------------------- home
export interface Announcement {
  id: string;
  kind: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  examId: string | null;
  linkUrl: string | null;
  pinned: boolean;
  publishedAt: string;
}
export interface CalendarEvent {
  id: string;
  examId: string | null;
  stage: string | null;
  labelEn: string;
  labelHi: string;
  date: string;
  sourceUrl: string | null;
}
export interface Updates {
  announcements: Announcement[];
  calendar: CalendarEvent[];
}
export type DailyQuiz = { date: string; available: false } | { date: string; available: true; test: { id: string; titleEn: string; titleHi: string; questionCount: number | null; durationMin: number; maxScore: number | null }; done: boolean; result: { attemptId: string; score: number; maxScore: number } | null; /** free students are told about the quiz but need a plan to attempt it */ locked: boolean };
export interface WeakTopic {
  topicCode: string;
  nameEn: string;
  nameHi: string;
  attempted: number;
  accuracyPct: number;
  practice: { topicCode: string };
}
export interface Home {
  continue: Array<{ attemptId: string; testId: string; titleEn: string; titleHi: string; deadlineAt: string; remainingSec: number; answered: number; total: number }>;
  live: Array<{ id: string; titleEn: string; titleHi: string; examId: string; startsAt: string | null; endsAt: string | null; state: 'upcoming' | 'open' }>;
  series: Array<{ id: string; titleEn: string; titleHi: string; total: number; attempted: number }>;
  streak: { current: number; activeToday: boolean };
  trend: Array<{ attemptId: string; testId: string; titleEn: string; titleHi: string; pct: number; submittedAt: string }>;
  weakTopics: WeakTopic[];
  dailyQuiz: DailyQuiz;
  announcements: Announcement[];
  unreadNotifications: number;
  plan: { active: Array<{ planId: string; nameEn: string; nameHi: string; endsAt: string; daysLeft: number }>; expiringSoon: boolean };
}

// ---------------------------------------------------------------- learning helpers
export interface BookmarkedQuestion {
  questionId: string;
  type: AttemptQuestion['type'];
  topicCode: string;
  en?: QuestionLang;
  hi?: QuestionLang;
  /** null until the result of a test containing this question is released */
  correctOption: number | null;
}
export interface Bookmarks {
  questions: BookmarkedQuestion[];
  materials: Array<{ id: string; titleEn: string; titleHi: string; kind: string }>;
  currentAffairs: Array<{ id: string; titleEn: string; titleHi: string; date: string }>;
}
export type BookmarkBody = { kind: 'question'; attemptId: string; qid: string } | { kind: 'material' | 'current_affair'; refId: string };
export interface QuestionNote {
  questionId: string;
  text: string;
  updatedAt: string;
  question: BookmarkedQuestion | null;
}
export type ReportReason = 'wrong_answer' | 'typo' | 'unclear' | 'translation' | 'other';

// ---------------------------------------------------------------- learning content
export interface CaItem {
  id: string;
  date: string;
  category: 'CG' | 'NAT';
  titleEn: string;
  titleHi: string;
  topicCode: string | null;
  tags: string[];
  access: 'free' | 'paid';
  locked: boolean;
  imageUrl: string | null;
  /** absent on a locked item: only the headline is shown */
  summaryEn?: string;
  summaryHi?: string;
  angleEn?: string | null;
  angleHi?: string | null;
  sourceUrl?: string | null;
  quizTestId?: string | null;
}
export interface CaMonth {
  month: string;
  total: number;
  days: Array<{ date: string; items: CaItem[] }>;
}
export interface MaterialItem {
  id: string;
  titleEn: string;
  titleHi: string;
  kind: 'pdf' | 'video' | 'link';
  subjectCode: string | null;
  topicCode: string | null;
  examId: string | null;
  access: 'free' | 'paid';
  locked: boolean;
}
export interface MaterialDetail {
  id: string;
  titleEn: string;
  titleHi: string;
  kind: 'pdf' | 'video' | 'link';
  url: string | null;
  downloadUrl: string | null;
}
export interface PyqPaper {
  id: string;
  examId: string;
  titleEn: string;
  titleHi: string;
  year: number | null;
  paper: { code: string; nameEn: string; nameHi: string } | null;
  questionCount: number | null;
  durationMin: number | null;
  maxScore: number | null;
  access: 'free' | 'paid';
  pricePaise?: number | null;
  locked: boolean;
}
export interface PyqYears {
  years: Array<{ year: number | null; papers: PyqPaper[] }>;
}
export interface PyqFrequency {
  total: number;
  topics: Array<{ topicCode: string; nameEn?: string; nameHi?: string; questions: number; sharePct: number }>;
}
export interface Faq {
  id: string;
  keywords: string;
  qEn: string;
  qHi: string;
  aEn: string;
  aHi: string;
}
export interface InterviewQuestion {
  id: string;
  examId: string;
  category: string;
  qEn: string;
  qHi: string;
  pointsEn: string;
  pointsHi: string;
}
export interface SeriesSummary {
  id: string;
  examId: string;
  titleEn: string;
  titleHi: string;
  descEn: string | null;
  descHi: string | null;
  access: 'free' | 'paid';
  tests: number;
  enrolled: boolean;
  locked: boolean;
}
export interface SeriesDetail {
  id: string;
  examId: string;
  titleEn: string;
  titleHi: string;
  descEn: string | null;
  descHi: string | null;
  access: 'free' | 'paid';
  enrolled: boolean;
  locked: boolean;
  progress: { total: number; attempted: number };
  tests: Array<{ id: string; titleEn: string; titleHi: string; kind: TestKind; mode: 'static' | 'live'; access: 'free' | 'paid'; locked: boolean; bestPct: number | null }>;
}

// ---------------------------------------------------------------- analytics, revision, practice
export interface TopicStat {
  topicCode: string;
  nameEn: string;
  nameHi: string;
  subjectCode: string | null;
  attempted: number;
  correct: number;
  accuracyPct: number | null;
  avgTimeSec: number | null;
  strength: 'new' | 'weak' | 'ok' | 'strong';
}
export interface Insight {
  kind: 'weak_topic' | 'rushing' | 'negative_marking' | 'get_started' | 'strong';
  topicCode?: string;
  messageEn: string;
  messageHi: string;
  action?: { type: 'practice_topic' | 'take_diagnostic'; topicCode?: string };
}
export interface Analytics {
  rangeDays: number;
  topics: TopicStat[];
  subjects: Array<{ subjectCode: string; nameEn: string; nameHi: string; attempted: number; accuracyPct: number | null }>;
  progress: Array<{ weekStarting: string; avgPct: number; tests: number }>;
  time: { avgSecPerAnswered: number | null; rushedWrongAnswers: number; slowCorrectAnswers: number };
  marks: { testsTaken: number; negativeDeducted: number };
  insights: Insight[];
}
export interface Revision {
  total: number;
  questions: Array<BookmarkedQuestion & { reasons: Array<'wrong' | 'bookmarked'> }>;
}
export type PracticeBody = { source: 'topic'; topicCode: string; count?: number } | { source: 'revision'; count?: number };
export interface OverallLeaderboard {
  period: 'week' | 'month' | 'all';
  total: number;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
}

// ---------------------------------------------------------------- notifications, doubts, planner
export interface AppNotification {
  id: string;
  kind: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  data: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}
export interface NotificationPage {
  items: AppNotification[];
  total: number;
  unread: number;
  page: number;
  pageSize: number;
}
export interface DoubtQuota {
  paid: boolean;
  daily: { limit: number; used: number };
  monthly: { limit: number; used: number } | null;
}
export type DoubtStatus = 'open' | 'answered' | 'closed';
export interface DoubtListItem {
  id: string;
  status: DoubtStatus;
  contextType: string;
  topicCode: string | null;
  preview: string;
  messages: number;
  rating: number | null;
  slaDueAt: string;
  answeredAt: string | null;
  createdAt: string;
}
export interface DoubtThread {
  id: string;
  status: DoubtStatus;
  contextType: string;
  contextId: string | null;
  topicCode: string | null;
  rating: number | null;
  reopened: boolean;
  slaDueAt: string;
  firstResponseAt: string | null;
  answeredAt: string | null;
  createdAt: string;
  messages: Array<{ id: string; from: 'student' | 'staff'; text: string; createdAt: string; attachments: Array<{ key: string; url: string }> }>;
}
export interface DoubtCreateBody {
  contextType?: 'question' | 'note' | 'current_affair' | 'free';
  contextId?: string;
  examId?: string;
  topicCode?: string;
  text: string;
  attachmentKeys?: string[];
}
export interface PresignedPost {
  key: string;
  url: string;
  fields: Record<string, string>;
  maxBytes: number;
  expiresInSec: number;
}
export interface PlanTask {
  type: 'study' | 'practice' | 'revision' | 'mock' | 'rest';
  topicCode?: string;
  minutes: number;
  titleEn: string;
  titleHi: string;
}
export interface PlanDay {
  date: string;
  minutes: number;
  tasks: PlanTask[];
}
export interface StudyPlan {
  version: 1;
  generatedAt: string;
  examId: string;
  hoursPerDay: number;
  startDate: string;
  endDate: string;
  weeks: Array<{ week: number; startDate: string; phase: 'learn' | 'revise'; focus: Array<{ topicCode: string; nameEn: string; nameHi: string }>; days: PlanDay[]; noteEn?: string; noteHi?: string }>;
  summary: { weeks: number; studyMinutes: number };
}
export interface MentorRequestView {
  id: string;
  examId: string;
  hoursPerDay: number;
  examDate: string | null;
  status: 'open' | 'sent';
  createdAt: string;
  sentAt: string | null;
  /** null until the mentor sends it */
  plan: StudyPlan | null;
}
export interface PlanToday {
  plan: { requestId: string; startDate: string; endDate: string } | null;
  date: string;
  day: PlanDay | null;
}

// ---------------------------------------------------------------- self-serve study planner
export type PlannerStage = 'prelims' | 'mains';
export type PlannerDayPart = 'early' | 'morning' | 'afternoon' | 'evening' | 'night';
export type PlannerLevel = 'beginner' | 'intermediate' | 'advanced';
export interface PlannerLimits {
  premium: boolean;
  plansUsed: number;
  plansMax: number;
  editsUsed: number;
  editsMax: number;
}
export interface PlannerOptions {
  targetExam: string | null;
  limits: PlannerLimits;
  exams: Array<{ id: string; nameEn: string; nameHi: string; shortEn: string; shortHi: string; stages: Array<{ stage: PlannerStage; items: number }> }>;
}
export interface PlannerRoutine {
  hoursPerDay: number;
  /** 0 = Sunday ... 6 = Saturday */
  studyDays: number[];
  /** minutes after midnight (IST) */
  wakeMin: number;
  bedMin: number;
  workStartMin?: number | null;
  workEndMin?: number | null;
  window: PlannerDayPart;
  level: PlannerLevel;
  remindersOn?: boolean;
  wakeAlarmOn?: boolean;
  examDate?: string | null;
}
export interface PlannerCreateBody extends PlannerRoutine {
  examId: string;
  stage: PlannerStage;
  subjectBias?: Record<string, number>;
}
export type PlannerUpdateBody = Partial<PlannerRoutine> & { subjectBias?: Record<string, number> };
export type PlannerWarning =
  | { code: 'LESS_TIME_THAN_SYLLABUS'; itemsLeft: number; extraHoursPerDay: number }
  | { code: 'NO_FREE_TIME' }
  | { code: 'NO_SYLLABUS' }
  | { code: 'WORK_LEAVES_LITTLE_TIME'; freeMinutes: number }
  | { code: 'EXAM_TOO_CLOSE' };
export interface PlannerTask {
  id: string;
  date: string;
  startMin: number;
  minutes: number;
  type: 'study' | 'practice' | 'revision' | 'mock';
  topicCode: string | null;
  subjectCode: string | null;
  refKind: 'topic' | 'note' | 'syllabus' | null;
  refId: string | null;
  titleEn: string;
  titleHi: string;
  subjectEn: string | null;
  subjectHi: string | null;
  part: number | null;
  parts: number | null;
  status: 'pending' | 'done' | 'skipped';
}
export interface PlannerPlan extends Required<Pick<PlannerRoutine, 'hoursPerDay' | 'studyDays' | 'wakeMin' | 'bedMin' | 'window' | 'level' | 'remindersOn' | 'wakeAlarmOn'>> {
  id: string;
  examId: string;
  stage: PlannerStage;
  examDate: string | null;
  workStartMin: number | null;
  workEndMin: number | null;
  subjectBias: Record<string, number>;
  startDate: string;
  endDate: string | null;
  warnings: PlannerWarning[];
  stats: { items?: number; studyDays?: number; plannedMinutes?: number; freeMinutesPerDay?: number };
}
export type PlannerState =
  | { plan: null }
  | {
      plan: PlannerPlan;
      limits: PlannerLimits;
      exam: { nameEn: string; nameHi: string; shortEn: string; shortHi: string } | null;
      today: string;
      daysLeft: number | null;
      todayTasks: PlannerTask[];
      upcoming: PlannerTask[];
      progress: { total: number; done: number; skipped: number; missed: number; pct: number; doneToday: number; todayTotal: number };
      subjects: Array<{ subjectCode: string; subjectEn: string | null; subjectHi: string | null; total: number; done: number }>;
    };
export interface PlannerCalendar {
  month: string;
  examDate: string | null;
  days: Array<{ date: string; total: number; done: number; mock: boolean; minutes: number }>;
}
export interface PlannerSubjects {
  subjects: Array<{ subjectCode: string; subjectEn: string; subjectHi: string; topics: number; minutes: number; weakTopics: number; bias: number }>;
}

export interface OfficialSyllabus {
  examId: string;
  stage: PlannerStage;
  papers: Array<{
    paperCode: string;
    paperNo: number;
    paperEn: string;
    paperHi: string;
    noteEn: string;
    noteHi: string;
    marks: number;
    minutes: number;
    notesCode: string | null;
    /** the Mains notes tab of this paper (mains_p1..mains_p7) */
    notesArea: string | null;
    parts: Array<{ partNo: number; partEn: string; partHi: string; units: Array<{ id: string; code: string; nameEn: string; nameHi: string; detailEn: string; detailHi: string; studyMin: number }> }>;
  }>;
}
export interface NoteSearchItem {
  id: string;
  subjectCode: string;
  titleEn: string;
  titleHi: string;
  access: 'free' | 'paid';
  part: string;
  subjectEn: string;
  subjectHi: string;
  category: 'book' | 'interview' | string;
  inTitle: boolean;
  completed: boolean;
}

// ---------------------------------------------------------------- billing
export interface BillingPlan {
  id: string;
  nameEn: string;
  nameHi: string;
  /** rupees per duration in months, e.g. { "3": 399, "12": 999 } */
  prices: Record<string, number>;
  trialDays: number;
  topTier: boolean;
  examIds: string[];
}
export interface Entitlement {
  id: string;
  planId: string;
  startsAt: string;
  endsAt: string;
  source: string;
}
export interface CreatedOrder {
  orderId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}
export interface ReferralMe {
  enabled: boolean;
  code: string;
  rewardDays: number;
  friends: number;
  daysEarned: number;
  alreadyRedeemed: boolean;
}
/** The real state of one order (what the payment result page shows). */
export interface OrderStatusInfo {
  orderId: string;
  kind: 'plan' | 'test';
  status: 'created' | 'paid' | 'failed' | 'refunded';
  paid: boolean;
  amountPaise: number;
  currency: string;
  planId: string | null;
  testId: string | null;
  months: number;
  invoiceNumber: string | null;
}
export interface OrderRow {
  id: string;
  planId: string | null;
  testId: string | null;
  planNameEn: string;
  planNameHi: string;
  months: number;
  amountPaise: number;
  currency: string;
  status: 'created' | 'paid' | 'failed' | 'refunded';
  couponCode: string | null;
  createdAt: string;
  paymentStatus: string | null;
  invoiceNumber: string | null;
}
export interface Receipt {
  number: string;
  issuedAt: string;
  customer: { name: string; email: string };
  plan: { id: string; nameEn: string; nameHi: string };
  months: number;
  amountPaise: number;
  currency: string;
  couponCode: string | null;
  paymentId: string | null;
  method: string | null;
  status: string;
}

export interface Subject {
  code: string;
  nameEn: string;
  nameHi: string;
  topics: Array<{ code: string; nameEn: string; nameHi: string; subjectCode: string }>;
}

// ---------------------------------------------------------------- notes (rich, bilingual, likeable)
export interface NoteListItem {
  id: string;
  subjectCode: string;
  titleEn: string;
  titleHi: string;
  access: 'free' | 'paid';
  version: number;
  locked: boolean;
  likes: number;
  liked: boolean;
  sectionCount: number;
  readMinutes: number;
  updatedAt: string;
}
export type NoteBlock =
  | { t: 'p' | 'h' | 'h3' | 'h4' | 'callout'; x: string }
  | { t: 'li'; x: string; l?: number }
  | { t: 'table'; head?: string[] | null; rows: string[][] }
  | { t: 'img'; k: string; a?: string; w?: number; h?: number; /** short-lived signed link, added by the server */ u?: string };
export interface NoteLang {
  title: string;
  blocks: NoteBlock[];
}
export interface NoteSection {
  anchor: string;
  /** true when the student's plan does not include this subtopic: only the title is sent */
  locked?: boolean;
  en?: NoteLang;
  hi?: NoteLang;
}
export interface NoteDetail {
  id: string;
  subjectCode: string;
  subjectNameEn?: string;
  subjectNameHi?: string;
  titleEn: string;
  titleHi: string;
  access: 'free' | 'paid';
  version?: number;
  locked?: boolean;
  freeSections?: number;
  completed?: boolean;
  sections: NoteSection[];
  likes: number;
  liked: boolean;
  next?: { id: string; titleEn: string; titleHi: string } | null;
}
export interface NoteLibraryTopic {
  id: string;
  titleEn: string;
  titleHi: string;
  access: 'free' | 'paid';
  /** the book part this topic sits in, and a one-line description */
  part: string;
  blurb: string;
  sectionCount: number;
  readMinutes: number;
  completed: boolean;
}
export interface NoteLibrarySubject {
  code: string;
  nameEn: string;
  nameHi: string;
  category?: 'book' | 'current_affairs' | 'interview';
  lang?: 'en' | 'hi' | null;
  area?: SyllabusArea | null;
  topics: NoteLibraryTopic[];
  completedCount: number;
}
/** The five boxes of the syllabus: shared by notes and subject-wise tests */
export type SyllabusArea = 'indian_gs' | 'cg_gs' | 'maths' | 'reasoning' | 'language';
export interface NoteLibrary {
  exams: Array<{ id: string; shortEn: string; shortHi: string }>;
  exam: string | null;
  stages: Array<'prelims' | 'mains'>;
  stage: 'prelims' | 'mains' | null;
  /** syllabus areas present for this exam and stage, and the one being shown (null = all) */
  areas: Array<{ area: SyllabusArea | 'other'; count: number }>;
  area: SyllabusArea | 'other' | null;
  subjects: NoteLibrarySubject[];
  premium: boolean;
  freeSections: number;
}

// ---------------------------------------------------------------- 1-v-1 battle (REST side; the match itself runs over a socket)
export interface BattleLevel {
  /** 0 easy, 1 easy+medium, 2 medium, 3 medium+hard, 4 hard */
  tier: number;
  key: 'easy' | 'easy_medium' | 'medium' | 'medium_hard' | 'hard';
  /** 0..1 progress towards the next review of the level */
  progress: number;
  unit: 'battles' | 'questions';
  have: number;
  need: number;
  accuracyPct: number | null;
}
export interface BattleMe {
  points: number;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  bestStreak: number;
  paid: boolean;
  /** battles played today / allowed today (1 for free students, 5 for paid) */
  used: number;
  limit: number;
  left: number;
  canPlay: boolean;
  /** upgrade = a free student used the free battle; daily_cap = a paid student used all five */
  blocked: 'upgrade' | 'daily_cap' | null;
  resetsAt: string;
  level: BattleLevel;
}
export interface BattleLeaderboard {
  entries: Array<{ rank: number; name: string; avatarUrl: string | null; points: number; played: number; wins: number; isMe: boolean }>;
  me: { rank: number | null; points: number; played: number; wins: number } | null;
}

// ---------------------------------------------------------------- daily bonus chest
export interface ChestState {
  day: string;
  /** the student has finished a test, practice set or battle today */
  eligible: boolean;
  opened: boolean;
  points: number | null;
  /** eligible and not opened yet */
  available: boolean;
}

// ---------------------------------------------------------------- test tab hub
export interface TestsHub {
  full: { gs: { total: number; free: number; attempted: number }; csat: { total: number; free: number; attempted: number } };
  subject: Array<{ area: SyllabusArea; subjectTests: number; topicSets: number; free: number; attempted: number }>;
  live: { open: number; upcoming: number };
  special: { total: number; attempted: number; kinds: Array<{ kind: TestKind; total: number }> };
}
export interface AreaTopic {
  topicCode: string;
  nameEn: string;
  nameHi: string;
  subjectCode: string;
  subjectEn: string;
  subjectHi: string;
  sets: number;
  free: number;
  attempted: number;
}

/** A subject of a subject-wise area, e.g. "Indian Polity & Governance": its Subject Test Papers and Topic-wise Test Sets. */
export interface AreaSubject {
  code: string;
  nameEn: string;
  nameHi: string;
  papers: number;
  sets: number;
  topics: number;
  free: number;
  attempted: number;
}
export interface TestSearch {
  subjects: Array<{ code: string; nameEn: string; nameHi: string; area: SyllabusArea; papers: number; sets: number }>;
  topics: Array<{ topicCode: string; nameEn: string; nameHi: string; area: SyllabusArea; subjectCode: string; subjectEn: string; subjectHi: string; sets: number }>;
}
/** Month strip and category chips of the day-wise current-affairs feed. `label` is "English|हिन्दी" (underscores for spaces). */
export interface CaFacets {
  months: Array<{ month: string; count: number }>;
  categories: Array<{ topic: string; label: string; n: number }>;
}

// ---------------------------------------------------------------- current-affairs section (monthly compilations)
export interface CaNote {
  id: string;
  titleEn: string;
  titleHi: string;
  access: 'free' | 'paid';
  part: string;
  blurb: string;
  sectionCount: number;
  sort: number;
  completed: boolean;
}
export interface CaRegion {
  region: 'CG' | 'NAT';
  code: string;
  nameEn: string;
  nameHi: string;
  lang: 'en' | 'hi' | null;
  topics: CaNote[];
  months: Array<CaNote & { month: number | null }>;
  completedCount: number;
}
export interface CaLibrary {
  regions: CaRegion[];
  premium: boolean;
  freeSections: number;
}

// ---------------------------------------------------------------- profile rating and the mistake notebook
export type RatingBand = 'beginner' | 'learner' | 'skilled' | 'expert' | 'master';
export interface Progress {
  rating: number | null;
  band: RatingBand | null;
  stars: number;
  nextBand: RatingBand | null;
  pointsToNext: number | null;
  provisional: boolean;
  accuracyPct: number | null;
  avgTestPct: number | null;
  testsTaken: number;
  battlesPlayed: number;
  questionsAnswered: number;
  correct: number;
  wrong: number;
  trend: number[];
  mistakes: { pending: number; mastered: number; weakTopics: Array<{ topicCode: string; nameEn: string; nameHi: string; count: number }> };
}
export interface MistakeItem {
  questionId: string;
  type: string;
  topicCode: string | null;
  topicEn: string | null;
  topicHi: string | null;
  en: { stem?: string; options?: string[]; explanation?: string; [k: string]: unknown } | null;
  hi: { stem?: string; options?: string[]; explanation?: string; [k: string]: unknown } | null;
  passage: { en?: string; hi?: string } | null;
  correctOption: number;
  wrongCount: number;
  lastWrongAt: string;
  source: 'test' | 'battle';
  mastered: boolean;
}
export interface MistakeList {
  state: 'pending' | 'mastered';
  premium: boolean;
  freeVisible: number;
  total: number;
  shown: number;
  locked: number;
  pending: number;
  mastered: number;
  minForRevision: number;
  canRevise: boolean;
  revisionSize: number;
  offset: number;
  items: MistakeItem[];
}

export type BannerAction = 'none' | 'plans' | 'daily_quiz' | 'live' | 'battle' | 'planner' | 'tests' | 'notes' | 'current_affairs' | 'mistakes' | 'announcements' | 'link';
export interface Banner {
  id: string;
  titleEn: string;
  titleHi: string;
  imageUrl: string | null;
  action: BannerAction;
  linkUrl: string | null;
}
export interface LiveItem {
  pricePaise?: number | null;
  id: string;
  titleEn: string;
  titleHi: string;
  examId: string;
  state: 'upcoming' | 'open' | 'ended';
  startsAt: string | null;
  entryClosesAt: string | null;
  finishAt: string | null;
  leaderboardAt: string | null;
  leaderboardOpen: boolean;
  durationMin: number;
  questionCount: number;
  maxScore: number;
  locked: boolean;
  mine: { attemptId: string; submitted: boolean } | null;
}
export interface LiveBoard {
  serverTime: string;
  items: LiveItem[];
}

// ---------------------------------------------------------------- help center
export type TicketCategory = 'payment' | 'account' | 'test' | 'content' | 'app' | 'other';
export interface SupportTicket {
  id: string;
  category: TicketCategory;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
}
export interface AdminSupportTicket extends SupportTicket {
  user: { id: string; name: string; email: string | null };
  overdue: boolean;
  waitingHours: number | null;
}
export interface AdminSupportList {
  page: number;
  pageSize: number;
  total: number;
  unresolved: number;
  overdue: number;
  items: AdminSupportTicket[];
}
