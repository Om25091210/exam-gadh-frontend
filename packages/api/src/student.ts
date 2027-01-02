import type { Http } from './client';
import type { OrderStatusInfo, ReferralMe, SupportTicket, TicketCategory, Banner, LiveBoard, NoteSearchItem, OfficialSyllabus, PlannerCalendar, PlannerCreateBody, PlannerOptions, PlannerState, PlannerSubjects, PlannerTask, PlannerUpdateBody, AreaSubject, AreaTopic, CaFacets, TestSearch, CaLibrary, MistakeList, Progress, TestsHub, NoteLibrary, BattleLeaderboard, ChestState, BattleMe, NoteDetail, NoteListItem, Subject, Analytics, BillingPlan, CaItem, CaMonth, CreatedOrder, DoubtCreateBody, DoubtListItem, DoubtQuota, DoubtStatus, DoubtThread, Entitlement, Faq, InterviewQuestion, MaterialDetail, MaterialItem, MentorRequestView, NotificationPage, OrderRow, OverallLeaderboard, PlanToday, PracticeBody, PresignedPost, PyqFrequency, PyqYears, Receipt, Revision, SeriesDetail, SeriesSummary, BookmarkBody, Bookmarks, QuestionNote, ReportReason, AttemptResultView, Home, Updates, AttemptView, Exam, LeaderboardEntry, Me, Page, Review, SaveStateBody, SaveStateResult, TestDetail, TestKind, TestListItem, User } from './types';

export interface TestFilters {
  examId?: string;
  kind?: TestKind;
  subjectCode?: string;
  topicCode?: string;
  access?: 'free' | 'paid';
  seriesId?: string;
  pyqYear?: number;
  /** subject-wise tests of one syllabus area */
  area?: string;
  /** title search */
  q?: string;
  /** several kinds, comma separated: 'pyq,sectional' */
  kinds?: string;
  /** 'sort' lists papers and sets in order */
  order?: 'sort' | 'new';
  page?: number;
  pageSize?: number;
}

export interface CaFilters {
  page?: number;
  pageSize?: number;
  category?: 'CG' | 'NAT';
  topic?: string;
  date?: string;
  from?: string;
  to?: string;
  q?: string;
  order?: 'new' | 'old';
}

export interface TestLeaderboard {
  released: boolean;
  resultReleaseAt?: string;
  entries: LeaderboardEntry[];
  me: { rank: number; score: number; percentile: number } | null;
  total: number;
}

