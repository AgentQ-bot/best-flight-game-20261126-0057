// Sky Courier: Ring Run — the game loop. A title card, the sortie itself,
// a pause, and the score card once the wheels stop rolling.
var FLY = FLY || {};

(function () {
  var canvas = document.getElementById('view');
  var ctx = canvas.getContext('2d');

  var plane = FLY.newPlane();
  var mission = FLY.newMission();
  var state = 'title';            // title, flying, paused, done
  var elapsed = 0;
  var hasFlown = false;
  var scoreSheet = null;
  var lastStamp = 0;
  var frames = 0;

  var shot = FLY.shotName();
  if (FLY.stageShot(shot, plane, mission)) {
    state = 'flying';
    hasFlown = true;
  }
  if (state === 'title') mission.messageUntil = 0;
  FLY.armRings(mission, plane);
  FLY.camera.yaw = plane.yaw;
  FLY.camera.pitch = plane.pitch;
  FLY.updateCamera(plane, 1);

  function restart() {
    plane = FLY.newPlane();
    mission = FLY.newMission();
    FLY.armRings(mission, plane);
    FLY.camera.yaw = 0;
    FLY.camera.pitch = 0;
    elapsed = 0;
    hasFlown = false;
    scoreSheet = null;
    state = 'flying';
  }

  function startFlying() {
    FLY.sound.wake();
    if (state === 'title') {
      state = 'flying';
      mission.messageUntil = elapsed + 6;
    }
    if (state === 'done') restart();
  }

  FLY.bindInput(canvas, {
    start: startFlying,
    pause: function () {
      if (state === 'flying') state = 'paused';
      else if (state === 'paused') state = 'flying';
    },
    restart: function () { if (state !== 'title') restart(); },
    mute: function () { FLY.sound.toggleMute(); },
    throttleNudge: function (d) {
      plane.throttle = FLY.clamp(plane.throttle + d, 0, 1);
    }
  });

  function finishSortie(verdict) {
    mission.finished = true;
    mission.verdict = verdict;
    scoreSheet = FLY.finalScore(mission, plane, elapsed);
    if (plane.crashed) {
      scoreSheet.landingBonus = 0;
      scoreSheet.timeBonus = 0;
      scoreSheet.total = Math.max(mission.score - scoreSheet.damagePenalty, 0);
    }
    state = 'done';
    FLY.sound.engine(0, false);
  }

  function handleEvent(event, sinkBefore) {
    if (event === 'liftoff') {
      hasFlown = true;
      mission.message = 'Airborne. The first hoop waits up the valley.';
      mission.messageUntil = elapsed + 4;
    } else if (event === 'touchdown') {
      FLY.sound.thump();
      mission.landingGrade = sinkBefore <= 3.2 ? 'greased' :
        (sinkBefore <= 5.5 ? 'firm' : 'hard');
      mission.message = mission.next >= mission.rings.length ?
        'Down. Roll her to a stop to finish the delivery.' :
        'Down safely — throttle up again when ready.';
      mission.messageUntil = elapsed + 4;
    } else if (event === 'stopped') {
      if (hasFlown && mission.next >= mission.rings.length) {
        finishSortie('Delivery complete');
      }
    } else if (event === 'crash') {
      FLY.sound.crash();
      mission.landingGrade = 'none';
      finishSortie('The courier came down hard');
    }
  }

  function step(dt) {
    elapsed += dt;
    var controls = FLY.readControls(performance.now() / 1000);
    var sinkBefore = -plane.vy;
    var event = FLY.stepPlane(plane, controls, dt);
    handleEvent(event, sinkBefore);
    if (plane.airborne) FLY.checkRings(mission, plane, elapsed);
    FLY.updateCamera(plane, dt);
    FLY.sound.engine(plane.throttle, state === 'flying');
  }

  function frame(stamp) {
    requestAnimationFrame(frame);
    var dt = Math.min((stamp - lastStamp) / 1000 || 0.016, 0.05);
    lastStamp = stamp;
    frames += 1;

    if (state === 'flying') {
      var steps = 3;
      for (var i = 0; i < steps; i++) step(dt / steps);
    } else {
      FLY.updateCamera(plane, dt);
    }

    var project = FLY.drawScene(ctx, plane, mission, elapsed);
    FLY.drawHud(ctx, plane, mission, elapsed, project);
    if (state === 'title') FLY.drawTitle(ctx);
    if (state === 'paused') {
      ctx.fillStyle = 'rgba(8,18,32,0.55)';
      ctx.fillRect(0, 0, FLY.W, FLY.H);
      ctx.fillStyle = '#dfeaf5';
      ctx.font = 'bold 34px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Paused — P to resume', FLY.W / 2, FLY.H / 2);
    }
    if (state === 'done' && scoreSheet) FLY.drawEndCard(ctx, mission, scoreSheet, elapsed);

    if (shot && frames >= 12) window.__shotReady = true;
  }

  // A small handle for scripted play-tests: the same state the player sees.
  window.__game = {
    plane: function () { return plane; },
    mission: function () { return mission; },
    state: function () { return state; },
    start: startFlying,
    restart: restart,
    setKeys: function (obj) { FLY.keys = obj; }
  };

  requestAnimationFrame(frame);
})();
