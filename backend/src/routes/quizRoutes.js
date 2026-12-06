import express from 'express';
import { getQuestionsByCategory, submitDrillResult, submitGoBagResult, submitQuiz } from '../controllers/quizController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();


router.get('/category/:category', getQuestionsByCategory);


router.post('/submit', requireAuth, submitQuiz);
router.post('/drill-result', requireAuth, submitDrillResult);
router.post('/go-bag-result', requireAuth, requireRole('student'), submitGoBagResult);

export default router;