/** Student-facing endpoints. Each function returns the typed JSON body; errors are thrown as `ApiError`. */
export function createStudentApi(http: Http) {
  return {
    me: () => http.get<Me>('/me'),
    updateMe: (b: Partial<Pick<User, 'name' | 'language' | 'district' | 'targetExam' | 'showOnLeaderboard'>>) => http.patch<User>('/me', b),
    logout: () => http.post<void>('/auth/logout'),
    exams: () => http.get<Exam[]>('/exams'),
    subjects: () => http.get<Subject[]>('/subjects'),
    home: () => http.get<Home>('/home'),
    createTicket: (b: { category: TicketCategory; subject: string; message: string }) => http.post<SupportTicket>('/support/tickets', b),
    myTickets: () => http.get<{ items: SupportTicket[] }>('/support/tickets'),
    appVersion: () => http.get<{ latestVersionCode: number; minVersionCode: number; latestVersionName: string; storeUrl: string }>('/app/version'),
    banners: () => http.get<Banner[]>('/banners'),
    liveBoard: () => http.get<LiveBoard>('/tests/live'),
    updates: (examId?: string) => http.get<Updates>('/updates', { examId }),
    unreadCount: () => http.get<{ unread: number }>('/notifications/unread-count'),

    tests: (f: TestFilters = {}) => http.get<Page<TestListItem>>('/tests', { ...f }),
    testsHub: () => http.get<TestsHub>('/tests/hub'),
    areaSubjects: (area: string) => http.get<AreaSubject[]>(`/tests/areas/${area}/subjects`),
    searchTests: (q: string) => http.get<TestSearch>('/tests/search', { q }),
    caFacets: (f: { category?: 'CG' | 'NAT'; month?: string } = {}) => http.get<CaFacets>('/ca/facets', { ...f }),
    areaTopics: (area: string) => http.get<AreaTopic[]>(`/tests/areas/${area}/topics`),
    test: (id: string) => http.get<TestDetail>(`/tests/${id}`),
    testLeaderboard: (id: string, limit = 50) => http.get<TestLeaderboard>(`/tests/${id}/leaderboard`, { limit }),

    openAttempt: (attemptId: string) => http.get<AttemptView>(`/attempts/${attemptId}`),
    startAttempt: (testId: string, b: { practice?: boolean; language?: 'hi' | 'en' } = {}) => http.post<AttemptView>(`/tests/${testId}/attempts`, b),
    saveState: (attemptId: string, b: SaveStateBody, o?: { keepalive?: boolean }) => http.put<SaveStateResult>(`/attempts/${attemptId}/state`, b, { keepalive: o?.keepalive }),
    advanceSection: (attemptId: string) => http.post<{ openSection: number; sectionWindows: AttemptView['sectionWindows']; serverTime: string }>(`/attempts/${attemptId}/sections/advance`),
    submit: (attemptId: string, b: { submitKey: string; answers?: SaveStateBody['answers'] }) => http.post<AttemptResultView>(`/attempts/${attemptId}/submit`, b),
    result: (attemptId: string) => http.get<AttemptResultView>(`/attempts/${attemptId}/result`),
    bookmarks: (kind?: 'question' | 'material' | 'current_affair') => http.get<Bookmarks>('/me/bookmarks', { kind }),
    addBookmark: (b: BookmarkBody) => http.post<{ kind: string; refId: string }>('/me/bookmarks', b),
    removeBookmark: (kind: 'question' | 'material' | 'current_affair', refId: string) => http.delete<void>(`/me/bookmarks/${kind}/${refId}`),
    notes: () => http.get<QuestionNote[]>('/me/notes'),
    saveNote: (b: { attemptId: string; qid: string; text: string }) => http.put<{ questionId: string; text: string; updatedAt: string }>('/me/notes', b),
    deleteNote: (questionId: string) => http.delete<void>(`/me/notes/${questionId}`),
    reportQuestion: (b: { attemptId: string; qid: string; reason: ReportReason; note?: string }) => http.post<{ reported: boolean }>('/me/question-reports', b),
    // learning content
    ca: (f: CaFilters = {}) => http.get<Page<CaItem>>('/ca', { ...f }),
    caMonth: (month: string) => http.get<CaMonth>('/ca/monthly', { month }),
    caItem: (id: string) => http.get<CaItem>(`/ca/${id}`),
    faqs: (q?: string) => http.get<Faq[]>('/faqs', { q }),
    interview: (f: { examId?: string; category?: string } = {}) => http.get<InterviewQuestion[]>('/interview', { ...f }),
    chest: () => http.get<ChestState>('/me/chest'),
    openChest: () => http.post<{ points: number }>('/me/chest/open'),
    battleMe: () => http.get<BattleMe>('/battle/me'),
    battleLeaderboard: () => http.get<BattleLeaderboard>('/battle/leaderboard'),
    notesList: (subject?: string) => http.get<NoteListItem[]>('/notes', { subject }),
    noteLibrary: (q?: { lang?: 'en' | 'hi'; exam?: string; stage?: 'prelims' | 'mains'; area?: string; code?: string }) => http.get<NoteLibrary>('/library/notes', q),
    caLibrary: (q?: { lang?: 'en' | 'hi' }) => http.get<CaLibrary>('/library/ca', q),
    progress: () => http.get<Progress>('/me/progress'),
    mistakes: (q: { state?: 'pending' | 'mastered'; topicCode?: string; offset?: number; limit?: number } = {}) => http.get<MistakeList>('/me/mistakes', { ...q }),
    startMistakeRevision: (count = 10) => http.post<{ testId: string; questions: number; durationMin: number }>('/me/mistakes/revision', { count }),
    markNoteRead: (id: string, done: boolean) => (done ? http.put<{ completed: boolean }>(`/notes/${id}/read`) : http.delete<{ completed: boolean }>(`/notes/${id}/read`)),
    noteDetail: (id: string) => http.get<NoteDetail>(`/notes/${id}`),
    likeNote: (id: string) => http.put<{ liked: boolean; likes: number }>(`/notes/${id}/like`),
    unlikeNote: (id: string) => http.delete<{ liked: boolean; likes: number }>(`/notes/${id}/like`),
    materials: (f: { examId?: string; subjectCode?: string; kind?: string; page?: number; pageSize?: number } = {}) => http.get<Page<MaterialItem>>('/materials', { ...f }),
    material: (id: string) => http.get<MaterialDetail>(`/materials/${id}`),
    pyq: (f: { examId?: string; year?: number } = {}) => http.get<PyqYears>('/pyq', { ...f }),
    pyqFrequency: (examId?: string) => http.get<PyqFrequency>('/pyq/frequency', { examId }),
    series: (examId?: string) => http.get<SeriesSummary[]>('/series', { examId }),
    seriesDetail: (id: string) => http.get<SeriesDetail>(`/series/${id}`),
    enroll: (id: string) => http.post<unknown>(`/series/${id}/enroll`),
    unenroll: (id: string) => http.delete<void>(`/series/${id}/enroll`),
    // practice and analytics
    analytics: (days = 90) => http.get<Analytics>('/me/analytics', { days }),
    revision: (f: { topicCode?: string; limit?: number } = {}) => http.get<Revision>('/me/revision', { ...f }),
    practice: (b: PracticeBody) => http.post<{ testId: string; questions: number; durationMin: number }>('/practice', b),
    overallLeaderboard: (period: 'week' | 'month' | 'all', limit = 50) => http.get<OverallLeaderboard>('/leaderboard', { period, limit }),
    // notifications
    notifications: (f: { page?: number; pageSize?: number; unread?: boolean } = {}) => http.get<NotificationPage>('/notifications', { page: f.page, pageSize: f.pageSize, unread: f.unread ? 'true' : undefined }),
    registerDevice: (token: string, platform: 'android' | 'ios' = 'android') => http.post<void>('/notifications/devices', { token, platform }),
    unregisterDevice: (token: string) => http.delete<void>('/notifications/devices', { token }),
    markRead: (id: string) => http.post<void>(`/notifications/${id}/read`),
    markAllRead: () => http.post<{ updated: number }>('/notifications/read-all'),
    // doubts
    doubtQuota: () => http.get<DoubtQuota>('/doubts/quota'),
    similarFaqs: (q: string) => http.get<Faq[]>('/doubts/similar', { q }),
    doubtUpload: (b: { purpose: 'doubt-image' | 'doubt-audio'; contentType: string }) => http.post<PresignedPost>('/doubts/uploads/presign', b),
    createDoubt: (b: DoubtCreateBody) => http.post<{ id: string; status: DoubtStatus; slaDueAt: string }>('/doubts', b),
    doubts: (f: { page?: number; status?: DoubtStatus } = {}) => http.get<Page<DoubtListItem>>('/doubts', { ...f }),
    doubt: (id: string) => http.get<DoubtThread>(`/doubts/${id}`),
    replyDoubt: (id: string, b: { text: string; attachmentKeys?: string[] }) => http.post<DoubtThread>(`/doubts/${id}/messages`, b),
    rateDoubt: (id: string, rating: number) => http.post<void>(`/doubts/${id}/rating`, { rating }),
    closeDoubt: (id: string) => http.post<void>(`/doubts/${id}/close`),
    // study planner
    mentor: () => http.get<{ requests: MentorRequestView[] }>('/mentor'),
    mentorToday: () => http.get<PlanToday>('/mentor/today'),
    searchNotes: (q: string, lang?: 'en' | 'hi') => http.get<{ items: NoteSearchItem[] }>('/library/notes/search', { q, ...(lang ? { lang } : {}) }),
    interviewNotes: (lang?: 'en' | 'hi') => http.get<NoteLibrary>('/library/interview', lang ? { lang } : {}),
    syllabus: (examId: string, stage: 'prelims' | 'mains') => http.get<OfficialSyllabus>('/syllabus', { examId, stage }),
    plannerOptions: () => http.get<PlannerOptions>('/planner/options'),
    planner: () => http.get<PlannerState>('/planner'),
    plannerCreate: (b: PlannerCreateBody) => http.post<PlannerState>('/planner', b),
    plannerUpdate: (b: PlannerUpdateBody) => http.patch<PlannerState>('/planner', b),
    plannerReset: () => http.delete<{ ok: true }>('/planner'),
    plannerReschedule: () => http.post<PlannerState>('/planner/reschedule'),
    plannerSubjects: () => http.get<PlannerSubjects>('/planner/subjects'),
    plannerCalendar: (month: string) => http.get<PlannerCalendar>('/planner/calendar', { month }),
    plannerDay: (date: string) => http.get<{ date: string; tasks: PlannerTask[] }>('/planner/day', { date }),
    plannerTask: (id: string, action: 'done' | 'skip' | 'undo') => http.post<PlannerState>(`/planner/tasks/${id}/${action}`),
    plannerMove: (id: string, b: { date: string; startMin?: number }) => http.put<PlannerState>(`/planner/tasks/${id}/move`, b),
    requestPlan: (b: { examId: string; hoursPerDay: number; examDate?: string }) => http.post<MentorRequestView>('/mentor/requests', b),
    // billing
    plans: () => http.get<BillingPlan[]>('/plans'),
    entitlements: () => http.get<Entitlement[]>('/entitlements'),
    createTestOrder: (testId: string) => http.post<CreatedOrder>('/billing/test-orders', { testId }),
    createOrder: (b: { planId: string; months: 3 | 6 | 12 }) => http.post<CreatedOrder>('/billing/orders', b),
    /** The real state of one order (paid only once our server says so). */
    referralMe: () => http.get<ReferralMe>('/referrals/me'),
    redeemReferral: (code: string) => http.post<{ days: number; planId: string }>('/referrals/redeem', { code }),
    orderStatus: (orderId: string) => http.get<OrderStatusInfo>(`/billing/orders/${orderId}`),
    /** "I paid but see nothing": the server asks Razorpay about this student's recent unpaid orders and credits the paid ones. */
    syncPayments: () => http.post<{ credited: number; entitlements: Entitlement[] }>('/billing/sync'),
    verifyPayment: (b: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => http.post<Entitlement[]>('/billing/verify', b),
    redeemCoupon: (code: string) => http.post<unknown>('/coupons/redeem', { code }),
    orders: () => http.get<OrderRow[]>('/me/orders'),
    receipt: (orderId: string) => http.get<Receipt>(`/me/orders/${orderId}/receipt`),
    exportData: () => http.get<Record<string, unknown>>('/me/export'),
    deleteAccount: () => http.delete<void>('/me', { confirm: 'DELETE' }),
    review: (attemptId: string) => http.get<Review>(`/attempts/${attemptId}/review`),
  };
}
export type StudentApi = ReturnType<typeof createStudentApi>;
