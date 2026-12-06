import { pool } from '../db/pool.js';

export function computeGrade(marks) {
  if (marks >= 90) return { grade: 'O', gradePoint: 10, passed: true };
  if (marks >= 80) return { grade: 'A+', gradePoint: 9, passed: true };
  if (marks >= 70) return { grade: 'A', gradePoint: 8, passed: true };
  if (marks >= 60) return { grade: 'B+', gradePoint: 7, passed: true };
  if (marks >= 50) return { grade: 'B', gradePoint: 6, passed: true };
  if (marks >= 40) return { grade: 'P', gradePoint: 5, passed: true };
  return { grade: 'F', gradePoint: 0, passed: false };
}

export async function getStudentsWithMarks(semesterId = 1, deptId = null) {
  const studentParams = [semesterId, semesterId];
  let courseDeptFilter = '';
  if (deptId) {
    courseDeptFilter = 'AND c.dept_id = ?';
    studentParams.push(deptId);
  }

  const [students] = await pool.query(
    `SELECT s.id, s.roll_number AS rollNumber, s.full_name AS name, s.dept_id AS deptId,
            rs.sgpa, rs.cgpa, rs.total_backlogs AS totalBacklogs, rs.result_status AS resultStatus
     FROM students s
     INNER JOIN result_semesters rs
       ON rs.student_id = s.id AND rs.semester_id = ?
     WHERE EXISTS (
       SELECT 1
       FROM student_marks sm
       INNER JOIN courses c ON c.id = sm.course_id
       WHERE sm.student_id = s.id
         AND sm.semester_id = ?
         ${courseDeptFilter}
     )
     ORDER BY s.roll_number ASC`,
    studentParams
  );

  const [prevRows] = await pool.query(
    `SELECT rs.student_id AS studentId, rs.sgpa
     FROM result_semesters rs
     INNER JOIN semesters sem ON sem.id = rs.semester_id
     WHERE sem.semester_num = (
       SELECT semester_num - 1 FROM semesters WHERE id = ? LIMIT 1
     )`,
    [semesterId]
  );
  const prevSgpaByStudent = new Map(
    prevRows.map((r) => [r.studentId, Number(r.sgpa)])
  );

  const marksParams = [semesterId];
  if (deptId) {
    marksParams.push(deptId);
  }

  const [marksRows] = await pool.query(
    `SELECT sm.student_id AS studentId, c.course_code AS courseCode, c.course_name AS subjectName,
            c.credits, (c.max_internal_marks + c.max_external_marks) AS maxMarks,
            sm.total_marks AS marks, sm.grade_letter AS grade, sm.grade_point AS gradePoint, sm.status
     FROM student_marks sm
     INNER JOIN courses c ON c.id = sm.course_id
     WHERE sm.semester_id = ?
       ${courseDeptFilter}
     ORDER BY c.id ASC`,
    marksParams
  );

  const marksByStudent = new Map();
  for (const row of marksRows) {
    if (!marksByStudent.has(row.studentId)) {
      marksByStudent.set(row.studentId, []);
    }
    marksByStudent.get(row.studentId).push({
      courseCode: row.courseCode,
      subjectName: row.subjectName,
      credits: Number(row.credits),
      marks: Number(row.marks),
      maxMarks: Number(row.maxMarks),
      grade: row.grade,
      gradePoint: Number(row.gradePoint),
      passed: row.status === 'PASS',
      examStatus: row.status,
    });
  }

  const enriched = students.map((st) => {
    const subjects = marksByStudent.get(st.id) || [];
    const totalMarks = subjects.reduce((sum, s) => sum + s.marks, 0);
    const maxTotalMarks = subjects.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage =
      maxTotalMarks > 0 ? Number(((totalMarks / maxTotalMarks) * 100).toFixed(2)) : 0;
    const failedSubjectsCount = subjects.filter((s) => !s.passed).length;

    const sgpa = st.sgpa !== null ? Number(st.sgpa) : 0;
    const cgpa = st.cgpa !== null ? Number(st.cgpa) : sgpa;
    const previousSgpa = prevSgpaByStudent.get(st.id) ?? null;

    const atRiskReasons = [];
    if (subjects.length > 0 && cgpa < 6.0) {
      atRiskReasons.push(`CGPA ${cgpa.toFixed(2)} < 6.0`);
    }
    if (failedSubjectsCount > 2) {
      atRiskReasons.push(`${failedSubjectsCount} active backlogs (> 2)`);
    }
    if (previousSgpa !== null && previousSgpa - sgpa > 1.5) {
      atRiskReasons.push(`SGPA dropped by ${(previousSgpa - sgpa).toFixed(2)} pts`);
    }

    return {
      rollNumber: st.rollNumber,
      name: st.name,
      subjects,
      totalMarks,
      maxTotalMarks,
      percentage,
      sgpa,
      cgpa,
      previousSgpa,
      status: failedSubjectsCount === 0 ? 'PASS' : 'FAIL',
      failedSubjectsCount,
      isAtRisk: atRiskReasons.length > 0,
      atRiskReasons,
    };
  });

  enriched.sort((a, b) => b.totalMarks - a.totalMarks);
  enriched.forEach((st, idx) => {
    st.rank = idx + 1;
  });

  return enriched;
}

