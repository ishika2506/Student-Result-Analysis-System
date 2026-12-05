import { Router } from 'express';
import { pool, testDbConnection } from '../../db/pool.js';
import authRoutes from './auth.js';
import studentRoutes from './students.js';
import analyticsRoutes from './analytics.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await testDbConnection();
    return res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    return res.status(503).json({ status: 'error', database: 'disconnected', detail: err.message });
  }
});

router.get('/meta', async (_req, res, next) => {
  try {
    const [departments] = await pool.query(
      'SELECT id, code, name FROM departments ORDER BY id ASC'
    );
    const [semesters] = await pool.query(
      'SELECT id, semester_num AS semesterNum, label, academic_year AS academicYear FROM semesters ORDER BY id ASC'
    );
    return res.json({ departments, semesters });
  } catch (err) {
    return next(err);
  }
});

router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
