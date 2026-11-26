// Sky Courier: Ring Run — shared constants for the whole game.
// Everything is in metres, seconds and radians unless a name says otherwise.
var FLY = FLY || {};

FLY.W = 1280;               // canvas width in pixels
FLY.H = 800;                // canvas height in pixels
FLY.GEAR = 2.2;             // height of the fuselage centre above the wheels
FLY.GRAVITY = 9.81;
FLY.ROTATE_SPEED = 30;      // m/s where the nose can lift off the runway
FLY.STALL_SPEED = 24;       // m/s where lift fades and the nose drops
FLY.MAX_SPEED = 92;         // m/s at full throttle in level flight
FLY.RING_RADIUS = 20;       // metres, the hoop you must thread
FLY.FUEL_START = 100;       // percent of a tank
FLY.FUEL_BURN = 0.42;       // percent per second at full throttle
FLY.RUNWAY = { halfWidth: 16, z0: -40, z1: 940 };  // the strip runs along +Z
FLY.START = { x: 0, z: 30 };                        // parked near the threshold

FLY.clamp = function (v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
};

FLY.wrapAngle = function (a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

FLY.degrees = function (rad) {
  return rad * 180 / Math.PI;
};

// A heading in degrees, 0 = north (+Z), growing clockwise toward east (+X).
FLY.headingDeg = function (yaw) {
  var d = FLY.degrees(yaw) % 360;
  return d < 0 ? d + 360 : d;
};
