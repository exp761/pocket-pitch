// Pocket Pitch — game loop, state machine, human controls, screenshot poses.
// Boots the match, runs one fixed frame at a time, and exposes the
// ?shot= poses the screenshot tool uses (start, play, goal, end).

var PP = window.PP || (window.PP = {});

var canvas = null;
var ctx = null;
var state = null;
var paused = false;
var lastNow = 0;

/** The teammate under the mouse click, if any (for click-to-pass). */
function clickedTeammate() {
  var m = PP.inputMouse();
  for (var i = 0; i < 3; i++) {
    var p = state.players[i];
    if (PP.dist(m.x, m.y, p.x, p.y) < 46) return p;
  }
  return null;
}

/** Human pass: to the clicked teammate, else the best open one. */
function humanPass() {
  var cp = state.players[state.controlled];
  if (state.ball.owner !== cp) return;
  if (cp.actCooldown > 0) return;
  var mate = clickedTeammate();
  if (!mate) mate = PP.pickPassTarget(state, cp);
  if (mate) PP.doPass(state, cp, mate);
}

/** Human shoot at the goal we attack. */
function humanShoot() {
  var cp = state.players[state.controlled];
  if (state.ball.owner !== cp) return;
  if (cp.actCooldown > 0) return;
  PP.doShoot(state, cp);
}

/** Steer the controlled player from the keyboard. */
function humanMove() {
  var cp = state.players[state.controlled];
  var mv = PP.inputMoveVector();
  cp.targetX = cp.x + mv.x * 80;
  cp.targetY = cp.y + mv.y * 80;
  cp.sprinting = PP.inputHeld('shift') && (mv.x !== 0 || mv.y !== 0);
}

/** Start a fresh match and keep the debug handle pointing at it. */
function resetMatch() {
  state = PP.newMatch((Date.now() % 100000) + 1);
  window.__pocketPitch = state;
  paused = false;
}

/** One frame of the state machine. */
function update(dt) {
  if (PP.inputPressed('p') && (state.phase === 'play' || state.phase === 'kickoff')) {
    paused = !paused;
  }
  if (PP.inputPressed('r') && state.phase !== 'title') {
    resetMatch();
  }
  if (paused) return;
  if (state.phase === 'title') {
    if (PP.inputPressed('enter') || PP.inputClicked()) {
      PP.soundUnlock();
      PP.soundClick();
      PP.startMatch(state);
    }
    return;
  }
  if (state.phase === 'fulltime') {
    if (PP.inputPressed('enter') || PP.inputPressed('r') || PP.inputClicked()) {
      PP.soundClick();
      resetMatch();
      PP.startMatch(state);
    }
    return;
  }
  if (state.phase === 'play') {
    humanMove();
    if (PP.inputPressed('space') || PP.inputPressed('j')) humanPass();
    if (PP.inputPressed('k') || PP.inputPressed('l')) humanShoot();
    if (PP.inputClicked()) {
      var mate = clickedTeammate();
      if (mate && state.ball.owner === state.players[state.controlled]) humanPass();
    }
  }
  PP.aiUpdate(state, dt);
  PP.physicsUpdate(state, dt);
}

/** Main loop: fixed clamp on dt so a slow frame cannot tunnel the ball. */
function frame(now) {
  var dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  update(dt);
  PP.render(ctx, state, paused);
  PP.inputEndFrame();
  requestAnimationFrame(frame);
}

// ---- screenshot poses (?shot=start|play|goal|end) ----

/** Place a player at an exact spot (pose setup helper). */
function posePlayer(idx, x, y, face) {
  var p = state.players[idx];
  p.x = x; p.y = y;
  p.vx = 0; p.vy = 0;
  p.face = face === undefined ? 1 : face;
  p.targetX = x; p.targetY = y;
  return p;
}

