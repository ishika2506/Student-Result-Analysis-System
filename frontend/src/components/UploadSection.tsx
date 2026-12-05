import React, { useRef, useState } from 'react';
import { StudentResult } from '../types';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Database,
  Trash2,
  Play,
  Info,
  FileSpreadsheet,
  Columns,
  Users,
} from 'lucide-react';

interface UploadSectionProps {
  onDataParsed: (students: StudentResult[]) => void;
  onSwitchToOverview: () => void;
}

interface ValidationResult {
  students: StudentResult[];
  subjectHeaders: string[];
  columnCount: number;
  errors: string[];
  warnings: string[];
}

const SAMPLE_CSV_TEMPLATE = `RollNo,Name,CloudComputing,MachineLearning,CyberSecurity,SoftwareEngg,WebTechLab
101,Aarav Sharma,92,88,95,84,96
102,Bhavna Patel,78,82,70,75,88
103,Chirag Verma,32,28,55,45,60
104,Divya Nair,94,91,89,95,98
105,Eshan Khan,65,72,68,70,75
106,Farhan Ali,42,50,48,55,62
107,Gauri Deshmukh,85,88,90,82,91
108,Harsh Mehta,35,62,58,48,70
109,Isha Singhania,74,80,78,82,85
110,Jayesh Rathore,88,85,91,89,94`;

