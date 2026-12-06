export function recordDailyActivity(user, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const yesterdayDate = new Date(`${today}T00:00:00.000Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  if (user.lastActiveDate === today) {
    user.streakCount = Math.max(1, Number(user.streakCount) || 1);
  } else if (user.lastActiveDate === yesterday) {
    user.streakCount = Math.max(1, Number(user.streakCount) || 1) + 1;
  } else {
    user.streakCount = 1;
  }

  user.lastActiveDate = today;
  return user;
}
