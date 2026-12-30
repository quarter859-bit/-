import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Announcement,
  AnnouncementCategory,
  AssessmentType,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  BOOTSTRAPPED_ADMIN_EMAIL,
  BehaviorCategory,
  BehaviorLog,
  BehaviorType,
  GradeLevel,
  GradeRecord,
  LessonHomework,
  MeetingRequest,
  MeetingStatus,
  PhotoKey,
  ROLE_LABELS,
  SCHOOL_ID,
  School,
  SectionLetter,
  StaffAccount,
  Student,
  ToastNotice,
  UserProfile,
  UserRole,
  createSafeId,
  generateAccessCode,
  maskIraqiPhone,
  normalizeAccessCode,
  normalizeIraqiPhone,
  toWesternDigits,
  todayIso,
} from '../types/school';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  DEFAULT_SCHOOL,
  DEFAULT_STAFF_ACCOUNTS,
  buildSeedData,
} from '../data/schoolSeed';

const LOCAL_DIR_KEY = 'mirsal-local-school-v1';

interface LocalSnapshot {
  school: School;
  staffAccounts: StaffAccount[];
  students: Student[];
  grades: GradeRecord[];
  behaviorLogs: BehaviorLog[];
  attendance: AttendanceRecord[];
  lessons: LessonHomework[];
  announcements: Announcement[];
  meetingRequests: MeetingRequest[];
  auditLogs: AuditLog[];
}

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_DIR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
      if (Array.isArray(parsed.students) && Array.isArray(parsed.staffAccounts) && parsed.school) {
        return {
          school: parsed.school,
          staffAccounts:
            parsed.staffAccounts.length > 0 ? parsed.staffAccounts : DEFAULT_STAFF_ACCOUNTS,
          students: parsed.students,
          grades: parsed.grades || [],
          behaviorLogs: parsed.behaviorLogs || [],
          attendance: parsed.attendance || [],
          lessons: parsed.lessons || [],
          announcements: parsed.announcements || [],
          meetingRequests: parsed.meetingRequests || [],
          auditLogs: parsed.auditLogs || [],
        };
      }
    }
  } catch {
    // ignore storage corruption
  }
  const seed = buildSeedData('local-parent-482910', 'علي حسن الشمري');
  return {
    school: { ...DEFAULT_SCHOOL, ownerId: 'staff-admin-1' },
    staffAccounts: DEFAULT_STAFF_ACCOUNTS,
    students: seed.students,
    grades: seed.grades,
    behaviorLogs: seed.behaviorLogs,
    attendance: seed.attendance,
    lessons: seed.lessons,
    announcements: seed.announcements,
    meetingRequests: seed.meetingRequests,
    auditLogs: seed.auditLogs,
  };
}

function saveLocalSnapshot(snap: LocalSnapshot): void {
  try {
    localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(snap));
  } catch {
    // ignore quota errors
  }
}

