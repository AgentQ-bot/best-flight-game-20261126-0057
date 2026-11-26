// The valley the courier flies over: rolling hills, a river bend and high
// shoulders on both sides, flattened where the runway sits.
var FLY = FLY || {};

FLY.smoothstep = function (a, b, x) {
  var t = FLY.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Distance from a point to the runway rectangle (0 when inside it).
FLY.runwayDistance = function (x, z) {
  var r = FLY.RUNWAY;
  var dx = Math.max(Math.abs(x) - r.halfWidth, 0);
  var dz = z < r.z0 ? r.z0 - z : (z > r.z1 ? z - r.z1 : 0);
  return Math.sqrt(dx * dx + dz * dz);
};

FLY.onRunway = function (x, z) {
  var r = FLY.RUNWAY;
  return Math.abs(x) <= r.halfWidth && z >= r.z0 && z <= r.z1;
};

// Raw hill height before the airfield flattening is applied.
FLY.hillHeight = function (x, z) {
  var h = 34 * Math.sin(x * 0.0038 + 1.7) * Math.cos(z * 0.0029);
  h += 22 * Math.sin((x + z) * 0.0019 + 0.6);
  h += 12 * Math.sin(x * 0.011 - z * 0.006);
  h += 46 * Math.sin(z * 0.0016 - 0.4) * Math.cos(x * 0.0012);
  // Shoulders of the valley rise once you stray from the middle.
  var side = Math.max(Math.abs(x) - 620, 0);
  h += side * 0.16 + side * side * 0.00012;
  // A far ridge closes the northern horizon.
  var north = Math.max(z - 2600, 0);
  h += north * 0.05;
  return h;
};

// Ground elevation everywhere, with a level pad blended in around the strip.
FLY.heightAt = function (x, z) {
  var hills = FLY.hillHeight(x, z);
  var d = FLY.runwayDistance(x, z);
  var keep = FLY.smoothstep(30, 260, d);
  return hills * keep;
};

// A cheap deterministic hash so trees and field colours stay put between frames.
FLY.hash2 = function (i, j) {
  var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// Colour of one terrain quad, picked from its height and a patchwork hash.
FLY.groundColour = function (h, i, j) {
  var patch = FLY.hash2(i, j);
  if (h > 95) return patch > 0.5 ? '#8d8578' : '#7c7468';       // bare rock
  if (h > 58) return patch > 0.5 ? '#6f8f57' : '#648550';       // high pasture
  if (patch > 0.78) return '#b7a05e';                            // ripe field
  if (patch > 0.62) return '#93a95c';                            // young crop
  return patch > 0.3 ? '#5d8a4c' : '#548044';                    // meadow
};
