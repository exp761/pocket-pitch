// Pocket Pitch — all drawing: pitch, crowd, players, ball, HUD, banners.
// Canvas 2D only, no images: every visual is drawn from code so the
// game loads nothing over the network.

var PP = window.PP || (window.PP = {});

// Crowd dots, placed once around the pitch (seeded, so they never move).
var crowdDots = null;

function crowdInit() {
  if (crowdDots) return;
  crowdDots = [];
  var rng = PP.makeRng(77);
  var x0 = PP.PITCH_X, x1 = PP.PITCH_X + PP.PITCH_W;
  var y0 = PP.PITCH_Y, y1 = PP.PITCH_Y + PP.PITCH_H;
  var palette = ['#ffd23f', '#ff5d8f', '#7ee0ff', '#ffffff', '#ff9a3d', '#b8f28a'];
  function ring(xa, ya, xb, yb, count) {
    for (var i = 0; i < count; i++) {
      var t = rng();
      crowdDots.push({
        x: xa + (xb - xa) * t,
        y: ya + (yb - ya) * t + (rng() - 0.5) * 26,
        color: palette[Math.floor(rng() * palette.length)],
        r: 2.5 + rng() * 2.5,
        phase: rng() * PP.TAU,
        speed: 6 + rng() * 6,
      });
    }
  }
  ring(x0 - 70, y0 - 34, x1 + 70, y0 - 34, 150);   // top stand
  ring(x0 - 70, y1 + 34, x1 + 70, y1 + 34, 150);   // bottom stand
  ring(x0 - 70, y0 + 20, x0 - 70, y1 - 20, 60);    // left stand
  ring(x1 + 70, y0 + 20, x1 + 70, y1 - 20, 60);    // right stand
}

function drawPitch(ctx, state) {
  var x = PP.PITCH_X, y = PP.PITCH_Y, w = PP.PITCH_W, h = PP.PITCH_H;
  // Surround: dark green apron.
  ctx.fillStyle = '#0c3d24';
  ctx.fillRect(0, 0, PP.CANVAS_W, PP.CANVAS_H);
  // Mowing stripes.
  for (var i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f8a4c' : '#1b7a43';
    ctx.fillRect(x + (i * w) / 10, y, w / 10, h);
  }
  // Border and markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 70, 0, PP.TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, PP.TAU);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  var cy = y + h / 2;
  ctx.strokeRect(x, cy - 130, 130, 260);
  ctx.strokeRect(x, cy - 70, 55, 140);
  ctx.strokeRect(x + w - 130, cy - 130, 130, 260);
  ctx.strokeRect(x + w - 55, cy - 70, 55, 140);
  // Penalty spots.
  ctx.beginPath(); ctx.arc(x + 92, cy, 4, 0, PP.TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 92, cy, 4, 0, PP.TAU); ctx.fill();
  // Goals: white frames with nets, drawn over the border.
  drawGoal(ctx, x, cy, -1);
  drawGoal(ctx, x + w, cy, 1);
}

function drawGoal(ctx, gx, cy, dir) {
  var mouth = PP.GOAL_MOUTH;
  var depth = PP.GOAL_DEPTH;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(dir < 0 ? gx - depth : gx, cy - mouth / 2, depth, mouth);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gx, cy - mouth / 2);
  ctx.lineTo(gx + dir * depth, cy - mouth / 2);
  ctx.lineTo(gx + dir * depth, cy + mouth / 2);
  ctx.lineTo(gx, cy + mouth / 2);
  ctx.stroke();
  // Net mesh.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (var i = 1; i < 4; i++) {
    var ny = cy - mouth / 2 + (mouth * i) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, ny);
    ctx.lineTo(gx + dir * depth, ny);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrowd(ctx, state) {
  crowdInit();
  var jump = state.crowd;
  for (var i = 0; i < crowdDots.length; i++) {
    var d = crowdDots[i];
    var lift = Math.abs(Math.sin(state.time * d.speed + d.phase)) * 10 * jump;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - lift, d.r, 0, PP.TAU);
    ctx.fill();
  }
}

function drawPlayers(ctx, state) {
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    var team = PP.TEAMS[p.team];
    var isControlled = i === state.controlled && state.phase === 'play';
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PP.PLAYER_R * 0.85, PP.PLAYER_R * 0.9, PP.PLAYER_R * 0.35, 0, 0, PP.TAU);
    ctx.fill();
    // Selection ring for the controlled player.
    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PP.PLAYER_R + 6, 0, PP.TAU);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', p.x, p.y - PP.PLAYER_R - 10);
    }
    // Body: kit circle with trim ring and number.
    var bounce = p.celebrate > 0 ? Math.abs(Math.sin(state.time * 10 + i)) * 8 : 0;
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y - bounce, PP.PLAYER_R, 0, PP.TAU);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - bounce);
    ctx.lineTo(p.x + p.face * (PP.PLAYER_R - 2), p.y - bounce);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y - bounce + 0.5);
    // Role tag for the keeper.
    if (p.role === 'GK') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('GK', p.x, p.y + PP.PLAYER_R + 11);
    }
    // Stamina arc under the controlled player.
    if (isControlled) {
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PP.PLAYER_R + 11, 0, PP.TAU);
      ctx.stroke();
      ctx.strokeStyle = p.stamina > 30 ? '#7CFC66' : '#ff5346';
      ctx.beginPath();
      ctx.arc(p.x, p.y, PP.PLAYER_R + 11, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * PP.TAU);
      ctx.stroke();
    }
  }
}