interface SchoolContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isDemoMode: boolean;
  isCodeSession: boolean;
  activeViewRole: UserRole;
  setActiveViewRole: (role: UserRole) => void;
  loadingData: boolean;
  hasFirestoreData: boolean;

  school: School;
  staffAccounts: StaffAccount[];
  students: Student[];
  grades: GradeRecord[];
  behaviorLogs: BehaviorLog[];
  attendance: AttendanceRecord[];
  lessons: LessonHomework[];
  announcements: Announcement[];
  meetingRequests: MeetingRequest[];
  auditLogs: AuditLog[];

  toast: ToastNotice | null;
  dismissToast: () => void;
  showNotice: (title: string, body: string, tone?: ToastNotice['tone']) => void;

  loginWithGoogle: () => Promise<void>;
  loginWithParentCode: (phone: string, code: string) => { ok: boolean; error?: string };
  loginWithStaffCode: (
    role: 'teacher' | 'admin',
    identifier: string,
    code: string
  ) => { ok: boolean; error?: string };
  restoreDefaultAdmin: () => void;
  enterDemoMode: (role?: UserRole) => void;
  logout: () => Promise<void>;
  seedInitialData: () => Promise<void>;
  refreshData: () => Promise<void>;

  updateSchoolSettings: (
    patch: Partial<
      Pick<
        School,
        | 'name'
        | 'type'
        | 'city'
        | 'directorate'
        | 'academicYear'
        | 'gradeVisibility'
        | 'requireApprovalForSensitiveNotes'
        | 'editWindowHours'
      >
    >
  ) => Promise<void>;
  addStudent: (input: {
    fullName: string;
    gradeLevel: GradeLevel;
    section: SectionLetter;
    parentName: string;
    parentPhone: string;
    parentAccessCode?: string;
    rollNumber: number;
  }) => Promise<void>;
  linkParentPhone: (
    studentId: string,
    parentName: string,
    parentPhone: string
  ) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  regenerateParentCode: (studentId: string) => void;
  addStaffAccount: (input: {
    fullName: string;
    role: 'admin' | 'teacher' | 'counselor';
    username: string;
    accessCode: string;
    subjectSpecialty?: string;
  }) => void;
  updateStaffCode: (staffId: string, newCode: string) => void;
  toggleStaffActive: (staffId: string) => void;
  deleteStaffAccount: (staffId: string) => void;
  clearAllSchoolData: () => void;
  addGrade: (input: {
    studentId: string;
    subject: string;
    assessmentType: AssessmentType;
    score: number;
    classAverage: number;
    note: string;
    published: boolean;
  }) => Promise<void>;
  addBehaviorLog: (input: {
    studentId: string;
    type: BehaviorType;
    category: BehaviorCategory;
    note: string;
  }) => Promise<void>;
  acknowledgeBehavior: (logId: string) => Promise<void>;
  updateBehaviorApproval: (
    logId: string,
    approvalStatus: 'approved' | 'pending' | 'hidden'
  ) => Promise<void>;
  setAttendanceStatus: (
    studentId: string,
    status: AttendanceStatus,
    note?: string,
    date?: string
  ) => Promise<void>;
  addLesson: (input: {
    gradeLevel: GradeLevel;
    section: SectionLetter;
    subject: string;
    title: string;
    summary: string;
    homework: string;
    dueDate: string;
    photoKey: PhotoKey;
  }) => Promise<void>;
  deleteLesson: (lessonId: string) => Promise<void>;
  addAnnouncement: (input: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    targetGrade: string;
    pinned: boolean;
    photoKey: PhotoKey;
  }) => Promise<void>;
  addMeetingRequest: (input: {
    studentId: string;
    subject: string;
    preferredDate: string;
    reason: string;
  }) => Promise<void>;
  updateMeetingStatus: (
    requestId: string,
    status: MeetingStatus,
    adminReply: string
  ) => Promise<void>;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'م';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isCodeSession, setIsCodeSession] = useState(false);
  const isDemoModeRef = useRef(false);
  const isCodeSessionRef = useRef(false);
  const [activeViewRole, setActiveViewRole] = useState<UserRole>('parent');
  const [loadingData, setLoadingData] = useState(false);
  const [hasFirestoreData, setHasFirestoreData] = useState(false);

  const initialSnap = loadLocalSnapshot();
  const [school, setSchool] = useState<School>(initialSnap.school);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(
    initialSnap.staffAccounts
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [behaviorLogs, setBehaviorLogs] = useState<BehaviorLog[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [lessons, setLessons] = useState<LessonHomework[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [meetingRequests, setMeetingRequests] = useState<MeetingRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showNotice = useCallback(
    (title: string, body: string, tone: ToastNotice['tone'] = 'positive') => {
      const id = createSafeId('toast');
      setToast({ id, title, body, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 5500);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  // Persist local school directory whenever using code session or demo mode (including when cleared to empty)
  useEffect(() => {
    if (isDemoMode || isCodeSession) {
      saveLocalSnapshot({
        school,
        staffAccounts,
        students,
        grades,
        behaviorLogs,
        attendance,
        lessons,
        announcements,
        meetingRequests,
        auditLogs,
      });
    }
  }, [
    announcements,
    attendance,
    auditLogs,
    behaviorLogs,
    grades,
    isCodeSession,
    isDemoMode,
    lessons,
    meetingRequests,
    school,
    staffAccounts,
    students,
  ]);

  // Always keep staffAccounts saved locally so newly added teachers/codes survive reload
  useEffect(() => {
    try {
      const snap = loadLocalSnapshot();
      saveLocalSnapshot({ ...snap, staffAccounts });
    } catch {
      // ignore
    }
  }, [staffAccounts]);

  useEffect(() => {
    void testConnection();
  }, []);

  const hydrateFromLocal = useCallback(() => {
    const snap = loadLocalSnapshot();
    setSchool(snap.school);
    setStaffAccounts(snap.staffAccounts);
    setStudents(snap.students);
    setGrades(snap.grades);
    setBehaviorLogs(snap.behaviorLogs);
    setAttendance(snap.attendance);
    setLessons(snap.lessons);
    setAnnouncements(snap.announcements);
    setMeetingRequests(snap.meetingRequests);
    setAuditLogs(snap.auditLogs);
    return snap;
  }, []);

  const loadFirestoreCollections = useCallback(
    async (user: User, userProfile: UserProfile) => {
      setLoadingData(true);
      const isElevated =
        userProfile.role === 'admin' ||
        userProfile.role === 'teacher' ||
        userProfile.role === 'counselor';
      try {
        const schoolSnap = await getDoc(doc(db, 'schools', SCHOOL_ID));
        if (schoolSnap.exists()) {
          const data = schoolSnap.data() as Omit<School, 'id'>;
          setSchool({ id: schoolSnap.id, ...data });
        }

        const studentsQ = isElevated
          ? query(collection(db, 'students'), limit(80))
          : query(
              collection(db, 'students'),
              where('parentUid', '==', user.uid),
              limit(20)
            );
        const studentsSnap = await getDocs(studentsQ);
        const localSnap = loadLocalSnapshot();
        let localChanged = false;
        const nextLocalStudents = [...localSnap.students];
        const loadedStudents = studentsSnap.docs.map((d) => {
          const base = { id: d.id, ...(d.data() as Omit<Student, 'id'>) };
          const localIdx = nextLocalStudents.findIndex((ls) => ls.id === d.id);
          const localMatch = localIdx >= 0 ? nextLocalStudents[localIdx] : undefined;
          const accessCode = localMatch?.parentAccessCode || generateAccessCode(6);
          const merged: Student = {
            ...base,
            parentPhone: localMatch?.parentPhone,
            parentAccessCode: accessCode,
          };
          if (!localMatch) {
            nextLocalStudents.push(merged);
            localChanged = true;
          } else if (!localMatch.parentAccessCode) {
            nextLocalStudents[localIdx] = { ...localMatch, parentAccessCode: accessCode };
            localChanged = true;
          }
          return merged;
        });
        if (localChanged) {
          saveLocalSnapshot({ ...localSnap, students: nextLocalStudents });
        }
        setStudents(loadedStudents);
        setHasFirestoreData(loadedStudents.length > 0 || schoolSnap.exists());

        const gradesQ = isElevated
          ? query(collection(db, 'grades'), limit(150))
          : query(
              collection(db, 'grades'),
              where('parentUid', '==', user.uid),
              limit(100)
            );
        const gradesSnap = await getDocs(gradesQ);
        setGrades(
          gradesSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GradeRecord, 'id'>),
          }))
        );

        const behaviorQ = isElevated
          ? query(collection(db, 'behaviorLogs'), limit(120))
          : query(
              collection(db, 'behaviorLogs'),
              where('parentUid', '==', user.uid),
              where('approvalStatus', '==', 'approved'),
              limit(80)
            );
        const behaviorSnap = await getDocs(behaviorQ);
        setBehaviorLogs(
          behaviorSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BehaviorLog, 'id'>),
          }))
        );

        const attendanceQ = isElevated
          ? query(collection(db, 'attendance'), limit(120))
          : query(
              collection(db, 'attendance'),
              where('parentUid', '==', user.uid),
              limit(60)
            );
        const attendanceSnap = await getDocs(attendanceQ);
        setAttendance(
          attendanceSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AttendanceRecord, 'id'>),
          }))
        );

        const lessonsQ = query(
          collection(db, 'lessons'),
          where('schoolId', '==', SCHOOL_ID),
          limit(60)
        );
        const lessonsSnap = await getDocs(lessonsQ);
        setLessons(
          lessonsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LessonHomework, 'id'>),
          }))
        );

        const annQ = query(
          collection(db, 'announcements'),
          where('schoolId', '==', SCHOOL_ID),
          limit(40)
        );
        const annSnap = await getDocs(annQ);
        setAnnouncements(
          annSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Announcement, 'id'>),
          }))
        );

        const meetingsQ = isElevated
          ? query(collection(db, 'meetingRequests'), limit(60))
          : query(
              collection(db, 'meetingRequests'),
              where('parentUid', '==', user.uid),
              limit(30)
            );
        const meetingsSnap = await getDocs(meetingsQ);
        setMeetingRequests(
          meetingsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MeetingRequest, 'id'>),
          }))
        );

        if (userProfile.role === 'admin') {
          const auditQ = query(collection(db, 'auditLogs'), limit(80));
          const auditSnap = await getDocs(auditQ);
          setAuditLogs(
            auditSnap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                schoolId: raw.schoolId,
                actorUid: raw.actorUid,
                actorName: raw.actorName,
                actorRole: raw.actorRole,
                action: raw.action,
                targetType: raw.targetType,
                targetId: raw.targetId,
                summary: raw.summary,
                createdAtIso:
                  raw.createdAt?.toDate?.()?.toISOString?.()?.slice(0, 16)?.replace('T', ' ') ||
                  todayIso(),
              };
            })
          );
        } else {
          setAuditLogs([]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'school-collections');
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  const ensureUserProfile = useCallback(async (user: User): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    let loadedProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        loadedProfile = snap.data() as UserProfile;
      } else {
        const isOwnerAdmin =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
          user.emailVerified;
        const defaultRole: UserRole = isOwnerAdmin ? 'admin' : 'parent';
        const fullName = (
          user.displayName || (isOwnerAdmin ? 'مدير المدرسة' : 'ولي أمر')
        ).slice(0, 120);
        const newProfile: UserProfile = {
          uid: user.uid,
          fullName,
          role: defaultRole,
          schoolId: SCHOOL_ID,
          avatarInitials: makeInitials(fullName),
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: (user.email || '').slice(0, 160),
          phone: '',
          updatedAt: serverTimestamp(),
        });
        loadedProfile = newProfile;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
    return loadedProfile!;
  }, []);

  useEffect(() => {
    const offlineTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 1800);

    const unsub = onAuthStateChanged(auth, async (user) => {
      window.clearTimeout(offlineTimer);
      setFirebaseUser(user);
      if (isCodeSessionRef.current || isDemoModeRef.current) {
        setAuthReady(true);
        return;
      }
      if (user) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          hydrateFromLocal();
          setAuthReady(true);
          return;
        }
        try {
          const userProf = await ensureUserProfile(user);
          if (isCodeSessionRef.current || isDemoModeRef.current) {
            setAuthReady(true);
            return;
          }
          setProfile(userProf);
          setActiveViewRole(userProf.role);
          await loadFirestoreCollections(user, userProf);
        } catch (err) {
          console.error(err);
          hydrateFromLocal();
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return () => {
      window.clearTimeout(offlineTimer);
      unsub();
    };
  }, [ensureUserProfile, hydrateFromLocal, loadFirestoreCollections]);

  const loginWithParentCode = useCallback(
    (phone: string, code: string): { ok: boolean; error?: string } => {
      const normalized = normalizeIraqiPhone(phone);
      const cleanId = toWesternDigits(phone).trim().replace(/\s+/g, ' ').toLowerCase();
      const cleanCode = normalizeAccessCode(code);
      if (cleanCode.length < 4) {
        return { ok: false, error: 'يرجى إدخال كود الدخول المسلّم من إدارة المدرسة.' };
      }

      const snap = hydrateFromLocal();
      const allStudents = [
        ...students,
        ...snap.students.filter((ls) => !students.some((s) => s.id === ls.id)),
      ];
      const allStaff = [
        ...staffAccounts,
        ...snap.staffAccounts.filter((la) => !staffAccounts.some((a) => a.id === la.id)),
      ];
      const matched =
        normalized.length >= 10
          ? allStudents.filter(
              (s) =>
                normalizeIraqiPhone(s.parentPhone || '') === normalized &&
                normalizeAccessCode(s.parentAccessCode || '') === cleanCode
            )
          : [];

      if (matched.length === 0) {
        const staffHit = allStaff.find((acc) => {
          const idMatch =
            toWesternDigits(acc.username).trim().replace(/\s+/g, ' ').toLowerCase() === cleanId ||
            (normalized.length >= 10 &&
              normalizeIraqiPhone(acc.username) === normalized);
          return idMatch && normalizeAccessCode(acc.accessCode) === cleanCode;
        });
        if (staffHit) {
          return {
            ok: false,
            error:
              staffHit.role === 'teacher'
                ? 'هذه البيانات تخص حساب مدرس — اضغط على تبويب «المدرس» في الأعلى ثم سجّل الدخول.'
                : 'هذه البيانات تخص حساب الإدارة — اضغط على تبويب «الإدارة» في الأعلى ثم سجّل الدخول.',
          };
        }
        if (normalized.length < 10) {
          return { ok: false, error: 'يرجى إدخال رقم هاتف عراقي صحيح (مثال: 07801234412).' };
        }
        return {
          ok: false,
          error: 'رقم الهاتف أو الكود غير مطابق. تأكد من الإدارة أو استخدم «دخول سريع للتجربة» بالأسفل.',
        };
      }

      setStudents(allStudents);
      const parentUid = matched[0].parentUid;
      const parentName = matched[0].parentName || 'ولي أمر';
      isCodeSessionRef.current = true;
      isDemoModeRef.current = false;
      setIsCodeSession(true);
      setIsDemoMode(false);
      setProfile({
        uid: parentUid,
        fullName: parentName,
        role: 'parent',
        schoolId: SCHOOL_ID,
        avatarInitials: makeInitials(parentName),
      });
      setActiveViewRole('parent');
      showNotice(
        'تم تسجيل دخول ولي الأمر',
        `مرحباً ${parentName}، تم عرض ملف أبنائك (${matched.length}).`,
        'positive'
      );
      return { ok: true };
    },
    [hydrateFromLocal, showNotice, staffAccounts, students]
  );

  const loginWithStaffCode = useCallback(
    (
      role: 'teacher' | 'admin',
      identifier: string,
      code: string
    ): { ok: boolean; error?: string } => {
      const cleanId = toWesternDigits(identifier).trim().replace(/\s+/g, ' ').toLowerCase();
      const normalizedPhone = normalizeIraqiPhone(identifier);
      const cleanCode = normalizeAccessCode(code);
      const snap = hydrateFromLocal();

      const allStaff = [
        ...staffAccounts,
        ...snap.staffAccounts.filter((la) => !staffAccounts.some((a) => a.id === la.id)),
      ];
      const allStudents = [
        ...students,
        ...snap.students.filter((ls) => !students.some((s) => s.id === ls.id)),
      ];

      const matchesCredentials = (acc: StaffAccount) => {
        const idMatch =
          toWesternDigits(acc.username).trim().replace(/\s+/g, ' ').toLowerCase() === cleanId ||
          (normalizedPhone.length >= 10 &&
            normalizeIraqiPhone(acc.username) === normalizedPhone);
        return idMatch && normalizeAccessCode(acc.accessCode) === cleanCode;
      };

      const matchedRoleAccount = allStaff.find((acc) => {
        const roleMatch =
          role === 'admin'
            ? acc.role === 'admin' || acc.role === 'counselor'
            : acc.role === 'teacher';
        return roleMatch && matchesCredentials(acc);
      });

      if (matchedRoleAccount && !matchedRoleAccount.active) {
        return {
          ok: false,
          error: 'هذا الحساب موقوف حالياً. يمكنك تفعيله من لوحة الإدارة.',
        };
      }

      const account = matchedRoleAccount;

      if (!account) {
        const otherStaff = allStaff.find(matchesCredentials);
        if (otherStaff) {
          return {
            ok: false,
            error:
              otherStaff.role === 'teacher'
                ? 'هذه البيانات تخص حساب مدرس — انتقل إلى تبويب «المدرس» في الأعلى.'
                : 'هذه البيانات تخص حساب الإدارة — انتقل إلى تبويب «الإدارة» في الأعلى.',
          };
        }
        const isParentMatch =
          normalizedPhone.length >= 10 &&
          allStudents.some(
            (s) =>
              normalizeIraqiPhone(s.parentPhone || '') === normalizedPhone &&
              normalizeAccessCode(s.parentAccessCode || '') === cleanCode
          );
        if (isParentMatch) {
          return {
            ok: false,
            error: 'هذه البيانات تخص حساب ولي أمر — انتقل إلى تبويب «ولي الأمر» في الأعلى.',
          };
        }
        return {
          ok: false,
          error:
            role === 'admin'
              ? 'اسم مستخدم الإدارة أو كلمة المرور غير صحيحة (أو تم تعديل/حذف الحساب الافتراضي).'
              : 'رقم هاتف المدرس أو الرمز السري غير صحيح. تأكد من إدخالها بدون مسافات.',
        };
      }

      setStaffAccounts(allStaff);
      isCodeSessionRef.current = true;
      isDemoModeRef.current = false;
      setIsCodeSession(true);
      setIsDemoMode(false);
      setProfile({
        uid: account.id,
        fullName: account.fullName,
        role: account.role,
        schoolId: SCHOOL_ID,
        avatarInitials: makeInitials(account.fullName),
        subjectSpecialty: account.subjectSpecialty,
      });
      setActiveViewRole(account.role);
      showNotice(
        `أهلاً بك ${account.fullName}`,
        `تم فتح ${ROLE_LABELS[account.role]} بنجاح.`,
        'positive'
      );
      return { ok: true };
    },
    [hydrateFromLocal, showNotice, staffAccounts, students]
  );

  const restoreDefaultAdmin = useCallback(() => {
    const defaultAdmin = DEFAULT_STAFF_ACCOUNTS[0];
    const snap = hydrateFromLocal();
    const rest = snap.staffAccounts.filter(
      (a) => a.id !== defaultAdmin.id && a.username.trim().toLowerCase() !== 'admin'
    );
    const merged = [defaultAdmin, ...rest];
    setStaffAccounts(merged);
    saveLocalSnapshot({ ...snap, staffAccounts: merged });
    isCodeSessionRef.current = true;
    isDemoModeRef.current = false;
    setIsCodeSession(true);
    setIsDemoMode(false);
    setProfile({
      uid: defaultAdmin.id,
      fullName: defaultAdmin.fullName,
      role: defaultAdmin.role,
      schoolId: SCHOOL_ID,
      avatarInitials: makeInitials(defaultAdmin.fullName),
      subjectSpecialty: defaultAdmin.subjectSpecialty,
    });
    setActiveViewRole('admin');
    showNotice(
      'تمت استعادة حساب الإدارة',
      'تم تفعيل الدخول (admin / 202610) وفتح لوحة الإدارة.',
      'positive'
    );
  }, [hydrateFromLocal, showNotice]);

  const enterDemoMode = useCallback(
    (role: UserRole = 'parent') => {
      const snap = hydrateFromLocal();
      isDemoModeRef.current = true;
      isCodeSessionRef.current = false;
      setIsDemoMode(true);
      setIsCodeSession(false);
      setProfile({
        uid:
          role === 'parent'
            ? snap.students[0]?.parentUid || 'local-parent-482910'
            : 'staff-admin-1',
        fullName:
          role === 'teacher'
            ? 'أ. حيدر عبد الأمير'
            : role === 'admin' || role === 'counselor'
              ? 'إدارة متوسطة المصطفى للبنين'
              : snap.students[0]?.parentName || 'علي حسن الشمري',
        role,
        schoolId: SCHOOL_ID,
        avatarInitials: role === 'teacher' ? 'حع' : role === 'admin' ? 'إم' : 'عح',
        subjectSpecialty: role === 'teacher' ? 'الرياضيات' : undefined,
      });
      setActiveViewRole(role);
      showNotice(
        'تم تفعيل المعاينة التفاعلية',
        'يمكنك تجربة جميع الشاشات والأدوار وإدارة الأكواد مباشرةً.',
        'neutral'
      );
    },
    [hydrateFromLocal, showNotice]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      isCodeSessionRef.current = false;
      isDemoModeRef.current = false;
      setIsCodeSession(false);
      setIsDemoMode(false);
      await signInWithPopup(auth, googleProvider);
      showNotice('تم تسجيل الدخول بنجاح', 'مرحباً بك في منصة التواصل المدرسي.', 'positive');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذّر تسجيل الدخول';
      showNotice('لم يكتمل تسجيل الدخول', msg, 'warning');
    }
  }, [showNotice]);

  const logout = useCallback(async () => {
    if (isDemoModeRef.current || isCodeSessionRef.current) {
      isDemoModeRef.current = false;
      isCodeSessionRef.current = false;
      setIsDemoMode(false);
      setIsCodeSession(false);
      setProfile(null);
      return;
    }
    await signOut(auth);
    setProfile(null);
    setStudents([]);
    setGrades([]);
    setBehaviorLogs([]);
    setAttendance([]);
    setLessons([]);
    setAnnouncements([]);
    setMeetingRequests([]);
    setAuditLogs([]);
  }, []);

  const useLocalWrite = isDemoMode || isCodeSession || !firebaseUser;

  const recordAudit = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      if (!profile) return;
      const id = createSafeId('au');
      const safeSummary = summary.slice(0, 300);
      if (useLocalWrite) {
        setAuditLogs((prev) => [
          {
            id,
            schoolId: SCHOOL_ID,
            actorUid: profile.uid,
            actorName: profile.fullName,
            actorRole: activeViewRole,
            action,
            targetType,
            targetId,
            summary: safeSummary,
            createdAtIso: new Date().toISOString().slice(0, 16).replace('T', ' '),
          },
          ...prev,
        ]);
        return;
      }
      if (profile.role === 'parent') return;
      try {
        await setDoc(doc(db, 'auditLogs', id), {
          schoolId: SCHOOL_ID,
          actorUid: firebaseUser!.uid,
          actorName: profile.fullName.slice(0, 120),
          actorRole: profile.role,
          action: action.slice(0, 80),
          targetType: targetType.slice(0, 60),
          targetId: targetId.slice(0, 128),
          summary: safeSummary,
          createdAt: serverTimestamp(),
        });
        setAuditLogs((prev) => [
          {
            id,
            schoolId: SCHOOL_ID,
            actorUid: firebaseUser!.uid,
            actorName: profile.fullName,
            actorRole: profile.role,
            action,
            targetType,
            targetId,
            summary: safeSummary,
            createdAtIso: new Date().toISOString().slice(0, 16).replace('T', ' '),
          },
          ...prev,
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${id}`);
      }
    },
    [activeViewRole, firebaseUser, profile, useLocalWrite]
  );

  const seedInitialData = useCallback(async () => {
    if (!firebaseUser || !profile || profile.role !== 'admin') return;
    setLoadingData(true);
    try {
      const seed = buildSeedData(firebaseUser.uid, profile.fullName);
      const batch = writeBatch(db);

      batch.set(doc(db, 'schools', SCHOOL_ID), {
        name: DEFAULT_SCHOOL.name,
        type: DEFAULT_SCHOOL.type,
        city: DEFAULT_SCHOOL.city,
        directorate: DEFAULT_SCHOOL.directorate,
        academicYear: DEFAULT_SCHOOL.academicYear,
        gradeVisibility: DEFAULT_SCHOOL.gradeVisibility,
        requireApprovalForSensitiveNotes: DEFAULT_SCHOOL.requireApprovalForSensitiveNotes,
        editWindowHours: DEFAULT_SCHOOL.editWindowHours,
        ownerId: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const st of seed.students) {
        const { id, parentPhone: _p, parentAccessCode: _c, ...rest } = st;
        batch.set(doc(db, 'students', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const gr of seed.grades) {
        const { id, ...rest } = gr;
        batch.set(doc(db, 'grades', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const bh of seed.behaviorLogs) {
        const { id, ...rest } = bh;
        batch.set(doc(db, 'behaviorLogs', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const att of seed.attendance) {
        const { id, ...rest } = att;
        batch.set(doc(db, 'attendance', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const ls of seed.lessons) {
        const { id, ...rest } = ls;
        batch.set(doc(db, 'lessons', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const an of seed.announcements) {
        const { id, ...rest } = an;
        batch.set(doc(db, 'announcements', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const mr of seed.meetingRequests) {
        const { id, ...rest } = mr;
        batch.set(doc(db, 'meetingRequests', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const au of seed.auditLogs) {
        const { id, createdAtIso: _ignored, ...rest } = au;
        batch.set(doc(db, 'auditLogs', id), {
          ...rest,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await loadFirestoreCollections(firebaseUser, profile);
      showNotice(
        'تمت تهيئة بيانات المدرسة',
        'أُضيفت بيانات متوسطة المصطفى للبنين إلى قاعدة البيانات.',
        'positive'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed-batch');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, loadFirestoreCollections, profile, showNotice]);

  const refreshData = useCallback(async () => {
    if (firebaseUser && profile && !isCodeSession && !isDemoMode) {
      await loadFirestoreCollections(firebaseUser, profile);
    }
  }, [firebaseUser, isCodeSession, isDemoMode, loadFirestoreCollections, profile]);

  const updateSchoolSettings = useCallback<SchoolContextValue['updateSchoolSettings']>(
    async (patch) => {
      const updated: School = { ...school, ...patch };
      setSchool(updated);
      if (!useLocalWrite && firebaseUser && profile?.role === 'admin') {
        try {
          await updateDoc(doc(db, 'schools', SCHOOL_ID), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `schools/${SCHOOL_ID}`);
        }
      }
      await recordAudit(
        'تحديث إعدادات المدرسة',
        'school',
        SCHOOL_ID,
        `تحديث بيانات: ${updated.name}`
      );
      showNotice('تم حفظ إعدادات المدرسة', `الاسم الحالي: ${updated.name}`, 'positive');
    },
    [firebaseUser, profile?.role, recordAudit, school, showNotice, useLocalWrite]
  );

  const addStudent = useCallback<SchoolContextValue['addStudent']>(
    async (input) => {
      const id = createSafeId('st');
      const normalized = normalizeIraqiPhone(input.parentPhone);
      const masked = maskIraqiPhone(normalized);
      const existingSibling = students.find(
        (s) => normalizeIraqiPhone(s.parentPhone || '') === normalized
      );
      const accessCode =
        normalizeAccessCode(input.parentAccessCode || '') ||
        normalizeAccessCode(existingSibling?.parentAccessCode || '') ||
        generateAccessCode(6);
      const parentUid =
        existingSibling?.parentUid || `parent-${normalized || id}`;

      const record: Student = {
        id,
        schoolId: SCHOOL_ID,
        fullName: input.fullName.trim().slice(0, 120),
        gradeLevel: input.gradeLevel,
        section: input.section,
        parentUid,
        parentName: input.parentName.trim().slice(0, 120),
        parentPhoneMasked: masked,
        parentPhone: normalized,
        parentAccessCode: accessCode,
        rollNumber: Math.max(1, Math.min(9999, Number(input.rollNumber) || 1)),
        ownerId: firebaseUser?.uid || profile?.uid || 'staff-admin-1',
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, parentPhone: _p, parentAccessCode: _c, ...payload } = record;
          await setDoc(doc(db, 'students', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `students/${id}`);
        }
      }
      setStudents((prev) => [record, ...prev]);
      const localSnap = loadLocalSnapshot();
      saveLocalSnapshot({
        ...localSnap,
        students: [record, ...localSnap.students.filter((s) => s.id !== record.id)],
      });
      await recordAudit(
        'إضافة طالب جديد',
        'student',
        id,
        `إضافة الطالب ${record.fullName} · كود ولي الأمر: ${accessCode}`
      );
      showNotice(
        'تم تسجيل الطالب وإصدار كود الدخول',
        `${record.fullName} · كود ولي الأمر: ${accessCode}`,
        'positive'
      );
    },
    [firebaseUser, profile?.uid, recordAudit, showNotice, students, useLocalWrite]
  );

  const linkParentPhone = useCallback<SchoolContextValue['linkParentPhone']>(
    async (studentId, parentName, parentPhone) => {
      const normalized = normalizeIraqiPhone(parentPhone);
      const masked = maskIraqiPhone(normalized);
      const newCode = generateAccessCode(6);
      if (!useLocalWrite && firebaseUser) {
        try {
          await updateDoc(doc(db, 'students', studentId), {
            parentName: parentName.trim().slice(0, 120),
            parentPhoneMasked: masked,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `students/${studentId}`);
        }
      }
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                parentName: parentName.trim(),
                parentPhoneMasked: masked,
                parentPhone: normalized,
                parentAccessCode: newCode,
              }
            : s
        )
      );
      const localSnap = loadLocalSnapshot();
      saveLocalSnapshot({
        ...localSnap,
        students: localSnap.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                parentName: parentName.trim(),
                parentPhoneMasked: masked,
                parentPhone: normalized,
                parentAccessCode: newCode,
              }
            : s
        ),
      });
      await recordAudit(
        'ربط هاتف ولي أمر وإصدار كود',
        'student',
        studentId,
        `ربط الرقم ${masked} · الكود الجديد: ${newCode}`
      );
      showNotice(
        'تم تحديث الهاتف وتوليد كود جديد',
        `الرقم: ${masked} · الكود: ${newCode}`,
        'positive'
      );
    },
    [firebaseUser, recordAudit, showNotice, useLocalWrite]
  );

  const regenerateParentCode = useCallback(
    (studentId: string) => {
      const newCode = generateAccessCode(6);
      setStudents((prev) => {
        const target = prev.find((s) => s.id === studentId);
        if (!target) return prev;
        const targetPhone = normalizeIraqiPhone(target.parentPhone || '');
        const next = prev.map((s) => {
          const sameStudent = s.id === studentId;
          const sameParent =
            targetPhone.length >= 10 &&
            normalizeIraqiPhone(s.parentPhone || '') === targetPhone;
          return sameStudent || sameParent
            ? { ...s, parentAccessCode: newCode }
            : s;
        });
        const localSnap = loadLocalSnapshot();
        saveLocalSnapshot({
          ...localSnap,
          students: localSnap.students.map((s) => {
            const sameStudent = s.id === studentId;
            const sameParent =
              targetPhone.length >= 10 &&
              normalizeIraqiPhone(s.parentPhone || '') === targetPhone;
            return sameStudent || sameParent ? { ...s, parentAccessCode: newCode } : s;
          }),
        });
        return next;
      });
      void recordAudit(
        'تجديد كود ولي الأمر',
        'student',
        studentId,
        `إصدار كود جديد: ${newCode}`
      );
      showNotice(
        'تم توليد كود جديد لولي الأمر',
        `الكود الجديد: ${newCode} — يمكنك نسخه وإرساله الآن.`,
        'positive'
      );
    },
    [recordAudit, showNotice]
  );

  const addStaffAccount = useCallback(
    (input: {
      fullName: string;
      role: 'admin' | 'teacher' | 'counselor';
      username: string;
      accessCode: string;
      subjectSpecialty?: string;
    }) => {
      const account: StaffAccount = {
        id: createSafeId('staff'),
        fullName: input.fullName.trim(),
        role: input.role,
        username: toWesternDigits(input.username).trim(),
        accessCode: normalizeAccessCode(input.accessCode) || generateAccessCode(6),
        subjectSpecialty: input.subjectSpecialty?.trim() || '',
        active: true,
      };
      setStaffAccounts((prev) => [...prev, account]);
      void recordAudit(
        'إضافة حساب كادر',
        'staff',
        account.id,
        `إضافة ${account.fullName} (${ROLE_LABELS[account.role]})`
      );
      showNotice(
        'تم إنشاء حساب الكادر',
        `${account.fullName} · اسم الدخول: ${account.username} · الرمز: ${account.accessCode}`,
        'positive'
      );
    },
    [recordAudit, showNotice]
  );

  const updateStaffCode = useCallback(
    (staffId: string, newCode: string) => {
      const trimmed = normalizeAccessCode(newCode);
      if (trimmed.length < 4) return;
      setStaffAccounts((prev) =>
        prev.map((a) => (a.id === staffId ? { ...a, accessCode: trimmed } : a))
      );
      void recordAudit(
        'تغيير رمز دخول كادر',
        'staff',
        staffId,
        `تحديث رمز الدخول للحساب`
      );
      showNotice('تم تحديث رمز الدخول', 'يمكن استخدام الرمز الجديد فوراً.', 'positive');
    },
    [recordAudit, showNotice]
  );

  const toggleStaffActive = useCallback(
    (staffId: string) => {
      setStaffAccounts((prev) =>
        prev.map((a) => (a.id === staffId ? { ...a, active: !a.active } : a))
      );
      showNotice('تم تحديث حالة الحساب', 'تم حفظ التغيير فوراً.', 'neutral');
    },
    [showNotice]
  );

  const deleteStudent = useCallback(
    async (studentId: string) => {
      const target = students.find((s) => s.id === studentId);
      if (!useLocalWrite && firebaseUser) {
        try {
          await deleteDoc(doc(db, 'students', studentId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `students/${studentId}`);
        }
      }
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      const localSnap = loadLocalSnapshot();
      saveLocalSnapshot({
        ...localSnap,
        students: localSnap.students.filter((s) => s.id !== studentId),
      });
      setGrades((prev) => prev.filter((g) => g.studentId !== studentId));
      setBehaviorLogs((prev) => prev.filter((b) => b.studentId !== studentId));
      setAttendance((prev) => prev.filter((a) => a.studentId !== studentId));
      setMeetingRequests((prev) => prev.filter((m) => m.studentId !== studentId));
      if (target) {
        await recordAudit(
          'حذف طالب',
          'student',
          studentId,
          `حذف الطالب ${target.fullName} وسجلاته المرتبطة`
        );
        showNotice('تم حذف الطالب', `أُزيل ${target.fullName} من السجل بنجاح.`, 'neutral');
      }
    },
    [firebaseUser, recordAudit, showNotice, students, useLocalWrite]
  );

  const deleteStaffAccount = useCallback(
    (staffId: string) => {
      const target = staffAccounts.find((a) => a.id === staffId);
      if (!target) return;
      if (target.id === profile?.uid) {
        showNotice(
          'لا يمكن حذف حسابك الحالي',
          'سجّل الدخول بحساب مدير آخر إذا كنت ترغب بحذف هذا الحساب.',
          'warning'
        );
        return;
      }
      if (target.role === 'admin') {
        const remainingAdmins = staffAccounts.filter(
          (a) => a.role === 'admin' && a.id !== staffId
        );
        if (remainingAdmins.length === 0) {
          showNotice(
            'يجب إبقاء مدير واحد على الأقل',
            'أضف حساب مدير جديد قبل حذف حساب المدير الأخير حتى لا تفقد الدخول للوحة الإدارة.',
            'warning'
          );
          return;
        }
      }
      setStaffAccounts((prev) => prev.filter((a) => a.id !== staffId));
      void recordAudit(
        'حذف حساب كادر',
        'staff',
        staffId,
        `إزالة الحساب: ${target.fullName} (${ROLE_LABELS[target.role]})`
      );
      showNotice('تم حذف الحساب', `أُزيل ${target.fullName} بنجاح.`, 'neutral');
    },
    [profile?.uid, recordAudit, showNotice, staffAccounts]
  );

  const clearAllSchoolData = useCallback(() => {
    setStudents([]);
    setGrades([]);
    setBehaviorLogs([]);
    setAttendance([]);
    setLessons([]);
    setAnnouncements([]);
    setMeetingRequests([]);
    saveLocalSnapshot({
      school,
      staffAccounts,
      students: [],
      grades: [],
      behaviorLogs: [],
      attendance: [],
      lessons: [],
      announcements: [],
      meetingRequests: [],
      auditLogs: [],
    });
    setAuditLogs([]);
    showNotice(
      'تم مسح جميع البيانات التجريبية',
      'السجل الآن فارغ وجاهز لإضافة طلابك وبيانات مدرستك الحقيقية.',
      'positive'
    );
  }, [school, showNotice, staffAccounts]);

  const addGrade = useCallback<SchoolContextValue['addGrade']>(
    async (input) => {
      const student = students.find((s) => s.id === input.studentId);
      if (!student || !profile) return;
      const id = createSafeId('gr');
      const clampedScore = Math.max(0, Math.min(100, Number(input.score)));
      const record: GradeRecord = {
        id,
        schoolId: SCHOOL_ID,
        studentId: student.id,
        studentName: student.fullName,
        gradeLevel: student.gradeLevel,
        section: student.section,
        subject: input.subject,
        assessmentType: input.assessmentType,
        score: clampedScore,
        maxScore: 100,
        classAverage: Math.max(0, Math.min(100, Number(input.classAverage) || 75)),
        note: input.note.trim().slice(0, 300),
        teacherUid: firebaseUser?.uid || profile.uid,
        teacherName: profile.fullName,
        parentUid: student.parentUid,
        published: input.published,
        date: todayIso(),
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, ...payload } = record;
          await setDoc(doc(db, 'grades', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `grades/${id}`);
        }
      }
      setGrades((prev) => [record, ...prev]);
      await recordAudit(
        'رصد درجة',
        'grade',
        id,
        `${student.fullName} · ${record.subject} (${record.assessmentType}): ${record.score}/100`
      );
      showNotice(
        'إشعار فوري لولي الأمر (درجة جديدة)',
        `ولي أمر الطالب ${student.fullName}، أُضيفت درجة مادة ${record.subject}: ${record.score}/100 (${record.assessmentType}).`,
        clampedScore >= 50 ? 'positive' : 'warning'
      );
    },
    [firebaseUser, profile, recordAudit, showNotice, students, useLocalWrite]
  );

  const addBehaviorLog = useCallback<SchoolContextValue['addBehaviorLog']>(
    async (input) => {
      const student = students.find((s) => s.id === input.studentId);
      if (!student || !profile) return;
      const id = createSafeId('bh');
      const needsApproval =
        input.type === 'warning' &&
        school.requireApprovalForSensitiveNotes &&
        activeViewRole !== 'admin';
      const record: BehaviorLog = {
        id,
        schoolId: SCHOOL_ID,
        studentId: student.id,
        studentName: student.fullName,
        gradeLevel: student.gradeLevel,
        section: student.section,
        type: input.type,
        category: input.category,
        note: input.note.trim().slice(0, 400),
        teacherUid: firebaseUser?.uid || profile.uid,
        teacherName: profile.fullName,
        parentUid: student.parentUid,
        approvalStatus: needsApproval ? 'pending' : 'approved',
        parentAcknowledged: false,
        date: todayIso(),
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, ...payload } = record;
          await setDoc(doc(db, 'behaviorLogs', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `behaviorLogs/${id}`);
        }
      }
      setBehaviorLogs((prev) => [record, ...prev]);
      await recordAudit(
        input.type === 'positive' ? 'إجراء إيجابي' : 'تنبيه سلوكي',
        'behavior',
        id,
        `${student.fullName} · ${record.category}`
      );
      showNotice(
        needsApproval
          ? 'أُرسلت الملاحظة لاعتماد الإدارة'
          : input.type === 'positive'
            ? 'إشعار فوري لولي الأمر (مبادرة إيجابية)'
            : 'إشعار فوري لولي الأمر (تنبيه سلوكي)',
        needsApproval
          ? 'بانتظار موافقة إدارة المدرسة قبل إرسالها لولي الأمر.'
          : input.type === 'positive'
            ? `نفخر بالطالب ${student.fullName} اليوم (${record.category}).`
            : `ولي الأمر الكريم، لوحظ اليوم (${record.category}) للطالب ${student.fullName}. نرجو التعاون والمتابعة.`,
        input.type === 'positive' ? 'positive' : 'warning'
      );
    },
    [
      activeViewRole,
      firebaseUser,
      profile,
      recordAudit,
      school.requireApprovalForSensitiveNotes,
      showNotice,
      students,
      useLocalWrite,
    ]
  );

  const acknowledgeBehavior = useCallback<SchoolContextValue['acknowledgeBehavior']>(
    async (logId) => {
      if (!useLocalWrite && firebaseUser) {
        try {
          await updateDoc(doc(db, 'behaviorLogs', logId), {
            parentAcknowledged: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `behaviorLogs/${logId}`);
        }
      }
      setBehaviorLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, parentAcknowledged: true } : l))
      );
      showNotice('تم تأكيد الاطلاع', 'شُكراً لتواصلك ومتابعتك المستمرة.', 'positive');
    },
    [firebaseUser, showNotice, useLocalWrite]
  );

  const updateBehaviorApproval = useCallback<
    SchoolContextValue['updateBehaviorApproval']
  >(
    async (logId, approvalStatus) => {
      if (!useLocalWrite && firebaseUser) {
        try {
          await updateDoc(doc(db, 'behaviorLogs', logId), {
            approvalStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `behaviorLogs/${logId}`);
        }
      }
      setBehaviorLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, approvalStatus } : l))
      );
      await recordAudit(
        'اعتماد ملاحظة سلوكية',
        'behavior',
        logId,
        approvalStatus === 'approved'
          ? 'اعتماد ونشر الملاحظة لولي الأمر'
          : 'إخفاء الملاحظة'
      );
      showNotice(
        approvalStatus === 'approved'
          ? 'تم اعتماد الملاحظة وإرسالها'
          : 'تم تحديث حالة الملاحظة',
        approvalStatus === 'approved'
          ? 'أصبحت الملاحظة ظاهرة الآن لولي الأمر.'
          : 'تم إخفاء الملاحظة من واجهة ولي الأمر.',
        'neutral'
      );
    },
    [firebaseUser, recordAudit, showNotice, useLocalWrite]
  );

  const setAttendanceStatus = useCallback<SchoolContextValue['setAttendanceStatus']>(
    async (studentId, status, note = '', date = todayIso()) => {
      const student = students.find((s) => s.id === studentId);
      if (!student || !profile) return;
      const docId = `att-${date}-${studentId}`;
      const existing = attendance.find(
        (a) => a.studentId === studentId && a.date === date
      );
      const record: AttendanceRecord = {
        id: existing?.id || docId,
        schoolId: SCHOOL_ID,
        studentId: student.id,
        studentName: student.fullName,
        gradeLevel: student.gradeLevel,
        section: student.section,
        date,
        status,
        note: note.trim().slice(0, 200),
        teacherUid: firebaseUser?.uid || profile.uid,
        teacherName: profile.fullName,
        parentUid: student.parentUid,
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          if (existing) {
            await updateDoc(doc(db, 'attendance', existing.id), {
              status,
              note: record.note,
              updatedAt: serverTimestamp(),
            });
          } else {
            const { id: _id, ...payload } = record;
            await setDoc(doc(db, 'attendance', docId), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `attendance/${record.id}`);
        }
      }
      setAttendance((prev) => {
        const rest = prev.filter((a) => !(a.studentId === studentId && a.date === date));
        return [record, ...rest];
      });
      await recordAudit(
        'تسجيل حضور',
        'attendance',
        record.id,
        `${student.fullName}: ${status} (${date})`
      );
      if (status === 'غائب' || status === 'متأخر') {
        showNotice(
          `إشعار فوري (${status})`,
          `نود إعلامكم بتسجيل حالة (${status}) للطالب ${student.fullName} بتاريخ ${date}.`,
          'warning'
        );
      }
    },
    [attendance, firebaseUser, profile, recordAudit, showNotice, students, useLocalWrite]
  );

  const addLesson = useCallback<SchoolContextValue['addLesson']>(
    async (input) => {
      if (!profile) return;
      const id = createSafeId('ls');
      const record: LessonHomework = {
        id,
        schoolId: SCHOOL_ID,
        gradeLevel: input.gradeLevel,
        section: input.section,
        subject: input.subject,
        title: input.title.trim().slice(0, 140),
        summary: input.summary.trim().slice(0, 600),
        homework: input.homework.trim().slice(0, 500),
        dueDate: input.dueDate,
        photoKey: input.photoKey,
        teacherUid: firebaseUser?.uid || profile.uid,
        teacherName: profile.fullName,
        date: todayIso(),
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, ...payload } = record;
          await setDoc(doc(db, 'lessons', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `lessons/${id}`);
        }
      }
      setLessons((prev) => [record, ...prev]);
      await recordAudit(
        'إضافة درس وواجب',
        'lesson',
        id,
        `${record.subject} · ${record.gradeLevel} (${record.section}): ${record.title}`
      );
      showNotice(
        'إشعار فوري (واجب بيتي جديد)',
        `واجب اليوم لصف ${record.gradeLevel} - شعبة ${record.section} في مادة ${record.subject}.`,
        'positive'
      );
    },
    [firebaseUser, profile, recordAudit, showNotice, useLocalWrite]
  );

  const deleteLesson = useCallback(
    async (lessonId: string) => {
      const target = lessons.find((l) => l.id === lessonId);
      if (!useLocalWrite && firebaseUser) {
        try {
          await deleteDoc(doc(db, 'lessons', lessonId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `lessons/${lessonId}`);
        }
      }
      setLessons((prev) => prev.filter((l) => l.id !== lessonId));
      const localSnap = loadLocalSnapshot();
      saveLocalSnapshot({
        ...localSnap,
        lessons: localSnap.lessons.filter((l) => l.id !== lessonId),
      });
      if (target) {
        await recordAudit(
          'حذف تحضير يومي',
          'lesson',
          lessonId,
          `حذف درس ${target.subject} (${target.gradeLevel} - ${target.section}): ${target.title}`
        );
        showNotice('تم حذف التحضير اليومي', `أُزيل درس: ${target.title}`, 'neutral');
      }
    },
    [firebaseUser, lessons, recordAudit, showNotice, useLocalWrite]
  );

  const addAnnouncement = useCallback<SchoolContextValue['addAnnouncement']>(
    async (input) => {
      if (!profile) return;
      const id = createSafeId('an');
      const record: Announcement = {
        id,
        schoolId: SCHOOL_ID,
        title: input.title.trim().slice(0, 160),
        body: input.body.trim().slice(0, 1000),
        category: input.category,
        targetGrade: input.targetGrade,
        authorUid: firebaseUser?.uid || profile.uid,
        authorName: profile.fullName,
        pinned: input.pinned,
        photoKey: input.photoKey,
        date: todayIso(),
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, ...payload } = record;
          await setDoc(doc(db, 'announcements', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
        }
      }
      setAnnouncements((prev) => [record, ...prev]);
      await recordAudit('نشر تعميم إداري', 'announcement', id, `${record.category}: ${record.title}`);
      showNotice('تم نشر التعميم الرسمي', record.title, 'positive');
    },
    [firebaseUser, profile, recordAudit, showNotice, useLocalWrite]
  );

  const addMeetingRequest = useCallback<SchoolContextValue['addMeetingRequest']>(
    async (input) => {
      const student = students.find((s) => s.id === input.studentId);
      if (!student || !profile) return;
      const id = createSafeId('mr');
      const record: MeetingRequest = {
        id,
        schoolId: SCHOOL_ID,
        studentId: student.id,
        studentName: student.fullName,
        parentUid: firebaseUser?.uid || profile.uid,
        parentName: profile.fullName,
        subject: input.subject.trim().slice(0, 120),
        preferredDate: input.preferredDate,
        reason: input.reason.trim().slice(0, 500),
        status: 'قيد المراجعة',
        adminReply: '',
      };
      if (!useLocalWrite && firebaseUser) {
        try {
          const { id: _id, ...payload } = record;
          await setDoc(doc(db, 'meetingRequests', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `meetingRequests/${id}`);
        }
      }
      setMeetingRequests((prev) => [record, ...prev]);
      showNotice(
        'تم إرسال طلب الموعد',
        `سيراجع المرشد التربوي طلبك بخصوص ${student.fullName}.`,
        'positive'
      );
    },
    [firebaseUser, profile, showNotice, students, useLocalWrite]
  );

  const updateMeetingStatus = useCallback<SchoolContextValue['updateMeetingStatus']>(
    async (requestId, status, adminReply) => {
      if (!useLocalWrite && firebaseUser) {
        try {
          await updateDoc(doc(db, 'meetingRequests', requestId), {
            status,
            adminReply: adminReply.trim().slice(0, 400),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `meetingRequests/${requestId}`);
        }
      }
      setMeetingRequests((prev) =>
        prev.map((m) => (m.id === requestId ? { ...m, status, adminReply } : m))
      );
      await recordAudit(
        'الرد على طلب موعد',
        'meeting',
        requestId,
        `تحديث الحالة إلى: ${status}`
      );
      showNotice('تم تحديث حالة الموعد', `الحالة الجديدة: ${status}`, 'positive');
    },
    [firebaseUser, recordAudit, showNotice, useLocalWrite]
  );

  return (
    <SchoolContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        isDemoMode,
        isCodeSession,
        activeViewRole,
        setActiveViewRole: (role) => {
          setActiveViewRole(role);
        },
        loadingData,
        hasFirestoreData,
        school,
        staffAccounts,
        students,
        grades,
        behaviorLogs,
        attendance,
        lessons,
        announcements,
        meetingRequests,
        auditLogs,
        toast,
        dismissToast,
        showNotice,
        loginWithGoogle,
        loginWithParentCode,
        loginWithStaffCode,
        restoreDefaultAdmin,
        enterDemoMode,
        logout,
        seedInitialData,
        refreshData,
        updateSchoolSettings,
        addStudent,
        linkParentPhone,
        deleteStudent,
        regenerateParentCode,
        addStaffAccount,
        updateStaffCode,
        toggleStaffActive,
        deleteStaffAccount,
        clearAllSchoolData,
        addGrade,
        addBehaviorLog,
        acknowledgeBehavior,
        updateBehaviorApproval,
        setAttendanceStatus,
        addLesson,
        deleteLesson,
        addAnnouncement,
        addMeetingRequest,
        updateMeetingStatus,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used inside SchoolProvider');
  return ctx;
}
