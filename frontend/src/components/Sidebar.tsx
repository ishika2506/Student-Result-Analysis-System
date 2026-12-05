import React from 'react';
import {
  GraduationCap,
  BarChart3,
  UploadCloud,
  Search,
  FileSpreadsheet,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../App';
import type { UserRole } from '../types';

interface SidebarNavItem {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onResetData: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  studentCount: number;
  userRole: UserRole;
}

const NAV_ITEMS: SidebarNavItem[] = [
  { id: 'overview', label: 'Class Overview', icon: BarChart3, roles: ['ADMIN', 'HOD', 'FACULTY'] },
  { id: 'upload', label: 'Upload Results', icon: UploadCloud, roles: ['ADMIN', 'HOD', 'FACULTY'] },
  { id: 'search', label: 'Student Lookup', icon: Search, roles: ['ADMIN', 'HOD', 'FACULTY', 'STUDENT'] },
  { id: 'reports', label: 'Reports & Analytics', icon: FileSpreadsheet, roles: ['ADMIN', 'HOD', 'FACULTY'] },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onResetData,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  studentCount,
  userRole,
}) => {
  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  const handleNavClick = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const handleResetClick = () => {
    onResetData();
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 bg-white border-r border-line flex flex-col justify-between overflow-y-auto lg:sticky lg:top-0 lg:h-screen ${
          isMobileOpen ? 'translate-x-0 w-[250px]' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-[76px]' : 'lg:w-[250px]'}`}
      >
        <div>
          {/* Brand Header */}
          <div
            className={`h-16 border-b border-line flex items-center px-4 ${
              isCollapsed ? 'lg:justify-center' : 'justify-between'
            }`}
          >
            <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
              <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold text-navy-900 tracking-tight truncate">
                  OSRAS
                </span>
                <span className="block text-xs text-ink-muted truncate">
                  Result Analytics
                </span>
              </div>
            </div>

            {isCollapsed && (
              <div className="hidden lg:flex w-9 h-9 rounded-lg bg-navy-900 text-white items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
            )}

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas lg:hidden transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {!isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="hidden lg:inline-flex p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {isCollapsed && (
            <div className="hidden lg:flex justify-center pt-3">
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Primary Navigation */}
          <nav className="p-3 space-y-1.5" aria-label="Main sections">
            {!isCollapsed && (
              <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Workspace
              </p>
            )}

            {visibleNavItems.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => handleNavClick(id)}
                  title={isCollapsed ? label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isCollapsed ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    isActive
                      ? 'bg-royal-600 text-white shadow-sm'
                      : 'text-ink hover:bg-canvas hover:text-navy-900'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className={isCollapsed ? 'lg:hidden' : 'truncate'}>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Summary & Reset Demo */}
        <div className="p-3 border-t border-line space-y-2.5">
          {!isCollapsed && (
            <div className="px-3 py-2.5 rounded-lg bg-canvas border border-line">
              <p className="text-xs font-semibold text-ink">Active Cohort</p>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                {studentCount} Students Loaded
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleResetClick}
            title={isCollapsed ? 'Refresh Data' : undefined}
            className={`w-full osras-btn-secondary ${
              isCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <RotateCcw className="w-4 h-4 text-ink-muted shrink-0" />
            <span className={isCollapsed ? 'lg:hidden' : 'truncate'}>
              Refresh Data
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
