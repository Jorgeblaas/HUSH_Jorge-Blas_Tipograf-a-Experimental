/*
========================================
FRAMEWORK JS
========================================
*/

let pg;

// Valores iniciales (se actualizan desde main.js)
let bg = 'rgba(255, 255, 255, 1)';
let fg = '#000000ff';
let ground = '#000000ff';

let posterW = 586;
let posterH = 754;

let margin = 200;
let largeW = posterW + margin * 2;
let largeH = posterH + margin * 2;

function setupSketch() {
    pg = createGraphics(posterW, posterH);
    pg.noStroke();
    pg.textAlign(LEFT, TOP);
    pg.ellipseMode(CENTER);
    pg.imageMode(CENTER);
    cursor();
}

/* ---------------------------------------------------------
   FRAMEWORK INDEX (001–006 según textMode)
--------------------------------------------------------- */
function getFrameworkIndex() {
    if (typeof textMode === "undefined") return "001";

    const idx = constrain(textMode - 6, 1, 6);
    return String(idx).padStart(3, "0");
}

function branding(g) {
    g.push();

    const brandFontSize = 13;
    const brandLineHeight = 10;
    const pad = 6;
    const bottomMargin = 45;

    g.fill(fg);
    g.textFont(fBrand);
    g.textSize(brandFontSize);
    g.textAlign(LEFT, TOP);

    const yPos = posterH - bottomMargin;
    const isVertical = (typeof formatMode === "undefined" || formatMode === "vertical");

    // Ajustes de layout por formato
    const col2 = isVertical ? 2.00 : 2.25;
    const col4 = isVertical ? 3.00 : 3.58;

    // Col 1
    g.push();
    g.translate(posterW / 4 * 0 + pad, yPos);
    g.text("HUSH", 19, brandLineHeight);
    g.pop();

    // Col 2 — ÍNDICE DINÁMICO
    g.push();
    g.translate(posterW / 4 * 1.2 + pad, yPos);
    g.text(getFrameworkIndex(), -10, brandLineHeight);
    g.pop();

    // Col 3
    g.push();
    g.translate(posterW / 4 * col2 + pad, yPos);
    g.text("el silencio del ruido visual", -2, brandLineHeight);
    g.pop();

    // Col 4
    g.push();
    g.translate(posterW / 4 * col4 + pad, yPos);
    g.text(year(), 87, brandLineHeight);
    g.pop();

    g.pop();
}
