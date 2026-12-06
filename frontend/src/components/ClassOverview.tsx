import React, { useMemo, useState } from 'react';
import { DepartmentOption, SemesterOption, StudentResult } from '../types';
import { exportStudentsToCsv } from '../utils/exportCsv';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Trophy,
  Medal,
  Award,
  Search,
  Eye,
  FileDown,
  Building2,
  Calendar,
  ChevronDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface ClassOverviewProps {
  students: StudentResult[];
  departments: DepartmentOption[];
  semesters: SemesterOption[];
  selectedDepartmentId: number;
  onChangeDepartmentId: (id: number) => void;
  selectedSemesterId: number;
  onChangeSemesterId: (id: number) => void;
  onSelectStudent: (student: StudentResult) => void;
}

interface SubjectAveragePoint {
  subject: string;
  fullName: string;
  average: number;
}

interface GradeSlice {
  grade: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

type StatusFilter = 'ALL' | 'PASS' | 'FAIL';
type SortField = 'rank' | 'percentage' | 'totalMarks';
type SortDirection = 'asc' | 'desc';

const GRADE_META: Record<string, { label: string; color: string; order: number }> = {
  O: { label: 'O (Outstanding)', color: '#142B52', order: 1 },
  'A+': { label: 'A+ (Excellent)', color: '#2563EB', order: 2 },
  A: { label: 'A (Very Good)', color: '#16A34A', order: 3 },
  'B+': { label: 'B+ (Good)', color: '#64748B', order: 4 },
  B: { label: 'B (Above Avg)', color: '#0284C7', order: 5 },
  P: { label: 'P (Pass)', color: '#D97706', order: 6 },
  F: { label: 'F (Fail)', color: '#DC2626', order: 7 },
};

export const ClassOverview: React.FC<ClassOverviewProps> = ({
  students,
  departments,
  semesters,
  selectedDepartmentId,
  onChangeDepartmentId,
  selectedSemesterId,
  onChangeSemesterId,
  onSelectStudent,
}) => {
  const selectedSemesterLabel =
    semesters.find((s) => s.id === selectedSemesterId)?.label ?? 'Current Semester';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortField, setSortField] = useState<SortField>('rank');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const totalStudents = students.length;
  const passedStudents = students.filter((s) => s.status === 'PASS').length;
  const failedStudents = totalStudents - passedStudents;
  const totalBacklogs = students.reduce((acc, s) => acc + s.failedSubjectsCount, 0);
  const passPercentage =
    totalStudents > 0
      ? parseFloat(((passedStudents / totalStudents) * 100).toFixed(1))
      : 0;
  const averagePercentage =
    totalStudents > 0
      ? parseFloat(
          (
            students.reduce((acc, s) => acc + s.percentage, 0) / totalStudents
          ).toFixed(1)
        )
      : 0;
  const averageSgpa =
    totalStudents > 0
      ? (
          students.reduce((acc, s) => acc + s.sgpa, 0) / totalStudents
        ).toFixed(2)
      : '0.00';

