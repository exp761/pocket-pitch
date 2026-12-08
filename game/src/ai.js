// Pocket Pitch — team AI: pressing, support runs, shooting.
// Every player except the human-controlled one gets a target point and a
// desired speed from here; physics.js does the moving.

var PP = window.PP || (window.PP = {});

/** Distance from a player to the ball. */
function ballDist(state, p) {
  return PP.dist(p.x, p.y, state.ball.x, state.ball.y);
}

/** The nearest player of a team to a point. */
function nearestTo(state, teamIndex, x, y) {
  var best = null, bestD = Infinity;
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (p.team !== teamIndex) continue;
    var d = PP.dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** Is the ball loose (no owner) and slow enough to chase? */
function ballLoose(state) {
  return state.ball.owner === null;
}

/** Pick a pass target: the teammate most open toward the attack. */
function pickPassTarget(state, carrier) {
  var goal = PP.attackGoal(carrier.team);
  var best = null, bestScore = -Infinity;
  for (var i = 0; i < state.players.length; i++) {
    var mate = state.players[i];
    if (mate.team !== carrier.team || mate === carrier) continue;
    // Openness: distance to the nearest opponent.
    var opp = nearestTo(state, 1 - carrier.team, mate.x, mate.y);
    var openness = PP.dist(mate.x, mate.y, opp.x, opp.y);
    // Progress: how far upfield the mate is, toward the goal attacked.
    var progress = (mate.x - carrier.x) * PP.TEAMS[carrier.team].attackDir;
    var score = openness + progress * 0.9;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

/** Decide one AI player's movement target for this frame. */
function aiDecide(state, p, dt) {
  var ball = state.ball;
  var myGoal = PP.defendGoal(p.team);
  var theirGoal = PP.attackGoal(p.team);
  var carrier = ball.owner;
  var iHaveIt = carrier === p;
  var mateHasIt = carrier !== null && carrier.team === p.team;
  var oppHasIt = carrier !== null && carrier.team !== p.team;

  // --- I have the ball: dribble, pass under pressure, shoot in range.
  if (iHaveIt) {
    var goalD = PP.dist(p.x, p.y, theirGoal.x, (theirGoal.y0 + theirGoal.y1) / 2);
    var presser = nearestTo(state, 1 - p.team, p.x, p.y);
    var pressure = PP.dist(p.x, p.y, presser.x, presser.y);
    if (goalD < 300 && p.role !== 'GK') {
      p.wantShoot = true;
      p.targetX = theirGoal.x;
      p.targetY = (theirGoal.y0 + theirGoal.y1) / 2;
      return;
    }
    if (pressure < 70) {
      var mate = pickPassTarget(state, p);
      var mateOpp = mate ? nearestTo(state, 1 - p.team, mate.x, mate.y) : null;
      if (mate && PP.dist(mate.x, mate.y, mateOpp.x, mateOpp.y) > 80) {
        p.wantPass = mate;
        p.targetX = mate.x; p.targetY = mate.y;
        return;
      }
    }
    // Dribble upfield, veering away from the nearest opponent.
    var away = PP.angleTo(presser.x, presser.y, p.x, p.y);
    p.targetX = p.x + PP.TEAMS[p.team].attackDir * 90 + Math.cos(away) * 40;
    p.targetY = p.y + Math.sin(away) * 40 + (PP.PITCH_Y + PP.PITCH_H / 2 - p.y) * 0.1;
    p.wantShoot = false;
    p.wantPass = null;
    return;
  }

  // --- A teammate has it: support, spread out, stay onside of the ball.
  if (mateHasIt) {
    var anchor = PP.FORMATION[p.role === 'GK' ? 0 : p.role === 'DF' ? 1 : 2];
    var ax = PP.PITCH_X + anchor.x * PP.PITCH_W;
    if (PP.TEAMS[p.team].attackDir < 0) ax = PP.PITCH_X + PP.PITCH_W - anchor.x * PP.PITCH_W;
    var shift = (ball.x - (PP.PITCH_X + PP.PITCH_W / 2)) * 0.35;
    p.targetX = PP.clamp(ax + shift, PP.PITCH_X + 30, PP.PITCH_X + PP.PITCH_W - 30);
    p.targetY = PP.clamp(p.homeY + (ball.y - p.homeY) * 0.25, PP.PITCH_Y + 30, PP.PITCH_Y + PP.PITCH_H - 30);
    if (p.role === 'GK') { p.targetX = myGoal.x + PP.TEAMS[p.team].attackDir * 30; p.targetY = PP.clamp(ball.y, myGoal.y0, myGoal.y1); }
    p.wantShoot = false; p.wantPass = null;
    return;
  }

  // --- Opponent has it, or the ball is loose: press or cover.
  var closest = nearestTo(state, p.team, ball.x, ball.y);
  if (closest === p && p.role !== 'GK') {
    // Press the carrier (or chase the loose ball).
    p.targetX = ball.x + (ball.vx || 0) * 0.12;
    p.targetY = ball.y + (ball.vy || 0) * 0.12;
    p.sprinting = true;
  } else if (p.role === 'GK') {
    // Keeper tracks the ball along the goal line, rushes a close ball.
    var bd = ballDist(state, p);
    if (bd < 150 && (oppHasIt || ballLoose(state))) {
      p.targetX = ball.x;
      p.targetY = ball.y;
    } else {
      p.targetX = myGoal.x + PP.TEAMS[p.team].attackDir * 28;
      p.targetY = PP.clamp(ball.y, myGoal.y0 - 20, myGoal.y1 + 20);
    }
  } else {
    // Cover: goal-side of the ball, between ball and our goal.
    var gx = myGoal.x, gy = (myGoal.y0 + myGoal.y1) / 2;
    p.targetX = PP.clamp(PP.lerp(ball.x, gx, 0.45), PP.PITCH_X + 30, PP.PITCH_X + PP.PITCH_W - 30);
    p.targetY = PP.clamp(PP.lerp(ball.y, gy, 0.45), PP.PITCH_Y + 30, PP.PITCH_Y + PP.PITCH_H - 30);
  }
  p.wantShoot = false; p.wantPass = null;
}

/** Run the AI for every non-controlled player. */
function aiUpdate(state, dt) {
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (i === state.controlled && state.phase === 'play') continue;
    p.sprinting = false;
    aiDecide(state, p, dt);
  }
}

PP.ballDist = ballDist;
PP.nearestTo = nearestTo;
PP.ballLoose = ballLoose;
PP.pickPassTarget = pickPassTarget;
PP.aiDecide = aiDecide;
PP.aiUpdate = aiUpdate;
