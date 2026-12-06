import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  getLiveSafetyStatus,
  getMySafetyCheckIn,
  resetSafetyCheckIns,
  submitSafetyCheckIn,
} from '../controllers/safetyController.js';

const router = express.Router();

router.post('/checkin', requireAuth, requireRole('student', 'teacher'), submitSafetyCheckIn);
router.get('/checkin/me', requireAuth, requireRole('student', 'teacher'), getMySafetyCheckIn);
router.get('/status', requireAuth, requireRole('admin'), getLiveSafetyStatus);
router.post('/reset', requireAuth, requireRole('admin'), resetSafetyCheckIns);

export default router;
