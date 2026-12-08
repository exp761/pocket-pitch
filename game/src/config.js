// Pocket Pitch — configuration: pitch geometry, teams, tuning numbers.
// Every other source file reads these values from the shared PP namespace.

var PP = window.PP || (window.PP = {});

// Canvas and pitch geometry (logical pitch units == canvas pixels).
PP.CANVAS_W = 1280;
PP.CANVAS_H = 720;
PP.PITCH_X = 90;    // left edge of the pitch on the canvas
PP.PITCH_Y = 80;    // top edge of the pitch on the canvas
PP.PITCH_W = 1100;
PP.PITCH_H = 600;
PP.GOAL_MOUTH = 150; // goal mouth height, centred on the pitch
PP.GOAL_DEPTH = 26;  // how deep the net box is drawn

// Match rules.
PP.MATCH_SECONDS = 120;   // regulation time
PP.WIN_SCORE = 3;         // first to this many goals ends the match
PP.GOLDEN_GOAL_SECONDS = 60; // overtime cap when regulation ends tied
PP.KICKOFF_PAUSE = 1.2;   // seconds frozen at kickoff before play resumes
PP.GOAL_PAUSE = 2.4;      // seconds the GOAL! banner stays up

// Movement and ball tuning.
PP.PLAYER_R = 16;
PP.BALL_R = 8;
PP.WALK_SPEED = 168;      // units per second
PP.SPRINT_SPEED = 238;
PP.TIRED_SPEED = 122;     // speed while stamina is exhausted
PP.PLAYER_ACCEL = 1500;   // how fast a player reaches target speed
PP.BALL_FRICTION = 1.15;  // exponential damping per second on a rolling ball
PP.BALL_STOP = 12;        // below this speed the ball is treated as stopped
PP.PASS_SPEED = 430;
PP.SHOOT_SPEED = 640;
PP.DRIBBLE_OFFSET = 20;   // ball sits this far ahead of its carrier
PP.STEAL_TIME = 0.35;     // seconds an opponent must touch the carrier to steal
PP.STAMINA_DRAIN = 30;    // per second while sprinting
PP.STAMINA_REGEN = 14;    // per second while not sprinting
PP.STAMINA_MIN_SPRINT = 18; // stamina below this blocks sprinting

// The two teams. Home attacks to the right, away attacks to the left.
PP.TEAMS = [
  {
    name: 'Ember Foxes',
    short: 'FOX',
    color: '#ff7a1a',
    dark: '#c85a08',
    trim: '#ffe9d6',
    attackDir: 1,
  },
  {
    name: 'Harbor Gulls',
    short: 'GULL',
    color: '#0ea5b7',
    dark: '#07707d',
    trim: '#dcf7fa',
    attackDir: -1,
  },
];

// Formation anchors, as fractions of the pitch (x from the team's own goal).
// Keeper, defender, striker.
PP.FORMATION = [
  { x: 0.06, y: 0.5, role: 'GK' },
  { x: 0.36, y: 0.68, role: 'DF' },
  { x: 0.58, y: 0.32, role: 'FW' },
];

// Small helpers shared by every file.
PP.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
PP.lerp = function (a, b, t) { return a + (b - a) * t; };
PP.dist = function (x1, y1, x2, y2) {
  var dx = x2 - x1, dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
};
PP.angleTo = function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); };
PP.TAU = Math.PI * 2;
