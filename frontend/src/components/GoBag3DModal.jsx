import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { submitGoBagResult } from '../api.js';
import './GoBag3DModal.css';

const GO_BAG_ITEMS = [
  { id: 'flashlight', icon: '🔦', shortName: 'Flashlight', name: 'Waterproof LED Flashlight & Batteries', weight: 0.4, essential: true, reason: 'Reliable light for power outages and evacuation.' },
  { id: 'first-aid', icon: '🩹', shortName: 'First-Aid', name: 'Sterile First-Aid Kit & Antiseptic Gauze', weight: 0.6, essential: true, reason: 'Treat minor injuries while waiting for help.' },
  { id: 'water', icon: '💧', shortName: 'Water', name: 'Sealed Drinking Water & ORS Packets', weight: 1.5, essential: true, reason: 'Supports hydration during a 72-hour disruption.' },
  { id: 'whistle', icon: '📢', shortName: 'Whistle', name: 'Emergency Rescue Whistle', weight: 0.1, essential: true, reason: 'Signals rescuers without draining phone power.' },
  { id: 'power-bank', icon: '🔋', shortName: 'Power Bank', name: 'Charged 20,000mAh Power Bank & Cable', weight: 0.4, essential: true, reason: 'Keeps a phone available for alerts and contacts.' },
  { id: 'id-pouch', icon: '📄', shortName: 'ID Pouch', name: 'Waterproof ID & Emergency Contacts Pouch', weight: 0.2, essential: true, reason: 'Protects identification and critical contact details.' },
  { id: 'masks', icon: '😷', shortName: 'N95 Masks', name: 'N95 Dust Masks & Wet Wipes', weight: 0.2, essential: true, reason: 'Helps reduce dust exposure and supports hygiene.' },
  { id: 'rations', icon: '🍫', shortName: 'Dry Rations', name: 'High-Energy Dry Rations / Protein Bars', weight: 0.8, essential: true, reason: 'Compact food for an extended emergency.' },
  { id: 'laptop', icon: '💻', shortName: 'Gaming Laptop', name: 'Heavy Gaming Laptop & Cooling Pad', weight: 3.2, essential: false, risk: 'Adds substantial weight and slows evacuation.' },
  { id: 'candles', icon: '🕯️', shortName: 'Candle', name: 'Scented Wax Candles & Matchbox', weight: 0.5, essential: false, risk: 'Open flame can ignite nearby materials or fuel vapors.' },
  { id: 'perfume', icon: '👠', shortName: 'Perfume', name: 'Glass Perfume & Makeup Box', weight: 1.2, essential: false, risk: 'Fragile glass and nonessential contents add avoidable weight.' },
  { id: 'console', icon: '🎮', shortName: 'Game Console', name: 'Gaming Console & Board Games', weight: 2.0, essential: false, risk: 'Bulky entertainment equipment takes space from emergency supplies.' },
];

const ITEM_BY_ID = new Map(GO_BAG_ITEMS.map((item) => [item.id, item]));
const ESSENTIAL_COUNT = GO_BAG_ITEMS.filter((item) => item.essential).length;
const CHALLENGE_LENGTH_SECONDS = 45;
const CHALLENGE_SCENARIOS = [
  {
    id: 'earthquake',
    title: '🏚️ Earthquake & Gas Leak Alert',
    description: 'Avoid all open flames. Packing candles triggers an instant explosion penalty.',
    priorityItems: ['flashlight', 'first-aid', 'water', 'whistle'],
  },
  {
    id: 'flood',
    title: '🌊 Flash Flood Rising',
    description: 'Prioritize dry identification, a rescue signal, and compact food.',
    priorityItems: ['id-pouch', 'whistle', 'rations'],
  },
  {
    id: 'blackout',
    title: '🔥 High-Rise Power Blackout',
    description: 'Prioritize reliable light, respiratory protection, and phone power.',
    priorityItems: ['flashlight', 'masks', 'power-bank'],
  },
];

