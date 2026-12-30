import React, { useMemo, useState } from 'react';
import { Award, AlertTriangle, BookOpen, CheckCircle2, ClipboardCheck, Send, Trash2 } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { PhotoCard } from './PhotoCard';
import {
  ASSESSMENT_TYPES,
  ATTENDANCE_STATUSES,
  AssessmentType,
  AttendanceStatus,
  BehaviorCategory,
  BehaviorType,
  GRADE_LEVELS,
  GradeLevel,
  POSITIVE_CATEGORIES,
  PhotoKey,
  SECTIONS,
  SUBJECTS,
  SectionLetter,
  WARNING_CATEGORIES,
  todayIso,
} from '../types/school';

type TeacherTab = 'grades' | 'behavior' | 'attendance' | 'lessons';

export function TeacherDashboard() {
  const {
    school,
    students,
    attendance,
    lessons,
    grades,
    behaviorLogs,
    addGrade,
    addBehaviorLog,
    setAttendanceStatus,
    addLesson,
    deleteLesson,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<TeacherTab>('grades');
  const [filterGrade, setFilterGrade] = useState<string>('الكل');
  const [filterSection, setFilterSection] = useState<string>('الكل');

  const filteredStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          (filterGrade === 'الكل' || s.gradeLevel === filterGrade) &&
          (filterSection === 'الكل' || s.section === filterSection)
      ),
    [filterGrade, filterSection, students]
  );

  // Grade form state
  const [gradeStudentId, setGradeStudentId] = useState<string>('');
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('شهري أول');
  const [score, setScore] = useState<string>('85');
  const [classAverage, setClassAverage] = useState<string>('74');
  const [gradeNote, setGradeNote] = useState<string>('');
  const [publishNow, setPublishNow] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  // Behavior form state
  const [behStudentId, setBehStudentId] = useState<string>('');
  const [behType, setBehType] = useState<BehaviorType>('positive');
  const [behCategory, setBehCategory] = useState<BehaviorCategory>('مشاركة');
  const [behNote, setBehNote] = useState<string>('');

  // Lesson form state
  const [lsGrade, setLsGrade] = useState<GradeLevel>('الثالث المتوسط');
  const [lsSection, setLsSection] = useState<SectionLetter>('أ');
  const [lsSubject, setLsSubject] = useState<string>(SUBJECTS[0]);
  const [lsTitle, setLsTitle] = useState<string>('');
  const [lsSummary, setLsSummary] = useState<string>('');
  const [lsHomework, setLsHomework] = useState<string>('');
  const [lsDueDate, setLsDueDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [lsPhoto, setLsPhoto] = useState<PhotoKey>('library');
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<string | null>(null);

  const today = todayIso();

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = gradeStudentId || filteredStudents[0]?.id;
    if (!targetId) return;
    setSaving(true);
    try {
      await addGrade({
        studentId: targetId,
        subject,
        assessmentType,
        score: Number(score),
        classAverage: Number(classAverage),
        note: gradeNote,
        published: publishNow,
      });
      setGradeNote('');
    } finally {
      setSaving(false);
    }
  };

  const handleBehaviorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = behStudentId || filteredStudents[0]?.id;
    if (!targetId || !behNote.trim()) return;
    setSaving(true);
    try {
      await addBehaviorLog({
        studentId: targetId,
        type: behType,
        category: behCategory,
        note: behNote,
      });
      setBehNote('');
    } finally {
      setSaving(false);
    }
  };

  const handleLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lsTitle.trim() || !lsHomework.trim()) return;
    setSaving(true);
    try {
      await addLesson({
        gradeLevel: lsGrade,
        section: lsSection,
        subject: lsSubject,
        title: lsTitle,
        summary: lsSummary,
        homework: lsHomework,
        dueDate: lsDueDate,
        photoKey: lsPhoto,
      });
      setLsTitle('');
      setLsSummary('');
      setLsHomework('');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: TeacherTab; label: string }[] = [
    { id: 'grades', label: 'رصد الدرجات' },
    { id: 'behavior', label: 'ملاحظة أو إجراء' },
    { id: 'attendance', label: 'الحضور والغياب' },
    { id: 'lessons', label: 'الدروس والواجبات' },
  ];

  const categories = behType === 'positive' ? POSITIVE_CATEGORIES : WARNING_CATEGORIES;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
            بوابة الكادر التدريسي · {school.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14] dark:text-[#F4ECE2] mt-1">
            الإدخال اليومي السريع
          </h1>
        </div>

        {/* Grade/Section Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            aria-label="تصفية حسب المرحلة"
            className="px-3.5 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
          >
            <option value="الكل">كل المراحل</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            aria-label="تصفية حسب الشعبة"
            className="px-3.5 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
          >
            <option value="الكل">كل الشعب</option>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>شعبة {s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F1E8DC] dark:bg-[#2E231C] rounded-xl overflow-x-auto max-w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: Quick Grade Entry */}
      {activeTab === 'grades' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleGradeSubmit}
            className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">إدخال درجة جديدة</h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">الطالب</label>
              <select
                value={gradeStudentId || filteredStudents[0]?.id || ''}
                onChange={(e) => setGradeStudentId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              >
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} — {s.gradeLevel} ({s.section})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">المادة</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
                >
                  {SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">نوع التقييم</label>
                <select
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value as AssessmentType)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
                >
                  {ASSESSMENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">الدرجة (من 100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">معدل الشعبة</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={classAverage}
                  onChange={(e) => setClassAverage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">ملاحظة مختصرة لولي الأمر</label>
              <input
                value={gradeNote}
                onChange={(e) => setGradeNote(e.target.value)}
                placeholder="مثال: تحسّن واضح في حل المسائل..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#6B5444] dark:text-[#BEA896] cursor-pointer">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
                className="accent-[#9C5A2D] w-4 h-4 rounded"
              />
              نشر الدرجة وإرسال إشعار فوري لولي الأمر مباشرةً
            </label>

            <button
              type="submit"
              disabled={saving || filteredStudents.length === 0}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              حفظ وإرسال الإشعار
            </button>
          </form>

          <section className="lg:col-span-7 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026]">
              <h2 className="font-display text-lg font-bold">آخر الدرجات المُدخلة</h2>
              <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5">
                نافذة التعديل المسموحة: <span className="font-mono tabular-nums">{school.editWindowHours}</span> ساعة بعد الرصد.
              </p>
            </div>
            <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026] max-h-[440px] overflow-y-auto">
              {grades.slice(0, 10).map((g) => (
                <div key={g.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm truncate">{g.studentName}</p>
                    <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                      {g.subject} · {g.assessmentType} · <span className="font-mono tabular-nums">{g.date}</span>
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <p className={`font-mono tabular-nums text-base font-bold ${g.score >= 50 ? 'text-[#2F5D46] dark:text-[#6CB38D]' : 'text-[#9A332A] dark:text-[#DF7367]'}`}>
                      {g.score}/100
                    </p>
                    <p className="text-[11px] text-[#6B5444] dark:text-[#BEA896]">
                      {g.published ? 'منشورة' : 'مسودة'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Behavior & Positive Notes */}
      {activeTab === 'behavior' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleBehaviorSubmit}
            className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">إضافة إجراء أو ملاحظة تربوية</h2>

            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F1E8DC] dark:bg-[#2E231C] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setBehType('positive');
                  setBehCategory('مشاركة');
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  behType === 'positive'
                    ? 'bg-[#2F5D46] text-white'
                    : 'text-[#6B5444] dark:text-[#BEA896]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                إيجابي
              </button>
              <button
                type="button"
                onClick={() => {
                  setBehType('warning');
                  setBehCategory('تأخر');
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  behType === 'warning'
                    ? 'bg-[#A35D17] text-white'
                    : 'text-[#6B5444] dark:text-[#BEA896]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                تنبيه سلوكي
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">الطالب</label>
              <select
                value={behStudentId || filteredStudents[0]?.id || ''}
                onChange={(e) => setBehStudentId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              >
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} — {s.gradeLevel} ({s.section})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">التصنيف</label>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBehCategory(cat)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      behCategory === cat
                        ? behType === 'positive'
                          ? 'bg-[#EBF3EE] dark:bg-[#1D2B24] border-[#2F5D46] text-[#234736] dark:text-[#9FD3B6]'
                          : 'bg-[#FBF1E3] dark:bg-[#312315] border-[#A35D17] text-[#7E4612] dark:text-[#EBB978]'
                        : 'bg-[#FAF6F0] dark:bg-[#1A130F] border-[#E4D6C4] dark:border-[#3E3026] text-[#6B5444] dark:text-[#BEA896]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">ملاحظة مختصرة ومهذبة</label>
              <textarea
                value={behNote}
                onChange={(e) => setBehNote(e.target.value)}
                required
                rows={3}
                placeholder={
                  behType === 'positive'
                    ? 'اكتب سبب التميز أو التعاون لتشجيع الطالب وولي أمره...'
                    : 'صياغة تربوية مهذبة توضّح الموقف دون إساءة...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
              />
            </div>

            {behType === 'warning' && school.requireApprovalForSensitiveNotes && (
              <p className="text-xs text-[#A35D17] dark:text-[#E0A458]">
                إعداد المدرسة الحالي يرسل التنبيهات السلوكية لاعتماد الإدارة قبل نشرها لولي الأمر.
              </p>
            )}

            <button
              type="submit"
              disabled={saving || filteredStudents.length === 0}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              إرسال الملاحظة
            </button>
          </form>

          <section className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold">سجل الملاحظات الأخيرة</h2>
            {behaviorLogs.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className={`rounded-2xl p-4 border ${
                  b.type === 'positive'
                    ? 'bg-[#EBF3EE] dark:bg-[#1D2B24] border-[#C8DED1] dark:border-[#324E3F]'
                    : 'bg-[#FBF1E3] dark:bg-[#312315] border-[#EAD0AB] dark:border-[#563D20]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold">
                    {b.studentName} · {b.category}
                  </span>
                  <span className="text-[#6B5444] dark:text-[#BEA896]">
                    {b.approvalStatus === 'pending'
                      ? 'بانتظار اعتماد الإدارة'
                      : b.approvalStatus === 'hidden'
                        ? 'مخفية'
                        : 'مرسلة لولي الأمر'}
                  </span>
                </div>
                <p className="text-sm mt-1.5 leading-relaxed">{b.note}</p>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB: One-Tap Attendance */}
      {activeTab === 'attendance' && (
        <section className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
                تسجيل الحضور بنقرة واحدة
              </h2>
              <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5">
                تاريخ اليوم: <span className="font-mono tabular-nums">{today}</span> — يُرسل إشعار فوري عند تسجيل الغياب أو التأخر.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
            {filteredStudents.map((st) => {
              const record = attendance.find(
                (a) => a.studentId === st.id && a.date === today
              );
              const current: AttendanceStatus = record?.status || 'حاضر';
              return (
                <div
                  key={st.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-display font-bold text-sm">{st.fullName}</p>
                    <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                      {st.gradeLevel} — شعبة {st.section} · رقم <span className="font-mono tabular-nums">{st.rollNumber}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ATTENDANCE_STATUSES.map((status) => {
                      const active = current === status;
                      const activeClass =
                        status === 'حاضر'
                          ? 'bg-[#2F5D46] text-white border-[#2F5D46]'
                          : status === 'غائب'
                            ? 'bg-[#9A332A] text-white border-[#9A332A]'
                            : status === 'متأخر'
                              ? 'bg-[#A35D17] text-white border-[#A35D17]'
                              : 'bg-[#6B5444] text-white border-[#6B5444]';
                      return (
                        <button
                          key={status}
                          onClick={() => void setAttendanceStatus(st.id, status)}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                            active
                              ? activeClass
                              : 'bg-[#FAF6F0] dark:bg-[#1A130F] text-[#6B5444] dark:text-[#BEA896] border-[#E4D6C4] dark:border-[#3E3026] hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]'
                          }`}
                        >
                          {active && <CheckCircle2 className="w-3 h-3 inline ml-1" />}
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: Daily Lessons & Homework */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleLessonSubmit}
            className="lg:col-span-5 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
              تسجيل درس وواجب بيتي
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={lsGrade}
                onChange={(e) => setLsGrade(e.target.value as GradeLevel)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select
                value={lsSection}
                onChange={(e) => setLsSection(e.target.value as SectionLetter)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>شعبة {s}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={lsSubject}
                onChange={(e) => setLsSubject(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
              <input
                type="date"
                value={lsDueDate}
                onChange={(e) => setLsDueDate(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-mono"
              />
            </div>
            <input
              value={lsTitle}
              onChange={(e) => setLsTitle(e.target.value)}
              required
              placeholder="عنوان الدرس اليومي"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <textarea
              value={lsSummary}
              onChange={(e) => setLsSummary(e.target.value)}
              rows={2}
              placeholder="ملخص سريع لما تم شرحه في الحصة..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <textarea
              value={lsHomework}
              onChange={(e) => setLsHomework(e.target.value)}
              required
              rows={2}
              placeholder="الواجب البيتي المطلوب من الطلاب..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm"
            />
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">صورة غلاف بطاقة الدرس</label>
              <div className="grid grid-cols-4 gap-2">
                {(['library', 'science', 'honor', 'courtyard'] as PhotoKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLsPhoto(key)}
                    className={`rounded-lg overflow-hidden border-2 transition-colors ${
                      lsPhoto === key ? 'border-[#9C5A2D]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <PhotoCard photoKey={key} aspectClass="aspect-square" />
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              نشر الدرس والواجب
            </button>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
            {lessons.length === 0 ? (
              <div className="sm:col-span-2 bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-8 text-center text-sm text-[#6B5444] dark:text-[#BEA896]">
                لا يوجد تحضير يومي منشور حالياً.
              </div>
            ) : (
              lessons.map((ls) => {
                const confirming = confirmDeleteLessonId === ls.id;
                return (
                  <article
                    key={ls.id}
                    className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden flex flex-col"
                  >
                    <PhotoCard photoKey={ls.photoKey} aspectClass="aspect-[16/10]" />
                    <div className="p-4 space-y-2 flex-1 flex flex-col">
                      <p className="text-[11px] text-[#6B5444] dark:text-[#BEA896]">
                        {ls.subject} · {ls.gradeLevel} ({ls.section})
                      </p>
                      <h3 className="font-display font-bold text-sm">{ls.title}</h3>
                      <p className="text-xs text-[#6B5444] dark:text-[#BEA896] line-clamp-2 flex-1">
                        {ls.homework}
                      </p>
                      <div className="pt-2 border-t border-[#E4D6C4] dark:border-[#3E3026] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#6B5444] dark:text-[#BEA896] font-mono tabular-nums">
                          {ls.date}
                        </span>
                        {confirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                void deleteLesson(ls.id);
                                setConfirmDeleteLessonId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#9A332A] text-white text-[11px] font-bold"
                            >
                              تأكيد الحذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLessonId(null)}
                              className="px-2.5 py-1 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-[11px] font-semibold"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLessonId(ls.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EBC7C2] dark:border-[#5C312D] text-[#9A332A] dark:text-[#DF7367] text-[11px] font-semibold hover:bg-[#FAECEA] dark:hover:bg-[#3A2220]"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف التحضير
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
