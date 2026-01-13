/*
========================================
MAIN JS
========================================
*/

/* ---------------------------------------------------------
   HELP (UI)
--------------------------------------------------------- */
window.onload = () => {
  const helpBtn = document.getElementById("help-button");
  const helpPanel = document.getElementById("help-panel");
  if (!helpBtn || !helpPanel) return;

  helpBtn.onclick = (e) => {
    e.stopPropagation();
    helpPanel.style.display = helpPanel.style.display === "block" ? "none" : "block";
  };

  document.addEventListener("click", (e) => {
    if (e.target !== helpBtn && !helpPanel.contains(e.target)) {
      helpPanel.style.display = "none";
    }
  });
};

/* ---------------------------------------------------------
   STATE — FORMATO / COLOR / TEXTO
--------------------------------------------------------- */
let formatMode = "vertical"; // "vertical" | "horizontal"
let colorMode = 4;
let textMode = 7;

/* ---------------------------------------------------------
   ARDUINO / WEB SERIAL
--------------------------------------------------------- */
let port = null;
let reader = null;
let distance = 200;
let manualPauseLock = false; // true cuando X está activo

/* ---------------------------------------------------------
   EYE TRACKING (CLMTRACKR)
--------------------------------------------------------- */
let capture;
let tracker;
let eyeX = null;
let eyeY = null;

let showEyeDebug = true;   // C
let spotFollowEye = false; // V
let hideCursor = false;    // B

/* ---------------------------------------------------------
   TEXTO / WAVE
--------------------------------------------------------- */
class TL {
  constructor(text, font, size, offsetX, offsetY) {
    this.text = text;
    this.font = font;
    this.size = size;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
  }
}

let lines = [];
let fReg, fBold, fLight, fThin, fBrand;

let targetAmplitude = 25.0;
let currentAmplitude = 250.0;
let spotEnabled = true;

/* ---------------- PAUSA PROGRESIVA ---------------- */
let wavePaused = false;
let pausing = false;
let pauseLerp = 0.0;
let pauseDuration = 90.0;

let waveFrame = 0;
let waveFrameSpeed = 1.0;

/* Buffers */
let pgLetter;
let pgWave;

let tilesX = 80;
let tilesY = 40;
let localAmp = [];

/* ---------------------------------------------------------
   GRABACIÓN — START/STOP (G)
--------------------------------------------------------- */
let recording = false;
let recorder = null;
let recordedChunks = [];
let recordMime = ""; // se decide en runtime
let recordExt = "webm";

/* ---------------------------------------------------------
   CONFIG FORMATO (1 / 2)
--------------------------------------------------------- */
const MODE_CONFIG = {
  vertical: { posterW: 586, posterH: 754, pixelDensity: 2 },
  horizontal: { posterW: 1440, posterH: 754, pixelDensity: 1 }
};

/* ---------------------------------------------------------
   CONFIG COLORES
--------------------------------------------------------- */
const COLOR_PRESETS = {
  4: { bg: '#ffffffff', fg: '#000000ff', ground: '#ffffffff', env: '#000000ff' },
  5: { bg: '#0000cbff', fg: '#ffffffff', ground: '#ffffffff', env: '#ffffffff' },
  6: { bg: '#d2ff1eff', fg: '#000000ff', ground: '#000000ff', env: '#000000ff' },

  // VARIANTES NEÓN
  7: { bg: '#000000ff', fg: '#f45fffffff', ground: '#ffffffff', env: '#ffffffff' },
  8: { bg: '#ff146dff', fg: '#000000ff', ground: '#000000ff', env: '#000000ff' },
  9: { bg: '#ff4224ff', fg: '#ffffffff', ground: '#000000ff', env: '#ffffffff' }
};

