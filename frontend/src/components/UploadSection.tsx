import React, { useEffect, useRef, useState } from 'react';
import { DepartmentOption, SemesterOption, StudentResult } from '../types';
import {
  analyzeCsvText,
  analyzeExcelBuffer,
  ValidationResult,
} from '../utils/parseRoster';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Trash2,
  Play,
  Info,
  FileSpreadsheet,
  Columns,
  Users,
  Building2,
  Calendar,
  ChevronDown,
} from 'lucide-react';

interface UploadSectionProps {
  departments: DepartmentOption[];
  semesters: SemesterOption[];
  selectedDepartmentId: number;
  onChangeDepartmentId: (id: number) => void;
  selectedSemesterId: number;
  onChangeSemesterId: (id: number) => void;
  onDataParsed: (
    students: StudentResult[],
    fileName: string,
    targetSemesterId: number,
    targetDepartmentId: number
  ) => Promise<void>;
  onSwitchToOverview: () => void;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  departments,
  semesters,
  selectedDepartmentId,
  onChangeDepartmentId,
  selectedSemesterId,
  onChangeSemesterId,
  onDataParsed,
  onSwitchToOverview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isCommitted, setIsCommitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedDeptName =
    departments.find((d) => d.id === selectedDepartmentId)?.name ?? 'Selected Course';
  const selectedSemLabel =
    semesters.find((s) => s.id === selectedSemesterId)?.label ?? 'Selected Semester';

  useEffect(() => {
    setIsCommitted(false);
    setSaveError(null);
  }, [selectedDepartmentId, selectedSemesterId]);

  const runStageValidation = (text: string, sourceName: string) => {
    setFileName(sourceName);
    setCsvText(text);
    setIsCommitted(false);
    setSaveError(null);
    const result = analyzeCsvText(text);
    setValidation(result);
  };

