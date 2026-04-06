// Artemis 2 mission trajectory data and telemetry service
// Updated to use accurate Miles/MPH for the live free-return trajectory

export interface TelemetryData {
  missionElapsedTime: number; // seconds since launch
  distanceFromEarth: number;  // miles
  distanceFromMoon: number;   // miles
  velocity: number;           // mph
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

// Waypoints: [MET(seconds), x, y, z, distEarth(miles), distMoon(miles), velocity(mph)]
// Earth at (0,0,0), Moon at (50, 0, 0)
// Free-return figure-8 trajectory
const TRAJECTORY_WAYPOINTS: [number, number, number, number, number, number, number][] = [
  [0,        0, 0, 0,          0,      238800, 17500],
  [3600,     0.5, -0.5, 0,     250,    238500, 17300],
  [7200,     1.5, -1.5, 0.2,   3700,   235000, 24000], // TLI
  [28800,    8, -6, 1.5,       25000,  213800, 6300],
  [86400,    18, -10, 3.5,     62000,  176800, 3000],
  [172800,   30, -12, 5,       118000, 120800, 2300],
  [259200,   40, -10, 5.5,     174000, 64800,  2100],
  [316800,   46, -6, 5,        211000, 27800,  2500],
  [345600,   49.5, -1.5, 4,    236000, 4070,   5100], // lunar flyby closest approach (4,070 miles)
  [388800,   52.5, 3, 2,       252760, 1000,   4700], // max distance from Earth (~252,760 miles)
  [432000,   50, 6, 0,         233000, 12400,  3200],
  [518400,   42, 10, -3,       192000, 46800,  2500],
  [604800,   32, 12, -5,       136000, 102800, 2700],
  [691200,   20, 10, -4,       80000,  158800, 3600],
  [777600,   8, 6, -2,         25000,  213800, 6300],
  [820800,   2, 1.5, -0.5,     5000,   233800, 15000],
  [864000,   0.1, 0, 0,        0,      238800, 19800], // Splashdown
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getInterpolatedWaypoint(metSeconds: number): TelemetryData {
  const clampedMET = Math.max(0, Math.min(metSeconds, 864000));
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

  // Ease in-out interpolation for smoother curve
  const smoothT = t * t * (3 - 2 * t);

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
      x: lerp(wp1[1], wp2[1], smoothT),
      y: lerp(wp1[2], wp2[2], smoothT),
      z: lerp(wp1[3], wp2[3], smoothT),
    },
    distanceFromEarth: lerp(wp1[4], wp2[4], smoothT),
    distanceFromMoon: lerp(wp1[5], wp2[5], smoothT),
    velocity: lerp(wp1[6], wp2[6], smoothT),
    phase,
    phaseIndex,
  };
}

export function getTrajectoryPoints(): { x: number; y: number; z: number }[] {
  const points: { x: number; y: number; z: number }[] = [];
  const totalSteps = 400; // Increased resolution
  for (let i = 0; i <= totalSteps; i++) {
    const met = (i / totalSteps) * 864000;
    const wp = getInterpolatedWaypoint(met);
    points.push(wp.position);
  }
  return points;
}

let lastApiData: TelemetryData | null = null;
let apiErrorCount = 0;

async function fetchFromAPI(): Promise<TelemetryData | null> {
  try {
    const response = await fetch('https://artemis.cdnspace.ca/api/telemetry', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    const data = await response.json();

    if (data && data.position) {
      apiErrorCount = 0;
      // Convert km to miles if the API returns km
      const toMiles = (km: number) => km * 0.621371;
      
      return {
        missionElapsedTime: data.met || getCurrentMET(),
        distanceFromEarth: toMiles(data.distanceFromEarth || data.earthDistance || 0),
        distanceFromMoon: toMiles(data.distanceFromMoon || data.moonDistance || 0),
        velocity: toMiles(data.velocity || data.speed || 0),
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
  // Try API first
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

  if (lastApiData) {
    const timeSinceLastApi = met - lastApiData.missionElapsedTime;
    if (timeSinceLastApi < 60) {
      return lastApiData; // use last known API data temporarily
    }
  }

  return interpolated;
}

// Reset API errors periodically to retry
setInterval(() => {
  if (apiErrorCount >= 3) {
    apiErrorCount = 2; 
  }
}, 60000);