/* ---------------------------------------------------------
   CONFIG TEXTOS 
--------------------------------------------------------- */
const TEXT_PRESETS = {
  vertical: {
    7: () => [
      new TL("La", fBold, 100, -274, -240 + 1.0 * 175),
      new TL("atención", fBold, 100, -274, -240 + 1.6 * 175),
      new TL("precisa de", fBold, 100, -274, -240 + 2.2 * 175),
      new TL("paciencia.", fBold, 100, -274, - 240 + 2.8 * 175)
    ],

    8: () => [
      new TL("El ruido", fBold, 100, -274, -240 - 0.4 * 175),
      new TL("se aclara,", fBold, 100, -274, -240 + 0.2 * 175),
      new TL("cuando", fBold, 100, -274, -240 + 0.8 * 175),
      new TL("te detienes", fBold, 100, -274, - 240 + 1.4 * 175)
    ],

    9: () => [
      new TL("¿Lees", fBold, 100, -274, -240 - 0.4 * 175),
      new TL("deprisa?", fBold, 100, -274, -240 + 0.2 * 175),
      new TL("No lees.", fBold, 100, -92, -240 + 2.8 * 175),
    ],

    10: () => [
      new TL("Más", fBold, 100, -274, -240 - 0.4 * 175),
      new TL("estímulo", fBold, 100, -274, -240 + 0.2 * 175),
      new TL("menos", fBold, 100, -274, -240 + 0.8 * 175),
      new TL("criterio,", fBold, 100, -274, -240 + 1.4 * 175),
      new TL("nos", fBold, 100, +100, - 240 + 2.2 * 175),
      new TL("vacía", fBold, 100, +27, - 240 + 2.8 * 175)
    ],

    11: () => [
      new TL("Mirar", fBold, 100, -274, -240 - 0.4 * 175),
      new TL("bien,", fBold, 100, -274, -240 + 0.2 * 175),
      new TL("también", fBold, 100, -274, -240 + 2.2 * 175),
      new TL("es cuidarse", fBold, 100, -274, -240 + 2.8 * 175)
    ],

    12: () => [
      new TL("Todo", fBold, 100, -130, -240 + 0.2 * 175),
      new TL("se mueve.", fBold, 100, -235, -240 + 0.8 * 175),
      new TL("Mírame.", fBold, 100, -185, -240 + 2.0 * 175)
    ]
  },

  horizontal: {
    7: () => [
      new TL("La", fBold, 100, -296, -240 + 1.0 * 175),
      new TL("atención", fBold, 100, -296, -240 + 1.6 * 175),
      new TL("precisa de", fBold, 100, -296, -240 + 2.2 * 175),
      new TL("paciencia.", fBold, 100, -296, - 240 + 2.8 * 175)
    ],

    8: () => [
      new TL("El ruido", fBold, 100, -296, -240 - 0.4 * 175),
      new TL("se aclara,", fBold, 100, -296, -240 + 0.2 * 175),
      new TL("cuando", fBold, 100, -296, -240 + 0.8 * 175),
      new TL("te detienes", fBold, 100, -296, - 240 + 1.4 * 175)
    ],

    9: () => [
      new TL("¿Lees", fBold, 100, -296, -240 - 0.4 * 175),
      new TL("deprisa?", fBold, 100, -296, -240 + 0.2 * 175),
      new TL("No lees.", fBold, 100, -124, -240 + 2.8 * 175),
    ],

    10: () => [
      new TL("Más", fBold, 100, -296, -240 - 0.4 * 175),
      new TL("estímulo", fBold, 100, -296, -240 + 0.2 * 175),
      new TL("menos", fBold, 100, -296, -240 + 0.8 * 175),
      new TL("criterio,", fBold, 100, -296, -240 + 1.4 * 175),
      new TL("nos", fBold, 100, +70, - 240 + 2.2 * 175),
      new TL("vacía", fBold, 100, -5, - 240 + 2.8 * 175)
    ],

    11: () => [
      new TL("Mirar", fBold, 100, -296, -240 - 0.4 * 175),
      new TL("bien,", fBold, 100, -296, -240 + 0.2 * 175),
      new TL("también", fBold, 100, -296, -240 + 2.2 * 175),
      new TL("es cuidarse", fBold, 100, -296, -240 + 2.8 * 175)
    ],

    12: () => [
      new TL("Todo", fBold, 100, -120, -240 + 0.2 * 175),
      new TL("se mueve.", fBold, 100, -235, -240 + 0.8 * 175),
      new TL("Mírame.", fBold, 100, -185, -240 + 2.0 * 175)
    ]
  }
};


