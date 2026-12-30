import { useEffect, useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { LoginView } from './components/LoginView';
import { ParentDashboard } from './components/ParentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ArchitectureGuide } from './components/ArchitectureGuide';
import { ToastBanner } from './components/ToastBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UserRole } from './types/school';

function AppShell() {
  const {
    profile,
    isDemoMode,
    activeViewRole,
    setActiveViewRole,
    school,
    toast,
    dismissToast,
    logout,
  } = useSchool();

  const [showGuide, setShowGuide] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mirsal-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('mirsal-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const canSwitchRoles =
    isDemoMode || profile?.role === 'admin';

  const handleSelectRole = (role: UserRole) => {
    setShowGuide(false);
    setActiveViewRole(role);
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#2B1D14] dark:bg-[#1A130F] dark:text-[#F4ECE2] transition-colors duration-200"
    >
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#E4D6C4] dark:border-[#3E3026] bg-[#FAF6F0]/95 dark:bg-[#1A130F]/95 backdrop-blur-md no-print">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Custom logo + single-line wordmark */}
          <button
            onClick={() => setShowGuide(false)}
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#2B1D14] dark:text-[#F4ECE2] whitespace-nowrap shrink-0"
          >
            <img
              src="/logo.png"
              alt=""
              className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[#C98552]/25 bg-[#2B1D14]"
            />
            <span>مِرسال المدارس</span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6B5444] dark:text-[#BEA896]">
            {profile && canSwitchRoles && (
              <>
                <button
                  onClick={() => handleSelectRole('parent')}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] ${
                    !showGuide && activeViewRole === 'parent'
                      ? 'text-[#2B1D14] dark:text-[#F4ECE2] font-bold underline underline-offset-8 decoration-[#9C5A2D] dark:decoration-[#C98552] decoration-2'
                      : ''
                  }`}
                >
                  ولي الأمر
                </button>
                <button
                  onClick={() => handleSelectRole('teacher')}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] ${
                    !showGuide && activeViewRole === 'teacher'
                      ? 'text-[#2B1D14] dark:text-[#F4ECE2] font-bold underline underline-offset-8 decoration-[#9C5A2D] dark:decoration-[#C98552] decoration-2'
                      : ''
                  }`}
                >
                  المدرس
                </button>
                <button
                  onClick={() => handleSelectRole('admin')}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] ${
                    !showGuide && (activeViewRole === 'admin' || activeViewRole === 'counselor')
                      ? 'text-[#2B1D14] dark:text-[#F4ECE2] font-bold underline underline-offset-8 decoration-[#9C5A2D] dark:decoration-[#C98552] decoration-2'
                      : ''
                  }`}
                >
                  الإدارة
                </button>
              </>
            )}
            <button
              onClick={() => setShowGuide((prev) => !prev)}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] ${
                showGuide
                  ? 'text-[#2B1D14] dark:text-[#F4ECE2] font-bold underline underline-offset-8 decoration-[#9C5A2D] dark:decoration-[#C98552] decoration-2'
                  : ''
              }`}
            >
              المعمارية والإشعارات
            </button>
          </nav>

          {/* Zone 3: Install + Theme toggle + 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
              className="w-9 h-9 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] flex items-center justify-center text-[#6B5444] dark:text-[#BEA896] hover:text-[#2B1D14] dark:hover:text-[#F4ECE2] transition-colors shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {profile && (
              <button
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2B1D14] dark:bg-[#F4ECE2] text-[#FFFDF9] dark:text-[#1A130F] text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isDemoMode ? 'إنهاء المعاينة' : 'خروج'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile role bar for signed-in admins/demo users */}
      {profile && (
        <div className="md:hidden border-b border-[#E4D6C4] dark:border-[#3E3026] bg-[#F1E8DC]/70 dark:bg-[#241B15] px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-print">
          {canSwitchRoles && (
            <>
              <button
                onClick={() => handleSelectRole('parent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  !showGuide && activeViewRole === 'parent'
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2]'
                    : 'text-[#6B5444] dark:text-[#BEA896]'
                }`}
              >
                ولي الأمر
              </button>
              <button
                onClick={() => handleSelectRole('teacher')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  !showGuide && activeViewRole === 'teacher'
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2]'
                    : 'text-[#6B5444] dark:text-[#BEA896]'
                }`}
              >
                المدرس
              </button>
              <button
                onClick={() => handleSelectRole('admin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                  !showGuide && (activeViewRole === 'admin' || activeViewRole === 'counselor')
                    ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2]'
                    : 'text-[#6B5444] dark:text-[#BEA896]'
                }`}
              >
                الإدارة
              </button>
            </>
          )}
          <button
            onClick={() => setShowGuide((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              showGuide
                ? 'bg-[#FFFDF9] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2]'
                : 'text-[#6B5444] dark:text-[#BEA896]'
            }`}
          >
            المعمارية
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {showGuide ? (
          <ArchitectureGuide onBack={() => setShowGuide(false)} />
        ) : !profile ? (
          <LoginView onOpenGuide={() => setShowGuide(true)} />
        ) : activeViewRole === 'teacher' ? (
          <TeacherDashboard />
        ) : activeViewRole === 'admin' || activeViewRole === 'counselor' ? (
          <AdminDashboard />
        ) : (
          <ParentDashboard />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4D6C4] dark:border-[#3E3026] py-6 mt-12 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B5444] dark:text-[#BEA896]">
          <p>{school.name} · {school.directorate}</p>
          <p>مِرسال المدارس — تواصل تربوي آمن ومنظّم</p>
        </div>
      </footer>

      <OfflineIndicator />
      <ToastBanner notice={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <AppShell />
      </SchoolProvider>
    </ErrorBoundary>
  );
}