function analyzeAndParseCsv(content: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rawLines = content.replace(/\r\n/g, '\n').trim().split('\n');

  if (!content.trim() || rawLines.length < 2) {
    return {
      students: [],
      subjectHeaders: [],
      columnCount: 0,
      errors: ['The CSV must contain at least a header row and 1 student record.'],
      warnings: [],
    };
  }

  const headers = rawLines[0].split(',').map((h) => h.trim());
  const subjectNames = headers.slice(2);

  if (headers.length < 3 || subjectNames.some((h) => h.length === 0)) {
    errors.push(
      'Header row must include RollNo, Name, and at least one named subject column.'
    );
  }

  const parsedStudents: StudentResult[] = [];
  const seenRolls = new Set<string>();

  for (let i = 1; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) {
      warnings.push(`Row ${i + 1}: Empty line skipped.`);
      continue;
    }

    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 3) {
      errors.push(`Row ${i + 1}: Expected at least 3 columns (RollNo, Name, Marks).`);
      continue;
    }

    const rollNumber = parts[0];
    const name = parts[1];

    if (!rollNumber || !name) {
      errors.push(`Row ${i + 1}: Roll number and student name are required.`);
      continue;
    }

    if (seenRolls.has(rollNumber.toLowerCase())) {
      warnings.push(`Row ${i + 1}: Duplicate roll number "${rollNumber}" detected.`);
    }
    seenRolls.add(rollNumber.toLowerCase());

    const rawMarks = parts.slice(2);
    if (rawMarks.length !== subjectNames.length) {
      warnings.push(
        `Row ${i + 1} (${rollNumber}): Found ${rawMarks.length} mark values for ${subjectNames.length} subject columns.`
      );
    }

    const marks = rawMarks.map((m, idx) => {
      const num = parseFloat(m);
      const colLabel = subjectNames[idx] || `Subject ${idx + 1}`;
      if (isNaN(num)) {
        errors.push(`Row ${i + 1} (${rollNumber}): "${m}" in ${colLabel} is not numeric.`);
        return 0;
      }
      if (num < 0 || num > 100) {
        errors.push(
          `Row ${i + 1} (${rollNumber}): Mark ${num} in ${colLabel} is outside valid 0–100 range.`
        );
      }
      return num;
    });

    const subjects = marks.map((m, idx) => {
      const passed = m >= 40;
      let grade = 'F';
      if (m >= 90) grade = 'O';
      else if (m >= 80) grade = 'A+';
      else if (m >= 70) grade = 'A';
      else if (m >= 60) grade = 'B+';
      else if (m >= 50) grade = 'B';
      else if (m >= 40) grade = 'P';

      return {
        subjectName: subjectNames[idx] || `Subject ${idx + 1}`,
        marks: m,
        maxMarks: 100,
        grade,
        passed,
      };
    });

    const totalMarks = marks.reduce((acc, curr) => acc + curr, 0);
    const maxTotalMarks = subjects.length * 100;
    const percentage = parseFloat(((totalMarks / maxTotalMarks) * 100).toFixed(2));
    const failedSubjectsCount = subjects.filter((s) => !s.passed).length;
    const status = failedSubjectsCount === 0 ? 'PASS' : 'FAIL';
    const sgpa = parseFloat((percentage / 9.5).toFixed(2));

    parsedStudents.push({
      rollNumber,
      name,
      subjects,
      totalMarks,
      maxTotalMarks,
      percentage,
      sgpa,
      status,
      failedSubjectsCount,
    });
  }

  parsedStudents.sort((a, b) => b.totalMarks - a.totalMarks);
  parsedStudents.forEach((st, idx) => {
    st.rank = idx + 1;
  });

  if (parsedStudents.length === 0 && errors.length === 0) {
    errors.push('Could not parse any valid student rows.');
  }

  const backlogStudentsCount = parsedStudents.filter((s) => s.status === 'FAIL').length;
  if (backlogStudentsCount > 0) {
    warnings.push(
      `${backlogStudentsCount} student(s) scored below 40 in one or more subjects and will be flagged as BACKLOG.`
    );
  }

  return {
    students: parsedStudents,
    subjectHeaders: subjectNames,
    columnCount: headers.length,
    errors,
    warnings,
  };
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onDataParsed,
  onSwitchToOverview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isCommitted, setIsCommitted] = useState(false);

  const runStageValidation = (text: string, sourceName: string) => {
    setFileName(sourceName);
    setCsvText(text);
    setIsCommitted(false);
    const result = analyzeAndParseCsv(text);
    setValidation(result);
  };

  const handleSelectedFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setFileName(file.name);
      setIsCommitted(false);
      setValidation({
        students: [],
        subjectHeaders: [],
        columnCount: 0,
        errors: [
          `Unsupported file "${file.name}". Only .csv (Comma-Separated Values) files are supported.`,
        ],
        warnings: [],
      });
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

  const handleLoadSample = () => {
    runStageValidation(SAMPLE_CSV_TEMPLATE, 'sample_7th_sem_roster.csv');
  };

  const handleClearFile = () => {
    setFileName(null);
    setCsvText('');
    setValidation(null);
    setIsCommitted(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleValidatePastedText = () => {
    runStageValidation(csvText, fileName ?? 'pasted_marks_roster.csv');
  };

  const handleProcessResults = () => {
    if (!validation || validation.errors.length > 0 || validation.students.length === 0) {
      return;
    }
    onDataParsed(validation.students);
    setIsCommitted(true);
  };

  const canProcess =
    Boolean(validation) &&
    (validation?.errors.length ?? 0) === 0 &&
    (validation?.students.length ?? 0) > 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* SECTION 1: PAGE HEADER */}
      <section className="osras-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="osras-page-title">Upload Examination Results</h2>
          <p className="text-sm text-ink-muted mt-1">
            Import, validate and process student examination records.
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
              Supported format: <span className="font-semibold text-ink">CSV (.csv)</span> UTF-8 comma-separated files
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <label className="cursor-pointer osras-btn-primary">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Browse Files</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileInputChange}
                />
              </label>

              <button
                type="button"
                onClick={handleLoadSample}
                className="osras-btn-secondary"
              >
                <Database className="w-4 h-4 text-ink-muted" />
                <span>Load Sample Data</span>
              </button>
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
                  <strong>Numeric Scores Only:</strong> All subject marks must be numeric values.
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
                      ? `Processed ${validation.students.length} student records into Class Overview.`
                      : `Ready to process ${validation.students.length} valid student records across ${validation.subjectHeaders.length} subjects.`}
                  </p>
                  <p className="osras-caption mt-0.5">
                    {isCommitted
                      ? 'Your dashboard KPIs, charts, and student ledger have been updated.'
                      : 'Review the data preview below and click "Process Results" to update the dashboard.'}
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
      <section className="osras-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleLoadSample}
            className="osras-btn-secondary"
          >
            <Database className="w-4 h-4 text-ink-muted" />
            <span>Load Sample Data</span>
          </button>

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
            disabled={!canProcess}
            className="osras-btn-primary"
          >
            <Play className="w-4 h-4" />
            <span>{isCommitted ? 'Results Processed' : 'Process Results'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
