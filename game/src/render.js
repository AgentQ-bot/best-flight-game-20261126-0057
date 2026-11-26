// The chase camera and everything it sees: sky, the patchwork valley, the
// runway, the hoops, and the courier plane herself, drawn with plain canvas
// shapes projected from the world.
var FLY = FLY || {};

FLY.camera = { yaw: 0, pitch: 0, x: 0, y: 10, z: -30 };

FLY.forwardOf = function (yaw, pitch) {
  return {
    x: Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: Math.cos(yaw) * Math.cos(pitch)
  };
};

// Places the camera behind and above the plane, easing after it so turns
// feel smooth instead of snapping.
FLY.updateCamera = function (p, dt) {
  var c = FLY.camera;
  var yawGap = FLY.wrapAngle(p.yaw - c.yaw);
  c.yaw = FLY.wrapAngle(c.yaw + yawGap * Math.min(1, dt * 4.2));
  c.pitch += (p.pitch * 0.72 - c.pitch) * Math.min(1, dt * 3.6);
  var f = FLY.forwardOf(c.yaw, c.pitch);
  var back = p.airborne ? 30 : 24;
  c.x = p.x - f.x * back;
  c.y = p.y - f.y * back + 7.5;
  c.z = p.z - f.z * back;
  var floor = FLY.heightAt(c.x, c.z) + 3;
  if (c.y < floor) c.y = floor;
};

// Builds the projection for this frame and returns a projector function.
FLY.projector = function () {
  var c = FLY.camera;
  var f = FLY.forwardOf(c.yaw, c.pitch);
  var r = { x: f.z, y: 0, z: -f.x };
  var rl = Math.sqrt(r.x * r.x + r.z * r.z) || 1;
  r.x /= rl; r.z /= rl;
  var u = {
    x: f.y * r.z - f.z * r.y,
    y: f.z * r.x - f.x * r.z,
    z: f.x * r.y - f.y * r.x
  };
  var focal = FLY.H * 0.95;
  return function (x, y, z) {
    var dx = x - c.x, dy = y - c.y, dz = z - c.z;
    var cz = dx * f.x + dy * f.y + dz * f.z;
    if (cz < 1.2) return null;
    var cx = dx * r.x + dy * r.y + dz * r.z;
    var cy = dx * u.x + dy * u.y + dz * u.z;
    return {
      x: FLY.W / 2 + (cx / cz) * focal,
      y: FLY.H / 2 - (cy / cz) * focal,
      depth: cz,
      scale: focal / cz
    };
  };
};

FLY.mixColour = function (hex, target, t) {
  var a = parseInt(hex.slice(1), 16), b = parseInt(target.slice(1), 16);
  var r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  var g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  var bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
};

