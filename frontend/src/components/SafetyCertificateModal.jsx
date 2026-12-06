import { useEffect, useMemo } from 'react';
import './SafetyCertificateModal.css';

function getBadgeRank(score) {
  if (score >= 150) return 'Campus Warden';
  if (score >= 50) return 'Emergency Ready';
  return 'Trainee Scout';
}

export default function SafetyCertificateModal({ user, onClose }) {
  const score = Number(user?.totalScore) || 0;
  const verificationId = useMemo(() => {
    const userId = String(user?._id || user?.id || '');
    const suffix = userId
      ? userId.slice(-5).toUpperCase()
      : Math.random().toString(36).slice(2, 7).toUpperCase();
    return `SR-CERT-${new Date().getFullYear()}-${suffix}`;
  }, [user?._id, user?.id]);
  const issueDate = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="safety-certificate-modal" role="dialog" aria-modal="true" aria-labelledby="safety-certificate-title">
      <div className="safety-certificate-modal__actions no-print">
        <button type="button" className="safety-certificate-print-button" onClick={() => window.print()}>
          🖨️ Print / Save as PDF
        </button>
        <button type="button" className="safety-certificate-close-button" onClick={onClose}>
          Close
        </button>
      </div>

      <article className="safety-certificate-sheet">
        <div className="safety-certificate-inner">
          <svg className="safety-certificate-watermark" viewBox="0 0 180 200" aria-hidden="true">
            <path d="M90 8 160 34v54c0 47-27 79-70 104C47 167 20 135 20 88V34L90 8Z" fill="none" stroke="currentColor" strokeWidth="7" />
            <path d="m55 98 23 23 48-52" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <header className="safety-certificate-header">
            <span className="safety-certificate-emblem" aria-hidden="true">🛡️</span>
            <p className="safety-certificate-institution">SATARK RAHEIN • CAMPUS DISASTER MANAGEMENT &amp; SAFETY CELL</p>
            <p className="safety-certificate-guideline">Aligned with National Disaster Management Authority (NDMA) Campus Guidelines</p>
            <span className="safety-certificate-rule" />
          </header>

          <main className="safety-certificate-content">
            <p className="safety-certificate-pretitle">Certificate of</p>
            <h1 id="safety-certificate-title">Disaster Preparedness &amp;<br />Evacuation Readiness</h1>
            <p className="safety-certificate-award">This certificate is proudly awarded to</p>
            <p className="safety-certificate-recipient">{user?.fullName || 'Student'}</p>
            <p className="safety-certificate-id">Student ID / Section: <strong>{user?.roleField || 'Not provided'}</strong></p>
            <p className="safety-certificate-description">
              for demonstrating commitment to campus disaster preparedness and completing safety learning activities.
            </p>

            <div className="safety-certificate-stats">
              <div>
                <span>Readiness Score</span>
                <strong>{score} <small>pts</small></strong>
              </div>
              <div>
                <span>Drills &amp; Quizzes Completed</span>
                <strong>{Number(user?.quizzesCompleted) || 0}</strong>
              </div>
              <div>
                <span>Earned Rank</span>
                <strong>{getBadgeRank(score)}</strong>
              </div>
            </div>
          </main>

          <footer className="safety-certificate-footer">
            <div className="safety-certificate-signatures">
              <div className="safety-certificate-signature">
                <span className="safety-certificate-signature__mark">Campus Safety Warden</span>
                <span className="safety-certificate-signature__line" />
                <strong>Campus Safety Warden</strong>
              </div>
              <div className="safety-certificate-signature">
                <span className="safety-certificate-signature__mark">Preparedness Coordinator</span>
                <span className="safety-certificate-signature__line" />
                <strong>Disaster Preparedness Coordinator</strong>
              </div>
            </div>

            <div className="safety-certificate-verification">
              <svg viewBox="0 0 100 100" role="img" aria-label="Certificate verification seal">
                <circle cx="50" cy="50" r="46" fill="#fffdf7" stroke="#1e293b" strokeWidth="3" />
                <circle cx="50" cy="50" r="39" fill="none" stroke="#e8c973" strokeWidth="2" />
                <path d="M50 20 72 28v18c0 15-8 25-22 34-14-9-22-19-22-34V28l22-8Z" fill="#d7edf2" stroke="#255d69" strokeWidth="3" />
                <path d="m39 47 8 8 15-17" fill="none" stroke="#1b644d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <text x="50" y="77" textAnchor="middle" fill="#1e293b" fontSize="7" fontWeight="800">VERIFIED</text>
              </svg>
              <strong>Verification Seal</strong>
            </div>
          </footer>

          <div className="safety-certificate-meta">
            <span>Issue Date: <strong>{issueDate}</strong></span>
            <span>Verification ID: <strong>{verificationId}</strong></span>
          </div>
        </div>
      </article>
    </div>
  );
}
