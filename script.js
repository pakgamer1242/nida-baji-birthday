/* =========================================================
   Birthday cake – everything is drawn and timed here.
   One shared clock drives the typing AND the cake, so they stay in sync.
   Timeline (seconds from page load):
     0.25  sponge 1 drops on the plate
     1.05  chocolate frosting is poured on it
     1.55  sponge 2    2.05 chocolate 2    2.55 sponge 3
     2.75  vanilla frosting falls and piles up
     3.75  candle drops in, 4.15 flame lights
     4.0   vanilla drips run down the sides
     3.4   confetti dots start falling
   ========================================================= */

/* >>> CHANGE THESE TWO LINES FOR EACH PERSON <<< */
const NAME = "Nida Baji";
const MESSAGE = `Happy Birthday ${NAME}! \u{1F496}`;
const TYPE_FROM = 0.2;          // typing starts at this second of the timeline...
const TYPE_TO   = 4.4;          // ...and finishes just as the candle flame lights

/* ---------- geometry (SVG units, viewBox 400 x 300) ---------- */
const CX = 200, PLATE_Y = 250, W = 160;
const SH = 16, CH = 7.2;                       // sponge / chocolate heights
const S1_BOT = PLATE_Y,            C1_BOT = S1_BOT - SH;
const S2_BOT = C1_BOT - CH,        C2_BOT = S2_BOT - SH;
const S3_BOT = C2_BOT - CH,        STACK_TOP = S3_BOT - SH;
const ICING_TOP = STACK_TOP - 4;
const ICING_SPAN = W * 1.05;
const DRIPS = [  // position (0-1 across the icing), width, length, start time
  { f: 0.12, w: 9,   len: 34, t: 4.00 },
  { f: 0.30, w: 8,   len: 11, t: 4.30 },
  { f: 0.48, w: 9,   len: 20, t: 4.15 },
  { f: 0.68, w: 8,   len: 14, t: 4.40 },
  { f: 0.90, w: 9,   len: 22, t: 4.25 },
];

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, start, dur) => clamp((t - start) / dur);
const easeIn  = p => p * p;
const easeOut = p => 1 - (1 - p) * (1 - p);
const fmt = n => n.toFixed(2);

function show(el, on) { el.style.display = on ? "" : "none"; }
function attrs(el, o) { for (const k in o) el.setAttribute(k, typeof o[k] === "number" ? fmt(o[k]) : o[k]); }

/* a thin slab of sponge; bow > 0 curves like a smile, bow < 0 like an arch */
function slabPath(bot, h, bow, w) {
  const x0 = CX - w / 2, x1 = CX + w / 2, top = bot - h;
  return `M${fmt(x0)},${fmt(bot)} Q${CX},${fmt(bot + 2 * bow)} ${fmt(x1)},${fmt(bot)} ` +
         `L${fmt(x1)},${fmt(top)} Q${CX},${fmt(top + 2 * bow)} ${fmt(x0)},${fmt(top)} Z`;
}

/* teardrop / splat blob; sharp = 1 gives a pointed top */
function blobPath(base, w, h, sharp) {
  const x0 = CX - w / 2, x1 = CX + w / 2;
  const k = Math.max(1.2, w * 0.09 * (1 - sharp) + 1.4 * sharp);
  return `M${fmt(x0)},${fmt(base)} C${fmt(x0)},${fmt(base - h * 0.15)} ${fmt(CX - k)},${fmt(base - h * 0.55)} ${CX},${fmt(base - h)} ` +
         `C${fmt(CX + k)},${fmt(base - h * 0.55)} ${fmt(x1)},${fmt(base - h * 0.15)} ${fmt(x1)},${fmt(base)} Z`;
}

/* fluffy pile of frosting with little peaks */
function pilePath(base, w, h, amp) {
  const N = 30, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1;                       // -1 .. 1
    const shape = Math.pow(Math.max(0, 1 - u * u), 0.8);
    const y = base - h * shape - amp * shape * (0.5 + 0.5 * Math.sin(i * 2.1 + 1));
    pts.push(`${fmt(CX + u * w / 2)},${fmt(y)}`);
  }
  return `M${fmt(CX - w / 2)},${fmt(base)} L${pts.join(" L")} L${fmt(CX + w / 2)},${fmt(base)} Z`;
}

