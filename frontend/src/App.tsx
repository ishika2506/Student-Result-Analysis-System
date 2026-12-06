import React, { useCallback, useEffect, useState } from 'react';
import { AuthUser, DepartmentOption, SemesterOption, StudentResult } from './types';
import { fetchMeta, fetchStudents, uploadBulkResults } from './services/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { ClassOverview } from './components/ClassOverview';
import { UploadSection } from './components/UploadSection';
import { StudentSearch } from './components/StudentSearch';
import { ReportsAnalytics } from './components/ReportsAnalytics';
import { StudentCardModal } from './components/StudentCardModal';

export type ActiveTab = 'overview' | 'upload' | 'search' | 'reports';

const AuthenticatedPortal: React.FC<{ user: AuthUser; onLogout: () => void }> = ({
  user,
  onLogout,
}) => {
  const isStudent = user.role === 'STUDENT';
  const [students, setStudents] = useState<StudentResult[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [semesters, setSemesters] = useState<SemesterOption[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number>(1);
  const [selectedSemesterId, setSelectedSemesterId] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<ActiveTab>(isStudent ? 'search' : 'overview');
  const [selectedStudent, setSelectedStudent] = useState<StudentResult | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isInitialLoad, setIsInitialLoad] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(user.role === 'STUDENT' ? 'search' : 'overview');
  }, [user.role]);

  const loadData = useCallback(async (semesterId: number, deptId: number) => {
    setApiError(null);
    try {
      const [meta, studentList] = await Promise.all([
        fetchMeta(),
        fetchStudents(semesterId, deptId),
      ]);
      setDepartments(meta.departments);
      setSemesters(meta.semesters);
      if (meta.departments.length > 0) {
        setSelectedDepartmentId((prev) =>
          meta.departments.some((d) => d.id === prev) ? prev : meta.departments[0].id
        );
      }
      setStudents(studentList);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `Unable to reach backend API (${err.message}). Ensure the backend server is running on port 8000.`
          : 'Unable to load data from backend API.'
      );
    } finally {
      setIsInitialLoad(false);
    }
  }, []);

  useEffect(() => {
    setSelectedStudent(null);
    loadData(selectedSemesterId, selectedDepartmentId);
  }, [selectedSemesterId, selectedDepartmentId, loadData]);

  const handleDataParsed = async (
    newStudents: StudentResult[],
    fileName: string,
    targetSemesterId: number,
    targetDepartmentId: number
  ) => {
    const updatedStudents = await uploadBulkResults(
      newStudents,
      targetSemesterId,
      targetDepartmentId,
      fileName
    );
    if (
      targetSemesterId === selectedSemesterId &&
      targetDepartmentId === selectedDepartmentId
    ) {
      setStudents(updatedStudents);
    }
  };

  const handleRefreshData = () => {
    setSelectedStudent(null);
    loadData(selectedSemesterId, selectedDepartmentId);
  };

  const selectedSemesterLabel =
    semesters.find((s) => s.id === selectedSemesterId)?.label ?? '';

  return (
    <div className="min-h-screen bg-canvas flex text-ink antialiased font-sans">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetData={handleRefreshData}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        studentCount={students.length}
        userRole={user.role}
      />

      <div className={`flex-1 min-w-0 flex flex-col ${selectedStudent ? 'print:hidden' : ''}`}>
        <TopHeader
          activeTab={activeTab}
          semesters={semesters}
          selectedSemesterId={selectedSemesterId}
          onChangeSemesterId={setSelectedSemesterId}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          user={user}
          onLogout={onLogout}
        />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {apiError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-danger">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={handleRefreshData}
                className="osras-btn-secondary self-start sm:self-auto"
              >
                Retry Connection
              </button>
            </div>
          )}

          {isInitialLoad ? (
            <div className="osras-card p-12 text-center text-sm text-ink-muted">
              Loading student records from database...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && !isStudent && (
                <ClassOverview
                  students={students}
                  departments={departments}
                  semesters={semesters}
                  selectedDepartmentId={selectedDepartmentId}
                  onChangeDepartmentId={setSelectedDepartmentId}
                  selectedSemesterId={selectedSemesterId}
                  onChangeSemesterId={setSelectedSemesterId}
                  onSelectStudent={(st) => setSelectedStudent(st)}
                />
              )}

              {activeTab === 'upload' && !isStudent && (
                <UploadSection
                  departments={departments}
                  semesters={semesters}
                  selectedDepartmentId={selectedDepartmentId}
                  onChangeDepartmentId={setSelectedDepartmentId}
                  selectedSemesterId={selectedSemesterId}
                  onChangeSemesterId={setSelectedSemesterId}
                  onDataParsed={handleDataParsed}
                  onSwitchToOverview={() => setActiveTab('overview')}
                />
              )}

              {activeTab === 'search' && (
                <StudentSearch
                  students={students}
                  semesterLabel={selectedSemesterLabel}
                />
              )}

              {activeTab === 'reports' && !isStudent && (
                <ReportsAnalytics
                  students={students}
                  semesterLabel={selectedSemesterLabel}
                />
              )}
            </>
          )}
        </main>

        <footer className="bg-white border-t border-line py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Online Student Result Analysis System (OSRAS)</span>
            <span>{selectedSemesterLabel || 'Academic Analytics Portal'}</span>
          </div>
        </footer>
      </div>

      <StudentCardModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        semesterLabel={selectedSemesterLabel}
      />
    </div>
  );
};

const AppContent: React.FC = () => {
  const { user, isAuthLoading, logout } = useAuth();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-ink-muted font-sans">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <AuthenticatedPortal user={user} onLogout={logout} />;
};

export const App: React.FC = () => (
  <AuthProvider>
    <AppContent />
  </AuthProvider>
);

export default App;
