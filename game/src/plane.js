// The little courier plane and how it flies: throttle drives speed, pitch
// trades speed for height, banked wings turn the nose, and the ground is
// unforgiving about arriving too fast or too steep.
var FLY = FLY || {};

FLY.newPlane = function () {
  return {
    x: FLY.START.x, y: FLY.GEAR, z: FLY.START.z,
    yaw: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vy: 0,
    fuel: FLY.FUEL_START,
    airborne: false, crashed: false, stopped: false,
    damage: 0, propAngle: 0
  };
};

// One physics step. Returns an event word the caller turns into sound and
// messages: '', 'liftoff', 'touchdown', 'stopped' or 'crash'.
FLY.stepPlane = function (p, controls, dt) {
  if (p.crashed) return '';
  p.propAngle += dt * (4 + p.throttle * 46);

  p.throttle = FLY.clamp(p.throttle + controls.throttleRate * dt, 0, 1);
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - FLY.FUEL_BURN * p.throttle * dt);

  // Roll answers the stick and springs back to level when released.
  var rollTarget = controls.roll * 1.05;
  p.roll += (rollTarget - p.roll) * Math.min(1, dt * 5.5);

  if (!p.airborne) {
    // Rolling on the strip: throttle accelerates, brakes and drag slow her.
    var accel = p.throttle * 7.5 - p.speed * 0.045 - 0.4;
    if (FLY.held(' ')) accel -= 6;
    p.speed = Math.max(0, p.speed + accel * dt);
    p.pitch = 0;
    if (controls.pitch > 0 && p.speed >= FLY.ROTATE_SPEED) {
      p.pitch = 0.15;
      p.airborne = true;
      p.y += 0.6;
      return 'liftoff';
    }
    p.x += Math.sin(p.yaw) * p.speed * dt;
    p.z += Math.cos(p.yaw) * p.speed * dt;
    p.y = FLY.heightAt(p.x, p.z) + FLY.GEAR;
    p.vy = 0;
    if (p.speed < 0.4 && p.throttle < 0.05) return 'stopped';
    return '';
  }

  // In the air. Pitch eases toward the stick, banking turns the nose.
  var pitchTarget = controls.pitch * 0.42;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 3.4);
  var turnRate = Math.tan(p.roll) * FLY.GRAVITY / Math.max(p.speed, 26);
  p.yaw = FLY.wrapAngle(p.yaw + turnRate * dt);

  // Speed: engine pushes toward a throttle-set pace, climbing bleeds it off.
  var cruise = 26 + p.throttle * (FLY.MAX_SPEED - 26);
  p.speed += (cruise - p.speed) * dt * 0.35;
  p.speed -= Math.sin(p.pitch) * FLY.GRAVITY * dt * 0.85;
  p.speed = FLY.clamp(p.speed, 8, 120);

  var lift = FLY.clamp((p.speed - 19) / 17, 0, 1);
  if (lift < 1) p.pitch -= (1 - lift) * dt * 0.5;   // the nose drops in a stall

  var cosP = Math.cos(p.pitch);
  p.vy = Math.sin(p.pitch) * p.speed * lift - (1 - lift) * 4;
  p.x += Math.sin(p.yaw) * cosP * p.speed * dt;
  p.z += Math.cos(p.yaw) * cosP * p.speed * dt;
  p.y += p.vy * dt;

  var ground = FLY.heightAt(p.x, p.z) + FLY.GEAR;
  if (p.y <= ground) {
    p.y = ground;
    return FLY.touchDown(p);
  }
  return '';
};

// Decides what meeting the ground means: a landing, a bent aeroplane, or the
// end of the sortie.
FLY.touchDown = function (p) {
  var sink = -p.vy;
  var gentle = sink <= 5.5 && Math.abs(p.roll) < 0.35 && p.speed <= 52;
  if (FLY.onRunway(p.x, p.z) && gentle) {
    p.airborne = false;
    p.pitch = 0;
    p.roll = 0;
    p.vy = 0;
    if (sink > 3.2) p.damage += 1;
    return 'touchdown';
  }
  if (FLY.onRunway(p.x, p.z) && sink <= 9 && p.speed <= 62 && Math.abs(p.roll) < 0.5) {
    p.airborne = false;
    p.pitch = 0;
    p.roll = 0;
    p.vy = 0;
    p.damage += 1;
    return 'touchdown';
  }
  p.crashed = true;
  p.speed = 0;
  return 'crash';
};
