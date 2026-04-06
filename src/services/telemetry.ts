// Artemis 2 mission trajectory data and telemetry service
// Pre-computed waypoints from NASA's published flight plan

export interface TelemetryData {
  missionElapsedTime: number; // seconds since launch
  distanceFromEarth: number;  // km
  distanceFromMoon: number;   // km
  velocity: number;           // km/h
  position: { x: number; y: number; z: number };
  phase: string;
  phaseIndex: number;
}

// Launch time: April 1, 2026, 16:42 UTC
export const LAUNCH_TIME = new Date('2026-04-01T16:42:00Z').getTime();

export const MISSION_PHASES = [
  { name: 'Launch & Ascent', startMET: 0, endMET: 7200 },
  { name: 'Trans-Lunar Injection', startMET: 7200, endMET: 14400 },
  { name: 'Outbound Coast', startMET: 14400, endMET: 345600 },
  { name: 'Lunar Flyby', startMET: 345600, endMET: 432000 },
  { name: 'Return Coast', startMET: 432000, endMET: 777600 },
  { name: 'Re-entry & Splashdown', startMET: 777600, endMET: 864000 },
];

export const CREW = [
  { name: 'Reid Wiseman', role: 'Commander', initials: 'RW' },
  { name: 'Victor Glover', role: 'Pilot', initials: 'VG' },
  { name: 'Christina Koch', role: 'Mission Specialist 1', initials: 'CK' },
  { name: 'Jeremy Hansen', role: 'Mission Specialist 2', initials: 'JH' },
];