function addBox(group, size, position, color, options = {}) {
  const geometry = new THREE.BoxGeometry(...size);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.62,
    metalness: options.metalness ?? 0,
    transparent: options.opacity !== undefined,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCylinder(group, radiusTop, radiusBottom, height, position, color, options = {}) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 18);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.52,
    metalness: options.metalness ?? 0,
    transparent: options.opacity !== undefined,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function addSphere(group, radius, position, color, options = {}) {
  const geometry = new THREE.SphereGeometry(radius, 16, 12);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.4,
    metalness: options.metalness ?? 0,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function createItemModel(item) {
  const group = new THREE.Group();
  group.userData.itemId = item.id;

  if (item.id === 'flashlight') {
    const body = addCylinder(group, 0.13, 0.13, 0.72, [0, 0, 0], 0xfacc15, { metalness: 0.2 });
    body.rotation.z = Math.PI / 2;
    const head = addCylinder(group, 0.2, 0.16, 0.18, [0.42, 0, 0], 0x1e293b, { metalness: 0.55 });
    head.rotation.z = Math.PI / 2;
    const lens = addCylinder(group, 0.13, 0.13, 0.025, [0.52, 0, 0], 0xfef08a, { emissive: 0xffd84d, emissiveIntensity: 1.4 });
    lens.rotation.z = Math.PI / 2;
    addBox(group, [0.12, 0.23, 0.25], [-0.2, 0, 0], 0x111827, { metalness: 0.3 });
  } else if (item.id === 'first-aid') {
    addBox(group, [0.78, 0.5, 0.32], [0, 0, 0], 0xf8fafc, { roughness: 0.42 });
    addBox(group, [0.12, 0.35, 0.025], [0, 0, 0.174], 0xdc2626);
    addBox(group, [0.36, 0.12, 0.025], [0, 0, 0.175], 0xdc2626);
    addBox(group, [0.18, 0.055, 0.04], [0, 0.29, 0], 0x94a3b8);
  } else if (item.id === 'water') {
    addCylinder(group, 0.21, 0.23, 0.74, [0, -0.01, 0], 0x38bdf8, { opacity: 0.72, roughness: 0.2 });
    addCylinder(group, 0.13, 0.13, 0.13, [0, 0.43, 0], 0x2563eb);
    addCylinder(group, 0.1, 0.1, 0.1, [0, 0.55, 0], 0xfacc15);
    addBox(group, [0.3, 0.18, 0.025], [0, -0.02, 0.219], 0xd7edf2);
    addBox(group, [0.13, 0.06, 0.03], [0, -0.02, 0.24], 0x0284c7);
  } else if (item.id === 'whistle') {
    const body = addCylinder(group, 0.12, 0.1, 0.58, [0, 0, 0], 0xcbd5e1, { metalness: 0.85, roughness: 0.25 });
    body.rotation.z = Math.PI / 2;
    addCylinder(group, 0.14, 0.14, 0.1, [0.27, 0, 0], 0x94a3b8, { metalness: 0.9 });
    addSphere(group, 0.13, [-0.3, 0, 0], 0xcbd5e1, { metalness: 0.85 });
  } else if (item.id === 'power-bank') {
    addBox(group, [0.72, 0.42, 0.25], [0, 0, 0], 0x334155, { roughness: 0.3, metalness: 0.45 });
    addBox(group, [0.34, 0.035, 0.02], [0, 0.06, 0.137], 0x0f172a);
    for (let index = 0; index < 3; index += 1) {
      addSphere(group, 0.025, [-0.12 + index * 0.12, 0.06, 0.16], 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.7 });
    }
    addBox(group, [0.1, 0.07, 0.035], [0.25, -0.12, 0.14], 0x111827);
  } else if (item.id === 'id-pouch') {
    addBox(group, [0.66, 0.5, 0.12], [0, 0, 0], 0xfde68a, { opacity: 0.92, roughness: 0.35 });
    addBox(group, [0.48, 0.29, 0.025], [0, 0, 0.075], 0xf8fafc);
    addBox(group, [0.25, 0.05, 0.025], [0, 0.08, 0.092], 0x255d69);
    addBox(group, [0.31, 0.025, 0.025], [0, -0.02, 0.092], 0x94a3b8);
  } else if (item.id === 'masks') {
    addBox(group, [0.58, 0.45, 0.24], [0, 0, 0], 0xf8fafc);
    addBox(group, [0.36, 0.2, 0.03], [0, 0, 0.13], 0xd7edf2);
    addBox(group, [0.32, 0.025, 0.025], [0, 0.04, 0.15], 0x6eadbc);
    addBox(group, [0.32, 0.025, 0.025], [0, -0.04, 0.15], 0x6eadbc);
    addBox(group, [0.08, 0.05, 0.03], [0, -0.19, 0.15], 0x38bdf8);
  } else if (item.id === 'rations') {
    addBox(group, [0.7, 0.38, 0.28], [0, 0, 0], 0xb45309, { metalness: 0.12, roughness: 0.35 });
    addBox(group, [0.48, 0.18, 0.025], [0, 0, 0.15], 0xfef3c7);
    addBox(group, [0.3, 0.045, 0.03], [0, 0.02, 0.17], 0x92400e);
  } else if (item.id === 'laptop') {
    addBox(group, [0.82, 0.07, 0.62], [0, -0.18, 0], 0x1f2937, { metalness: 0.6, roughness: 0.3 });
    addBox(group, [0.78, 0.52, 0.055], [0, 0.08, -0.27], 0x334155, { metalness: 0.45, roughness: 0.25 });
    addBox(group, [0.68, 0.41, 0.02], [0, 0.08, -0.235], 0x0f172a, { emissive: 0x0ea5e9, emissiveIntensity: 0.3 });
    addBox(group, [0.54, 0.025, 0.03], [0, -0.18, 0.14], 0x64748b);
  } else if (item.id === 'candles') {
    addCylinder(group, 0.14, 0.14, 0.52, [-0.17, 0, 0], 0xf8e7bf);
    addCylinder(group, 0.13, 0.13, 0.42, [0.18, -0.04, 0], 0xf1d79d);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.23, 12), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.2 }));
    flame.position.set(-0.17, 0.37, 0);
    group.add(flame);
    addBox(group, [0.22, 0.13, 0.22], [0.39, -0.22, 0], 0xdc2626);
  } else if (item.id === 'perfume') {
    addBox(group, [0.42, 0.52, 0.32], [0, -0.04, 0], 0xfbcfe8, { opacity: 0.72, roughness: 0.16, metalness: 0.12 });
    addBox(group, [0.18, 0.15, 0.18], [0, 0.31, 0], 0xf8fafc, { opacity: 0.75, roughness: 0.15 });
    addCylinder(group, 0.09, 0.09, 0.13, [0, 0.45, 0], 0xc084fc, { metalness: 0.4 });
    addBox(group, [0.18, 0.12, 0.02], [0, -0.04, 0.17], 0xf9a8d4);
  } else if (item.id === 'console') {
    addBox(group, [0.74, 0.45, 0.36], [0, 0, 0], 0x475569, { metalness: 0.48, roughness: 0.32 });
    addBox(group, [0.48, 0.08, 0.03], [0, -0.02, 0.2], 0x1e293b);
    addSphere(group, 0.055, [-0.2, 0.08, 0.22], 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.5 });
    addSphere(group, 0.055, [0.2, 0.08, 0.22], 0xf97316);
    addBox(group, [0.17, 0.17, 0.12], [0.35, -0.3, 0.03], 0xfef3c7);
  }

  const orbitHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 8, 32),
    new THREE.MeshBasicMaterial({ color: item.essential ? 0x6eadbc : 0xef4444 }),
  );
  orbitHalo.rotation.x = Math.PI / 2;
  orbitHalo.position.y = -0.48;
  group.add(orbitHalo);

  return group;
}