  const rankedByPerformance = useMemo(() => {
    return [...students].sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
      return b.sgpa - a.sgpa;
    });
  }, [students]);

  const toppers = rankedByPerformance.slice(0, 3);
  const atRiskStudents = useMemo(
    () => students.filter((s) => s.isAtRisk),
    [students]
  );

  const subjectChartData: SubjectAveragePoint[] = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    students.forEach((st) => {
      st.subjects.forEach((sub) => {
        if (!map[sub.subjectName]) {
          map[sub.subjectName] = { total: 0, count: 0 };
        }
        map[sub.subjectName].total += sub.marks;
        map[sub.subjectName].count += 1;
      });
    });

    return Object.keys(map).map((subName) => ({
      subject: subName.length > 14 ? `${subName.substring(0, 12)}...` : subName,
      fullName: subName,
      average: parseFloat((map[subName].total / map[subName].count).toFixed(1)),
    }));
  }, [students]);

  const { gradeDistribution, totalGradeEntries } = useMemo(() => {
    const counts: Record<string, number> = {};
    let total = 0;

    students.forEach((st) => {
      st.subjects.forEach((sub) => {
        counts[sub.grade] = (counts[sub.grade] ?? 0) + 1;
        total += 1;
      });
    });

    const slices: GradeSlice[] = Object.keys(counts)
      .sort(
        (a, b) => (GRADE_META[a]?.order ?? 99) - (GRADE_META[b]?.order ?? 99)
      )
      .map((grade) => {
        const count = counts[grade];
        const meta = GRADE_META[grade] ?? {
          label: grade,
          color: '#64748B',
          order: 99,
        };
        return {
          grade,
          label: meta.label,
          count,
          percentage:
            total > 0 ? parseFloat(((count / total) * 100).toFixed(1)) : 0,
          color: meta.color,
        };
      });

    return { gradeDistribution: slices, totalGradeEntries: total };
  }, [students]);

  const filteredAndSortedStudents = useMemo(() => {
    const rankLookup = new Map<string, number>();
    rankedByPerformance.forEach((st, idx) => {
      rankLookup.set(st.rollNumber, st.rank ?? idx + 1);
    });

    const filtered = students.filter((s) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q);
      const matchesFilter =
        statusFilter === 'ALL' ? true : s.status === statusFilter;
      return matchesSearch && matchesFilter;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'percentage') {
        comparison = a.percentage - b.percentage;
      } else if (sortField === 'totalMarks') {
        comparison = a.totalMarks - b.totalMarks;
      } else {
        const rankA = rankLookup.get(a.rollNumber) ?? 9999;
        const rankB = rankLookup.get(b.rollNumber) ?? 9999;
        comparison = rankA - rankB;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [students, rankedByPerformance, searchTerm, statusFilter, sortField, sortDirection]);

  const handleSortToggle = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'rank' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-ink-muted" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-royal-600" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-royal-600" />
    );
  };

  const exportToCsv = () => {
    exportStudentsToCsv(students, 'student_result_analysis.csv');
  };

  const podiumConfigs = [
    {
      positionLabel: '1st Place',
      cardStyle: 'border-amber-300 bg-amber-50/40 md:order-2 md:pb-7',
      badgeStyle: 'bg-amber-100 text-warning border-amber-300',
      accentText: 'text-warning',
      icon: Trophy,
    },
    {
      positionLabel: '2nd Place',
      cardStyle: 'border-line bg-canvas md:order-1',
      badgeStyle: 'bg-slate-200 text-ink border-slate-300',
      accentText: 'text-ink-muted',
      icon: Medal,
    },
    {
      positionLabel: '3rd Place',
      cardStyle: 'border-orange-300 bg-orange-50/40 md:order-3',
      badgeStyle: 'bg-orange-100 text-warning border-orange-300',
      accentText: 'text-warning',
      icon: Award,
    },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION 1: PAGE HEADER */}
      <section className="osras-card p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="osras-page-title">Welcome Back, Admin!</h2>
          <p className="text-sm text-ink-muted mt-1">
            Here&apos;s an overview of your class performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex items-center w-full sm:w-auto">
            <Building2 className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <select
              aria-label="Select department"
              value={selectedDepartmentId}
              onChange={(e) => onChangeDepartmentId(Number(e.target.value))}
              className="osras-select w-full sm:w-auto pl-9 pr-8"
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-ink-muted absolute right-2.5 pointer-events-none" />
          </div>

          <div className="relative flex items-center w-full sm:w-auto">
            <Calendar className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <select
              aria-label="Select semester"
              value={selectedSemesterId}
              onChange={(e) => onChangeSemesterId(Number(e.target.value))}
              className="osras-select w-full sm:w-auto pl-9 pr-8"
            >
              {semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-ink-muted absolute right-2.5 pointer-events-none" />
          </div>
        </div>
      </section>

      {/* SECTION 2: KPI CARDS */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        <div className="osras-card p-5 border-t-4 border-t-royal-600 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="osras-section-title">Total Students</p>
              <p className="text-3xl font-bold text-ink tabular-nums mt-2">
                {totalStudents}
              </p>
            </div>
            <div className="w-11 h-11 rounded-lg bg-blue-50 border border-blue-100 text-royal-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-royal-600 mt-3">
            Active students in {selectedSemesterLabel.split(' ')[0]} {selectedSemesterLabel.split(' ')[1] ?? ''}
          </p>
        </div>

        <div className="osras-card p-5 border-t-4 border-t-success flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="osras-section-title">Passed / Pass Rate</p>
              <p className="text-3xl font-bold text-ink tabular-nums mt-2">
                {passPercentage}%
              </p>
            </div>
            <div className="w-11 h-11 rounded-lg bg-green-50 border border-green-200 text-success flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-success mt-3 tabular-nums">
            {passedStudents} of {totalStudents} students passed
          </p>
        </div>

        <div className="osras-card p-5 border-t-4 border-t-danger flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="osras-section-title">Failed / Backlogs</p>
              <p className="text-3xl font-bold text-ink tabular-nums mt-2">
                {failedStudents}
              </p>
            </div>
            <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 text-danger flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-danger mt-3 tabular-nums">
            {totalBacklogs} total subject backlogs detected
          </p>
        </div>

        <div className="osras-card p-5 border-t-4 border-t-navy-900 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="osras-section-title">Class Average</p>
              <p className="text-3xl font-bold text-ink tabular-nums mt-2">
                {averagePercentage}%
              </p>
            </div>
            <div className="w-11 h-11 rounded-lg bg-slate-100 border border-line text-navy-900 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-navy-900 mt-3 tabular-nums">
            Mean cohort SGPA: {averageSgpa}
          </p>
        </div>
      </section>

      {/* SECTION 3: TOP 3 TOPPERS PODIUM */}
      <section className="osras-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-line">
          <div>
            <h3 className="osras-card-title text-navy-900">Top 3 Academic Performers</h3>
            <p className="osras-caption mt-0.5">
              Ranked dynamically by overall percentage and aggregate marks. Click a card to open the marksheet.
            </p>
          </div>
          <span className="text-xs font-semibold text-royal-600 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full self-start sm:self-auto">
            Merit Podium
          </span>
        </div>

        {toppers.length === 0 ? (
          <p className="text-sm text-ink-muted py-8 text-center">
            No student records available to display toppers.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mt-5">
            {toppers.map((student, idx) => {
              const cfg = podiumConfigs[idx];
              const Icon = cfg.icon;
              return (
                <button
                  type="button"
                  key={student.rollNumber}
                  onClick={() => onSelectStudent(student)}
                  className={`w-full text-left p-5 rounded-xl border shadow-sm hover:border-royal-600 transition-colors ${cfg.cardStyle}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.badgeStyle}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cfg.positionLabel}</span>
                    </span>
                    <span className="text-xs font-mono font-semibold text-ink-muted">
                      Roll {student.rollNumber}
                    </span>
                  </div>

                  <div className="mt-4">
                    <h4 className="text-base font-bold text-ink truncate">
                      {student.name}
                    </h4>
                    <p className={`text-xs font-medium mt-0.5 ${cfg.accentText}`}>
                      {student.totalMarks} / {student.maxTotalMarks} Marks
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-line grid grid-cols-2 gap-3">
                    <div>
                      <p className="osras-caption">Percentage</p>
                      <p className="text-lg font-bold text-navy-900 tabular-nums">
                        {student.percentage}%
                      </p>
                    </div>
                    <div>
                      <p className="osras-caption">SGPA</p>
                      <p className="text-lg font-bold text-royal-600 tabular-nums">
                        {student.sgpa}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTIONS 4 & 5: SUBJECT PERFORMANCE & GRADE DISTRIBUTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 osras-card p-6 flex flex-col min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-line">
            <div>
              <h3 className="osras-card-title text-navy-900">Subject Performance</h3>
              <p className="osras-caption mt-0.5">
                Average marks scored per subject across all {totalStudents} students
              </p>
            </div>
            <span className="text-xs font-medium text-royal-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md self-start sm:self-auto">
              Max Marks: 100
            </span>
          </div>

          <div className="h-72 w-full mt-4">
            {subjectChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                No subject marks recorded for this course and semester yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectChartData}
                  margin={{ top: 12, right: 16, left: 4, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="subject"
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                    label={{
                      value: 'Subjects',
                      position: 'insideBottom',
                      offset: -10,
                      fontSize: 12,
                      fill: '#64748B',
                    }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                    label={{
                      value: 'Avg Marks',
                      angle: -90,
                      position: 'insideLeft',
                      fontSize: 12,
                      fill: '#64748B',
                    }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0} / 100`, 'Average Marks']}
                    labelFormatter={(_, payload) => {
                      const first = payload && payload[0];
                      const point = first?.payload as SubjectAveragePoint | undefined;
                      return point?.fullName ?? '';
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#172033',
                      boxShadow: '0 4px 12px rgba(20, 43, 82, 0.08)',
                    }}
                  />
                  <Bar
                    dataKey="average"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 osras-card p-6 flex flex-col min-w-0">
          <div className="pb-4 border-b border-line">
            <h3 className="osras-card-title text-navy-900">Grade Distribution</h3>
            <p className="osras-caption mt-0.5">
              Distribution of letter grades across all evaluated subjects
            </p>
          </div>

          {gradeDistribution.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-sm text-ink-muted">
              No grade entries available.
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4 flex-1">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gradeDistribution}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={2}
                    >
                      {gradeDistribution.map((slice) => (
                        <Cell key={slice.grade} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => {
                        const num = typeof value === 'number' ? value : Number(value ?? 0);
                        const pct =
                          totalGradeEntries > 0
                            ? ((num / totalGradeEntries) * 100).toFixed(1)
                            : '0.0';
                        return [`${num} (${pct}%)`, String(name)];
                      }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#172033',
                        boxShadow: '0 4px 12px rgba(20, 43, 82, 0.08)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-navy-900 tabular-nums">
                    {totalGradeEntries}
                  </span>
                  <span className="osras-caption font-medium">Total Grades</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                {gradeDistribution.map((item) => (
                  <div
                    key={item.grade}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-ink truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.grade}</span>
                    </span>
                    <span className="font-semibold text-ink tabular-nums">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 5.5: AT-RISK EARLY WARNING */}
      {atRiskStudents.length > 0 && (
        <section className="osras-card p-6 border-l-4 border-l-warning space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-warning flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="osras-card-title text-navy-900">
                  At-Risk (Slow Learner) Early Warning
                </h3>
                <p className="osras-caption">
                  Students flagged for CGPA &lt; 6.0, &gt; 2 active backlogs, or SGPA drop &gt; 1.5 pts
                </p>
              </div>
            </div>
            <span className="osras-badge-warn self-start sm:self-auto">
              {atRiskStudents.length} Flagged
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {atRiskStudents.map((st) => (
              <button
                type="button"
                key={st.rollNumber}
                onClick={() => onSelectStudent(st)}
                className="text-left p-4 rounded-xl bg-amber-50/40 border border-amber-200 hover:border-warning transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink truncate">{st.name}</span>
                  <span className="text-xs font-mono text-ink-muted">Roll {st.rollNumber}</span>
                </div>
                <p className="text-xs text-ink-muted tabular-nums">
                  SGPA: <strong className="text-ink">{st.sgpa}</strong> · CGPA:{' '}
                  <strong className="text-ink">{st.cgpa ?? st.sgpa}</strong> · Backlogs:{' '}
                  <strong className="text-danger">{st.failedSubjectsCount}</strong>
                </p>
                {st.atRiskReasons && st.atRiskReasons.length > 0 && (
                  <p className="text-xs font-medium text-warning">
                    {st.atRiskReasons.join(' · ')}
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 6: STUDENT RESULTS LEDGER */}
      <section className="osras-card overflow-hidden">
        <div className="p-6 border-b border-line flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="osras-card-title text-navy-900">Student Results Ledger</h3>
            <p className="osras-caption mt-0.5">
              Showing {filteredAndSortedStudents.length} of {totalStudents} students. Click a row or View button to open the marksheet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name or roll no..."
                className="osras-input sm:w-56 pl-9 pr-3"
              />
            </div>

            <div
              role="group"
              aria-label="Filter results by pass status"
              className="flex bg-canvas p-1 rounded-lg border border-line text-xs font-medium"
            >
              {(['ALL', 'PASS', 'FAIL'] as const).map((filter) => (
                <button
                  type="button"
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    statusFilter === filter
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {filter === 'ALL' ? 'All' : filter === 'PASS' ? 'Pass' : 'Fail'}
                </button>
              ))}
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
              <select
                aria-label="Sort student results"
                value={`${sortField}-${sortDirection}`}
                onChange={(e) => {
                  const [field, dir] = e.target.value.split('-') as [
                    SortField,
                    SortDirection,
                  ];
                  setSortField(field);
                  setSortDirection(dir);
                }}
                className="osras-select pl-9 pr-8 text-xs sm:text-sm"
              >
                <option value="rank-asc">Sort: Rank (1 to N)</option>
                <option value="percentage-desc">Percentage (High to Low)</option>
                <option value="percentage-asc">Percentage (Low to High)</option>
                <option value="totalMarks-desc">Total Marks (High to Low)</option>
                <option value="totalMarks-asc">Total Marks (Low to High)</option>
              </select>
              <ChevronDown className="w-4 h-4 text-ink-muted absolute right-2.5 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={exportToCsv}
              className="osras-btn-primary"
            >
              <FileDown className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="osras-th w-20">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('rank')}
                    className="inline-flex items-center gap-1 hover:text-navy-900"
                  >
                    <span>Rank</span>
                    {renderSortIcon('rank')}
                  </button>
                </th>
                <th className="osras-th w-28">Roll Number</th>
                <th className="osras-th">Student Name</th>
                <th className="osras-th text-right tabular-nums">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('totalMarks')}
                    className="inline-flex items-center gap-1 hover:text-navy-900 ml-auto"
                  >
                    <span>Total Marks</span>
                    {renderSortIcon('totalMarks')}
                  </button>
                </th>
                <th className="osras-th text-right tabular-nums">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('percentage')}
                    className="inline-flex items-center gap-1 hover:text-navy-900 ml-auto"
                  >
                    <span>Percentage</span>
                    {renderSortIcon('percentage')}
                  </button>
                </th>
                <th className="osras-th text-right tabular-nums">SGPA</th>
                <th className="osras-th text-center">Status</th>
                <th className="osras-th text-right w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredAndSortedStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-ink-muted">
                    No matching student records found.
                  </td>
                </tr>
              ) : (
                filteredAndSortedStudents.map((st) => {
                  const computedRank =
                    st.rank ??
                    rankedByPerformance.findIndex(
                      (r) => r.rollNumber === st.rollNumber
                    ) + 1;

                  return (
                    <tr
                      key={st.rollNumber}
                      onClick={() => onSelectStudent(st)}
                      className="hover:bg-canvas cursor-pointer transition-colors"
                    >
                      <td className="osras-td font-semibold tabular-nums">
                        #{computedRank}
                      </td>
                      <td className="osras-td font-mono text-ink-muted">
                        {st.rollNumber}
                      </td>
                      <td className="osras-td font-medium">{st.name}</td>
                      <td className="osras-td text-right tabular-nums text-ink-muted">
                        {st.totalMarks} / {st.maxTotalMarks}
                      </td>
                      <td className="osras-td text-right tabular-nums font-semibold text-royal-600">
                        {st.percentage}%
                      </td>
                      <td className="osras-td text-right tabular-nums font-semibold">
                        {st.sgpa}
                      </td>
                      <td className="osras-td text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          {st.status === 'PASS' ? (
                            <span className="osras-badge-pass">PASS</span>
                          ) : (
                            <span className="osras-badge-fail">
                              BACKLOG ({st.failedSubjectsCount})
                            </span>
                          )}
                          {st.isAtRisk && (
                            <span
                              title={st.atRiskReasons?.join(', ')}
                              className="osras-badge-warn"
                            >
                              AT-RISK
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="osras-td text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStudent(st);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-royal-600 hover:bg-blue-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
