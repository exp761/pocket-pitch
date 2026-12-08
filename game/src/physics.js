// Pocket Pitch — physics: movement, ball, tackles, goals, clock.
// Runs after ai.js each frame. All positions are pitch coordinates.

var PP = window.PP || (window.PP = {});

/** Kick the ball from a carrier toward a point, with optional lift. */
function doKickTo(state, carrier, x, y, speed, lift) {
  var ball = state.ball;
  var a = PP.angleTo(carrier.x, carrier.y, x, y);
  ball.vx = Math.cos(a) * speed;
  ball.vy = Math.sin(a) * speed;
  ball.vz = lift || 0;
  ball.z = 0;
  ball.owner = null;
  carrier.actCooldown = 0.9;
}

/** Pass to a teammate, leading them by their velocity. */
function doPass(state, carrier, mate) {
  var lead = 0.22;
  var tx = mate.x + mate.vx * lead;
  var ty = mate.y + mate.vy * lead;
  doKickTo(state, carrier, tx, ty, PP.PASS_SPEED, 0);
  PP.soundPass();
}

/** Shoot at the goal the carrier attacks, aiming for the far post. */
function doShoot(state, carrier) {
  var goal = PP.attackGoal(carrier.team);
  var keeper = null;
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (p.team !== carrier.team && p.role === 'GK') keeper = p;
  }
  var cy = (goal.y0 + goal.y1) / 2;
  var aimY = keeper && keeper.y > cy
    ? goal.y0 + 22
    : goal.y1 - 22;
  doKickTo(state, carrier, goal.x, aimY, PP.SHOOT_SPEED, 170);
  PP.soundKick();
}

