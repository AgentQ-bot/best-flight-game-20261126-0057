// Screenshot staging. Opening the page with ?shot=flight, ?shot=ring or
// ?shot=landing parks the plane at a telling moment of the course so the
// pictures in screenshots/ are real renders of ordinary play.
var FLY = FLY || {};

FLY.shotName = function () {
  var m = /[?&]shot=([a-z]+)/.exec(window.location.search);
  return m ? m[1] : '';
};

// Places the plane and mission for the requested picture. Returns true when
// a shot was staged, in which case the game starts already flying.
FLY.stageShot = function (name, plane, mission) {
  if (name === 'flight') {
    plane.x = 30; plane.y = 118; plane.z = 1450;
    plane.yaw = 0.18; plane.pitch = 0.03; plane.roll = 0.22;
    plane.speed = 58; plane.throttle = 0.72; plane.airborne = true;
    mission.next = 1;
    mission.rings[0].passed = true;
    mission.score = 100;
    mission.message = 'Hoop 2 ahead — bank gently to line her up.';
    mission.messageUntil = 999;
    return true;
  }
  if (name === 'ring') {
    plane.x = -52; plane.y = 97; plane.z = 2055;
    plane.yaw = -0.3; plane.pitch = 0.0; plane.roll = -0.18;
    plane.speed = 52; plane.throttle = 0.6; plane.airborne = true;
    mission.next = 2;
    mission.rings[0].passed = true;
    mission.rings[1].passed = true;
    mission.score = 200;
    mission.message = 'Thread the gold hoop.';
    mission.messageUntil = 999;
    return true;
  }
  if (name === 'landing') {
    plane.x = 4; plane.y = 46; plane.z = 1290;
    plane.yaw = Math.PI; plane.pitch = -0.06; plane.roll = 0.05;
    plane.speed = 40; plane.throttle = 0.22; plane.airborne = true;
    mission.next = mission.rings.length;
    mission.rings.forEach(function (r) { r.passed = true; });
    mission.score = 800;
    mission.message = 'Final approach — ease her onto the strip.';
    mission.messageUntil = 999;
    return true;
  }
  if (name === 'start') {
    return false;   // the title card over the parked plane
  }
  return false;
};
