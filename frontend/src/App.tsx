import React, { useState } from 'react';
import { initialStudentsData } from './data/demoData';
import { StudentResult } from './types';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { ClassOverview } from './components/ClassOverview';
import { UploadSection } from './components/UploadSection';
import { StudentSearch } from './components/StudentSearch';
import { ReportsAnalytics } from './components/ReportsAnalytics';
import { StudentCardModal } from './components/StudentCardModal';

export type ActiveTab = 'overview' | 'upload' | 'search' | 'reports';

export const App: React.FC = () => {
  const [students, setStudents] = useState<StudentResult[]>(initialStudentsData);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [selectedStudent, setSelectedStudent] = useState<StudentResult | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string>('Semester 7 (2026–27)');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  const handleDataParsed = (newStudents: StudentResult[]) => {
    setStudents(newStudents);
  };

  const handleResetData = () => {
    setStudents(initialStudentsData);
    setSelectedStudent(null);
    setSelectedSemester('Semester 7 (2026–27)');
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen bg-canvas flex text-ink antialiased font-sans">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetData={handleResetData}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        studentCount={students.length}
      />

      <div className={`flex-1 min-w-0 flex flex-col ${selectedStudent ? 'print:hidden' : ''}`}>
        <TopHeader
          activeTab={activeTab}
          selectedSemester={selectedSemester}
          onChangeSemester={setSelectedSemester}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'overview' && (
            <ClassOverview
              students={students}
              onSelectStudent={(st) => setSelectedStudent(st)}
            />
          )}

          {activeTab === 'upload' && (
            <UploadSection
              onDataParsed={handleDataParsed}
              onSwitchToOverview={() => setActiveTab('overview')}
            />
          )}

          {activeTab === 'search' && (
            <StudentSearch
              students={students}
              semesterLabel={selectedSemester}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsAnalytics
              students={students}
              semesterLabel={selectedSemester}
            />
          )}
        </main>

        <footer className="bg-white border-t border-line py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Online Student Result Analysis System (OSRAS)</span>
            <span>{selectedSemester} · Academic Analytics Portal</span>
          </div>
        </footer>
      </div>

      <StudentCardModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        semesterLabel={selectedSemester}
      />
    </div>
  );
};

export default App;