/* the finished vanilla frosting: flat top and drips of different lengths */
function icingPath(thick, drips) {
  const top = ICING_TOP, base = top + thick;
  const x0 = CX - ICING_SPAN / 2, x1 = CX + ICING_SPAN / 2;
  const r = Math.min(6, thick * 0.6);
  let d = `M${fmt(x0)},${fmt(top + r)} Q${fmt(x0)},${fmt(top)} ${fmt(x0 + r)},${fmt(top)} ` +
          `L${fmt(x1 - r)},${fmt(top)} Q${fmt(x1)},${fmt(top)} ${fmt(x1)},${fmt(top + r)} ` +
          `L${fmt(x1)},${fmt(base - r)} Q${fmt(x1)},${fmt(base)} ${fmt(x1 - r)},${fmt(base)}`;
  for (let i = drips.length - 1; i >= 0; i--) {          // right to left along the bottom edge
    const dr = drips[i];
    if (dr.len < 4) continue;
    const xi = x0 + dr.f * ICING_SPAN, hw = dr.w / 2;
    const len = Math.max(dr.len, hw + 3);
    d += ` L${fmt(xi + hw + 3)},${fmt(base)} Q${fmt(xi + hw)},${fmt(base)} ${fmt(xi + hw)},${fmt(base + 3)}` +
         ` L${fmt(xi + hw)},${fmt(base + len - hw)} A${hw},${hw} 0 0 1 ${fmt(xi - hw)},${fmt(base + len - hw)}` +
         ` L${fmt(xi - hw)},${fmt(base + 3)} Q${fmt(xi - hw)},${fmt(base)} ${fmt(xi - hw - 3)},${fmt(base)}`;
  }
  return d + ` L${fmt(x0 + r)},${fmt(base)} Q${fmt(x0)},${fmt(base)} ${fmt(x0)},${fmt(base - r)} Z`;
}

/* ---------- elements ---------- */
const el = {};
["plate", "s1", "s2", "s3", "c1stream", "c1blob", "c1curl", "c1band", "c2stream", "c2blob", "c2curl", "c2band",
 "vstream", "pile", "icing", "sprinkles", "candle", "glow", "candleBody", "st1", "st2", "st3", "flame", "flameCore"]
  .forEach(id => el[id] = $(id));

/* ---------- sponge slab: falls bowed like a smile, lands, bounces as an arch ---------- */
function sponge(node, bot, ts, t) {
  const u = t - ts;
  if (u < 0) return show(node, false);
  show(node, true);
  let off = 0, bow = 0, h = SH, w = W;
  if (u < 0.2) {                                   // falling
    const p = u / 0.2;
    off = -110 * (1 - easeIn(p));
    bow = 7;
    h = SH * 0.55;
    w = W * (0.9 + 0.1 * p);
  } else if (u < 0.65) {                           // landing bounce
    const q = (u - 0.2) / 0.45;
    bow = -6 * Math.sin(Math.PI * clamp(q * 1.5)) * (1 - q);
    off = -2.5 * Math.sin(Math.PI * q) * (1 - q);
    h = lerp(SH * 0.55, SH, easeOut(clamp(q * 1.3)));
  }
  node.setAttribute("d", slabPath(bot + off, h, bow, w));
}

/* ---------- chocolate frosting: thin stream -> pointed blob -> splat -> flat band ---------- */
function chocolate(n, bot, ts, t) {
  const stream = el["c" + n + "stream"], blob = el["c" + n + "blob"];
  const curl = el["c" + n + "curl"], band = el["c" + n + "band"];
  const u = t - ts, restTop = bot - CH;
  show(stream, false); show(blob, false); show(curl, false); show(band, false);
  if (u < 0) return;

  if (u < 0.14) {                                  // the falling line
    const p = u / 0.14, len = 34;
    const head = restTop - 110 * (1 - easeIn(p));
    show(stream, true);
    attrs(stream, { x: CX - 0.8, width: 1.6, y: head - len, height: len });
    return;
  }
  const v = u - 0.14;
  if (v < 0.34) {                                  // blob stages
    let w, h, sharp, curlA = 0;
    if (v < 0.08)      { const p = v / 0.08;           w = lerp(20, 24, p);    h = lerp(46, 38, p);    sharp = 1; }
    else if (v < 0.18) { const p = (v - 0.08) / 0.10;  w = lerp(24, 140, easeOut(p)); h = lerp(38, 12, p); sharp = 1 - p; curlA = p; }
    else               { const p = (v - 0.18) / 0.16;  w = lerp(140, W * 1.02, p);     h = lerp(12, CH, p);  sharp = 0; curlA = 1 - p; }
    show(blob, true);
    blob.setAttribute("d", blobPath(bot, w, h, sharp));
    if (curlA > 0.05) {
      show(curl, true);
      attrs(curl, { cx: CX - 38, cy: bot - h - 1.5, r: 3.2 * curlA });
    }
    return;
  }
  show(band, true);                                // finished band
  attrs(band, { x: CX - W * 0.51, width: W * 1.02, y: restTop, height: CH, rx: CH / 2 });
}

