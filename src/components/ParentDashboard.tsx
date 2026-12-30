import React, { useMemo, useState } from 'react';
import {
  Award,
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  Download,
  Megaphone,
  Printer,
  Send,
  UserCheck,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { PhotoCard } from './PhotoCard';
import { downloadCsv, printReport } from '../lib/exportUtils';
import { todayIso } from '../types/school';

type ParentTab = 'summary' | 'grades' | 'behavior' | 'lessons' | 'announcements';

export function ParentDashboard() {
  const {
    school,
    profile,
    isDemoMode,
    students,
    grades,
    behaviorLogs,
    attendance,
    lessons,
    announcements,
    meetingRequests,
    acknowledgeBehavior,
    addMeetingRequest,
  } = useSchool();

  const myChildren = useMemo(() => {
    if (!profile) return [];
    if (isDemoMode || profile.role === 'admin' || profile.role === 'teacher' || profile.role === 'counselor') {
      const linked = students.filter((s) => s.parentUid === profile.uid);
      return linked.length > 0 ? linked : students.slice(0, 2);
    }
    return students.filter((s) => s.parentUid === profile.uid);
  }, [isDemoMode, profile, students]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<ParentTab>('summary');
  const [meetingSubject, setMeetingSubject] = useState('');
  const [meetingDate, setMeetingDate] = useState(todayIso());
  const [meetingReason, setMeetingReason] = useState('');
  const [submittingMeeting, setSubmittingMeeting] = useState(false);

  const activeStudent = useMemo(() => {
    if (!myChildren.length) return null;
    return myChildren.find((c) => c.id === selectedStudentId) || myChildren[0];
  }, [myChildren, selectedStudentId]);

  const childGrades = useMemo(
    () =>
      activeStudent
        ? grades.filter((g) => g.studentId === activeStudent.id && g.published)
        : [],
    [activeStudent, grades]
  );

  const childBehavior = useMemo(
    () =>
      activeStudent
        ? behaviorLogs.filter(
            (b) => b.studentId === activeStudent.id && b.approvalStatus === 'approved'
          )
        : [],
    [activeStudent, behaviorLogs]
  );

  const positiveLogs = childBehavior.filter((b) => b.type === 'positive');
  const warningLogs = childBehavior.filter((b) => b.type === 'warning');

  const childAttendance = useMemo(
    () =>
      activeStudent
        ? attendance.filter((a) => a.studentId === activeStudent.id)
        : [],
    [activeStudent, attendance]
  );

  const childLessons = useMemo(
    () =>
      activeStudent
        ? lessons.filter(
            (l) =>
              l.gradeLevel === activeStudent.gradeLevel &&
              l.section === activeStudent.section
          )
        : [],
    [activeStudent, lessons]
  );

  const avgScore = useMemo(() => {
    if (!childGrades.length) return 0;
    return Math.round(
      childGrades.reduce((acc, g) => acc + g.score, 0) / childGrades.length
    );
  }, [childGrades]);

  const avgClass = useMemo(() => {
    if (!childGrades.length) return 0;
    return Math.round(
      childGrades.reduce((acc, g) => acc + g.classAverage, 0) / childGrades.length
    );
  }, [childGrades]);

  const attendanceRate = useMemo(() => {
    if (!childAttendance.length) return 100;
    const present = childAttendance.filter(
      (a) => a.status === 'حاضر' || a.status === 'مجاز'
    ).length;
    return Math.round((present / childAttendance.length) * 100);
  }, [childAttendance]);

  const myMeetings = useMemo(
    () =>
      activeStudent
        ? meetingRequests.filter((m) => m.studentId === activeStudent.id)
        : [],
    [activeStudent, meetingRequests]
  );

  const handleExportGrades = () => {
    if (!activeStudent) return;
    downloadCsv(
      `كشف-درجات-${activeStudent.fullName.replace(/\s+/g, '-')}.csv`,
      ['الطالب', 'الصف', 'الشعبة', 'المادة', 'نوع التقييم', 'الدرجة', 'معدل الشعبة', 'التاريخ', 'المدرس', 'الملاحظة'],
      childGrades.map((g) => [
        g.studentName,
        g.gradeLevel,
        g.section,
        g.subject,
        g.assessmentType,
        g.score,
        g.classAverage,
        g.date,
        g.teacherName,
        g.note,
      ])
    );
  };

  const handleMeetingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !meetingSubject.trim() || !meetingReason.trim()) return;
    setSubmittingMeeting(true);
    try {
      await addMeetingRequest({
        studentId: activeStudent.id,
        subject: meetingSubject,
        preferredDate: meetingDate,
        reason: meetingReason,
      });
      setMeetingSubject('');
      setMeetingReason('');
    } finally {
      setSubmittingMeeting(false);
    }
  };

  if (!activeStudent) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-3xl p-10 space-y-4">
          <UserCheck className="w-10 h-10 mx-auto text-[#9C5A2D] dark:text-[#C98552]" />
          <h2 className="font-display text-2xl font-bold">
            لا يوجد أبناء مرتبطون بهذا الحساب بعد
          </h2>
          <p className="text-sm text-[#6B5444] dark:text-[#BEA896] max-w-md mx-auto leading-relaxed">
            يرجى مراجعة إدارة {school.name} لربط حسابك بأبنائك عبر رقم الهاتف العراقي ورمز التحقق (OTP)، أو تهيئة البيانات من لوحة الإدارة.
          </p>
        </div>
      </div>
    );
  }

  const tabs: { id: ParentTab; label: string }[] = [
    { id: 'summary', label: 'ملخص اليوم' },
    { id: 'grades', label: 'سجل الدرجات' },
    { id: 'behavior', label: 'السلوك والإنجازات' },
    { id: 'lessons', label: 'الواجبات والدروس' },
    { id: 'announcements', label: 'التعاميم والمواعيد' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Print-only header */}
      <div className="print-only border-b border-neutral-300 pb-4 mb-6">
        <h1 className="font-display text-2xl font-bold">{school.name}</h1>
        <p className="text-sm text-neutral-600 mt-1">
          التقرير الدراسي والسلوكي للطالب: {activeStudent.fullName} · {activeStudent.gradeLevel} - شعبة {activeStudent.section} · {todayIso()}
        </p>
      </div>

      {/* Header + Multi-Child Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
            {school.name} · {activeStudent.gradeLevel} — شعبة {activeStudent.section} · الرقم الصفّي{' '}
            <span className="tabular-nums font-mono">{activeStudent.rollNumber}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14] dark:text-[#F4ECE2]">
            ملف الطالب: {activeStudent.fullName}
          </h1>
        </div>

        {/* Multi-child switcher */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          {myChildren.map((child) => {
            const active = child.id === activeStudent.id;
            return (
              <button
                key={child.id}
                onClick={() => setSelectedStudentId(child.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#2B1D14] dark:bg-[#F4ECE2] text-[#FFFDF9] dark:text-[#1A130F] border-[#2B1D14] dark:border-[#F4ECE2]'
                    : 'bg-[#FFFDF9] dark:bg-[#241B15] text-[#6B5444] dark:text-[#BEA896] border-[#E4D6C4] dark:border-[#3E3026] hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]'
                }`}
              >
                {child.fullName.split(' ').slice(0, 2).join(' ')} · {child.gradeLevel.replace('المتوسط', 'متوسط')}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 print-card">
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">المعدل العام</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#2B1D14] dark:text-[#F4ECE2]">
            {school.gradeVisibility ? `${avgScore}%` : 'مخفي'}
          </p>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-1">
            معدل الشعبة:{' '}
            <span className="tabular-nums font-mono">{school.gradeVisibility ? `${avgClass}%` : '—'}</span>
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">نسبة الالتزام بالدوام</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#2F5D46] dark:text-[#6CB38D]">
            {attendanceRate}%
          </p>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-1">
            حالة اليوم: {childAttendance[0]?.status || 'حاضر'}
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">المبادرات الإيجابية</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#2F5D46] dark:text-[#6CB38D]">
            {positiveLogs.length}
          </p>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-1">
            إشعارات تشجيعية مسجّلة
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">التنبيهات والواجبات</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-1 text-[#A35D17] dark:text-[#E0A458]">
            {warningLogs.length} / {childLessons.length}
          </p>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-1">
            تنبيه سلوكي · واجب يومي
          </p>
        </div>
      </section>

      {/* Segmented Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4D6C4] dark:border-[#3E3026] pb-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-[#F1E8DC] dark:bg-[#2E231C] rounded-xl overflow-x-auto max-w-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                  : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportGrades}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold text-[#2B1D14] dark:text-[#F4ECE2] hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير Excel
          </button>
          <button
            onClick={printReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold text-[#2B1D14] dark:text-[#F4ECE2] hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            طباعة PDF
          </button>
        </div>
      </div>

      {/* TAB: Summary */}
      {activeTab === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Right 7 cols: Latest Grades & Positive/Warning Snapshot */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">آخر الدرجات المرصودة</h2>
                <button
                  onClick={() => setActiveTab('grades')}
                  className="text-xs font-semibold text-[#9C5A2D] dark:text-[#C98552] hover:underline whitespace-nowrap"
                >
                  عرض السجل الكامل
                </button>
              </div>
              {!school.gradeVisibility ? (
                <p className="text-sm text-[#6B5444] dark:text-[#BEA896] py-6 text-center">
                  تم إخفاء عرض الدرجات مؤقتاً من قِبل إدارة المدرسة استعداداً لإعلان النتائج الرسمية.
                </p>
              ) : childGrades.length === 0 ? (
                <p className="text-sm text-[#6B5444] dark:text-[#BEA896] py-6 text-center">
                  لا توجد درجات مسجّلة لهذا الطالب حتى الآن.
                </p>
              ) : (
                <div className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
                  {childGrades.slice(0, 4).map((g) => (
                    <div key={g.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-[#2B1D14] dark:text-[#F4ECE2]">
                          {g.subject}
                        </p>
                        <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5 truncate">
                          {g.assessmentType} · {g.teacherName} · <span className="tabular-nums font-mono">{g.date}</span>
                        </p>
                      </div>
                      <div className="text-left shrink-0">
                        <p className={`font-mono tabular-nums text-lg font-bold ${g.score >= 50 ? 'text-[#2F5D46] dark:text-[#6CB38D]' : 'text-[#9A332A] dark:text-[#DF7367]'}`}>
                          {g.score}/100
                        </p>
                        <p className="text-[11px] text-[#6B5444] dark:text-[#BEA896] tabular-nums font-mono">
                          المعدل {g.classAverage}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Behavior Highlights */}
            <section className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">آخر الملاحظات التربوية</h2>
                <button
                  onClick={() => setActiveTab('behavior')}
                  className="text-xs font-semibold text-[#9C5A2D] dark:text-[#C98552] hover:underline whitespace-nowrap"
                >
                  كافة الإجراءات
                </button>
              </div>
              <div className="space-y-3">
                {childBehavior.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-xl p-4 border ${
                      b.type === 'positive'
                        ? 'bg-[#EBF3EE] dark:bg-[#1D2B24] border-[#C8DED1] dark:border-[#324E3F]'
                        : 'bg-[#FBF1E3] dark:bg-[#312315] border-[#EAD0AB] dark:border-[#563D20]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                        {b.type === 'positive' ? (
                          <Award className="w-3.5 h-3.5 text-[#2F5D46] dark:text-[#6CB38D]" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#A35D17] dark:text-[#E0A458]" />
                        )}
                        {b.type === 'positive' ? 'إيجابي' : 'تنبيه'} · {b.category}
                      </span>
                      <span className="text-[11px] text-[#6B5444] dark:text-[#BEA896] tabular-nums font-mono">
                        {b.date} · {b.teacherName}
                      </span>
                    </div>
                    <p className="text-sm mt-2 leading-relaxed text-[#2B1D14] dark:text-[#F4ECE2]">
                      {b.note}
                    </p>
                    {!b.parentAcknowledged && (
                      <button
                        onClick={() => void acknowledgeBehavior(b.id)}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] transition-colors whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        تأكيد استلام الملاحظة
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Left 5 cols: Today's Photo Homework Cards */}
          <div className="lg:col-span-5 space-y-6">
            {childLessons.slice(0, 2).map((ls) => (
              <article
                key={ls.id}
                className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden"
              >
                <PhotoCard photoKey={ls.photoKey} aspectClass="aspect-[16/9]" />
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                    <BookOpen className="w-3.5 h-3.5 text-[#9C5A2D] dark:text-[#C98552]" />
                    <span>{ls.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>تسليم <span className="tabular-nums font-mono">{ls.dueDate}</span></span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#2B1D14] dark:text-[#F4ECE2]">
                    {ls.title}
                  </h3>
                  <p className="text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                    {ls.homework}
                  </p>
                  <p className="text-xs text-[#6B5444] dark:text-[#BEA896] pt-1">
                    {ls.teacherName}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB: Full Grades */}
      {activeTab === 'grades' && (
        <section className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E4D6C4] dark:border-[#3E3026] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">سجل الدرجات المفصّل</h2>
              <p className="text-xs text-[#6B5444] dark:text-[#BEA896] mt-0.5">
                مقارنة مباشرة بين درجة الطالب ومتوسط الشعبة في كل تقييم.
              </p>
            </div>
          </div>
          {!school.gradeVisibility ? (
            <p className="p-8 text-center text-sm text-[#6B5444] dark:text-[#BEA896]">
              الدرجات مخفية حالياً حسب إعدادات الخصوصية لدى الإدارة.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#F1E8DC] dark:bg-[#2E231C] text-xs text-[#6B5444] dark:text-[#BEA896]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">المادة</th>
                    <th className="py-3 px-4 font-semibold">نوع التقييم</th>
                    <th className="py-3 px-4 font-semibold">الدرجة</th>
                    <th className="py-3 px-4 font-semibold">مقارنة بالمعدل</th>
                    <th className="py-3 px-4 font-semibold">المدرس</th>
                    <th className="py-3 px-4 font-semibold">التاريخ</th>
                    <th className="py-3 px-4 font-semibold">الملاحظة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
                  {childGrades.map((g) => {
                    const diff = g.score - g.classAverage;
                    return (
                      <tr key={g.id} className="hover:bg-[#FAF6F0] dark:hover:bg-[#2A2019] transition-colors">
                        <td className="py-3.5 px-4 font-display font-bold whitespace-nowrap">{g.subject}</td>
                        <td className="py-3.5 px-4 text-xs text-[#6B5444] dark:text-[#BEA896] whitespace-nowrap">{g.assessmentType}</td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-bold whitespace-nowrap">
                          {g.score}/100
                        </td>
                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="flex items-center gap-2 text-xs">
                            <div className="h-2 flex-1 bg-[#E4D6C4] dark:bg-[#3E3026] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${g.score >= g.classAverage ? 'bg-[#2F5D46] dark:bg-[#6CB38D]' : 'bg-[#A35D17] dark:bg-[#E0A458]'}`}
                                style={{ width: `${Math.min(100, g.score)}%` }}
                              />
                            </div>
                            <span className="tabular-nums font-mono whitespace-nowrap text-[#6B5444] dark:text-[#BEA896]">
                              {diff >= 0 ? `+${diff}` : diff}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">{g.teacherName}</td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#6B5444] dark:text-[#BEA896] whitespace-nowrap">{g.date}</td>
                        <td className="py-3.5 px-4 text-xs text-[#6B5444] dark:text-[#BEA896] max-w-xs">{g.note || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB: Behavior */}
      {activeTab === 'behavior' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#2F5D46] dark:text-[#6CB38D] flex items-center gap-2">
              <Award className="w-5 h-5" />
              الإنجازات والإجراءات الإيجابية ({positiveLogs.length})
            </h2>
            {positiveLogs.length === 0 ? (
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6">
                لا توجد إشعارات إيجابية مسجّلة بعد.
              </p>
            ) : (
              positiveLogs.map((b) => (
                <article
                  key={b.id}
                  className="bg-[#EBF3EE] dark:bg-[#1D2B24] border border-[#C8DED1] dark:border-[#324E3F] rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#234736] dark:text-[#9FD3B6]">
                    <span className="font-bold">{b.category}</span>
                    <span className="tabular-nums font-mono">{b.date}</span>
                  </div>
                  <p className="text-sm text-[#2B1D14] dark:text-[#F4ECE2] leading-relaxed">{b.note}</p>
                  <div className="flex items-center justify-between pt-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                    <span>{b.teacherName}</span>
                    {b.parentAcknowledged ? (
                      <span className="inline-flex items-center gap-1 text-[#2F5D46] dark:text-[#6CB38D] font-semibold">
                        <Check className="w-3.5 h-3.5" /> تم الاطلاع
                      </span>
                    ) : (
                      <button
                        onClick={() => void acknowledgeBehavior(b.id)}
                        className="underline font-semibold text-[#2B1D14] dark:text-[#F4ECE2]"
                      >
                        تأكيد الاستلام
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#A35D17] dark:text-[#E0A458] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              التنبيهات والملاحظات السلوكية ({warningLogs.length})
            </h2>
            {warningLogs.length === 0 ? (
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6">
                سجل الطالب نظيف تماماً من أي تنبيهات سلوكية.
              </p>
            ) : (
              warningLogs.map((b) => (
                <article
                  key={b.id}
                  className="bg-[#FBF1E3] dark:bg-[#312315] border border-[#EAD0AB] dark:border-[#563D20] rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#7E4612] dark:text-[#EBB978]">
                    <span className="font-bold">{b.category}</span>
                    <span className="tabular-nums font-mono">{b.date}</span>
                  </div>
                  <p className="text-sm text-[#2B1D14] dark:text-[#F4ECE2] leading-relaxed">{b.note}</p>
                  <div className="flex items-center justify-between pt-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                    <span>{b.teacherName}</span>
                    {b.parentAcknowledged ? (
                      <span className="inline-flex items-center gap-1 text-[#2F5D46] dark:text-[#6CB38D] font-semibold">
                        <Check className="w-3.5 h-3.5" /> تم تأكيد الاستلام
                      </span>
                    ) : (
                      <button
                        onClick={() => void acknowledgeBehavior(b.id)}
                        className="px-3 py-1 rounded-lg bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] font-semibold text-[#2B1D14] dark:text-[#F4ECE2]"
                      >
                        تأكيد الاستلام
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB: Lessons & Homework Photo Grid */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {childLessons.length === 0 ? (
            <p className="col-span-full text-center text-sm text-[#6B5444] dark:text-[#BEA896] py-10">
              لم تُنشر دروس أو واجبات اليوم لهذا الصف والشعبة بعد.
            </p>
          ) : (
            childLessons.map((ls) => (
              <article
                key={ls.id}
                className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden flex flex-col"
              >
                <PhotoCard photoKey={ls.photoKey} aspectClass="aspect-[4/3]" />
                <div className="p-5 flex-1 flex flex-col gap-2.5">
                  <div className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                    {ls.subject} · {ls.date}
                  </div>
                  <h3 className="font-display font-bold text-base text-[#2B1D14] dark:text-[#F4ECE2]">
                    {ls.title}
                  </h3>
                  <p className="text-xs text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                    {ls.summary}
                  </p>
                  <div className="mt-auto pt-3 border-t border-[#E4D6C4] dark:border-[#3E3026] space-y-1">
                    <p className="text-xs font-bold text-[#9C5A2D] dark:text-[#C98552]">الواجب البيتي:</p>
                    <p className="text-sm text-[#2B1D14] dark:text-[#F4ECE2]">{ls.homework}</p>
                    <p className="text-xs text-[#6B5444] dark:text-[#BEA896] pt-1">
                      موعد التسليم: <span className="font-mono tabular-nums">{ls.dueDate}</span> · {ls.teacherName}
                    </p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB: Announcements & Meeting Request */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
              التعاميم والإعلانات الرسمية
            </h2>
            {announcements.map((an) => (
              <article
                key={an.id}
                className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-3"
              >
                <PhotoCard photoKey={an.photoKey} aspectClass="h-full min-h-[160px]" />
                <div className="sm:col-span-2 p-5 space-y-2">
                  <div className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                    {an.category} · <span className="tabular-nums font-mono">{an.date}</span>
                    {an.pinned ? ' · تعميم مثبّت' : ''}
                  </div>
                  <h3 className="font-display font-bold text-base text-[#2B1D14] dark:text-[#F4ECE2]">
                    {an.title}
                  </h3>
                  <p className="text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                    {an.body}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleMeetingSubmit}
              className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
                طلب مراجعة أو موعد مع الإدارة
              </h2>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">
                  موضوع اللقاء
                </label>
                <input
                  value={meetingSubject}
                  onChange={(e) => setMeetingSubject(e.target.value)}
                  required
                  placeholder="مثال: مراجعة درجة الشهر الأول"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm focus:outline-none focus:ring-2 focus:ring-[#9C5A2D]/40"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">
                  التاريخ المفضّل
                </label>
                <input
                  type="date"
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#9C5A2D]/40"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896]">
                  التفاصيل أو الملاحظة
                </label>
                <textarea
                  value={meetingReason}
                  onChange={(e) => setMeetingReason(e.target.value)}
                  required
                  rows={3}
                  placeholder="اكتب السبب بإيجاز مهذب..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm focus:outline-none focus:ring-2 focus:ring-[#9C5A2D]/40"
                />
              </div>
              <button
                type="submit"
                disabled={submittingMeeting}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                إرسال الطلب إلى الإدارة
              </button>
            </form>

            {myMeetings.length > 0 && (
              <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 space-y-3">
                <h3 className="font-display font-bold text-sm">طلبات المواعيد السابقة</h3>
                {myMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-[#FAF6F0] dark:bg-[#2E231C] border border-[#E4D6C4] dark:border-[#3E3026] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{m.subject}</span>
                      <span className="text-[#9C5A2D] dark:text-[#C98552]">{m.status}</span>
                    </div>
                    <p className="text-[#6B5444] dark:text-[#BEA896] font-mono tabular-nums">{m.preferredDate}</p>
                    {m.adminReply && (
                      <p className="pt-1 text-[#2B1D14] dark:text-[#F4ECE2] leading-relaxed">
                        رد الإدارة: {m.adminReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
