import { Router } from 'express';
import { pool } from '../../db/pool.js';
import { authenticate, authorize } from '../../core/authMiddleware.js';
import { getStudentsWithMarks, saveBulkResults } from '../../services/resultService.js';

const router = Router();

router.use(authenticate);

async function getRollNumberForUser(userId) {
  const [rows] = await pool.query(
    'SELECT roll_number AS rollNumber FROM students WHERE user_id = ? LIMIT 1',
    [userId]
  );
  return rows.length > 0 ? rows[0].rollNumber : null;
}

router.get('/', async (req, res, next) => {
  try {
    const semesterId = Number(req.query.semesterId || 1);
    const deptId = req.query.deptId ? Number(req.query.deptId) : null;
    const students = await getStudentsWithMarks(semesterId, deptId);

    if (req.user.role === 'STUDENT') {
      const ownRoll = await getRollNumberForUser(req.user.sub);
      const ownRecords = ownRoll
        ? students.filter((s) => s.rollNumber.toLowerCase() === ownRoll.toLowerCase())
        : [];
      return res.json({ students: ownRecords, count: ownRecords.length });
    }

    return res.json({ students, count: students.length });
  } catch (err) {
    return next(err);
  }
});

router.get('/:rollNumber', async (req, res, next) => {
  try {
    const semesterId = Number(req.query.semesterId || 1);
    const deptId = req.query.deptId ? Number(req.query.deptId) : null;
    if (req.user.role === 'STUDENT') {
      const ownRoll = await getRollNumberForUser(req.user.sub);
      if (!ownRoll || ownRoll.toLowerCase() !== req.params.rollNumber.toLowerCase()) {
        return res.status(403).json({ detail: 'You can only access your own result record' });
      }
    }

    const students = await getStudentsWithMarks(semesterId, deptId);
    const student = students.find(
      (s) => s.rollNumber.toLowerCase() === req.params.rollNumber.toLowerCase()
    );
    if (!student) {
      return res.status(404).json({ detail: 'Student not found' });
    }
    return res.json({ student });
  } catch (err) {
    return next(err);
  }
});

router.post('/bulk', authorize('ADMIN', 'HOD', 'FACULTY'), async (req, res, next) => {
  try {
    const { students, semesterId = 1, deptId = 1, fileName = 'upload.csv' } = req.body || {};
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ detail: 'Non-empty students array is required' });
    }

    const result = await saveBulkResults(
      students,
      Number(semesterId),
      req.user.sub,
      fileName,
      Number(deptId)
    );
    const updatedStudents = await getStudentsWithMarks(Number(semesterId), Number(deptId));
    return res.status(201).json({
      message: `Saved ${result.processed} student record(s)`,
      students: updatedStudents,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