/* ---------- vanilla frosting ---------- */
const V_STREAM = 2.75, V_PILE = 3.1;
function vanilla(t) {
  show(el.vstream, false); show(el.pile, false); show(el.icing, false);
  if (t < V_STREAM) return;

  if (t < V_PILE) {                                // white stick falling
    const p = (t - V_STREAM) / (V_PILE - V_STREAM);
    const len = lerp(10, 34, p);
    const head = STACK_TOP - 110 * (1 - easeIn(p));
    show(el.vstream, true);
    attrs(el.vstream, { x: CX - 1.6, width: 3.2, y: head - len, height: len, rx: 1.6 });
    return;
  }
  const v = t - V_PILE;
  const base = STACK_TOP + 1;
  if (v < 0.58) {                                  // pile: pointed -> fluffy -> wide and low
    let w, h, amp, sharp = 0;
    if (v < 0.12)      { const p = v / 0.12;           w = lerp(16, 22, p);  h = lerp(52, 46, p);  amp = 0;  sharp = 1; }
    else if (v < 0.30) { const p = (v - 0.12) / 0.18;  w = lerp(22, 70, p);  h = lerp(46, 20, p);  amp = lerp(0, 9, p); }
    else               { const p = (v - 0.30) / 0.28;  w = lerp(70, ICING_SPAN, p); h = lerp(20, 7, p); amp = lerp(9, 1.5, p); }
    show(el.pile, true);
    el.pile.setAttribute("d", sharp ? blobPath(base, w, h, 1) : pilePath(base, w, h, amp));
    return;
  }
  // flat wavy layer that thickens while the drips run down
  const thick = lerp(6, 14, easeOut(prog(t, 3.75, 0.6)));
  const drips = DRIPS.map(d => ({ f: d.f, w: d.w, len: d.len * easeOut(prog(t, d.t, 0.7)) }));
  show(el.icing, true);
  el.icing.setAttribute("d", icingPath(thick, drips));
}

/* ---------- candle + flame ---------- */
const C_START = 3.75, C_W = 9, C_H = 30;
const C_BOT = ICING_TOP + 4;
function candle(t) {
  if (t < C_START) return show(el.candle, false);
  show(el.candle, true);
  const u = t - C_START;
  let off = 0;
  if (u < 0.2)      off = -110 * (1 - easeIn(u / 0.2));
  else if (u < 0.4) off = -3 * Math.sin(Math.PI * (u - 0.2) / 0.2);

  const top = C_BOT - C_H + off;
  attrs(el.candleBody, { x: CX - C_W / 2, y: top, width: C_W, height: C_H, rx: 1.6 });
  [0.22, 0.50, 0.78].forEach((f, i) => {
    attrs(el["st" + (i + 1)], { x: CX - C_W / 2, y: top + C_H * f, width: C_W, height: 3.2 });
  });

  const fp = easeOut(prog(t, 4.15, 0.3));
  const fl = 1 + 0.07 * Math.sin(t * 38) + 0.04 * Math.sin(t * 23);
  const sway = Math.sin(t * 17) * 0.8;
  attrs(el.flame,     { cx: CX + sway, cy: top - 6 * fp, rx: 3.3 * fp, ry: 6.5 * fp * fl });
  attrs(el.flameCore, { cx: CX + sway, cy: top - 4 * fp, rx: 1.6 * fp, ry: 3.4 * fp * fl });
  attrs(el.glow,      { cx: CX, cy: top - 6 * fp });
  el.glow.setAttribute("opacity", fmt(0.55 * fp));
}

/* ---------- a few tiny sprinkles on the frosting, appearing after the candle ---------- */
const sprinkleColors = ["#2b7fd6", "#12b886", "#7cc4ff", "#7fd8b0", "#0b4f66", "#ffffff"];
const sprinkleDots = [];
for (let i = 0; i < 9; i++) {
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  const f = 0.08 + 0.84 * (i + Math.random() * 0.6) / 9;
  c.setAttribute("cx", fmt(CX - ICING_SPAN / 2 + f * ICING_SPAN));
  c.setAttribute("cy", fmt(ICING_TOP + 3 + Math.random() * 5));
  c.setAttribute("fill", sprinkleColors[i % sprinkleColors.length]);
  c.setAttribute("r", "0");
  el.sprinkles.appendChild(c);
  sprinkleDots.push({ c, start: 4.3 + i * 0.07 });
}