/* ---------------------------------------------------------
   PRELOAD
--------------------------------------------------------- */
function preload() {
  fBlack = loadFont('assets/InterTight-Black.ttf');
  fBlackItalic = loadFont('assets/InterTight-BlackItalic.ttf');
  fBold = loadFont('assets/InterTight-Bold.ttf');
  fBoldItalic = loadFont('assets/InterTight-BoldItalic.ttf');
  fExtraBold = loadFont('assets/InterTight-ExtraBold.ttf');
  fExtraBoldItalic = loadFont('assets/InterTight-ExtraBoldItalic.ttf');
  fExtraLight = loadFont('assets/InterTight-ExtraLight.ttf');
  fExtraLightItalic = loadFont('assets/InterTight-ExtraLightItalic.ttf');
  fItalic = loadFont('assets/InterTight-Italic.ttf');
  fLight = loadFont('assets/InterTight-Light.ttf');
  fLightItalic = loadFont('assets/InterTight-LightItalic.ttf');
  fMedium = loadFont('assets/InterTight-Medium.ttf');
  fMediumItalic = loadFont('assets/InterTight-MediumItalic.ttf');
  fReg = loadFont('assets/InterTight-Regular.ttf');
  fSemi = loadFont('assets/InterTight-SemiBold.ttf');
  fSemiItalic = loadFont('assets/InterTight-SemiBoldItalic.ttf');
  fThin = loadFont('assets/InterTight-Thin.ttf');
  fThinItalic = loadFont('assets/InterTight-ThinItalic.ttf');

  fBrand = loadFont('assets/InterTight-Medium.ttf');
}

/* ---------------------------------------------------------
   RESPONSIVE SCALE
--------------------------------------------------------- */
function applyResponsiveScale() {
  const canvas = document.getElementById("defaultCanvas0");
  if (!canvas) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(vw / posterW, vh / posterH);

  canvas.style.transformOrigin = "center center";
  canvas.style.transform = `scale(${scale})`;
}

/* ---------------------------------------------------------
   APPLY COLOR
--------------------------------------------------------- */
function applyColorPreset() {
  const c = COLOR_PRESETS[colorMode] || COLOR_PRESETS[4];

  bg = c.bg;
  fg = c.fg;
  ground = c.ground;

  const container = document.getElementById("canvas-container");
  if (container && c.env) {
    container.style.backgroundColor = c.env;
  }
}

/* ---------------------------------------------------------
   TEXT BUILD
--------------------------------------------------------- */
function rebuildLines() {
  const fn = TEXT_PRESETS?.[formatMode]?.[textMode];
  lines = fn ? fn() : TEXT_PRESETS[formatMode][7]();
}

/* ---------------------------------------------------------
   BUFFERS
--------------------------------------------------------- */
function recreateBuffers() {
  pgLetter = createGraphics(largeW, largeH);
  pgWave = createGraphics(largeW, largeH);
  resetLocalAmp();
}

function resetLocalAmp() {
  localAmp = Array.from({ length: tilesX }, () =>
    Array(tilesY).fill(currentAmplitude)
  );
}

/* ---------------------------------------------------------
   SWITCH: FORMATO
--------------------------------------------------------- */
function switchFormat(newMode) {
  if (formatMode === newMode) return;
  formatMode = newMode;

  const cfg = MODE_CONFIG[formatMode];
  posterW = cfg.posterW;
  posterH = cfg.posterH;

  margin = 200;
  largeW = posterW + margin * 2;
  largeH = posterH + margin * 2;

  pixelDensity(cfg.pixelDensity);

  resizeCanvas(posterW, posterH);
  setupSketch();
  recreateBuffers();
  rebuildLines();
  applyResponsiveScale();
}