function applyPose(kind) {
  var cx = PP.PITCH_X + PP.PITCH_W / 2;
  var cy = PP.PITCH_Y + PP.PITCH_H / 2;
  if (kind === 'start') {
    state.phase = 'kickoff';
    state.phaseTime = 0.6;
    state.score = [0, 0];
    state.clock = PP.MATCH_SECONDS;
    state.banner = null;
    state.crowd = 0.35;
    // The kicking striker stands over the ball at the centre spot.
    posePlayer(2, cx - 38, cy + 28, 1);
    return;
  }
  if (kind === 'play') {
    PP.rngSeed(4242);
    state.phase = 'play';
    state.score = [1, 0];
    state.clock = 85;
    state.crowd = 0.6;
    // Home striker dribbles into the away box, defender closing in.
    posePlayer(0, PP.PITCH_X + 70, cy, 1);            // home keeper
    posePlayer(1, PP.PITCH_X + 560, cy + 130, 1);     // home defender in support
    var fw = posePlayer(2, PP.PITCH_X + 930, cy - 30, 1); // home striker on the ball
    posePlayer(3, PP.PITCH_X + PP.PITCH_W - 60, cy - 40, -1); // away keeper off his line
    posePlayer(4, PP.PITCH_X + 880, cy + 10, -1);     // away defender pressing
    posePlayer(5, PP.PITCH_X + 700, cy - 120, -1);    // away striker tracking back
    state.ball.owner = fw;
    state.ball.x = fw.x + PP.DRIBBLE_OFFSET;
    state.ball.y = fw.y;
    state.controlled = 2;
    return;
  }
  if (kind === 'goal') {
    PP.rngSeed(99);
    state.phase = 'goal';
    state.phaseTime = 0.8;
    state.score = [2, 1];
    state.clock = 47;
    state.crowd = 1;
    state.lastScorer = 0;
    state.banner = { text: 'GOAL!', sub: 'Ember Foxes score', time: 0.8 };
    PP.spawnConfetti(state, 0);
    state.ball.owner = null;
    state.ball.x = PP.PITCH_X + PP.PITCH_W + 12;
    state.ball.y = cy - 10;
    state.ball.vx = 0; state.ball.vy = 0;
    posePlayer(0, PP.PITCH_X + 90, cy + 90, 1);
    posePlayer(1, PP.PITCH_X + 700, cy + 150, 1);
    var scorer = posePlayer(2, PP.PITCH_X + 900, cy - 60, 1);
    scorer.celebrate = 2;
    posePlayer(3, PP.PITCH_X + PP.PITCH_W - 40, cy + 30, -1);
    posePlayer(4, PP.PITCH_X + 820, cy + 40, -1);
    posePlayer(5, PP.PITCH_X + 640, cy - 100, -1);
    state.controlled = 2;
    return;
  }
  if (kind === 'end') {
    PP.rngSeed(7);
    state.phase = 'fulltime';
    state.phaseTime = 0;
    state.score = [3, 2];
    state.clock = 0;
    state.crowd = 0.9;
    state.winner = 0;
    state.banner = { text: 'FULL TIME', sub: 'Ember Foxes win 3 : 2', time: 0.8 };
    posePlayer(0, PP.PITCH_X + 120, cy, 1);
    posePlayer(1, PP.PITCH_X + 480, cy + 120, 1);
    var hero = posePlayer(2, cx, cy - 40, 1);
    hero.celebrate = 3;
    posePlayer(3, PP.PITCH_X + PP.PITCH_W - 80, cy + 60, -1);
    posePlayer(4, PP.PITCH_X + 760, cy - 140, -1);
    posePlayer(5, PP.PITCH_X + 620, cy + 100, -1);
    state.ball.owner = null;
    state.ball.x = cx + 60;
    state.ball.y = cy + 60;
    state.controlled = 2;
  }
}

/** Boot: find the canvas, build the state, run or pose. */
function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  PP.inputInit(canvas);
  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '20261208', 10) || 20261208;
  state = PP.newMatch(seed);
  window.__pocketPitch = state;
  var shot = params.get('shot');
  if (shot) {
    applyPose(shot);
    state.time = shot === 'goal' ? 0.8 : shot === 'play' ? 35 : 0;
    PP.render(ctx, state, false);
    window.__shotReady = true;
    return;
  }
  canvas.addEventListener('mousedown', PP.soundUnlock);
  window.addEventListener('keydown', PP.soundUnlock);
  lastNow = performance.now();
  requestAnimationFrame(frame);
}

PP.boot = boot;
PP.clickedTeammate = clickedTeammate;
PP.humanPass = humanPass;
PP.humanShoot = humanShoot;
PP.humanMove = humanMove;
PP.update = update;
PP.applyPose = applyPose;

document.addEventListener('DOMContentLoaded', boot);
