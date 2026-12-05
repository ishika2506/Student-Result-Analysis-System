import React from 'react';
import {
  Menu,
  ChevronRight,
  Calendar,
  Bell,
  ChevronDown,
  User,
} from 'lucide-react';
import type { ActiveTab } from '../App';

interface TopHeaderProps {
  activeTab: ActiveTab;
  selectedSemester: string;
  onChangeSemester: (semester: string) => void;
  onOpenMobileSidebar: () => void;
}

const SECTION_TITLES: Record<ActiveTab, string> = {
  overview: 'Class Overview',
  upload: 'Upload Results',
  search: 'Student Lookup',
  reports: 'Reports & Analytics',
};

const SAMPLE_SEMESTERS = [
  'Semester 7 (2026–27)',
  'Semester 6 (2025–26)',
  'Semester 5 (2025–26)',
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  selectedSemester,
  onChangeSemester,
  onOpenMobileSidebar,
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
              value={selectedSemester}
              onChange={(e) => onChangeSemester(e.target.value)}
              className="osras-select pl-9 pr-8 py-1.5 text-xs sm:text-sm"
            >
              {SAMPLE_SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-ink-muted absolute right-2.5 pointer-events-none" />
          </div>

          <button
            type="button"
            aria-label="Notifications"
            title="Notifications"
            className="relative p-2 rounded-lg bg-canvas border border-line text-ink hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-royal-600" />
          </button>

          <button
            type="button"
            aria-label="Admin profile"
            className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg bg-white border border-line hover:bg-canvas transition-colors"
          >
            <div className="w-7 h-7 rounded-md bg-navy-900 text-white flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-ink leading-tight">
                Admin User
              </p>
              <p className="text-xs text-ink-muted leading-tight">Exam Cell</p>
            </div>
            <ChevronDown className="w-4 h-4 text-ink-muted hidden sm:block" />
          </button>
        </div>
      </div>
    </header>
  );
};
