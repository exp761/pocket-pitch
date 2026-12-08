// Pocket Pitch — match state: players, ball, score, clock, phases.
// A state is plain data; ai.js moves it, physics.js integrates it,
// render.js draws it. Phases: title, kickoff, play, goal, fulltime.

var PP = window.PP || (window.PP = {});

/** A player at its formation anchor for its team and role. */
function makePlayer(teamIndex, roleIndex) {
  var team = PP.TEAMS[teamIndex];
  var anchor = PP.FORMATION[roleIndex];
  var x = PP.PITCH_X + anchor.x * PP.PITCH_W;
  if (team.attackDir < 0) x = PP.PITCH_X + PP.PITCH_W - anchor.x * PP.PITCH_W;
  var y = PP.PITCH_Y + anchor.y * PP.PITCH_H;
  return {
    team: teamIndex,
    role: anchor.role,
    number: roleIndex + 1 + teamIndex * 3,
    x: x, y: y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    stamina: 100,
    sprinting: false,
    stealTimer: 0,
    actCooldown: 0,
    targetX: x, targetY: y,
    face: team.attackDir,
    celebrate: 0,
  };
}

/** Fresh match state. seed drives the RNG stream for the whole match. */
function newMatch(seed) {
  PP.rngSeed(seed || 20261208);
  var players = [];
  for (var t = 0; t < 2; t++) {
    for (var r = 0; r < 3; r++) players.push(makePlayer(t, r));
  }
  var state = {
    players: players,
    ball: { x: PP.PITCH_X + PP.PITCH_W / 2, y: PP.PITCH_Y + PP.PITCH_H / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null },
    score: [0, 0],
    clock: PP.MATCH_SECONDS,
    goldenGoal: false,
    phase: 'title',
    phaseTime: 0,
    kickoffTeam: 0,
    controlled: 2,        // index into players: home striker starts on the ball
    crowd: 0.25,          // crowd excitement 0..1
    particles: [],
    banner: null,         // { text, sub, time }
    message: null,
    lastScorer: -1,
    winner: -1,           // -1 none yet, 0 home, 1 away, 2 draw
    time: 0,
    shotPose: null,
  };
  resetPositions(state, 0);
  state.ball.owner = state.players[2];
  return state;
}

/** Put every player on its anchor and the ball at centre. */
function resetPositions(state, kickoffTeam) {
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    p.x = p.homeX; p.y = p.homeY;
    p.vx = 0; p.vy = 0;
    p.stamina = 100;
    p.stealTimer = 0;
    p.celebrate = 0;
    p.targetX = p.homeX; p.targetY = p.homeY;
  }
  state.ball.x = PP.PITCH_X + PP.PITCH_W / 2;
  state.ball.y = PP.PITCH_Y + PP.PITCH_H / 2;
  state.ball.vx = 0; state.ball.vy = 0;
  state.ball.z = 0; state.ball.vz = 0;
  state.ball.owner = state.players[kickoffTeam === 0 ? 2 : 5];
  state.kickoffTeam = kickoffTeam;
  state.particles = [];
}

/** Start the match from the title screen. */
function startMatch(state) {
  state.phase = 'kickoff';
  state.phaseTime = 0;
  state.banner = null;
  PP.soundWhistle(1);
}

/** Enter the goal celebration for teamIndex, then kick off again. */
function onGoal(state, teamIndex) {
  state.score[teamIndex]++;
  state.lastScorer = teamIndex;
  state.phase = 'goal';
  state.phaseTime = 0;
  state.crowd = 1;
  state.banner = { text: 'GOAL!', sub: PP.TEAMS[teamIndex].name + ' score', time: 0 };
  spawnConfetti(state, teamIndex);
  for (var i = 0; i < state.players.length; i++) {
    if (state.players[i].team === teamIndex) state.players[i].celebrate = PP.GOAL_PAUSE;
  }
  PP.soundGoal();
  // First to the win score, or any goal in golden-goal overtime, ends it.
  if (state.goldenGoal || state.score[teamIndex] >= PP.WIN_SCORE) {
    state.winner = teamIndex;
  }
}

/** End the match: winner is the higher score, or a draw. */
function endMatch(state) {
  state.phase = 'fulltime';
  state.phaseTime = 0;
  if (state.score[0] === state.score[1]) {
    state.winner = 2;
    state.banner = { text: 'FULL TIME', sub: 'It ends level — ' + state.score[0] + ' : ' + state.score[1], time: 0 };
  } else {
    state.winner = state.score[0] > state.score[1] ? 0 : 1;
    state.banner = {
      text: 'FULL TIME',
      sub: PP.TEAMS[state.winner].name + ' win ' + state.score[0] + ' : ' + state.score[1],
      time: 0,
    };
  }
  PP.soundWhistle(2);
}

/** Confetti burst over the goal that was just scored. */
function spawnConfetti(state, teamIndex) {
  var gx = teamIndex === 0
    ? PP.PITCH_X + PP.PITCH_W
    : PP.PITCH_X;
  var gy = PP.PITCH_Y + PP.PITCH_H / 2;
  var colors = [PP.TEAMS[teamIndex].color, '#ffffff', '#ffd23f', '#ff5d8f'];
  for (var i = 0; i < 90; i++) {
    state.particles.push({
      x: gx + PP.rngRange(-30, 30),
      y: gy + PP.rngRange(-70, 70),
      vx: PP.rngRange(-160, 160) * (teamIndex === 0 ? -1 : 1),
      vy: PP.rngRange(-260, -40),
      life: PP.rngRange(0.9, 1.8),
      maxLife: 1.8,
      color: colors[i % colors.length],
      size: PP.rngRange(3, 7),
      spin: PP.rngRange(-6, 6),
      rot: PP.rngRange(0, PP.TAU),
    });
  }
}

/** The goal mouth a team attacks: { x, y0, y1 } in pitch coordinates. */
function attackGoal(teamIndex) {
  var cy = PP.PITCH_Y + PP.PITCH_H / 2;
  if (PP.TEAMS[teamIndex].attackDir > 0) {
    return { x: PP.PITCH_X + PP.PITCH_W, y0: cy - PP.GOAL_MOUTH / 2, y1: cy + PP.GOAL_MOUTH / 2 };
  }
  return { x: PP.PITCH_X, y0: cy - PP.GOAL_MOUTH / 2, y1: cy + PP.GOAL_MOUTH / 2 };
}

/** The goal mouth a team defends. */
function defendGoal(teamIndex) {
  return attackGoal(1 - teamIndex);
}

/** Clock text: mm:ss, or GOLDEN GOAL in overtime. */
function clockText(state) {
  if (state.goldenGoal) return 'GOLDEN GOAL';
  var s = Math.max(0, Math.ceil(state.clock));
  var m = Math.floor(s / 60);
  var sec = s % 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec;
}

PP.makePlayer = makePlayer;
PP.newMatch = newMatch;
PP.resetPositions = resetPositions;
PP.startMatch = startMatch;
PP.onGoal = onGoal;
PP.endMatch = endMatch;
PP.spawnConfetti = spawnConfetti;
PP.attackGoal = attackGoal;
PP.defendGoal = defendGoal;
PP.clockText = clockText;