FLY.drawSky = function (ctx, project) {
  var grad = ctx.createLinearGradient(0, 0, 0, FLY.H);
  grad.addColorStop(0, '#3d7dc4');
  grad.addColorStop(0.45, '#7db3e2');
  grad.addColorStop(0.72, '#cfe6f5');
  grad.addColorStop(1, '#e8f3e9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FLY.W, FLY.H);

  var sun = project(FLY.camera.x + 1400, 620, FLY.camera.z + 5200);
  if (sun) {
    ctx.fillStyle = 'rgba(255, 244, 190, 0.9)';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 190, 0.25)';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds drift on a repeating 4200 m field so the sky never empties.
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (var i = 0; i < 26; i++) {
    var cx = (FLY.hash2(i, 7) * 4200 + 4000) % 4200 - 2100;
    var cz = (FLY.hash2(i, 13) * 4200 + 4000) % 4200 - 2100;
    var wx = FLY.camera.x + cx, wz = FLY.camera.z + cz;
    var s = project(wx, 230 + FLY.hash2(i, 3) * 90, wz);
    if (!s || s.depth > 2400) continue;
    var w = 90 * s.scale * 0.16 + 26;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, w, w * 0.32, 0, 0, Math.PI * 2);
    ctx.ellipse(s.x + w * 0.55, s.y + w * 0.08, w * 0.7, w * 0.26, 0, 0, Math.PI * 2);
    ctx.ellipse(s.x - w * 0.55, s.y + w * 0.1, w * 0.62, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

FLY.drawTerrain = function (ctx, project, p) {
  var step = 46, reach = 920;
  var gx0 = Math.floor((p.x - reach) / step) * step;
  var gz0 = Math.floor((p.z - reach) / step) * step;
  var n = Math.ceil((reach * 2) / step) + 1;
  var heights = [];
  for (var j = 0; j <= n; j++) {
    heights[j] = [];
    for (var i = 0; i <= n; i++) {
      heights[j][i] = FLY.heightAt(gx0 + i * step, gz0 + j * step);
    }
  }
  var quads = [];
  for (var jj = 0; jj < n; jj++) {
    for (var ii = 0; ii < n; ii++) {
      var x0 = gx0 + ii * step, z0 = gz0 + jj * step;
      var corners = [
        project(x0, heights[jj][ii], z0),
        project(x0 + step, heights[jj][ii + 1], z0),
        project(x0 + step, heights[jj + 1][ii + 1], z0 + step),
        project(x0, heights[jj + 1][ii], z0 + step)
      ];
      if (!corners[0] || !corners[1] || !corners[2] || !corners[3]) continue;
      // A quad straddling the camera would smear across the sky; drop it.
      var straddles = corners.some(function (s) {
        return s.depth < 7 || s.x < -FLY.W * 1.6 || s.x > FLY.W * 2.6 || s.y < -FLY.H * 1.6 || s.y > FLY.H * 2.6;
      });
      if (straddles) continue;
      var depth = (corners[0].depth + corners[2].depth) / 2;
      var hAvg = (heights[jj][ii] + heights[jj + 1][ii + 1]) / 2;
      quads.push({ c: corners, depth: depth, h: hAvg, i: ii + Math.round(gx0 / step), j: jj + Math.round(gz0 / step) });
    }
  }
  quads.sort(function (a, b) { return b.depth - a.depth; });
  quads.forEach(function (q) {
    var fog = FLY.clamp(q.depth / 1900, 0, 0.82);
    ctx.fillStyle = FLY.mixColour(FLY.groundColour(q.h, q.i, q.j), '#cfe3f2', fog);
    ctx.beginPath();
    ctx.moveTo(q.c[0].x, q.c[0].y);
    ctx.lineTo(q.c[1].x, q.c[1].y);
    ctx.lineTo(q.c[2].x, q.c[2].y);
    ctx.lineTo(q.c[3].x, q.c[3].y);
    ctx.closePath();
    ctx.fill();
  });

  // A scattering of pines where the hash says a wood should be.
  ctx.fillStyle = '#2f5d33';
  for (var tj = 0; tj < n; tj += 2) {
    for (var ti = 0; ti < n; ti += 2) {
      var tx = gx0 + ti * step + 12, tz = gz0 + tj * step + 9;
      if (FLY.hash2(ti + Math.round(gx0 / step), tj + Math.round(gz0 / step)) < 0.86) continue;
      if (FLY.runwayDistance(tx, tz) < 70) continue;
      var th = FLY.heightAt(tx, tz);
      if (th > 72) continue;
      var base = project(tx, th, tz);
      var top = project(tx, th + 13, tz);
      if (!base || !top || base.depth > 900) continue;
      var wdt = Math.max(2, 4.5 * base.scale * 0.05);
      ctx.beginPath();
      ctx.moveTo(base.x - wdt, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(base.x + wdt, base.y);
      ctx.closePath();
      ctx.fill();
    }
  }
};

FLY.drawRunway = function (ctx, project) {
  var r = FLY.RUNWAY;
  var segs = [];
  for (var z = r.z0; z < r.z1; z += 55) {
    var a = project(-r.halfWidth, 0.4, z);
    var b = project(r.halfWidth, 0.4, z);
    var c2 = project(r.halfWidth, 0.4, z + 55);
    var d = project(-r.halfWidth, 0.4, z + 55);
    if (a && b && c2 && d) segs.push({ a: a, b: b, c: c2, d: d, depth: (a.depth + c2.depth) / 2 });
  }
  segs.sort(function (p, q) { return q.depth - p.depth; });
  segs.forEach(function (s) {
    ctx.fillStyle = '#3c4148';
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.lineTo(s.c.x, s.c.y);
    ctx.lineTo(s.d.x, s.d.y);
    ctx.closePath();
    ctx.fill();
  });

  // Centreline dashes and threshold bars.
  ctx.fillStyle = '#f4f6f8';
  for (var dz = 30; dz < r.z1 - 40; dz += 90) {
    var p1 = project(-1.1, 0.55, dz), p2 = project(1.1, 0.55, dz);
    var p3 = project(1.1, 0.55, dz + 34), p4 = project(-1.1, 0.55, dz + 34);
    if (p1 && p2 && p3 && p4) {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath(); ctx.fill();
    }
  }
  for (var bar = -12; bar <= 12; bar += 6) {
    var q1 = project(bar - 1.4, 0.55, 8), q2 = project(bar + 1.4, 0.55, 8);
    var q3 = project(bar + 1.4, 0.55, 40), q4 = project(bar - 1.4, 0.55, 40);
    if (q1 && q2 && q3 && q4) {
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y);
      ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y);
      ctx.closePath(); ctx.fill();
    }
  }

  // Edge lights glow amber so the strip reads from far off.
  ctx.fillStyle = '#ffd977';
  for (var lz = 0; lz <= r.z1; lz += 110) {
    [-r.halfWidth - 1.5, r.halfWidth + 1.5].forEach(function (lx) {
      var s = project(lx, 1.2, lz);
      if (!s) return;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(1.2, 2.4 * s.scale * 0.03), 0, Math.PI * 2);
      ctx.fill();
    });
  }
};

FLY.drawRings = function (ctx, project, mission, elapsed) {
  var order = mission.rings.slice().sort(function (a, b) {
    var da = Math.pow(a.x - FLY.camera.x, 2) + Math.pow(a.z - FLY.camera.z, 2);
    var db = Math.pow(b.x - FLY.camera.x, 2) + Math.pow(b.z - FLY.camera.z, 2);
    return db - da;
  });
  order.forEach(function (ring) {
    var isNext = mission.next === ring.index;
    var px = ring.nz, pz = -ring.nx;
    var pts = [];
    for (var k = 0; k <= 28; k++) {
      var a = (k / 28) * Math.PI * 2;
      var wx = ring.x + px * Math.cos(a) * FLY.RING_RADIUS;
      var wy = ring.y + Math.sin(a) * FLY.RING_RADIUS;
      var wz = ring.z + pz * Math.cos(a) * FLY.RING_RADIUS;
      pts.push(project(wx, wy, wz));
    }
    if (pts.some(function (s) { return !s; })) return;
    var centre = project(ring.x, ring.y, ring.z);
    var width = Math.max(2, 900 / Math.max(centre.depth, 30));

    if (isNext) {
      var ground = project(ring.x, FLY.heightAt(ring.x, ring.z), ring.z);
      if (ground) {
        ctx.fillStyle = 'rgba(255, 205, 80, 0.13)';
        ctx.beginPath();
        ctx.moveTo(centre.x - width * 2.2, centre.y);
        ctx.lineTo(centre.x + width * 2.2, centre.y);
        ctx.lineTo(ground.x + width * 1.4, ground.y);
        ctx.lineTo(ground.x - width * 1.4, ground.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = ring.passed ? 'rgba(120, 200, 140, 0.45)' :
      (isNext ? '#ffcf4d' : 'rgba(210, 230, 245, 0.75)');
    ctx.lineWidth = isNext ? width * (1 + 0.18 * Math.sin(elapsed * 5)) : width * 0.7;
    ctx.beginPath();
    pts.forEach(function (s, i) {
      if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();
    if (isNext) {
      ctx.fillStyle = '#ffcf4d';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(String(ring.index + 1), centre.x, centre.y - FLY.RING_RADIUS * centre.scale * 0.05 - 8);
    }
  });
};

// The courier plane from behind: cream fuselage, red wings, a spinning prop
// disc and blinking nav lights, banked by her roll.
FLY.drawPlane = function (ctx, project, p, elapsed) {
  var s = project(p.x, p.y, p.z);
  if (!s) return;
  ctx.save();
  ctx.translate(s.x, s.y + 26);
  ctx.rotate(-p.roll * 0.85);

  var span = 150;
  // Wings with a touch of dihedral.
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath();
  ctx.moveTo(-span / 2, 6); ctx.lineTo(-14, -4); ctx.lineTo(-14, 8); ctx.lineTo(-span / 2 + 8, 14);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(span / 2, 6); ctx.lineTo(14, -4); ctx.lineTo(14, 8); ctx.lineTo(span / 2 - 8, 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(-span / 2, 3, 16, 5);
  ctx.fillRect(span / 2 - 16, 3, 16, 5);

  // Tailplane and fin.
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath();
  ctx.moveTo(-34, 26); ctx.lineTo(34, 26); ctx.lineTo(26, 34); ctx.lineTo(-26, 34);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3, 10); ctx.lineTo(3, 10); ctx.lineTo(5, -20); ctx.lineTo(-5, -20);
  ctx.closePath(); ctx.fill();

  // Fuselage and canopy.
  var body = ctx.createLinearGradient(0, -26, 0, 34);
  body.addColorStop(0, '#f6f1e3');
  body.addColorStop(1, '#cfc4a8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.ellipse(0, -8, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-3, -12, 3.4, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Propeller disc, blurred by speed.
  ctx.strokeStyle = 'rgba(40,40,46,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -24, 26, 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,40,46,0.85)';
  ctx.lineWidth = 4;
  var pa = p.propAngle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * 24, -24 + Math.sin(pa) * 5);
  ctx.lineTo(-Math.cos(pa) * 24, -24 - Math.sin(pa) * 5);
  ctx.stroke();

  // Wheels show while she is low or rolling.
  if (!p.airborne || p.y - FLY.heightAt(p.x, p.z) < 26) {
    ctx.fillStyle = '#22252a';
    ctx.beginPath(); ctx.arc(-13, 30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, 30, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Navigation lights: red to port, green to starboard, blinking in turn.
  var blink = Math.sin(elapsed * 6) > 0;
  ctx.fillStyle = blink ? '#ff5544' : '#7a241c';
  ctx.beginPath(); ctx.arc(-span / 2 + 3, 8, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = blink ? '#3f7a4a' : '#46e07a';
  ctx.beginPath(); ctx.arc(span / 2 - 3, 8, 3.4, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
};

FLY.drawScene = function (ctx, p, mission, elapsed) {
  var project = FLY.projector();
  FLY.drawSky(ctx, project);
  FLY.drawTerrain(ctx, project, p);
  FLY.drawRunway(ctx, project);
  FLY.drawRings(ctx, project, mission, elapsed);
  FLY.drawPlane(ctx, project, p, elapsed);
  return project;
};
