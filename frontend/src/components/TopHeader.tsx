import React from 'react';
import {
  Menu,
  ChevronRight,
  Calendar,
  LogOut,
  ChevronDown,
  User,
} from 'lucide-react';
import type { ActiveTab } from '../App';
import type { AuthUser, SemesterOption } from '../types';

interface TopHeaderProps {
  activeTab: ActiveTab;
  semesters: SemesterOption[];
  selectedSemesterId: number;
  onChangeSemesterId: (semesterId: number) => void;
  onOpenMobileSidebar: () => void;
  user: AuthUser;
  onLogout: () => void;
}

const SECTION_TITLES: Record<ActiveTab, string> = {
  overview: 'Class Overview',
  upload: 'Upload Results',
  search: 'Student Lookup',
  reports: 'Reports & Analytics',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  semesters,
  selectedSemesterId,
  onChangeSemesterId,
  onOpenMobileSidebar,
  user,
  onLogout,
}) => {
  const currentTitle = SECTION_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-line px-4 sm:px-6 lg:px-8">
      <div className="min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile Toggle, Breadcrumb & Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 rounded-lg text-ink hover:bg-canvas lg:hidden transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden sm:flex items-center gap-1.5 text-xs text-ink-muted"
            >
              <span className="font-medium">OSRAS</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-medium text-royal-600">{currentTitle}</span>
            </nav>
            <h1 className="text-base sm:text-lg font-bold text-navy-900 tracking-tight truncate">
              {currentTitle}
            </h1>
          </div>
        </div>

        {/* Right: Semester Selector, Notification Icon, Admin Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <select
              aria-label="Select academic semester"
              value={selectedSemesterId}
              onChange={(e) => onChangeSemesterId(Number(e.target.value))}
              className="osras-select pl-9 pr-8 py-1.5 text-xs sm:text-sm"
            >
              {semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-ink-muted absolute right-2.5 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg bg-white border border-line">
            <div className="w-7 h-7 rounded-md bg-navy-900 text-white flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-ink leading-tight">
                {user.fullName}
              </p>
              <p className="text-xs text-ink-muted leading-tight">{user.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink hover:bg-red-50 hover:text-danger hover:border-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
