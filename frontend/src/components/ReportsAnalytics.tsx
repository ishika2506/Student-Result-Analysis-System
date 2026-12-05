import React, { useMemo } from 'react';
import { StudentResult } from '../types';
import { exportStudentsToCsv } from '../utils/exportCsv';
import {
  computeNaacSummary,
  computeNbaAttainment,
  exportAccreditationWorkbook,
} from '../utils/exportExcel';
import {
  Users,
  CheckCircle2,
  XCircle,
  TrendingUp,
  ArrowUpCircle,
  ArrowDownCircle,
  FileDown,
  FileSpreadsheet,
  Printer,
  Lightbulb,
  BookOpen,
  AlertTriangle,
  Sparkles,
  Award,
  ClipboardCheck,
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

interface ReportsAnalyticsProps {
  students: StudentResult[];
  semesterLabel?: string;
}

interface SubjectStat {
  subject: string;
  fullName: string;
  average: number;
  highest: number;
  passRate: number;
  failures: number;
}

interface GradeSlice {
  grade: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

interface PassFailSlice {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

interface PercentageBucket {
  range: string;
  students: number;
}

const GRADE_META: Record<string, { label: string; color: string; order: number }> = {
  O: { label: 'O (Outstanding)', color: '#142B52', order: 1 },
  'A+': { label: 'A+ (Excellent)', color: '#2563EB', order: 2 },
  A: { label: 'A (Very Good)', color: '#16A34A', order: 3 },
  'B+': { label: 'B+ (Good)', color: '#64748B', order: 4 },
  B: { label: 'B (Above Avg)', color: '#0284C7', order: 5 },
  P: { label: 'P (Pass)', color: '#D97706', order: 6 },
  F: { label: 'F (Fail)', color: '#DC2626', order: 7 },
};

export const ReportsAnalytics: React.FC<ReportsAnalyticsProps> = ({
  students,
  semesterLabel = 'Semester 7 (2026–27)',
}) => {
  const analytics = useMemo(() => {
    const totalStudents = students.length;
    const passedStudents = students.filter((s) => s.status === 'PASS').length;
    const failedStudents = totalStudents - passedStudents;

    const passPercentage =
      totalStudents > 0
        ? parseFloat(((passedStudents / totalStudents) * 100).toFixed(1))
        : 0;
    const failPercentage =
      totalStudents > 0
        ? parseFloat(((failedStudents / totalStudents) * 100).toFixed(1))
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
        ? parseFloat(
            (
              students.reduce((acc, s) => acc + s.sgpa, 0) / totalStudents
            ).toFixed(2)
          )
        : 0;

    const sortedByPct = [...students].sort((a, b) => b.percentage - a.percentage);
    const highestStudent = sortedByPct[0] ?? null;
    const lowestStudent = sortedByPct[sortedByPct.length - 1] ?? null;

    const subjectMap: Record<
      string,
      { total: number; count: number; highest: number; failures: number }
    > = {};

    students.forEach((st) => {
      st.subjects.forEach((sub) => {
        if (!subjectMap[sub.subjectName]) {
          subjectMap[sub.subjectName] = {
            total: 0,
            count: 0,
            highest: 0,
            failures: 0,
          };
        }
        subjectMap[sub.subjectName].total += sub.marks;
        subjectMap[sub.subjectName].count += 1;
        if (sub.marks > subjectMap[sub.subjectName].highest) {
          subjectMap[sub.subjectName].highest = sub.marks;
        }
        if (!sub.passed) {
          subjectMap[sub.subjectName].failures += 1;
        }
      });
    });

    const subjectStats: SubjectStat[] = Object.keys(subjectMap).map((name) => {
      const entry = subjectMap[name];
      const passedCount = entry.count - entry.failures;
      return {
        subject: name.length > 14 ? `${name.substring(0, 12)}...` : name,
        fullName: name,
        average: parseFloat((entry.total / entry.count).toFixed(1)),
        highest: entry.highest,
        passRate: parseFloat(((passedCount / entry.count) * 100).toFixed(1)),
        failures: entry.failures,
      };
    });

    const sortedSubjects = [...subjectStats].sort((a, b) => b.average - a.average);
    const highestSubject = sortedSubjects[0] ?? null;
    const lowestSubject = sortedSubjects[sortedSubjects.length - 1] ?? null;

    const gradeCounts: Record<string, number> = {};
    let totalGrades = 0;
    students.forEach((st) => {
      st.subjects.forEach((sub) => {
        gradeCounts[sub.grade] = (gradeCounts[sub.grade] ?? 0) + 1;
        totalGrades += 1;
      });
    });

    const gradeDistribution: GradeSlice[] = Object.keys(gradeCounts)
      .sort((a, b) => (GRADE_META[a]?.order ?? 99) - (GRADE_META[b]?.order ?? 99))
      .map((grade) => {
        const count = gradeCounts[grade];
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
            totalGrades > 0
              ? parseFloat(((count / totalGrades) * 100).toFixed(1))
              : 0,
          color: meta.color,
        };
      });

    const passFailDistribution: PassFailSlice[] =
      totalStudents > 0
        ? [
            {
              name: 'Passed',
              count: passedStudents,
              percentage: passPercentage,
              color: '#16A34A',
            },
            {
              name: 'Failed / Backlog',
              count: failedStudents,
              percentage: failPercentage,
              color: '#DC2626',
            },
          ]
        : [];

    const buckets: PercentageBucket[] = [
      { range: '< 50%', students: 0 },
      { range: '50–59%', students: 0 },
      { range: '60–69%', students: 0 },
      { range: '70–79%', students: 0 },
      { range: '80–89%', students: 0 },
      { range: '90–100%', students: 0 },
    ];

    students.forEach((st) => {
      const pct = st.percentage;
      if (pct < 50) buckets[0].students += 1;
      else if (pct < 60) buckets[1].students += 1;
      else if (pct < 70) buckets[2].students += 1;
      else if (pct < 80) buckets[3].students += 1;
      else if (pct < 90) buckets[4].students += 1;
      else buckets[5].students += 1;
    });

    const totalBacklogs = students.reduce((acc, s) => acc + s.failedSubjectsCount, 0);
    const above80Count = students.filter((s) => s.percentage > 80).length;
    const above80Share =
      totalStudents > 0
        ? parseFloat(((above80Count / totalStudents) * 100).toFixed(1))
        : 0;

    let performanceTier = 'No records available';
    if (totalStudents > 0) {
      if (passPercentage >= 85 && averagePercentage >= 75) {
        performanceTier = 'Strong Cohort Performance';
      } else if (passPercentage >= 70 && averagePercentage >= 60) {
        performanceTier = 'Satisfactory Cohort Performance';
      } else {
        performanceTier = 'Needs Targeted Academic Support';
      }
    }

    return {
      totalStudents,
      passedStudents,
      failedStudents,
      passPercentage,
      failPercentage,
      averagePercentage,
      averageSgpa,
      highestStudent,
      lowestStudent,
      subjectStats,
      highestSubject,
      lowestSubject,
      gradeDistribution,
      totalGrades,
      passFailDistribution,
      percentageHistogram: buckets,
      totalBacklogs,
      above80Count,
      above80Share,
      performanceTier,
    };
  }, [students]);

  const naacSummary = useMemo(
    () => computeNaacSummary(students, semesterLabel),
    [students, semesterLabel]
  );

  const nbaAttainment = useMemo(
    () => computeNbaAttainment(students),
    [students]
  );

  const handleExportCsv = () => {
    exportStudentsToCsv(students, 'osras_analytics_report.csv');
  };

  const handleExportExcel = () => {
    exportAccreditationWorkbook(students, semesterLabel, 'osras_accreditation_report.xlsx');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="osras-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:shadow-none print:border-slate-300">
        <div>
          <h2 className="osras-page-title">Reports &amp; Academic Analytics</h2>
          <p className="text-sm text-ink-muted mt-1">
            Comprehensive result distribution, subject diagnostics, and automated insights for {semesterLabel}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="osras-btn-secondary"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={analytics.totalStudents === 0}
            className="osras-btn-secondary"
          >
            <FileDown className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={analytics.totalStudents === 0}
            className="osras-btn-primary"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </section>

      {/* SECTION 1: OVERALL RESULT SUMMARY */}
      <section aria-label="Overall result summary" className="space-y-3">
        <h3 className="osras-section-title">Overall Result Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Total Students</span>
              <Users className="w-4 h-4 text-royal-600" />
            </div>
            <p className="text-2xl font-bold text-ink tabular-nums mt-2">
              {analytics.totalStudents}
            </p>
            <p className="osras-caption mt-1">Evaluated cohort</p>
          </div>

          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Pass Percentage</span>
              <CheckCircle2 className="w-4 h-4 text-success" />
            </div>
            <p className="text-2xl font-bold text-success tabular-nums mt-2">
              {analytics.passPercentage}%
            </p>
            <p className="osras-caption mt-1 tabular-nums">
              {analytics.passedStudents} students passed
            </p>
          </div>

          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Fail Percentage</span>
              <XCircle className="w-4 h-4 text-danger" />
            </div>
            <p className="text-2xl font-bold text-danger tabular-nums mt-2">
              {analytics.failPercentage}%
            </p>
            <p className="osras-caption mt-1 tabular-nums">
              {analytics.failedStudents} with backlogs
            </p>
          </div>

          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Class Average</span>
              <TrendingUp className="w-4 h-4 text-navy-900" />
            </div>
            <p className="text-2xl font-bold text-navy-900 tabular-nums mt-2">
              {analytics.averagePercentage}%
            </p>
            <p className="text-xs text-royal-600 font-medium mt-1 tabular-nums">
              Avg SGPA: {analytics.averageSgpa}
            </p>
          </div>

          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Highest %</span>
              <ArrowUpCircle className="w-4 h-4 text-royal-600" />
            </div>
            <p className="text-2xl font-bold text-royal-600 tabular-nums mt-2">
              {analytics.highestStudent ? `${analytics.highestStudent.percentage}%` : '—'}
            </p>
            <p className="osras-caption mt-1 truncate">
              {analytics.highestStudent
                ? `${analytics.highestStudent.name} (${analytics.highestStudent.rollNumber})`
                : 'No data'}
            </p>
          </div>

          <div className="osras-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">Lowest %</span>
              <ArrowDownCircle className="w-4 h-4 text-warning" />
            </div>
            <p className="text-2xl font-bold text-ink tabular-nums mt-2">
              {analytics.lowestStudent ? `${analytics.lowestStudent.percentage}%` : '—'}
            </p>
            <p className="osras-caption mt-1 truncate">
              {analytics.lowestStudent
                ? `${analytics.lowestStudent.name} (${analytics.lowestStudent.rollNumber})`
                : 'No data'}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: PERFORMANCE ANALYSIS */}
      <section aria-label="Performance analysis charts" className="space-y-3">
        <h3 className="osras-section-title">Performance Analysis</h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="osras-card p-6 min-w-0">
            <div className="pb-4 border-b border-line">
              <h4 className="osras-card-title text-navy-900">
                Subject-Wise Average Marks
              </h4>
              <p className="osras-caption mt-0.5">
                Mean marks scored out of 100 across each course
              </p>
            </div>
            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.subjectStats}
                  margin={{ top: 10, right: 12, left: 0, bottom: 14 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="subject"
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0} / 100`, 'Average Marks']}
                    labelFormatter={(_, payload) => {
                      const first = payload && payload[0];
                      const point = first?.payload as SubjectStat | undefined;
                      return point?.fullName ?? '';
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#172033',
                    }}
                  />
                  <Bar
                    dataKey="average"
                    fill="#2563EB"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="osras-card p-6 min-w-0">
            <div className="pb-4 border-b border-line">
              <h4 className="osras-card-title text-navy-900">Grade Distribution</h4>
              <p className="osras-caption mt-0.5">
                Frequency and share of letter grades across all evaluated subjects
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.gradeDistribution}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {analytics.gradeDistribution.map((slice) => (
                        <Cell key={slice.grade} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => {
                        const num = typeof value === 'number' ? value : Number(value ?? 0);
                        const pct =
                          analytics.totalGrades > 0
                            ? ((num / analytics.totalGrades) * 100).toFixed(1)
                            : '0.0';
                        return [`${num} (${pct}%)`, String(name)];
                      }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#172033',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-navy-900 tabular-nums">
                    {analytics.totalGrades}
                  </span>
                  <span className="osras-caption font-medium">Grades</span>
                </div>
              </div>

              <div className="space-y-2">
                {analytics.gradeDistribution.map((item) => (
                  <div
                    key={item.grade}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-canvas border border-line text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-semibold text-ink tabular-nums">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="osras-card p-6 min-w-0">
            <div className="pb-4 border-b border-line">
              <h4 className="osras-card-title text-navy-900">
                Pass vs Fail Distribution
              </h4>
              <p className="osras-caption mt-0.5">
                Proportion of students who cleared all courses vs students with backlogs
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.passFailDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {analytics.passFailDistribution.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => {
                        const num = typeof value === 'number' ? value : Number(value ?? 0);
                        const pct =
                          analytics.totalStudents > 0
                            ? ((num / analytics.totalStudents) * 100).toFixed(1)
                            : '0.0';
                        return [`${num} students (${pct}%)`, String(name)];
                      }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#172033',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                {analytics.passFailDistribution.map((slice) => (
                  <div
                    key={slice.name}
                    className="p-3.5 rounded-lg bg-canvas border border-line flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-ink">{slice.name}</p>
                        <p className="osras-caption tabular-nums">
                          {slice.count} student{slice.count === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-bold text-ink tabular-nums">
                      {slice.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="osras-card p-6 min-w-0">
            <div className="pb-4 border-b border-line">
              <h4 className="osras-card-title text-navy-900">
                Student Percentage Distribution
              </h4>
              <p className="osras-caption mt-0.5">
                Histogram grouping students into academic score brackets
              </p>
            </div>
            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.percentageHistogram}
                  margin={{ top: 10, right: 12, left: -12, bottom: 14 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="range"
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#64748B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0} students`, 'Count']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#172033',
                    }}
                  />
                  <Bar
                    dataKey="students"
                    fill="#142B52"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ACADEMIC INSIGHTS */}
      <section className="osras-card p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-4 border-b border-line">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-royal-600 flex items-center justify-center">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="osras-card-title text-navy-900">
              Automated Academic Insights
            </h3>
            <p className="osras-caption">
              Key observations computed automatically from current student records
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-green-50/60 border border-green-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-success">
              <BookOpen className="w-4 h-4" />
              <span>Highest-Scoring Subject</span>
            </div>
            <p className="text-base font-bold text-ink">
              {analytics.highestSubject ? analytics.highestSubject.fullName : '—'}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {analytics.highestSubject
                ? `Class mean ${analytics.highestSubject.average}/100 · Pass rate ${analytics.highestSubject.passRate}%`
                : 'No subject records available.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-red-50/60 border border-red-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-danger">
              <AlertTriangle className="w-4 h-4" />
              <span>Lowest-Scoring Subject</span>
            </div>
            <p className="text-base font-bold text-ink">
              {analytics.lowestSubject ? analytics.lowestSubject.fullName : '—'}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {analytics.lowestSubject
                ? `Class mean ${analytics.lowestSubject.average}/100 · ${analytics.lowestSubject.failures} student failure(s)`
                : 'No subject records available.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-warning">
              <AlertTriangle className="w-4 h-4" />
              <span>Students with Backlogs</span>
            </div>
            <p className="text-base font-bold text-ink tabular-nums">
              {analytics.failedStudents} Student{analytics.failedStudents === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {analytics.totalBacklogs} total subject backlog(s) across the cohort requiring mentoring.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-navy-900">
              <Award className="w-4 h-4 text-royal-600" />
              <span>High Achievers (&gt; 80%)</span>
            </div>
            <p className="text-base font-bold text-ink tabular-nums">
              {analytics.above80Count} Student{analytics.above80Count === 1 ? '' : 's'} ({analytics.above80Share}%)
            </p>
            <p className="text-xs text-ink-muted">
              Students scoring strictly above 80% aggregate marks.
            </p>
          </div>

          <div className="md:col-span-2 p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-royal-600">
              <Sparkles className="w-4 h-4" />
              <span>Overall Class Performance</span>
            </div>
            <p className="text-base font-bold text-navy-900">
              {analytics.performanceTier}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              Across {analytics.totalStudents} students in {semesterLabel}, the cohort achieved a {analytics.passPercentage}% pass rate with a mean aggregate of {analytics.averagePercentage}% (Average SGPA {analytics.averageSgpa}).
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3.5: ACCREDITATION COMPLIANCE (NAAC & NBA) */}
      <section aria-label="Accreditation compliance" className="space-y-6">
        <div className="osras-card overflow-hidden">
          <div className="p-6 border-b border-line flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-royal-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="osras-card-title text-navy-900">
                NAAC Criteria 2.6 — Student Performance Summary
              </h3>
              <p className="osras-caption">
                Class division breakdown and pass metrics for {semesterLabel}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="osras-th">Appeared</th>
                  <th className="osras-th">Passed</th>
                  <th className="osras-th">Failed</th>
                  <th className="osras-th">Pass %</th>
                  <th className="osras-th">Distinction (&ge;75%)</th>
                  <th className="osras-th">First Class (60–74%)</th>
                  <th className="osras-th">Second Class (50–59%)</th>
                  <th className="osras-th">Pass Class (&lt;50%)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="hover:bg-canvas">
                  <td className="osras-td font-semibold tabular-nums">{naacSummary.appeared}</td>
                  <td className="osras-td font-semibold text-success tabular-nums">{naacSummary.passed}</td>
                  <td className="osras-td font-semibold text-danger tabular-nums">{naacSummary.failed}</td>
                  <td className="osras-td font-bold text-royal-600 tabular-nums">{naacSummary.passPercentage}%</td>
                  <td className="osras-td tabular-nums">{naacSummary.distinction}</td>
                  <td className="osras-td tabular-nums">{naacSummary.firstClass}</td>
                  <td className="osras-td tabular-nums">{naacSummary.secondClass}</td>
                  <td className="osras-td tabular-nums">{naacSummary.passClass}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="osras-card overflow-hidden">
          <div className="p-6 border-b border-line">
            <h3 className="osras-card-title text-navy-900">
              NBA Course Outcome (CO) Attainment Matrix
            </h3>
            <p className="osras-caption mt-0.5">
              Subject-wise pass rate, mean marks, and attainment level
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="osras-th">Course Code</th>
                  <th className="osras-th">Course Name</th>
                  <th className="osras-th text-right tabular-nums">Appeared</th>
                  <th className="osras-th text-right tabular-nums">Passed</th>
                  <th className="osras-th text-right tabular-nums">Pass Rate</th>
                  <th className="osras-th text-right tabular-nums">Mean Marks</th>
                  <th className="osras-th text-center">Attainment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {nbaAttainment.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-ink-muted">
                      No course records available.
                    </td>
                  </tr>
                ) : (
                  nbaAttainment.map((row) => (
                    <tr key={row.courseName} className="hover:bg-canvas">
                      <td className="osras-td font-mono text-ink-muted">{row.courseCode}</td>
                      <td className="osras-td font-medium">{row.courseName}</td>
                      <td className="osras-td text-right tabular-nums">{row.appeared}</td>
                      <td className="osras-td text-right tabular-nums">{row.passed}</td>
                      <td className="osras-td text-right font-semibold tabular-nums text-royal-600">
                        {row.passRate}%
                      </td>
                      <td className="osras-td text-right tabular-nums">{row.meanMarks}</td>
                      <td className="osras-td text-center">
                        <span
                          className={
                            row.attainmentLevel === 'Level 3'
                              ? 'osras-badge-pass'
                              : row.attainmentLevel === 'Level 2' || row.attainmentLevel === 'Level 1'
                              ? 'osras-badge-warn'
                              : 'osras-badge-fail'
                          }
                        >
                          {row.attainmentLevel}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 4: REPORT EXPORT */}
      <section className="osras-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h3 className="osras-card-title text-navy-900">Export Academic Report</h3>
          <p className="osras-caption mt-0.5">
            Download the ranked student ledger as CSV or print this analytics summary to PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={analytics.totalStudents === 0}
            className="osras-btn-secondary"
          >
            <FileDown className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={analytics.totalStudents === 0}
            className="osras-btn-primary"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="osras-btn-navy"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </section>
    </div>
  );
};
