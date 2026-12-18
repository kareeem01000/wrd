/* بوكيه مرسوم بحروف — نص عربي مختلط مع كود الرسم */
(function () {
  'use strict';

  var W = 1000, H = 1778;                 // world units
  var SHAPE_W = 640, SHAPE_H = Math.round(SHAPE_W * H / W);
  var ID_W = 320, ID_H = Math.round(ID_W * H / W);

  // region ids
  var R_ROSE = 1, R_LILY = 2, R_STEM = 3, R_PAPER = 4, R_FLY = 5;

  var WORDS = {};
  WORDS[R_ROSE] = 'maha';
  WORDS[R_LILY] = 'lily & bloom';
  WORDS[R_STEM] = 'stem';
  WORDS[R_PAPER] = 'paper';
  WORDS[R_FLY] = 'morpho & fly';

  var stage = document.getElementById('stage');
  var ctx = stage.getContext('2d');

  var shape = document.createElement('canvas');
  shape.width = SHAPE_W; shape.height = SHAPE_H;
  var sctx = shape.getContext('2d', { willReadFrequently: true });

  var idc = document.createElement('canvas');
  idc.width = ID_W; idc.height = ID_H;
  var ictx = idc.getContext('2d', { willReadFrequently: true });

  // ---------- flowers ----------
  // z = depth: lower is further back. The hero (index 0) sits mid-depth.
  var ROSES = [
    { x: 500, y: 786, r: 282, photo: 0, z: 5, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 272, y: 690, r: 118, photo: 1, z: 2, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 726, y: 656, r: 126, photo: 2, z: 2, crop: [0.330, 0.120, 0.910, 0.450] },
    { x: 236, y: 900, r: 94, photo: -1, z: 4, crop: [0.330, 0.120, 0.910, 0.450] },
    { x: 772, y: 902, r: 96, photo: -1, z: 4, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 418, y: 556, r: 80, photo: -1, z: 1, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 592, y: 540, r: 68, photo: -1, z: 1, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 178, y: 782, r: 74, photo: -1, z: 1, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 840, y: 772, r: 66, photo: -1, z: 1, crop: [0.309, 0.103, 0.920, 0.447] },
    { x: 330, y: 1006, r: 92, photo: -1, z: 7, crop: [0.330, 0.120, 0.910, 0.450] },
    { x: 682, y: 1024, r: 80, photo: -1, z: 7, crop: [0.309, 0.103, 0.920, 0.447] }
  ];
  var ROSE_ORDER = ROSES.map(function (r, i) { return i; })
    .sort(function (a, b) { return (ROSES[a].z || 0) - (ROSES[b].z || 0); });
  var LILIES = [
    { x: 262, y: 556, r: 76, rot: 0.4 },
    { x: 776, y: 494, r: 86, rot: 1.9 },
    { x: 708, y: 1014, r: 56, rot: 3.2 },
    { x: 336, y: 466, r: 50, rot: 2.4 }
  ];
  var TIE = [508, 1268];
  var WRAP = { apex: [508, 1470], tie: TIE, tl: [392, 948], tr: [648, 934] };
  var FLY = { x: 500, y: 175 };
  // greenery: arcs out of the tie point, drooping at the tips
  var GREENS = [
    { x1: 188, y1: 556, cx: 300, cy: 742, n: 6 },
    { x1: 812, y1: 528, cx: 700, cy: 730, n: 6 },
    { x1: 142, y1: 792, cx: 292, cy: 918, n: 5 },
    { x1: 866, y1: 822, cx: 722, cy: 946, n: 5 },
    { x1: 300, y1: 424, cx: 386, cy: 640, n: 5 },
    { x1: 754, y1: 372, cx: 664, cy: 592, n: 6 },
    { x1: 474, y1: 372, cx: 496, cy: 604, n: 4 }
  ];

  var RV = 0;             // 0 = letters, 1 = photograph
  var photos = [];        // processed grayscale canvases
  var photoReady = false;

  function loadPhoto(src) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { res(null); };
      img.src = src;
    });
  }

  // grayscale, levels, square crop
  function prep(img, crop) {
    var c = document.createElement('canvas');
    var S = 300;
    c.width = S; c.height = S;
    var x = c.getContext('2d');
    if (!img) { x.fillStyle = '#888'; x.fillRect(0, 0, S, S); c._color = c; return c; }
    var sx = crop[0] * img.width, sy = crop[1] * img.height;
    var sw = crop[2] * img.width, sh = crop[3] * img.height;
    var side = Math.min(sw, sh);
    sx += (sw - side) / 2; sy += (sh - side) / 2;
    x.drawImage(img, sx, sy, side, side, 0, 0, S, S);
    var cc = document.createElement('canvas');
    cc.width = S; cc.height = S;
    cc.getContext('2d').drawImage(c, 0, 0);
    var d = x.getImageData(0, 0, S, S), p = d.data;
    // grayscale
    var hist = new Uint32Array(256), i;
    for (i = 0; i < p.length; i += 4) {
      var gg = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      var v = gg | 0;
      p[i] = p[i + 1] = p[i + 2] = v;
      hist[v]++;
    }
    // local contrast (unsharp) so brows, eyes, lips and jaw separate
    var bw = Math.max(3, Math.round(S / 26)), tmp = new Float32Array(S * S), bl = new Float32Array(S * S);
    for (var yy = 0; yy < S; yy++) {
      var acc = 0, rad = bw, row = yy * S;
      for (var xx = -rad; xx <= rad; xx++) acc += p[row + Math.min(S - 1, Math.max(0, xx))];
      for (var xx2 = 0; xx2 < S; xx2++) {
        tmp[row + xx2] = acc / (2 * rad + 1);
        acc += p[row + Math.min(S - 1, xx2 + rad + 1)] - p[row + Math.max(0, xx2 - rad)];
      }
    }
    for (var xx3 = 0; xx3 < S; xx3++) {
      var acc2 = 0, rad2 = bw;
      for (var yy2 = -rad2; yy2 <= rad2; yy2++) acc2 += tmp[Math.min(S - 1, Math.max(0, yy2)) * S + xx3];
      for (var yy3 = 0; yy3 < S; yy3++) {
        bl[yy3 * S + xx3] = acc2 / (2 * rad2 + 1);
        acc2 += tmp[Math.min(S - 1, yy3 + rad2 + 1) * S + xx3] - tmp[Math.max(0, yy3 - rad2) * S + xx3];
      }
    }
    for (i = 0; i < p.length; i += 4) {
      var hi2 = p[i] + (p[i] - bl[i >> 2]) * 0.5;
      p[i] = p[i + 1] = p[i + 2] = Math.max(0, Math.min(255, Math.round(hi2)));
    }
    // histogram equalisation: makes the face read in letters
    var cum = new Uint32Array(256), total = S * S, sum = 0;
    for (i = 0; i < 256; i++) { sum += hist[i]; cum[i] = sum; }
    var lo2 = cum[0] / total, lut = new Uint8Array(256);
    for (i = 0; i < 256; i++) {
      var q = (cum[i] / total - lo2) / (1 - lo2);
      // S-curve: push the midtones apart so eyes, brows and lips separate in glyphs
      q = Math.max(0, Math.min(1, 0.5 + (q - 0.5) * 1.25));
      q = q * q * (3 - 2 * q) * 0.35 + q * 0.65;
      lut[i] = Math.max(0, Math.min(255, Math.round(255 * Math.pow(q, 0.95)))) | 0;
    }
    for (i = 0; i < p.length; i += 4) {
      p[i] = p[i + 1] = p[i + 2] = lut[p[i]];
      p[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    c._color = cc;
    // soft-edged copy so the photograph can dissolve into the dark
    var mk = document.createElement('canvas');
    mk.width = S; mk.height = S;
    var mx = mk.getContext('2d');
    mx.drawImage(cc, 0, 0);
    var rg = mx.createRadialGradient(S / 2, S / 2, S * 0.16, S / 2, S / 2, S * 0.5);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(0.50, 'rgba(0,0,0,1)');
    rg.addColorStop(0.70, 'rgba(0,0,0,0.62)');
    rg.addColorStop(0.86, 'rgba(0,0,0,0.12)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    mx.globalCompositeOperation = 'destination-in';
    mx.fillStyle = rg;
    mx.fillRect(0, 0, S, S);
    c._mask = mk;
    return c;
  }

  // ---------- drawing helpers ----------
  function petalPath(g, cx, cy, r, lobes, seed) {
    g.beginPath();
    for (var a = 0; a <= Math.PI * 2 + 0.001; a += 0.04) {
      var rr = r * (0.93 + 0.07 * Math.cos(lobes * a + seed));
      var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }

  function rose(g, R, t) {
    var sway = Math.sin(t * 0.5 + R.x * 0.01) * 3;
    var cx = R.x + sway, cy = R.y, r = R.r;
    g.save();
    petalPath(g, cx, cy, r, 9, R.x * 0.01);
    g.clip();
    // photo fill
    if (photoReady && photos[R.photo]) {
      g.globalAlpha = 1 - RV;
      g.drawImage(photos[R.photo], cx - r, cy - r, r * 2, r * 2);
      g.globalCompositeOperation = 'color';
      g.fillStyle = '#c9929c';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#f0d6d8';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    } else {
      var rg0 = g.createRadialGradient(cx - r * 0.22, cy - r * 0.26, r * 0.12, cx, cy, r * 1.02);
      rg0.addColorStop(0, '#e8c3c9');
      rg0.addColorStop(0.45, '#c2929c');
      rg0.addColorStop(0.82, '#8f5f6a');
      rg0.addColorStop(1, '#5a3540');
      g.fillStyle = rg0;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // outer petal ring: frames the face so the head reads as a rose
    g.globalAlpha = 1 - RV;
    for (var pp = 0; pp < 7; pp++) {
      var pa = (pp / 7) * Math.PI * 2 + 0.35 + R.x * 0.01;
      g.save();
      g.translate(cx + Math.cos(pa) * r * 0.90, cy + Math.sin(pa) * r * 0.90);
      g.rotate(pa + Math.PI / 2);
      var pg = g.createLinearGradient(0, -r * 0.5, 0, r * 0.5);
      pg.addColorStop(0, 'rgba(240,186,192,0.95)');
      pg.addColorStop(1, 'rgba(146,78,90,0.95)');
      g.fillStyle = pg;
      g.beginPath();
      g.ellipse(0, 0, r * 0.30, r * 0.22, 0, 0, 7);
      g.fill();
      g.restore();
    }
    // rim vignette so it reads as a bloom
    var grd = g.createRadialGradient(cx, cy, r * 0.20, cx, cy, r);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    var isPh = !!(photoReady && photos[R.photo]);
    grd.addColorStop(0.55, 'rgba(10,6,8,' + (0.02 + (isPh ? 0.10 : 0.05) * RV).toFixed(3) + ')');
    grd.addColorStop(0.72, 'rgba(8,5,7,' + ((isPh ? 0.08 : 0.05) + (isPh ? 0.42 : 0.16) * RV).toFixed(3) + ')');
    grd.addColorStop(0.90, 'rgba(6,4,6,' + ((isPh ? 0.42 : 0.22) + (isPh ? 0.56 : 0.42) * RV).toFixed(3) + ')');
    grd.addColorStop(1, 'rgba(4,3,4,1)');
    g.fillStyle = grd;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    // petal separations at the rim only
    if (photoReady && photos[R.photo]) {
      g.save();
      g.beginPath();
      g.arc(cx, cy, r * 0.80, 0, 7);
      g.clip();
      g.drawImage(photos[R.photo], cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8);
      g.globalCompositeOperation = 'color';
      g.fillStyle = '#cf9aa4';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.restore();
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(28,10,14,' + (0.42 * (1 - RV)).toFixed(3) + ')';
    g.lineWidth = r * 0.055;
    for (var i = 0; i < 7; i++) {
      var a0 = (i / 7) * Math.PI * 2 + R.x * 0.01;
      g.beginPath();
      g.arc(cx, cy, r * 0.9, a0 - 0.3, a0 + 0.3);
      g.stroke();
    }
    // top-left highlight so the head reads lit
    var hl = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx - r * 0.35, cy - r * 0.4, r * 0.9);
    hl.addColorStop(0, 'rgba(255,232,232,0.10)');
    hl.addColorStop(0.6, 'rgba(255,232,232,0.015)');
    hl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hl;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.restore();
    // the photograph, drawn outside the petal clip so it can spill past the
    // scalloped edge and feather into the dark instead of being cut by it
    if (RV > 0.001 && photoReady && photos[R.photo] && photos[R.photo]._mask) {
      var pr = r * 1.72;
      g.globalAlpha = RV * (R.r < 150 ? 0 : 1);
      g.drawImage(photos[R.photo]._mask, cx - pr, cy - pr, pr * 2, pr * 2);
      g.globalAlpha = 1;
    }
  }

  function lily(g, L, t) {
    var sway = Math.sin(t * 0.45 + L.x * 0.02) * 4;
    var cx = L.x + sway, cy = L.y, r = L.r;
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 2 + L.rot;
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      var grd = g.createLinearGradient(0, 0, 0, -r);
      grd.addColorStop(0, '#6d6b45');
      grd.addColorStop(0.4, '#cfc3a0');
      grd.addColorStop(1, '#f2e9d6');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(r * 0.26, -r * 0.5, r * 0.17, -r * 0.95, -r * 0.05, -r * 1.02);
      g.bezierCurveTo(-r * 0.2, -r * 0.9, -r * 0.22, -r * 0.45, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(120,100,70,0.35)';
      g.lineWidth = 1.5;
      g.stroke();
      g.restore();
    }
    g.fillStyle = '#b99a55';
    for (var k = 0; k < 5; k++) {
      var ka = (k / 5) * Math.PI * 2 + 0.6;
      g.beginPath();
      g.arc(cx + Math.cos(ka) * r * 0.2, cy + Math.sin(ka) * r * 0.2, r * 0.05, 0, 7);
      g.fill();
    }
  }

  function stem(g, x0, y0, x1, y1, w, t) {
    var mx = (x0 + x1) / 2 + Math.sin(t * 0.4 + x1 * 0.01) * 8;
    var my = (y0 + y1) / 2;
    g.strokeStyle = '#5d7a4f';
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(mx, my, x1, y1);
    g.stroke();
    // ruscus leaves
    g.fillStyle = '#4e6b43';
    for (var i = 1; i <= 3; i++) {
      var p = i / 4;
      var lx = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * mx + p * p * x1;
      var ly = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * my + p * p * y1;
      var side = i % 2 ? 1 : -1;
      g.save();
      g.translate(lx, ly);
      g.rotate(side * 0.9);
      g.beginPath();
      g.ellipse(side * 22, 0, 26, 8, 0, 0, 7);
      g.fill();
      g.restore();
    }
  }

  function paper(g) {
    var tie = WRAP.tie, tl = WRAP.tl, tr = WRAP.tr;
    var grd = g.createLinearGradient(tl[0], tl[1], tr[0], WRAP.apex[1]);
    grd.addColorStop(0, '#6b5450');
    grd.addColorStop(0.42, '#9c8179');
    grd.addColorStop(1, '#463533');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(tl[0], tl[1]);
    g.bezierCurveTo(tl[0] + 8, 1150, tie[0] - 96, 1252, tie[0] - 30, tie[1] - 6);
    g.quadraticCurveTo(tie[0], tie[1] + 20, tie[0] + 30, tie[1] - 6);
    g.bezierCurveTo(tie[0] + 104, 1250, tr[0] - 6, 1140, tr[0], tr[1]);
    g.quadraticCurveTo((tl[0] + tr[0]) / 2 + 12, Math.min(tl[1], tr[1]) - 54, tl[0], tl[1]);
    g.closePath();
    g.fill();
    // creases fanning out of the tie
    g.strokeStyle = 'rgba(42,28,26,0.5)';
    g.lineWidth = 2.4;
    for (var i = 1; i <= 4; i++) {
      var p = i / 5;
      var tx = tl[0] + (tr[0] - tl[0]) * p;
      var ty = tl[1] + (tr[1] - tl[1]) * p;
      g.beginPath();
      g.moveTo(tx, ty + 8);
      g.quadraticCurveTo(tx * 0.5 + tie[0] * 0.5, (ty + tie[1]) / 2 + 26, tie[0], tie[1] - 4);
      g.stroke();
    }
    // near flap folding over the front
    g.fillStyle = 'rgba(255,238,228,0.10)';
    g.beginPath();
    g.moveTo(tl[0] + 14, tl[1] + 16);
    g.bezierCurveTo(tl[0] + 24, 1150, tie[0] - 88, 1250, tie[0] - 24, tie[1] - 12);
    g.lineTo(tie[0] + 6, tie[1] + 6);
    g.bezierCurveTo(tie[0] - 40, 1250, tl[0] + 70, 1160, tl[0] + 96, tl[1] + 40);
    g.closePath();
    g.fill();
    // crisp lit edge down the left side
    g.strokeStyle = 'rgba(244,230,220,0.20)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(tl[0], tl[1]);
    g.bezierCurveTo(tl[0] + 8, 1150, tie[0] - 96, 1252, tie[0] - 30, tie[1] - 6);
    g.stroke();
    // ribbon knot
    g.fillStyle = '#8d3f4a';
    g.beginPath(); g.ellipse(tie[0], tie[1] - 2, 36, 18, -0.08, 0, 7); g.fill();
    g.fillStyle = '#ab505d';
    g.beginPath(); g.ellipse(tie[0] - 7, tie[1] - 9, 16, 9, 0.2, 0, 7); g.fill();
    // tails
    g.fillStyle = '#7d3742';
    g.beginPath();
    g.moveTo(tie[0] - 16, tie[1] + 6);
    g.quadraticCurveTo(tie[0] - 52, tie[1] + 96, tie[0] - 78, tie[1] + 156);
    g.lineTo(tie[0] - 42, tie[1] + 148);
    g.quadraticCurveTo(tie[0] - 30, tie[1] + 80, tie[0] + 4, tie[1] + 10);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(tie[0] + 16, tie[1] + 6);
    g.quadraticCurveTo(tie[0] + 60, tie[1] + 88, tie[0] + 90, tie[1] + 142);
    g.lineTo(tie[0] + 54, tie[1] + 138);
    g.quadraticCurveTo(tie[0] + 34, tie[1] + 74, tie[0] - 2, tie[1] + 10);
    g.closePath(); g.fill();
  }

  // greenery: arcing stems with paired leaves, tips drooping
  function greens(g, t) {
    var tie = WRAP.tie;
    for (var i = 0; i < GREENS.length; i++) {
      var G = GREENS[i];
      var x1 = G.x1 + Math.sin(t * 0.35 + i) * 5, y1 = G.y1;
      var y0 = tie[1] - 10;
      g.strokeStyle = i % 2 ? '#4b6a41' : '#3f5c38';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(tie[0], y0);
      g.quadraticCurveTo(G.cx, G.cy, x1, y1);
      g.stroke();
      for (var k = 1; k <= G.n; k++) {
        var p = 0.16 + 0.80 * (k / (G.n + 1));
        var bx = (1 - p) * (1 - p) * tie[0] + 2 * (1 - p) * p * G.cx + p * p * x1;
        var by = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * G.cy + p * p * y1;
        var tx = 2 * (1 - p) * (G.cx - tie[0]) + 2 * p * (x1 - G.cx);
        var ty = 2 * (1 - p) * (G.cy - y0) + 2 * p * (y1 - G.cy);
        var ang = Math.atan2(ty, tx);
        var side = k % 2 ? 1 : -1;
        var sz = 1 - 0.42 * (k / G.n);
        g.save();
        g.translate(bx, by);
        g.rotate(ang + side * 0.95);
        g.fillStyle = i % 2 ? '#587a4a' : '#4a6a3f';
        g.beginPath();
        g.ellipse(side * 20 * sz, 0, 27 * sz, 9 * sz, 0, 0, 7);
        g.fill();
        g.restore();
      }
      g.save();
      g.translate(x1, y1);
      g.rotate(Math.atan2(y1 - G.cy, x1 - G.cx) + 0.35);
      g.fillStyle = '#5b7d4c';
      g.beginPath(); g.ellipse(16, 0, 22, 8, 0, 0, 7); g.fill();
      g.restore();
    }
  }

  // stems below the tie, cut on the slant
  function tieStems(g, t) {
    var tie = WRAP.tie;
    var ends = [[-98, 198], [-60, 216], [-22, 224], [18, 222], [58, 210], [98, 188]];
    g.lineCap = 'round';
    for (var i = 0; i < ends.length; i++) {
      var ex = tie[0] + ends[i][0], ey = tie[1] + ends[i][1];
      g.strokeStyle = i % 2 ? '#4e6b43' : '#5d7a4f';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(tie[0] + ends[i][0] * 0.12, tie[1] + 12);
      g.quadraticCurveTo(tie[0] + ends[i][0] * 0.62, tie[1] + ends[i][1] * 0.62, ex, ey);
      g.stroke();
      g.save();
      g.translate(ex, ey);
      g.rotate(ends[i][0] * 0.004 + 0.5);
      g.fillStyle = '#a3b585';
      g.beginPath(); g.ellipse(0, 0, 6.5, 9.5, 0, 0, 7); g.fill();
      g.restore();
    }
  }

  function fly(g, t, gScale) {
    var fx = FLY.x + Math.sin(t * 0.9) * 34;
    var fy = FLY.y + Math.sin(t * 1.3 + 1) * 16;
    var flap = Math.abs(Math.sin(t * 6));
    g.save();
    g.translate(fx, fy);
    var s = (0.75 + 0.25 * flap) * gScale;
    g.scale(1, 1);
    g.fillStyle = '#3f6fb0';
    g.beginPath(); g.ellipse(-30 * s, -10 * s, 32 * s, 26 * s, -0.35, 0, 7); g.fill();
    g.beginPath(); g.ellipse(30 * s, -10 * s, 32 * s, 26 * s, 0.35, 0, 7); g.fill();
    g.fillStyle = '#5b8fd6';
    g.beginPath(); g.ellipse(-24 * s, 16 * s, 20 * s, 15 * s, 0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(24 * s, 16 * s, 20 * s, 15 * s, -0.25, 0, 7); g.fill();
    g.fillStyle = '#20334d';
    g.beginPath(); g.ellipse(0, 4 * s, 5 * s, 22 * s, 0, 0, 7); g.fill();
    g.restore();
  }

  // ---------- scene ----------
  function scene(t, grow) {
    var s = SHAPE_W / W;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, SHAPE_W, SHAPE_H);
    sctx.setTransform(s, 0, 0, s * (SHAPE_H / H) / (SHAPE_W / W), 0, 0);
    sctx.setTransform(s, 0, 0, s, 0, 0);

    var i = ID_W / W;
    ictx.setTransform(1, 0, 0, 1, 0, 0);
    ictx.clearRect(0, 0, ID_W, ID_H);
    ictx.setTransform(i, 0, 0, i, 0, 0);

    function idFill(id) {
      ictx.fillStyle = 'rgb(' + id + ',0,0)';
      ictx.strokeStyle = 'rgb(' + id + ',0,0)';
    }

    sctx.globalAlpha = 1 - RV;
    // stems first
    var apexX = WRAP.apex[0], apexY = WRAP.apex[1] - 40;
    var targets = ROSES.concat(LILIES);
    idFill(R_STEM);
    for (var n = 0; n < targets.length; n++) {
      var T = targets[n];
      var top = T.y + (T.r || 60) * 0.55;
      var y1 = apexY - (apexY - top) * (0.35 + 0.65 * grow);
      stem(sctx, apexX + (T.x - apexX) * 0.18, apexY, T.x, y1, 9, t);
      ictx.lineWidth = 22; ictx.lineCap = 'round';
      ictx.beginPath(); ictx.moveTo(apexX, apexY); ictx.lineTo(T.x, y1); ictx.stroke();
    }

    // greenery behind the wrap
    idFill(R_STEM);
    greens(sctx, t);

    // paper
    idFill(R_PAPER);
    paper(sctx);
    ictx.beginPath();
    ictx.moveTo(WRAP.tl[0], WRAP.tl[1]);
    ictx.lineTo(WRAP.apex[0], WRAP.apex[1] + 30);
    ictx.lineTo(WRAP.tr[0], WRAP.tr[1]);
    ictx.closePath(); ictx.fill();

    // cut stems below the tie
    idFill(R_STEM);
    tieStems(sctx, t);

    // lilies
    for (var l = 0; l < LILIES.length; l++) {
      var L = LILIES[l];
      var ls = 0.55 + 0.45 * grow;
      lily(sctx, { x: L.x, y: L.y + (1 - ls) * 40, r: L.r * ls, rot: L.rot }, t);
      ictx.save();
      ictx.beginPath();
      ictx.arc(L.x, L.y, L.r * ls * 1.02, 0, 7);
      ictx.fillStyle = 'rgb(' + R_LILY + ',0,0)';
      ictx.fill();
      ictx.restore();
    }

    sctx.globalAlpha = 1;
    // roses
    for (var q = 0; q < ROSES.length; q++) {
      var R = ROSES[ROSE_ORDER[q]];
      var rs = 0.32 + 0.68 * grow;
      rose(sctx, { x: R.x, y: R.y + (1 - rs) * 60, r: R.r * rs, photo: R.photo }, t);
      ictx.beginPath();
      petalPath(ictx, R.x, R.y + (1 - rs) * 60, R.r * rs * 1.01, 9, R.x * 0.01);
      ictx.fillStyle = 'rgb(' + R_ROSE + ',0,0)';
      ictx.fill();
    }

    // butterfly
    if (grow > 0.05) {
      sctx.globalAlpha = 1 - RV;
      fly(sctx, t, Math.min(1, grow * 1.6));
      sctx.globalAlpha = 1;
      ictx.beginPath();
      ictx.arc(FLY.x, FLY.y, 78, 0, 7);
      ictx.fillStyle = 'rgb(' + R_FLY + ',0,0)';
      ictx.fill();
    }
  }

  // ---------- code backdrop ----------
  var CODE = [
    'import numpy as np', 'from PIL import Image', 'import matplotlib.pyplot as plt',
    'RAMP = " .:-=+*#%@"', 'W, H = 1080, 1920', '',
    'def petals(cx, cy, r, n=9, seed=0):', '    a = np.linspace(0, 2*np.pi, 240)',
    '    rr = r * (0.93 + 0.07*np.cos(n*a + seed))', '    return np.c_[cx + rr*np.cos(a), cy + rr*np.sin(a)]',
    '', 'def rose(img, cx, cy, r):', '    mask = polygon(petals(cx, cy, r))',
    '    g = to_gray(crop(img, cx, cy, r))', '    g = levels(g, 34, 208)',
    '    return tint(g, (201, 146, 156))', '', 'def lily(cx, cy, r, rot):',
    '    out = np.zeros((r*2, r*2))', '    for k in range(6):', '        a = k*np.pi/3 + rot',
    '        out += tepal(a, r)', '    return out', '',
    'def wrap(apex, tl, tr):', '    return fold(apex, tl, tr, crease=0.5)', '',
    'def ascii_layer(img, word, cell=13):', '    cols = int(W // cell)',
    '    rows = int(H // cell)', '    out = []', '    for j in range(rows):',
    '        for i in range(cols):', '            ch = word[(i + j*3) % len(word)]',
    '            lum = img[j*cell, i*cell]', '            out.append((i, j, ch, lum))',
    '    return out', '', 'bouquet = rose(a, 505, 800, 205)', 'bouquet += rose(a, 300, 690, 138)',
    'bouquet += rose(a, 716, 700, 148)', 'bouquet += lily(356, 505, 108, 0.4)',
    'bouquet += lily(652, 470, 118, 1.9)', 'bouquet += wrap((500,1560), (318,968), (682,968))',
    '', 'zoom = 1.0', 'for f in range(frames):', '    s = ease(f / frames)',
    '    draw(ascii_layer(bouquet, "maha", cell=13))', '    zoom = 1 + 3.35 * s',
    '    cam.push(zoom, centre=(505, 780))', '', 'plt.show()'
  ];

  function codeLayer(t) {
    var fs = Math.max(7, stage.width / 78);
    ctx.font = fs + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    var lh = fs * 1.55;
    var total = CODE.length * lh;
    var off = (t * 11) % total;
    var startY = -off;
    for (var k = -1; k < Math.ceil(stage.height / lh) + 1; k++) {
      var idx = ((k + Math.floor(off / lh)) % CODE.length + CODE.length) % CODE.length;
      var y = k * lh + (off % lh);
      if (y < -lh || y > stage.height) continue;
      var line = CODE[idx];
      ctx.fillStyle = 'rgba(120,132,146,0.028)';
      ctx.fillText(('' + (idx + 1)).padStart(3, ' '), fs * 0.7, y);
      var kw = /^(import|from|def|for|in|return|if|else)\b/;
      ctx.fillStyle = kw.test(line) ? 'rgba(126,150,196,0.055)' : 'rgba(120,140,130,0.045)';
      if (/^\s*#/.test(line)) ctx.fillStyle = 'rgba(110,120,110,0.07)';
      ctx.fillText(line, fs * 3.4, y);
    }
  }

  // ---------- camera / loop ----------
  var t0 = 0, raf = 0, last = 0, frozen = -1;
  var DUR = 20.5;

  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = stage.clientWidth, h = stage.clientHeight;
    stage.width = Math.round(w * dpr);
    stage.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(t) {
    var w = stage.clientWidth, h = stage.clientHeight;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);

    var grow = clamp((t - 0.35) / 4.3);
    var zp = clamp((t - 5.6) / 8.4);
    var rv = clamp((t - 14.0) / 2.3);
    rv = rv * rv * (3 - 2 * rv);
    var z = 1.30 + 1.20 * ease(zp) - 0.50 * rv;
    RV = rv;

    scene(t, ease(grow));
    if (rv < 0.999) {
      ctx.globalAlpha = 1 - rv;
      codeLayer(t);
      ctx.globalAlpha = 1;
    }

    // darken the code behind the art
    var gx = w * 0.5, gy = h * 0.52;
    var fade = ctx.createRadialGradient(gx, gy, Math.min(w, h) * 0.10, gx, gy, Math.min(w, h) * 0.62);
    fade.addColorStop(0, 'rgba(0,0,0,0.94)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);

    // world -> screen
    var viewH = Math.max(H, W * h / w);
    var cell = Math.max(5.2, Math.min(7.4, w / 63));
    var cx = 500 + (500 - 500) * ease(zp);
    var cy = 880 + (768 - 880) * ease(zp);

    var sd = sctx.getImageData(0, 0, SHAPE_W, SHAPE_H).data;
    var idd = ictx.getImageData(0, 0, ID_W, ID_H).data;
    var kx = SHAPE_W / W, ky = SHAPE_H / H;
    var ix = ID_W / W, iy = ID_H / H;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var rows = Math.ceil(h / cell), cols = Math.ceil(w / cell);
    var wordCache = {};

    for (var j = 0; j < rows; j++) {
      for (var i2 = 0; i2 < cols; i2++) {
        var px = i2 * cell + cell / 2, py = j * cell + cell / 2;
        var wx = cx + (px / w - 0.5) * (viewH * (w / h)) / z;
        var wy = cy + (py / h - 0.5) * viewH / z;
        if (wx < 0 || wx >= W || wy < 0 || wy >= H) continue;
        var sxp = (wx * kx) | 0, syp = (wy * ky) | 0;
        var si = (syp * SHAPE_W + sxp) * 4;
        var a = sd[si + 3];
        if (a < 30) continue;
        var lum = 0.299 * sd[si] + 0.587 * sd[si + 1] + 0.114 * sd[si + 2];
        if (lum < 10) continue;

        var ixp = (wx * ix) | 0, iyp = (wy * iy) | 0;
        var idv = idd[(iyp * ID_W + ixp) * 4];
        var word = WORDS[idv] || WORDS[R_STEM];
        var ch = word[(i2 + j * 3) % word.length];
        if (ch === ' ') continue;

        var al = (lum - 26) / 202;
        if (al <= 0) continue;
        if (al > 1) al = 1;
        al = al * 0.62 + al * al * (3 - 2 * al) * 0.38;
        var alpha = al * (a / 255);
        if (alpha < 0.05) continue;
        var r0 = sd[si], g0 = sd[si + 1], b0 = sd[si + 2];
        var mx = Math.max(r0, g0, b0) || 1;
        var boost = Math.min(255 / mx, 1.9);
        ctx.fillStyle = 'rgba(' + (r0 * boost | 0) + ',' + (g0 * boost | 0) + ',' + (b0 * boost | 0) + ',' + alpha.toFixed(3) + ')';
        ctx.font = (cell * 0.92) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.globalAlpha = alpha * 0.42 * (1 - rv);
        ctx.fillRect(px - cell * 0.5, py - cell * 0.5, cell * 0.99, cell * 0.99);
        ctx.globalAlpha = 1 - rv;
        ctx.font = (cell * 0.92) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(ch, px, py);
        ctx.globalAlpha = 1;
      }
    }

    // letters resolve into the photograph, same crop, same framing
    if (rv > 0.001) {
      var S2 = h * z / viewH;
      ctx.globalAlpha = rv;
      ctx.drawImage(shape, 0, 0, SHAPE_W, SHAPE_H,
        (-cx) * S2 + w / 2, (-cy) * S2 + h / 2,
        (SHAPE_W / kx) * S2, (SHAPE_H / ky) * S2);
      ctx.globalAlpha = 1;
    }

    // watermark
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(150,160,172,0.16)';
    ctx.font = Math.max(9, w / 44) + 'px ui-monospace, monospace';
    ctx.fillText('for maha', w * 0.055, h * 0.93);

    // fade in / out
    var fadeA = Math.min(1, t / 0.6) * (t > DUR - 0.55 ? Math.max(0, (DUR - t) / 0.55) : 1);
    if (fadeA < 1) {
      ctx.fillStyle = 'rgba(0,0,0,' + (1 - fadeA).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }

  function loop(now) {
    if (!last) last = now;
    var t = (now - t0) / 1000;
    if (t > DUR) { t0 = now; t = 0; }
    draw(t);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(raf);
    last = 0;
    t0 = performance.now();
    raf = requestAnimationFrame(loop);
  }

  // ---------- audio ----------
  var actx = null, master = null, musicOn = false, timer = null;
  var btn = document.getElementById('sound');

  function note(freq, when, dur, gain) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(master);
    o.start(when); o.stop(when + dur + 0.05);
  }

  function startMusic() {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain();
      master.gain.value = 0.0;
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1400;
      master.connect(lp); lp.connect(actx.destination);
      // slow pad
      [110, 164.81, 220, 277.18].forEach(function (f, k) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.value = 0.055 - k * 0.008;
        var lfo = actx.createOscillator(), lg = actx.createGain();
        lfo.frequency.value = 0.07 + k * 0.013; lg.gain.value = 0.02;
        lfo.connect(lg); lg.connect(g.gain);
        o.connect(g); g.connect(master);
        o.start(); lfo.start();
      });
    }
    actx.resume();
    master.gain.cancelScheduledValues(actx.currentTime);
    master.gain.linearRampToValueAtTime(0.55, actx.currentTime + 2.5);
    var scale = [440, 493.88, 554.37, 659.25, 739.99];
    timer = setInterval(function () {
      if (!musicOn) return;
      var f = scale[Math.floor(Math.random() * scale.length)] / 2;
      note(f, actx.currentTime + 0.02, 3.2, 0.05);
      if (Math.random() < 0.4) note(f * 1.5, actx.currentTime + 0.9, 2.4, 0.028);
    }, 2600);
  }

  function stopMusic() {
    if (timer) { clearInterval(timer); timer = null; }
    if (master && actx) {
      master.gain.cancelScheduledValues(actx.currentTime);
      master.gain.linearRampToValueAtTime(0, actx.currentTime + 0.8);
    }
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    musicOn = !musicOn;
    btn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    btn.textContent = musicOn ? 'اقفل الموسيقى' : 'موسيقى';
    if (musicOn) startMusic(); else stopMusic();
  });

  stage.addEventListener('pointerdown', function () { start(); });

  window.addEventListener('resize', function () {
    resize();
    paintStatic();
  });

  // ---------- boot ----------
  var artMode = /[?&]art=1/.test(location.search);

  function drawArt() {
    scene(0.6, 1);
    var cw = stage.width, chh = stage.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#101010';
    ctx.fillRect(0, 0, cw, chh);
    var sc = Math.min(cw / SHAPE_W, chh / SHAPE_H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(shape, 0, 0, Math.round(SHAPE_W * sc), Math.round(SHAPE_H * sc));
  }

  function paintStatic() {
    if (artMode) drawArt();
    else if (frozen >= 0) draw(frozen);
  }

  Promise.all([
    loadPhoto('./p1.jpg'), loadPhoto('./p2.jpg')
  ]).then(function (imgs) {
    photos[0] = prep(imgs[0], ROSES[0].crop);
    photos[1] = prep(imgs[1], ROSES[1].crop);
    photos[2] = prep(imgs[0], ROSES[2].crop);
    photoReady = true;
    resize();
    var m = /[?&]t=([0-9.]+)/.exec(location.search);
    if (m) frozen = parseFloat(m[1]);
    if (artMode || frozen >= 0) {
      draw(frozen);
      return;
    }
    start();
  });
})();
