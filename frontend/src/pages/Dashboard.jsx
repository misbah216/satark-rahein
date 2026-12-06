import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, getActiveBroadcast, getMySafetyCheckIn, submitSafetyCheckIn, getLeaderboard } from '../api.js';
import SafetyCertificateModal from '../components/SafetyCertificateModal.jsx';
import './Dashboard.css';

const GoBag3DModal = lazy(() => import('../components/GoBag3DModal.jsx'));

// Light pastel boxes with dark text:
const MODULES = [
  {
    id: 'drills',
    title: 'Virtual Evacuation Drills',
    desc: 'Step-by-step simulated drills for fire, earthquake and flood scenarios.',
    to: '/drills',
    bgColor: '#d7edf2', // Ocean Cyan Pastel
    borderColor: '#6EADBC',
    glowColor: 'rgba(110, 173, 188, 0.45)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="2.5" />
        <path d="M10 22v-5l-2-2.5V11a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4l-2 2v5" />
        <path d="M6 13l2-2" />
        <path d="M16 11l2 2" />
      </svg>
    ),
  },
  {
    id: 'quiz',
    title: 'Preparedness Quizzes',
    desc: 'Short quizzes on disaster awareness and response with protocol tracking.',
    to: '/quiz',
    bgColor: '#def2e5', // Soft Sage Mint Pastel
    borderColor: '#9FCBAD',
    glowColor: 'rgba(159, 203, 173, 0.45)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <path d="M9 14l2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'games',
    title: 'Awareness Games',
    desc: 'Light interactive games that build split-second emergency habits.',
    to: '/games',
    bgColor: '#fef5dc', // Warm Buttery Cream Pastel
    borderColor: '#e8c973',
    glowColor: 'rgba(232, 201, 115, 0.5)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="3" />
        <path d="M6 12h4m-2-2v4" />
        <circle cx="16" cy="10" r="1" fill="currentColor" />
        <circle cx="18" cy="13" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'chatbot',
    title: 'Ask Satark AI',
    desc: 'Gemini AI assistant for safety procedures, drill steps and helplines.',
    to: '/chatbot',
    bgColor: '#e5e1f0', // Soft Lavender-Slate Tint
    borderColor: '#9e92bc',
    glowColor: 'rgba(158, 146, 188, 0.45)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="10" rx="2" />
        <circle cx="8.5" cy="16" r="1.5" fill="currentColor" />
        <circle cx="15.5" cy="16" r="1.5" fill="currentColor" />
        <path d="M12 2v4" />
        <path d="M8 7h8" />
      </svg>
    ),
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const raw = localStorage.getItem('sr_user');
  const initialUser = raw ? JSON.parse(raw) : null;

  const [user, setUser] = useState(initialUser);
  const [broadcast, setBroadcast] = useState(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showGoBagModal, setShowGoBagModal] = useState(false);
  const [safetyCheckIn, setSafetyCheckIn] = useState(null);
  const [safetyLocation, setSafetyLocation] = useState('Open Football Assembly Ground');
  const [safetyNote, setSafetyNote] = useState('');
  const [safetySubmitting, setSafetySubmitting] = useState(false);
  const [safetyError, setSafetyError] = useState('');
  const [leaderboardData, setLeaderboardData] = useState({ leaderboard: [], myRank: null, currentUser: null, offlineFallback: false });
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const res = await getCurrentUser();
        if (res?.user) {
          setUser(res.user);
          localStorage.setItem('sr_user', JSON.stringify(res.user));
        }
      } catch (err) {
        console.error('Could not refresh stats:', err.message);
      }

      try {
        const bRes = await getActiveBroadcast();
        if (bRes?.broadcast) {
          setBroadcast(bRes.broadcast);
        }
      } catch (err) {}

    }
    loadData();
  }, []);

  useEffect(() => {
    if (!user || !['student', 'teacher'].includes(user.role)) return;
    getMySafetyCheckIn()
      .then((response) => {
        if (response?.checkIn) {
          setSafetyCheckIn(response.checkIn);
          setSafetyLocation(response.checkIn.location);
          setSafetyNote(response.checkIn.note || '');
        }
      })
      .catch(() => {
        setSafetyError('Could not load your saved check-in. You can still submit an update.');
      });
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'student') return;
    let active = true;
    const refreshLeaderboard = () => {
      setLeaderboardLoading(true);
      getLeaderboard()
        .then((response) => {
          if (active) {
            setLeaderboardData(response);
            setLeaderboardError('');
          }
        })
        .catch((err) => {
          if (active) setLeaderboardError(err.message || 'Leaderboard is currently unavailable.');
        })
        .finally(() => {
          if (active) setLeaderboardLoading(false);
        });
    };

    refreshLeaderboard();
    const refreshTimer = window.setInterval(refreshLeaderboard, 30000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, [user?.role]);

  const handleSafetyCheckIn = async (status) => {
    setSafetySubmitting(true);
    setSafetyError('');
    try {
      const response = await submitSafetyCheckIn({
        status,
        location: safetyLocation,
        note: status === 'SOS_HELP' ? safetyNote : '',
      });
      setSafetyCheckIn(response.checkIn);
      setUser((currentUser) => {
        if (!currentUser) return currentUser;
        const updatedUser = {
          ...currentUser,
          streakCount: response.streakCount,
          lastActiveDate: response.lastActiveDate,
        };
        localStorage.setItem('sr_user', JSON.stringify(updatedUser));
        return updatedUser;
      });
      if (status === 'SAFE') setSafetyNote('');
    } catch (err) {
      setSafetyError(`Unable to submit check-in: ${err.message || 'safety service unavailable'}. Your status was not recorded; please retry when connected.`);
    } finally {
      setSafetySubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sr_token');
    localStorage.removeItem('sr_user');
    navigate('/auth');
  };

  const getBadge = (score = 0) => {
    if (score >= 150) return { title: 'Campus Warden', color: '#1b644d', next: 'Max Rank' };
    if (score >= 50) return { title: 'Emergency Ready', color: '#255d69', next: 'Campus Warden (150 pts)' };
    return { title: 'Trainee Scout', color: '#544c1d', next: 'Emergency Ready (50 pts)' };
  };

  const badge = getBadge(user?.totalScore || 0);

  const getWeakArea = () => {
    if (!user?.quizHistory || user.quizHistory.length === 0) return null;
    const lowAttempt = [...user.quizHistory].reverse().find((h) => h.percentage < 60);
    return lowAttempt ? lowAttempt.category : null;
  };

  const weakArea = getWeakArea();
  const isCertified = (user?.totalScore || 0) >= 20;
  const currentLeaderboardUser = leaderboardData.currentUser || (user?.role === 'student' ? {
    id: user.id || user._id,
    fullName: user.fullName || 'You',
    roleField: user.roleField || '',
    totalScore: Number(user.totalScore) || 0,
    quizzesCompleted: Number(user.quizzesCompleted) || 0,
    streakCount: Math.max(1, Number(user.streakCount) || 1),
    badgeRank: getBadge(user.totalScore || 0).title,
    rank: leaderboardData.myRank,
  } : null);
  const leaderboardRows = leaderboardData.leaderboard.map((entry, index) => ({
    ...entry,
    rank: entry.rank || index + 1,
  }));
  const currentUserId = currentLeaderboardUser?.id ? String(currentLeaderboardUser.id) : '';
  if (
    currentLeaderboardUser
    && !leaderboardRows.some((entry) => String(entry.id) === currentUserId)
  ) {
    leaderboardRows.push({ ...currentLeaderboardUser, rank: leaderboardData.myRank });
  }

  return (
    <div className="home">
      {/* Top Header */}
      <header className="home__header">
        <div className="home__brand">
          <div className="home__brand-icon">🛡️</div>
          <span className="home__logo">Satark Rahein</span>
        </div>
        <div className="home__account">
          {user && user.role === 'admin' && (
            <button
              onClick={() => navigate('/admin')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#F1F7D4',
                border: '1.5px solid #F1F7D4',
                color: '#262137',
                padding: '7px 16px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              }}
            >
              ⚙️ Admin Portal
            </button>
          )}

          {user && <span className="home__role">{user.role}</span>}
          <button className="home__logout" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      {/* Live Campus Notice (Light Box) */}
      {broadcast && broadcast.message && (
        <div className="institute-notice" style={{
          backgroundColor: '#F1F7D4',
          border: '2px solid #6EADBC',
          borderRadius: '18px',
          padding: '16px 22px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          boxShadow: '0 8px 24px -5px rgba(0,0,0,0.3)',
          color: '#262137',
        }}>
          <div className="institute-notice__body" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '26px' }}>📢</span>
            <div className="institute-notice__copy">
              <strong style={{ color: '#262137', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                INSTITUTE NOTICE: {broadcast.title}
              </strong>
              <p style={{ margin: '3px 0 0 0', color: '#4A4466', fontSize: '13.5px', fontWeight: '500' }}>
                {broadcast.message}
              </p>
            </div>
          </div>
          <span className="institute-notice__status" style={{ fontSize: '11px', color: '#255d69', fontWeight: '800', background: 'rgba(110,173,188,0.25)', padding: '5px 12px', borderRadius: '20px', whiteSpace: 'nowrap' }}>
            LIVE NOTICE
          </span>
        </div>
      )}

      {user && ['student', 'teacher'].includes(user.role) && (
        <section
          className="safety-checkin-card"
          style={{
            background: safetyCheckIn?.status === 'SAFE'
              ? '#def2e5'
              : safetyCheckIn?.status === 'SOS_HELP'
                ? '#fee2e2'
                : '#f8fafc',
            borderColor: safetyCheckIn?.status === 'SAFE'
              ? '#9FCBAD'
              : safetyCheckIn?.status === 'SOS_HELP'
                ? '#f87171'
                : '#cbd5e1',
          }}
        >
          <div className="safety-checkin-card__header">
            <div>
              <span className="safety-checkin-card__eyebrow">Live Emergency Roll-Call</span>
              <h2>Campus Check-In</h2>
              <p>Share your current location and status with campus safety staff.</p>
            </div>
            {safetyCheckIn && (
              <span className={`safety-checkin-badge safety-checkin-badge--${safetyCheckIn.status.toLowerCase()}`}>
                {safetyCheckIn.status === 'SAFE' ? '✓ SAFE' : '🚨 SOS ACTIVE'}
              </span>
            )}
          </div>

          <div className="safety-checkin-controls">
            <label>
              Campus location
              <select value={safetyLocation} onChange={(e) => setSafetyLocation(e.target.value)}>
                <option>Open Football Assembly Ground</option>
                <option>Academic Block A</option>
                <option>Computer Lab Wing</option>
                <option>Library</option>
                <option>Hostel Block</option>
              </select>
            </label>
            <label>
              Optional SOS note
              <input
                type="text"
                maxLength={240}
                placeholder="e.g., Trapped on 2nd floor"
                value={safetyNote}
                onChange={(e) => setSafetyNote(e.target.value)}
              />
            </label>
          </div>

          <div className="safety-checkin-actions">
            <button type="button" className="safety-checkin-safe" disabled={safetySubmitting} onClick={() => handleSafetyCheckIn('SAFE')}>
              ✅ I Am Safe (Check-In)
            </button>
            <button type="button" className="safety-checkin-sos" disabled={safetySubmitting} onClick={() => handleSafetyCheckIn('SOS_HELP')}>
              🚨 Need Help / SOS
            </button>
          </div>

          {safetyCheckIn && (
            <p className="safety-checkin-confirmation" role="status">
              Status updated {new Date(safetyCheckIn.updatedAt).toLocaleString()} · {safetyCheckIn.location}
            </p>
          )}
          {safetyError && <p className="safety-checkin-error" role="alert">{safetyError}</p>}
        </section>
      )}

      {/* Hero Header */}
      <section className="home__hero">
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '14px' }}>
          <div className="campus-status-pill">
            <span className="status-dot"></span>
            Campus Monitoring Active
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 16px',
            borderRadius: '30px',
            background: 'rgba(110, 173, 188, 0.2)',
            border: '1.5px solid #6EADBC',
            color: '#6EADBC',
            fontSize: '12px',
            fontWeight: '800',
          }}>
            📍 Priority Zone: Seismic Zone IV & Fire Safety
          </div>
        </div>

        <div className="home__greeting-box">
          <h1>Welcome back{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ''}.</h1>
          <p>
            ID / Section: <strong style={{ color: '#F1F7D4' }}>{user?.roleField || 'Registered Student'}</strong> • Complete location drills to unlock your Safety Certificate.
          </p>
        </div>
      </section>

      {/* 📊 Light Snapshot Panel with Dark Text */}
      <section className="light-snapshot-panel">
        {/* Readiness Meter */}
        <div>
          <div className="readiness-score-line">
            <span style={{ color: '#4A4466', fontWeight: '800', textTransform: 'uppercase' }}>Readiness Score</span>
            <div className="readiness-score-line__details">
              <strong style={{ color: '#255d69', fontSize: '13px' }}>{user?.totalScore || 0} pts (Target: 100)</strong>
              <span className="daily-streak-pill">🔥 {Math.max(1, Number(user?.streakCount) || 1)}-Day Streak</span>
            </div>
          </div>
          <div style={{ width: '100%', backgroundColor: 'rgba(74, 68, 102, 0.15)', height: '10px', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{
              width: `${Math.min(100, ((user?.totalScore || 0) / 100) * 100)}%`,
              backgroundColor: '#6EADBC',
              height: '100%',
              transition: 'width 0.4s ease',
            }} />
          </div>
          <span style={{ fontSize: '11px', color: '#5c557c', marginTop: '6px', display: 'block', fontWeight: '600' }}>
            Next Rank: {badge.next}
          </span>
          <button
            type="button"
            className={isCertified ? 'certificate-launch-button' : 'certificate-launch-button is-locked'}
            disabled={!isCertified}
            title={isCertified ? 'Open your printable safety certificate' : 'Score at least 20 pts in drills or quizzes to unlock your official certificate.'}
            onClick={() => setShowCertModal(true)}
          >
            {isCertified ? '🎓 View & Download Safety Certificate' : '🔒 Certificate Unlocks at 20 pts'}
          </button>
          {!isCertified && (
            <span className="certificate-progress-hint">
              Score {Math.max(0, 20 - (Number(user?.totalScore) || 0))} more points in drills or quizzes to unlock.
            </span>
          )}
        </div>

        {/* Current Rank Badge */}
        <div style={{ borderLeft: '2px solid rgba(74, 68, 102, 0.15)', paddingLeft: '24px' }}>
          <span style={{ fontSize: '11px', color: '#4A4466', fontWeight: '800', textTransform: 'uppercase' }}>Current Rank</span>
          <div style={{ fontSize: '20px', fontWeight: '800', color: badge.color, marginTop: '4px' }}>
            🎖️ {badge.title}
          </div>
          <span style={{ fontSize: '12.5px', color: '#5c557c', fontWeight: '600' }}>
            {user?.quizzesCompleted || 0} drills passed
          </span>
        </div>

        {/* Practice Alert / Certificate Eligibility */}
        <div style={{ borderLeft: '2px solid rgba(74, 68, 102, 0.15)', paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {weakArea && (
            <div style={{ fontSize: '12.5px', color: '#991b1b', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>⚠️</span>
              <span>Needs Practice: <strong>{weakArea}</strong></span>
            </div>
          )}

          <div className={isCertified ? 'certificate-eligibility is-unlocked' : 'certificate-eligibility'}>
            <span>Certificate Status</span>
            <strong>{isCertified ? 'Unlocked · Ready to print' : '20 readiness points required'}</strong>
          </div>
        </div>
      </section>

      <button className="evacuation-map-shortcut" type="button" onClick={() => navigate('/drills')}>
        <span className="evacuation-map-shortcut__icon" aria-hidden="true">🗺️</span>
        <span className="evacuation-map-shortcut__copy">
          <strong>View Campus Evacuation Map</strong>
          <small>Explore floor plans, exits, and scenario routes</small>
        </span>
        <span className="evacuation-map-shortcut__cta">Open map <span aria-hidden="true">→</span></span>
      </button>

      {user?.role === 'student' && (
        <section className="go-bag-shortcut">
          <span className="go-bag-shortcut__icon" aria-hidden="true">🎒</span>
          <div className="go-bag-shortcut__copy">
            <span>72-hour emergency preparation</span>
            <h2>3D Emergency Go-Bag Builder</h2>
            <p>Pack a 72-hour NDMA survival kit under 5.0 kg in 3D.</p>
          </div>
          <button type="button" onClick={() => setShowGoBagModal(true)}>
            Launch 3D Builder <span aria-hidden="true">→</span>
          </button>
        </section>
      )}

      {/* 2x2 Glowing Light Cards Grid */}
      <section className="home__grid">
        {MODULES.map((m) => (
          <article
            key={m.id}
            className="light-pastel-card"
            style={{
              '--card-bg': m.bgColor,
              '--card-border': m.borderColor,
              '--card-glow': m.glowColor,
            }}
            onClick={() => navigate(m.to)}
          >
            <div className="light-pastel-card__content">
              <h2>{m.title}</h2>
              <p>{m.desc}</p>
              <span className="light-pastel-card__cta">
                Launch Module <span>→</span>
              </span>
            </div>

            <div className="light-pastel-card__icon-box">
              {m.icon}
            </div>
          </article>
        ))}
      </section>

      {/* Light Recent Activity Table with Dark Text */}
      {user?.quizHistory && user.quizHistory.length > 0 && (
        <section className="history-section-light">
          <div className="history-header-light">
            <h2>Recent Simulation Attempts</h2>
            <span style={{ fontSize: '13px', color: '#4A4466', fontWeight: '700' }}>
              Showing last {Math.min(user.quizHistory.length, 5)} attempts
            </span>
          </div>

          <div className="history-table-wrapper">
            <table className="history-table-light">
              <thead>
                <tr>
                  <th>Emergency Module</th>
                  <th>Points Secured</th>
                  <th>Simulation Accuracy</th>
                  <th>Date Recorded</th>
                </tr>
              </thead>
              <tbody>
                {[...user.quizHistory].reverse().slice(0, 5).map((h, i) => {
                  const isPassed = h.percentage >= 60;
                  return (
                    <tr key={i}>
                      <td style={{ fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                          width: '9px',
                          height: '9px',
                          borderRadius: '50%',
                          backgroundColor: isPassed ? '#1b644d' : '#991b1b',
                        }} />
                        {h.category}
                      </td>
                      <td style={{ fontWeight: '700' }}>{h.score} / {h.totalQuestions}</td>
                      <td>
                        <span
                          style={{
                            padding: '4px 12px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '800',
                            backgroundColor: isPassed ? '#ddf1e4' : '#fee2e2',
                            color: isPassed ? '#1b644d' : '#991b1b',
                            border: `1.5px solid ${isPassed ? '#9FCBAD' : '#fca5a5'}`,
                          }}
                        >
                          {h.percentage}%
                        </span>
                      </td>
                      <td style={{ color: '#5c557c', fontWeight: '600' }}>
                        {new Date(h.completedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {user?.role === 'student' && (
        <section className="leaderboard-card" aria-labelledby="leaderboard-title">
          <div className="leaderboard-card__header">
            <div>
              <span className="leaderboard-card__eyebrow">Campus standings</span>
              <h2 id="leaderboard-title">🏆 Campus Safety Leaderboard</h2>
              <p>Top student readiness scores, with current streaks and safety ranks.</p>
            </div>
            <span className="leaderboard-rank-pill">
              Your Campus Rank: {leaderboardData.myRank ? `#${leaderboardData.myRank}` : '—'}
            </span>
          </div>

          {leaderboardData.offlineFallback && (
            <p className="leaderboard-offline-note" role="status">Offline view: sample standings plus your saved profile score.</p>
          )}
          {leaderboardError && <p className="leaderboard-error" role="alert">{leaderboardError}</p>}

          {leaderboardLoading && leaderboardRows.length === 0 ? (
            <p className="leaderboard-empty">Loading campus standings…</p>
          ) : leaderboardRows.length === 0 ? (
            <p className="leaderboard-empty">No student scores are available yet. Complete a quiz or drill to appear here.</p>
          ) : (
            <div className="leaderboard-list">
              {leaderboardRows.map((entry) => {
                const isCurrentUser = currentUserId && String(entry.id) === currentUserId;
                const badgeRank = entry.badgeRank || getBadge(entry.totalScore || 0).title;
                const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`;
                return (
                  <div key={entry.id || `${entry.fullName}-${entry.rank}`} className={`leaderboard-row${isCurrentUser ? ' is-current-user' : ''}`}>
                    <span className="leaderboard-row__rank" aria-label={`Rank ${entry.rank}`}>{medal}</span>
                    <span className="leaderboard-row__student">
                      <strong>{entry.fullName}</strong>
                      <small>{entry.roleField || 'Student'}</small>
                    </span>
                    <span className={`leaderboard-badge leaderboard-badge--${badgeRank.toLowerCase().replace(/\s+/g, '-')}`}>{badgeRank}</span>
                    <span className="leaderboard-row__streak">🔥 {entry.streakCount || 1}d</span>
                    <strong className="leaderboard-row__points">{entry.totalScore || 0} pts</strong>
                  </div>
                );
              })}
            </div>
          )}
          {leaderboardRows.length > 10 && (
            <p className="leaderboard-self-note">Your row is shown below the top 10 because your current rank is outside the top 10.</p>
          )}
        </section>
      )}

      {showCertModal && <SafetyCertificateModal user={user} onClose={() => setShowCertModal(false)} />}
      {showGoBagModal && (
        <Suspense fallback={<div className="go-bag-loading" role="status">Preparing the interactive 3D builder…</div>}>
          <GoBag3DModal
            user={user}
            onClose={() => setShowGoBagModal(false)}
            onUserUpdate={setUser}
          />
        </Suspense>
      )}
    </div>
  );
}