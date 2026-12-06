import { useState } from 'react';
import './EvacuationFloorMap.css';

const FLOORS = [
  {
    id: 'ground',
    tab: 'Ground Floor (Main Quad & Assembly)',
    rooms: [
      'Reception', 'Security', 'Cafeteria', 'Student Services', 'Dining Hall',
      'Main Quad Access', 'Health Room', 'Auditorium', 'Facilities', 'Assembly Lobby',
    ],
  },
  {
    id: 'floor1',
    tab: 'Floor 1 (Classrooms & Admin)',
    rooms: [
      'Classroom 101', 'Classroom 102', 'Admin Office', 'Faculty Room', 'Records',
      'Classroom 103', 'Classroom 104', 'Lecture Hall', 'Staff Lounge', 'Meeting Room',
    ],
  },
  {
    id: 'floor2',
    tab: 'Floor 2 (Computer Labs & Library)',
    rooms: [
      'Computer Lab 1', 'Computer Lab 2', 'Library', 'Reading Room', 'Safe Refuge Terrace',
      'Project Lab', 'Server Lab', 'Media Centre', 'Study Hall', 'Seminar Room',
    ],
  },
];

const SCENARIOS = [
  { id: 'normal', label: 'Normal View' },
  { id: 'fire', label: '🔥 Fire in East Wing' },
  { id: 'earthquake', label: '🏚️ Seismic / Earthquake Egress' },
  { id: 'flood', label: '🌊 Flash Flood (Vertical Escape)' },
];

const ROOM_POSITIONS = [280, 380, 480, 580, 680];

const HOTSPOTS = [
  { id: 'assembly', x: 85, y: 307, icon: '📍', label: 'Assembly Point', tip: 'Proceed to the open football assembly zone and check in with your floor marshal.' },
  { id: 'extinguisher', x: 315, y: 273, icon: '🧯', label: 'Fire Extinguisher', tip: 'Use an extinguisher only if the fire is small, you are trained, and a clear exit remains behind you.' },
  { id: 'firstaid', x: 650, y: 273, icon: '⛑️', label: 'First-Aid Station', tip: 'Report injuries to the first-aid team at the campus health room after reaching a safe area.' },
  { id: 'blocked-exit', x: 830, y: 272, icon: '⚠️', label: 'Blocked Exit / Stairwell B', tip: 'If Stairwell B is blocked, smoky, or shaking, do not enter it—use the other clear marked stairwell.' },
];

function MapHotspot({ spot, onSelect }) {
  const activate = () => onSelect(spot);
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  };

  return (
    <g
      className="evac-map-hotspot"
      role="button"
      tabIndex="0"
      aria-label={`${spot.label}: show safety tip`}
      onClick={activate}
      onKeyDown={handleKeyDown}
    >
      <circle cx={spot.x} cy={spot.y} r="36" className="evac-map-hotspot__hit-area" />
      <circle cx={spot.x} cy={spot.y} r="17" className="evac-map-hotspot__circle" />
      <text x={spot.x} y={spot.y + 5} textAnchor="middle" className="evac-map-hotspot__icon">{spot.icon}</text>
      <title>{spot.label}</title>
    </g>
  );
}