/* ---------- little sparks that burst from the flame when it lights ---------- */
const SPARK_T = 4.2, sparkDots = [];
const sparkColors = ["#ffffff", "#7fd8b0", "#7cc4ff", "#d8fff0"];
for (let i = 0; i < 14; i++) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  s.setAttribute("fill", sparkColors[i % sparkColors.length]);
  s.setAttribute("r", "0");
  $("sparks").appendChild(s);
  const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
  sparkDots.push({ s, a, dist: 26 + Math.random() * 26, size: 1.2 + Math.random() * 1.4 });
}
function sparks(t) {
  const p = prog(t, SPARK_T, 0.95);
  const cy = C_BOT - C_H - 6;
  sparkDots.forEach(d => {
    if (p <= 0 || p >= 1) return d.s.setAttribute("r", "0");
    const e = easeOut(p);
    attrs(d.s, { cx: CX + Math.cos(d.a) * d.dist * e, cy: cy + Math.sin(d.a) * d.dist * e + 8 * p * p, r: d.size * (1 - p) });
  });
}

/* ---------- master timeline ---------- */
function render(t) {
  const pp = prog(t, 0, 0.25);
  attrs(el.plate, { x: CX - W * 0.58 * pp, width: W * 1.16 * pp, y: PLATE_Y, height: 2.6 });
  show(el.plate, t >= 0);

  sponge(el.s1, S1_BOT, 0.25, t);
  chocolate(1, C1_BOT, 1.05, t);
  sponge(el.s2, S2_BOT, 1.55, t);
  chocolate(2, C2_BOT, 2.05, t);
  sponge(el.s3, S3_BOT, 2.55, t);
  vanilla(t);
  candle(t);
  sparks(t);
  sprinkleDots.forEach(s => s.c.setAttribute("r", fmt(1.4 * easeOut(prog(t, s.start, 0.25)))));
}

/* ---------- confetti dots ---------- */
const confetti = $("confetti");
const dotColors = ["#ffffff", "#7fd8b0", "#7cc4ff", "#b6f5dc", "#4fa3ff", "#c8f0ff"];

function makeConfetti(delayBase) {
  confetti.innerHTML = "";
  const count = window.innerWidth < 600 ? 90 : 170;   // lighter on phones
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    const size = 2 + Math.random() * 3;
    p.className = "piece";
    p.style.left = Math.random() * 100 + "vw";
    p.style.width = p.style.height = size + "px";
    p.style.background = dotColors[Math.floor(Math.random() * dotColors.length)];
    p.style.setProperty("--sway", (Math.random() * 40 - 20) + "px");
    p.style.animationDuration = 2.2 + Math.random() * 3 + "s";
    p.style.animationDelay = delayBase + Math.random() * 3 + "s";
    confetti.appendChild(p);
  }
}

/* ---------- typewriter: driven by the same clock as the cake ---------- */
const typed = $("typed"), caret = document.querySelector(".caret");
const letters = Array.from(MESSAGE);                    // keeps the heart as one character
let shown = -1;

function typing(t) {
  const n = Math.floor(clamp((t - TYPE_FROM) / (TYPE_TO - TYPE_FROM)) * letters.length);
  if (n === shown) return;
  shown = n;
  typed.textContent = letters.slice(0, n).join("");
  if (n === letters.length) { caret.classList.add("done"); $("message").classList.add("done"); } // caret blinks, then the text just stays
}

/* ---------- start everything together ---------- */
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let startTime = null;

function loop(now) {
  if (startTime === null) {
    startTime = reduced ? now - 10000 : now;
    if (!reduced) makeConfetti(3.4);
  }
  const t = (now - startTime) / 1000;
  render(t);
  typing(t);
  requestAnimationFrame(loop);
}
if (reduced) caret.style.display = "none";
render(-1);                                       // hide every cake piece until the button is clicked

/* start screen: the whole animation begins when the button is clicked */
$("startBtn").addEventListener("click", () => {
  $("start").classList.add("hide");
  setTimeout(() => {
    document.body.classList.add("playing");
    requestAnimationFrame(loop);
  }, 600);                                         // wait for the start screen to fade out
});

/* click the cake to replay everything */
$("cake").addEventListener("click", () => location.reload());