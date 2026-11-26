// Keyboard and mouse controls. Keys held down are tracked in a set; the mouse
// steers by its offset from the middle of the canvas while it is moving.
var FLY = FLY || {};

FLY.keys = {};
FLY.mouse = { x: 0, y: 0, active: false, lastMove: -10 };

FLY.bindInput = function (canvas, hooks) {
  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    FLY.keys[k] = true;
    if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
      e.preventDefault();
    }
    if (k === 'enter') hooks.start();
    if (k === 'p') hooks.pause();
    if (k === 'r') hooks.restart();
    if (k === 'm') hooks.mute();
  });
  window.addEventListener('keyup', function (e) {
    FLY.keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    FLY.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    FLY.mouse.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    FLY.mouse.active = true;
    FLY.mouse.lastMove = performance.now() / 1000;
  });
  canvas.addEventListener('mousedown', function () {
    hooks.start();
  });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    hooks.throttleNudge(e.deltaY < 0 ? 0.08 : -0.08);
  }, { passive: false });
};

FLY.held = function () {
  for (var i = 0; i < arguments.length; i++) {
    if (FLY.keys[arguments[i]]) return true;
  }
  return false;
};

// Reads the controls for one physics step: pitch and roll wishes in [-1, 1]
// plus a throttle rate. The mouse only speaks up for a few seconds after it
// last moved, so the keyboard always wins back control.
FLY.readControls = function (now) {
  var pitch = 0, roll = 0, throttleRate = 0;
  if (FLY.held('arrowup', 'w')) pitch += 1;
  if (FLY.held('arrowdown', 's')) pitch -= 1;
  if (FLY.held('arrowright', 'd')) roll += 1;
  if (FLY.held('arrowleft', 'a')) roll -= 1;
  if (FLY.held('shift')) throttleRate += 0.55;
  if (FLY.held('control')) throttleRate -= 0.55;
  if (FLY.held('+', '=')) throttleRate += 0.55;
  if (FLY.held('-', '_')) throttleRate -= 0.55;

  if (FLY.mouse.active && now - FLY.mouse.lastMove < 3.5 && pitch === 0 && roll === 0) {
    roll = FLY.clamp(FLY.mouse.x * 1.6, -1, 1);
    pitch = FLY.clamp(-FLY.mouse.y * 1.4, -1, 1);
  }
  return { pitch: pitch, roll: roll, throttleRate: throttleRate };
};