/* ---------------------------------------------------------
   SWITCH: TEXTO
--------------------------------------------------------- */
function switchText(newTextMode) {
  if (textMode === newTextMode) return;
  textMode = newTextMode;
  rebuildLines();
}

/* ---------------------------------------------------------
   SWITCH: COLOR
--------------------------------------------------------- */
function switchColor(newColorMode) {
  if (colorMode === newColorMode) return;
  colorMode = newColorMode;
  applyColorPreset();

  // --- RESET UI STATES ---
  document.body.classList.remove("ui-blue");

  // --- SOLO PARA T / Y ---
  if (newColorMode === 8 || newColorMode === 9) {
    document.body.classList.add("ui-blue");
  }
}


/* ---------------------------------------------------------
   PAUSA PROGRESIVA
--------------------------------------------------------- */
function startProgressivePause() {
  if (wavePaused || pausing) return;
  pausing = true;
  pauseLerp = 0;
}

function resumeFromPause() {
  wavePaused = false;
  pausing = false;
  pauseLerp = 0;

  waveFrame = 0;
  waveFrameSpeed = 1;

  currentAmplitude = 250;
  targetAmplitude = 25;
  resetLocalAmp();
}

/* ---------------------------------------------------------
   SETUP
--------------------------------------------------------- */
function setup() {
  // inicial
  formatMode = "vertical";
  const cfg = MODE_CONFIG[formatMode];

  posterW = cfg.posterW;
  posterH = cfg.posterH;

  margin = 200;
  largeW = posterW + margin * 2;
  largeH = posterH + margin * 2;

  applyColorPreset();

  const cnv = createCanvas(posterW, posterH);
  cnv.parent("canvas-container");
  pixelDensity(cfg.pixelDensity);

  applyResponsiveScale();

  setupSketch();
  recreateBuffers();
  rebuildLines();

  // Webcam + tracker
  capture = createCapture(VIDEO);
  capture.size(640, 480);
  capture.hide();

  tracker = new clm.tracker();
  tracker.init();
  tracker.start(capture.elt);

  // Arduino auto-connect
  if ("serial" in navigator) {
    navigator.serial.getPorts().then((ports) => {
      if (ports.length > 0) {
        port = ports[0];
        openPort().catch(() => { });
      }
    });
  }
}

/* ---------------------------------------------------------
   RESIZE
--------------------------------------------------------- */
function windowResized() {
  applyResponsiveScale();
}

