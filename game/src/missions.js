// The delivery course: eight hoops strung up the valley and back, then home
// to the strip. Each ring knows the direction you should cross it in.
var FLY = FLY || {};

FLY.buildCourse = function () {
  // x, altitude, z and the heading (degrees) the hoop faces.
  var spots = [
    [0, 85, 1250, 0],
    [140, 110, 1750, 18],
    [-120, 95, 2250, -20],
    [-260, 130, 1750, 160],
    [-80, 105, 1200, 178],
    [180, 120, 900, 150],
    [120, 90, 420, 185],
    [0, 75, 1080, 180]
  ];
  return spots.map(function (s, i) {
    var yaw = s[3] * Math.PI / 180;
    return {
      index: i,
      x: s[0], y: s[1], z: s[2],
      nx: Math.sin(yaw), nz: Math.cos(yaw),
      side: 1,
      passed: false
    };
  });
};

FLY.newMission = function () {
  return {
    rings: FLY.buildCourse(),
    next: 0,
    score: 0,
    message: 'Throttle up with Shift, lift the nose past 110 km/h.',
    messageUntil: 6,
    finished: false,
    verdict: '',
    landingGrade: ''
  };
};

// Signed distance of the plane from a ring's plane, along its facing.
FLY.ringSide = function (ring, p) {
  return (p.x - ring.x) * ring.nx + (p.z - ring.z) * ring.nz;
};

// Checks the hoop the pilot is aiming for. Crossing its plane inside the rim
// scores; brushing the middle at any angle also counts, which keeps a near
// miss from feeling unfair.
FLY.checkRings = function (mission, plane, elapsed) {
  if (mission.next >= mission.rings.length) return false;
  var ring = mission.rings[mission.next];
  var dx = plane.x - ring.x, dy = plane.y - ring.y, dz = plane.z - ring.z;
  var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  var side = FLY.ringSide(ring, plane);
  var crossed = (ring.side > 0 && side <= 0) || (ring.side < 0 && side >= 0);
  ring.side = side >= 0 ? 1 : -1;
  var radial = Math.sqrt(Math.max(dist * dist - side * side, 0));
  if ((crossed && radial <= FLY.RING_RADIUS) || dist <= 9) {
    ring.passed = true;
    mission.next += 1;
    mission.score += 100;
    FLY.sound.ring();
    if (mission.next >= mission.rings.length) {
      mission.message = 'All hoops flown. Bring her home and land on the strip.';
    } else {
      mission.message = 'Hoop ' + mission.next + ' of ' + mission.rings.length + ' — follow the gold arrow.';
    }
    mission.messageUntil = elapsed + 4;
    return true;
  }
  return false;
};

// Marks every ring's starting side so the first frame cannot fake a crossing.
FLY.armRings = function (mission, plane) {
  mission.rings.forEach(function (ring) {
    ring.side = FLY.ringSide(ring, plane) >= 0 ? 1 : -1;
  });
};

// The score sheet shown once the wheels stop rolling.
FLY.finalScore = function (mission, plane, elapsed) {
  var timeBonus = Math.max(0, Math.round(240 - elapsed)) * 2;
  var fuelBonus = Math.round(plane.fuel) * 2;
  var landingBonus = mission.landingGrade === 'greased' ? 150 :
    (mission.landingGrade === 'firm' ? 80 : 30);
  var damagePenalty = plane.damage * 60;
  var total = mission.score + timeBonus + fuelBonus + landingBonus - damagePenalty;
  return {
    rings: mission.score,
    timeBonus: timeBonus,
    fuelBonus: fuelBonus,
    landingBonus: landingBonus,
    damagePenalty: damagePenalty,
    total: Math.max(total, 0)
  };
};
