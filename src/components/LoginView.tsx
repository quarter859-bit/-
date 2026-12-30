import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { PhotoCard } from './PhotoCard';
import { PWAInstallButton } from './PWAInstallButton';

type LoginTab = 'parent' | 'teacher' | 'admin';

export function LoginView({ onOpenGuide }: { onOpenGuide: () => void }) {
  const {
    school,
    loginWithGoogle,
    loginWithParentCode,
    loginWithStaffCode,
  } = useSchool();

  const [tab, setTab] = useState<LoginTab>('parent');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [showCode, setShowCode] = useState(false);

  const switchTab = (next: LoginTab) => {
    setTab(next);
    setIdentifier('');
    setCode('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (tab === 'parent') {
      const res = loginWithParentCode(identifier, code);
      if (!res.ok) setError(res.error || 'تعذّر تسجيل الدخول.');
    } else {
      const res = loginWithStaffCode(tab, identifier, code);
      if (!res.ok) setError(res.error || 'تعذّر تسجيل الدخول.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Split Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Right column in RTL: Role-based Phone & Code Login */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-3xl p-6 sm:p-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border border-[#C98552]/30 bg-[#2B1D14] shadow-sm shrink-0">
                <img
                  src="/logo.png"
                  alt="شعار مِرسال المدارس"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#6B5444] dark:text-[#BEA896]">
                  {school.directorate}
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold leading-snug text-[#2B1D14] dark:text-[#F4ECE2]">
                  {school.name}
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
              سجّل الدخول مباشرةً باستخدام رقم هاتفك والكود المسلّم من إدارة المدرسة، دون الحاجة لحساب Google.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            {/* Role Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1E8DC] dark:bg-[#2E231C] rounded-xl">
              <button
                type="button"
                onClick={() => switchTab('parent')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  tab === 'parent'
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                    : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
                }`}
              >
                ولي الأمر
              </button>
              <button
                type="button"
                onClick={() => switchTab('teacher')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  tab === 'teacher'
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                    : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
                }`}
              >
                المدرس
              </button>
              <button
                type="button"
                onClick={() => switchTab('admin')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  tab === 'admin'
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2] shadow-sm'
                    : 'text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]'
                }`}
              >
                الإدارة
              </button>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896] flex items-center gap-1.5">
                  {tab === 'admin' ? (
                    <>
                      <User className="w-3.5 h-3.5" />
                      اسم مستخدم الإدارة أو رقم الهاتف
                    </>
                  ) : (
                    <>
                      <Phone className="w-3.5 h-3.5" />
                      {tab === 'parent' ? 'رقم الهاتف العراقي المسجّل' : 'رقم هاتف المدرس'}
                    </>
                  )}
                </label>
                <input
                  type={tab === 'admin' ? 'text' : 'tel'}
                  inputMode={tab === 'admin' ? 'text' : 'tel'}
                  dir="ltr"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder={
                    tab === 'admin'
                      ? 'admin'
                      : tab === 'teacher'
                        ? '07801112233'
                        : '07801234412'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono text-right focus:outline-none focus:ring-2 focus:ring-[#9C5A2D]/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B5444] dark:text-[#BEA896] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  {tab === 'parent'
                    ? 'كود الدخول (من إدارة المدرسة)'
                    : tab === 'teacher'
                      ? 'الرمز السري للمدرس'
                      : 'كلمة مرور المدير'}
                </label>
                <div className="relative">
                  <input
                    type={showCode ? 'text' : 'password'}
                    dir="ltr"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="current-password"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    placeholder="••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#1A130F] border border-[#E4D6C4] dark:border-[#3E3026] text-sm font-mono tracking-widest text-right focus:outline-none focus:ring-2 focus:ring-[#9C5A2D]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((prev) => !prev)}
                    aria-label={showCode ? 'إخفاء الرمز' : 'إظهار الرمز'}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2]"
                  >
                    {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#9A332A] dark:text-[#DF7367] bg-[#FAECEA] dark:bg-[#3A2220] border border-[#EBC7C2] dark:border-[#5C312D] rounded-xl px-3 py-2.5"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] dark:bg-[#C98552] dark:hover:bg-[#B87442] text-white dark:text-[#1A130F] font-display font-bold text-sm transition-colors whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                {tab === 'parent'
                  ? 'دخول ولي الأمر'
                  : tab === 'teacher'
                    ? 'دخول صفحة المدرس'
                    : 'دخول لوحة الإدارة'}
              </button>
            </form>

            <PWAInstallButton variant="banner" />

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                className="underline underline-offset-4 hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] font-medium whitespace-nowrap"
              >
                دخول عبر Google
              </button>
              <button
                type="button"
                onClick={onOpenGuide}
                className="underline underline-offset-4 hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] font-medium whitespace-nowrap"
              >
                المعمارية
              </button>
            </div>
          </div>
        </div>

        {/* Left column in RTL: Full-height sunlit Iraqi school courtyard photograph */}
        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-[#E4D6C4] dark:border-[#3E3026] min-h-[300px]">
          <PhotoCard
            photoKey="courtyard"
            aspectClass="h-full min-h-[300px] lg:min-h-[540px]"
            overlayScrim
          >
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white space-y-2">
              <p className="text-xs text-[#F4ECE2]/85 font-medium inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {school.type} · {school.city} · دخول خاص وآمن لكل دور
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug max-w-xl [text-wrap:balance]">
                من المدرسة إلى البيت برسالة منظّمة فور انتهاء الدوام
              </h2>
            </div>
          </PhotoCard>
        </div>
      </section>

      {/* Warm Cafe Photo Cards Strip */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
              كل ما يحتاجه ولي الأمر في مكان واحد
            </h2>
            <p className="text-sm text-[#6B5444] dark:text-[#BEA896] mt-1">
              صفحات مستقلة للإدارة والمدرسين وأولياء الأمور — سهلة الاستخدام من الهاتف والحاسوب.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden flex flex-col">
            <PhotoCard photoKey="library" aspectClass="aspect-[4/3]" />
            <div className="p-5 space-y-2 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                <BookOpen className="w-3.5 h-3.5 text-[#9C5A2D] dark:text-[#C98552]" />
                <span>الدروس والواجبات</span>
                <span aria-hidden="true">·</span>
                <span>يومي</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                ملخص الحصص والواجب البيتي
              </h3>
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                متابعة عناوين الدروس اليومية، الواجبات المطلوبة، وموعد التسليم لكل شعبة ومادة بوضوح.
              </p>
            </div>
          </article>

          <article className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden flex flex-col">
            <PhotoCard photoKey="science" aspectClass="aspect-[4/3]" />
            <div className="p-5 space-y-2 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                <Users className="w-3.5 h-3.5 text-[#9C5A2D] dark:text-[#C98552]" />
                <span>الدرجات والحضور</span>
                <span aria-hidden="true">·</span>
                <span>فوري</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                رصد الدرجات ومقارنتها بالمعدل
              </h3>
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                إدخال سريع للدرجات اليومية والشفوية والشهرية مع مقارنة واضحة بمعدل الشعبة وتصدير PDF أو Excel.
              </p>
            </div>
          </article>

          <article className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden flex flex-col">
            <PhotoCard photoKey="honor" aspectClass="aspect-[4/3]" />
            <div className="p-5 space-y-2 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
                <Award className="w-3.5 h-3.5 text-[#2F5D46] dark:text-[#6CB38D]" />
                <span>السلوك والإرشاد</span>
                <span aria-hidden="true">·</span>
                <span>متوازن</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                فصل الإنجازات عن التنبيهات
              </h3>
              <p className="text-sm text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                إبراز المشاركات والتفوق والتعاون إلى جانب التنبيهات التربوية المهذبة مع تأكيد الاستلام وحجز موعد.
              </p>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
