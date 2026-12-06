import User from '../models/User.js';

function getBadgeRank(totalScore) {
  if (totalScore >= 150) return 'Campus Warden';
  if (totalScore >= 50) return 'Emergency Ready';
  return 'Trainee Scout';
}

function toLeaderboardEntry(user) {
  const totalScore = Number(user.totalScore) || 0;
  return {
    id: String(user._id),
    fullName: user.fullName,
    roleField: user.roleField || '',
    totalScore,
    quizzesCompleted: Number(user.quizzesCompleted) || 0,
    streakCount: Math.max(1, Number(user.streakCount) || 1),
    badgeRank: getBadgeRank(totalScore),
  };
}

export async function getLeaderboard(req, res) {
  try {
    const users = await User.find({ role: 'student' })
      .select('fullName roleField totalScore quizzesCompleted streakCount')
      .lean();

    users.sort((a, b) => {
      const scoreDifference = (Number(b.totalScore) || 0) - (Number(a.totalScore) || 0);
      if (scoreDifference) return scoreDifference;
      const streakDifference = (Number(b.streakCount) || 1) - (Number(a.streakCount) || 1);
      if (streakDifference) return streakDifference;
      return String(a._id).localeCompare(String(b._id));
    });

    const rankedUsers = users.map((user, index) => ({
      ...toLeaderboardEntry(user),
      rank: index + 1,
    }));
    const currentUser = req.user.role === 'student'
      ? rankedUsers.find((user) => user.id === String(req.user.id)) || null
      : null;

    res.json({
      leaderboard: rankedUsers.slice(0, 10),
      myRank: currentUser?.rank ?? null,
      currentUser,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch leaderboard', error: error.message });
  }
}