/* ---------------------------------------------------------
   DRAW
--------------------------------------------------------- */
function draw() {
  background(ground);

  if (hideCursor) noCursor();
  else cursor();

  updateEyeTracking();

  // Arduino pause (si NO hay lock manual)
  if (!manualPauseLock) {
    if (distance <= 50 && distance > 0 && !wavePaused && !pausing) startProgressivePause();
    if (distance > 65 && wavePaused) resumeFromPause();
  }

  // progresión pausa
  if (pausing) {
    pauseLerp = constrain(pauseLerp + 1 / pauseDuration, 0, 1);
    const t = pauseLerp * pauseLerp * (3 - 2 * pauseLerp); // smoothstep

    waveFrameSpeed = lerp(1, 0, t);

    if (pauseLerp >= 1) {
      wavePaused = true;
      pausing = false;
      waveFrameSpeed = 0;
    }
  }

  // avanzar frames solo si no está totalmente pausado
  if (!wavePaused) {
    waveFrame += waveFrameSpeed;
  }

  currentAmplitude = lerp(currentAmplitude, targetAmplitude, 0.05);

  // TEXTO BASE
  pgLetter.push();
  pgLetter.background(bg);
  pgLetter.fill(fg);
  pgLetter.textAlign(LEFT, CENTER);
  pgLetter.translate(largeW / 2, largeH / 2);

  for (const L of lines) {
    pgLetter.textFont(L.font);
    pgLetter.textSize(L.size);
    pgLetter.text(L.text, L.offsetX, L.offsetY);
  }
  pgLetter.pop();

  // WAVE
  pgWave.push();
  pgWave.background(bg);

  const tileW = largeW / tilesX;
  const tileH = largeH / tilesY;

  const spotX = (spotFollowEye && eyeX !== null) ? eyeX : mouseX;
  const spotY = (spotFollowEye && eyeY !== null) ? eyeY : mouseY;

  const spotBX = spotX + margin;
  const spotBY = spotY + margin;

  const radiusX = 200;
  const radiusY = 100;
  const softness = 0.5;

  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const cx = tx * tileW + tileW / 2;
      const cy = ty * tileH + tileH / 2;

      const dx = (cx - spotBX) / radiusX;
      const dy = (cy - spotBY) / radiusY;
      const d = Math.sqrt(dx * dx + dy * dy);

      let fall = constrain((d - (1 - softness)) / softness, 0, 1);
      fall = fall * fall * (3 - 2 * fall);

      const targetLocalAmp = spotEnabled ? currentAmplitude * fall : currentAmplitude;
      localAmp[tx][ty] = lerp(localAmp[tx][ty], targetLocalAmp, 0.15);

      const wave = sin(waveFrame * 0.03 + tx * 0.5 + ty * 750) * localAmp[tx][ty];

      const sx = int(constrain(tx * tileW + wave, 0, largeW - tileW));
      const sy = int(constrain(ty * tileH + wave, 0, largeH - tileH));

      pgWave.copy(pgLetter, sx, sy, tileW, tileH, tx * tileW, ty * tileH, tileW, tileH);
    }
  }
  pgWave.pop();

  // PRINT FINAL
  pg.push();
  pg.background(bg);
  pg.image(pgWave, posterW / 2, posterH / 2, largeW, largeH);
  branding(pg);
  pg.pop();

  imageMode(CENTER);
  image(pg, width / 2, height / 2);

  // DEBUG OJO
  if (showEyeDebug && eyeX !== null) {
    push();
    let eyeColor = "#ff2b2b";

    if (colorMode === 8 || colorMode === 9) {
      eyeColor = "#1b00cb";
    }
    fill(eyeColor);
    noStroke();
    ellipse(eyeX, eyeY, 20, 20);
    pop();
  }
}

/* ---------------------------------------------------------
   KEYBOARD
--------------------------------------------------------- */
async function keyPressed() {
  if (key === "1") return switchFormat("vertical");
  if (key === "2") return switchFormat("horizontal");

  if (key === "4") return switchColor(4);
  if (key === "5") return switchColor(5);
  if (key === "6") return switchColor(6);

  if (key === "r" || key === "R") return switchColor(7);
  if (key === "t" || key === "T") return switchColor(8);
  if (key === "y" || key === "Y") return switchColor(9);


  if (key === "7") return switchText(7);
  if (key === "8") return switchText(8);
  if (key === "9") return switchText(9);

  if (key === "u" || key === "U") return switchText(10);
  if (key === "i" || key === "I") return switchText(11);
  if (key === "o" || key === "O") return switchText(12);


  if (key === "c" || key === "C") showEyeDebug = !showEyeDebug;
  if (key === "v" || key === "V") spotFollowEye = !spotFollowEye;
  if (key === "b" || key === "B") hideCursor = !hideCursor;
  if (key === "z" || key === "Z") spotEnabled = !spotEnabled;

  // Space: reconstrucción
  if (key === " ") {
    if (targetAmplitude > 5) {
      targetAmplitude = 0;
    } else {
      targetAmplitude = 25;
      currentAmplitude = 250;
      resetLocalAmp();

      wavePaused = false;
      pausing = false;
      pauseLerp = 0;
      waveFrame = 0;
      waveFrameSpeed = 1;
    }
    return;
  }

  // X: pausa manual con prioridad
  if (key === "x" || key === "X") {
    if (!manualPauseLock) {
      manualPauseLock = true;
      startProgressivePause();
    } else {
      manualPauseLock = false;
      resumeFromPause();
    }
    return;
  }

  // G: recording
  if (key === "g" || key === "G") {
    if (!recording) {
      recording = true;
      startRecording();
    } else {
      recording = false;
      stopRecording();
    }
    return;
  }

  // pedir puerto si no hay
  if (!port && "serial" in navigator) {
    try {
      port = await navigator.serial.requestPort();
      await openPort();
    } catch {
      // silent (usuario canceló)
    }
  }
}