// Trajectory waypoints: [MET(seconds), x, y, z, distEarth, distMoon, velocity]
// Coordinates in a scaled coordinate system for Three.js (Earth at origin)
// Based on the Artemis 2 free-return trajectory profile
const TRAJECTORY_WAYPOINTS: [number, number, number, number, number, number, number][] = [
  // Launch
  [0,        0, 0, 0,          0,      384400, 28000],
  // LEO
  [3600,     0.5, 0.3, 0,      400,    384000, 27800],
  // TLI burn
  [7200,     1.5, 1.0, 0.2,    6000,   378400, 38400],
  // Outbound 1
  [28800,    8, 5, 1.5,        40000,  344400, 10200],
  // Outbound 2
  [86400,    18, 12, 3.5,      100000, 284400, 4800],
  // Outbound 3
  [172800,   30, 22, 5,        190000, 194400, 3800],
  // Outbound 4
  [259200,   40, 30, 5.5,      280000, 104400, 3400],
  // Approaching Moon
  [316800,   46, 34, 5,        340000, 44400,  4100],
  // Lunar flyby closest approach
  [345600,   50, 36, 4,        370000, 14400,  8200],
  // Lunar flyby (far side)
  [388800,   52, 35, 2,        385000, 1500,   7600],
  // Post flyby
  [432000,   51, 33, 0,        375000, 20000,  5200],
  // Return 1
  [518400,   44, 28, -3,       310000, 74400,  4000],
  // Return 2
  [604800,   34, 20, -5,       220000, 164400, 4400],
  // Return 3
  [691200,   22, 12, -4,       130000, 254400, 5800],
  // Return 4
  [777600,   10, 5, -2,        40000,  344400, 10200],
  // Reentry
  [820800,   3, 1.5, -0.5,     8000,   376400, 24000],
  // Splashdown
  [864000,   0.1, 0, 0,        0,      384400, 32000],
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getInterpolatedWaypoint(metSeconds: number): TelemetryData {
  // Clamp to mission bounds
  const clampedMET = Math.max(0, Math.min(metSeconds, 864000));

  // Find the two waypoints to interpolate between
  let wp1 = TRAJECTORY_WAYPOINTS[0];
  let wp2 = TRAJECTORY_WAYPOINTS[TRAJECTORY_WAYPOINTS.length - 1];

  for (let i = 0; i < TRAJECTORY_WAYPOINTS.length - 1; i++) {
    if (clampedMET >= TRAJECTORY_WAYPOINTS[i][0] && clampedMET <= TRAJECTORY_WAYPOINTS[i + 1][0]) {
      wp1 = TRAJECTORY_WAYPOINTS[i];
      wp2 = TRAJECTORY_WAYPOINTS[i + 1];
      break;
    }
  }

  const segmentDuration = wp2[0] - wp1[0];
  const t = segmentDuration > 0 ? (clampedMET - wp1[0]) / segmentDuration : 0;

  // Determine phase
  let phase = MISSION_PHASES[0].name;
  let phaseIndex = 0;
  for (let i = 0; i < MISSION_PHASES.length; i++) {
    if (clampedMET >= MISSION_PHASES[i].startMET && clampedMET < MISSION_PHASES[i].endMET) {
      phase = MISSION_PHASES[i].name;
      phaseIndex = i;
      break;
    }
  }
  if (clampedMET >= MISSION_PHASES[MISSION_PHASES.length - 1].startMET) {
    phase = MISSION_PHASES[MISSION_PHASES.length - 1].name;
    phaseIndex = MISSION_PHASES.length - 1;
  }

  return {
    missionElapsedTime: clampedMET,
    position: {
      x: lerp(wp1[1], wp2[1], t),
      y: lerp(wp1[2], wp2[2], t),
      z: lerp(wp1[3], wp2[3], t),
    },
    distanceFromEarth: lerp(wp1[4], wp2[4], t),
    distanceFromMoon: lerp(wp1[5], wp2[5], t),
    velocity: lerp(wp1[6], wp2[6], t),
    phase,
    phaseIndex,
  };
}

// Get full trajectory path points for 3D rendering
export function getTrajectoryPoints(): { x: number; y: number; z: number }[] {
  const points: { x: number; y: number; z: number }[] = [];
  const totalSteps = 500;
  for (let i = 0; i <= totalSteps; i++) {
    const met = (i / totalSteps) * 864000;
    const wp = getInterpolatedWaypoint(met);
    points.push(wp.position);
  }
  return points;
}

// API polling with fallback
let lastApiData: TelemetryData | null = null;
let apiErrorCount = 0;

async function fetchFromAPI(): Promise<TelemetryData | null> {
  try {
    const response = await fetch('https://artemis.cdnspace.ca/api/telemetry', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    const data = await response.json();

    // Map API response to our format
    if (data && data.position) {
      apiErrorCount = 0;
      return {
        missionElapsedTime: data.met || getCurrentMET(),
        distanceFromEarth: data.distanceFromEarth || data.earthDistance || 0,
        distanceFromMoon: data.distanceFromMoon || data.moonDistance || 0,
        velocity: data.velocity || data.speed || 0,
        position: {
          x: (data.position.x || 0) / 7500,
          y: (data.position.y || 0) / 7500,
          z: (data.position.z || 0) / 7500,
        },
        phase: data.phase || '',
        phaseIndex: data.phaseIndex || 0,
      };
    }
    return null;
  } catch {
    apiErrorCount++;
    return null;
  }
}

export function getCurrentMET(): number {
  return Math.max(0, (Date.now() - LAUNCH_TIME) / 1000);
}

export async function getTelemetry(): Promise<TelemetryData> {
  // Try API first, but don't block on repeated failures
  if (apiErrorCount < 3) {
    const apiData = await fetchFromAPI();
    if (apiData) {
      lastApiData = apiData;
      return apiData;
    }
  }

  // Fallback: use trajectory interpolation
  const met = getCurrentMET();
  const interpolated = getInterpolatedWaypoint(met);

  // If we had API data before, blend with it for smoother transitions
  if (lastApiData) {
    const timeSinceLastApi = met - lastApiData.missionElapsedTime;
    if (timeSinceLastApi < 60) {
      // Still close to last known API data
      return lastApiData;
    }
  }

  return interpolated;
}

// Retry API periodically even after failures
setInterval(() => {
  if (apiErrorCount >= 3) {
    apiErrorCount = 2; // Allow one more retry
  }
}, 60000);
