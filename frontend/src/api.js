const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
const rawApiUrl = import.meta.env.VITE_API_URL || (
  isLocalhost
    ? 'http://localhost:5000/api'
    : 'https://satark-rahein.onrender.com/api'
);
const normalizedApiUrl = rawApiUrl.replace(/\/+$/, '');
export const API_BASE_URL = normalizedApiUrl.endsWith('/api')
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;

async function request(path, options = {}) {
  const token = localStorage.getItem('sr_token') || localStorage.getItem('token');
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || 'Something went wrong');
    error.status = res.status;
    throw error;
  }
  return data;
}

export function registerUser(payload) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
}

export function loginUser(payload) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
}

export function fetchQuizByCategory(category) {
  const encodedCategory = encodeURIComponent(category);
  return request(`/quiz/category/${encodedCategory}`, { method: 'GET' });
}

export function submitQuizAnswers(payload) {
  return request('/quiz/submit', { method: 'POST', body: JSON.stringify(payload) });
}
export function getCurrentUser() {
  return request('/auth/me', { method: 'GET' });
}
export function sendChatMessage(message) {
  return request('/chat/message', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}
export function getAdminStats() {
  return request('/admin/stats');
}

export function getAdminUsers() {
  return request('/admin/users');
}

export function fetchAllStudents() {
  return request('/admin/students', { method: 'GET' });
}

export function sendCampusBroadcast(data) {
  return request('/admin/broadcast', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function createNewQuestion(data) {
  return request('/admin/questions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getActiveBroadcast() {
  return request('/admin/stats');
}

export function submitSafetyCheckIn(payload) {
  return request('/safety/checkin', { method: 'POST', body: JSON.stringify(payload) });
}

export function getMySafetyCheckIn() {
  return request('/safety/checkin/me');
}

export function getLiveSafetyStatus() {
  return request('/safety/status');
}

export function resetSafetyCheckIns() {
  return request('/safety/reset', { method: 'POST', body: JSON.stringify({}) });
}

function getLocalLeaderboardFallback() {
  const samples = [
    { id: 'sample-aarav', fullName: 'Aarav Sharma', roleField: 'STU-1024 / 10-A', totalScore: 245, quizzesCompleted: 18, streakCount: 12 },
    { id: 'sample-ananya', fullName: 'Ananya Verma', roleField: 'STU-1087 / 10-B', totalScore: 190, quizzesCompleted: 14, streakCount: 8 },
    { id: 'sample-rohan', fullName: 'Rohan Singh', roleField: 'STU-1142 / 11-A', totalScore: 155, quizzesCompleted: 12, streakCount: 5 },
    { id: 'sample-meera', fullName: 'Meera Patel', roleField: 'STU-1206 / 11-B', totalScore: 120, quizzesCompleted: 10, streakCount: 3 },
    { id: 'sample-kabir', fullName: 'Kabir Das', roleField: 'STU-1273 / 12-A', totalScore: 85, quizzesCompleted: 8, streakCount: 2 },
  ];

  let currentUser = null;
  try {
    const savedUser = JSON.parse(localStorage.getItem('sr_user') || 'null');
    if (savedUser?.role === 'student') {
      const totalScore = Number(savedUser.totalScore) || 0;
      currentUser = {
        id: String(savedUser.id || savedUser._id || 'current-student'),
        fullName: savedUser.fullName || 'You',
        roleField: savedUser.roleField || '',
        totalScore,
        quizzesCompleted: Number(savedUser.quizzesCompleted) || 0,
        streakCount: Math.max(1, Number(savedUser.streakCount) || 1),
        badgeRank: totalScore >= 150 ? 'Campus Warden' : totalScore >= 50 ? 'Emergency Ready' : 'Trainee Scout',
      };
    }
  } catch {
    currentUser = null;
  }

  const students = currentUser ? [...samples, currentUser] : samples;
  students.sort((a, b) => b.totalScore - a.totalScore || b.streakCount - a.streakCount || a.id.localeCompare(b.id));
  const rankedStudents = students.map((student, index) => ({ ...student, rank: index + 1 }));
  const rankedCurrentUser = currentUser
    ? rankedStudents.find((student) => student.id === currentUser.id)
    : null;

  return {
    leaderboard: rankedStudents.slice(0, 10),
    myRank: rankedCurrentUser?.rank ?? null,
    currentUser: rankedCurrentUser || null,
    offlineFallback: true,
  };
}

export async function getLeaderboard() {
  try {
    return await request('/leaderboard');
  } catch (error) {
    if (
      error instanceof TypeError
      || error?.status >= 500
      || (typeof navigator !== 'undefined' && !navigator.onLine)
    ) {
      return getLocalLeaderboardFallback();
    }
    throw error;
  }
}

export function submitDrillResult(payload) {
  return request('/quiz/drill-result', { method: 'POST', body: JSON.stringify(payload) });
}

export function submitGoBagResult(payload) {
  return request('/quiz/go-bag-result', { method: 'POST', body: JSON.stringify(payload) });
}