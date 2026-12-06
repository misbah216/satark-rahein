import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import './EmergencyPocketDrawer.css';

const HELPLINES = [
  { number: '112', title: 'National Single Emergency Number', detail: 'Police, fire, and rescue' },
  { number: '101', title: 'Fire Brigade Control Room', detail: 'Fire and rescue service' },
  { number: '108', title: 'Emergency Medical Ambulance', detail: 'Medical emergencies and ambulance' },
  { number: '1078', title: 'NDMA Disaster Management Helpline', detail: 'Disaster-related assistance' },
];

const FIRST_AID_PROTOCOLS = [
  {
    icon: '🫀',
    title: 'CPR & Unresponsive Victim',
    steps: [
      'Check that the scene is safe, call 112/108, and ask someone to get an AED if available.',
      'If the person is unresponsive and not breathing normally, press hard and fast in the centre of the chest at 100–120 compressions per minute.',
      'Give 30 compressions followed by 2 breaths only if trained and willing. Recheck/open the airway only as trained; follow the emergency dispatcher.',
    ],
  },
  {
    icon: '🩸',
    title: 'Severe Bleeding Control',
    steps: [
      'Call 112/108 for severe or uncontrolled bleeding. Use gloves or a barrier if available.',
      'Press firmly and continuously on the wound with sterile cloth or gauze.',
      'Raise the injured area if practical and no fracture is suspected. If blood soaks through, add more cloth without removing the first layer.',
    ],
  },
  {
    icon: '🔥',
    title: 'Thermal & Electrical Burns',
    steps: [
      'For a thermal burn, cool it under clean, cool running water for 15 minutes. Remove nearby jewellery or loose clothing, not anything stuck to the burn.',
      'Never apply ice, butter, or toothpaste. Cover loosely with a clean, non-fluffy dressing.',
      'For an electrical injury, do not touch the person until the power source is safely disconnected; call 112/108.',
    ],
  },
  {
    icon: '🦴',
    title: 'Fracture & Spinal Immobilization',
    steps: [
      'Call 112/108 for suspected serious injury. Do not move the person if a neck or back injury is suspected.',
      'Keep the injured area still in the position found. If trained, support/splint the limb above and below the injury.',
      'Do not straighten a deformed limb or push exposed bone back in. Watch breathing and keep the person warm.',
    ],
  },
];

function isAuthenticatedPage(pathname) {
  return pathname !== '/' && pathname !== '/auth' && Boolean(localStorage.getItem('sr_token'));
}

export default function EmergencyPocketDrawer() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('helplines');
  const [campusPhone, setCampusPhone] = useState('+91-120-XXXXXXX');

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isAuthenticatedPage(pathname)) return null;

  const dialableCampusPhone = campusPhone.replace(/[^\d+]/g, '');
  const hasValidCampusPhone = /^\+?\d{7,15}$/.test(dialableCampusPhone);

  return (
    <>
      <button
        type="button"
        className="emergency-pocket-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        🆘 112 Offline Aid
      </button>

      {isOpen && (
        <div
          className="emergency-pocket-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            className="emergency-pocket-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="emergency-pocket-title"
          >
            <header className="emergency-pocket-header">
              <div className="emergency-pocket-heading">
                <span className="emergency-pocket-eyebrow">Campus safety quick access</span>
                <h2 id="emergency-pocket-title">Emergency Pocket Card</h2>
              </div>
              <span className="emergency-pocket-offline">⚡ Works 100% Offline</span>
              <button
                type="button"
                className="emergency-pocket-close"
                aria-label="Close emergency pocket card"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>
            </header>

            <div className="emergency-pocket-tabs" role="tablist" aria-label="Emergency pocket card sections">
              <button
                type="button"
                id="emergency-pocket-tab-helplines"
                role="tab"
                aria-selected={activeTab === 'helplines'}
                aria-controls="emergency-pocket-panel-helplines"
                className={activeTab === 'helplines' ? 'is-active' : ''}
                onClick={() => setActiveTab('helplines')}
              >
                Instant Helplines
              </button>
              <button
                type="button"
                id="emergency-pocket-tab-first-aid"
                role="tab"
                aria-selected={activeTab === 'first-aid'}
                aria-controls="emergency-pocket-panel-first-aid"
                className={activeTab === 'first-aid' ? 'is-active' : ''}
                onClick={() => setActiveTab('first-aid')}
              >
                First-Aid Protocols
              </button>
            </div>

            <div className="emergency-pocket-content">
              <div
                id="emergency-pocket-panel-helplines"
                role="tabpanel"
                aria-labelledby="emergency-pocket-tab-helplines"
                hidden={activeTab !== 'helplines'}
                className="emergency-pocket-helplines"
              >
                {HELPLINES.map((line) => (
                  <a className="emergency-pocket-contact" href={`tel:${line.number}`} key={line.number}>
                    <span className="emergency-pocket-contact-copy">
                      <strong>{line.title}</strong>
                      <small>{line.detail}</small>
                    </span>
                    <span className="emergency-pocket-number">{line.number}</span>
                  </a>
                ))}

                <div className="emergency-pocket-contact emergency-pocket-campus">
                  <label className="emergency-pocket-contact-copy" htmlFor="emergency-pocket-campus-phone">
                    <strong>Campus Security Desk</strong>
                    <small>Editable campus guard room contact</small>
                    <input
                      id="emergency-pocket-campus-phone"
                      type="tel"
                      autoComplete="tel"
                      value={campusPhone}
                      onChange={(event) => setCampusPhone(event.target.value)}
                      aria-label="Campus Security Desk phone number"
                    />
                  </label>
                  {hasValidCampusPhone ? (
                    <a className="emergency-pocket-number" href={`tel:${dialableCampusPhone}`}>Call</a>
                  ) : (
                    <span className="emergency-pocket-number is-placeholder">Add number</span>
                  )}
                </div>

                <p className="emergency-pocket-note">For an immediate threat to life, call 112 first.</p>
              </div>
              <div
                id="emergency-pocket-panel-first-aid"
                role="tabpanel"
                aria-labelledby="emergency-pocket-tab-first-aid"
                hidden={activeTab !== 'first-aid'}
                className="emergency-pocket-protocols"
              >
                {FIRST_AID_PROTOCOLS.map((protocol) => (
                  <details className="emergency-pocket-protocol" key={protocol.title}>
                    <summary>
                      <span aria-hidden="true">{protocol.icon}</span>
                      <strong>{protocol.title}</strong>
                      <span className="emergency-pocket-expand" aria-hidden="true">+</span>
                    </summary>
                    <ol>
                      {protocol.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </details>
                ))}
                <p className="emergency-pocket-note">
                  Follow emergency dispatcher instructions. These pocket steps do not replace professional medical care.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
