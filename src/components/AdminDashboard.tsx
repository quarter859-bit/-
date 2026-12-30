import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  Download,
  EyeOff,
  KeyRound,
  Megaphone,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { downloadCsv, printReport } from '../lib/exportUtils';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementCategory,
  GRADE_LEVELS,
  GradeLevel,
  PhotoKey,
  ROLE_LABELS,
  SCHOOL_TYPES,
  SECTIONS,
  SchoolType,
  SectionLetter,
  generateAccessCode,
} from '../types/school';

type AdminTab = 'overview' | 'students' | 'accounts' | 'approvals' | 'announcements' | 'settings' | 'audit';

export function AdminDashboard() {
  const {
    school,
    profile,
    isDemoMode,
    hasFirestoreData,
    loadingData,
    students,
    staffAccounts,
    grades,
    behaviorLogs,
    lessons,
    meetingRequests,
    auditLogs,
    showNotice,
    seedInitialData,
    updateSchoolSettings,
    addStudent,
    linkParentPhone,
    deleteStudent,
    regenerateParentCode,
    addStaffAccount,
    updateStaffCode,
    toggleStaffActive,
    deleteStaffAccount,
    deleteLesson,
    clearAllSchoolData,
    updateBehaviorApproval,
    addAnnouncement,
    updateMeetingStatus,
  } = useSchool();

  const [tab, setTab] = useState<AdminTab>('overview');

  // School settings form
  const [schoolName, setSchoolName] = useState(school.name);
  const [schoolType, setSchoolType] = useState<SchoolType>(school.type);
  const [schoolCity, setSchoolCity] = useState(school.city);
  const [directorate, setDirectorate] = useState(school.directorate);
  const [academicYear, setAcademicYear] = useState(school.academicYear);
  const [editWindowHours, setEditWindowHours] = useState(school.editWindowHours);

  // Add student form
  const [stName, setStName] = useState('');
  const [stGrade, setStGrade] = useState<GradeLevel>('الثالث المتوسط');
  const [stSection, setStSection] = useState<SectionLetter>('أ');
  const [stParentName, setStParentName] = useState('');
  const [stParentPhone, setStParentPhone] = useState('');
  const [stRoll, setStRoll] = useState('15');

  // Iraqi OTP Link modal state
  const [otpTargetId, setOtpTargetId] = useState<string | null>(null);
  const [otpParentName, setOtpParentName] = useState('');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otpCode, setOtpCode] = useState('');

  // Announcement form
  const [anTitle, setAnTitle] = useState('');
  const [anBody, setAnBody] = useState('');
  const [anCat, setAnCat] = useState<AnnouncementCategory>('تعميم رسمي');
  const [anGrade, setAnGrade] = useState('الكل');
  const [anPinned, setAnPinned] = useState(true);
  const [anPhoto, setAnPhoto] = useState<PhotoKey>('courtyard');

  // New staff account form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'teacher' | 'counselor' | 'admin'>('teacher');
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffSpecialty, setNewStaffSpecialty] = useState('');
  const [newStaffCode, setNewStaffCode] = useState(() => generateAccessCode(6));
  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
  const [editingCodeVal, setEditingCodeVal] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showNotice('تم النسخ', label, 'positive');
    } catch {
      showNotice('تعذّر النسخ', 'يمكنك نسخ الرمز يدوياً من الشاشة.', 'warning');
    }
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffUsername.trim()) return;
    addStaffAccount({
      fullName: newStaffName,
      role: newStaffRole,
      username: newStaffUsername,
      accessCode: newStaffCode,
      subjectSpecialty: newStaffSpecialty,
    });
    setNewStaffName('');
    setNewStaffUsername('');
    setNewStaffSpecialty('');
    setNewStaffCode(generateAccessCode(6));
  };

  // Intervention watchlist: students with warnings >= 1 or low grade < 55
  const watchlist = useMemo(() => {
    return students
      .map((st) => {
        const warns = behaviorLogs.filter(
          (b) => b.studentId === st.id && b.type === 'warning'
        ).length;
        const lowGrades = grades.filter(
          (g) => g.studentId === st.id && g.score < 55
        );
        return { student: st, warns, lowGrades };
      })
      .filter((item) => item.warns > 0 || item.lowGrades.length > 0)
      .sort((a, b) => b.warns + b.lowGrades.length - (a.warns + a.lowGrades.length));
  }, [behaviorLogs, grades, students]);

  const pendingLogs = useMemo(
    () => behaviorLogs.filter((b) => b.approvalStatus === 'pending'),
    [behaviorLogs]
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSchoolSettings({
      name: schoolName,
      type: schoolType,
      city: schoolCity,
      directorate,
      academicYear,
      editWindowHours: Number(editWindowHours),
    });
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim() || !stParentPhone.trim()) return;
    await addStudent({
      fullName: stName,
      gradeLevel: stGrade,
      section: stSection,
      parentName: stParentName || 'ولي أمر الطالب',
      parentPhone: stParentPhone,
      rollNumber: Number(stRoll),
    });
    setStName('');
    setStParentName('');
    setStParentPhone('');
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anTitle.trim() || !anBody.trim()) return;
    await addAnnouncement({
      title: anTitle,
      body: anBody,
      category: anCat,
      targetGrade: anGrade,
      pinned: anPinned,
      photoKey: anPhoto,
    });
    setAnTitle('');
    setAnBody('');
  };

  const handleExportAudit = () => {
    downloadCsv(
      'سجل-التدقيق-المدرسي.csv',
      ['التاريخ', 'المنفّذ', 'الدور', 'الإجراء', 'النوع', 'التفاصيل'],
      auditLogs.map((a) => [
        a.createdAtIso || '',
        a.actorName,
        a.actorRole,
        a.action,
        a.targetType,
        a.summary,
      ])
    );
  };

  const handleOtpConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpTargetId) return;
    if (otpStep === 'phone') {
      setOtpStep('code');
      return;
    }
    if (otpCode.trim().length < 4) return;
    await linkParentPhone(otpTargetId, otpParentName, otpPhone);
    setOtpTargetId(null);
    setOtpStep('phone');
    setOtpCode('');
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'المتابعة التربوية' },
    { id: 'students', label: 'الطلاب والأكواد' },
    { id: 'accounts', label: 'حسابات الإدارة والمدرسين' },
    { id: 'approvals', label: `الاعتمادات (${pendingLogs.length})` },
    { id: 'announcements', label: 'التعاميم والمواعيد' },
    { id: 'settings', label: 'إعدادات المدرسة' },
    { id: 'audit', label: 'سجل التدقيق' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
            لوحة الإدارة والإرشاد التربوي · {school.directorate}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14] dark:text-[#F4ECE2] mt-1">
            {school.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {!isDemoMode && profile?.role === 'admin' && !hasFirestoreData && (
            <button
              onClick={() => void seedInitialData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              تهيئة بيانات متوسطة المصطفى
            </button>
          )}
          <button
            onClick={handleExportAudit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير السجل
          </button>
          <button
            onClick={printReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
          >
            <Printer className="w-3.5 h-3.5" />
            طباعة PDF
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">الطلاب المسجّلون</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1">{students.length}</p>
        </div>
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">بحاجة لمتابعة تربوية</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#9A332A] dark:text-[#DF7367]">
            {watchlist.length}
          </p>
        </div>
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">بانتظار الاعتماد</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#A35D17] dark:text-[#E0A458]">
            {pendingLogs.length}
          </p>
        </div>
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">طلبات مواعيد أولياء الأمور</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#2F5D46] dark:text-[#6CB38D]">
            {meetingRequests.length}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F1E8DC] dark:bg-[#2E231C] rounded-xl overflow-x-auto max-w-full no-print">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: Overview / Educational Intervention Watchlist */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#A35D17] dark:text-[#E0A458]" />
              قائمة التدخل التربوي المبكر
            </h2>
            <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
              الطلاب الذين تكررت عليهم التنبيهات السلوكية أو انخفضت درجاتهم دون 55% لمساعدة المرشد التربوي.
            </p>
            {watchlist.length === 0 ? (
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] py-6 text-center">
                لا توجد حالات تتطلب تدخلاً تربوياً عاجلاً حالياً.
              </p>
            ) : (
              <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
                {watchlist.map(({ student, warns, lowGrades }) => (
                  <div key={student.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-sm">{student.fullName}</p>
                      <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5">
                        {student.gradeLevel} — شعبة {student.section} · ولي الأمر: {student.parentName} ({student.parentPhoneMasked})
                      </p>
                    </div>
                    <div className="text-xs font-semibold text-[#9A332A] dark:text-[#DF7367] whitespace-nowrap tabular-nums">
                      {warns} تنبيه · {lowGrades.length} درجة منخفضة
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#2F5D46] dark:text-[#6CB38D]" />
              ضوابط الخصوصية السريعة
            </h2>
            <label className="flex items-center justify-between gap-3 py-3 border-b border-[#E4D6C4] dark:border-[#3E3026] cursor-pointer">
              <div>
                <p className="text-sm font-semibold">إظهار الدرجات لأولياء الأمور</p>
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">يمكن إخفاؤها مؤقتاً وقت المراجعة والمداولة</p>
              </div>
              <input
                type="checkbox"
                checked={school.gradeVisibility}
                onChange={(e) => void updateSchoolSettings({ gradeVisibility: e.target.checked })}
                className="w-5 h-5 accent-[#9C5A2D]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold">اعتماد التنبيهات السلوكية قبل النشر</p>
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">مراجعة الإدارة للملاحظات الحساسة قبل إرسالها</p>
              </div>
              <input
                type="checkbox"
                checked={school.requireApprovalForSensitiveNotes}
                onChange={(e) =>
                  void updateSchoolSettings({ requireApprovalForSensitiveNotes: e.target.checked })
                }
                className="w-5 h-5 accent-[#9C5A2D]"
              />
            </label>
          </section>
        </div>
      )}

      {/* TAB: Students & Iraqi Phone OTP Linking */}
      {tab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddStudent}
            className="lg:col-span-4 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 space-y-3.5"
          >
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#9C5A2D]" />
              إضافة طالب جديد
            </h2>
            <input
              value={stName}
              onChange={(e) => setStName(e.target.value)}
              required
              placeholder="الاسم الثلاثي أو الرباعي للطالب"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={stGrade}
                onChange={(e) => setStGrade(e.target.value as GradeLevel)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select
                value={stSection}
                onChange={(e) => setStSection(e.target.value as SectionLetter)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>شعبة {s}</option>
                ))}
              </select>
            </div>
            <input
              value={stParentName}
              onChange={(e) => setStParentName(e.target.value)}
              placeholder="اسم ولي الأمر"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={stParentPhone}
                onChange={(e) => setStParentPhone(e.target.value)}
                required
                placeholder="078XXXXXXXX"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-mono"
              />
              <input
                type="number"
                min={1}
                value={stRoll}
                onChange={(e) => setStRoll(e.target.value)}
                placeholder="الرقم الصفّي"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors"
            >
              تسجيل الطالب
            </button>
          </form>

          <section className="lg:col-span-8 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026] flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-[#9C5A2D]" />
                سجل الطلاب وربط الهواتف العراقية ({students.length})
              </h2>
              {students.length > 0 && (
                confirmClearAll ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#9A332A] dark:text-[#DF7367]">
                      مسح جميع البيانات؟
                    </span>
                    <button
                      onClick={() => {
                        clearAllSchoolData();
                        setConfirmClearAll(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#9A332A] text-white text-xs font-bold"
                    >
                      نعم، امسح الكل
                    </button>
                    <button
                      onClick={() => setConfirmClearAll(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EBC7C2] dark:border-[#5C312D] bg-[#FAECEA] dark:bg-[#3A2220] text-[#9A332A] dark:text-[#DF7367] text-xs font-bold hover:opacity-90 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    مسح كل البيانات التجريبية
                  </button>
                )
              )}
            </div>
            <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
              {students.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#6B5444] dark:text-[#BEA896]">
                  السجل فارغ حالياً — أضف طلابك الحقيقيين من النموذج الجانبي.
                </p>
              ) : (
                students.map((s) => {
                  const parentCode = s.parentAccessCode || '------';
                  const inviteMsg = `السلام عليكم، تم تفعيل حساب ولي الأمر في ${school.name} لمتابعة الطالب (${s.fullName}).\nرقم الهاتف: ${s.parentPhone || s.parentPhoneMasked}\nكود الدخول: ${parentCode}`;
                  const confirming = confirmDeleteStudentId === s.id;
                  return (
                    <div
                      key={s.id}
                      className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="font-display font-bold text-sm">{s.fullName}</p>
                        <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                          {s.gradeLevel} ({s.section}) · رقم{' '}
                          <span className="font-mono tabular-nums">{s.rollNumber}</span> · ولي الأمر:{' '}
                          {s.parentName} · <span className="font-mono">{s.parentPhone || s.parentPhoneMasked}</span>
                        </p>
                        <p className="text-xs font-semibold text-[#9C5A2D] dark:text-[#C98552] inline-flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5" />
                          كود الدخول: <span className="font-mono tabular-nums tracking-wider">{parentCode}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {confirming ? (
                          <>
                            <span className="text-xs font-semibold text-[#9A332A] dark:text-[#DF7367]">
                              تأكيد الحذف؟
                            </span>
                            <button
                              onClick={() => {
                                void deleteStudent(s.id);
                                setConfirmDeleteStudentId(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#9A332A] text-white text-xs font-bold"
                            >
                              نعم
                            </button>
                            <button
                              onClick={() => setConfirmDeleteStudentId(null)}
                              className="px-3 py-1.5 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
                            >
                              إلغاء
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() =>
                                void handleCopyText(inviteMsg, `تم نسخ رسالة الكود لولي أمر ${s.fullName}`)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white text-xs font-semibold whitespace-nowrap"
                            >
                              <Copy className="w-3 h-3" />
                              نسخ رسالة
                            </button>
                            <button
                              onClick={() => regenerateParentCode(s.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] whitespace-nowrap"
                            >
                              <RefreshCw className="w-3 h-3" />
                              تجديد الكود
                            </button>
                            <button
                              onClick={() => {
                                setOtpTargetId(s.id);
                                setOtpParentName(s.parentName);
                                setOtpPhone(s.parentPhone || '');
                                setOtpStep('phone');
                                setOtpCode('');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] whitespace-nowrap"
                            >
                              <Phone className="w-3 h-3" />
                              تغيير الهاتف
                            </button>
                            <button
                              onClick={() => setConfirmDeleteStudentId(s.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#EBC7C2] dark:border-[#5C312D] text-[#9A332A] dark:text-[#DF7367] text-xs font-semibold hover:bg-[#FAECEA] dark:hover:bg-[#3A2220] whitespace-nowrap"
                            >
                              <Trash2 className="w-3 h-3" />
                              حذف
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Staff & Principal Accounts */}
      {tab === 'accounts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddStaff}
            className="lg:col-span-4 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 space-y-3.5"
          >
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#9C5A2D]" />
              إضافة حساب مدير أو مدرس
            </h2>
            <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
              أي مدير أو مدرس تضيفه هنا يگدر يدخل مباشرةً من صفحة الدخول باستخدام رقمه ورمزه الخاص.
            </p>
            <input
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              required
              placeholder="الاسم الكامل (مثال: أ. محمد كريم)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <select
              value={newStaffRole}
              onChange={(e) =>
                setNewStaffRole(e.target.value as 'teacher' | 'counselor' | 'admin')
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
            >
              <option value="teacher">مدرس</option>
              <option value="counselor">مرشد تربوي</option>
              <option value="admin">مدير / معاون إدارة</option>
            </select>
            <input
              value={newStaffUsername}
              onChange={(e) => setNewStaffUsername(e.target.value)}
              required
              dir="ltr"
              placeholder="0780XXXXXXX أو اسم مستخدم"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono text-right"
            />
            <input
              value={newStaffSpecialty}
              onChange={(e) => setNewStaffSpecialty(e.target.value)}
              placeholder="الاختصاص (مثال: اللغة العربية)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="flex items-center gap-2">
              <input
                value={newStaffCode}
                onChange={(e) => setNewStaffCode(e.target.value)}
                required
                dir="ltr"
                placeholder="رمز الدخول"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono text-right"
              />
              <button
                type="button"
                onClick={() => setNewStaffCode(generateAccessCode(6))}
                aria-label="توليد رمز عشوائي"
                className="px-3 py-2.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm"
            >
              إنشاء الحساب
            </button>
          </form>

          <section className="lg:col-span-8 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026]">
              <h2 className="font-display text-lg font-bold">
                حسابات الإدارة والمدرسين المفعّلة ({staffAccounts.length})
              </h2>
            </div>
            <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
              {staffAccounts.map((acc) => {
                const isEditing = editingCodeId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-display font-bold text-sm">
                        {acc.fullName} ·{' '}
                        <span className="text-[#9C5A2D] dark:text-[#C98552] font-semibold">
                          {ROLE_LABELS[acc.role]}
                        </span>
                        {!acc.active && (
                          <span className="text-[#9A332A] dark:text-[#DF7367] text-xs"> · متوقف</span>
                        )}
                      </p>
                      <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                        الدخول: <span className="font-mono">{acc.username}</span> · الرمز:{' '}
                        <span className="font-mono font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                          {acc.accessCode}
                        </span>
                        {acc.subjectSpecialty ? ` · ${acc.subjectSpecialty}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isEditing ? (
                        <>
                          <input
                            value={editingCodeVal}
                            onChange={(e) => setEditingCodeVal(e.target.value)}
                            dir="ltr"
                            className="w-24 px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-mono"
                          />
                          <button
                            onClick={() => {
                              updateStaffCode(acc.id, editingCodeVal);
                              setEditingCodeId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#2F5D46] text-white text-xs font-bold"
                          >
                            حفظ
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() =>
                              void handleCopyText(
                                `بيانات الدخول (${ROLE_LABELS[acc.role]} - ${school.name}):\nالمستخدم: ${acc.username}\nالرمز السري: ${acc.accessCode}`,
                                `تم نسخ بيانات دخول ${acc.fullName}`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
                          >
                            <Copy className="w-3 h-3" />
                            نسخ
                          </button>
                          <button
                            onClick={() => {
                              setEditingCodeId(acc.id);
                              setEditingCodeVal(acc.accessCode);
                            }}
                            className="px-2.5 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
                          >
                            تغيير الرمز
                          </button>
                          <button
                            onClick={() => toggleStaffActive(acc.id)}
                            className="px-2.5 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
                          >
                            {acc.active ? 'إيقاف' : 'تفعيل'}
                          </button>
                          {confirmDeleteStaffId === acc.id ? (
                            <>
                              <button
                                onClick={() => {
                                  deleteStaffAccount(acc.id);
                                  setConfirmDeleteStaffId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#9A332A] text-white text-xs font-bold"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                onClick={() => setConfirmDeleteStaffId(null)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
                              >
                                إلغاء
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteStaffId(acc.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#EBC7C2] dark:border-[#5C312D] text-[#9A332A] dark:text-[#DF7367] text-xs font-semibold hover:bg-[#FAECEA] dark:hover:bg-[#3A2220]"
                            >
                              <Trash2 className="w-3 h-3" />
                              حذف
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Pending Approvals */}
      {tab === 'approvals' && (
        <section className="space-y-4">
          {pendingLogs.length === 0 ? (
            <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-8 text-center text-sm text-[#6B5444] dark:text-[#BEA896]">
              لا توجد ملاحظات حساسة بانتظار الاعتماد حالياً.
            </div>
          ) : (
            pendingLogs.map((b) => (
              <div
                key={b.id}
                className="bg-[#FBF1E3] dark:bg-[#312315] border border-[#EAD0AB] dark:border-[#563D20] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-display font-bold text-sm">
                    {b.studentName} · {b.category}
                  </p>
                  <p className="text-sm text-[#2B1D14] dark:text-[#F4ECE2]">{b.note}</p>
                  <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                    بواسطة {b.teacherName} · <span className="font-mono tabular-nums">{b.date}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => void updateBehaviorApproval(b.id, 'approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2F5D46] text-white text-xs font-bold whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    اعتماد ونشر
                  </button>
                  <button
                    onClick={() => void updateBehaviorApproval(b.id, 'hidden')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold whitespace-nowrap"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    إخفاء
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB: Announcements & Meeting Replies */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddAnnouncement}
            className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#9C5A2D]" />
              نشر تعميم رسمي جديد
            </h2>
            <input
              value={anTitle}
              onChange={(e) => setAnTitle(e.target.value)}
              required
              placeholder="عنوان التعميم أو الاجتماع"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={anCat}
                onChange={(e) => setAnCat(e.target.value as AnnouncementCategory)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={anGrade}
                onChange={(e) => setAnGrade(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                <option value="الكل">جميع المراحل</option>
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <textarea
              value={anBody}
              onChange={(e) => setAnBody(e.target.value)}
              required
              rows={4}
              placeholder="نص التعميم الرسمي الموجّه لأولياء الأمور..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anPinned}
                  onChange={(e) => setAnPinned(e.target.checked)}
                  className="accent-[#9C5A2D]"
                />
                تثبيت التعميم في الأعلى
              </label>
              <select
                value={anPhoto}
                onChange={(e) => setAnPhoto(e.target.value as PhotoKey)}
                className="px-2 py-1 rounded-lg bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026]"
              >
                <option value="courtyard">صورة الساحة</option>
                <option value="honor">صورة التكريم</option>
                <option value="library">صورة المكتبة</option>
                <option value="science">صورة المختبر</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm"
            >
              إرسال التعميم الآن
            </button>
          </form>

          <section className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold">طلبات المواعيد الواردة</h2>
            {meetingRequests.map((m) => (
              <div
                key={m.id}
                className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-bold text-sm">{m.subject}</p>
                  <span className="text-xs font-semibold text-[#9C5A2D] dark:text-[#C98552]">{m.status}</span>
                </div>
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                  {m.parentName} (ولي أمر {m.studentName}) · <span className="font-mono tabular-nums">{m.preferredDate}</span>
                </p>
                <p className="text-sm">{m.reason}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={() =>
                      void updateMeetingStatus(
                        m.id,
                        'تم التأكيد',
                        'تم تأكيد الموعد الساعة 10:30 صباحاً في غرفة الإدارة.'
                      )
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-[#2F5D46] text-white text-xs font-semibold"
                  >
                    تأكيد الموعد
                  </button>
                  <button
                    onClick={() =>
                      void updateMeetingStatus(m.id, 'مكتمل', 'تمت المراجعة واللقاء بنجاح.')
                    }
                    className="px-3.5 py-1.5 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
                  >
                    إغلاق كمكتمل
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-4 space-y-3">
              <h2 className="font-display text-lg font-bold">
                التحضيرات والواجبات اليومية المنشورة ({lessons.length})
              </h2>
              {lessons.length === 0 ? (
                <p className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6 text-center text-xs text-[#6B5444] dark:text-[#BEA896]">
                  لا توجد تحضيرات أو واجبات منشورة حالياً.
                </p>
              ) : (
                lessons.map((ls) => {
                  const confirming = confirmDeleteLessonId === ls.id;
                  return (
                    <div
                      key={ls.id}
                      className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="font-display font-bold text-sm">{ls.title}</p>
                        <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                          {ls.subject} · {ls.gradeLevel} ({ls.section}) · {ls.teacherName} ·{' '}
                          <span className="font-mono tabular-nums">{ls.date}</span>
                        </p>
                        <p className="text-xs text-[#2B1D14] dark:text-[#F4ECE2]">{ls.homework}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {confirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                void deleteLesson(ls.id);
                                setConfirmDeleteLessonId(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#9A332A] text-white text-xs font-bold"
                            >
                              تأكيد الحذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLessonId(null)}
                              className="px-3 py-1.5 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
                            >
                              إلغاء
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLessonId(ls.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#EBC7C2] dark:border-[#5C312D] text-[#9A332A] dark:text-[#DF7367] text-xs font-semibold hover:bg-[#FAECEA] dark:hover:bg-[#3A2220] whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف التحضير
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB: School Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#9C5A2D]" />
            تخصيص هوية المدرسة وإعداداتها
          </h2>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">اسم المدرسة</label>
            <input
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">نوع المدرسة</label>
              <select
                value={schoolType}
                onChange={(e) => setSchoolType(e.target.value as SchoolType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              >
                {SCHOOL_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">المدينة / القضاء</label>
              <input
                value={schoolCity}
                onChange={(e) => setSchoolCity(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">المديرية العامة للتربية</label>
            <input
              value={directorate}
              onChange={(e) => setDirectorate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">العام الدراسي</label>
              <input
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">مهلة التعديل للمدرس (ساعة)</label>
              <input
                type="number"
                min={1}
                max={168}
                value={editWindowHours}
                onChange={(e) => setEditWindowHours(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors"
          >
            حفظ الإعدادات
          </button>
        </form>
      )}

      {/* TAB: Immutable Audit Log */}
      {tab === 'audit' && (
        <section className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026]">
            <h2 className="font-display text-lg font-bold">سجل التدقيق (Audit Log)</h2>
            <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5">
              سجل إلحاقي محمي يوثّق كل إضافة أو تعديل داخل المدرسة ولا يسمح بالحذف أو التلاعب.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F1E8DC] dark:bg-[#2E231C] text-xs text-[#6B5444] dark:text-[#BEA896]">
                <tr>
                  <th className="py-3 px-4 font-semibold">التوقيت</th>
                  <th className="py-3 px-4 font-semibold">المستخدم</th>
                  <th className="py-3 px-4 font-semibold">الإجراء</th>
                  <th className="py-3 px-4 font-semibold">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
                {auditLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#6B5444] dark:text-[#BEA896] whitespace-nowrap">
                      {a.createdAtIso}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold whitespace-nowrap">{a.actorName}</td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{a.action}</td>
                    <td className="py-3 px-4 text-xs text-[#6B5444] dark:text-[#BEA896]">{a.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Iraqi Phone OTP Modal */}
      {otpTargetId && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleOtpConfirm}
            className="w-full max-w-md bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold">
              ربط حساب ولي الأمر برمز تحقق (OTP)
            </h3>
            {otpStep === 'phone' ? (
              <>
                <input
                  value={otpParentName}
                  onChange={(e) => setOtpParentName(e.target.value)}
                  required
                  placeholder="اسم ولي الأمر الكامل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
                />
                <input
                  value={otpPhone}
                  onChange={(e) => setOtpPhone(e.target.value)}
                  required
                  pattern="^07[3-9][0-9]{8}$"
                  placeholder="07801234567 (رقم عراقي)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono"
                />
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                  نموذج تحقق تجريبي: سيُطلب إدخال رمز مكوّن من 4 أرقام لتأكيد رقم ولي الأمر وإخفاؤه تلقائياً في الجداول العامة.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                  أدخل رمز التحقق المكوّن من 4 أرقام المرسل للرقم <span className="font-mono">{otpPhone}</span> (أدخل أي 4 أرقام للمعاينة).
                </p>
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                  minLength={4}
                  maxLength={6}
                  placeholder="1234"
                  className="w-full px-3.5 py-3 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-center text-lg font-mono tracking-widest"
                />
              </>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOtpTargetId(null)}
                className="px-4 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white text-xs font-bold"
              >
                {otpStep === 'phone' ? 'إرسال رمز OTP' : 'تأكيد الربط'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