export async function saveBulkResults(
  records,
  semesterId = 1,
  uploadedBy = null,
  fileName = 'upload.csv',
  deptId = 1
) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [semInfo] = await conn.query(
      'SELECT semester_num AS semesterNum FROM semesters WHERE id = ? LIMIT 1',
      [semesterId]
    );
    const semesterNum = semInfo.length > 0 ? Number(semInfo[0].semesterNum) : 7;

    let successCount = 0;
    for (const student of records) {
      const [existingStudents] = await conn.query(
        'SELECT id FROM students WHERE roll_number = ?',
        [student.rollNumber]
      );

      let studentId;
      if (existingStudents.length > 0) {
        studentId = existingStudents[0].id;
        await conn.query(
          'UPDATE students SET full_name = ?, current_semester = GREATEST(current_semester, ?) WHERE id = ?',
          [student.name, semesterNum, studentId]
        );
      } else {
        const [inserted] = await conn.query(
          'INSERT INTO students (dept_id, batch_id, roll_number, full_name, current_semester) VALUES (?, 1, ?, ?, ?)',
          [deptId, student.rollNumber, student.name, semesterNum]
        );
        studentId = inserted.insertId;
      }

      let weightedPoints = 0;
      let totalCredits = 0;
      let earnedCredits = 0;
      let backlogs = 0;

      for (const sub of student.subjects) {
        const courseCode = sub.courseCode ? String(sub.courseCode).trim() : null;
        const [existingCourses] = courseCode
          ? await conn.query(
              'SELECT id, credits FROM courses WHERE dept_id = ? AND semester_num = ? AND (course_code = ? OR course_name = ?) LIMIT 1',
              [deptId, semesterNum, courseCode, sub.subjectName]
            )
          : await conn.query(
              'SELECT id, credits FROM courses WHERE dept_id = ? AND semester_num = ? AND course_name = ? LIMIT 1',
              [deptId, semesterNum, sub.subjectName]
            );

        let courseId;
        let credits = Number(sub.credits || 3);
        if (existingCourses.length > 0) {
          courseId = existingCourses[0].id;
          credits = Number(sub.credits || existingCourses[0].credits);
        } else {
          const slug =
            sub.subjectName
              .replace(/[^A-Za-z0-9]/g, '')
              .slice(0, 8)
              .toUpperCase() || 'SUB';
          const candidateCode =
            courseCode || `D${deptId}S${semesterNum}_${slug}_${Date.now() % 1000}`;
          const [codeInUse] = await conn.query(
            'SELECT id FROM courses WHERE course_code = ? LIMIT 1',
            [candidateCode]
          );
          const finalCode =
            codeInUse.length > 0
              ? `D${deptId}S${semesterNum}_${candidateCode}`.slice(0, 30)
              : candidateCode.slice(0, 30);

          const [insertedCourse] = await conn.query(
            'INSERT INTO courses (dept_id, course_code, course_name, semester_num, credits) VALUES (?, ?, ?, ?, ?)',
            [deptId, finalCode, sub.subjectName, semesterNum, credits]
          );
          courseId = insertedCourse.insertId;
        }

        const computed = computeGrade(sub.marks);
        const grade = sub.grade || computed.grade;
        const gradePoint = sub.gradePoint !== undefined ? Number(sub.gradePoint) : computed.gradePoint;
        const status = sub.examStatus || (computed.passed ? 'PASS' : 'FAIL');
        const passed = status === 'PASS';
        const internalMarks = Number(sub.internalMarks ?? 0);
        const externalMarks = Number(sub.externalMarks ?? sub.marks);

        weightedPoints += credits * gradePoint;
        totalCredits += credits;
        if (passed) earnedCredits += credits;
        else backlogs += 1;

        await conn.query(
          `INSERT INTO student_marks
            (student_id, course_id, semester_id, internal_marks, external_marks, total_marks, grade_letter, grade_point, attempt_number, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
           ON DUPLICATE KEY UPDATE
            internal_marks = VALUES(internal_marks),
            external_marks = VALUES(external_marks),
            total_marks = VALUES(total_marks),
            grade_letter = VALUES(grade_letter),
            grade_point = VALUES(grade_point),
            status = VALUES(status)`,
          [studentId, courseId, semesterId, internalMarks, externalMarks, sub.marks, grade, gradePoint, status]
        );
      }

      const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
      await conn.query(
        `INSERT INTO result_semesters
          (student_id, semester_id, sgpa, cgpa, total_credits_earned, total_backlogs, result_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          sgpa = VALUES(sgpa),
          total_credits_earned = VALUES(total_credits_earned),
          total_backlogs = VALUES(total_backlogs),
          result_status = VALUES(result_status)`,
        [studentId, semesterId, sgpa, sgpa, earnedCredits, backlogs, backlogs === 0 ? 'CLEARED' : 'BACKLOG']
      );

      // Recompute cumulative CGPA across all semesters for this student
      const [semRows] = await conn.query(
        'SELECT sgpa, total_credits_earned FROM result_semesters WHERE student_id = ?',
        [studentId]
      );
      let cumCredits = 0;
      let cumWeighted = 0;
      for (const r of semRows) {
        const c = Number(r.total_credits_earned) || 0;
        cumCredits += c;
        cumWeighted += c * Number(r.sgpa);
      }
      const cgpa =
        cumCredits > 0
          ? Number((cumWeighted / cumCredits).toFixed(2))
          : semRows.length > 0
          ? Number(
              (
                semRows.reduce((acc, r) => acc + Number(r.sgpa), 0) / semRows.length
              ).toFixed(2)
            )
          : sgpa;

      await conn.query(
        'UPDATE result_semesters SET cgpa = ? WHERE student_id = ? AND semester_id = ?',
        [cgpa, studentId, semesterId]
      );

      successCount += 1;
    }

    await conn.query(
      'INSERT INTO upload_logs (uploaded_by, file_name, records_parsed, success_count, error_count) VALUES (?, ?, ?, ?, 0)',
      [uploadedBy, fileName, records.length, successCount]
    );

    await conn.commit();
    return { processed: successCount };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
