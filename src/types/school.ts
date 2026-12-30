export type UserRole = 'parent' | 'teacher' | 'counselor' | 'admin';

export type SchoolType =
  | 'متوسطة بنين'
  | 'متوسطة بنات'
  | 'ثانوية بنين'
  | 'ثانوية بنات'
  | 'إعدادية بنين'
  | 'إعدادية بنات';

export type GradeLevel =
  | 'الأول المتوسط'
  | 'الثاني المتوسط'
  | 'الثالث المتوسط'
  | 'الرابع الإعدادي'
  | 'الخامس الإعدادي'
  | 'السادس الإعدادي';

export type SectionLetter = 'أ' | 'ب' | 'ج' | 'د';

export type AssessmentType =
  | 'يومي'
  | 'شفوي'
  | 'شهري أول'
  | 'شهري ثاني'
  | 'نصف السنة'
  | 'فصل ثاني';

export type BehaviorType = 'positive' | 'warning';

export type BehaviorCategory =
  | 'مشاركة'
  | 'تفوق'
  | 'تعاون'
  | 'التزام'
  | 'تأخر'
  | 'عدم إحضار دفتر'
  | 'مخالفة زي'
  | 'إزعاج';

export type AttendanceStatus = 'حاضر' | 'غائب' | 'متأخر' | 'مجاز';

export type PhotoKey = 'library' | 'science' | 'honor' | 'courtyard';

export type AnnouncementCategory =
  | 'تعميم رسمي'
  | 'عطلة'
  | 'اجتماع أولياء أمور'
  | 'امتحانات'
  | 'تكريم';

export type MeetingStatus = 'قيد المراجعة' | 'تم التأكيد' | 'مكتمل';

export type ApprovalStatus = 'approved' | 'pending' | 'hidden';

export interface School {
  id: string;
  name: string;
  type: SchoolType;
  city: string;
  directorate: string;
  academicYear: string;
  gradeVisibility: boolean;
  requireApprovalForSensitiveNotes: boolean;
  editWindowHours: number;
  ownerId: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  role: UserRole;
  schoolId: string;
  avatarInitials: string;
  subjectSpecialty?: string;
}

export interface Student {
  id: string;
  schoolId: string;
  fullName: string;
  gradeLevel: GradeLevel;
  section: SectionLetter;
  parentUid: string;
  parentName: string;
  parentPhoneMasked: string;
  parentPhone?: string;
  parentAccessCode?: string;
  rollNumber: number;
  ownerId: string;
}

export interface StaffAccount {
  id: string;
  fullName: string;
  role: 'admin' | 'teacher' | 'counselor';
  username: string;
  accessCode: string;
  subjectSpecialty?: string;
  active: boolean;
}

export interface GradeRecord {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeLevel: GradeLevel;
  section: SectionLetter;
  subject: string;
  assessmentType: AssessmentType;
  score: number;
  maxScore: number;
  classAverage: number;
  note: string;
  teacherUid: string;
  teacherName: string;
  parentUid: string;
  published: boolean;
  date: string;
}

export interface BehaviorLog {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeLevel: GradeLevel;
  section: SectionLetter;
  type: BehaviorType;
  category: BehaviorCategory;
  note: string;
  teacherUid: string;
  teacherName: string;
  parentUid: string;
  approvalStatus: ApprovalStatus;
  parentAcknowledged: boolean;
  date: string;
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeLevel: GradeLevel;
  section: SectionLetter;
  date: string;
  status: AttendanceStatus;
  note: string;
  teacherUid: string;
  teacherName: string;
  parentUid: string;
}

export interface LessonHomework {
  id: string;
  schoolId: string;
  gradeLevel: GradeLevel;
  section: SectionLetter;
  subject: string;
  title: string;
  summary: string;
  homework: string;
  dueDate: string;
  photoKey: PhotoKey;
  teacherUid: string;
  teacherName: string;
  date: string;
}

