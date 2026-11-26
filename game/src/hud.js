// The cockpit furniture: big digital readouts up top, a compass tape, four
// lit round gauges along the bottom, and the title and score cards.
var FLY = FLY || {};

FLY.panel = function (ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 22, 36, 0.72)';
  ctx.strokeStyle = 'rgba(140, 190, 230, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
};

FLY.readout = function (ctx, x, y, label, value, unit) {
  FLY.panel(ctx, x, y, 150, 58);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, y + 19);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillText(value, x + 12, y + 47);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 12px Arial';
  ctx.fillText(unit, x + 108, y + 47);
};

FLY.gauge = function (ctx, cx, cy, r, fraction, label, needleColour) {
  ctx.fillStyle = '#101c2a';
  ctx.strokeStyle = '#c9d6e2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,235,250,0.75)';
  ctx.lineWidth = 1.6;
  for (var i = 0; i <= 10; i++) {
    var a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  var na = Math.PI * 0.75 + FLY.clamp(fraction, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = needleColour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 9), cy + Math.sin(na) * (r - 9));
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfe3f2';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r + 13);
};

// The artificial horizon: sky and ground halves that tilt with the wings.
FLY.horizonGauge = function (ctx, cx, cy, r, p) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(p.roll);
  var pitchPx = FLY.clamp(p.pitch, -0.6, 0.6) * r * 1.5;
  ctx.fillStyle = '#4a90c9';
  ctx.fillRect(-r * 2, -r * 2 + pitchPx, r * 4, r * 2);
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(-r * 2, pitchPx, r * 4, r * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 2, pitchPx);
  ctx.lineTo(r * 2, pitchPx);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#c9d6e2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 5, cy);
  ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 16, cy);
  ctx.stroke();
  ctx.fillStyle = '#cfe3f2';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('HORIZON', cx, cy + r + 13);
};

FLY.bar = function (ctx, x, y, w, fraction, colour, label) {
  ctx.fillStyle = 'rgba(10,22,36,0.72)';
  ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 1.5, y + 1.5, (w - 3) * FLY.clamp(fraction, 0, 1), 11);
  ctx.fillStyle = '#dfeaf5';
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
};

// A gold arrow at the screen edge pointing at the next hoop or the strip.
FLY.guideArrow = function (ctx, project, tx, ty, tz, label) {
  var s = project(tx, ty, tz);
  var cx = FLY.W / 2, cy = FLY.H / 2;
  var dx, dy;
  if (s) {
    dx = s.x - cx; dy = s.y - cy;
    if (Math.abs(dx) < FLY.W * 0.36 && Math.abs(dy) < FLY.H * 0.34) return;
  } else {
    var f = FLY.forwardOf(FLY.camera.yaw, FLY.camera.pitch);
    var dot = (tx - FLY.camera.x) * f.x + (tz - FLY.camera.z) * f.z;
    dx = dot >= 0 ? 1 : -1;
    dy = -0.4;
  }
  var ang = Math.atan2(dy, dx);
  var ex = cx + Math.cos(ang) * (FLY.W * 0.4);
  var ey = cy + Math.sin(ang) * (FLY.H * 0.36);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(label, ex, ey + 28);
};

