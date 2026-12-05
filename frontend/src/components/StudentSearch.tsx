import React, { useEffect, useState } from 'react';
import { StudentResult } from '../types';
import {
  Search,
  Printer,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Calendar,
  Hash,
  RotateCcw,
} from 'lucide-react';

interface StudentSearchProps {
  students: StudentResult[];
  semesterLabel?: string;
}

export const StudentSearch: React.FC<StudentSearchProps> = ({
  students,
  semesterLabel = 'Semester 7 (2026–27)',
}) => {
  const [query, setQuery] = useState('');
  const [foundStudent, setFoundStudent] = useState<StudentResult | null>(
    students[0] ?? null
  );
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    setFoundStudent(students[0] ?? null);
    setQuery('');
    setHasSearched(false);
  }, [students]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      setFoundStudent(null);
      setHasSearched(true);
      return;
    }

    const match = students.find(
      (s) =>
        s.rollNumber.toLowerCase() === trimmed ||
        s.name.toLowerCase().includes(trimmed)
    );

    setHasSearched(true);
    setFoundStudent(match ?? null);
  };

  const handleQuickSelect = (student: StudentResult) => {
    setQuery(student.rollNumber);
    setFoundStudent(student);
    setHasSearched(false);
  };

  const handleResetLookup = () => {
    setQuery('');
    setFoundStudent(students[0] ?? null);
    setHasSearched(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <section className="osras-card p-6 print:hidden">
        <h2 className="osras-page-title">Student Result Lookup</h2>
        <p className="text-sm text-ink-muted mt-1">
          Search by Roll Number or Student Name to inspect subject-wise marks and overall academic performance.
        </p>
      </section>

      <section className="osras-card p-5 space-y-4 print:hidden">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Roll Number (e.g. 101, 104) or Student Name..."
              aria-label="Search by Roll Number or Student Name"
              className="osras-input pl-10 pr-3.5 py-2.5"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 sm:flex-initial osras-btn-primary px-5 py-2.5">
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
            {(hasSearched || query) && (
              <button
                type="button"
                onClick={handleResetLookup}
                title="Reset lookup"
                className="osras-btn-secondary py-2.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </form>

        {students.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-ink-muted">Available students:</span>
            {students.slice(0, 6).map((st) => {
              const isSelected = foundStudent?.rollNumber === st.rollNumber;
              return (
                <button
                  type="button"
                  key={st.rollNumber}
                  onClick={() => handleQuickSelect(st)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-royal-600 border-blue-200'
                      : 'bg-canvas text-ink border-line hover:bg-slate-100'
                  }`}
                >
                  {st.rollNumber} · {st.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {foundStudent ? (
        <section className="osras-card overflow-hidden print:shadow-none print:border-slate-300">
          <div className="bg-navy-900 px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:bg-white print:text-ink print:border-b print:border-line">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center shrink-0 print:hidden">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200 print:text-ink-muted">
                  Online Student Result Analysis System · Individual Scorecard
                </p>
                <h3 className="text-xl font-bold mt-0.5">{foundStudent.name}</h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-200 print:text-ink-muted">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Hash className="w-3.5 h-3.5" />
                    Roll Number: {foundStudent.rollNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {semesterLabel} · {foundStudent.subjects.length} Subjects
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-ink hover:bg-canvas text-xs font-semibold rounded-lg shadow-sm transition-colors self-start sm:self-auto print:hidden"
            >
              <Printer className="w-4 h-4" />
              <span>Print Scorecard</span>
            </button>
          </div>

          <div className="p-6 border-b border-line bg-canvas print:bg-white">
            <h4 className="osras-section-title mb-3">Overall Academic Summary</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">Total Marks</p>
                <p className="text-lg font-bold text-ink tabular-nums mt-1">
                  {foundStudent.totalMarks}
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">Maximum Marks</p>
                <p className="text-lg font-bold text-ink tabular-nums mt-1">
                  {foundStudent.maxTotalMarks}
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">Percentage</p>
                <p className="text-lg font-bold text-royal-600 tabular-nums mt-1">
                  {foundStudent.percentage}%
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">SGPA</p>
                <p className="text-lg font-bold text-navy-900 tabular-nums mt-1">
                  {foundStudent.sgpa}
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">Result Status</p>
                <div className="mt-1.5">
                  {foundStudent.status === 'PASS' ? (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-success">
                      <CheckCircle2 className="w-4 h-4" />
                      PASS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-danger">
                      <AlertCircle className="w-4 h-4" />
                      FAIL
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-line">
                <p className="osras-caption">Backlogs</p>
                <p
                  className={`text-lg font-bold tabular-nums mt-1 ${
                    foundStudent.failedSubjectsCount > 0 ? 'text-danger' : 'text-success'
                  }`}
                >
                  {foundStudent.failedSubjectsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="osras-card-title text-navy-900">
                Subject-Wise Marks Breakdown
              </h4>
              {foundStudent.rank && (
                <span className="text-xs font-semibold text-ink bg-canvas border border-line px-2.5 py-1 rounded-md tabular-nums">
                  Class Rank: #{foundStudent.rank}
                </span>
              )}
            </div>

            <div className="border border-line rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="osras-th">Subject Name</th>
                    <th className="osras-th text-right tabular-nums">Marks Obtained</th>
                    <th className="osras-th text-right tabular-nums">Maximum Marks</th>
                    <th className="osras-th text-center">Grade</th>
                    <th className="osras-th text-center">Result Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {foundStudent.subjects.map((sub, idx) => (
                    <tr key={`${sub.subjectName}-${idx}`} className="hover:bg-canvas">
                      <td className="osras-td font-medium">{sub.subjectName}</td>
                      <td className="osras-td text-right font-semibold tabular-nums">
                        {sub.marks}
                      </td>
                      <td className="osras-td text-right text-ink-muted tabular-nums">
                        {sub.maxMarks}
                      </td>
                      <td className="osras-td text-center font-bold text-royal-600">
                        {sub.grade}
                      </td>
                      <td className="osras-td text-center">
                        {sub.passed ? (
                          <span className="osras-badge-pass">PASS</span>
                        ) : (
                          <span className="osras-badge-fail">FAIL</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : (
        <section className="osras-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-danger flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="osras-card-title">
              {query.trim()
                ? `No student record found for "${query.trim()}"`
                : 'Please enter a Roll Number or Student Name'}
            </h3>
            <p className="text-sm text-ink-muted mt-1">
              {students.length > 0
                ? 'Verify the roll number or pick a student from the quick-select list above.'
                : 'No student records are currently loaded. Upload a CSV marksheet or reset demo data.'}
            </p>
          </div>
          {students.length > 0 && (
            <button
              type="button"
              onClick={handleResetLookup}
              className="osras-btn-primary"
            >
              <RotateCcw className="w-4 h-4" />
              <span>View Default Student</span>
            </button>
          )}
        </section>
      )}
    </div>
  );
};
