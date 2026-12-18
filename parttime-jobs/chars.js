/* Hand-drawn ink stickmen — "Stickman Talks" look.
 * window.STICKMAN.svg(id, pose, expr) -> inline SVG string, viewBox 0 0 240 360.
 * Static poses only. No animation, no external assets.
 */
(function (global) {
  'use strict';

  var INK = '#14161A';
  var EXPRS = ['happy', 'neutral', 'surprised', 'thinking'];
  var INFO = {
    tri:    { name: 'Nguyễn Minh Trí',     accent: '#2563EB', tag: 'Speaker 1' },
    khang:  { name: 'Nguyễn Phúc Khang',   accent: '#F0642D', tag: 'Speaker 2' },
    phuong: { name: 'Trịnh Trúc Phương',   accent: '#C2255C', tag: 'Speaker 3' },
    anh:    { name: 'Huỳnh Trần Thùy Anh', accent: '#0F8B8D', tag: 'Speaker 4' }
  };
  var BASE = {
    tri:    { headCy: 80, neckY: 120, shY: 139, hipY: 203, footY: 335, accent: INFO.tri.accent },
    khang:  { headCy: 75, neckY: 115, shY: 136, hipY: 199, footY: 336, accent: INFO.khang.accent },
    phuong: { headCy: 82, neckY: 122, shY: 141, hipY: 204, footY: 335, accent: INFO.phuong.accent },
    anh:    { headCy: 88, neckY: 127, shY: 145, hipY: 202, footY: 334, accent: INFO.anh.accent }
  };
  var COMMON = ['stand', 'walk', 'point', 'wave', 'thumbsUp', 'think'];
  var EXTRA = {
    tri: ['holdLeash'],
    khang: ['holdLeash', 'bend', 'holdPhone', 'holdBook', 'checkList', 'gradePaper'],
    phuong: ['hug', 'observe', 'holdClock', 'holdProduct', 'greet', 'tidy'],
    anh: ['coin', 'holdClock', 'stretch', 'holdTray', 'takeOrder', 'wipeTable']
  };

  /* ---------- SVG helpers ---------- */
  function P(d, w, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (w || 10) +
      '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function AC(d, w, color) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function shape(d, fill, sw, extra) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="' + (sw || 6) +
      '" stroke-linejoin="round" stroke-linecap="round"' + (extra || '') + '/>';
  }
  function circle(cx, cy, r, fill, sw) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (fill || 'none') +
      '" stroke="' + (sw ? INK : 'none') + '" stroke-width="' + (sw || 0) + '"/>';
  }

  /* ---------- faces (local head coords, r = 41, eyes y = +3) ---------- */
  function eyes(dx, dy, r) {
    return circle(-dx + (dx < 0 ? 0 : 0), 3 + dy, r, INK) + circle(dx, 3 + dy, r, INK);
  }
  function face(expr) {
    var s = '';
    if (expr === 'neutral') {
      s += AC('M -21 -6 Q -14 -9 -7 -7', 3.6, INK) + AC('M 7 -7 Q 14 -9 21 -6', 3.6, INK);
      s += circle(-14, 3, 3.6, INK) + circle(14, 3, 3.6, INK);
      s += AC('M -6 22 Q 0 24 6 22', 4.2, INK);
    } else if (expr === 'surprised') {
      s += AC('M -21 -11 Q -14 -18 -7 -12', 3.8, INK) + AC('M 7 -12 Q 14 -18 21 -11', 3.8, INK);
      s += circle(-14, 3, 4.3, INK) + circle(14, 3, 4.3, INK);
      s += '<ellipse cx="0" cy="23" rx="4.8" ry="6.4" fill="' + INK + '"/>';
    } else if (expr === 'thinking') {
      s += AC('M -21 -8 Q -14 -10 -7 -9', 3.6, INK) + AC('M 7 -13 Q 15 -19 23 -12', 3.8, INK);
      s += circle(-10, 0, 3.8, INK) + circle(18, 0, 3.8, INK);
      s += AC('M -4 22 Q 1 20.5 6 22', 4.2, INK);
    } else {
      s += AC('M -21 -8 Q -14 -12 -7 -9', 3.6, INK) + AC('M 7 -9 Q 14 -12 21 -8', 3.6, INK);
      s += circle(-14, 3, 3.8, INK) + circle(14, 3, 3.8, INK);
      s += AC('M -10 19 Q 0 30 10 19', 4.4, INK);
    }
    return s;
  }
  function glasses() {
    return '<g fill="none" stroke="' + INK + '" stroke-width="3.7" stroke-linecap="round">' +
      '<circle cx="-15" cy="2" r="14.2"/><circle cx="15" cy="2" r="14.2"/>' +
      '<path d="M -0.8 1.5 Q 0 -2 0.8 1.5"/><path d="M -29.2 0 L -39 -4"/><path d="M 29.2 0 L 39 -4"/></g>';
  }

  /* ---------- hair (local head coords) ---------- */
  function hairBack(id) {
    if (id === 'phuong') {
      return '<g fill="' + INK + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
        '<path d="M -41 -2 C -46 -25 -26 -45 0 -45 C 27 -45 46 -23 42 2 L 46 32 C 45 42 35 44 31 34 L 28 8 L -28 8 L -32 34 C -36 44 -46 42 -46 32 Z"/>' +
        '<path d="M -36 -18 C -57 -24 -70 -8 -66 10 C -63 26 -55 34 -49 48 C -52 32 -53 20 -48 10 C -44 2 -38 -3 -33 -6 Z"/></g>';
    }
    if (id === 'anh') {
      return '<path d="M -42 -4 C -45 -26 -25 -44 0 -44 C 25 -44 45 -26 42 -4 L 44 21 C 44 31 33 34 28 24 L 25 4 L -25 4 L -28 24 C -33 34 -44 31 -44 21 Z" fill="' + INK +
        '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    }
    return '';
  }
  function hairFront(id) {
    if (id === 'tri') {
      return '<g fill="' + INK + '" stroke="' + INK + '" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M -40 -2 C -44 -22 -28 -44 0 -44 C 24 -44 42 -30 42 -7 C 36 -15 29 -20 21 -22 C 11 -13 -8 -7 -25 -7 C -32 -7 -37 -5 -40 -2 Z" stroke-width="3"/>' +
        '<path d="M 4 -44 C 12 -51 21 -52 29 -47" fill="none" stroke-width="7"/></g>';
    }
    if (id === 'khang') {
      return '<g fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' +
        '<path d="M -42 -3 C -44 -17 -38 -31 -29 -37 L -31 -49 L -19 -41 C -12 -48 -3 -52 7 -52 L 5 -43 C 15 -49 27 -49 35 -42 L 31 -36 C 39 -32 43 -22 42 -8 C 36 -18 28 -23 20 -22 C 14 -28 4 -28 -3 -22 C -14 -25 -30 -19 -42 -3 Z"/>' +
        '<path d="M 41 -12 C 45 -8 45 -2 42 2" fill="none" stroke-width="6"/></g>';
    }
    if (id === 'phuong') {
      var ac = INFO.phuong.accent;
      return '<path d="M -40 0 C -44 -24 -25 -43 0 -43 C 25 -43 43 -24 42 -2 C 35 -13 24 -19 13 -21 C 5 -11 -12 -5 -26 -5 C -33 -5 -37 -3 -40 0 Z" fill="' + INK +
        '" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        AC('M -24 -27 C -29 -33 -28 -39 -24 -43', 5.5, INK) +
        '<ellipse cx="-43" cy="-12" rx="6" ry="10.5" transform="rotate(-32 -43 -12)" fill="' + ac +
        '" stroke="' + INK + '" stroke-width="4"/>';
    }
    if (id === 'anh') {
      var a2 = INFO.anh.accent;
      return '<path d="M -40 -5 C -42 -26 -24 -44 0 -44 C 25 -44 43 -26 40 -5 C 35 -13 29 -17 23 -19 C 20 -13 14 -11 9 -18 C 4 -12 -3 -11 -8 -18 C -14 -12 -20 -12 -25 -17 C -31 -13 -36 -9 -40 -5 Z" fill="' + INK +
        '" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        AC('M -33 -26 C -20 -46 16 -49 35 -26', 7, a2) +
        '<g transform="translate(31 -39) rotate(22)">' +
        '<path d="M -2 0 C -10 -10 -18 -11 -20 -5 C -21 1 -12 5 -2 2 Z" fill="' + a2 + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M 2 0 C 10 -10 18 -11 20 -5 C 21 1 12 5 2 2 Z" fill="' + a2 + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle r="4.2" fill="' + a2 + '" stroke="' + INK + '" stroke-width="3.2"/></g>';
    }
    return '';
  }
  function head(id, cx, cy, expr, tilt) {
    return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (tilt || 0) + ')">' +
      hairBack(id) +
      circle(0, 0, 41, '#FFFFFF', 9.5) +
      hairFront(id) + face(expr) +
      (id === 'khang' ? glasses() : '') + '</g>';
  }
  /* ---------- shared body parts ---------- */
  function standLegs(b) {
    var h = b.hipY, f = b.footY;
    return P('M 120 ' + h + ' C 112 ' + (h + 28) + ' 103 ' + (h + 58) + ' 99 ' + (h + 88) + ' C 97 ' + (h + 104) + ' 97 ' + (f - 28) + ' 97 ' + (f - 8), 11) +
      P('M 97 ' + (f - 8) + ' C 90 ' + (f - 4) + ' 82 ' + (f - 1) + ' 75 ' + (f - 1), 10) +
      P('M 120 ' + h + ' C 128 ' + (h + 28) + ' 137 ' + (h + 58) + ' 141 ' + (h + 88) + ' C 143 ' + (h + 104) + ' 143 ' + (f - 28) + ' 143 ' + (f - 8), 11) +
      P('M 143 ' + (f - 8) + ' C 150 ' + (f - 4) + ' 158 ' + (f - 1) + ' 165 ' + (f - 1), 10);
  }
  function torsoStd(b) {
    return P('M 120 ' + b.neckY + ' C 121 ' + (b.neckY + 22) + ' 119 ' + (b.hipY - 24) + ' 120 ' + b.hipY, 11.5);
  }
  function standArmLeft(b) {
    var s = b.shY, h = b.hipY;
    return P('M 113 ' + s + ' C 101 ' + (s + 16) + ' 89 ' + (s + 36) + ' 87 ' + (h + 2), 10.5);
  }
  function standArmRight(b) {
    var s = b.shY, h = b.hipY;
    return P('M 127 ' + s + ' C 139 ' + (s + 16) + ' 151 ' + (s + 36) + ' 153 ' + (h + 2), 10.5);
  }
  function armAkimboLeft(b) {
    var s = b.shY, h = b.hipY;
    return P('M 113 ' + s + ' C 100 ' + (s + 12) + ' 88 ' + (s + 28) + ' 90 ' + (h - 11) +
      ' C 92 ' + (h - 3) + ' 99 ' + (h - 1) + ' 104 ' + (h - 6), 10.5);
  }

  /* ---------- accessories ---------- */
  function triBackpack(b) {
    var s = b.shY, ac = b.accent;
    return P('M 88 ' + (s - 3) + ' C 88 ' + (s - 15) + ' 102 ' + (s - 15) + ' 102 ' + (s - 3), 5) +
      shape('M 78 ' + (s + 7) + ' C 78 ' + (s - 3) + ' 84 ' + (s - 4) + ' 92 ' + (s - 4) + ' L 108 ' + (s - 4) +
        ' C 115 ' + (s - 4) + ' 118 ' + (s + 2) + ' 118 ' + (s + 10) + ' L 118 ' + (s + 66) + ' C 118 ' + (s + 75) + ' 112 ' + (s + 79) + ' 104 ' + (s + 79) +
        ' L 82 ' + (s + 79) + ' C 76 ' + (s + 79) + ' 73 ' + (s + 72) + ' 73 ' + (s + 64) + ' Z', ac, 6.5) +
      P('M 82 ' + (s + 15) + ' C 90 ' + (s + 11) + ' 102 ' + (s + 11) + ' 111 ' + (s + 15), 4.2) +
      P('M 82 ' + (s + 48) + ' L 104 ' + (s + 48), 4.2);
  }
  function triStrap(b, dx) {
    var s = b.shY, d = 'M 108 ' + (s + 2) + ' C 105 ' + (s + 18) + ' 101 ' + (s + 34) + ' 103 ' + (s + 52);
    var out = P(d, 9.5) + AC(d, 5.2, b.accent);
    return dx ? '<g transform="translate(' + dx + ' 0)">' + out + '</g>' : out;
  }
  function khangLanyard(b, dx) {
    var s = b.shY, ac = b.accent;
    var out = AC('M 109 ' + (s - 16) + ' C 110 ' + (s - 2) + ' 116 ' + (s + 8) + ' 120 ' + (s + 15), 5.2, ac) +
      AC('M 131 ' + (s - 16) + ' C 130 ' + (s - 2) + ' 124 ' + (s + 8) + ' 120 ' + (s + 15), 5.2, ac) +
      '<rect x="111" y="' + (s + 13) + '" width="18" height="23" rx="4" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4"/>' +
      '<rect x="112" y="' + (s + 15.5) + '" width="16" height="6" rx="2.5" fill="' + ac + '"/>';
    return dx ? '<g transform="translate(' + dx + ' 0)">' + out + '</g>' : out;
  }
  function phuongBag(b, dx) {
    var s = b.shY, h = b.hipY, ac = b.accent;
    var top = h + 16;
    var d = 'M 153 ' + (top + 11) + ' L 186 ' + (top + 11);
    var out = P('M 132 ' + (s + 2) + ' C 140 ' + (s + 22) + ' 150 ' + (h - 4) + ' 163 ' + (top + 2), 5.5) +
      shape('M 151 ' + top + ' L 187 ' + top + ' C 190 ' + top + ' 191 ' + (top + 3) + ' 190 ' + (top + 7) + ' L 187 ' + (top + 48) +
        ' C 186 ' + (top + 54) + ' 182 ' + (top + 56) + ' 177 ' + (top + 56) + ' L 160 ' + (top + 56) + ' C 154 ' + (top + 56) + ' 150 ' + (top + 53) + ' 149 ' + (top + 48) +
        ' L 147 ' + (top + 7) + ' C 146 ' + (top + 3) + ' 148 ' + top + ' 151 ' + top + ' Z', ac, 6.5) +
      AC(d, 3.2, '#FFFFFF') +
      circle(168, top + 31, 6.5, '#FFFFFF', 3);
    return dx ? '<g transform="translate(' + dx + ' 0)">' + out + '</g>' : out;
  }

  /* ---------- page furniture ---------- */
  function qmark(x, y, ac) {
    return '<g transform="translate(' + x + ' ' + y + ')" fill="none" stroke="' + ac +
      '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M 1 6 C 0 -3 13 -5 15 4 C 16 10 7 12 8 19"/>' +
      '<circle cx="8" cy="26" r="2.6" fill="' + ac + '" stroke="none"/></g>';
  }
  function heart(cx, cy, sc, fill) {
    return '<path d="M 0 4 C -2 1 -7 -2 -7 -6 C -7 -10 -2 -11 0 -7 C 2 -11 7 -10 7 -6 C 7 -2 2 1 0 4 Z" transform="translate(' +
      cx + ' ' + cy + ') scale(' + sc + ')" fill="' + fill + '"/>';
  }

  /* ---------- assembly helper ---------- */
  function staticMid(id, b) {
    if (id === 'tri') return triStrap(b);
    if (id === 'khang') return khangLanyard(b);
    if (id === 'phuong') return phuongBag(b);
    return '';
  }
  function assemble(id, b, o) {
    var out = '';
    out += (o.back !== undefined ? o.back : (id === 'tri' ? triBackpack(b) : ''));
    out += (o.legs !== undefined ? o.legs : standLegs(b));
    out += (o.torso !== undefined ? o.torso : torsoStd(b));
    out += (o.mid !== undefined ? o.mid : staticMid(id, b));
    out += o.arms || '';
    out += o.beforeHead || '';
    out += head(id, o.headCx === undefined ? 120 : o.headCx, o.headCy === undefined ? b.headCy : o.headCy, o.expr || 'happy', o.tilt || 0);
    out += o.afterHead || '';
    return out;
  }
  /* ---------- common poses ---------- */
  function poseStand(id, expr) {
    return assemble(id, BASE[id], { arms: standArmLeft(BASE[id]) + standArmRight(BASE[id]), expr: expr });
  }

  function poseWalk(id, expr) {
    var b = BASE[id], s = b.shY, h = b.hipY, f = b.footY;
    var legs = P('M 120 ' + h + ' C 134 ' + (h + 16) + ' 146 ' + (h + 34) + ' 148 ' + (h + 44) + ' C 151 ' + (h + 64) + ' 155 ' + (f - 34) + ' 154 ' + (f - 14), 11) +
      P('M 154 ' + (f - 14) + ' C 163 ' + (f - 8) + ' 171 ' + (f - 2) + ' 179 ' + (f - 1), 10) +
      P('M 120 ' + h + ' C 108 ' + (h + 18) + ' 96 ' + (h + 34) + ' 92 ' + (h + 44) + ' C 86 ' + (h + 60) + ' 80 ' + (f - 38) + ' 80 ' + (f - 24), 11) +
      P('M 80 ' + (f - 24) + ' C 74 ' + (f - 16) + ' 68 ' + (f - 7) + ' 62 ' + (f - 5), 10);
    var torso = P('M 125 ' + (b.neckY - 2) + ' C 126 ' + (b.neckY + 20) + ' 121 ' + (h - 26) + ' 119 ' + h, 11.5);
    var arms = P('M 118 ' + (s + 1) + ' C 104 ' + (s + 8) + ' 88 ' + (s + 22) + ' 78 ' + (s + 40), 10.5) +
      P('M 130 ' + (s + 1) + ' C 140 ' + (s + 8) + ' 149 ' + (s + 15) + ' 152 ' + (s + 18) + ' C 156 ' + (s + 12) + ' 160 ' + (s + 4) + ' 164 ' + (s - 2), 10.5);
    var mid = id === 'tri' ? triStrap(b, 4) : id === 'khang' ? khangLanyard(b, 4) : id === 'phuong' ? phuongBag(b, 4) : '';
    return assemble(id, b, { legs: legs, torso: torso, mid: mid, arms: arms, headCx: 127, headCy: b.headCy - 1, tilt: 4, expr: expr });
  }

  function posePoint(id, expr) {
    var b = BASE[id], s = b.shY;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 140 ' + (s - 1) + ' 148 ' + (s - 4) + ' 155 ' + (s - 8) + ' C 163 ' + (s - 12) + ' 171 ' + (s - 15) + ' 180 ' + (s - 18), 10.5) +
      P('M 181 ' + (s - 19) + ' L 196 ' + (s - 24), 4.8);
    return assemble(id, b, { arms: arms, tilt: 2, expr: expr });
  }

  function poseWave(id, expr) {
    var b = BASE[id], s = b.shY;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 144 ' + (s + 3) + ' 158 ' + (s - 8) + ' 166 ' + (s - 25) + ' C 169 ' + (s - 32) + ' 171 ' + (s - 39) + ' 172 ' + (s - 46), 10.5) +
      P('M 170 ' + (s - 48) + ' C 166 ' + (s - 54) + ' 164 ' + (s - 60) + ' 162 ' + (s - 66), 4.6) +
      P('M 173 ' + (s - 50) + ' C 173 ' + (s - 57) + ' 173 ' + (s - 63) + ' 173 ' + (s - 68), 4.8) +
      P('M 176 ' + (s - 48) + ' C 180 ' + (s - 54) + ' 183 ' + (s - 59) + ' 186 ' + (s - 64), 4.6) +
      P('M 167 ' + (s - 43) + ' C 162 ' + (s - 43) + ' 159 ' + (s - 40) + ' 156 ' + (s - 36), 4.8);
    return assemble(id, b, { arms: arms, tilt: 4, expr: expr });
  }

  function poseThumbsUp(id, expr) {
    var b = BASE[id], s = b.shY;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 139 ' + (s + 8) + ' 150 ' + (s + 20) + ' 154 ' + (s + 27) + ' C 158 ' + (s + 18) + ' 160 ' + (s + 6) + ' 161 ' + (s - 8), 10.5) +
      P('M 158 ' + (s - 5) + ' C 155 ' + (s - 12) + ' 154 ' + (s - 20) + ' 156 ' + (s - 27), 5.4) +
      P('M 164 ' + (s - 8) + ' C 169 ' + (s - 9) + ' 170 ' + (s - 14) + ' 165 ' + (s - 16), 4.2);
    return assemble(id, b, { arms: arms, tilt: 2, expr: expr });
  }

  function poseThink(id, expr) {
    var b = BASE[id], s = b.shY;
    var fold = P('M 113 ' + s + ' C 100 ' + (s + 12) + ' 86 ' + (s + 26) + ' 84 ' + (s + 34) + ' C 96 ' + (s + 38) + ' 112 ' + (s + 40) + ' 128 ' + (s + 38), 10);
    var chin = P('M 127 ' + s + ' C 139 ' + (s + 10) + ' 149 ' + (s + 22) + ' 150 ' + (s + 30) + ' C 150 ' + (s + 18) + ' 142 ' + (s + 4) + ' 133 ' + (b.headCy + 42), 10);
    return assemble(id, b, { arms: fold, afterHead: chin + qmark(180, b.headCy - 58, b.accent), tilt: -5, expr: expr });
  }
  /* ---------- character poses ---------- */
  function poseHoldLeash(id, expr) {
    var b = BASE[id], s = b.shY, f = b.footY, ac = b.accent;
    var arms = standArmLeft(b) + P('M 127 ' + s + ' C 143 ' + (s + 3) + ' 158 ' + (s + 14) + ' 174 ' + (s + 27), 10.5);
    var nx = 177, ny = s + 24;
    var dog =
      // Tail wagging
      P('M 244 ' + (f - 43) + ' C 254 ' + (f - 48) + ' 258 ' + (f - 58) + ' 255 ' + (f - 66), 5.5) +
      // Four legs to ground (y = f)
      P('M 210 ' + (f - 25) + ' L 207 ' + f, 6) +
      P('M 219 ' + (f - 25) + ' L 221 ' + f, 6) +
      P('M 234 ' + (f - 25) + ' L 232 ' + f, 6) +
      P('M 242 ' + (f - 25) + ' L 245 ' + f, 6) +
      // Body
      shape('M 202 ' + (f - 45) + ' C 202 ' + (f - 52) + ' 246 ' + (f - 52) + ' 246 ' + (f - 40) +
        ' C 246 ' + (f - 26) + ' 238 ' + (f - 24) + ' 224 ' + (f - 24) +
        ' C 208 ' + (f - 24) + ' 202 ' + (f - 28) + ' 202 ' + (f - 45) + ' Z', '#FFFFFF', 6) +
      // Collar
      AC('M 197 ' + (f - 47) + ' Q 204 ' + (f - 42) + ' 211 ' + (f - 46), 6.5, ac) +
      // Head + snout + floppy ear
      circle(196, f - 60, 15, '#FFFFFF', 6) +
      shape('M 203 ' + (f - 68) + ' C 211 ' + (f - 67) + ' 213 ' + (f - 56) + ' 208 ' + (f - 52) +
        ' C 204 ' + (f - 50) + ' 202 ' + (f - 58) + ' 203 ' + (f - 68) + ' Z', INK, 2) +
      circle(190, f - 62, 2.5, INK) +
      circle(182, f - 58, 3, INK) +
      AC('M 184 ' + (f - 52) + ' Q 189 ' + (f - 49) + ' 194 ' + (f - 52), 2.8, INK);
    var after = '<ellipse cx="' + nx + '" cy="' + ny + '" rx="12" ry="7" transform="rotate(-38 ' + nx + ' ' + ny + ')" fill="none" stroke="' + ac + '" stroke-width="5.5"/>' +
      P('M 178 ' + (ny + 6) + ' C 190 ' + (ny + 42) + ' 186 ' + (f - 76) + ' 198 ' + (f - 47), 4.5) +
      dog;
    return assemble(id, b, { arms: arms, afterHead: after, tilt: 2, expr: expr });
  }

  function poseHoldPhone(id, expr) {
    var b = BASE[id], s = b.shY, h = b.hipY, ac = b.accent;
    var torso = P('M 120 ' + b.neckY + ' C 123 ' + (b.neckY + 22) + ' 121 ' + (h - 24) + ' 120 ' + h, 11.5);
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 140 ' + (s + 2) + ' 151 ' + (s + 6) + ' 158 ' + (s + 16) + ' C 162 ' + (s + 9) + ' 163 ' + (s - 2) + ' 162 ' + (s - 12), 10.5);
    var phone = '<g transform="translate(164 121) rotate(7)">' +
      '<rect x="-13" y="-39" width="26" height="40" rx="6" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5.5"/>' +
      '<rect x="-7" y="-31" width="14" height="9" rx="4" fill="' + ac + '"/>' +
      P('M -7 -13 L 7 -13', 3.2) + P('M -7 -6 L 3 -6', 3.2) + '</g>';
    return assemble(id, b, { torso: torso, arms: arms, headCx: 124, tilt: 8, expr: expr, afterHead: phone });
  }

  function poseBend(id, expr) {
    var b = BASE[id], h = b.hipY, f = b.footY, ac = b.accent;
    var legs = P('M 98 ' + h + ' C 90 ' + (h + 16) + ' 80 ' + (h + 38) + ' 76 ' + (h + 58) + ' C 72 ' + (h + 78) + ' 70 ' + (f - 28) + ' 70 ' + (f - 8), 11) +
      P('M 70 ' + (f - 8) + ' C 63 ' + (f - 4) + ' 57 ' + (f - 1) + ' 50 ' + (f - 1), 10) +
      P('M 98 ' + h + ' C 108 ' + (h + 16) + ' 120 ' + (h + 38) + ' 122 ' + (h + 58) + ' C 125 ' + (h + 78) + ' 128 ' + (f - 28) + ' 128 ' + (f - 8), 11) +
      P('M 128 ' + (f - 8) + ' C 135 ' + (f - 4) + ' 141 ' + (f - 1) + ' 148 ' + (f - 1), 10);
    var torso = P('M 98 ' + h + ' C 110 ' + (h - 9) + ' 126 ' + (h - 17) + ' 144 ' + (h - 23), 11.5);
    var arms = P('M 140 ' + (h - 19) + ' C 130 ' + (h - 2) + ' 124 ' + (h + 20) + ' 122 ' + (h + 46), 10.5) +
      P('M 148 ' + (h - 17) + ' C 160 ' + (h - 5) + ' 168 ' + (h + 11) + ' 174 ' + (h + 27) + ' C 179 ' + (h + 41) + ' 182 ' + (h + 53) + ' 186 ' + (h + 64), 10.5);
    var bag = '<g transform="translate(192 288) rotate(6)">' +
      shape('M -14 -14 L 14 -14 L 17 15 C 17 21 12 23 8 23 L -10 23 C -15 23 -18 20 -17 15 Z', ac, 5.5) +
      P('M -7 -14 L -4 -22 L 4 -22 L 7 -14', 5) + '</g>';
    return assemble(id, b, { legs: legs, torso: torso, mid: '', arms: arms, headCx: 174, headCy: h - 23, tilt: 24, expr: expr, afterHead: bag });
  }

  function poseHug(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var armL = P('M 113 ' + s + ' C 102 ' + (s + 10) + ' 97 ' + (s + 24) + ' 103 ' + (s + 33) + ' C 113 ' + (s + 40) + ' 128 ' + (s + 30) + ' 141 ' + (s + 14), 10.5);
    var armR = P('M 127 ' + s + ' C 138 ' + (s + 8) + ' 144 ' + (s + 22) + ' 138 ' + (s + 33) + ' C 128 ' + (s + 40) + ' 112 ' + (s + 31) + ' 99 ' + (s + 18), 10.5);
    var hearts = heart(70, 166, 1.9, ac) + heart(56, 139, 1.0, ac);
    return assemble(id, b, { arms: armL + armR, afterHead: hearts, tilt: -4, expr: expr });
  }

  function poseObserve(id, expr) {
    var b = BASE[id], s = b.shY, h = b.hipY, hc = b.headCy;
    var torso = P('M 126 ' + b.neckY + ' C 126 ' + (b.neckY + 24) + ' 121 ' + (h - 30) + ' 120 ' + h, 11.5);
    var left = P('M 117 ' + s + ' C 104 ' + (s + 12) + ' 92 ' + (s + 26) + ' 93 ' + (s + 36) + ' C 94 ' + (s + 44) + ' 100 ' + (s + 48) + ' 105 ' + (h - 8), 10.5);
    var arm = P('M 127 ' + s + ' C 146 ' + (s - 3) + ' 165 ' + (s - 16) + ' 169 ' + (s - 26) + ' C 168 ' + (s - 40) + ' 160 ' + (hc - 8) + ' 151 ' + (hc - 12), 10.5) +
      P('M 150 ' + (hc - 13) + ' L 133 ' + (hc - 18), 4.4) +
      P('M 151 ' + (hc - 9) + ' L 134 ' + (hc - 13), 4.4) +
      P('M 150 ' + (hc - 5) + ' L 136 ' + (hc - 8), 4.4);
    return assemble(id, b, { torso: torso, arms: left, afterHead: arm + qmark(187, 22, b.accent), headCx: 128, tilt: 5, expr: expr });
  }

  function poseHoldClock(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var cx = 178, cy = s - 24;
    var arms = (id === 'anh' ? armAkimboLeft(b) : standArmLeft(b)) +
      P('M 127 ' + s + ' C 142 ' + (s + 6) + ' 153 ' + (s + 16) + ' 156 ' + (s + 24) + ' C 160 ' + (s + 16) + ' 162 ' + (s + 6) + ' 164 ' + s, 10.5);
    var after = circle(cx, cy, 18, '#FFFFFF', 5.5) +
      circle(cx, cy - 22, 3.2, ac, 3.2) +
      P('M ' + cx + ' ' + (cy - 13) + ' L ' + cx + ' ' + (cy - 10.5), 3.2) +
      P('M ' + (cx + 13) + ' ' + cy + ' L ' + (cx + 10.5) + ' ' + cy, 3.2) +
      P('M ' + cx + ' ' + (cy + 13) + ' L ' + cx + ' ' + (cy + 10.5), 3.2) +
      P('M ' + (cx - 13) + ' ' + cy + ' L ' + (cx - 10.5) + ' ' + cy, 3.2) +
      AC('M ' + cx + ' ' + cy + ' L ' + cx + ' ' + (cy - 12), 3.8, ac) +
      AC('M ' + cx + ' ' + cy + ' L ' + (cx + 8) + ' ' + (cy + 3), 3.8, ac) +
      circle(cx, cy, 2.4, INK);
    return assemble(id, b, { arms: arms, afterHead: after, tilt: 4, expr: expr });
  }

  function poseCoin(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 141 ' + (s + 6) + ' 153 ' + (s + 14) + ' 157 ' + (s + 18) + ' C 161 ' + (s + 8) + ' 166 ' + (s - 6) + ' 169 ' + (s - 16), 10.5);
    var cx = 179, cy = s - 34;
    function pt(x, y) { return (cx + x) + ' ' + (cy + y); }
    var star = 'M ' + pt(0, -8) + ' L ' + pt(2.5, -2.5) + ' L ' + pt(7.6, -2.5) + ' L ' + pt(3.5, 1.2) + ' L ' + pt(4.7, 6.5) +
      ' L ' + pt(0, 3.5) + ' L ' + pt(-4.7, 6.5) + ' L ' + pt(-3.5, 1.2) + ' L ' + pt(-7.6, -2.5) + ' L ' + pt(-2.5, -2.5) + ' Z';
    var after = circle(cx, cy, 17, ac, 5.5) +
      '<circle cx="' + cx + '" cy="' + cy + '" r="11.5" fill="none" stroke="#FFFFFF" stroke-width="2.4" opacity="0.9"/>' +
      '<path d="' + star + '" fill="#FFFFFF"/>' +
      AC('M ' + (cx + 16) + ' ' + (cy - 19) + ' L ' + (cx + 21) + ' ' + (cy - 23) + ' M ' + (cx + 8) + ' ' + (cy - 24) + ' L ' + (cx + 10) + ' ' + (cy - 30), 3.6, ac);
    return assemble(id, b, { arms: arms, afterHead: after, tilt: 4, expr: expr });
  }

  function poseStretch(id, expr) {
    var b = BASE[id], s = b.shY, h = b.hipY, f = b.footY;
    var legs = P('M 120 ' + h + ' C 112 ' + (h + 28) + ' 102 ' + (h + 56) + ' 97 ' + (h + 88) + ' C 94 ' + (h + 104) + ' 93 ' + (f - 28) + ' 92 ' + (f - 8), 11) +
      P('M 92 ' + (f - 8) + ' C 84 ' + (f - 4) + ' 76 ' + (f - 1) + ' 68 ' + (f - 1), 10) +
      P('M 120 ' + h + ' C 128 ' + (h + 28) + ' 138 ' + (h + 56) + ' 143 ' + (h + 88) + ' C 146 ' + (h + 104) + ' 147 ' + (f - 28) + ' 148 ' + (f - 8), 11) +
      P('M 148 ' + (f - 8) + ' C 156 ' + (f - 4) + ' 164 ' + (f - 1) + ' 172 ' + (f - 1), 10);
    var torso = P('M 120 ' + b.neckY + ' C 124 ' + (b.neckY + 22) + ' 123 ' + (h - 26) + ' 120 ' + h, 11.5);
    var arms = P('M 113 ' + s + ' C 88 ' + (s - 21) + ' 64 ' + (s - 49) + ' 58 ' + (s - 99), 10.5) +
      P('M 127 ' + s + ' C 152 ' + (s - 21) + ' 176 ' + (s - 49) + ' 182 ' + (s - 99), 10.5) +
      P('M 56 ' + (s - 103) + ' L 50 ' + (s - 113), 4.6) + P('M 59 ' + (s - 104) + ' L 58 ' + (s - 116), 4.6) + P('M 62 ' + (s - 103) + ' L 65 ' + (s - 113), 4.6) +
      P('M 184 ' + (s - 103) + ' L 190 ' + (s - 113), 4.6) + P('M 181 ' + (s - 104) + ' L 182 ' + (s - 116), 4.6) + P('M 178 ' + (s - 103) + ' L 175 ' + (s - 113), 4.6);
    return assemble(id, b, { legs: legs, torso: torso, arms: arms, tilt: -2, expr: expr });
  }

  function poseHoldBook(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 140 ' + (s + 8) + ' 151 ' + (s + 18) + ' 157 ' + (s + 22) + ' C 161 ' + (s + 17) + ' 164 ' + (s + 10) + ' 166 ' + (s + 4), 10.5);
    var book = '<g transform="translate(174 ' + (s - 4) + ') rotate(-10)">' +
      '<rect x="-15" y="-20" width="30" height="38" rx="4" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5.2"/>' +
      '<rect x="-14" y="-19" width="7" height="36" rx="2" fill="' + ac + '"/>' +
      P('M -2 -9 L 9 -9', 3.2) + P('M -2 -1 L 9 -1', 3.2) + P('M -2 7 L 6 7', 3.2) + '</g>';
    return assemble(id, b, { arms: arms, afterHead: book, tilt: 3, expr: expr });
  }

  function poseCheckList(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 141 ' + (s + 7) + ' 152 ' + (s + 16) + ' 158 ' + (s + 20) + ' C 162 ' + (s + 14) + ' 165 ' + (s + 6) + ' 167 ' + (s - 2), 10.5);
    var board = '<g transform="translate(176 ' + (s - 4) + ') rotate(6)">' +
      '<rect x="-15" y="-22" width="30" height="40" rx="4" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5"/>' +
      '<rect x="-7" y="-26" width="14" height="8" rx="2.5" fill="' + ac + '" stroke="' + INK + '" stroke-width="3.5"/>' +
      AC('M -9 -9 L -6 -6 L -1 -12', 3.2, ac) + P('M 2 -9 L 10 -9', 3) +
      AC('M -9 2 L -6 5 L -1 -1', 3.2, ac) + P('M 2 2 L 10 2', 3) +
      P('M -9 11 L 10 11', 3) + '</g>';
    return assemble(id, b, { arms: arms, afterHead: board, tilt: 4, expr: expr });
  }

  function poseGradePaper(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = P('M 113 ' + s + ' C 99 ' + (s + 12) + ' 89 ' + (s + 22) + ' 84 ' + (s + 30), 10.5) +
      P('M 127 ' + s + ' C 136 ' + (s + 13) + ' 125 ' + (s + 25) + ' 105 ' + (s + 18), 10.5);
    var paper = '<g transform="translate(79 ' + (s + 18) + ') rotate(-8)">' +
      '<rect x="-14" y="-18" width="28" height="36" rx="3.5" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4.8"/>' +
      P('M -8 -9 L 8 -9', 2.8) + P('M -8 -1 L 8 -1', 2.8) + P('M -8 7 L 4 7', 2.8) +
      AC('M 2 6 L 5 10 L 11 2', 3.2, ac) + '</g>';
    var pen = AC('M 105 ' + (s + 18) + ' L 91 ' + (s + 12), 5.2, ac) +
      P('M 91 ' + (s + 12) + ' L 86 ' + (s + 10), 3.4);
    return assemble(id, b, { arms: arms, afterHead: paper + pen, tilt: -4, expr: expr });
  }

  function poseHoldProduct(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 142 ' + (s + 4) + ' 155 ' + (s + 10) + ' 165 ' + (s + 6) + ' C 170 ' + (s + 2) + ' 173 ' + (s - 6) + ' 175 ' + (s - 12), 10.5);
    var box = '<g transform="translate(182 ' + (s - 22) + ') rotate(-6)">' +
      '<rect x="-14" y="-18" width="28" height="36" rx="4.5" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5"/>' +
      '<rect x="-13" y="-7" width="26" height="8" fill="' + ac + '"/>' +
      P('M -2 -18 L -2 18', 3.2) +
      AC('M 18 -20 L 23 -25 M 20 -11 L 27 -12', 3.2, ac) + '</g>';
    return assemble(id, b, { arms: arms, afterHead: box, tilt: 4, expr: expr });
  }

  function poseGreet(id, expr) {
    var b = BASE[id], s = b.shY;
    var arms = P('M 113 ' + s + ' C 96 ' + (s + 6) + ' 78 ' + (s - 2) + ' 64 ' + (s - 16), 10.5) +
      P('M 63 ' + (s - 18) + ' L 55 ' + (s - 25), 4.6) + P('M 65 ' + (s - 15) + ' L 55 ' + (s - 16), 4.6) +
      P('M 127 ' + s + ' C 144 ' + (s + 6) + ' 162 ' + (s - 2) + ' 176 ' + (s - 16), 10.5) +
      P('M 177 ' + (s - 18) + ' L 185 ' + (s - 25), 4.6) + P('M 175 ' + (s - 15) + ' L 185 ' + (s - 16), 4.6);
    return assemble(id, b, { arms: arms, tilt: 3, expr: expr });
  }

  function poseTidy(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = P('M 113 ' + s + ' C 102 ' + (s + 14) + ' 98 ' + (s + 28) + ' 102 ' + (s + 38), 10.5) +
      P('M 127 ' + s + ' C 138 ' + (s + 14) + ' 142 ' + (s + 28) + ' 138 ' + (s + 38), 10.5);
    var box = '<rect x="97" y="' + (s + 18) + '" width="46" height="32" rx="4" fill="#FFFFFF" stroke="' + INK + '" stroke-width="5.2"/>' +
      '<rect x="99" y="' + (s + 20) + '" width="42" height="8" rx="2" fill="' + ac + '"/>' +
      P('M 112 ' + (s + 36) + ' L 128 ' + (s + 36), 4);
    return assemble(id, b, { arms: arms, afterHead: box, tilt: 2, expr: expr });
  }

  function poseHoldTray(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 142 ' + (s + 10) + ' 156 ' + (s + 16) + ' 166 ' + (s + 10) + ' C 171 ' + (s + 6) + ' 173 ' + (s - 4) + ' 174 ' + (s - 12), 10.5);
    var tray = shape('M 146 ' + (s - 14) + ' L 206 ' + (s - 14) + ' L 200 ' + (s - 8) + ' L 152 ' + (s - 8) + ' Z', ac, 4.5) +
      '<rect x="158" y="' + (s - 31) + '" width="15" height="17" rx="3" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4.2"/>' +
      P('M 173 ' + (s - 27) + ' C 178 ' + (s - 27) + ' 178 ' + (s - 18) + ' 173 ' + (s - 18), 3.6) +
      AC('M 163 ' + (s - 35) + ' Q 161 ' + (s - 40) + ' 164 ' + (s - 44), 2.8, ac) +
      P('M 181 ' + (s - 16) + ' L 199 ' + (s - 16), 4.5) +
      shape('M 183 ' + (s - 16) + ' C 183 ' + (s - 26) + ' 197 ' + (s - 26) + ' 197 ' + (s - 16) + ' Z', '#FFFFFF', 4);
    return assemble(id, b, { arms: arms, afterHead: tray, tilt: 3, expr: expr });
  }

  function poseTakeOrder(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = P('M 113 ' + s + ' C 99 ' + (s + 12) + ' 89 ' + (s + 22) + ' 84 ' + (s + 30), 10.5) +
      P('M 127 ' + s + ' C 136 ' + (s + 12) + ' 124 ' + (s + 24) + ' 104 ' + (s + 18), 10.5);
    var pad = '<g transform="translate(80 ' + (s + 16) + ') rotate(-8)">' +
      '<rect x="-12" y="-16" width="24" height="32" rx="3.5" fill="#FFFFFF" stroke="' + INK + '" stroke-width="4.8"/>' +
      '<rect x="-10" y="-15" width="20" height="5" rx="1.5" fill="' + ac + '"/>' +
      P('M -7 -4 L 7 -4', 2.8) + P('M -7 3 L 5 3', 2.8) + P('M -7 10 L 3 10', 2.8) + '</g>';
    var pen = AC('M 104 ' + (s + 18) + ' L 90 ' + (s + 12), 5, ac) +
      P('M 90 ' + (s + 12) + ' L 86 ' + (s + 10), 3.4);
    return assemble(id, b, { arms: arms, afterHead: pad + pen, tilt: -3, expr: expr });
  }

  function poseWipeTable(id, expr) {
    var b = BASE[id], s = b.shY, ac = b.accent;
    var arms = armAkimboLeft(b) +
      P('M 127 ' + s + ' C 146 ' + (s + 4) + ' 164 ' + (s + 10) + ' 180 ' + (s + 16), 10.5);
    var cloth = shape('M 172 ' + (s + 12) + ' C 178 ' + (s + 6) + ' 194 ' + (s + 8) + ' 198 ' + (s + 16) +
      ' C 200 ' + (s + 24) + ' 192 ' + (s + 30) + ' 182 ' + (s + 28) + ' C 173 ' + (s + 26) + ' 169 ' + (s + 18) + ' 172 ' + (s + 12) + ' Z', ac, 4.8) +
      AC('M 172 ' + (s + 36) + ' Q 186 ' + (s + 40) + ' 200 ' + (s + 35), 3.5, ac) +
      AC('M 176 ' + (s + 43) + ' Q 188 ' + (s + 46) + ' 198 ' + (s + 42), 3, INK);
    return assemble(id, b, { arms: arms, afterHead: cloth, tilt: 5, expr: expr });
  }

  var POSES = {
    stand: poseStand, walk: poseWalk, point: posePoint, wave: poseWave, thumbsUp: poseThumbsUp, think: poseThink,
    holdLeash: poseHoldLeash, bend: poseBend, holdPhone: poseHoldPhone,
    holdBook: poseHoldBook, checkList: poseCheckList, gradePaper: poseGradePaper,
    hug: poseHug, observe: poseObserve, holdClock: poseHoldClock,
    holdProduct: poseHoldProduct, greet: poseGreet, tidy: poseTidy,
    coin: poseCoin, stretch: poseStretch,
    holdTray: poseHoldTray, takeOrder: poseTakeOrder, wipeTable: poseWipeTable
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function svg(id, pose, expr) {
    if (!INFO[id]) id = 'tri';
    if (pose === undefined || pose === null) pose = 'stand';
    if (EXPRS.indexOf(expr) < 0) expr = 'happy';
    var supported = COMMON.concat(EXTRA[id]);
    if (supported.indexOf(pose) < 0) pose = 'stand';
    var body = POSES[pose](id, expr);
    var label = INFO[id].name + ' — ' + INFO[id].tag + ', ' + pose + ', ' + expr;
    return '<svg viewBox="0 0 240 360" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" role="img" aria-label="' +
      esc(label) + '" preserveAspectRatio="xMidYMid meet">' + body + '</svg>';
  }

  global.STICKMAN = {
    ids: ['tri', 'khang', 'phuong', 'anh'],
    INFO: INFO,
    svg: svg
  };
})(window);
