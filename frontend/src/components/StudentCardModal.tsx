import React, { useEffect } from 'react';
import { StudentResult } from '../types';
import {
  X,
  Printer,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface StudentCardModalProps {
  student: StudentResult | null;
  onClose: () => void;
  semesterLabel?: string;
}

export const StudentCardModal: React.FC<StudentCardModalProps> = ({
  student,
  onClose,
  semesterLabel = 'Semester 7 (2026–27)',
}) => {
  useEffect(() => {
    if (!student) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="official-marksheet-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-line shadow-2xl my-auto print:max-h-none print:overflow-visible print:shadow-none print:border-slate-400 print:max-w-full"
      >
        <div className="bg-navy-900 px-6 py-5 text-white flex items-start justify-between gap-4 print:bg-white print:text-ink print:border-b-2 print:border-ink">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-white/10 border border-white/25 flex items-center justify-center shrink-0 print:bg-canvas print:border-line">
              <GraduationCap className="w-6 h-6 text-white print:text-navy-900" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200 print:text-ink-muted">
                Online Student Result Analysis System (OSRAS)
              </p>
              <h3 id="official-marksheet-title" className="text-lg font-bold mt-0.5">
                Official Statement of Marks
              </h3>
              <p className="text-xs text-slate-200 print:text-ink-muted mt-0.5">
                {semesterLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close marksheet modal"
            className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors print:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 bg-canvas border-b border-line grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm print:bg-white">
          <div>
            <p className="osras-caption font-medium">Student Name</p>
            <p className="font-bold text-ink mt-0.5">{student.name}</p>
          </div>
          <div>
            <p className="osras-caption font-medium">Roll Number</p>
            <p className="font-mono font-bold text-ink mt-0.5">{student.rollNumber}</p>
          </div>
          <div>
            <p className="osras-caption font-medium">Semester</p>
            <p className="font-semibold text-ink mt-0.5">{semesterLabel}</p>
          </div>
          <div>
            <p className="osras-caption font-medium">Class Rank</p>
            <p className="font-bold text-royal-600 tabular-nums mt-0.5">
              {student.rank ? `#${student.rank}` : '—'}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="border border-line rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="osras-th">Subject Name</th>
                  <th className="osras-th text-right tabular-nums">Marks Obtained</th>
                  <th className="osras-th text-right tabular-nums">Max Marks</th>
                  <th className="osras-th text-center">Grade</th>
                  <th className="osras-th text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {student.subjects.map((sub, idx) => (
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
              <tfoot>
                <tr className="bg-canvas border-t-2 border-line text-sm font-bold text-ink">
                  <td className="py-3 px-4">Aggregate Total</td>
                  <td className="py-3 px-4 text-right tabular-nums">{student.totalMarks}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{student.maxTotalMarks}</td>
                  <td className="py-3 px-4 text-center text-royal-600 tabular-nums">
                    {student.percentage}%
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={student.status === 'PASS' ? 'text-success' : 'text-danger'}>
                      {student.status}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg bg-canvas border border-line">
              <p className="osras-caption font-medium">Total Marks</p>
              <p className="text-base font-bold text-ink tabular-nums mt-0.5">
                {student.totalMarks} / {student.maxTotalMarks}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-canvas border border-line">
              <p className="osras-caption font-medium">Percentage</p>
              <p className="text-base font-bold text-royal-600 tabular-nums mt-0.5">
                {student.percentage}%
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-canvas border border-line">
              <p className="osras-caption font-medium">SGPA</p>
              <p className="text-base font-bold text-navy-900 tabular-nums mt-0.5">
                {student.sgpa}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-canvas border border-line">
              <p className="osras-caption font-medium">Final Status</p>
              <div className="mt-0.5">
                {student.status === 'PASS' ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-success">
                    <CheckCircle2 className="w-4 h-4" />
                    PASS
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-danger">
                    <AlertCircle className="w-4 h-4" />
                    FAIL ({student.failedSubjectsCount})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden print:flex items-center justify-between pt-6 mt-4 border-t border-line text-xs text-ink-muted">
            <span>Generated by OSRAS · Online Student Result Analysis System</span>
            <span>Controller of Examinations / Faculty Verification</span>
          </div>

          <div className="flex justify-end gap-3 pt-2 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="osras-btn-secondary"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="osras-btn-primary"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
