import Question from '../models/Question.js';
import User from '../models/User.js';
import { recordDailyActivity } from '../utils/dailyStreak.js';

const DRILL_ANSWER_KEYS = {
  'fire-drill': {
    category: 'Fire Safety',
    answers: [1, 1, 0, 1, 1],
  },
  'earthquake-drill': {
    category: 'Earthquake Safety',
    answers: [1, 0, 0, 0, 1],
  },
};

const GO_BAG_ITEMS = {
  flashlight: { weight: 0.4, essential: true },
  'first-aid': { weight: 0.6, essential: true },
  water: { weight: 1.5, essential: true },
  whistle: { weight: 0.1, essential: true },
  'power-bank': { weight: 0.4, essential: true },
  'id-pouch': { weight: 0.2, essential: true },
  masks: { weight: 0.2, essential: true },
  rations: { weight: 0.8, essential: true },
  laptop: { weight: 3.2, essential: false },
  candles: { weight: 0.5, essential: false },
  perfume: { weight: 1.2, essential: false },
  console: { weight: 2.0, essential: false },
};

const GO_BAG_SCENARIOS = {
  earthquake: ['flashlight', 'first-aid', 'water', 'whistle'],
  flood: ['id-pouch', 'whistle', 'rations'],
  blackout: ['flashlight', 'masks', 'power-bank'],
};

// 1. Category ke hisaab se questions fetch karna
export const getQuestionsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const filter = category && category !== 'All' ? { category } : {};

    // .select('-correctAnswerIndex') se right answer hide rahega
    const questions = await Question.find(filter).select('-correctAnswerIndex');

    res.status(200).json({
      success: true,
      count: questions.length,
      data: questions,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Quiz answers verify karna aur user stats update karna
export const submitQuiz = async (req, res) => {
  try {
    const { category, answers } = req.body;
    // Expected format: answers = [{ questionId: "...", selectedOptionIndex: 1 }, ...]
    const userId = req.user?.id || req.user?._id;

    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No answers provided',
      });
    }

    const questionIds = answers.map((a) => a.questionId);
    const questions = await Question.find({ _id: { $in: questionIds } });

    let score = 0;
    const review = [];

    questions.forEach((q) => {
      const userAnswerObj = answers.find((a) => a.questionId === q._id.toString());
      const selectedIndex = userAnswerObj ? userAnswerObj.selectedOptionIndex : null;
      const isCorrect = selectedIndex === q.correctAnswerIndex;

      if (isCorrect) score += 1;

      review.push({
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        selectedOptionIndex: selectedIndex,
        correctAnswerIndex: q.correctAnswerIndex,
        isCorrect,
        explanation: q.explanation,
      });
    });

    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    // Points rule: Har correct answer par 10 points
    const earnedPoints = score * 10;

    // User document update
    const user = await User.findById(userId);
    if (user) {
      user.totalScore = (user.totalScore || 0) + earnedPoints;
      user.quizzesCompleted = (user.quizzesCompleted || 0) + 1;
      user.quizHistory.push({
        category: category || 'Phishing',
        score,
        totalQuestions,
        percentage,
      });
      recordDailyActivity(user);
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: 'Quiz evaluated successfully',
      score,
      totalQuestions,
      percentage,
      earnedPoints,
      totalScore: user ? user.totalScore : 0,
      quizzesCompleted: user ? user.quizzesCompleted : 0,
      streakCount: user ? user.streakCount : 1,
      lastActiveDate: user ? user.lastActiveDate : '',
      review,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const submitDrillResult = async (req, res) => {
  try {
    const drill = DRILL_ANSWER_KEYS[req.body?.drillId];
    const selectedOptions = req.body?.selectedOptions;
    if (
      !drill
      || !Array.isArray(selectedOptions)
      || selectedOptions.length !== drill.answers.length
      || selectedOptions.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 1)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid drill result' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const safeCount = selectedOptions.reduce(
      (count, selected, index) => count + (selected === drill.answers[index] ? 1 : 0),
      0
    );
    const totalQuestions = drill.answers.length;
    const mistakeCount = totalQuestions - safeCount;
    const netPoints = (safeCount * 5) - (mistakeCount * 10);
    const percentage = Math.round((safeCount / totalQuestions) * 100);

    user.totalScore = Math.max(0, (user.totalScore || 0) + netPoints);
    user.quizzesCompleted = (user.quizzesCompleted || 0) + 1;
    user.quizHistory.push({ category: drill.category, score: safeCount, totalQuestions, percentage });
    recordDailyActivity(user);
    await user.save();

    res.json({
      success: true,
      safeCount,
      mistakeCount,
      netPoints,
      percentage,
      totalScore: user.totalScore,
      quizzesCompleted: user.quizzesCompleted,
      streakCount: user.streakCount,
      lastActiveDate: user.lastActiveDate,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const submitGoBagResult = async (req, res) => {
  try {
    const { packedItemIds, scenarioId = null, timeRemaining = 0, explosionPenalty = false } = req.body;
    if (
      !Array.isArray(packedItemIds)
      || packedItemIds.length > Object.keys(GO_BAG_ITEMS).length
      || packedItemIds.some((id) => typeof id !== 'string' || !GO_BAG_ITEMS[id])
      || new Set(packedItemIds).size !== packedItemIds.length
      || (scenarioId !== null && !Object.hasOwn(GO_BAG_SCENARIOS, scenarioId))
      || !Number.isInteger(timeRemaining)
      || timeRemaining < 0
      || timeRemaining > 45
      || typeof explosionPenalty !== 'boolean'
    ) {
      return res.status(400).json({ success: false, message: 'Invalid go-bag items' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const packedItems = packedItemIds.map((id) => ({ id, ...GO_BAG_ITEMS[id] }));
    const essentialCount = packedItems.filter((item) => item.essential).length;
    const hazardCount = packedItems.length - essentialCount;
    const totalWeight = Math.round(packedItems.reduce((sum, item) => sum + item.weight, 0) * 10) / 10;
    const overweight = totalWeight > 5;
    const triggeredExplosion = scenarioId === 'earthquake'
      && (explosionPenalty || packedItemIds.includes('candles'));
    const timeBonus = Math.floor(timeRemaining / 5);
    const priorityItems = scenarioId ? GO_BAG_SCENARIOS[scenarioId] : [];
    const priorityCount = packedItemIds.filter((id) => priorityItems.includes(id)).length;
    const netPoints = (essentialCount * 5)
      - (hazardCount * 10)
      - (overweight ? 10 : 0)
      - (triggeredExplosion ? 10 : 0)
      + timeBonus;
    const stars = essentialCount >= 5 && hazardCount === 0 && !overweight
      ? essentialCount >= 6 && priorityCount >= 2 && timeRemaining >= 10 ? 3 : 2
      : 1;

    user.totalScore = Math.max(0, (Number(user.totalScore) || 0) + netPoints);
    await user.save();

    return res.json({
      success: true,
      essentialCount,
      hazardCount,
      totalWeight,
      overweight,
      scenarioId,
      timeRemaining,
      timeBonus,
      triggeredExplosion,
      priorityCount,
      stars,
      netPoints,
      totalScore: user.totalScore,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};