// Pocket Pitch — keyboard and mouse input.
// Tracks held keys, edge-triggered presses, and the mouse position in
// canvas pixels. The game reads this; it never reads the DOM directly.

var PP = window.PP || (window.PP = {});

var heldKeys = {};
var pressedKeys = {};
var mouse = { x: 0, y: 0, clicked: false, down: false };

function keyName(e) {
  var k = e.key.toLowerCase();
  if (k === ' ') return 'space';
  return k;
}

/** Install the listeners on the window. Call once at startup. */
function inputInit(canvas) {
  window.addEventListener('keydown', function (e) {
    var k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
    if (!heldKeys[k]) pressedKeys[k] = true;
    heldKeys[k] = true;
  });
  window.addEventListener('keyup', function (e) {
    heldKeys[keyName(e)] = false;
  });
  window.addEventListener('blur', function () {
    heldKeys = {};
  });
  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', function (e) {
    mouse.down = true;
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', function () { mouse.down = false; });
}

/** True while the key is held down. */
function inputHeld(key) { return !!heldKeys[key]; }

/** True once, on the frame the key went down. Consumed by inputEndFrame. */
function inputPressed(key) { return !!pressedKeys[key]; }

/** True once, on the frame the mouse was clicked. Consumed by inputEndFrame. */
function inputClicked() { return mouse.clicked; }

/** Mouse position in canvas pixels. */
function inputMouse() { return mouse; }

/** Movement vector from WASD / arrow keys, normalised. */
function inputMoveVector() {
  var x = 0, y = 0;
  if (heldKeys.a || heldKeys.arrowleft) x -= 1;
  if (heldKeys.d || heldKeys.arrowright) x += 1;
  if (heldKeys.w || heldKeys.arrowup) y -= 1;
  if (heldKeys.s || heldKeys.arrowdown) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x: x, y: y };
}

/** Clear the edge-triggered presses. Call at the end of each frame. */
function inputEndFrame() {
  pressedKeys = {};
  mouse.clicked = false;
}

PP.inputInit = inputInit;
PP.inputHeld = inputHeld;
PP.inputPressed = inputPressed;
PP.inputClicked = inputClicked;
PP.inputMouse = inputMouse;
PP.inputMoveVector = inputMoveVector;
PP.inputEndFrame = inputEndFrame;