function drawBall(ctx, state) {
  var b = state.ball;
  var shadowY = b.y + PP.BALL_R + 2;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x, shadowY, PP.BALL_R * (1 - Math.min(0.5, b.z / 240)), PP.BALL_R * 0.4, 0, 0, PP.TAU);
  ctx.fill();
  var by = b.y - b.z * 0.45;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, by, PP.BALL_R, 0, PP.TAU);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Patches so the ball reads at speed.
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x - 2, by - 2, 2.2, 0, PP.TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 3.5, by + 2.5, 1.8, 0, PP.TAU);
  ctx.fill();
  // Motion trail on a fast ball.
  var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (speed > 300) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - (b.vx / speed) * 26, by - (b.vy / speed) * 26);
    ctx.lineTo(b.x - (b.vx / speed) * 8, by - (b.vy / speed) * 8);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (var i = 0; i < state.particles.length; i++) {
    var pt = state.particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.6);
    ctx.restore();
  }
}

function drawHud(ctx, state) {
  var cx = PP.CANVAS_W / 2;
  // Scoreboard bar.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, cx - 330, 10, 660, 52, 10);
  ctx.fill();
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = PP.TEAMS[0].color;
  roundRect(ctx, cx - 330, 10, 150, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(PP.TEAMS[0].short, cx - 318, 37);
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score[0]), cx - 132, 38);
  // Clock.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(PP.clockText(state), cx, 38);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(state.goldenGoal ? 'OVERTIME' : 'MATCH', cx, 56);
  // Away side.
  ctx.fillStyle = PP.TEAMS[1].color;
  roundRect(ctx, cx + 180, 10, 150, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score[1]), cx + 132, 38);
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(PP.TEAMS[1].short, cx + 318, 37);
  // Bottom hints: stamina of the controlled player + controls.
  var p = state.players[state.controlled];
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px sans-serif';
  ctx.fillText('Stamina', 16, PP.CANVAS_H - 34);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(16, PP.CANVAS_H - 26, 150, 10);
  ctx.fillStyle = p.stamina > 30 ? '#7CFC66' : '#ff5346';
  ctx.fillRect(16, PP.CANVAS_H - 26, 150 * (p.stamina / 100), 10);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Space pass · K shoot · Shift sprint · P pause · R restart', PP.CANVAS_W - 16, PP.CANVAS_H - 26);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  var b = state.banner;
  var cx = PP.CANVAS_W / 2;
  var cy = PP.CANVAS_H / 2 - 40;
  var pop = b.time < 0.25 ? b.time / 0.25 : 1;
  ctx.save();
  ctx.globalAlpha = Math.min(1, pop * 1.4);
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.text, 0, -12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(b.sub, 0, 32);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,26,15,0.82)';
  ctx.fillRect(0, 0, PP.CANVAS_W, PP.CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('POCKET PITCH', PP.CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('3-a-side street soccer — first to 3, or best after 2:00', PP.CANVAS_W / 2, 250);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Ember Foxes  vs  Harbor Gulls', PP.CANVAS_W / 2, 300);
  ctx.fillStyle = '#7CFC66';
  ctx.font = 'bold 22px sans-serif';
  var blink = Math.sin(state.time * 4) > -0.2;
  if (blink) ctx.fillText('Press Enter or click to kick off', PP.CANVAS_W / 2, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / arrows — move     Space — pass to a teammate (or click one)', PP.CANVAS_W / 2, 440);
  ctx.fillText('K — shoot     Shift — sprint (uses stamina)     P — pause     R — restart', PP.CANVAS_W / 2, 470);
  ctx.fillText('Click a teammate to aim a pass at them. The ball carrier can be tackled — protect it.', PP.CANVAS_W / 2, 500);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, PP.CANVAS_W, PP.CANVAS_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', PP.CANVAS_W / 2, PP.CANVAS_H / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to resume', PP.CANVAS_W / 2, PP.CANVAS_H / 2 + 34);
}

/** Draw one frame of the match. */
function render(ctx, state, paused) {
  crowdInit();
  drawPitch(ctx, state);
  drawCrowd(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (paused) drawPaused(ctx);
}

PP.crowdInit = crowdInit;
PP.render = render;