FLY.drawHud = function (ctx, p, mission, elapsed, project) {
  var altM = Math.max(0, Math.round(p.y - FLY.heightAt(p.x, p.z)));
  var spdKmh = Math.round(p.speed * 3.6);
  var hdg = Math.round(FLY.headingDeg(p.yaw));

  FLY.readout(ctx, 18, 16, 'ALTITUDE', String(altM), 'm AGL');
  FLY.readout(ctx, 180, 16, 'AIRSPEED', String(spdKmh), 'km/h');
  FLY.readout(ctx, 342, 16, 'HEADING', String(hdg).padStart(3, '0') + '°', '');

  // Compass tape across the top middle.
  FLY.panel(ctx, 520, 16, 240, 40);
  ctx.save();
  ctx.beginPath();
  ctx.rect(524, 18, 232, 36);
  ctx.clip();
  ctx.fillStyle = '#dfeaf5';
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center';
  for (var d = -40; d <= 40; d += 10) {
    var mark = ((hdg + d) % 360 + 360) % 360;
    var x = 640 + d * 2.8;
    ctx.fillRect(x - 1, 24, 2, 9);
    var label = mark === 0 ? 'N' : mark === 90 ? 'E' : mark === 180 ? 'S' : mark === 270 ? 'W' :
      (mark % 30 === 0 ? String(mark / 10) : '');
    if (label) ctx.fillText(label, x, 48);
  }
  ctx.restore();
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(640, 56); ctx.lineTo(633, 66); ctx.lineTo(647, 66);
  ctx.closePath();
  ctx.fill();

  // Mission card, top right.
  FLY.panel(ctx, 1010, 16, 252, 86);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('DELIVERY COURSE', 1024, 38);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px Arial';
  var hoopText = mission.next >= mission.rings.length ? 'LAND AT THE STRIP' :
    'HOOP ' + (mission.next + 1) + ' / ' + mission.rings.length;
  ctx.fillText(hoopText, 1024, 64);
  ctx.fillStyle = '#dfeaf5';
  ctx.font = 'bold 15px Arial';
  ctx.fillText('SCORE ' + mission.score, 1024, 88);

  // Gauges and bars along the bottom.
  FLY.panel(ctx, 330, 676, 620, 112);
  FLY.gauge(ctx, 400, 726, 34, p.speed / 110, 'SPEED', '#7ee2a0');
  FLY.horizonGauge(ctx, 500, 726, 34, p);
  FLY.gauge(ctx, 600, 726, 34, (p.y % 300) / 300, 'ALTIMETER', '#8fd0ff');
  FLY.gauge(ctx, 700, 726, 34, hdg / 360, 'HEADING', '#ffb3a0');
  FLY.bar(ctx, 770, 706, 150, p.throttle, '#ffb84d', 'THROTTLE');
  FLY.bar(ctx, 770, 744, 150, p.fuel / 100, p.fuel < 20 ? '#ff6655' : '#7ee2a0', 'FUEL');

  // Warnings a pilot should not miss.
  ctx.textAlign = 'center';
  if (p.airborne && p.speed < FLY.STALL_SPEED + 3) {
    ctx.fillStyle = '#ff6655';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', FLY.W / 2, 130);
  } else if (p.fuel < 20 && p.fuel > 0) {
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('LOW FUEL', FLY.W / 2, 130);
  } else if (p.fuel <= 0) {
    ctx.fillStyle = '#ff6655';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('ENGINE OUT — GLIDE HOME', FLY.W / 2, 130);
  }

  if (elapsed < mission.messageUntil) {
    ctx.font = 'bold 17px Arial';
    var w = ctx.measureText(mission.message).width + 60;
    ctx.fillStyle = 'rgba(10,22,36,0.78)';
    ctx.fillRect(FLY.W / 2 - w / 2, 150, w, 34);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(mission.message, FLY.W / 2, 173);
  }

  if (mission.next < mission.rings.length) {
    var ring = mission.rings[mission.next];
    FLY.guideArrow(ctx, project, ring.x, ring.y, ring.z, 'HOOP ' + (ring.index + 1));
  } else if (p.airborne) {
    FLY.guideArrow(ctx, project, 0, 30, 420, 'RUNWAY');
  }
};

FLY.drawTitle = function (ctx) {
  ctx.fillStyle = 'rgba(8, 18, 32, 0.62)';
  ctx.fillRect(0, 0, FLY.W, FLY.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('SKY COURIER', FLY.W / 2, 210);
  ctx.fillStyle = '#dfeaf5';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Ring Run — a valley delivery in eight hoops', FLY.W / 2, 252);
  ctx.font = '19px Arial';
  var lines = [
    'Take off from the strip, thread every gold hoop in order,',
    'then bring the little courier home and land her gently.',
    '',
    'Arrows or WASD — pitch and bank        Shift / Ctrl — throttle',
    'Mouse — steer        Space — brake        P — pause        R — restart',
    '',
    'Watch the fuel, mind the stall, and grease the landing for a bonus.'
  ];
  lines.forEach(function (line, i) {
    ctx.fillText(line, FLY.W / 2, 320 + i * 30);
  });
  ctx.fillStyle = '#7ee2a0';
  ctx.font = 'bold 24px Arial';
  ctx.fillText('Press Enter or click to fly', FLY.W / 2, 600);
};

FLY.drawEndCard = function (ctx, mission, scoreSheet, elapsed) {
  ctx.fillStyle = 'rgba(8, 18, 32, 0.72)';
  ctx.fillRect(0, 0, FLY.W, FLY.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(mission.verdict, FLY.W / 2, 220);
  ctx.fillStyle = '#dfeaf5';
  ctx.font = '20px Arial';
  var rows = [
    'Hoops flown: ' + mission.next + ' of ' + mission.rings.length,
    'Hoop points: ' + scoreSheet.rings,
    'Landing (' + mission.landingGrade + '): +' + scoreSheet.landingBonus,
    'Time bonus: +' + scoreSheet.timeBonus,
    'Fuel remaining: +' + scoreSheet.fuelBonus,
    'Damage: −' + scoreSheet.damagePenalty,
    'Sortie time: ' + Math.round(elapsed) + ' s'
  ];
  rows.forEach(function (row, i) {
    ctx.fillText(row, FLY.W / 2, 290 + i * 32);
  });
  ctx.fillStyle = '#7ee2a0';
  ctx.font = 'bold 34px Arial';
  ctx.fillText('TOTAL ' + scoreSheet.total, FLY.W / 2, 560);
  ctx.fillStyle = '#dfeaf5';
  ctx.font = '18px Arial';
  ctx.fillText('Press R to fly the course again', FLY.W / 2, 610);
};