function createItemLabel(item, index) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas labels are unavailable in this browser.');

  context.fillStyle = '#1e293b';
  context.strokeStyle = item.essential ? '#0d9488' : '#ef4444';
  context.lineWidth = 6;
  context.beginPath();
  context.roundRect(4, 4, 504, 120, 26);
  context.fill();
  context.stroke();
  context.textBaseline = 'middle';
  context.font = '48px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  context.fillStyle = '#ffffff';
  context.fillText(item.icon, 24, 66);
  context.font = 'bold 42px Arial, sans-serif';
  context.fillText(item.shortName, 104, 67, 380);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.22, 0.32, 1);
  sprite.position.set(0, 0.78 + (index % 4) * 0.3, 0);
  sprite.renderOrder = 20;
  return sprite;
}

function createBackpack() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.72, 0.88, 5, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 }),
  );
  body.scale.set(1.05, 1, 0.62);
  body.position.set(0, 1.22, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  addBox(group, [1.12, 0.66, 0.32], [0, 0.82, 0.46], 0x334155);
  addBox(group, [0.9, 0.36, 0.27], [0, 0.31, 0.49], 0x1e293b);
  addBox(group, [0.76, 0.08, 0.34], [0, 1.98, 0.02], 0xfef5dc);
  const topFlap = addBox(group, [0.9, 0.12, 0.52], [0, 2.12, 0.18], 0x1e293b);
  topFlap.rotation.x = -0.5;
  addBox(group, [0.78, 0.055, 0.08], [0, 2.04, 0.38], 0xd97706);
  addBox(group, [0.14, 1.4, 0.13], [-0.48, 1.23, 0.42], 0xd97706);
  addBox(group, [0.14, 1.4, 0.13], [0.48, 1.23, 0.42], 0xd97706);
  addBox(group, [0.42, 0.3, 0.07], [0, 1.34, 0.66], 0x0d9488);
  addBox(group, [0.62, 0.045, 0.035], [0, 0.67, 0.65], 0x0d9488);
  addBox(group, [0.07, 0.22, 0.025], [0, 1.34, 0.705], 0xfffbeb);
  addBox(group, [0.22, 0.06, 0.025], [0, 1.34, 0.705], 0xfffbeb);
  addBox(group, [0.045, 0.36, 0.055], [0, 2.0, 0.34], 0xe8c973);
  return group;
}