export default function EvacuationFloorMap() {
  const [floorId, setFloorId] = useState('ground');
  const [scenario, setScenario] = useState('normal');
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const floor = FLOORS.find((item) => item.id === floorId) || FLOORS[0];
  const isAlert = scenario !== 'normal';
  const isFire = scenario === 'fire';
  const isEarthquake = scenario === 'earthquake';
  const isFlood = scenario === 'flood';

  const getRoomCenter = (index) => ({
    x: ROOM_POSITIONS[index % 5] + 46,
    y: index < 5 ? 165 : 375,
  });

  const renderEvacuationRoutes = () => {
    if (isFire) {
      return (
        <path
          className="evac-map-route evac-map-route--animated"
          d="M 625 273 L 315 273 L 230 273 L 230 315 L 165 315 L 130 315 L 130 290"
          markerEnd="url(#evacArrowGreen)"
        />
      );
    }
    if (isEarthquake) {
      return (
        <g className="evac-map-route-group">
          <path className="evac-map-route evac-map-route--animated" d="M 430 273 L 230 273 L 230 315 L 160 315 L 125 315 L 125 290" markerEnd="url(#evacArrowGreen)" />
          <path className="evac-map-route evac-map-route--secondary" d="M 690 273 L 830 273 L 900 273 L 900 480 L 155 480 L 145 315" markerEnd="url(#evacArrowGreen)" />
        </g>
      );
    }
    return null;
  };

  return (
    <section className="evac-map-card" aria-labelledby="evac-map-title">
      <header className="evac-map-card__header">
        <div>
          <span className="evac-map-card__eyebrow">Campus safety blueprint</span>
          <h2 id="evac-map-title">🗺️ Interactive Campus Floor Blueprint</h2>
          <p>Choose a floor and scenario to review exits, safe routes, and response points.</p>
        </div>
        <span className="evac-map-card__compass" aria-label="North">N ↑</span>
      </header>

      <div className="evac-map-tabs" role="tablist" aria-label="Building floors">
        {FLOORS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={floorId === item.id}
            className={floorId === item.id ? 'evac-map-tab is-active' : 'evac-map-tab'}
            onClick={() => setFloorId(item.id)}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <div className="evac-map-scenarios" role="group" aria-label="Emergency scenario">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={scenario === item.id}
            className={`evac-map-scenario${scenario === item.id ? ' is-active' : ''}${item.id === 'fire' && scenario === 'fire' ? ' is-fire' : ''}`}
            onClick={() => {
              setScenario(item.id);
              setSelectedHotspot(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="evac-map-scroll" tabIndex="0" aria-label="Scrollable floor plan">
        <svg
          className="evac-map-svg"
          viewBox="0 0 1000 560"
          role="img"
          aria-labelledby="evac-map-svg-title evac-map-svg-desc"
          preserveAspectRatio="xMidYMid meet"
        >
          <title id="evac-map-svg-title">{floor.tab} evacuation map</title>
          <desc id="evac-map-svg-desc">
            Architectural floor plan with labeled rooms, central corridor, two fire stairwells, passenger elevators, safety equipment, and the outdoor assembly zone.
          </desc>
          <defs>
            <marker id="evacArrowGreen" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L10,5 L0,10 z" fill="#16a34a" />
            </marker>
            <marker id="evacArrowUp" markerWidth="10" markerHeight="10" refX="5" refY="2" orient="0" markerUnits="strokeWidth">
              <path d="M0,10 L5,0 L10,10 z" fill="#16a34a" />
            </marker>
            <filter id="evacRouteGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="1000" height="560" rx="18" fill="#edf3f7" />
          <text x="34" y="45" className="evac-map-svg__north">N ↑</text>

          <g className="evac-map-assembly">
            <rect x="20" y="215" width="138" height="118" rx="12" />
            <path d="M32 278 Q52 263 72 278 T112 278 T152 278" />
            <text x="89" y="245" textAnchor="middle" className="evac-map-svg__small">OPEN FOOTBALL</text>
            <text x="89" y="262" textAnchor="middle" className="evac-map-svg__small">ASSEMBLY ZONE</text>
          </g>

          <rect className="evac-map-building" x="180" y="90" width="700" height="360" rx="8" />
          <text x="276" y="78" className="evac-map-svg__wing">WEST WING</text>
          <text x="696" y="78" className="evac-map-svg__wing">EAST WING</text>
          <text x="188" y="472" className="evac-map-svg__floor">{floor.tab}</text>

          {floor.rooms.map((room, index) => {
            const x = ROOM_POSITIONS[index % 5];
            const y = index < 5 ? 110 : 325;
            const refugeRoom = floorId === 'floor2' && index === 4;
            const lines = room.split(' ');
            const mid = Math.ceil(lines.length / 2);
            return (
              <g key={`${floor.id}-${room}`} className={refugeRoom && isFlood ? 'evac-map-room evac-map-room--refuge' : 'evac-map-room'}>
                <rect x={x} y={y} width="92" height="100" rx="5" />
                <text x={x + 46} y={y + 43} textAnchor="middle" className="evac-map-svg__room">
                  {lines.length > 1 ? (
                    <>
                      <tspan x={x + 46} dy="-7">{lines.slice(0, mid).join(' ')}</tspan>
                      <tspan x={x + 46} dy="16">{lines.slice(mid).join(' ')}</tspan>
                    </>
                  ) : room}
                </text>
                {refugeRoom && isFlood && <text x={x + 46} y={y + 82} textAnchor="middle" className="evac-map-svg__refuge">SAFE REFUGE</text>}
              </g>
            );
          })}

          <rect className="evac-map-corridor" x="270" y="235" width="520" height="80" rx="5" />
          <text x="405" y="282" textAnchor="middle" className="evac-map-svg__corridor-label">CENTRAL CORRIDOR</text>

          <g className={isFire ? 'evac-map-stair evac-map-stair--hazard' : 'evac-map-stair'}>
            <rect x="190" y="230" width="78" height="90" rx="5" />
            <path d="M200 301 h58 M200 291 h58 M200 281 h58 M200 271 h58 M200 261 h58 M200 251 h58" />
            <text x="229" y="244" textAnchor="middle" className="evac-map-svg__stair-label">FIRE EXIT</text>
            <text x="229" y="314" textAnchor="middle" className="evac-map-svg__stair-name">STAIR A</text>
          </g>
          <g className={isFire ? 'evac-map-stair evac-map-stair--hazard' : 'evac-map-stair'}>
            <rect x="792" y="230" width="78" height="90" rx="5" />
            <path d="M802 301 h58 M802 291 h58 M802 281 h58 M802 271 h58 M802 261 h58 M802 251 h58" />
            <text x="831" y="244" textAnchor="middle" className="evac-map-svg__stair-label">FIRE EXIT</text>
            <text x="831" y="314" textAnchor="middle" className="evac-map-svg__stair-name">STAIR B</text>
          </g>

          <g className="evac-map-elevators">
            <rect x="472" y="252" width="34" height="44" rx="3" />
            <rect x="514" y="252" width="34" height="44" rx="3" />
            <path d="M489 259 v30 M531 259 v30 M484 264 l5-5 5 5 M526 264 l5-5 5 5" />
            <text x="510" y="230" textAnchor="middle" className="evac-map-svg__small">PASSENGER ELEVATORS</text>
          </g>
          {isAlert && (
            <g className="evac-map-elevator-warning">
              <rect x="437" y="290" width="146" height="25" rx="6" />
              <text x="510" y="307" textAnchor="middle">
                {isFlood ? 'AVOID LIFTS IN FLOODED AREAS' : 'DO NOT USE IN FIRE/QUAKE'}
              </text>
              <path d="M474 251 L505 286 M505 251 L474 286 M516 251 L547 286 M547 251 L516 286" className="evac-map-elevator-cross" />
            </g>
          )}

          {isFire && (
            <g className="evac-map-fire-zone">
              <rect x="530" y="90" width="350" height="360" />
              <text x="700" y="106" textAnchor="middle">EAST WING HAZARD ZONE</text>
            </g>
          )}

          {isEarthquake && (
            <g className="evac-map-quake-safety">
              <rect x="270" y="90" width="520" height="10" />
              <rect x="270" y="440" width="520" height="10" />
              <text x="530" y="105" textAnchor="middle">GLASS FACADE — KEEP CLEAR</text>
              {floor.rooms.map((_, index) => {
                const center = getRoomCenter(index);
                return (
                  <g key={`cover-${index}`} className="evac-map-cover-zone">
                    <rect x={center.x - 26} y={center.y - 20} width="52" height="16" rx="3" />
                    <text x={center.x} y={center.y - 8} textAnchor="middle">COVER</text>
                  </g>
                );
              })}
            </g>
          )}

          {isFlood && (
            <g className="evac-map-flood-zone">
              {floorId === 'ground' && (
                <>
                  <rect x="180" y="90" width="700" height="360" />
                  <path d="M180 150 Q220 137 260 150 T340 150 T420 150 T500 150 T580 150 T660 150 T740 150 T820 150 T880 150" />
                  <text x="530" y="190" textAnchor="middle">GROUND FLOOR &amp; BASEMENT FLOODED</text>
                </>
              )}
              {floorId !== 'floor2' && (
                <g className="evac-map-up-routes">
                  <path d="M905 410 L905 150" markerEnd="url(#evacArrowUp)" />
                  <path d="M934 410 L934 150" markerEnd="url(#evacArrowUp)" />
                  <text x="917" y="435" textAnchor="middle">UP TO FLOOR 2</text>
                </g>
              )}
            </g>
          )}

          {renderEvacuationRoutes()}
          {HOTSPOTS.map((spot) => <MapHotspot key={spot.id} spot={spot} onSelect={setSelectedHotspot} />)}

          {isFlood && floorId === 'floor2' && (
            <g className="evac-map-terrace">
              <rect x="675" y="108" width="102" height="102" rx="5" />
              <text x="726" y="151" textAnchor="middle">SAFE</text>
              <text x="726" y="169" textAnchor="middle">REFUGE</text>
              <text x="726" y="187" textAnchor="middle">TERRACE</text>
            </g>
          )}

          {scenario === 'normal' && (
            <g className="evac-map-normal-note">
              <rect x="354" y="500" width="292" height="30" rx="15" />
              <text x="500" y="520" textAnchor="middle">NORMAL VIEW · Routes shown by floor marshal</text>
            </g>
          )}
        </svg>
      </div>

      <div className="evac-map-legend" aria-label="Map legend">
        <span><i className="evac-map-legend__route" /> Evacuation route</span>
        <span><i className="evac-map-legend__hazard" /> Hazard area</span>
        <span>🧯 Fire extinguisher</span>
        <span>⛑️ First aid</span>
      </div>

      <div className={selectedHotspot ? 'evac-map-tip is-selected' : 'evac-map-tip'} role="status" aria-live="polite">
        {selectedHotspot ? (
          <>
            <strong>{selectedHotspot.label}:</strong> {selectedHotspot.tip}
          </>
        ) : (
          'Select a map pin for a concise safety tip. In an actual emergency, follow campus wardens and official instructions.'
        )}
      </div>
      <p className="evac-map-mobile-hint">On a small screen, swipe the plan horizontally to view all details.</p>
    </section>
  );
}
