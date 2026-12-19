export const FIELD = { width: 1280, height: 720 };

export const WORLD = {
  gravity: 9.8,
  airDensity: 1.0,
  runwayLength: 420,
  runwayWidth: 34,
  runwayX: 0,
  runwayZ: 0,
  runwayY: 2.2,
  maxAltitude: 1800,
};

export const PLANE = {
  mass: 1200,
  wingArea: 16,
  maxThrust: 26000,
  minSpeed: 18,
  maxSpeed: 120,
  turnRate: 1.2,
  pitchRate: 0.9,
  rollRate: 1.6,
  yawRate: 0.45,
  fuelMax: 100,
  fuelBurn: 0.0022, // per throttle unit per second
  damageMax: 100,
};

export const RINGS = [
  { x: 0, y: 70, z: -420, radius: 22 },
  { x: 420, y: 110, z: -980, radius: 20 },
  { x: -380, y: 150, z: -1650, radius: 20 },
  { x: 120, y: 130, z: -2350, radius: 18 },
  { x: -260, y: 95, z: -1500, radius: 20 },
  { x: 220, y: 80, z: -760, radius: 22 },
];

export const COLORS = {
  skyTop: 0x66a9df,
  skyBottom: 0xdff1ff,
  fog: 0xbcd8ea,
  water: 0x1f6698,
  sand: 0xbfae74,
  grass: 0x4d8942,
  rock: 0x74716c,
  snow: 0xe9eef3,
  runway: 0x292e35,
  runwayMark: 0xf0f4f7,
  ring: 0xff9d2e,
  ringDone: 0x53d98c,
  plane: 0xf7f2df,
  planeAccent: 0xd23b2d,
  prop: 0xb9c2cb,
  cockpit: 0x1b2633,
};