/* ---------------------------------------------------------
   ARDUINO SERIAL
--------------------------------------------------------- */
async function openPort() {
  if (!port) return;
  try {
    await port.open({ baudRate: 9600 });
    readSerial().catch(() => { });
  } catch {
    // si falla, suelta el puerto para reintentar más tarde
    port = null;
  }
}

async function readSerial() {
  if (!port?.readable) return;

  const decoder = new TextDecoderStream();
  port.readable.pipeTo(decoder.writable).catch(() => { });
  const input = decoder.readable;
  reader = input.getReader();

  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;

      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const d = parseInt(line.trim(), 10);
        if (!Number.isNaN(d)) distance = d;
      }
    }
  } catch {
    // desconexión / error: no rompemos el sketch
  } finally {
    try { reader?.releaseLock(); } catch { }
    reader = null;
  }
}

/* ---------------------------------------------------------
   EYE TRACKING
--------------------------------------------------------- */
function updateEyeTracking() {
  if (!tracker || !capture) return;

  const positions = tracker.getCurrentPosition?.();
  if (!positions || positions.length === 0) return;

  const eye = positions[25];
  if (!eye) return;

  const mirroredX = capture.width - eye[0];
  const mirroredY = eye[1];

  let x = map(mirroredX, 0, capture.width, 0, width);
  let y = map(mirroredY, 0, capture.height, 0, height);

  const amplify = 2.25;
  const cx = width / 2;
  const cy = height / 2;

  x = cx + (x - cx) * amplify;
  y = cy + (y - cy) * amplify;

  x = constrain(x, 0, width);
  y = constrain(y, 0, height);

  const smooth = 0.28;

  if (eyeX == null) {
    eyeX = x;
    eyeY = y;
  } else {
    eyeX = lerp(eyeX, x, smooth);
    eyeY = lerp(eyeY, y, smooth);
  }
}

/* ---------------------------------------------------------
   RECORDING (G) — robusto (mimeType real)
--------------------------------------------------------- */
function pickRecordingMime() {
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ];

  for (const m of candidates) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) {
      recordMime = m;
      recordExt = m.includes("mp4") ? "mp4" : "webm";
      return;
    }
  }

  // fallback
  recordMime = "";
  recordExt = "webm";
}

function startRecording() {
  const canvas = document.getElementById("defaultCanvas0");
  if (!canvas || !canvas.captureStream) return;

  pickRecordingMime();

  const stream = canvas.captureStream(60);
  try {
    recorder = recordMime
      ? new MediaRecorder(stream, { mimeType: recordMime })
      : new MediaRecorder(stream);

    recordedChunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    recorder.onstop = exportRecording;

    recorder.start();

    setRecUI(true);
  } catch {
    recorder = null;
    recording = false;
    setRecUI(false);
  }
}

function stopRecording() {
  if (!recorder) return;
  try { recorder.stop(); } catch { }
  setRecUI(false);
}

function setRecUI(on) {
  const recDot = document.getElementById("rec-indicator");
  const recLabel = document.getElementById("rec-label");
  if (recDot) recDot.style.display = on ? "block" : "none";
  if (recLabel) recLabel.style.display = on ? "block" : "none";
}

function exportRecording() {
  const type = recordMime || (recordExt === "mp4" ? "video/mp4" : "video/webm");
  const blob = new Blob(recordedChunks, { type });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `poster_recording.${recordExt}`;
  a.click();

  URL.revokeObjectURL(url);

  recorder = null;
  recordedChunks = [];
}