export default function GoBag3DModal({ user, onClose, onUserUpdate }) {
  const viewportRef = useRef(null);
  const itemGroupsRef = useRef(new Map());
  const packedItemsRef = useRef(new Set());
  const toggleItemRef = useRef(null);
  const challengeStatusRef = useRef('ready');
  const activeScenarioRef = useRef(null);
  const remainingSecondsRef = useRef(CHALLENGE_LENGTH_SECONDS);
  const explosionPenaltyRef = useRef(false);
  const evaluatedRef = useRef(false);
  const isSyncingRef = useRef(false);
  const evaluateKitRef = useRef(null);
  const audioContextRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const scoreRef = useRef(Number(user?.totalScore) || 0);
  const ringRef = useRef(null);
  const pulseUntilRef = useRef(0);
  const [packedItems, setPackedItems] = useState(new Set());
  const [evaluation, setEvaluation] = useState(null);
  const [syncState, setSyncState] = useState('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [graphicsError, setGraphicsError] = useState('');
  const [challengeStatus, setChallengeStatus] = useState('ready');
  const [activeScenario, setActiveScenario] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(CHALLENGE_LENGTH_SECONDS);
  const [explosionPenalty, setExplosionPenalty] = useState(false);
  const [challengeAlert, setChallengeAlert] = useState('');

  packedItemsRef.current = packedItems;
  onCloseRef.current = onClose;
  challengeStatusRef.current = challengeStatus;
  activeScenarioRef.current = activeScenario;
  remainingSecondsRef.current = remainingSeconds;
  explosionPenaltyRef.current = explosionPenalty;
  isSyncingRef.current = isSyncing;
  if (user?.totalScore !== undefined) scoreRef.current = Number(user.totalScore) || 0;

  const packedList = useMemo(
    () => GO_BAG_ITEMS.filter((item) => packedItems.has(item.id)),
    [packedItems],
  );
  const liveWeight = packedList.reduce((total, item) => total + item.weight, 0);
  const isOverweight = liveWeight > 5;

  const playPackSound = (isHazard) => {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new AudioContextConstructor();
    }

    const audioContext = audioContextRef.current;
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch((error) => console.error('Could not resume go-bag audio:', error));
    }
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const startTime = audioContext.currentTime;
    oscillator.type = isHazard ? 'square' : 'sine';
    oscillator.frequency.setValueAtTime(isHazard ? 145 : 720, startTime);
    if (!isHazard) oscillator.frequency.exponentialRampToValueAtTime(980, startTime + 0.12);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(isHazard ? 0.035 : 0.025, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + (isHazard ? 0.18 : 0.2));
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + (isHazard ? 0.19 : 0.21));
  };

  const togglePackedItem = (itemId) => {
    if (challengeStatusRef.current !== 'active' || isSyncingRef.current) return;
    const item = ITEM_BY_ID.get(itemId);
    if (!item) return;

    const wasPacked = packedItemsRef.current.has(itemId);
    const nextPacked = new Set(packedItemsRef.current);
    if (wasPacked) nextPacked.delete(itemId);
    else nextPacked.add(itemId);
    packedItemsRef.current = nextPacked;

    let triggeredExplosion = false;
    if (
      !wasPacked
      && itemId === 'candles'
      && activeScenarioRef.current?.id === 'earthquake'
      && !explosionPenaltyRef.current
    ) {
      triggeredExplosion = true;
      explosionPenaltyRef.current = true;
      setExplosionPenalty(true);
      setChallengeAlert('💥 Gas leak ignition! Instant -10 point explosion penalty. Remove the candles and never use an open flame near a suspected leak.');
    } else if (!wasPacked && !item.essential) {
      setChallengeAlert(`⚠️ Hazard trap packed: ${item.name}. A -10 point penalty will apply.`);
    } else if (explosionPenaltyRef.current) {
      setChallengeAlert('💥 Gas ignition penalty recorded for this challenge. Removing the candles does not reverse the incident.');
    } else {
      setChallengeAlert('');
    }
    playPackSound(!wasPacked && (!item.essential || triggeredExplosion));

    const itemGroup = itemGroupsRef.current.get(itemId);
    if (itemGroup) {
      const target = wasPacked ? itemGroup.userData.homePosition : new THREE.Vector3(0, 0.8, 0);
      itemGroup.userData.isPacked = !wasPacked;
      itemGroup.userData.animationFrom = itemGroup.position.clone();
      itemGroup.userData.animationTo = target.clone();
      itemGroup.userData.scaleFrom = itemGroup.scale.clone();
      itemGroup.userData.scaleTo = new THREE.Vector3(wasPacked ? 0.92 : 0.01, wasPacked ? 0.92 : 0.01, wasPacked ? 0.92 : 0.01);
      itemGroup.userData.isDragging = false;
      itemGroup.userData.animationProgress = 0;
      pulseUntilRef.current = performance.now() + 700;
    }

    setPackedItems(nextPacked);
    setEvaluation(null);
    setSyncState('idle');
    setSyncMessage('');
  };
  toggleItemRef.current = togglePackedItem;

  const startChallenge = () => {
    const scenario = CHALLENGE_SCENARIOS[Math.floor(Math.random() * CHALLENGE_SCENARIOS.length)];
    const emptyKit = new Set();
    packedItemsRef.current = emptyKit;
    setPackedItems(emptyKit);
    itemGroupsRef.current.forEach((itemGroup) => {
      itemGroup.userData.isPacked = false;
      itemGroup.userData.animationFrom = itemGroup.position.clone();
      itemGroup.userData.animationTo = itemGroup.userData.homePosition.clone();
      itemGroup.userData.scaleFrom = itemGroup.scale.clone();
      itemGroup.userData.scaleTo = new THREE.Vector3(0.92, 0.92, 0.92);
      itemGroup.userData.animationProgress = 0;
      itemGroup.userData.isDragging = false;
    });
    activeScenarioRef.current = scenario;
    remainingSecondsRef.current = CHALLENGE_LENGTH_SECONDS;
    explosionPenaltyRef.current = false;
    evaluatedRef.current = false;
    setActiveScenario(scenario);
    setRemainingSeconds(CHALLENGE_LENGTH_SECONDS);
    setExplosionPenalty(false);
    setChallengeAlert('');
    setEvaluation(null);
    setSyncState('idle');
    setSyncMessage('');
    challengeStatusRef.current = 'active';
    setChallengeStatus('active');
  };

  useEffect(() => {
    if (challengeStatus !== 'active') return undefined;
    const timerId = window.setInterval(() => {
      if (challengeStatusRef.current !== 'active') return;
      const nextSeconds = Math.max(0, remainingSecondsRef.current - 1);
      remainingSecondsRef.current = nextSeconds;
      setRemainingSeconds(nextSeconds);
      if (nextSeconds === 0) {
        challengeStatusRef.current = 'complete';
        setChallengeStatus('complete');
        setChallengeAlert('⏱️ Time is up. Your kit has been evaluated automatically.');
        evaluateKitRef.current?.();
      }
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [challengeStatus]);

  useEffect(() => () => {
    const audioContext = audioContextRef.current;
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close().catch((error) => console.error('Could not close go-bag audio:', error));
    }
  }, []);

  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);
    scene.fog = new THREE.FogExp2(0xe2e8f0, 0.02);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 3.2, 8.5);
    camera.lookAt(0, 0.4, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      setGraphicsError('');
    } catch (error) {
      setGraphicsError(`3D preview is unavailable in this browser: ${error.message}`);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.3));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(-4, 8, 6);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffe6b3, 1.8);
    rimLight.position.set(5, 4, -5);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0x6eadbc, 0.8, 18);
    fillLight.position.set(1, 3, 5);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.16;
    floor.receiveShadow = true;
    scene.add(floor);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.95, 1.95, 1.1, 80),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7, metalness: 0.08 }),
    );
    pedestal.position.y = -0.6;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowContext = shadowCanvas.getContext('2d');
    if (!shadowContext) throw new Error('Canvas shadows are unavailable in this browser.');
    const shadowGradient = shadowContext.createRadialGradient(64, 64, 4, 64, 64, 64);
    shadowGradient.addColorStop(0, 'rgba(30, 41, 59, 0.24)');
    shadowGradient.addColorStop(1, 'rgba(30, 41, 59, 0)');
    shadowContext.fillStyle = shadowGradient;
    shadowContext.fillRect(0, 0, 128, 128);
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    shadowTexture.colorSpace = THREE.SRGBColorSpace;
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.8),
      new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.04;
    scene.add(contactShadow);

    [
      { radius: 1.72, tube: 0.035, color: 0x255d69 },
      { radius: 1.88, tube: 0.022, color: 0xe8c973 },
    ].forEach(({ radius, tube, color }) => {
      const accentRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 8, 96),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, metalness: 0.3, roughness: 0.35 }),
      );
      accentRing.rotation.x = Math.PI / 2;
      accentRing.position.y = -0.035;
      scene.add(accentRing);
    });

    const productGroup = new THREE.Group();
    scene.add(productGroup);
    productGroup.add(createBackpack());

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.08, 1.2, 80),
      new THREE.MeshStandardMaterial({
        color: 0x6eadbc,
        emissive: 0x6eadbc,
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    productGroup.add(ring);
    ringRef.current = ring;
    const ringGlow = new THREE.PointLight(0x6eadbc, 0.75, 4);
    ringGlow.position.set(0, 0.18, 0);
    productGroup.add(ringGlow);

    GO_BAG_ITEMS.forEach((item, index) => {
      const angle = -Math.PI / 2 + (index / GO_BAG_ITEMS.length) * Math.PI * 2;
      const orbitPosition = new THREE.Vector3(
        Math.cos(angle) * 3.4,
        1 + Math.sin(angle) * 0.4,
        Math.sin(angle) * 2.4,
      );
      const itemGroup = createItemModel(item);
      itemGroup.position.copy(orbitPosition);
      itemGroup.scale.setScalar(0.92);
      itemGroup.userData.homePosition = orbitPosition.clone();
      itemGroup.userData.phase = index;
      itemGroup.userData.isPacked = packedItemsRef.current.has(item.id);
      itemGroup.add(createItemLabel(item, index));
      if (itemGroup.userData.isPacked) {
        itemGroup.position.set(0, 0.8, 0);
        itemGroup.scale.setScalar(0.01);
      }
      productGroup.add(itemGroup);
      itemGroupsRef.current.set(item.id, itemGroup);
    });
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const drag = {
      active: false,
      moved: false,
      x: 0,
      y: 0,
      previousX: 0,
      previousY: 0,
      itemId: null,
      itemGroup: null,
      dragPlane: new THREE.Plane(),
      offset: new THREE.Vector3(),
    };
    const canvas = renderer.domElement;

    const getItemAtPointer = (event) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersections = raycaster.intersectObjects(
        [...itemGroupsRef.current.values()].filter((itemGroup) => !itemGroup.userData.isPacked),
        true,
      );
      for (const hit of intersections) {
        let target = hit.object;
        while (target && !target.userData.itemId) target = target.parent;
        if (target?.userData.itemId) return { target, point: hit.point.clone() };
      }
      return null;
    };

    const animateItemHome = (itemGroup) => {
      itemGroup.userData.isPacked = false;
      itemGroup.userData.animationFrom = itemGroup.position.clone();
      itemGroup.userData.animationTo = itemGroup.userData.homePosition.clone();
      itemGroup.userData.scaleFrom = itemGroup.scale.clone();
      itemGroup.userData.scaleTo = new THREE.Vector3(0.92, 0.92, 0.92);
      itemGroup.userData.animationProgress = 0;
    };

    const onPointerDown = (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      drag.active = true;
      drag.moved = false;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.previousX = event.clientX;
      drag.previousY = event.clientY;
      drag.itemId = null;
      drag.itemGroup = null;
      if (challengeStatusRef.current === 'active') {
        const hit = getItemAtPointer(event);
        if (hit) {
          const { target, point } = hit;
          productGroup.updateMatrixWorld(true);
          const worldOrigin = target.getWorldPosition(new THREE.Vector3());
          drag.dragPlane.setFromNormalAndCoplanarPoint(
            new THREE.Vector3(0, 1, 0),
            worldOrigin,
          );
          const planePoint = raycaster.ray.intersectPlane(drag.dragPlane, new THREE.Vector3()) || point;
          drag.itemId = target.userData.itemId;
          drag.itemGroup = target;
          drag.offset.copy(target.position).sub(productGroup.worldToLocal(planePoint));
          target.userData.isDragging = true;
        }
      }
      canvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!drag.active) return;
      const deltaX = event.clientX - drag.previousX;
      const deltaY = event.clientY - drag.previousY;
      if (Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) > 5) drag.moved = true;
      if (drag.itemGroup && drag.moved) {
        const bounds = canvas.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const worldPoint = raycaster.ray.intersectPlane(drag.dragPlane, new THREE.Vector3());
        if (worldPoint) {
          productGroup.updateMatrixWorld(true);
          drag.itemGroup.position.copy(productGroup.worldToLocal(worldPoint).add(drag.offset));
        }
      } else if (drag.moved) {
        productGroup.rotation.y += deltaX * 0.012;
        productGroup.rotation.x = THREE.MathUtils.clamp(productGroup.rotation.x + deltaY * 0.006, -0.35, 0.35);
      }
      drag.previousX = event.clientX;
      drag.previousY = event.clientY;
    };

    const onPointerUp = () => {
      if (!drag.active) return;
      drag.active = false;
      if (drag.itemGroup && drag.itemId) {
        const draggedItem = drag.itemGroup;
        draggedItem.userData.isDragging = false;
        if (drag.moved) {
          if (Math.hypot(draggedItem.position.x, draggedItem.position.z) < 1.3) {
            toggleItemRef.current?.(drag.itemId);
          } else {
            animateItemHome(draggedItem);
          }
        } else {
          toggleItemRef.current?.(drag.itemId);
        }
      }
      drag.itemId = null;
      drag.itemGroup = null;
    };

    const onPointerCancel = () => {
      if (drag.itemGroup) animateItemHome(drag.itemGroup);
      drag.active = false;
      drag.itemId = null;
      drag.itemGroup = null;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.zoom = Math.min(1.12, Math.max(0.9, camera.aspect / 1.55));
      camera.position.set(0, 3.2, 8.5);
      camera.lookAt(0, 0.4, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    resize();
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);
    if (!resizeObserver) window.addEventListener('resize', resize);

    let frameId = 0;
    let elapsed = 0;
    let lastFrameTime = performance.now();
    const animate = (frameTime) => {
      frameId = window.requestAnimationFrame(animate);
      const delta = Math.min(Math.max((frameTime - lastFrameTime) / 1000, 0), 0.05);
      lastFrameTime = frameTime;
      elapsed += delta;
      const now = performance.now();

      itemGroupsRef.current.forEach((itemGroup) => {
        if (itemGroup.userData.animationTo) {
          itemGroup.userData.animationProgress = Math.min(1, itemGroup.userData.animationProgress + delta / 0.55);
          const progress = itemGroup.userData.animationProgress;
          const eased = progress * progress * (3 - 2 * progress);
          itemGroup.position.lerpVectors(itemGroup.userData.animationFrom, itemGroup.userData.animationTo, eased);
          itemGroup.scale.lerpVectors(itemGroup.userData.scaleFrom, itemGroup.userData.scaleTo, eased);
          if (progress >= 1) {
            itemGroup.userData.animationTo = null;
          }
        } else if (!itemGroup.userData.isPacked && !itemGroup.userData.isDragging) {
          itemGroup.position.y = itemGroup.userData.homePosition.y + Math.sin(elapsed * 2 + itemGroup.userData.phase) * 0.15;
          itemGroup.rotation.y += 0.015;
        }
      });

      if (ringRef.current) {
        const packedWeight = [...packedItemsRef.current].reduce((sum, id) => sum + (ITEM_BY_ID.get(id)?.weight || 0), 0);
        const pulsing = now < pulseUntilRef.current;
        const ringColor = packedWeight > 5 ? 0xef4444 : pulsing ? 0x16a34a : 0x6eadbc;
        ringRef.current.material.color.setHex(ringColor);
        ringRef.current.material.emissive.setHex(ringColor);
        ringRef.current.scale.setScalar(pulsing ? 1 + Math.sin(elapsed * 18) * 0.06 : 1);
      }

      renderer.render(scene, camera);
    };
    animate(performance.now());

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => {
            material.map?.dispose();
            material.dispose();
          });
        } else {
          object.material?.map?.dispose();
          object.material?.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      itemGroupsRef.current.clear();
      ringRef.current = null;
    };
  }, []);

  const applyUpdatedUser = (totalScore) => {
    const updatedUser = { ...user, totalScore };
    scoreRef.current = totalScore;
    try {
      localStorage.setItem('sr_user', JSON.stringify(updatedUser));
    } catch (error) {
      setSyncMessage(`Score updated for this session, but could not be saved locally: ${error.message}`);
    }
    onUserUpdate?.(updatedUser);
  };

  const evaluateKit = async () => {
    if (isSyncingRef.current || evaluatedRef.current) return;
    if (challengeStatusRef.current === 'active') {
      challengeStatusRef.current = 'complete';
      setChallengeStatus('complete');
    }
    evaluatedRef.current = true;
    const selectedItems = GO_BAG_ITEMS.filter((item) => packedItemsRef.current.has(item.id));
    const essentials = selectedItems.filter((item) => item.essential);
    const hazards = selectedItems.filter((item) => !item.essential);
    const missingEssentials = GO_BAG_ITEMS.filter((item) => item.essential && !packedItemsRef.current.has(item.id));
    const avoidedHazards = GO_BAG_ITEMS.filter((item) => !item.essential && !packedItemsRef.current.has(item.id));
    const totalWeight = Math.round(selectedItems.reduce((sum, item) => sum + item.weight, 0) * 10) / 10;
    const overweight = totalWeight > 5;
    const timeRemaining = remainingSecondsRef.current;
    const timeBonus = Math.floor(timeRemaining / 5);
    const triggeredExplosion = explosionPenaltyRef.current;
    const priorityItems = activeScenarioRef.current?.priorityItems || [];
    const priorityCount = selectedItems.filter((item) => priorityItems.includes(item.id)).length;
    const netPoints = (essentials.length * 5)
      - (hazards.length * 10)
      - (overweight ? 10 : 0)
      - (triggeredExplosion ? 10 : 0)
      + timeBonus;
    const stars = essentials.length >= 5 && hazards.length === 0 && !overweight
      ? essentials.length >= 6 && priorityCount >= 2 && timeRemaining >= 10 ? 3 : 2
      : 1;
    const proposedTotal = Math.max(0, scoreRef.current + netPoints);
    const report = {
      essentials,
      hazards,
      missingEssentials,
      avoidedHazards,
      totalWeight,
      overweight,
      netPoints,
      stars,
      timeRemaining,
      timeBonus,
      triggeredExplosion,
      priorityCount,
      scenario: activeScenarioRef.current,
      totalScore: proposedTotal,
      packedItemIds: selectedItems.map((item) => item.id),
    };

    setEvaluation(report);
    setSyncState('syncing');
    setSyncMessage('Saving your kit score to your profile…');
    setIsSyncing(true);
    applyUpdatedUser(proposedTotal);

    try {
      const response = await submitGoBagResult({
        packedItemIds: report.packedItemIds,
        scenarioId: report.scenario?.id,
        timeRemaining: report.timeRemaining,
        explosionPenalty: report.triggeredExplosion,
      });
      if (typeof response.totalScore === 'number') {
        report.totalScore = response.totalScore;
        applyUpdatedUser(response.totalScore);
      }
      if (typeof response.netPoints === 'number') report.netPoints = response.netPoints;
      if (typeof response.stars === 'number') report.stars = response.stars;
      setEvaluation({ ...report });
      setSyncState('synced');
      setSyncMessage(`Score synced with your profile. ${response.netPoints >= 0 ? '+' : ''}${response.netPoints} pts applied.`);
    } catch (error) {
      setSyncState('offline');
      setSyncMessage(`Saved on this device; backend sync failed: ${error.message}`);
    } finally {
      setIsSyncing(false);
    }
  };
  evaluateKitRef.current = evaluateKit;

  const scoreText = syncState === 'synced'
    ? 'Synced'
    : syncState === 'syncing'
      ? 'Syncing…'
      : syncState === 'offline'
        ? 'Device only'
        : challengeStatus === 'active'
          ? 'Challenge in progress'
          : 'Ready to evaluate';

  return (
    <div className="go-bag-modal" role="dialog" aria-modal="true" aria-labelledby="go-bag-title">
      <div className="go-bag-dialog">
        <header className="go-bag-header">
          <div>
            <span className="go-bag-eyebrow">72-hour emergency preparation</span>
            <h2 id="go-bag-title">🎒 Interactive 3D Go-Bag Builder</h2>
            <p>Pack practical essentials, keep it under 5.0 kg, and leave hazards behind.</p>
          </div>
          <button type="button" className="go-bag-close" onClick={onClose} aria-label="Close 3D go-bag builder">×</button>
        </header>

        <div className="go-bag-workspace">
          <section className="go-bag-stage-card" aria-label="Interactive 3D emergency backpack">
            <div className="go-bag-stage-hud">
              <span className="go-bag-scenario-pill">
                {activeScenario ? activeScenario.title : '45-second emergency challenge'}
              </span>
              <span className={`go-bag-timer-pill${remainingSeconds <= 10 && challengeStatus === 'active' ? ' is-urgent' : ''}`}>
                ⏱️ {String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:{String(remainingSeconds % 60).padStart(2, '0')}
              </span>
              <span className={isOverweight ? 'go-bag-weight is-overweight' : 'go-bag-weight'}>
                ⚖️ {liveWeight.toFixed(1)} kg / 5.0 kg MAX
              </span>
              <span className="go-bag-packed-count">🎒 {packedItems.size} items</span>
            </div>
            <div className="go-bag-viewport" ref={viewportRef} />
            {graphicsError && <p className="go-bag-graphics-error" role="status">{graphicsError} You can still build and evaluate your kit from the checklist.</p>}
            <p className="go-bag-stage-hint">🖱️ Drag 3D items into the backpack • Click an item to pack • Drag empty space to rotate</p>
          </section>

          <aside className="go-bag-control-card">
            <div className="go-bag-control-heading">
              <div>
                <span className="go-bag-eyebrow">Choose your loadout</span>
                <h3>Kit Checklist <span>{packedItems.size}/12</span></h3>
              </div>
              <span className="go-bag-sync-state">{scoreText}</span>
            </div>

            <section className="go-bag-challenge-card" aria-live="polite">
              <div>
                <strong>{challengeStatus === 'active' ? activeScenario?.title : '45-Second 3D Emergency Pack Challenge'}</strong>
                <p>{challengeStatus === 'active'
                  ? activeScenario?.description
                  : challengeStatus === 'complete'
                    ? 'Challenge complete. Review your forensic kit report or start a fresh randomized alert.'
                    : 'Choose the right essentials for a randomized campus emergency before time runs out.'}</p>
              </div>
              {challengeStatus === 'active' ? (
                <span className="go-bag-challenge-live">● CHALLENGE LIVE</span>
              ) : (
                <button type="button" className="go-bag-start" onClick={startChallenge}>
                  {challengeStatus === 'complete' ? '↻ Restart Challenge' : 'Start 45s Challenge'}
                </button>
              )}
            </section>

            {challengeAlert && <p className="go-bag-challenge-alert" role="alert">{challengeAlert}</p>}

            <div className="go-bag-item-list">
              {GO_BAG_ITEMS.map((item) => {
                const isPacked = packedItems.has(item.id);
                const isPriority = activeScenario?.priorityItems.includes(item.id);
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`go-bag-item${isPacked ? ' is-packed' : ''}${item.essential ? '' : ' is-hazard'}${isPriority ? ' is-priority' : ''}`}
                    onClick={() => togglePackedItem(item.id)}
                    aria-pressed={isPacked}
                    disabled={challengeStatus !== 'active' || isSyncing}
                  >
                    <span className="go-bag-item__icon" aria-hidden="true">{item.icon}</span>
                    <span className="go-bag-item__details">
                      <strong>{item.name}</strong>
                      <span className="go-bag-item__meta">
                        <small>{isPriority ? '★ Scenario priority' : item.essential ? 'Essential' : 'Hazard trap'}</small>
                        <small className="go-bag-item__weight">{item.weight.toFixed(1)} kg</small>
                      </span>
                    </span>
                    <span className="go-bag-item__action">{isPacked ? '✓ Remove' : 'Pack'}</span>
                  </button>
                );
              })}
            </div>

            {isOverweight && (
              <p className="go-bag-overweight-warning" role="status">Over 5.0 kg: your kit is too heavy for a rapid evacuation.</p>
            )}

            <button
              type="button"
              className="go-bag-evaluate"
              onClick={evaluateKit}
              disabled={challengeStatus !== 'active' || isSyncing}
            >
              {isSyncing ? 'Saving kit score…' : 'Evaluate Challenge Now ✓'}
            </button>

            {syncMessage && (
              <p className={`go-bag-sync-message is-${syncState}`} role="status">{syncMessage}</p>
            )}

            {evaluation && (
              <section className="go-bag-report" aria-labelledby="go-bag-report-title" aria-live="polite">
                <div className="go-bag-report__header">
                  <div>
                    <span className="go-bag-eyebrow">Evaluation</span>
                    <h3 id="go-bag-report-title">Forensic Survival Kit Report</h3>
                    <span className="go-bag-report-stars" aria-label={`${evaluation.stars} out of 3 stars`}>
                      {'⭐'.repeat(evaluation.stars)}{'☆'.repeat(3 - evaluation.stars)}
                    </span>
                  </div>
                  <strong className={evaluation.netPoints < 0 ? 'go-bag-report-score is-negative' : 'go-bag-report-score'}>
                    {evaluation.netPoints >= 0 ? '+' : ''}{evaluation.netPoints} pts
                  </strong>
                </div>
                <p className="go-bag-report-weight">
                  {evaluation.scenario?.title} · {evaluation.timeRemaining}s remaining · Load: {evaluation.totalWeight.toFixed(1)} kg
                  {' · '}Time bonus: +{evaluation.timeBonus} pts · Profile total: {evaluation.totalScore} pts
                  {evaluation.overweight ? ' · 10-point weight penalty applied' : ''}
                  {evaluation.triggeredExplosion ? ' · 10-point gas ignition penalty applied' : ''}
                </p>
                <div className="go-bag-report-group is-safe">
                  <strong>✓ Safe choices ({evaluation.essentials.length})</strong>
                  {evaluation.essentials.length
                    ? <ul>{evaluation.essentials.map((item) => <li key={item.id}>{item.name} — {item.reason}</li>)}</ul>
                    : <p>No essential items packed.</p>}
                </div>
                <div className="go-bag-report-group is-danger">
                  <strong>⚠ Dangerous traps packed ({evaluation.hazards.length})</strong>
                  {evaluation.hazards.length
                    ? <ul>{evaluation.hazards.map((item) => <li key={item.id}>{item.name} — {item.risk}</li>)}</ul>
                    : <p>No hazard traps packed.</p>}
                </div>
                <div className="go-bag-report-group is-missing">
                  <strong>! Critical essentials missing ({evaluation.missingEssentials.length})</strong>
                  {evaluation.missingEssentials.length
                    ? <p>{evaluation.missingEssentials.map((item) => item.name).join('; ')}</p>
                    : <p>All {ESSENTIAL_COUNT} essential items are packed.</p>}
                </div>
                <div className="go-bag-report-group is-avoided">
                  <strong>Hazards left behind ({evaluation.avoidedHazards.length})</strong>
                  <p>{evaluation.avoidedHazards.length ? evaluation.avoidedHazards.map((item) => item.name).join('; ') : 'None — reconsider the contents before evacuating.'}</p>
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