/** Move one player toward its target point. */
function movePlayer(state, p, dt) {
  var dx = p.targetX - p.x;
  var dy = p.targetY - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  var top = p.stamina <= 0 ? PP.TIRED_SPEED : (p.sprinting ? PP.SPRINT_SPEED : PP.WALK_SPEED);
  var want = 0;
  if (d > 4) {
    want = Math.min(top, d * 6);
    var sp = want / d;
    var tx = dx * sp, ty = dy * sp;
    var k = Math.min(1, PP.PLAYER_ACCEL * dt / Math.max(1, want));
    p.vx += (tx - p.vx) * k;
    p.vy += (ty - p.vy) * k;
  } else {
    p.vx *= Math.max(0, 1 - 10 * dt);
    p.vy *= Math.max(0, 1 - 10 * dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = PP.clamp(p.x, PP.PITCH_X + PP.PLAYER_R, PP.PITCH_X + PP.PITCH_W - PP.PLAYER_R);
  p.y = PP.clamp(p.y, PP.PITCH_Y + PP.PLAYER_R, PP.PITCH_Y + PP.PITCH_H - PP.PLAYER_R);
  if (Math.abs(p.vx) + Math.abs(p.vy) > 20) p.face = p.vx >= 0 ? 1 : -1;
  // Stamina: sprinting drains, resting regens.
  if (p.sprinting && (Math.abs(p.vx) + Math.abs(p.vy) > 40)) {
    p.stamina = Math.max(0, p.stamina - PP.STAMINA_DRAIN * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + PP.STAMINA_REGEN * dt);
  }
  if (p.actCooldown === undefined) p.actCooldown = 0;
  if (p.actCooldown > 0) p.actCooldown -= dt;
  if (p.celebrate > 0) p.celebrate -= dt;
}

/** Give the ball to a player standing on it. */
function tryPossess(state, p) {
  var ball = state.ball;
  if (ball.owner !== null) return;
  if (Math.abs(ball.vx) + Math.abs(ball.vy) > 260) return;
  if (PP.dist(p.x, p.y, ball.x, ball.y) < PP.PLAYER_R + PP.BALL_R + 4) {
    ball.owner = p;
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
  }
}

/** An opponent touching the carrier steals after STEAL_TIME. */
function trySteal(state, carrier, dt) {
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (p.team === carrier.team) continue;
    if (PP.dist(p.x, p.y, carrier.x, carrier.y) < PP.PLAYER_R * 2 + 2) {
      carrier.stealTimer += dt;
      if (carrier.stealTimer >= PP.STEAL_TIME) {
        carrier.stealTimer = 0;
        state.ball.owner = p;
        state.ball.vx = 0; state.ball.vy = 0;
        return;
      }
    }
  }
  carrier.stealTimer = Math.max(0, carrier.stealTimer - dt * 2);
}

/** Integrate the ball: friction, walls, goal mouths, height. */
function moveBall(state, dt) {
  var ball = state.ball;
  if (ball.owner) {
    var o = ball.owner;
    var a = o.face >= 0 ? 0 : Math.PI;
    ball.x = o.x + Math.cos(a) * PP.DRIBBLE_OFFSET;
    ball.y = o.y + Math.sin(a) * PP.DRIBBLE_OFFSET * 0.4;
    ball.vx = 0; ball.vy = 0;
    return;
  }
  var damp = Math.exp(-PP.BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.abs(ball.vx) < PP.BALL_STOP && Math.abs(ball.vy) < PP.BALL_STOP && ball.z <= 0) {
    ball.vx = 0; ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Height: a lifted ball rises and falls; it cannot be caught mid-air.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  var top = PP.PITCH_Y, bottom = PP.PITCH_Y + PP.PITCH_H;
  var left = PP.PITCH_X, right = PP.PITCH_X + PP.PITCH_W;
  var cy = PP.PITCH_Y + PP.PITCH_H / 2;
  var inMouth = ball.y > cy - PP.GOAL_MOUTH / 2 && ball.y < cy + PP.GOAL_MOUTH / 2;
  // Left / right: a goal the moment the ball crosses the line inside the
  // mouth; a wall bounce everywhere else along the goal line.
  if (ball.x < left && inMouth) { PP.onGoal(state, 1); resetAfterGoal(state); return; }
  if (ball.x > right && inMouth) { PP.onGoal(state, 0); resetAfterGoal(state); return; }
  if (!inMouth) {
    if (ball.x < left + PP.BALL_R) { ball.x = left + PP.BALL_R; ball.vx = Math.abs(ball.vx) * 0.55; }
    if (ball.x > right - PP.BALL_R) { ball.x = right - PP.BALL_R; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.y < top + PP.BALL_R) { ball.y = top + PP.BALL_R; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > bottom - PP.BALL_R) { ball.y = bottom - PP.BALL_R; ball.vy = -Math.abs(ball.vy) * 0.55; }
}

/** After a goal: freeze the ball, wait out the banner, then kick off. */
function resetAfterGoal(state) {
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.z = 0;
  state.ball.owner = null;
}

/** Advance particles and crowd excitement. */
function updateEffects(state, dt) {
  state.crowd = Math.max(0.25, state.crowd - dt * 0.25);
  for (var i = state.particles.length - 1; i >= 0; i--) {
    var pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
    pt.vy += 420 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.spin * dt;
  }
  if (state.banner) state.banner.time += dt;
}

/** One physics step for the whole match. */
function physicsUpdate(state, dt) {
  state.time += dt;
  if (state.phase === 'play') {
    // Clock.
    if (!state.goldenGoal) {
      state.clock -= dt;
      if (state.clock <= 0) {
        state.clock = 0;
        if (state.score[0] === state.score[1]) {
          state.goldenGoal = true;
          state.clock = PP.GOLDEN_GOAL_SECONDS;
          state.banner = { text: 'GOLDEN GOAL', sub: 'Next goal wins it', time: 0 };
        } else {
          PP.endMatch(state);
          return;
        }
      }
    } else {
      state.clock -= dt;
      if (state.clock <= 0) { PP.endMatch(state); return; }
    }
  }
  if (state.phase === 'kickoff') {
    state.phaseTime += dt;
    if (state.phaseTime >= PP.KICKOFF_PAUSE) {
      state.phase = 'play';
      state.phaseTime = 0;
    }
  }
  if (state.phase === 'goal') {
    state.phaseTime += dt;
    updateEffects(state, dt);
    if (state.phaseTime >= PP.GOAL_PAUSE) {
      if (state.winner >= 0) { PP.endMatch(state); return; }
      state.banner = null;
      // The team that conceded kicks off.
      PP.resetPositions(state, 1 - state.lastScorer);
      state.phase = 'kickoff';
      state.phaseTime = 0;
    }
    return;
  }
  if (state.phase !== 'play') {
    updateEffects(state, dt);
    return;
  }
  // AI acts through wantShoot / wantPass flags.
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (state.ball.owner === p) {
      if (p.wantShoot && (p.actCooldown || 0) <= 0) { doShoot(state, p); p.wantShoot = false; }
      else if (p.wantPass && (p.actCooldown || 0) <= 0) { doPass(state, p, p.wantPass); p.wantPass = null; }
    }
  }
  for (var j = 0; j < state.players.length; j++) {
    movePlayer(state, state.players[j], dt);
  }
  var carrier = state.ball.owner;
  if (carrier) trySteal(state, carrier, dt);
  moveBall(state, dt);
  if (state.ball.owner === null) {
    for (var k = 0; k < state.players.length; k++) tryPossess(state, state.players[k]);
  }
  // The human controls the home player nearest the ball.
  if (state.phase === 'play') {
    var best = null, bestD = Infinity;
    for (var m = 0; m < 3; m++) {
      var hp = state.players[m];
      var d = PP.dist(hp.x, hp.y, state.ball.x, state.ball.y);
      if (d < bestD) { bestD = d; best = m; }
    }
    state.controlled = best;
  }
  updateEffects(state, dt);
}

PP.doKickTo = doKickTo;
PP.doPass = doPass;
PP.doShoot = doShoot;
PP.movePlayer = movePlayer;
PP.tryPossess = tryPossess;
PP.trySteal = trySteal;
PP.moveBall = moveBall;
PP.updateEffects = updateEffects;
PP.physicsUpdate = physicsUpdate;
