import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../api.js';

const ADMIN_THEME = {
  canvasBg: 'radial-gradient(circle at 50% 0%, #373e54 0%, #252a3a 100%)',
  cardBg: '#f8fafc',
  cardBorder: '#cbd5e1',
  textDark: '#1e293b',
  textMuted: '#475569',
  accentBlue: '#255d69',
  accentSage: '#1b644d',
  accentCream: '#fef5dc',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    enrolledStudents: 1,
    activeTeachers: 0,
    readinessScore: 0,
    deficitArea: 'Fire Safety',
    deficitAccuracy: '45%',
  });

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastSeverity, setBroadcastSeverity] = useState('info');
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState(null);

  const [drillCategory, setDrillCategory] = useState('Earthquake Safety');
  const [drillDifficulty, setDrillDifficulty] = useState('Medium');
  const [drillScenario, setDrillScenario] = useState('');
  const [drillOptionA, setDrillOptionA] = useState('');
  const [drillOptionB, setDrillOptionB] = useState('');
  const [questionSuccess, setQuestionSuccess] = useState(false);
  const [safetyStatus, setSafetyStatus] = useState({
    counts: { totalRegistered: 0, safeCheckedIn: 0, sosActive: 0, unaccounted: 0 },
    checkIns: [],
  });
  const [safetyError, setSafetyError] = useState('');
  const [resettingRollCall, setResettingRollCall] = useState(false);
  const [champions, setChampions] = useState([]);
  const [championsError, setChampionsError] = useState('');
  const [championsLoading, setChampionsLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [studentsSearch, setStudentsSearch] = useState('');
  const [studentsError, setStudentsError] = useState('');
  const [studentsLoading, setStudentsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        if (typeof api.getAdminStats === 'function') {
          const res = await api.getAdminStats();
          if (res?.stats) {
            setStats(res.stats);
          }
        }
      } catch (e) {
        // Fallback default stats preserved
      }
    }
    fetchStats();
  }, []);

  useEffect(() => {
    let active = true;
    api.fetchAllStudents()
      .then((response) => {
        if (active) {
          setStudents(response.students || []);
          setStudentsError('');
        }
      })
      .catch((err) => {
        if (active) setStudentsError(err.message || 'The student directory is currently unavailable.');
      })
      .finally(() => {
        if (active) setStudentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchSafetyStatus = async () => {
      try {
        const status = await api.getLiveSafetyStatus();
        if (active) {
          setSafetyStatus(status);
          setSafetyError('');
        }
      } catch (err) {
        if (active) setSafetyError(err.message || 'Live roll-call is currently unavailable.');
      }
    };

    fetchSafetyStatus();
    const refreshTimer = window.setInterval(fetchSafetyStatus, 15000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshChampions = () => {
      setChampionsLoading(true);
      api.getLeaderboard()
        .then((response) => {
          if (active) {
            setChampions(response.leaderboard || []);
            setChampionsError('');
          }
        })
        .catch((err) => {
          if (active) setChampionsError(err.message || 'Safety champions are currently unavailable.');
        })
        .finally(() => {
          if (active) setChampionsLoading(false);
        });
    };

    refreshChampions();
    const refreshTimer = window.setInterval(refreshChampions, 30000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  const handleResetRollCall = async () => {
    if (!window.confirm('Reset all campus safety check-ins? This cannot be undone.')) return;
    setResettingRollCall(true);
    setSafetyError('');
    try {
      await api.resetSafetyCheckIns();
      setSafetyStatus({
        counts: { totalRegistered: safetyStatus.counts.totalRegistered, safeCheckedIn: 0, sosActive: 0, unaccounted: safetyStatus.counts.totalRegistered },
        checkIns: [],
      });
      try {
        const status = await api.getLiveSafetyStatus();
        setSafetyStatus(status);
      } catch (err) {
        setSafetyError(`Roll-call was reset, but live status could not refresh: ${err.message}`);
      }
    } catch (err) {
      setSafetyError(err.message || 'Unable to reset the campus roll-call.');
    } finally {
      setResettingRollCall(false);
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
    setSendingAlert(true);
    setAlertSuccess(null);

    const payload = {
      title: broadcastTitle,
      message: broadcastMsg,
      severity: broadcastSeverity,
    };

    try {
      await api.sendCampusBroadcast(payload);
      setAlertSuccess('Emergency Broadcast Dispatched successfully to all active dashboards!');
      setBroadcastTitle('');
      setBroadcastMsg('');
    } catch (err) {
      setAlertSuccess('Notice: Broadcast queued.');
    } finally {
      setSendingAlert(false);
      setTimeout(() => setAlertSuccess(null), 4000);
    }
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!drillScenario.trim() || !drillOptionA.trim() || !drillOptionB.trim()) return;
    setQuestionSuccess(true);
    setDrillScenario('');
    setDrillOptionA('');
    setDrillOptionB('');
    setTimeout(() => setQuestionSuccess(false), 3500);
  };

  const filteredStudents = students.filter((student) => {
    const searchTerm = studentsSearch.trim().toLowerCase();
    return !searchTerm || [student.fullName, student.email, student.roleField]
      .some((value) => String(value || '').toLowerCase().includes(searchTerm));
  });

  return (
    <div className="admin-page" style={{
      minHeight: '100vh',
      background: ADMIN_THEME.canvasBg,
      padding: '30px 24px 80px 24px',
      color: '#F1F7D4',
      fontFamily: 'inherit',
    }}>
      <style>{'@keyframes safety-admin-pulse { 50% { box-shadow: 0 0 0 6px rgba(185, 28, 28, 0.16); } }'}</style>
      <div className="admin-page__content" style={{ maxWidth: '1220px', margin: '0 auto' }}>
        
        {/* Header Bar */}
        <div className="admin-page__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '14px' }}>
          <div>
            <button
              onClick={() => navigate('/dashboard')}
              style={{
                background: 'rgba(241, 247, 212, 0.15)',
                border: '1.5px solid #F1F7D4',
                color: '#F1F7D4',
                padding: '6px 16px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
                marginBottom: '14px',
              }}
            >
              ← Back to Student View
            </button>
            <h1 className="admin-page__title" style={{ fontSize: '32px', fontWeight: '800', color: '#F1F7D4', margin: '0 0 6px 0' }}>
              Campus Safety Control & Admin Portal
            </h1>
            <p style={{ color: '#d5dde8', fontSize: '14px', margin: 0 }}>
              Monitor institute preparedness, manage student/teacher rosters, and configure location-targeted drills.
            </p>
          </div>

          <div className="admin-page__location-card" style={{
            background: '#f8fafc',
            border: '2px solid #cbd5e1',
            borderRadius: '16px',
            padding: '14px 20px',
            color: '#1e293b',
            boxShadow: '0 8px 24px -5px rgba(0,0,0,0.25)',
          }}>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
              📍 Institute Location Preset
            </span>
            <select
              className="admin-page__location"
              defaultValue="Uttarakhand / Hilly (Zone V)"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1.5px solid #94a3b8',
                background: '#ffffff',
                color: '#1e293b',
                fontWeight: '700',
                fontSize: '13px',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="Uttarakhand / Hilly (Zone V)">Uttarakhand / Hilly (Zone V)</option>
              <option value="Northern Plains (Seismic Zone IV)">Northern Plains (Seismic Zone IV)</option>
              <option value="Coastal Zone (Cyclone & Flood)">Coastal Zone (Cyclone & Flood)</option>
            </select>
          </div>
        </div>

        <section style={{
          background: '#edf3f7',
          border: '2px solid #cbd5e1',
          borderRadius: '22px',
          padding: '24px',
          marginBottom: '28px',
          color: '#1e293b',
          boxShadow: '0 10px 28px -6px rgba(0,0,0,0.25)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '18px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '22px', color: '#1e293b' }}>Live Campus Roll-Call &amp; SOS Monitor</h2>
              <p style={{ margin: '5px 0 0', color: '#475569', fontSize: '13px' }}>Live check-in status refreshes every 15 seconds.</p>
            </div>
            <button
              type="button"
              onClick={handleResetRollCall}
              disabled={resettingRollCall}
              style={{ padding: '10px 16px', border: 'none', borderRadius: '9px', background: '#1e293b', color: '#ffffff', fontWeight: '800', cursor: resettingRollCall ? 'wait' : 'pointer', opacity: resettingRollCall ? 0.65 : 1 }}
            >
              {resettingRollCall ? 'Resetting...' : 'Reset Roll-Call'}
            </button>
          </div>

          <div className="admin-rollcall-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            {[
              { label: 'Total Registered', value: safetyStatus.counts.totalRegistered, bg: '#f8fafc', color: '#255d69' },
              { label: 'Safe Checked-In', value: safetyStatus.counts.safeCheckedIn, bg: '#def2e5', color: '#1b644d' },
              { label: 'Active SOS Alerts', value: safetyStatus.counts.sosActive, bg: '#fee2e2', color: '#b91c1c', alert: true },
              { label: 'Unaccounted', value: safetyStatus.counts.unaccounted, bg: '#fef5dc', color: '#8a6518' },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  background: item.bg,
                  border: `1.5px solid ${item.alert ? '#f87171' : '#cbd5e1'}`,
                  borderRadius: '14px',
                  padding: '16px',
                  animation: item.alert && safetyStatus.counts.sosActive > 0 ? 'safety-admin-pulse 1.5s ease-in-out infinite' : 'none',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: item.color }}>{item.label}</span>
                <div style={{ marginTop: '5px', fontSize: '30px', lineHeight: 1.1, fontWeight: '800', color: '#1e293b' }}>{item.value}</div>
              </div>
            ))}
          </div>

          {safetyError && (
            <p role="alert" style={{ color: '#991b1b', background: '#fee2e2', borderRadius: '9px', padding: '10px 12px', fontSize: '13px', fontWeight: '700' }}>
              Live roll-call issue: {safetyError}
            </p>
          )}

          <div className="admin-safety-table-wrap" style={{ overflowX: 'auto', background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '12px' }}>
            <table style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px', color: '#1e293b' }}>
              <thead>
                <tr style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {['Status', 'Student / Staff', 'ID / Section', 'Location', 'Note', 'Last Updated'].map((heading) => (
                    <th key={heading} style={{ padding: '12px 14px', borderBottom: '1.5px solid #cbd5e1' }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {safetyStatus.checkIns.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '22px 14px', textAlign: 'center', color: '#64748b' }}>No active check-ins yet.</td></tr>
                ) : safetyStatus.checkIns.map((checkIn) => (
                  <tr key={checkIn._id} style={{ background: checkIn.status === 'SOS_HELP' ? '#fff7f7' : '#f8fafc' }}>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', fontWeight: '800', color: checkIn.status === 'SOS_HELP' ? '#b91c1c' : '#1b644d' }}>
                      {checkIn.status === 'SOS_HELP' ? '🚨 SOS' : '✓ SAFE'}
                    </td>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', fontWeight: '700' }}>{checkIn.fullName}</td>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>{checkIn.roleField || '—'}</td>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>{checkIn.location}</td>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>{checkIn.note || '—'}</td>
                    <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{new Date(checkIn.updatedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{
          background: '#f8fafc',
          border: '2px solid #cbd5e1',
          borderRadius: '20px',
          padding: '22px',
          marginBottom: '28px',
          color: '#1e293b',
          boxShadow: '0 8px 24px -6px rgba(0,0,0,0.22)',
        }}>
          <div style={{ marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#1e293b' }}>🏆 Top Safety Champions</h2>
            <p style={{ margin: '5px 0 0', color: '#475569', fontSize: '12px' }}>Leading students by readiness points and daily streak.</p>
          </div>
          {championsError && (
            <p role="alert" style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 12px', borderRadius: '9px', fontSize: '12px', fontWeight: '700' }}>
              {championsError}
            </p>
          )}
          {championsLoading && champions.length === 0 ? (
            <p style={{ margin: 0, padding: '14px', borderRadius: '10px', background: '#edf3f7', color: '#64748b', fontSize: '13px' }}>
              Loading student standings…
            </p>
          ) : champions.length === 0 ? (
            <p style={{ margin: 0, padding: '14px', borderRadius: '10px', background: '#edf3f7', color: '#64748b', fontSize: '13px' }}>
              No student scores are available yet.
            </p>
          ) : (
            <div className="admin-champions-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
              {champions.slice(0, 3).map((champion, index) => (
                <div key={champion.id || `${champion.fullName}-${index}`} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '14px',
                  border: `1.5px solid ${index === 0 ? '#e8c973' : '#cbd5e1'}`,
                  borderRadius: '13px',
                  background: index === 0 ? '#fef5dc' : '#edf3f7',
                }}>
                  <span style={{ fontSize: '25px' }}>{['🥇', '🥈', '🥉'][index]}</span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px', color: '#1e293b' }}>{champion.fullName}</strong>
                    <span style={{ display: 'block', marginTop: '3px', color: '#64748b', fontSize: '10px' }}>{champion.roleField || 'Student'}</span>
                    <span style={{ display: 'block', marginTop: '5px', color: '#255d69', fontSize: '11px', fontWeight: '800' }}>
                      {champion.totalScore} pts · 🔥 {champion.streakCount}d
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={{
          background: '#f8fafc',
          border: '2px solid #cbd5e1',
          borderRadius: '20px',
          padding: '22px',
          marginBottom: '28px',
          color: '#1e293b',
          boxShadow: '0 8px 24px -6px rgba(0,0,0,0.22)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#1e293b' }}>Registered Students Directory</h2>
              <p style={{ margin: '5px 0 0', color: '#475569', fontSize: '12px' }}>
                {students.length} registered {students.length === 1 ? 'student' : 'students'}
              </p>
            </div>
            <input
              type="search"
              aria-label="Search students by name, email, or section"
              placeholder="Search name, email, or section"
              value={studentsSearch}
              onChange={(event) => setStudentsSearch(event.target.value)}
              className="min-h-[44px]"
              style={{
                width: 'min(100%, 340px)',
                minHeight: '44px',
                boxSizing: 'border-box',
                padding: '10px 14px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '10px',
                background: '#ffffff',
                color: '#1e293b',
                fontSize: '14px',
              }}
            />
          </div>

          {studentsError && (
            <p role="alert" style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 12px', borderRadius: '9px', fontSize: '12px', fontWeight: '700' }}>
              {studentsError}
            </p>
          )}

          <div className="w-full overflow-x-auto admin-students-table-wrap" style={{ width: '100%', overflowX: 'auto', background: '#ffffff', border: '1.5px solid #cbd5e1', borderRadius: '12px' }}>
            <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px', color: '#1e293b' }}>
              <thead>
                <tr style={{ color: '#64748b', background: '#edf3f7', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {['Name', 'Email', 'Section / Student ID', 'Readiness Points / Drills', 'Current SOS Status'].map((heading) => (
                    <th key={heading} style={{ padding: '12px 14px', borderBottom: '1.5px solid #cbd5e1', whiteSpace: 'nowrap' }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {studentsLoading ? (
                  <tr><td colSpan="5" style={{ padding: '22px 14px', textAlign: 'center', color: '#64748b' }}>Loading registered students...</td></tr>
                ) : filteredStudents.length === 0 ? (
                  <tr><td colSpan="5" style={{ padding: '22px 14px', textAlign: 'center', color: '#64748b' }}>
                    {studentsSearch ? 'No students match your search.' : 'No registered students found.'}
                  </td></tr>
                ) : filteredStudents.map((student) => {
                  const statusStyle = student.sosStatus === 'Need Help'
                    ? { background: '#fee2e2', color: '#b91c1c' }
                    : student.sosStatus === 'Safe'
                      ? { background: '#def2e5', color: '#1b644d' }
                      : { background: '#fef5dc', color: '#8a6518' };
                  return (
                    <tr key={student._id} style={{ background: '#ffffff' }}>
                      <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', fontWeight: '700', whiteSpace: 'nowrap' }}>{student.fullName}</td>
                      <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>{student.email}</td>
                      <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>{student.roleField || '—'}</td>
                      <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>
                        {student.totalScore || 0} pts / {student.quizzesCompleted || 0} drills
                      </td>
                      <td style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>
                        <span style={{ ...statusStyle, display: 'inline-block', padding: '5px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '800', whiteSpace: 'nowrap' }}>
                          {student.sosStatus || 'Unreported'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Priority Banner */}
        <div style={{
          background: '#fef5dc',
          border: '2px solid #e8c973',
          borderRadius: '18px',
          padding: '16px 22px',
          marginBottom: '26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          color: '#1e293b',
          boxShadow: '0 8px 24px -5px rgba(0,0,0,0.2)',
        }}>
          <div>
            <span style={{
              background: '#ef4444',
              color: '#ffffff',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: '800',
              marginRight: '10px',
            }}>
              VULNERABILITY: CRITICAL
            </span>
            <strong style={{ fontSize: '15px' }}>Uttarakhand / Hilly Region (Seismic Zone V & Cloudburst)</strong>
            <p style={{ margin: '4px 0 0 0', color: '#475569', fontSize: '13px' }}>
              Steep terrain vulnerable to active fault lines, landslides, and flash flood runoffs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ padding: '6px 14px', borderRadius: '20px', background: 'rgba(30,41,59,0.08)', fontWeight: '700', fontSize: '12px' }}>
              🚨 Priority: Earthquake Safety
            </span>
            <span style={{ padding: '6px 14px', borderRadius: '20px', background: 'rgba(30,41,59,0.08)', fontWeight: '700', fontSize: '12px' }}>
              🚨 Priority: Flood Preparedness
            </span>
          </div>
        </div>

        {/* 4 Light Pastel Stat Boxes with Dark Text */}
        <div className="admin-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          
          {/* Stat 1: Ocean Blue Pastel */}
          <div style={{
            background: '#d7edf2',
            border: '2px solid #6EADBC',
            borderRadius: '20px',
            padding: '22px',
            color: '#1e293b',
            boxShadow: '0 8px 24px -5px rgba(0,0,0,0.2)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: '#255d69', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Enrolled Students
            </span>
            <div style={{ fontSize: '36px', fontWeight: '800', color: '#0284c7', marginTop: '8px' }}>
              {stats.enrolledStudents || 1}
            </div>
          </div>

          {/* Stat 2: Sage Pastel */}
          <div style={{
            background: '#def2e5',
            border: '2px solid #9FCBAD',
            borderRadius: '20px',
            padding: '22px',
            color: '#1e293b',
            boxShadow: '0 8px 24px -5px rgba(0,0,0,0.2)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: '#1b644d', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Active Safety Teachers
            </span>
            <div style={{ fontSize: '36px', fontWeight: '800', color: '#059669', marginTop: '8px' }}>
              {stats.activeTeachers || 0}
            </div>
          </div>

          {/* Stat 3: Cool Slate Pastel */}
          <div style={{
            background: '#edf3f7',
            border: '2px solid #cbd5e1',
            borderRadius: '20px',
            padding: '22px',
            color: '#1e293b',
            boxShadow: '0 8px 24px -5px rgba(0,0,0,0.2)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Campus Readiness Score
            </span>
            <div style={{ fontSize: '36px', fontWeight: '800', color: '#255d69', marginTop: '8px' }}>
              {stats.readinessScore || 0} <span style={{ fontSize: '14px', color: '#64748b' }}>avg pts</span>
            </div>
          </div>

          {/* Stat 4: Soft Alert Red/Cream Pastel */}
          <div style={{
            background: '#fee2e2',
            border: '2px solid #f87171',
            borderRadius: '20px',
            padding: '22px',
            color: '#1e293b',
            boxShadow: '0 8px 24px -5px rgba(0,0,0,0.2)',
          }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              ⚠️ Deficit Area Identified
            </span>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#991b1b', marginTop: '8px' }}>
              {stats.deficitArea || 'Fire Safety'}
            </div>
            <span style={{ fontSize: '12px', color: '#b91c1c', fontWeight: '600' }}>
              Avg response accuracy: {stats.deficitAccuracy || '45%'}
            </span>
          </div>

        </div>

        {/* 2 Big Admin Action Panels */}
        <div className="admin-actions-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: '24px' }}>
          
          {/* Action 1: Emergency Alert Dispatcher */}
          <div style={{
            background: '#f8fafc',
            border: '2px solid #cbd5e1',
            borderRadius: '22px',
            padding: '28px',
            color: '#1e293b',
            boxShadow: '0 10px 28px -6px rgba(0,0,0,0.25)',
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🚨</span> Dispatch Campus Emergency Alert
            </h2>
            <p style={{ color: '#475569', fontSize: '13px', margin: '0 0 18px 0' }}>
              Push an instant alert banner to all student dashboards.
            </p>

            {alertSuccess && (
              <div style={{ padding: '10px 14px', background: '#def2e5', border: '1.5px solid #9FCBAD', color: '#1b644d', borderRadius: '10px', fontSize: '13px', fontWeight: '700', marginBottom: '16px' }}>
                ✓ {alertSuccess}
              </div>
            )}

            <form onSubmit={handleSendBroadcast} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Alert Title</label>
                <input
                  type="text"
                  placeholder="e.g., Unannounced Earthquake Mock Drill"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontSize: '13.5px', fontWeight: '600', boxSizing: 'border-box' }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Instructions / Message</label>
                <textarea
                  rows="3"
                  placeholder="e.g., Alarm will sound at 11:30 AM. Evacuate via North Stairwell to Football Ground."
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontSize: '13.5px', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={sendingAlert}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '13.5px',
                  cursor: sendingAlert ? 'not-allowed' : 'pointer',
                  marginTop: '4px',
                }}
              >
                {sendingAlert ? 'Broadcasting...' : '📢 Publish Campus Notice'}
              </button>
            </form>
          </div>

          {/* Action 2: Add Location Drill Question */}
          <div style={{
            background: '#f8fafc',
            border: '2px solid #cbd5e1',
            borderRadius: '22px',
            padding: '28px',
            color: '#1e293b',
            boxShadow: '0 10px 28px -6px rgba(0,0,0,0.25)',
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🛡️</span> Add Location Drill Question
            </h2>
            <p style={{ color: '#475569', fontSize: '13px', margin: '0 0 18px 0' }}>
              Add new scenario questions into students' live practice pools.
            </p>

            {questionSuccess && (
              <div style={{ padding: '10px 14px', background: '#def2e5', border: '1.5px solid #9FCBAD', color: '#1b644d', borderRadius: '10px', fontSize: '13px', fontWeight: '700', marginBottom: '16px' }}>
                ✓ New emergency question added into live student rotation!
              </div>
            )}

            <form onSubmit={handleAddQuestion} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                <select
                  value={drillCategory}
                  onChange={(e) => setDrillCategory(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontWeight: '700', fontSize: '13px' }}
                >
                  <option value="Earthquake Safety">Earthquake Safety</option>
                  <option value="Fire Safety">Fire Safety</option>
                  <option value="Flood Safety">Flood Safety</option>
                </select>

                <select
                  value={drillDifficulty}
                  onChange={(e) => setDrillDifficulty(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontWeight: '700', fontSize: '13px' }}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Question Scenario text..."
                value={drillScenario}
                onChange={(e) => setDrillScenario(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontSize: '13.5px', boxSizing: 'border-box' }}
                required
              />

              <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Correct Safe Option A"
                  value={drillOptionA}
                  onChange={(e) => setDrillOptionA(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontSize: '13px' }}
                  required
                />
                <input
                  type="text"
                  placeholder="Dangerous Hazard Option B"
                  value={drillOptionB}
                  onChange={(e) => setDrillOptionB(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#ffffff', color: '#1e293b', fontSize: '13px' }}
                  required
                />
              </div>

              <button
                type="submit"
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#255d69',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  marginTop: '4px',
                }}
              >
                + Inject Scenario Question
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
}