export interface Announcement {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  targetGrade: string;
  authorUid: string;
  authorName: string;
  pinned: boolean;
  photoKey: PhotoKey;
  date: string;
}

export interface MeetingRequest {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  parentUid: string;
  parentName: string;
  subject: string;
  preferredDate: string;
  reason: string;
  status: MeetingStatus;
  adminReply: string;
}

export interface AuditLog {
  id: string;
  schoolId: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAtIso?: string;
}

export interface ToastNotice {
  id: string;
  title: string;
  body: string;
  tone: 'positive' | 'warning' | 'neutral';
}

export const SCHOOL_ID = 'al-mustafa-diwaniyah';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'quarter859@gmail.com';

export const SCHOOL_TYPES: SchoolType[] = [
  'متوسطة بنين',
  'متوسطة بنات',
  'ثانوية بنين',
  'ثانوية بنات',
  'إعدادية بنين',
  'إعدادية بنات',
];

export const GRADE_LEVELS: GradeLevel[] = [
  'الأول المتوسط',
  'الثاني المتوسط',
  'الثالث المتوسط',
  'الرابع الإعدادي',
  'الخامس الإعدادي',
  'السادس الإعدادي',
];

export const SECTIONS: SectionLetter[] = ['أ', 'ب', 'ج', 'د'];

export const SUBJECTS: string[] = [
  'الرياضيات',
  'اللغة العربية',
  'اللغة الإنكليزية',
  'الفيزياء',
  'الكيمياء',
  'الأحياء',
  'التربية الإسلامية',
  'الاجتماعيات',
  'الحاسوب',
];

export const ASSESSMENT_TYPES: AssessmentType[] = [
  'يومي',
  'شفوي',
  'شهري أول',
  'شهري ثاني',
  'نصف السنة',
  'فصل ثاني',
];

export const POSITIVE_CATEGORIES: BehaviorCategory[] = [
  'مشاركة',
  'تفوق',
  'تعاون',
  'التزام',
];

export const WARNING_CATEGORIES: BehaviorCategory[] = [
  'تأخر',
  'عدم إحضار دفتر',
  'مخالفة زي',
  'إزعاج',
];

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'حاضر',
  'غائب',
  'متأخر',
  'مجاز',
];

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'تعميم رسمي',
  'عطلة',
  'اجتماع أولياء أمور',
  'امتحانات',
  'تكريم',
];

export const PHOTO_ASSETS: Record<PhotoKey, { url: string; alt: string }> = {
  courtyard: {
    url: '/src/assets/images/school_courtyard_hero_1798580706137.jpg',
    alt: 'ساحة المدرسة في وقت الأصيل بالديوانية',
  },
  library: {
    url: '/src/assets/images/library_study_card_1798580705867.jpg',
    alt: 'طاولة مكتبة مدرسية دافئة مع دفاتر وكتب دراسية',
  },
  science: {
    url: '/src/assets/images/science_classroom_card_1798580706497.jpg',
    alt: 'مختبر العلوم والأدوات المدرسية في صف مشمس',
  },
  honor: {
    url: '/src/assets/images/honor_board_card_1798580707112.jpg',
    alt: 'شهادة تقدير وتكريم مدرسي مع شريط زيتوني',
  },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  parent: 'ولي أمر',
  teacher: 'مدرس',
  counselor: 'مرشد تربوي',
  admin: 'إدارة المدرسة',
};

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function toWesternDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

export function normalizeAccessCode(code: string): string {
  return toWesternDigits(code).replace(/\s+/g, '').trim();
}

export function maskIraqiPhone(phone: string): string {
  const digits = toWesternDigits(phone).replace(/\D/g, '');
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)}****${digits.slice(-3)}`;
}

export function normalizeIraqiPhone(phone: string): string {
  const digits = toWesternDigits(phone).replace(/\D/g, '');
  if (digits.startsWith('964') && digits.length >= 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function generateAccessCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}