  const handleSelectedFile = (file: File) => {
    const lower = file.name.toLowerCase();
    const isCsv = lower.endsWith('.csv');
    const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');

    if (!isCsv && !isExcel) {
      setFileName(file.name);
      setIsCommitted(false);
      setValidation({
        students: [],
        subjectHeaders: [],
        columnCount: 0,
        format: 'wide',
        errors: [
          `Unsupported file "${file.name}". Supported formats: .csv, .xlsx, .xls.`,
        ],
        warnings: [],
      });
      return;
    }

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const buffer = event.target?.result;
        if (!(buffer instanceof ArrayBuffer)) return;
        setFileName(file.name);
        setCsvText('');
        setIsCommitted(false);
        setSaveError(null);
        setValidation(analyzeExcelBuffer(buffer));
      };
      reader.onerror = () => {
        setValidation({
          students: [],
          subjectHeaders: [],
          columnCount: 0,
          format: 'wide',
          errors: [`Unable to read "${file.name}". Please verify file permissions and try again.`],
          warnings: [],
        });
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = typeof event.target?.result === 'string' ? event.target.result : '';
      runStageValidation(text, file.name);
    };
    reader.onerror = () => {
      setValidation({
        students: [],
        subjectHeaders: [],
        columnCount: 0,
        format: 'wide',
        errors: [`Unable to read "${file.name}". Please verify file permissions and try again.`],
        warnings: [],
      });
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleSelectedFile(file);
    }
  };

  const handleClearFile = () => {
    setFileName(null);
    setCsvText('');
    setValidation(null);
    setIsCommitted(false);
    setSaveError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleValidatePastedText = () => {
    runStageValidation(csvText, fileName ?? 'pasted_marks_roster.csv');
  };

  const handleProcessResults = async () => {
    if (!validation || validation.errors.length > 0 || validation.students.length === 0) {
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      await onDataParsed(
        validation.students,
        fileName ?? 'upload.csv',
        selectedSemesterId,
        selectedDepartmentId
      );
      setIsCommitted(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save results to database.');
    } finally {
      setIsSaving(false);
    }
  };

  const canProcess =
    Boolean(validation) &&
    (validation?.errors.length ?? 0) === 0 &&
    (validation?.students.length ?? 0) > 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* SECTION 1: PAGE HEADER & TARGET SCOPE */}
      <section className="osras-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="osras-page-title">Upload Examination Results</h2>
            <p className="text-sm text-ink-muted mt-1">
              Import, validate and save student examination records exclusively to the selected course and semester.
            </p>
          </div>

          <button
            type="button"
            onClick={onSwitchToOverview}
            className="osras-btn-secondary self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Class Overview</span>
          </button>
        </div>

        <div className="pt-4 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Target Course &amp; Semester
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex items-center w-full sm:w-auto">
              <Building2 className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
              <select
                aria-label="Target department or course"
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
                aria-label="Target semester"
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
        </div>
      </section>

      {/* SECTIONS 2 & 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 osras-card p-6 space-y-5">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              isDragging
                ? 'border-royal-600 bg-blue-50/60'
                : 'border-line bg-canvas hover:border-royal-600'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-royal-600 flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-6 h-6" />
            </div>

            <h3 className="osras-card-title">Drag and drop your result file here</h3>
            <p className="text-sm text-ink-muted mt-1">
              Supported formats: <span className="font-semibold text-ink">CSV (.csv)</span> and{' '}
              <span className="font-semibold text-ink">Excel (.xlsx, .xls)</span> (wide &amp; long rosters)
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <label className="cursor-pointer osras-btn-primary">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Browse Files</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={handleFileInputChange}
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <label
                htmlFor="csv-paste-input"
                className="text-sm font-semibold text-ink flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-navy-900" />
                <span>Or Paste CSV Data Directly</span>
              </label>
              <button
                type="button"
                onClick={handleValidatePastedText}
                disabled={!csvText.trim()}
                className="text-xs font-semibold text-royal-600 hover:text-royal-700 disabled:text-slate-400 self-start sm:self-auto"
              >
                Validate Pasted CSV
              </button>
            </div>

            <textarea
              id="csv-paste-input"
              rows={5}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setIsCommitted(false);
              }}
              placeholder={`RollNo,Name,CloudComputing,MachineLearning,CyberSecurity\n101,Aarav Sharma,92,88,95\n102,Bhavna Patel,78,82,70`}
              className="osras-input p-3 font-mono text-xs sm:text-sm bg-canvas"
            />
          </div>
        </section>

        <aside className="lg:col-span-4 osras-card p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-line">
              <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-royal-600 flex items-center justify-center">
                <Info className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">
                  CSV Formatting Guidelines
                </h3>
                <p className="osras-caption">Required schema rules</p>
              </div>
            </div>

            <ul className="space-y-3 text-sm text-ink">
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-royal-600 mt-1.5 shrink-0" />
                <span>
                  <strong>Column 1 — Roll Number:</strong> Required unique student identifier (e.g., <span className="font-mono text-xs">101</span>).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-royal-600 mt-1.5 shrink-0" />
                <span>
                  <strong>Column 2 — Student Name:</strong> Required full student name.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-royal-600 mt-1.5 shrink-0" />
                <span>
                  <strong>Columns 3+ — Subject Marks:</strong> Each column header represents a subject name.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                <span>
                  <strong>Numeric Scores &amp; Exam Codes:</strong> Supports 0–100 marks as well as <span className="font-mono text-xs">AB</span>, <span className="font-mono text-xs">MP</span>, <span className="font-mono text-xs">WH</span>, and <span className="font-mono text-xs">RA</span>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-navy-900 mt-1.5 shrink-0" />
                <span>
                  <strong>Valid Range (0–100):</strong> Minimum passing mark per subject is <span className="font-semibold">40</span>.
                </span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-lg bg-canvas border border-line">
            <p className="text-xs font-semibold text-ink mb-1.5">
              Example Header &amp; Row
            </p>
            <code className="block font-mono text-xs text-ink-muted break-all leading-relaxed">
              RollNo,Name,Cloud,ML,Security
              <br />
              101,Aarav Sharma,92,88,95
            </code>
          </div>
        </aside>
      </div>

      {/* SECTIONS 4 & 5 */}
      {validation && (
        <div className="space-y-6">
          <section className="osras-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-line">
              <h3 className="osras-card-title text-navy-900">Validation Summary</h3>
              {validation.errors.length > 0 ? (
                <span className="osras-badge-fail gap-1.5 self-start sm:self-auto">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Validation Failed ({validation.errors.length} Error{validation.errors.length > 1 ? 's' : ''})
                </span>
              ) : validation.warnings.length > 0 ? (
                <span className="osras-badge-warn gap-1.5 self-start sm:self-auto">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Validated with Warnings
                </span>
              ) : (
                <span className="osras-badge-pass gap-1.5 self-start sm:self-auto">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Passed Validation
                </span>
              )}
            </div>

            {validation.errors.length === 0 && validation.students.length > 0 && (
              <div className="p-4 rounded-lg bg-green-50 border border-green-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <div className="text-sm text-ink">
                  <p className="font-semibold">
                    {isCommitted
                      ? `Saved ${validation.students.length} student records to ${selectedDeptName} — ${selectedSemLabel}.`
                      : `Ready to save ${validation.students.length} valid student records across ${validation.subjectHeaders.length} subjects to ${selectedDeptName} — ${selectedSemLabel}.`}
                  </p>
                  <p className="osras-caption mt-0.5">
                    {isCommitted
                      ? 'Only this course and semester will display these uploaded records.'
                      : 'Review the data preview below and click "Process Results" to save to the database.'}
                  </p>
                </div>
              </div>
            )}

            {validation.errors.length > 0 && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-danger">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>Errors Found ({validation.errors.length})</span>
                </div>
                <ul className="list-disc pl-7 space-y-1 text-xs sm:text-sm text-danger">
                  {validation.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {validation.warnings.length > 0 && (
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-warning">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>Warnings ({validation.warnings.length})</span>
                </div>
                <ul className="list-disc pl-7 space-y-1 text-xs sm:text-sm text-warning">
                  {validation.warnings.map((warn, idx) => (
                    <li key={idx}>{warn}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="osras-card overflow-hidden">
            <div className="p-6 border-b border-line space-y-4">
              <div>
                <h3 className="osras-card-title text-navy-900">Data Preview</h3>
                <p className="osras-caption mt-0.5">
                  Inspect staged student records before applying them to the dashboard.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg bg-canvas border border-line flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-royal-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="osras-caption">File Name</p>
                    <p className="text-sm font-semibold text-ink truncate">
                      {fileName ?? 'Untitled CSV'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-canvas border border-line flex items-center gap-3">
                  <Users className="w-5 h-5 text-success shrink-0" />
                  <div>
                    <p className="osras-caption">Number of Records</p>
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {validation.students.length} Students
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-canvas border border-line flex items-center gap-3">
                  <Columns className="w-5 h-5 text-navy-900 shrink-0" />
                  <div>
                    <p className="osras-caption">Number of Columns</p>
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {validation.columnCount} Columns ({validation.subjectHeaders.length} Subjects)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {validation.students.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="osras-th">Roll No</th>
                      <th className="osras-th">Student Name</th>
                      {validation.subjectHeaders.map((subj, idx) => (
                        <th key={`${subj}-${idx}`} className="osras-th text-right tabular-nums">
                          {subj}
                        </th>
                      ))}
                      <th className="osras-th text-right tabular-nums">Total</th>
                      <th className="osras-th text-right tabular-nums">Percentage</th>
                      <th className="osras-th text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {validation.students.map((st) => (
                      <tr key={st.rollNumber} className="hover:bg-canvas">
                        <td className="osras-td font-mono text-ink-muted">{st.rollNumber}</td>
                        <td className="osras-td font-medium">{st.name}</td>
                        {st.subjects.map((sub, idx) => (
                          <td
                            key={`${st.rollNumber}-${idx}`}
                            className={`osras-td text-right tabular-nums font-medium ${
                              sub.passed ? 'text-ink' : 'text-danger font-bold'
                            }`}
                          >
                            {sub.marks}
                          </td>
                        ))}
                        <td className="osras-td text-right tabular-nums font-semibold">
                          {st.totalMarks} / {st.maxTotalMarks}
                        </td>
                        <td className="osras-td text-right tabular-nums font-semibold text-royal-600">
                          {st.percentage}%
                        </td>
                        <td className="osras-td text-center">
                          {st.status === 'PASS' ? (
                            <span className="osras-badge-pass">PASS</span>
                          ) : (
                            <span className="osras-badge-fail">BACKLOG</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SECTION 6: ACTIONS */}
      {saveError && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-danger flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <section className="osras-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleClearFile}
            disabled={!fileName && !csvText && !validation}
            className="osras-btn-secondary hover:border-red-300 hover:text-danger"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear File</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSwitchToOverview}
            className="osras-btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Class Overview</span>
          </button>

          <button
            type="button"
            onClick={handleProcessResults}
            disabled={!canProcess || isSaving}
            className="osras-btn-primary"
          >
            <Play className="w-4 h-4" />
            <span>
              {isSaving ? 'Saving to Database...' : isCommitted ? 'Results Saved' : 'Process Results'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};
