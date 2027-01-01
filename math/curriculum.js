/*
  수학한장 문제 만들기 자료 (curriculum.js)
  - 2022 개정 초등 수학과 교육과정 성취기준(1~2, 3~4, 5~6학년군)을 학년별 '단계 길'로 나눴어요.
  - 단계 하나 = 성취기준 하나(또는 그 일부). 단계마다 1 = 쉬워요, 2 = 알맞아요, 3 = 도전!
  - gen(level, rng) 를 부르면 문제 하나가 나와요. 숫자는 rng 로만 고르니, 같은 씨앗이면 같은 문제지가 다시 나와요.
  - 성취기준 번호 · 문장 출처: 교육부 고시 제2022-33호 [별책 8] 수학과 교육과정
    (비바샘 '2022 개정 초등 수학과 교육과정' 자료집, 수학 3-1 교사용 지도서 수록본으로 확인).
  - 학년 배치 · 순서: 2022 개정 초등 수학 교과서의 보통 단원 순서를 따랐어요.

  문제로 만들지 않은 성취기준 (화면에서 숫자 · 고르기로 풀기 어려운 활동형):
    [2수02-02] 자신이 정한 규칙에 따라 배열하기
    [4수03-12] 주어진 도형으로 여러 가지 모양 만들기 · 채우기
    [4수03-20] 무게 단위 g · kg 알기 → '알맞은 단위 고르기'([4수03-17] 단계) 안에 함께 넣었어요
    [4수03-22] 1 t 알기 → '무게 단위 바꾸기'([4수03-21] 단계) 3단계에 함께 넣었어요
    [4수04-03] 탐구 문제 해결하기(자료 수집 · 정리 · 그래프)
    [6수03-04] 직육면체 · 정육면체의 겨냥도와 전개도 그리기 → 겨냥도 문제는 [6수03-03] 단계에 조금 넣었어요
    [6수03-06] 각기둥의 전개도 그리기
    [6수03-08] 원기둥의 전개도 그리기 → 옆면 길이 구하기는 [6수03-07] 단계에 넣었어요
    [6수04-03] 탐구 문제를 정하고 알맞은 그래프로 나타내기
*/
(function(){
'use strict';

/* ---------- 작은 도구들 ---------- */
var S = '#2B3050', LF = '#EEF1F8', MF = '#C9D2EC', DF = '#8E9AC4';
function ri(r, a, b){ return a + Math.floor(r() * (b - a + 1)); }
function pk(r, a){ return a[Math.floor(r() * a.length)]; }
function sh(r, a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while (b){ var t = a % b; a = b; b = t; } return a; }
function lcm(a, b){ return a / gcd(a, b) * b; }
function nf(x){ return String(+(+x).toFixed(6)); }            // 소수 끝자리 정리
function fr(n, d){ var g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; }   // 기약분수
function fa(n, d){ var s = fr(n, d), raw = n + '/' + d; return raw !== s ? [raw] : []; }               // 약분 안 한 답도 받기
function mx(w, n, d){ return w + ' ' + n + '/' + d; }        // 대분수 보여 주기용
function hm(h, m){ return h + ':' + (m < 10 ? '0' : '') + m; }
function cm3(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }   // 1,234,000
function bat(w){ // 끝 글자에 받침이 있나요?
  w = String(w); var c = w.charCodeAt(w.length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0;
  var ch = w.charAt(w.length - 1);
  if (/[0-9]/.test(ch)) return '2459'.indexOf(ch) < 0;
  return false;
}
function jo(w, a, b){ return String(w) + (bat(w) ? a : b); }
// ro('5:6') → 5:6으로, ro('3:1') → 3:1로 (받침 없거나 ㄹ 받침이면 '로')
function ro(w){ w = String(w); var c = w.charCodeAt(w.length - 1), ch = w.charAt(w.length - 1);
  var rieul = (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 8) || '178'.indexOf(ch) >= 0 && /[0-9]/.test(ch);
  return w + (bat(w) && !rieul ? '으로' : '로'); }       // jo('사과','은','는') → 사과는
var DIG = ['영','일','이','삼','사','오','육','칠','팔','구'];
function K4(n){ var u = ['', '십', '백', '천'], s = '', d = String(n).split('').reverse();
  for (var i = 3; i >= 0; i--){ var v = +(d[i] || 0); if (!v) continue; s += (v === 1 && i > 0 ? '' : DIG[v]) + u[i]; } return s; }
function K(n){ n = Math.round(n); if (n === 0) return '영'; var man = Math.floor(n / 10000), rest = n % 10000, s = '';
  if (man) s += (man === 1 ? '' : K4(man)) + '만 '; s += K4(rest); return s.trim(); }
function sayX(q){ // '38 + 47 =' → '삼십팔 더하기 사십칠은?'
  var s = q.replace(/\d+/g, function(m){ return K(+m); })
    .replace(/\s*\+\s*/g, ' 더하기 ').replace(/\s*-\s*/g, ' 빼기 ').replace(/\s*×\s*/g, ' 곱하기 ')
    .replace(/\s*÷\s*/g, ' 나누기 ').replace(/□/g, '네모').replace(/\s*○\s*/g, ' 와 ');
  if (/=\s*$/.test(s)){ s = s.replace(/\s*=\s*$/, '').trim(); return jo(s, '은', '는') + '?'; }
  // 가운데 = 은 앞말 받침을 보고 '은/는' 으로 읽어요
  var parts = s.split(/\s*=\s*/).map(function(x){ return x.replace(/\s+/g, ' ').trim(); });
  return parts.map(function(x, i){ return i < parts.length - 1 ? jo(x, '은', '는') : x; }).join(' ');
}
function N(q, a, o){ var p = o || {}; p.q = q; p.a = String(a); p.input = 'num'; return p; }
function NS(q, a, o){ var p = N(q, a, o); if (!p.say) p.say = sayX(q); return p; }   // 읽어 주기 붙임
function CH(r, q, a, opts, o, keep){
  var p = o || {}; a = String(a); var c = [a];
  for (var i = 0; i < opts.length; i++){ var v = String(opts[i]); if (c.indexOf(v) < 0) c.push(v); }
  if (c.length > 4) c = [a].concat(sh(r, c.slice(1)).slice(0, 3));
  p.q = q; p.a = a; p.input = 'choice';
  p.choices = keep ? opts.map(String).filter(function(v, i, arr){ return c.indexOf(v) >= 0 && arr.indexOf(v) === i; }) : sh(r, c);
  return p;
}
function CMP(r, q, x, y, o){ var a = x > y ? '>' : (x < y ? '<' : '='); return CH(r, q, a, ['>', '<', '='], o, true); }
function many(r, fns){ return pk(r, fns)(); }  // 여러 문제 꼴 중 하나

var NAMES = ['민지','준호','서연','하준','지우','도윤','수아','시우','하린','예준','유나','건우'];
var ACTS = ['아침을 먹은','학교에 간','책을 읽은','공원에 간','점심을 먹은','숙제를 한','줄넘기를 한','피아노를 친','간식을 먹은','그림을 그린','잠자리에 든','일어난','친구를 만난','축구를 한','저녁을 먹은','산책을 한'];
var ACTH = { '아침을 먹은':[7, 8], '학교에 간':[8], '일어난':[6, 7, 8], '점심을 먹은':[12, 1], '저녁을 먹은':[6, 7], '잠자리에 든':[8, 9, 10] };   // 때가 정해진 일은 그 시에만
function actAt(r, h){ return pk(r, ACTS.filter(function(x){ return !ACTH[x] || ACTH[x].indexOf(h) >= 0; })); }
var LET = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ'];
var GA = ['가','나','다','라','마','바','사','아','자','차','카','타','파','하'];

/* ---------- 그림(SVG) 도구 ---------- */
function f1(v){ return Math.round(v * 10) / 10; }
function SV(w, h, b){ return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" font-family="inherit">' + b + '</svg>'; }
function T(x, y, s, sz, an, wt){ return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + (sz || 12) + '" text-anchor="' + (an || 'middle') + '"' + (wt ? ' font-weight="bold"' : '') + ' fill="' + S + '">' + s + '</text>'; }
function R(x, y, w, h, f, sw){ return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" fill="' + (f || 'none') + '" stroke="' + S + '" stroke-width="' + (sw == null ? 1.5 : sw) + '"/>'; }
function Ln(x1, y1, x2, y2, sw, dash){ return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + S + '" stroke-width="' + (sw || 1.5) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>'; }
function Ci(x, y, rr, f, sw){ return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr) + '" fill="' + (f || 'none') + '" stroke="' + S + '" stroke-width="' + (sw == null ? 1.5 : sw) + '"/>'; }
function Pg(pts, f, sw){ return '<polygon points="' + pts.map(function(p){ return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '" fill="' + (f || 'none') + '" stroke="' + S + '" stroke-width="' + (sw == null ? 1.5 : sw) + '" stroke-linejoin="round"/>'; }
function Pa(d, f, sw){ return '<path d="' + d + '" fill="' + (f || 'none') + '" stroke="' + S + '" stroke-width="' + (sw == null ? 1.5 : sw) + '" stroke-linejoin="round"/>'; }
function Dot(x, y, rr){ return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + (rr || 3) + '" fill="' + S + '"/>'; }
function polar(cx, cy, len, deg){ var a = deg * Math.PI / 180; return [cx + len * Math.sin(a), cy - len * Math.cos(a)]; }
function regPts(cx, cy, rr, n, rot){ var p = []; for (var i = 0; i < n; i++) p.push(polar(cx, cy, rr, (rot || 0) + 360 * i / n)); return p; }
function arrowHead(x, y, deg, s){ var a = polar(x, y, s || 8, deg + 150), b = polar(x, y, s || 8, deg - 150); return Pg([[x, y], a, b], S, 1); }

// 물건 아이콘 (세기 문제)
function icon(k, x, y, s){
  if (k === 'circle') return Ci(x, y, s * .38, MF);
  if (k === 'square') return R(x - s * .34, y - s * .34, s * .68, s * .68, MF);
  if (k === 'tri') return Pg([[x, y - s * .4], [x + s * .4, y + s * .32], [x - s * .4, y + s * .32]], MF);
  if (k === 'star'){ var p = []; for (var i = 0; i < 10; i++) p.push(polar(x, y + s * .04, i % 2 ? s * .18 : s * .42, i * 36)); return Pg(p, MF); }
  // heart
  return Pa('M' + f1(x) + ',' + f1(y + s * .36) + ' L' + f1(x - s * .38) + ',' + f1(y - s * .02) + ' A' + f1(s * .19) + ',' + f1(s * .19) + ' 0 0 1 ' + f1(x) + ',' + f1(y - s * .24) + ' A' + f1(s * .19) + ',' + f1(s * .19) + ' 0 0 1 ' + f1(x + s * .38) + ',' + f1(y - s * .02) + ' Z', MF);
}
function objsSvg(k, n){ var rows = Math.ceil(n / 5) || 1, b = '';
  for (var i = 0; i < n; i++) b += icon(k, 20 + (i % 5) * 32, 20 + Math.floor(i / 5) * 32, 28);
  return SV(170, rows * 32 + 8, b); }
var KINDS = [['별','star'], ['하트','heart'], ['공','circle'], ['상자','square'], ['세모','tri']];

// 10개씩 묶음(막대)과 낱개
function tensSvg(t, o){ var b = '', x = 6;
  for (var i = 0; i < t; i++){ b += R(x, 6, 12, 80, MF); for (var j = 1; j < 10; j++) b += Ln(x, 6 + j * 8, x + 12, 6 + j * 8, 1); x += 17; }
  x += 6; for (var k = 0; k < o; k++) b += R(x + (k % 2) * 13, 6 + Math.floor(k / 2) * 13, 10, 10, MF);
  return SV(Math.max(x + 30, 60), 92, b); }

// 시계
function clockSvg(h, m, s){ var b = Ci(60, 60, 54, '#fff', 2.5), i;
  for (i = 0; i < 60; i++){ var a = polar(60, 60, 54, i * 6), c = polar(60, 60, i % 5 ? 50 : 46, i * 6); b += Ln(a[0], a[1], c[0], c[1], i % 5 ? .8 : 1.8); }
  for (i = 1; i <= 12; i++){ var p = polar(60, 60, 38, i * 30); b += T(p[0], p[1] + 4, i, 11); }
  var hh = polar(60, 60, 26, ((h % 12) + m / 60) * 30), mm = polar(60, 60, 40, m * 6);
  b += Ln(60, 60, hh[0], hh[1], 4.5) + Ln(60, 60, mm[0], mm[1], 2.5);
  if (s != null){ var ss = polar(60, 60, 47, s * 6); b += Ln(60, 60, ss[0], ss[1], 1, '3 2'); }
  return SV(120, 120, b + Dot(60, 60, 3.5)); }

// 자 (단위: mm). cmOnly 면 cm 눈금만
function rulerSvg(start, len, cmOnly){ var maxcm = Math.max(6, Math.ceil((start + len) / 10) + 1), k = 220 / (maxcm * 10), x0 = 12, b = '';
  b += R(x0 + start * k, 8, len * k, 14, MF, 1.5);
  b += R(x0 - 6, 30, maxcm * 10 * k + 12, 34, '#fff', 1.5);
  for (var i = 0; i <= maxcm * 10; i++){ var x = x0 + i * k;
    if (i % 10 === 0){ b += Ln(x, 30, x, 44, 1.4); b += T(x, 58, i / 10, 9); }
    else if (!cmOnly) b += Ln(x, 30, x, i % 5 ? 35 : 39, .7);
  }
  return SV(250, 68, b); }

// 막대그래프 (세로)
function barSvg(labels, vals, step, unit){ var n = labels.length, lines = 10, top = 10, h = 120, gw = 44, x0 = 34, b = '', i;
  for (i = 0; i <= lines; i++){ var y = top + h - i * h / lines; b += Ln(x0, y, x0 + n * gw, y, i % 5 ? .5 : 1, i % 5 ? '2 2' : ''); if (i % 5 === 0) b += T(x0 - 4, y + 4, i * step, 9, 'end'); }
  for (i = 0; i < n; i++){ var bh = vals[i] / step * h / lines; b += R(x0 + i * gw + 10, top + h - bh, gw - 20, bh, MF); b += T(x0 + i * gw + gw / 2, top + h + 14, labels[i], 10); }
  b += Ln(x0, top, x0, top + h, 1.4) + T(4, top + 4, '(' + unit + ')', 8, 'start');
  return SV(x0 + n * gw + 8, top + h + 20, b); }

// 꺾은선그래프
function lineSvg(labels, vals, base, step, unit){ var n = labels.length, lines = 8, top = 12, h = 112, gw = 36, x0 = 36, b = '', i, pts = [];
  for (i = 0; i <= lines; i++){ var y = top + h - i * h / lines; b += Ln(x0, y, x0 + n * gw, y, i % 2 ? .5 : .9, i % 2 ? '2 2' : ''); if (i % 2 === 0) b += T(x0 - 4, y + 4, nf(base + i * step), 9, 'end'); }
  for (i = 0; i < n; i++){ var px = x0 + i * gw + gw / 2, py = top + h - (vals[i] - base) / step * h / lines; pts.push([px, py]); b += T(px, top + h + 14, labels[i], 9); }
  b += Pa('M' + pts.map(function(p){ return f1(p[0]) + ',' + f1(p[1]); }).join(' L'), 'none', 2);
  pts.forEach(function(p){ b += Dot(p[0], p[1], 3); });
  b += Ln(x0, top, x0, top + h, 1.4) + T(4, top - 2, '(' + unit + ')', 8, 'start');
  return SV(x0 + n * gw + 8, top + h + 20, b); }

// 그림그래프: 큰 동그라미 = big, 작은 동그라미 = 1칸
function pictoSvg(labels, vals, big, small, unit){ var b = '', y = 8, i, w = 230;
  for (i = 0; i < labels.length; i++){ var nb = Math.floor(vals[i] / big), ns = (vals[i] % big) / small, x = 62;
    b += R(4, y, w - 8, 26, 'none', 1) + T(32, y + 17, labels[i], 10) + Ln(60, y, 60, y + 26, 1);
    for (var j = 0; j < nb; j++){ b += Ci(x + 9, y + 13, 9, MF); x += 21; }
    for (var k = 0; k < ns; k++){ b += Ci(x + 5, y + 13, 5, MF); x += 13; }
    y += 26; }
  b += Ci(70, y + 14, 8, MF) + T(82, y + 18, big + unit, 10, 'start') + Ci(140, y + 14, 5, MF) + T(150, y + 18, small + unit, 10, 'start');
  return SV(w, y + 26, b); }

// ○ 그래프 (2학년)
function oGraphSvg(labels, vals){ var n = labels.length, rows = Math.max.apply(null, vals.concat([5])), cw = 40, ch = 18, x0 = 6, b = '', i, j;
  for (i = 0; i < n; i++){ for (j = 0; j < rows; j++){ b += R(x0 + i * cw, 6 + (rows - 1 - j) * ch, cw, ch, 'none', .8); if (j < vals[i]) b += Ci(x0 + i * cw + cw / 2, 6 + (rows - 1 - j) * ch + ch / 2, 6); }
    b += R(x0 + i * cw, 6 + rows * ch, cw, 20, LF, .8) + T(x0 + i * cw + cw / 2, 6 + rows * ch + 14, labels[i], 10); }
  return SV(x0 * 2 + n * cw, rows * ch + 32, b); }

// 표
function tableSvg(head, labels, vals, total){ var n = labels.length + (total != null ? 1 : 0), cw = 42, x0 = 50, b = '', i;
  b += R(2, 2, x0 - 2, 22, LF, 1) + T(x0 / 2 + 1, 17, head, 9) + R(2, 24, x0 - 2, 22, 'none', 1) + T(x0 / 2 + 1, 39, '수(명)', 9);
  for (i = 0; i < n; i++){ var lab = i < labels.length ? labels[i] : '합계', v = i < labels.length ? vals[i] : total;
    b += R(x0 + i * cw, 2, cw, 22, LF, 1) + T(x0 + i * cw + cw / 2, 17, lab, 10) + R(x0 + i * cw, 24, cw, 22, 'none', 1) + T(x0 + i * cw + cw / 2, 39, v, 11); }
  return SV(x0 + n * cw + 4, 50, b); }

// 분수 막대 · 원
function fracBarSvg(n, d){ var b = '', w = 200 / d; for (var i = 0; i < d; i++) b += R(5 + i * w, 6, w, 34, i < n ? DF : '#fff', 1.5); return SV(210, 46, b); }
function pieSvg(n, d){ var b = '', cx = 50, cy = 50, rr = 44;
  if (d === 1) return SV(100, 100, Ci(cx, cy, rr, n ? DF : '#fff'));
  for (var i = 0; i < d; i++){ var a = polar(cx, cy, rr, 360 * i / d), c = polar(cx, cy, rr, 360 * (i + 1) / d);
    b += Pa('M' + cx + ',' + cy + ' L' + f1(a[0]) + ',' + f1(a[1]) + ' A' + rr + ',' + rr + ' 0 0 1 ' + f1(c[0]) + ',' + f1(c[1]) + ' Z', i < n ? DF : '#fff'); }
  return SV(100, 100, b); }

// 각 (꼭짓점 아래 가운데)
function angleSvg(deg){ var cx = 100, cy = 100, b = '', p = polar(cx, cy, 85, 90 - deg);
  b += Ln(cx, cy, cx + 90, cy, 2) + Ln(cx, cy, p[0], p[1], 2);
  var a1 = polar(cx, cy, 20, 90), a2 = polar(cx, cy, 20, 90 - deg);
  b += Pa('M' + f1(a1[0]) + ',' + f1(a1[1]) + ' A20,20 0 ' + (deg > 180 ? 1 : 0) + ' 0 ' + f1(a2[0]) + ',' + f1(a2[1]), 'none', 1.2);
  return SV(200, 108, b + Dot(cx, cy, 2.5)); }

// 입체 모양 (1학년)
function box3(x, y, s){ var d = s * .35; return Pg([[x, y + d], [x + s, y + d], [x + s, y + d + s * .8], [x, y + d + s * .8]], LF) + Pg([[x, y + d], [x + d, y], [x + s + d, y], [x + s, y + d]], MF) + Pg([[x + s, y + d], [x + s + d, y], [x + s + d, y + s * .8], [x + s, y + d + s * .8]], DF); }
function cyl3(x, y, s){ var rx = s * .4, ry = s * .14, cx = x + rx, h = s * .9;
  return Pa('M' + f1(x) + ',' + f1(y + ry) + ' L' + f1(x) + ',' + f1(y + ry + h) + ' A' + f1(rx) + ',' + f1(ry) + ' 0 0 0 ' + f1(x + 2 * rx) + ',' + f1(y + ry + h) + ' L' + f1(x + 2 * rx) + ',' + f1(y + ry), LF) +
    '<ellipse cx="' + f1(cx) + '" cy="' + f1(y + ry) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="' + MF + '" stroke="' + S + '" stroke-width="1.5"/>'; }
function ball3(x, y, s){ var rr = s * .45; return Ci(x + rr, y + rr, rr, LF) + Pa('M' + f1(x + rr * .45) + ',' + f1(y + rr * .7) + ' A' + f1(rr * .7) + ',' + f1(rr * .7) + ' 0 0 1 ' + f1(x + rr * 1.1) + ',' + f1(y + rr * .3), 'none', 1); }
var SOLID = { box: box3, cyl: cyl3, ball: ball3 };

// 평면 모양 아무거나 (2학년 도형)
function shape2(kind, r, x, y, s){ // kind: tri, quad, circle
  if (kind === 'circle') return Ci(x + s / 2, y + s / 2, s * .45, MF);
  if (kind === 'tri') return Pg([[x + ri(r, 0, 10) / 10 * s, y + s * (.05 + ri(r, 0, 2) / 20)], [x + s, y + s * (.8 + ri(r, 0, 2) / 10)], [x, y + s * (.85 + ri(r, 0, 1) / 10)]], MF);
  return Pg([[x + ri(r, 0, 3) / 20 * s, y + ri(r, 0, 3) / 20 * s], [x + s * (.8 + ri(r, 0, 4) / 20), y + ri(r, 0, 2) / 20 * s], [x + s, y + s * (.85 + ri(r, 0, 3) / 20)], [x + ri(r, 0, 2) / 20 * s, y + s]], MF);
}

// 정다각형 · 직사각형 · 평행사변형 등 (치수 글자 붙이기)
function rectSvg(w, h, lw, lh){ var k = Math.min(150 / w, 80 / h), W = w * k, H = h * k, b = R(30, 10, W, H, LF, 2);
  b += T(30 + W / 2, 10 + H + 16, lw, 11) + T(26, 10 + H / 2 + 4, lh, 11, 'end');
  return SV(W + 60, H + 30, b); }
function regSvg(n, lab){ var p = regPts(70, 62, 52, n, 180 / n), b = Pg(p, LF, 2), m = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
  var o = polar(m[0], m[1], 12, Math.atan2(m[0] - 70, -(m[1] - 62)) * 180 / Math.PI);
  return SV(140, 124, b + T(o[0], o[1] + 4, lab, 11)); }


/* =================== 1학년 =================== */
var SH3 = { box: ['주사위','지우개 상자','휴지 상자','선물 상자','냉장고','책','벽돌','과자 상자'],
  cyl: ['음료수 캔','풀','휴지심','북','통조림','양초','물통','두루마리 휴지'],
  ball: ['축구공','구슬','수박','오렌지','지구본','농구공','방울','볼링공'] };
var SH3N = { box: '상자 모양', cyl: '둥근 기둥 모양', ball: '공 모양' };
var SH3P = [['잘 굴러가고 쌓을 수 없는 모양은?', 'ball'], ['평평한 부분과 둥근 부분이 다 있는 모양은?', 'cyl'],
  ['뾰족한 부분이 있는 모양은?', 'box'], ['어느 쪽으로도 잘 굴러가는 모양은?', 'ball'], ['눕히면 굴러가고 세우면 쌓을 수 있는 모양은?', 'cyl'],
  ['평평한 부분만 있는 모양은?', 'box'], ['평평한 부분이 없는 모양은?', 'ball'], ['잘 쌓을 수 있고 굴러가지 않는 모양은?', 'box']];
var SH2 = { '네모 모양': ['공책','액자','칠판','창문','스마트폰','편지 봉투','달력','텔레비전'],
  '세모 모양': ['삼각김밥','양보 표지판','옷걸이','트라이앵글','삼각자','샌드위치 한 조각','텐트 입구','수박 한 조각'],
  '동그라미 모양': ['동전','단추','접시','둥근 시계','바퀴','훌라후프','탬버린','도넛'] };
var SH2P = [['뾰족한 곳이 3군데인 모양은?', '세모 모양'], ['뾰족한 곳이 없는 모양은?', '동그라미 모양'], ['뾰족한 곳이 4군데인 모양은?', '네모 모양'],
  ['곧은 선이 없고 둥근 모양은?', '동그라미 모양'], ['곧은 선 3개로 둘러싸인 모양은?', '세모 모양'], ['곧은 선 4개로 둘러싸인 모양은?', '네모 모양'],
  ['굴리면 잘 굴러가는 모양은?', '동그라미 모양']];
var SH2K = { '네모 모양': 'square', '세모 모양': 'tri', '동그라미 모양': 'circle' };

function mixSvg(r, kinds, counts, draw){ // 여러 모양 섞어 그리기
  var list = []; kinds.forEach(function(k, i){ for (var j = 0; j < counts[i]; j++) list.push(k); }); list = sh(r, list);
  var b = ''; list.forEach(function(k, i){ b += draw(k, 8 + (i % 5) * 40, 6 + Math.floor(i / 5) * 42); });
  return SV(208, Math.ceil(list.length / 5) * 42 + 8, b);
}

var G1 = [
{ id:'g1-num9', code:'[2수01-01]', area:'num', title:'9까지의 수', desc:'하나씩 세어 보고, 하나 더 큰 수 · 하나 더 작은 수를 알아요.',
  gen:function(L, r){
    if (L === 1) return many(r, [
      function(){ var k = pk(r, KINDS), n = ri(r, 1, 5); return N(jo(k[0], '은', '는') + ' 모두 몇 개일까요?', n, { svg: objsSvg(k[1], n), say: jo(k[0], '은', '는') + ' 모두 몇 개일까요?' }); },
      function(){ var n = ri(r, 1, 8); return NS(n + ' 다음 수는?', n + 1); },
      function(){ var n = ri(r, 2, 9); return NS(n + ' 바로 앞의 수는?', n - 1); }]);
    if (L === 2) return many(r, [
      function(){ var k = pk(r, KINDS), n = ri(r, 5, 9); return N(jo(k[0], '은', '는') + ' 모두 몇 개일까요?', n, { svg: objsSvg(k[1], n), say: jo(k[0], '은', '는') + ' 모두 몇 개일까요?' }); },
      function(){ var n = ri(r, 1, 8); return NS(jo(String(n), '보다', '보다') + ' 1 큰 수는?', n + 1); },
      function(){ var n = ri(r, 1, 9); return NS(n + '보다 1 작은 수는?', n - 1, { hint: '1보다 1 작은 수는 0이에요' }); }]);
    return many(r, [
      function(){ var a = ri(r, 0, 7); return NS(jo(a, '과', '와') + ' ' + (a + 2) + ' 사이의 수는?', a + 1); },
      function(){ var n = ri(r, 0, 7); return NS(n + '보다 2 큰 수는?', n + 2); },
      function(){ var n = ri(r, 2, 9); return NS(n + '보다 2 작은 수는?', n - 2); }]);
  } },

{ id:'g1-cmp9', code:'[2수01-03]', area:'num', title:'9까지 수의 크기 비교', desc:'어느 수가 더 큰지, 더 작은지 알아요.',
  gen:function(L, r){
    if (L === 1){ var a = ri(r, 1, 9), b = ri(r, 1, 9); return CMP(r, a + ' ○ ' + b, a, b, { hint: '큰 수 쪽으로 입이 벌어져요', say: jo(a, '과', '와') + ' ' + b + ' 중 어느 쪽이 클까요?' }); }
    if (L === 2){ var x = ri(r, 0, 9), y; do { y = ri(r, 0, 9); } while (y === x); var big = r() < .5;
      return CH(r, jo(x, '과', '와') + ' ' + y + ' 중 더 ' + (big ? '큰' : '작은') + ' 수는?', big ? Math.max(x, y) : Math.min(x, y), [x, y], { say: jo(x, '과', '와') + ' ' + y + ' 중 더 ' + (big ? '큰' : '작은') + ' 수는?' }, true); }
    var p = sh(r, [0,1,2,3,4,5,6,7,8,9]).slice(0, 3), sm = r() < .5;
    return CH(r, p.join(', ') + ' 중 가장 ' + (sm ? '작은' : '큰') + ' 수는?', sm ? Math.min.apply(null, p) : Math.max.apply(null, p), p, null, true);
  } },

{ id:'g1-solid', code:'[2수03-01]', area:'geo', title:'여러 가지 모양 (상자 · 둥근 기둥 · 공)', desc:'생활 속 물건이 어떤 모양인지 찾아요.',
  gen:function(L, r){
    var names = [SH3N.box, SH3N.cyl, SH3N.ball];
    function obj(withSvg){ var k = pk(r, ['box', 'cyl', 'ball']), o = pk(r, SH3[k]);
      return CH(r, jo(o, '은', '는') + ' 어떤 모양일까요?', SH3N[k], names, withSvg ? { svg: SV(80, 70, SOLID[k](10, 8, 52)) } : null, true); }
    if (L === 1) return obj(true);
    if (L === 2) return r() < .5 ? obj(false) : (function(){ var p = pk(r, SH3P); return CH(r, p[0], SH3N[p[1]], names, null, true); })();
    return many(r, [
      function(){ var c = [ri(r, 1, 4), ri(r, 1, 4), ri(r, 1, 4)], ks = ['box', 'cyl', 'ball'], i = ri(r, 0, 2);
        return N(jo(SH3N[ks[i]], '은', '는') + ' 몇 개일까요?', c[i], { svg: mixSvg(r, ks, c, function(k, x, y){ return SOLID[k](x, y, 30); }) }); },
      function(){ var ks = ['box', 'cyl', 'ball'], c = sh(r, [1, 2, 4]).map(function(v){ return v + ri(r, 0, 1); }), i = ri(r, 0, 2), j = (i + ri(r, 1, 2)) % 3;
        if (c[i] < c[j]){ var t = i; i = j; j = t; } if (c[i] === c[j]) c[i]++;
        return N(SH3N[ks[i]] + '은 ' + SH3N[ks[j]] + '보다 몇 개 더 많을까요?', c[i] - c[j], { svg: mixSvg(r, ks, c, function(k, x, y){ return SOLID[k](x, y, 30); }) }); },
      function(){ var p = pk(r, SH3P); return CH(r, p[0], SH3N[p[1]], names, null, true); }]);
  } },

{ id:'g1-split', code:'[2수01-04]', area:'num', title:'가르기와 모으기', desc:'수를 두 수로 가르고, 두 수를 모아요.',
  gen:function(L, r){
    var t = L === 1 ? ri(r, 2, 5) : (L === 2 ? ri(r, 6, 9) : ri(r, 7, 10)), a = ri(r, 1, t - 1), b = t - a;
    if (L === 3 && r() < .5) return NS('□와 ' + jo(b, '을', '를') + ' 모으면 ' + t, a, { q: '□와 ' + jo(b, '을', '를') + ' 모으면 ' + t, say: '몇과 ' + jo(K(b), '을', '를') + ' 모으면 ' + jo(K(t), '이', '가') + ' 될까요?' });
    if (r() < .5) return N(jo(t, '은', '는') + ' ' + jo(a, '과', '와') + ' □', b, { say: jo(K(t), '은', '는') + ' ' + jo(K(a), '과', '와') + ' 몇으로 가를 수 있을까요?', hint: '손가락으로 세어 봐요' });
    return N(jo(a, '과', '와') + ' ' + jo(b, '을', '를') + ' 모으면?', t, { say: jo(K(a), '과', '와') + ' ' + jo(K(b), '을', '를') + ' 모으면 얼마일까요?' });
  } },

{ id:'g1-add1', code:'[2수01-06]', area:'num', title:'한 자리 수의 덧셈', desc:'합이 9까지인 덧셈을 해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 1, 5); b = ri(r, 1, 7 - a); return NS(a + ' + ' + b + ' =', a + b); }
    if (L === 2){ a = ri(r, 0, 8); b = ri(r, 0, 9 - a); if (a + b < 4){ a += 2; b += 2; } return NS(a + ' + ' + b + ' =', a + b); }
    a = ri(r, 1, 8); b = ri(r, 1, 9 - a);
    return r() < .5 ? NS('□ + ' + b + ' = ' + (a + b), a) : NS(a + ' + □ = ' + (a + b), b);
  } },

{ id:'g1-sub1', code:'[2수01-06]', area:'num', title:'한 자리 수의 뺄셈', desc:'9까지의 수에서 빼요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 2, 6); b = ri(r, 1, a - 1); return NS(a + ' - ' + b + ' =', a - b); }
    if (L === 2){ a = ri(r, 4, 9); b = ri(r, 0, a); return NS(a + ' - ' + b + ' =', a - b); }
    a = ri(r, 3, 9); b = ri(r, 1, a - 1);
    return r() < .5 ? NS(a + ' - □ = ' + (a - b), b) : NS('□ - ' + b + ' = ' + (a - b), a);
  } },

{ id:'g1-word', code:'[2수01-05]', area:'num', title:'덧셈 · 뺄셈 이야기', desc:'이야기를 듣고 더할지 뺄지 생각해요.',
  gen:function(L, r){
    var hi = L === 1 ? 9 : (L === 2 ? 9 : 18), a, b;
    var T1 = [function(a, b){ return ['사탕 ' + a + '개와 ' + b + '개를 모으면 모두 몇 개?', a + b]; },
      function(a, b){ return ['참새 ' + a + '마리에 ' + b + '마리가 더 왔어요. 모두 몇 마리?', a + b]; },
      function(a, b){ return ['빨간 공 ' + a + '개, 파란 공 ' + b + '개. 공은 모두 몇 개?', a + b]; },
      function(a, b){ return ['어항에 물고기 ' + a + '마리, ' + b + '마리를 더 넣었어요. 모두 몇 마리?', a + b]; }];
    var T2 = [function(a, b){ return ['풍선 ' + a + '개 중 ' + b + '개가 터졌어요. 남은 풍선은?', a - b]; },
      function(a, b){ return ['쿠키 ' + a + '개 중 ' + b + '개를 먹었어요. 남은 쿠키는?', a - b]; },
      function(a, b){ return ['연필 ' + a + '자루, 지우개 ' + b + '개. 연필이 몇 개 더 많아요?', a - b]; },
      function(a, b){ return ['오리 ' + a + '마리 중 ' + b + '마리가 집에 갔어요. 남은 오리는?', a - b]; }];
    if (L === 1){ a = ri(r, 1, 6); b = ri(r, 1, 9 - a); var p = pk(r, T1)(a, b); return N(p[0], p[1], { say: p[0] }); }
    if (L === 2){ a = ri(r, 3, 9); b = ri(r, 1, a - 1); var q = pk(r, T2)(a, b); return N(q[0], q[1], { say: q[0] }); }
    if (r() < .5){ a = ri(r, 4, 9); b = ri(r, 10 - a, 9); var s = pk(r, T1)(a, b); return N(s[0], s[1], { say: s[0] }); }
    a = ri(r, 11, hi); b = ri(r, a - 9, 9); var u = pk(r, T2)(a, b); return N(u[0], u[1], { say: u[0] });
  } },

{ id:'g1-compare', code:'[2수03-06]', area:'geo', title:'비교하기 (길이 · 무게 · 들이 · 넓이)', desc:'더 긴 것, 더 무거운 것, 더 많이 담기는 것을 찾아요.',
  gen:function(L, r){
    var objs = ['연필','리본','줄','막대','기차','끈','빨대','뱀'];
    if (L === 1){ var o = pk(r, objs), l = sh(r, [ri(r, 60, 100), ri(r, 120, 180)]), lg = r() < .5, b = '';
      for (var i = 0; i < 2; i++) b += R(30, 10 + i * 30, l[i], 16, MF) + T(16, 23 + i * 30, GA[i], 12);
      var ans = GA[(l[0] > l[1]) === lg ? 0 : 1];
      return CH(r, '더 ' + (lg ? '긴' : '짧은') + ' ' + jo(o, '은', '는') + ' 어느 것일까요?', ans, ['가', '나'], { svg: SV(220, 70, b), say: '더 ' + (lg ? '긴' : '짧은') + ' ' + jo(o, '은', '는') + ' 어느 것일까요?' }, true); }
    if (L === 2){ var bld = pk(r, ['건물','나무','탑','기둥','꽃']), h = sh(r, [40, 65, 90]), tall = r() < .5, c = '';
      for (var j = 0; j < 3; j++) c += R(25 + j * 55, 100 - h[j], 30, h[j], MF) + T(40 + j * 55, 116, GA[j], 12);
      var bi = h.indexOf(tall ? 90 : 40);
      return CH(r, '가장 ' + (tall ? '높은' : '낮은') + ' ' + jo(bld, '은', '는') + ' 어느 것일까요?', GA[bi], ['가', '나', '다'], { svg: SV(190, 122, c) }, true); }
    return many(r, [
      function(){ var lv = sh(r, [20, 35, 50]), more = r() < .5, d = '', drink = pk(r, ['물','주스','우유','보리차']);
        for (var j = 0; j < 3; j++) d += R(20 + j * 55, 70 - lv[j], 34, lv[j], MF, 0) + Pa('M' + (20 + j * 55) + ',10 L' + (20 + j * 55) + ',70 L' + (54 + j * 55) + ',70 L' + (54 + j * 55) + ',10', 'none', 2) + T(37 + j * 55, 86, GA[j], 12);
        var ix = lv.indexOf(more ? 50 : 20);
        return CH(r, '똑같은 컵이에요. ' + jo(drink, '이', '가') + ' 가장 ' + (more ? '많은' : '적은') + ' 컵은?', GA[ix], ['가', '나', '다'], { svg: SV(190, 92, d) }, true); },
      function(){ var W = ['생쥐','토끼','강아지','곰','코끼리'], an = sh(r, W).slice(0, 2), heavyLeft = W.indexOf(an[0]) > W.indexOf(an[1]), ask = r() < .5, e = '';
        var yl = heavyLeft ? 60 : 30, yr = heavyLeft ? 30 : 60;
        e += Pg([[100, 62], [90, 80], [110, 80]], MF) + Ln(30, yl, 170, yr, 3) + R(15, yl - 22, 30, 20, LF) + T(30, yl - 8, '가', 11) + R(155, yr - 22, 30, 20, LF) + T(170, yr - 8, '나', 11);
        var heavyName = heavyLeft ? an[0] : an[1], ansName = ask ? heavyName : (heavyLeft ? an[1] : an[0]);
        return CH(r, '가에는 ' + an[0] + ', 나에는 ' + an[1] + '. 더 ' + (ask ? '무거운' : '가벼운') + ' 쪽은?', ansName, an, { svg: SV(200, 86, e), hint: '무거운 쪽이 아래로 내려가요' }, true); },
      function(){ var th = pk(r, ['손수건','색종이','공책','달력','방석','스케치북']), sz = sh(r, [30, 44, 58]), wide = r() < .5, f = '';
        for (var j = 0; j < 3; j++) f += R(10 + j * 64, 70 - sz[j], sz[j], sz[j], LF) + T(10 + j * 64 + sz[j] / 2, 86, GA[j], 12);
        var ix = sz.indexOf(wide ? 58 : 30);
        return CH(r, '가장 ' + (wide ? '넓은' : '좁은') + ' ' + jo(th, '은', '는') + ' 어느 것일까요?', GA[ix], ['가', '나', '다'], { svg: SV(210, 92, f) }, true); }]);
  } },

{ id:'g1-num50', code:'[2수01-01]', area:'num', title:'50까지의 수', desc:'10개씩 묶음과 낱개로 수를 알아요.',
  gen:function(L, r){
    var t = ri(r, 1, 4), o = ri(r, 0, 9), n = t * 10 + o;
    if (L === 1) return r() < .5 ? N('10개씩 묶음 ' + t + '개와 낱개 ' + o + '개는?', n, { say: '십 개씩 묶음 ' + K(t) + '개와 낱개 ' + K(o) + '개는 얼마일까요?' })
      : N(pk(r, ['구슬','단추','사탕','클립','콩','수수깡','색연필'].map(function(x){ return jo(x, '은', '는'); })) + ' 모두 몇 개일까요?', n, { svg: tensSvg(t, o), hint: '10개씩 묶음을 먼저 세어요' });
    if (L === 2) return r() < .5 ? N(jo(n, '은', '는') + ' 10개씩 묶음 □개와 낱개 ' + o + '개', t, { say: jo(K(n), '은', '는') + ' 십 개씩 묶음 몇 개와 낱개 ' + K(o) + '개일까요?' })
      : N(jo(n, '은', '는') + ' 10개씩 묶음 ' + t + '개와 낱개 □개', o, { say: jo(K(n), '은', '는') + ' 십 개씩 묶음 ' + K(t) + '개와 낱개 몇 개일까요?' });
    return many(r, [function(){ var m = ri(r, 10, 49); return NS(m + ' 다음 수는?', m + 1); },
      function(){ var m = ri(r, 11, 50); return NS(m + ' 바로 앞의 수는?', m - 1); },
      function(){ var m = ri(r, 10, 48); return NS(jo(m, '과', '와') + ' ' + (m + 2) + ' 사이의 수는?', m + 1); },
      function(){ var tt = ri(r, 1, 3), oo = ri(r, 10, 15); return N('10개씩 묶음 ' + tt + '개와 낱개 ' + oo + '개는?', tt * 10 + oo, { hint: '낱개 10개는 10개씩 묶음 1개예요' }); }]);
  } },

{ id:'g1-num100', code:'[2수01-01]', area:'num', title:'100까지의 수', desc:'몇십, 몇십몇을 읽고 세어요. 짝수와 홀수도 알아요.',
  gen:function(L, r){
    var t = ri(r, 5, 9), o = ri(r, 0, 9), n = t * 10 + o;
    if (L === 1) return many(r, [function(){ return N('10개씩 묶음 ' + t + '개는?', t * 10, { say: '십 개씩 묶음 ' + K(t) + '개는 얼마일까요?' }); },
      function(){ return N('10개씩 묶음 ' + t + '개와 낱개 ' + o + '개는?', n, { say: '십 개씩 묶음 ' + K(t) + '개와 낱개 ' + K(o) + '개는?' }); }]);
    if (L === 2) return many(r, [function(){ var m = ri(r, 50, 98); return NS(m + ' 다음 수는?', m + 1); },
      function(){ var m = ri(r, 51, 100); return NS(m + ' 바로 앞의 수는?', m - 1); },
      function(){ return N(jo(n, '은', '는') + ' 10개씩 묶음 □개와 낱개 ' + o + '개', t, { say: jo(K(n), '은', '는') + ' 십 개씩 묶음 몇 개와 낱개 ' + K(o) + '개일까요?' }); },
      function(){ return NS('99보다 1 큰 수는?', 100); }]);
    var m = ri(r, 2, 40);
    return many(r, [function(){ return CH(r, jo(m, '은', '는') + ' 짝수일까요, 홀수일까요?', m % 2 ? '홀수' : '짝수', ['짝수', '홀수'], { say: jo(K(m), '은', '는') + ' 짝수일까요, 홀수일까요?', hint: '둘씩 짝을 지어 남는 게 있으면 홀수' }, true); },
      function(){ var k = ri(r, 5, 9); return N('10개씩 묶음 ' + k + '개와 낱개 ' + (10 + ri(r, 0, 5)) + '개는?', 0, {}); }].slice(0, 1).concat([
      function(){ var k = ri(r, 5, 8), oo = ri(r, 10, 19); return N('10개씩 묶음 ' + k + '개와 낱개 ' + oo + '개는?', k * 10 + oo, { hint: '낱개 10개는 10개씩 묶음 1개' }); },
      function(){ var mm = ri(r, 50, 97); return NS(mm + '부터 1씩 세면 ' + mm + ', ' + (mm + 1) + ', □', mm + 2); }]));
  } },

{ id:'g1-cmp100', code:'[2수01-03]', area:'num', title:'100까지 수의 크기 비교', desc:'10개씩 묶음부터 비교해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 1, 9) * 10 + ri(r, 0, 9); do { b = ri(r, 1, 9) * 10 + ri(r, 0, 9); } while (Math.floor(b / 10) === Math.floor(a / 10)); return CMP(r, a + ' ○ ' + b, a, b, { say: jo(K(a), '과', '와') + ' ' + K(b) + ' 중 어느 쪽이 클까요?' }); }
    if (L === 2){ var t = ri(r, 1, 9); a = t * 10 + ri(r, 0, 9); b = t * 10 + ri(r, 0, 9); return CMP(r, a + ' ○ ' + b, a, b, { hint: '10개씩 묶음이 같으면 낱개를 비교해요', say: jo(K(a), '과', '와') + ' ' + K(b) + ' 중 어느 쪽이 클까요?' }); }
    var p = []; while (p.length < 3){ var v = ri(r, 30, 99); if (p.indexOf(v) < 0) p.push(v); } var sm = r() < .5;
    return CH(r, p.join(', ') + ' 중 가장 ' + (sm ? '작은' : '큰') + ' 수는?', sm ? Math.min.apply(null, p) : Math.max.apply(null, p), p, null, true);
  } },

{ id:'g1-shape2', code:'[2수03-03]', area:'geo', title:'여러 가지 모양 (네모 · 세모 · 동그라미)', desc:'물건에서 네모, 세모, 동그라미 모양을 찾아요.',
  gen:function(L, r){
    var names = ['네모 모양', '세모 모양', '동그라미 모양'];
    function obj(){ var k = pk(r, names), o = pk(r, SH2[k]); return CH(r, jo(o, '은', '는') + ' 어떤 모양일까요?', k, names, L === 1 ? { svg: SV(60, 50, icon(SH2K[k], 30, 25, 44)) } : null, true); }
    if (L === 1) return obj();
    if (L === 2) return r() < .5 ? obj() : (function(){ var p = pk(r, SH2P); return CH(r, p[0], p[1], names, null, true); })();
    return many(r, [function(){ var c = [ri(r, 1, 5), ri(r, 1, 5), ri(r, 1, 5)], ks = ['square', 'tri', 'circle'], i = ri(r, 0, 2);
        return N(jo(names[i], '은', '는') + ' 몇 개일까요?', c[i], { svg: mixSvg(r, ks, c, function(k, x, y){ return icon(k, x + 16, y + 18, 32); }) }); },
      function(){ var p = pk(r, SH2P); return CH(r, p[0], p[1], names, null, true); },
      function(){ var c = ri(r, 2, 6), d = ri(r, 1, c - 1), t = c + d; return N('세모 ' + c + '개와 네모 ' + d + '개가 있어요. 모두 몇 개?', t); }]);
  } },

{ id:'g1-clock', code:'[2수03-07]', area:'geo', title:'몇 시, 몇 시 30분', desc:'시계를 보고 시각을 읽어요. 5:30 처럼 써요.',
  gen:function(L, r){
    var h = ri(r, 1, 12), m = L === 1 ? 0 : (L === 2 ? 30 : pk(r, [0, 30])), who = pk(r, NAMES), act = actAt(r, h);
    var o = { svg: clockSvg(h, m), hint: '짧은바늘은 시, 긴바늘은 분. 5시 30분은 5:30', alt: m ? [] : [String(h), h + ':0'] };
    if (L === 3 && r() < .4){ var hh = ri(r, 1, 12), half = r() < .5;
      return N('짧은바늘이 ' + (half ? jo(hh, '과', '와') + ' ' + (hh % 12 + 1) + ' 사이' : hh) + ', 긴바늘이 ' + (half ? 6 : 12) + '이면?', hm(hh, half ? 30 : 0), { alt: half ? [] : [String(hh)], hint: '5시 30분은 5:30 처럼 써요' }); }
    o.say = jo(who, '이', '가') + ' ' + act + ' 시각은 몇 시일까요?';
    return N(jo(who, '이', '가') + ' ' + act + ' 시각은?', hm(h, m), o);
  } },

{ id:'g1-make10', code:'[2수01-06]', area:'num', title:'10 만들기 · 10에서 빼기', desc:'더해서 10이 되는 두 수를 찾아요.',
  gen:function(L, r){
    var a = ri(r, 1, 9);
    if (L === 1) return r() < .5 ? NS(a + ' + □ = 10', 10 - a, { hint: '손가락 10개를 떠올려요' }) : NS('□ + ' + a + ' = 10', 10 - a);
    if (L === 2) return r() < .5 ? NS('10 - ' + a + ' =', 10 - a) : NS(a + ' + ' + (10 - a) + ' =', 10);
    return many(r, [function(){ return NS('10 - □ = ' + (10 - a), a); }, function(){ return NS('□ - ' + a + ' = ' + (10 - a), 10); },
      function(){ var b = ri(r, 1, 9); return NS(a + ' + ' + (10 - a) + ' + ' + b + ' =', 10 + b, { hint: '10이 되는 두 수를 먼저 더해요' }); }]);
  } },

{ id:'g1-three', code:'[2수01-08]', area:'num', title:'세 수의 덧셈과 뺄셈', desc:'앞에서부터 차례로 계산해요.',
  gen:function(L, r){
    var a, b, c;
    if (L === 1){ a = ri(r, 1, 4); b = ri(r, 1, 3); c = ri(r, 1, 9 - a - b); return NS(a + ' + ' + b + ' + ' + c + ' =', a + b + c); }
    if (L === 2){ if (r() < .5){ a = ri(r, 1, 9); b = 10 - a; c = ri(r, 1, 9); var p = sh(r, [[a, b, c], [c, a, b]])[0]; return NS(p.join(' + ') + ' =', a + b + c, { hint: '합이 10이 되는 두 수부터' }); }
      a = ri(r, 5, 9); b = ri(r, 1, a - 2); c = ri(r, 1, a - b); return NS(a + ' - ' + b + ' - ' + c + ' =', a - b - c); }
    a = ri(r, 3, 9); b = ri(r, 1, a); c = ri(r, 1, 9);
    return r() < .5 ? NS(a + ' - ' + b + ' + ' + c + ' =', a - b + c) : (function(){ var x = ri(r, 2, 8), y = ri(r, 1, 9 - x), z = ri(r, 1, x + y); return NS(x + ' + ' + y + ' - ' + z + ' =', x + y - z); })();
  } },

{ id:'g1-carry', code:'[2수01-06]', area:'num', title:'받아올림 · 받아내림 (한 자리 수)', desc:'8 + 5, 13 - 5 처럼 10을 넘거나 10에서 빼요.',
  gen:function(L, r){
    var a = ri(r, 2, 9), b = ri(r, 11 - a, 9), s = a + b;
    if (L === 1) return NS(a + ' + ' + b + ' =', s, { hint: '10을 먼저 만들어요' });
    if (L === 2) return NS(s + ' - ' + b + ' =', a, { hint: '10에서 먼저 빼 봐요' });
    return many(r, [function(){ return NS(a + ' + □ = ' + s, b); }, function(){ return NS(s + ' - □ = ' + a, b); },
      function(){ return NS('□ - ' + b + ' = ' + a, s); }, function(){ return NS('□ + ' + b + ' = ' + s, a); }]);
  } },

{ id:'g1-add2', code:'[2수01-06]', area:'num', title:'받아올림 없는 두 자리 수 덧셈', desc:'일의 자리끼리, 십의 자리끼리 더해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ if (r() < .5){ a = ri(r, 1, 8) * 10; b = ri(r, 1, 9); } else { a = ri(r, 1, 5) * 10; b = ri(r, 1, 9 - a / 10) * 10; } return NS(a + ' + ' + b + ' =', a + b); }
    if (L === 2){ var o = ri(r, 0, 8); a = ri(r, 1, 9) * 10 + o; b = ri(r, 1, 9 - o); return NS(a + ' + ' + b + ' =', a + b); }
    var o1 = ri(r, 0, 8), o2 = ri(r, 1, 9 - o1), t1 = ri(r, 1, 7), t2 = ri(r, 1, 8 - t1); a = t1 * 10 + o1; b = t2 * 10 + o2;
    return NS(a + ' + ' + b + ' =', a + b, { hint: '일의 자리부터 더해요' });
  } },

{ id:'g1-sub2', code:'[2수01-06]', area:'num', title:'받아내림 없는 두 자리 수 뺄셈', desc:'일의 자리끼리, 십의 자리끼리 빼요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ if (r() < .5){ a = ri(r, 2, 9) * 10; b = ri(r, 1, a / 10 - 1) * 10; } else { var t = ri(r, 1, 9), o = ri(r, 1, 9); a = t * 10 + o; b = o; } return NS(a + ' - ' + b + ' =', a - b); }
    if (L === 2){ var o2 = ri(r, 2, 9); a = ri(r, 1, 9) * 10 + o2; b = ri(r, 1, o2 - 1); return NS(a + ' - ' + b + ' =', a - b); }
    var t1 = ri(r, 3, 9), o1 = ri(r, 2, 9); a = t1 * 10 + o1; b = ri(r, 1, t1 - 1) * 10 + ri(r, 0, o1);
    return NS(a + ' - ' + b + ' =', a - b, { hint: '일의 자리부터 빼요' });
  } },

{ id:'g1-pattern', code:'[2수02-01]', area:'rel', title:'규칙 찾기', desc:'되풀이되거나 커지는 규칙을 찾아요.',
  gen:function(L, r){
    var sy = ['●', '▲', '■', '★'];
    function shapePat(kinds){ var u = sh(r, sy).slice(0, kinds), pat = pk(r, kinds === 2 ? [[0, 1], [0, 0, 1], [0, 1, 1]] : [[0, 1, 2], [0, 1, 1, 2], [0, 0, 1, 2]]), len = ri(r, pat.length + 2, pat.length * 2 + 1), s = [];
      for (var i = 0; i < len; i++) s.push(u[pat[i % pat.length]]);
      return CH(r, s.join('') + ' 다음은?', u[pat[len % pat.length]], u, { hint: '되풀이되는 부분을 찾아요' }); }
    function numPat(st, d){ var s = [st, st + d, st + 2 * d, st + 3 * d]; return NS(s.join(', ') + ', □', st + 4 * d); }
    if (L === 1) return r() < .5 ? shapePat(2) : numPat(ri(r, 1, 10), pk(r, [1, 2]));
    if (L === 2) return r() < .5 ? shapePat(3) : (function(){ var d = pk(r, [5, 10, -1, -2]); return numPat(d < 0 ? ri(r, 12, 30) : ri(r, 1, 40), d); })();
    return many(r, [function(){ var st = ri(r, 1, 9) + ri(r, 1, 5) * 10, d = pk(r, [10, -10]); if (d < 0) st += 40; return numPat(st, d); },
      function(){ var st = ri(r, 60, 99), d = -5; return numPat(st, d); },
      function(){ var st = ri(r, 1, 30), d = pk(r, [2, 3]); var s = [st, st + d, st + 2 * d, st + 3 * d]; return NS(s.slice(0, 2).join(', ') + ', □, ' + s[3], st + 2 * d); }]);
  } }
];

/* =================== 2학년 =================== */
var LOBJ = ['연필','색연필','크레파스','지우개','클립','리본','끈','못','빨대','이쑤시개','붓','열쇠','숟가락','머리끈','막대','사인펜','풀','칫솔'];
var EST = [['연필의 길이', 15, 'cm'], ['교실 문의 높이', 2, 'm'], ['신발의 길이', 20, 'cm'], ['지우개의 길이', 5, 'cm'], ['책상의 높이', 70, 'cm'],
  ['버스의 길이', 10, 'm'], ['엄지손톱의 너비', 1, 'cm'], ['수영장의 길이', 25, 'm'], ['숟가락의 길이', 20, 'cm'], ['우산의 길이', 80, 'cm'],
  ['2층 건물의 높이', 7, 'm'], ['공책 긴 쪽의 길이', 25, 'cm'], ['클립의 길이', 3, 'cm'], ['소파의 길이', 2, 'm'], ['기린의 키', 5, 'm'], ['줄넘기 줄의 길이', 2, 'm'], ['칠판 긴 쪽의 길이', 4, 'm']];
var THEMES = [['과일', ['사과', '포도', '귤', '딸기', '배']], ['계절', ['봄', '여름', '가을', '겨울']], ['동물', ['토끼', '강아지', '고양이', '사자', '판다']],
  ['운동', ['축구', '줄넘기', '수영', '야구', '피구']], ['색깔', ['빨강', '노랑', '파랑', '초록', '보라']], ['간식', ['떡', '빵', '과자', '우유', '젤리']]];
// 계절처럼 순서가 있는 것은 섞지 않아요 (2026-12-26: 막대그래프가 봄 · 여름 · 겨울 · 가을로 나왔어요). 섞기는 그대로 불러서 다른 문제의 숫자는 바뀌지 않아요
function theme(r, n){ var t = pk(r, THEMES), it = sh(r, t[1]).slice(0, n); if (t[0] === '계절') it.sort(function(a, b){ return t[1].indexOf(a) - t[1].indexOf(b); }); return { head: t[0], items: it }; }

function placeAsk(r, n, digits){ // n 의 어떤 자리 숫자가 나타내는 값
  // 같은 숫자가 두 번 나오면(220의 2) 답이 둘이 되니, 한 번만 나오는 숫자만 물어요
  var s = String(n), ok = [];
  for (var k = 0; k < s.length; k++) if (s[k] !== '0' && s.split(s[k]).length === 2) ok.push(k);
  var i, PN = ['일', '십', '백', '천', '만'];
  if (ok.length){ i = pk(r, ok); var val = +s[i] * Math.pow(10, s.length - 1 - i);
    return N(n + '에서 숫자 ' + jo(s[i], '은', '는') + ' 얼마를 나타낼까요?', val, { hint: '어느 자리에 있는지 보세요' }); }
  do { i = ri(r, 0, s.length - 1); } while (s[i] === '0');
  var v2 = +s[i] * Math.pow(10, s.length - 1 - i);
  return N(n + '에서 ' + PN[s.length - 1 - i] + '의 자리 숫자 ' + jo(s[i], '은', '는') + ' 얼마를 나타낼까요?', v2, { hint: '자리 이름을 보세요' });
}
function digitBox(r, len){ // 4□7 < 453 에서 □에 들어갈 가장 큰 숫자
  var hi = Math.pow(10, len - 1), b = ri(r, hi, hi * 10 - 1), s = String(b), pos = ri(r, 1, len - 1), a, best = -1, txt;
  var base = s.split(''); base[pos] = '□'; var other = String(ri(r, hi, hi * 10 - 1)).split(''); other[0] = s[0];
  for (var d = 9; d >= 0; d--){ var t = base.slice(); for (var k = 0; k < len; k++) if (k !== pos) t[k] = other[k]; t[pos] = String(d); if (+t.join('') < b){ best = d; break; } }
  if (best < 0) return null;
  for (var k2 = 0; k2 < len; k2++) if (k2 !== pos) base[k2] = other[k2];
  txt = base.join('') + ' < ' + b;
  return N(txt + ' : □ 안에 들어갈 수 있는 가장 큰 숫자는?', best, { hint: '높은 자리부터 비교해요' });
}

function clsSvg(r, items){ var b = ''; items.forEach(function(it, i){ var x = 8 + (i % 6) * 34, y = 6 + Math.floor(i / 6) * 36, s = it.big ? 30 : 18, cx = x + 15, cy = y + 16, f = it.fill ? DF : '#fff';
  if (it.k === 'circle') b += Ci(cx, cy, s * .45, f); else if (it.k === 'tri') b += Pg([[cx, cy - s * .48], [cx + s * .5, cy + s * .4], [cx - s * .5, cy + s * .4]], f); else b += R(cx - s * .42, cy - s * .42, s * .84, s * .84, f); });
  return SV(214, Math.ceil(items.length / 6) * 36 + 8, b); }

function stackSvg(cols){ var b = '', k = 0, s = 28, x0 = 10, base = 6 + 3 * s; cols.forEach(function(h, c){ for (var j = 0; j < h; j++){ b += R(x0 + c * s, base - (j + 1) * s, s, s, LF, 1.5) + T(x0 + c * s + s / 2, base - j * s - 9, GA[k], 12); k++; } });
  return SV(x0 * 2 + cols.length * s, base + 6, b + Ln(4, base, x0 + cols.length * s + 6, base, 2)); }

var G2 = [
{ id:'g2-num1000', code:'[2수01-02]', area:'num', title:'세 자리 수', desc:'백, 십, 일의 자리를 알아요.',
  gen:function(L, r){
    var a = ri(r, 1, 9), b = ri(r, 0, 9), c = ri(r, 0, 9), n = a * 100 + b * 10 + c;
    if (L === 1) return r() < .3 ? N('100이 ' + a + '개인 수는?', a * 100, { say: '백이 ' + K(a) + '개인 수는?' }) : N('100이 ' + a + '개, 10이 ' + b + '개, 1이 ' + c + '개인 수는?', n, { say: '백이 ' + K(a) + '개, 십이 ' + K(b) + '개, 일이 ' + K(c) + '개인 수는?' });
    if (L === 2) return r() < .5 ? placeAsk(r, ri(r, 111, 999)) : (function(){ var m = ri(r, 100, 999), p = pk(r, [['백', 0], ['십', 1], ['일', 2]]); return N(m + '에서 ' + p[0] + '의 자리 숫자는?', String(m)[p[1]]); })();
    return many(r, [function(){ var t = ri(r, 10, 19); return N('100이 ' + a + '개, 10이 ' + t + '개, 1이 ' + c + '개인 수는?', a * 100 + t * 10 + c, { hint: '10이 10개면 100이에요' }); },
      function(){ var t = ri(r, 11, 99); return N('10이 ' + t + '개인 수는?', t * 10); },
      function(){ return N('1000은 100이 몇 개인 수일까요?', 10); }].slice(0, r() < .1 ? 3 : 2));
  } },

{ id:'g2-cmp1000', code:'[2수01-03]', area:'num', title:'뛰어 세기와 크기 비교 (세 자리 수)', desc:'100씩, 10씩 뛰어 세고 크기를 비교해요.',
  gen:function(L, r){
    if (L === 1){ var d = pk(r, [1, 10, 100]), st = ri(r, 100, 999 - 4 * d); return NS(d + '씩 뛰어 세기: ' + st + ', ' + (st + d) + ', ' + (st + 2 * d) + ', □', st + 3 * d); }
    if (L === 2){ var a = ri(r, 100, 999), b = r() < .5 ? ri(r, 100, 999) : Math.floor(a / 100) * 100 + ri(r, 0, 99); return CMP(r, a + ' ○ ' + b, a, b, { hint: '백의 자리부터 비교해요' }); }
    var p = digitBox(r, 3); if (p) return p;
    var x = ri(r, 100, 999), y = x + pk(r, [-10, 10, -1, 1, 0]); return CMP(r, x + ' ○ ' + y, x, y, { hint: '백, 십, 일의 자리를 차례로 비교해요' });
  } },

{ id:'g2-shapename', code:'[2수03-04]', area:'geo', title:'삼각형 · 사각형 · 원', desc:'도형의 이름을 알아요.',
  gen:function(L, r){
    var names = ['삼각형', '사각형', '원'], ks = ['tri', 'quad', 'circle'];
    if (L <= 2){ var i = ri(r, 0, 2), who = pk(r, NAMES);
      var svg = L === 1 ? SV(80, 70, i === 0 ? Pg([[40, 6], [74, 64], [6, 64]], MF) : (i === 1 ? R(10, 10, 60, 50, MF) : Ci(40, 35, 30, MF))) : SV(80, 70, shape2(ks[i], r, 8, 4, 62));
      return CH(r, jo(who, '이', '가') + ' 그린 도형의 이름은?', names[i], names, { svg: svg }, true); }
    var P = [['곧은 선 3개로 둘러싸인 도형은?', '삼각형'], ['곧은 선 4개로 둘러싸인 도형은?', '사각형'], ['꼭짓점이 3개인 도형은?', '삼각형'], ['꼭짓점이 4개인 도형은?', '사각형'],
      ['어느 쪽에서 봐도 똑같이 동그란 도형은?', '원'], ['굽은 선으로만 된 도형은?', '원'], ['변이 3개인 도형은?', '삼각형'], ['변이 4개인 도형은?', '사각형'], ['꼭짓점이 없는 도형은?', '원'],
      ['책상 윗면은 어떤 도형 모양일까요?', '사각형'], ['동전 모양은 어떤 도형일까요?', '원'], ['삼각김밥 모양은 어떤 도형일까요?', '삼각형'], ['창문 모양은 어떤 도형일까요?', '사각형'],
      ['굴렁쇠 모양은 어떤 도형일까요?', '원'], ['양보 표지판 모양은 어떤 도형일까요?', '삼각형'], ['꼭짓점이 변보다 1개 적은 도형은?', '원']].slice(0, 15);
    var p = pk(r, P); return CH(r, p[0], p[1], names, null, true);
  } },

{ id:'g2-shapeparts', code:'[2수03-05]', area:'geo', title:'변과 꼭짓점', desc:'삼각형과 사각형의 변, 꼭짓점 수를 세어요.',
  gen:function(L, r){
    if (L === 1){ var n = ri(r, 1, 5), tri = r() < .5, side = r() < .5;
      return N((tri ? '삼각형' : '사각형') + ' ' + n + '개의 ' + (side ? '변' : '꼭짓점') + '은 모두 몇 개?', n * (tri ? 3 : 4), { hint: '삼각형은 3개, 사각형은 4개씩' }); }
    if (L === 2){ var a = ri(r, 1, 5), b = ri(r, 1, 5), side2 = r() < .5;
      return N('삼각형 ' + a + '개와 사각형 ' + b + '개의 ' + (side2 ? '변' : '꼭짓점') + '은 모두 몇 개?', 3 * a + 4 * b); }
    return many(r, [function(){ var k = ri(r, 2, 8); return N('삼각형 몇 개를 그리면 변이 모두 ' + 3 * k + '개일까요?', k); },
      function(){ var k = ri(r, 2, 8); return N('사각형 몇 개를 그리면 꼭짓점이 모두 ' + 4 * k + '개일까요?', k); },
      function(){ var a = ri(r, 2, 6), b = ri(r, 1, 5); return N('사각형 ' + a + '개와 삼각형 ' + b + '개의 변 수의 차는?', Math.abs(4 * a - 3 * b) || 0); }]);
  } },

{ id:'g2-stack', code:'[2수03-02]', area:'geo', title:'쌓기나무 위치 말하기', desc:'위, 아래, 왼쪽, 오른쪽을 알아요.',
  gen:function(L, r){
    var nc = L === 1 ? 3 : 4, cols = []; for (var i = 0; i < nc; i++) cols.push(ri(r, 1, L === 1 ? 2 : 3));
    var pos = [], k = 0; cols.forEach(function(h, c){ for (var j = 0; j < h; j++) pos.push([c, j, GA[k++]]); });
    var svg = stackSvg(cols);
    if (L === 1 && r() < .5){ var fl = ri(r, 1, 2), cnt = pos.filter(function(p){ return p[1] === fl - 1; }).length; return N('그림에서 ' + fl + '층에 있는 쌓기나무는 몇 개?', cnt, { svg: svg }); }
    if (L === 3 && r() < .3){ var tot = pos.length; return N('쌓기나무 ' + tot + '개 중 1층이 아닌 것은 몇 개?', pos.filter(function(p){ return p[1] > 0; }).length, { svg: svg }); }
    var dirs = [['바로 위', 0, 1], ['바로 아래', 0, -1], ['바로 오른쪽', 1, 0], ['바로 왼쪽', -1, 0]], tries = 0;
    while (tries++ < 50){ var p = pk(r, pos), d = pk(r, dirs), t = pos.filter(function(q){ return q[0] === p[0] + d[1] && q[1] === p[1] + d[2]; })[0];
      if (!t) continue; var opts = sh(r, pos.map(function(q){ return q[2]; }).filter(function(x){ return x !== p[2]; }));
      return CH(r, p[2] + '의 ' + d[0] + '에 있는 쌓기나무는?', t[2], opts, { svg: svg }); }
    return N('쌓기나무는 모두 몇 개일까요?', pos.length, { svg: svg });
  } },

{ id:'g2-add2', code:'[2수01-06]', area:'num', title:'받아올림 있는 두 자리 수 덧셈', desc:'일의 자리 합이 10이 넘으면 십의 자리로 올려요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ var o = ri(r, 2, 9); a = ri(r, 1, 8) * 10 + o; b = ri(r, 11 - o, 9); }
    else if (L === 2){ var o1 = ri(r, 2, 9), o2 = ri(r, 11 - o1, 9), t1 = ri(r, 1, 7), t2 = ri(r, 1, 8 - t1); a = t1 * 10 + o1; b = t2 * 10 + o2; }
    else { var p1 = ri(r, 2, 9), p2 = ri(r, 11 - p1, 9), u1 = ri(r, 3, 9), u2 = ri(r, 10 - u1, 9); a = u1 * 10 + p1; b = u2 * 10 + p2; }
    return NS(a + ' + ' + b + ' =', a + b, { hint: '일의 자리부터 더해요' });
  } },

{ id:'g2-sub2', code:'[2수01-06]', area:'num', title:'받아내림 있는 두 자리 수 뺄셈', desc:'일의 자리끼리 뺄 수 없으면 십의 자리에서 10을 빌려 와요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ var o = ri(r, 0, 8); a = ri(r, 2, 9) * 10 + o; b = ri(r, o + 1, 9); }
    else if (L === 2){ a = ri(r, 3, 9) * 10; b = ri(r, 1, a / 10 - 2) * 10 + ri(r, 1, 9); }
    else { var o1 = ri(r, 0, 8), t1 = ri(r, 3, 9); a = t1 * 10 + o1; b = ri(r, 1, t1 - 2) * 10 + ri(r, o1 + 1, 9); }
    return NS(a + ' - ' + b + ' =', a - b, { hint: '십의 자리에서 10을 빌려 와요' });
  } },

{ id:'g2-relation', code:'[2수01-07]', area:'num', title:'덧셈과 뺄셈의 관계', desc:'덧셈식을 뺄셈식으로, 뺄셈식을 덧셈식으로 바꿔요.',
  gen:function(L, r){
    var a = ri(r, 12, 59), b = ri(r, 11, 39), c = a + b;
    if (L === 1) return N(a + ' + ' + b + ' = ' + c + ' 이면 ' + c + ' - ' + b + ' = □', a, { say: sayX(a + ' + ' + b + ' = ' + c) + '이면 ' + sayX(c + ' - ' + b + ' =') });
    if (L === 2) return r() < .5 ? N(c + ' - ' + a + ' = ' + b + ' 이면 ' + b + ' + ' + a + ' = □', c) : N(c + ' - ' + a + ' = ' + b + ' 이면 ' + c + ' - ' + b + ' = □', a);
    var good = c + ' - ' + b + ' = ' + a, bad1 = a + ' - ' + b + ' = ' + c, bad2 = b + ' - ' + c + ' = ' + a, bad3 = c + ' + ' + b + ' = ' + a;
    return CH(r, a + ' + ' + b + ' = ' + jo(c, '을', '를') + ' 뺄셈식으로 바르게 쓴 것은?', good, [bad1, bad2, bad3]);
  } },

{ id:'g2-box', code:'[2수01-09]', area:'num', title:'□가 있는 식', desc:'□에 알맞은 수를 구해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 2, 9); b = ri(r, 3, 9); return r() < .5 ? NS('□ + ' + b + ' = ' + (a + b), a) : NS((a + b) + ' - □ = ' + a, b); }
    if (L === 2){ a = ri(r, 12, 59); b = ri(r, 11, 39); return r() < .5 ? NS('□ + ' + b + ' = ' + (a + b), a) : NS((a + b) + ' - □ = ' + a, b, { hint: '덧셈과 뺄셈의 관계를 써요' }); }
    a = ri(r, 12, 59); b = ri(r, 11, 39);
    return many(r, [function(){ return NS('□ - ' + b + ' = ' + a, a + b); },
      function(){ return N('어떤 수에 ' + jo(b, '을', '를') + ' 더했더니 ' + jo(a + b, '이', '가') + ' 되었어요. 어떤 수는?', a, { hint: '□ + ' + b + ' = ' + (a + b) }); },
      function(){ return N('어떤 수에서 ' + jo(b, '을', '를') + ' 뺐더니 ' + jo(a, '이', '가') + ' 되었어요. 어떤 수는?', a + b); }]);
  } },

{ id:'g2-three', code:'[2수01-08]', area:'num', title:'세 수의 계산 (두 자리 수)', desc:'앞에서부터 차례로 계산해요.',
  gen:function(L, r){
    var a, b, c;
    if (L === 1){ a = ri(r, 11, 40); b = ri(r, 10, 30); c = pk(r, [10, 20, ri(r, 1, 9)]); return NS(a + ' + ' + b + ' + ' + c + ' =', a + b + c); }
    if (L === 2){ a = ri(r, 25, 60); b = ri(r, 15, 35); c = ri(r, 11, a + b - 1); if (a + b - c > 99) c = a + b - 50; return NS(a + ' + ' + b + ' - ' + c + ' =', a + b - c); }
    a = ri(r, 60, 99); b = ri(r, 12, 30); c = ri(r, 11, a - b - 5);
    return r() < .5 ? NS(a + ' - ' + b + ' - ' + c + ' =', a - b - c) : (function(){ var x = ri(r, 40, 90), y = ri(r, 13, x - 10), z = ri(r, 15, 50); return NS(x + ' - ' + y + ' + ' + z + ' =', x - y + z); })();
  } },

{ id:'g2-cm', code:'[2수03-10]', area:'geo', title:'cm로 길이 재기', desc:'자로 물건의 길이를 재요.',
  gen:function(L, r){
    var o = pk(r, LOBJ);
    if (L === 1){ var l = ri(r, 2, 8); return N(o + '의 길이는 몇 cm일까요?', l, { svg: rulerSvg(0, l * 10, true), hint: '0부터 몇 칸인지 세어요' }); }
    if (L === 2){ var s = ri(r, 1, 3), l2 = ri(r, 2, 6); return N(o + '의 길이는 몇 cm일까요?', l2, { svg: rulerSvg(s * 10, l2 * 10, true), hint: '1 cm가 몇 번인지 세어요' }); }
    var s3 = ri(r, 0, 2), l3 = ri(r, 3, 7), off = pk(r, [-3, -2, 2, 3]);
    return N(o + '의 길이는 약 몇 cm일까요?', l3, { svg: rulerSvg(s3 * 10, l3 * 10 + off, true), hint: '가까운 눈금을 읽고 약을 붙여요' });
  } },

{ id:'g2-classify', code:'[2수04-01]', area:'data', title:'분류하기', desc:'기준을 정해 나누고 세어요.',
  gen:function(L, r){
    var n = L === 1 ? 8 : (L === 2 ? 10 : 12), items = [], ks = ['circle', 'tri', 'square'], kn = { circle: '원', tri: '삼각형', square: '사각형' };
    for (var i = 0; i < n; i++) items.push({ k: pk(r, ks), fill: r() < .5, big: L === 1 ? true : r() < .5 });
    var svg = clsSvg(r, items), crit = [];
    ks.forEach(function(k){ crit.push([kn[k] + '은 몇 개일까요?', function(it){ return it.k === k; }]); });
    crit.push(['색칠한 도형은 몇 개일까요?', function(it){ return it.fill; }], ['색칠하지 않은 도형은 몇 개일까요?', function(it){ return !it.fill; }]);
    if (L >= 2) ks.forEach(function(k){ crit.push(['색칠한 ' + kn[k] + '은 몇 개일까요?', function(it){ return it.k === k && it.fill; }], ['색칠하지 않은 ' + kn[k] + '은 몇 개?', function(it){ return it.k === k && !it.fill; }]); });
    if (L === 3){ crit.push(['큰 도형은 몇 개일까요?', function(it){ return it.big; }], ['작은 도형은 몇 개일까요?', function(it){ return !it.big; }]);
      ks.forEach(function(k){ crit.push(['큰 ' + kn[k] + '은 몇 개일까요?', function(it){ return it.k === k && it.big; }], ['작은 ' + kn[k] + '은 몇 개일까요?', function(it){ return it.k === k && !it.big; }]); }); }
    if (L === 1) crit.push(['원과 삼각형은 모두 몇 개일까요?', function(it){ return it.k !== 'square'; }], ['삼각형과 사각형은 모두 몇 개?', function(it){ return it.k !== 'circle'; }], ['원과 사각형은 모두 몇 개일까요?', function(it){ return it.k !== 'tri'; }]);
    var c = pk(r, crit); return N(c[0], items.filter(c[1]).length, { svg: svg });
  } },

{ id:'g2-mulmean', code:'[2수01-10]', area:'num', title:'곱셈의 뜻', desc:'몇씩 몇 묶음을 곱셈으로 나타내요.',
  gen:function(L, r){
    var n = ri(r, 2, 6), k = ri(r, 2, 5);
    if (L === 1){ var o = pk(r, ['사탕', '딸기', '구슬', '단추', '쿠키', '별']), b = '';
      for (var i = 0; i < k; i++){ b += '<ellipse cx="' + (26 + i * 46) + '" cy="40" rx="21" ry="34" fill="none" stroke="' + S + '" stroke-width="1.2"/>'; for (var j = 0; j < n; j++) b += Ci(26 + i * 46 + (j % 2 ? 7 : -7), 14 + Math.floor(j / 2) * 18, 6, MF); }
      return N(jo(o, '이', '가') + ' ' + n + '개씩 ' + k + '묶음, 모두 몇 개?', n * k, { svg: SV(k * 46 + 8, 80, b), hint: n + '씩 ' + k + '번 뛰어 세어요' }); }
    if (L === 2){ var arr = []; for (var t = 0; t < k; t++) arr.push(n); return r() < .5 ? NS(arr.join(' + ') + ' = ' + n + ' × □', k) : NS(n + '씩 ' + k + '번 뛰어 세면?', n * k); }
    return many(r, [function(){ var m = ri(r, 2, 9), x = ri(r, 2, 5); return NS(m + '의 ' + x + '배는?', m * x); },
      function(){ var m = ri(r, 2, 9), x = ri(r, 2, 6); return NS(m + ' × ' + x + ' = ' + m + ' + ' + m + ' × □', x - 1, { hint: jo(m, '을', '를') + ' 몇 번 더 더하나요?' }); },
      function(){ var m = ri(r, 2, 9), x = ri(r, 3, 7); return N('한 줄에 ' + m + '명씩 ' + x + '줄로 섰어요. 모두 몇 명?', m * x); }]);
  } },

{ id:'g2-num10000', code:'[2수01-02]', area:'num', title:'네 자리 수', desc:'천, 백, 십, 일의 자리를 알아요.',
  gen:function(L, r){
    var a = ri(r, 1, 9), b = ri(r, 0, 9), c = ri(r, 0, 9), d = ri(r, 0, 9), n = a * 1000 + b * 100 + c * 10 + d;
    if (L === 1) return r() < .3 ? N('1000이 ' + a + '개인 수는?', a * 1000) : N('1000이 ' + a + ', 100이 ' + b + ', 10이 ' + c + ', 1이 ' + d + '개인 수는?', n);
    if (L === 2) return r() < .5 ? placeAsk(r, ri(r, 1111, 9999)) : (function(){ var m = ri(r, 1000, 9999), p = pk(r, [['천', 0], ['백', 1], ['십', 2], ['일', 3]]); return N(m + '에서 ' + p[0] + '의 자리 숫자는?', String(m)[p[1]]); })();
    return many(r, [function(){ var h = ri(r, 11, 99); return N('100이 ' + h + '개인 수는?', h * 100); },
      function(){ var t = ri(r, 10, 19); return N('1000이 ' + a + ', 100이 ' + t + '개인 수는?', a * 1000 + t * 100, { hint: '100이 10개면 1000' }); },
      function(){ var m = ri(r, 1, 9) * 1000 + ri(r, 1, 9) * 100; return N(m + '은 100이 몇 개인 수일까요?', m / 100); }]);
  } },

{ id:'g2-cmp10000', code:'[2수01-03]', area:'num', title:'뛰어 세기와 크기 비교 (네 자리 수)', desc:'1000씩, 100씩 뛰어 세고 크기를 비교해요.',
  gen:function(L, r){
    if (L === 1){ var d = pk(r, [1000, 100, 10]), st = d === 1000 ? ri(r, 1, 5) * 1000 + ri(r, 0, 999) : ri(r, 1000, 9999 - 4 * d); return NS(d + '씩 뛰어 세기: ' + st + ', ' + (st + d) + ', ' + (st + 2 * d) + ', □', st + 3 * d); }
    if (L === 2){ var a = ri(r, 1000, 9999), b = r() < .5 ? ri(r, 1000, 9999) : Math.floor(a / 100) * 100 + ri(r, 0, 99); return CMP(r, a + ' ○ ' + b, a, b, { hint: '천의 자리부터 비교해요' }); }
    var p = digitBox(r, 4); if (p) return p;
    var d2 = pk(r, [1000, 100]), st2 = ri(r, 5000, 9000); return NS(d2 + '씩 거꾸로 뛰어 세기: ' + st2 + ', ' + (st2 - d2) + ', □', st2 - 2 * d2);
  } },

{ id:'g2-times', code:'[2수01-11]', area:'num', title:'곱셈구구', desc:'2단부터 9단까지, 0과 1의 곱도 알아요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = pk(r, [2, 3, 4, 5]); b = ri(r, 1, 9); return NS(a + ' × ' + b + ' =', a * b); }
    if (L === 2){ a = ri(r, 2, 9); b = ri(r, 2, 9); return NS(a + ' × ' + b + ' =', a * b); }
    a = ri(r, 2, 9); b = ri(r, 2, 9);
    return many(r, [function(){ return NS('□ × ' + b + ' = ' + a * b, a); }, function(){ return NS(a + ' × □ = ' + a * b, b); },
      function(){ var z = pk(r, [0, 1]); return r() < .5 ? NS(z + ' × ' + b + ' =', z * b) : NS(a + ' × ' + z + ' =', a * z); }]);
  } },

{ id:'g2-m', code:'[2수03-11]', area:'geo', title:'m와 cm', desc:'1 m = 100 cm 를 써서 길이를 바꿔요.',
  gen:function(L, r){
    var m = ri(r, 1, 9), c = ri(r, 1, 99);
    if (L === 1) return r() < .5 ? N(m + ' m = ___ cm', m * 100) : N(m * 100 + ' cm = ___ m', m);
    if (L === 2) return r() < .5 ? N(m + ' m ' + c + ' cm = ___ cm', m * 100 + c) : N((m * 100 + c) + ' cm = ' + m + ' m ___ cm', c);
    var c2 = ri(r, 1, 9); return many(r, [function(){ return N(m + ' m ' + c2 + ' cm = ___ cm', m * 100 + c2, { hint: '1 m 5 cm = 105 cm' }); },
      function(){ return N((m * 100 + c) + ' cm = ___ m ' + c + ' cm', m); }, function(){ return N((m * 100 + c2) + ' cm = ' + m + ' m ___ cm', c2); }]);
  } },

{ id:'g2-lenadd', code:'[2수03-13]', area:'geo', title:'길이의 덧셈과 뺄셈', desc:'m는 m끼리, cm는 cm끼리 계산해요.',
  gen:function(L, r){
    var m1 = ri(r, 1, 5), m2 = ri(r, 1, 4), c1, c2;
    if (L === 1){ c1 = ri(r, 10, 50); c2 = ri(r, 10, 99 - c1); return N(m1 + ' m ' + c1 + ' cm + ' + m2 + ' m ' + c2 + ' cm는 몇 cm?', (m1 + m2) * 100 + c1 + c2, { hint: '먼저 몇 m 몇 cm인지 구해요' }); }
    if (L === 2){ c1 = ri(r, 40, 95); c2 = ri(r, 101 - c1, 95); return N(m1 + ' m ' + c1 + ' cm + ' + m2 + ' m ' + c2 + ' cm는 몇 cm?', (m1 + m2) * 100 + c1 + c2, { hint: '100 cm = 1 m' }); }
    var big = ri(r, 4, 9); c1 = ri(r, 5, 50); c2 = ri(r, c1 + 1, 95); m2 = ri(r, 1, big - 1);
    return N(big + ' m ' + c1 + ' cm - ' + m2 + ' m ' + c2 + ' cm는 몇 cm?', (big - m2) * 100 + c1 - c2, { hint: '1 m를 100 cm로 바꿔 빼요' });
  } },

{ id:'g2-estimate', code:'[2수03-12]', area:'geo', title:'길이 어림하기', desc:'물건의 길이가 대략 얼마쯤인지 알아요.',
  gen:function(L, r){
    var e = pk(r, EST), right = '약 ' + e[1] + ' ' + e[2], other = e[2] === 'cm' ? 'm' : 'cm';
    var opts = L === 1 ? ['약 ' + e[1] + ' ' + other] : ['약 ' + e[1] + ' ' + other, '약 ' + e[1] * 10 + ' ' + e[2]];
    if (L === 3) opts.push('약 ' + Math.max(1, Math.round(e[1] / 5)) + ' ' + e[2]);
    return CH(r, jo(e[0], '은', '는') + ' 얼마쯤일까요?', right, opts);
  } },

{ id:'g2-clock', code:'[2수03-07]', area:'geo', title:'몇 시 몇 분', desc:'긴바늘이 가리키는 작은 눈금까지 읽어요.',
  gen:function(L, r){
    var h = ri(r, 1, 12), m = L === 1 ? ri(r, 1, 11) * 5 : ri(r, 1, 59), who = pk(r, NAMES), act = actAt(r, h);
    if (L === 3 && r() < .4){ var mm = ri(r, 1, 3) * 5 + (r() < .5 ? 0 : ri(r, 1, 4)), hh = ri(r, 1, 11);
      return N(hh + '시 ' + (60 - mm) + '분은 ' + (hh + 1) + '시 몇 분 전?', mm, { svg: clockSvg(hh, 60 - mm) }); }
    if (L === 2) m = ri(r, 1, 11) * 5 + pk(r, [1, 2, 3, 4]);
    if (m >= 60) m = 59;
    return N(jo(who, '이', '가') + ' ' + act + ' 시각은?', hm(h, m), { svg: clockSvg(h, m), alt: m < 10 ? [h + ':' + m] : [], hint: '긴바늘의 숫자 1은 5분이에요. 3시 25분은 3:25' });
  } },

{ id:'g2-time', code:'[2수03-08]', area:'geo', title:'시간과 분', desc:'1시간 = 60분. 걸린 시간을 구해요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var h = ri(r, 1, 5); return N(h + '시간 = ___ 분', h * 60); },
      function(){ var h = ri(r, 1, 3), m = ri(r, 1, 11) * 5; return N(h + '시간 ' + m + '분 = ___ 분', h * 60 + m); }]);
    if (L === 2) return many(r, [function(){ var t = ri(r, 61, 179); return N(t + '분 = ' + Math.floor(t / 60) + '시간 ___ 분', t % 60); },
      function(){ var h = ri(r, 1, 10), m = ri(r, 0, 5) * 5, d = ri(r, 2, 9) * 5; var e = h * 60 + m + d; return N(hm(h, m) + '에서 ' + d + '분 뒤의 시각은?', hm(Math.floor(e / 60), e % 60), { hint: '시각은 3:45 처럼 써요' }); }]);
    var h1 = ri(r, 1, 9), m1 = ri(r, 0, 11) * 5, dur = ri(r, 4, 20) * 5, e2 = h1 * 60 + m1 + dur;
    return many(r, [function(){ return N(hm(h1, m1) + '부터 ' + hm(Math.floor(e2 / 60), e2 % 60) + '까지는 몇 분?', dur); },
      function(){ var d2 = ri(r, 1, 2) * 60 + ri(r, 1, 11) * 5, e3 = h1 * 60 + m1 + d2; return N(hm(h1, m1) + '에서 ' + Math.floor(d2 / 60) + '시간 ' + d2 % 60 + '분 뒤는?', hm(Math.floor(e3 / 60), e3 % 60)); }]);
  } },

{ id:'g2-calendar', code:'[2수03-09]', area:'geo', title:'하루 · 일주일 · 한 달 · 일 년', desc:'날짜와 시간 사이의 관계를 알아요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var w = ri(r, 1, 5); return N(w + '주일 = ___ 일', w * 7); }, function(){ var y = ri(r, 1, 4); return N(y + '년 = ___ 개월', y * 12); },
      function(){ var d = ri(r, 1, 3); return N(d + '일 = ___ 시간', d * 24); }, function(){ return N('1시간 = ___ 분', 60); }]);
    if (L === 2) return many(r, [function(){ var d = ri(r, 8, 27); return N(d + '일 = ' + Math.floor(d / 7) + '주일 ___ 일', d % 7); },
      function(){ var m = ri(r, 13, 35); return N(m + '개월 = ' + Math.floor(m / 12) + '년 ___ 개월', m % 12); },
      function(){ var h = ri(r, 25, 60); return N(h + '시간 = ' + Math.floor(h / 24) + '일 ___ 시간', h % 24); }]);
    var DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'], MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (r() < .35){ var mo = ri(r, 1, 12); return N(mo + '월은 며칠까지 있을까요?', MD[mo - 1], { alt: mo === 2 ? ['29'] : [], hint: '주먹을 쥐고 세어 봐요' }); }
    var d0 = ri(r, 1, 9), w0 = ri(r, 0, 6), plus = pk(r, [7, 14, 3, 10, 5, 12]), ans = DAYS[(w0 + plus) % 7];
    return CH(r, '어느 달 ' + d0 + '일이 ' + DAYS[w0] + '이면 ' + (d0 + plus) + '일은?', ans, sh(r, DAYS.filter(function(x){ return x !== ans; })).slice(0, 3));
  } },

{ id:'g2-table', code:'[2수04-02]', area:'data', title:'표로 나타내기', desc:'표를 보고 수를 알아요.',
  gen:function(L, r){
    var t = theme(r, 4), v = t.items.map(function(){ return ri(r, 1, 9); }), tot = v.reduce(function(s, x){ return s + x; }, 0), i = ri(r, 0, 3);
    if (L === 1) return N(jo(t.items[i], '을', '를') + ' 좋아하는 학생은 몇 명?', v[i], { svg: tableSvg(t.head, t.items, v, tot) });
    if (L === 2){ if (r() < .5) return N(t.head + '별 학생 수의 합계는 몇 명일까요?', tot, { svg: tableSvg(t.head, t.items, v, null) });
      var j = (i + ri(r, 1, 3)) % 4; if (v[i] === v[j]) v[i]++; var big = v[i] > v[j] ? i : j, sm = big === i ? j : i; tot = v.reduce(function(s, x){ return s + x; }, 0);
      return N(jo(t.items[big], '은', '는') + ' ' + t.items[sm] + '보다 몇 명 더 많을까요?', v[big] - v[sm], { svg: tableSvg(t.head, t.items, v, tot) }); }
    var shown = v.map(String); shown[i] = '?';
    return N('합계가 ' + tot + '명일 때 ' + jo(t.items[i], '을', '를') + ' 좋아하는 학생은?', v[i], { svg: tableSvg(t.head, t.items, shown, tot) });
  } },

{ id:'g2-graph', code:'[2수04-03]', area:'data', title:'그래프로 나타내기', desc:'○ 그래프를 보고 알아요.',
  gen:function(L, r){
    var t = theme(r, 4), v = t.items.map(function(){ return ri(r, 1, 7); }), i = ri(r, 0, 3), svg = oGraphSvg(t.items, v);
    if (L === 1) return N(jo(t.items[i], '을', '를') + ' 좋아하는 학생은 몇 명?', v[i], { svg: svg });
    if (L === 2){ var mx2 = Math.max.apply(null, v); while (v.filter(function(x){ return x === mx2; }).length > 1){ v[v.indexOf(mx2)]--; mx2 = Math.max.apply(null, v); }
      svg = oGraphSvg(t.items, v); var most = r() < .5;
      if (most) return CH(r, '가장 많은 학생이 좋아하는 ' + t.head + '은?', t.items[v.indexOf(mx2)], t.items, { svg: svg });
      return N(jo(t.head, '을', '를') + ' 조사한 학생은 모두 몇 명?', v.reduce(function(s, x){ return s + x; }, 0), { svg: svg }); }
    var j = (i + ri(r, 1, 3)) % 4; if (v[i] === v[j]) v[i] = v[i] === 7 ? 6 : v[i] + 1; svg = oGraphSvg(t.items, v);
    var big = v[i] > v[j] ? i : j, sm = big === i ? j : i;
    return N(jo(t.items[big], '은', '는') + ' ' + t.items[sm] + '보다 몇 명 더 많을까요?', v[big] - v[sm], { svg: svg });
  } },

{ id:'g2-pattern', code:'[2수02-01]', area:'rel', title:'규칙 찾기 (덧셈표 · 곱셈표)', desc:'수의 배열에서 규칙을 찾아요.',
  gen:function(L, r){
    function seq(st, d, n){ var s = []; for (var i = 0; i < n; i++) s.push(st + d * i); return s; }
    if (L === 1){ var d = ri(r, 2, 5), s = seq(ri(r, 1, 20), d, 5); return NS(s.slice(0, 4).join(', ') + ', □', s[4]); }
    if (L === 2) return many(r, [function(){ var d = pk(r, [-3, -4, -5, -10]), s = seq(ri(r, 60, 99), d, 5); return NS(s.slice(0, 4).join(', ') + ', □', s[4]); },
      function(){ var k = ri(r, 2, 9), st = ri(r, 1, 5), s = seq(k * st, k, 5); return N('곱셈표의 ' + k + '단: ' + s.slice(0, 4).join(', ') + ', □', s[4], { say: k + '단 곱셈표 규칙' }); }]);
    return many(r, [function(){ var a = ri(r, 1, 5), d = ri(r, 1, 3), s = [a]; for (var i = 1; i < 6; i++) s.push(s[i - 1] + (i % 2 ? d : d + 1)); return NS(s.slice(0, 5).join(', ') + ', □', s[5]); },
      function(){ var a = ri(r, 1, 6), s = [a, a * 2, a * 4, a * 8]; return N(s.join(', ') + ', □  (2배씩)', a * 16); },
      function(){ var a = ri(r, 1, 9), s = [a]; for (var i = 1; i < 5; i++) s.push(s[i - 1] + i); return N(s.slice(0, 4).join(', ') + ', □', s[4], { hint: '더하는 수가 1씩 커져요' }); }]);
  } }
];

/* =================== 3학년 =================== */
var FCTX = ['피자', '케이크', '색종이', '초콜릿', '텃밭', '떡', '빵', '김밥', '종이 띠', '화단', '타일', '밭', '수박', '깃발', '창문'];
var UL = [['우유갑', 200, 'mL'], ['큰 물병', 2, 'L'], ['욕조', 200, 'L'], ['양동이', 10, 'L'], ['컵', 250, 'mL'], ['주전자', 2, 'L'], ['약숟가락', 5, 'mL'], ['어항', 30, 'L'], ['요구르트 병', 65, 'mL'], ['냄비', 3, 'L'], ['음료수 캔', 350, 'mL'], ['세숫대야', 5, 'L']];
var UW = [['사과 한 개', 300, 'g'], ['수박 한 통', 5, 'kg'], ['쌀 한 포대', 20, 'kg'], ['클립 한 개', 1, 'g'], ['강아지', 8, 'kg'], ['책가방', 2, 'kg'], ['공책 한 권', 150, 'g'], ['자전거', 12, 'kg'], ['달걀 한 개', 60, 'g'], ['고양이', 4, 'kg'], ['연필 한 자루', 5, 'g'], ['배추 한 포기', 3, 'kg']];
var UT = [['코끼리', 5, 't'], ['버스', 10, 't'], ['트럭에 실은 모래', 3, 't'], ['작은 배', 2, 't']];

function linesSvg(type, a, b){ // 0 선분, 1 반직선(a→b), 2 직선
  var x1 = 40, x2 = 160, y = 30, s = Ln(type ? 8 : x1, y, type === 2 ? 192 : (type ? 192 : x2), y, 2);
  if (type === 0) s = Ln(x1, y, x2, y, 2);
  if (type === 1) s = Ln(x1, y, 192, y, 2) + arrowHead(194, y, 90);
  if (type === 2) s = Ln(8, y, 192, y, 2) + arrowHead(194, y, 90) + arrowHead(6, y, -90);
  return SV(200, 56, s + Dot(x1, y) + Dot(x2, y) + T(x1, y + 20, a, 12) + T(x2, y + 20, b, 12));
}

function addTime(h, m, d){ var t = h * 60 + m + d; t = ((t % 720) + 720) % 720; var hh = Math.floor(t / 60); return hm(hh === 0 ? 12 : hh, t % 60); }

var G3 = [
{ id:'g3-add3', code:'[4수01-03]', area:'num', title:'세 자리 수의 덧셈', desc:'받아올림에 주의하며 더해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ var d = [ri(r, 1, 4), ri(r, 0, 4), ri(r, 0, 4)], e = [ri(r, 1, 4), ri(r, 0, 5), ri(r, 0, 5)]; a = d[0] * 100 + d[1] * 10 + d[2]; b = e[0] * 100 + e[1] * 10 + e[2]; }
    else if (L === 2){ var o1 = ri(r, 3, 9), o2 = ri(r, 10 - o1, 9); a = ri(r, 1, 4) * 100 + ri(r, 0, 3) * 10 + o1; b = ri(r, 1, 4) * 100 + ri(r, 0, 4) * 10 + o2; }
    else { a = ri(r, 456, 899); b = ri(r, 1000 - a + 50, 999); if (b < 100) b += 300; }
    return N(a + ' + ' + b + ' =', a + b, { hint: '일의 자리부터 더하고, 10이 넘으면 올려요' });
  } },

{ id:'g3-sub3', code:'[4수01-03]', area:'num', title:'세 자리 수의 뺄셈', desc:'받아내림에 주의하며 빼요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ var d = [ri(r, 5, 9), ri(r, 3, 9), ri(r, 3, 9)]; a = d[0] * 100 + d[1] * 10 + d[2]; b = ri(r, 1, d[0] - 1) * 100 + ri(r, 0, d[1]) * 10 + ri(r, 0, d[2]); }
    else if (L === 2){ var o = ri(r, 0, 7); a = ri(r, 4, 9) * 100 + ri(r, 2, 9) * 10 + o; b = ri(r, 1, 3) * 100 + ri(r, 0, 1) * 10 + ri(r, o + 1, 9); }
    else { if (r() < .4){ a = ri(r, 3, 9) * 100 + pk(r, [0, ri(r, 1, 5)]); b = ri(r, 111, a - 50); } else { var o2 = ri(r, 0, 5), t2 = ri(r, 0, 4); a = ri(r, 5, 9) * 100 + t2 * 10 + o2; b = ri(r, 1, 3) * 100 + ri(r, t2 + 1, 9) * 10 + ri(r, o2 + 1, 9); } }
    return N(a + ' - ' + b + ' =', a - b, { hint: '빼는 수가 크면 윗자리에서 10을 빌려 와요' });
  } },

{ id:'g3-lines', code:'[4수03-01]', area:'geo', title:'선분 · 반직선 · 직선', desc:'곧은 선의 이름을 구별해요.',
  gen:function(L, r){
    var p = sh(r, LET).slice(0, 2), t = ri(r, 0, 2), names = ['선분', '반직선', '직선'];
    if (L === 1) return CH(r, '점 ' + p[0] + ', 점 ' + jo(p[1], '을', '를') + ' 지나는 이 곧은 선의 이름은?', names[t], names, { svg: linesSvg(t, p[0], p[1]) }, true);
    if (L === 2){ var right = t === 1 ? '반직선 ' + p[0] + p[1] : names[t] + ' ' + p[0] + p[1];
      var opts = t === 1 ? ['반직선 ' + p[1] + p[0], '선분 ' + p[0] + p[1], '직선 ' + p[0] + p[1]] : (t === 0 ? ['반직선 ' + p[0] + p[1], '직선 ' + p[0] + p[1]] : ['선분 ' + p[0] + p[1], '반직선 ' + p[1] + p[0]]);
      return CH(r, '그림 속 곧은 선을 바르게 읽은 것은? (' + p[0] + ', ' + p[1] + ')', right, opts, { svg: linesSvg(t, p[0], p[1]), hint: '반직선은 시작하는 점을 먼저 읽어요' }); }
    var n = ri(r, 3, 6), k = ri(r, 0, 2), pairs = n * (n - 1) / 2;
    if (r() < .2){ var poly = ri(r, 3, 8); return N(poly + '개의 선분으로 둘러싸인 도형의 꼭짓점은 몇 개?', poly); }
    return N('한 직선 위에 있지 않은 점 ' + n + '개 중 2개를 골라 그을 수 있는 ' + names[k] + '은 몇 개?', k === 1 ? pairs * 2 : pairs, { hint: '반직선은 시작점에 따라 2개씩 생겨요' });
  } },

{ id:'g3-angle', code:'[4수03-02]', area:'geo', title:'각과 직각', desc:'각을 찾고 직각을 알아요.',
  gen:function(L, r){
    var PN = [['삼각형', 3], ['사각형', 4], ['오각형', 5], ['육각형', 6]];
    if (L === 1){ var p = pk(r, PN), k = ri(r, 1, 4); return N(p[0] + ' ' + k + '개에 있는 각은 모두 몇 개?', p[1] * k); }
    if (L === 2){ var h = ri(r, 1, 11), kind = (h === 3 || h === 9) ? '직각' : ((h < 3 || h > 9) ? '직각보다 작은 각' : '직각보다 큰 각');
      if (h === 6) h = 5, kind = '직각보다 큰 각';
      return CH(r, h + '시 정각일 때 두 바늘이 이루는 작은 쪽 각은?', kind, ['직각', '직각보다 작은 각', '직각보다 큰 각'], { svg: clockSvg(h, 0) }, true); }
    var R2 = [['직사각형', 4], ['정사각형', 4], ['직각삼각형', 1]], a = pk(r, R2), b = pk(r, R2), x = ri(r, 1, 4), y = ri(r, 1, 4);
    if (a[0] === b[0]) return N(a[0] + ' ' + (x + y) + '개에 있는 직각은 모두 몇 개?', a[1] * (x + y));
    return N(a[0] + ' ' + x + '개와 ' + b[0] + ' ' + y + '개의 직각은 모두 몇 개?', a[1] * x + b[1] * y);
  } },

{ id:'g3-rect', code:'[4수03-10]', area:'geo', title:'직각삼각형 · 직사각형 · 정사각형', desc:'직각이 있는 도형을 알아요.',
  gen:function(L, r){
    var names = ['직각삼각형', '직사각형', '정사각형'];
    if (L === 1){ var i = ri(r, 0, 2), w = ri(r, 40, 70), h = i === 2 ? w : ri(r, 25, 45), who = pk(r, NAMES);
      var svg = i === 0 ? SV(100, 70, Pg([[10, 60], [10 + w, 60], [10, 60 - h]], MF) + R(10, 52, 8, 8, 'none', 1)) : SV(100, 80, R(10, 6, w, h, MF));
      return CH(r, jo(who, '이', '가') + ' 그린 도형의 이름은?', names[i], names, { svg: svg }, true); }
    if (L === 2){ var s = ri(r, 2, 15); return r() < .5 ? N('한 변이 ' + s + 'cm인 정사각형의 네 변의 길이의 합은?', 4 * s) : (function(){ var a = ri(r, 3, 15), b = ri(r, 2, a - 1); return N('가로 ' + a + 'cm, 세로 ' + b + 'cm인 직사각형의 네 변의 길이의 합은?', 2 * (a + b)); })(); }
    var T3 = [['정사각형은 직사각형이라고 할 수 있을까요?', '예'], ['직사각형은 정사각형이라고 할 수 있을까요?', '아니요'], ['직각삼각형에는 직각이 2개 있을까요?', '아니요'],
      ['정사각형은 네 변의 길이가 모두 같을까요?', '예'], ['직사각형의 네 각은 모두 직각일까요?', '예'], ['직각삼각형의 세 변은 모두 같을까요?', '아니요']];
    if (r() < .4){ var q = pk(r, T3); return CH(r, q[0], q[1], ['예', '아니요'], null, true); }
    var s2 = ri(r, 2, 12); return N('네 변의 길이의 합이 ' + 4 * s2 + 'cm인 정사각형의 한 변은 몇 cm?', s2);
  } },

{ id:'g3-div', code:'[4수01-05]', area:'num', title:'나눗셈의 뜻', desc:'똑같이 나누기와 곱셈과 나눗셈의 관계를 알아요.',
  gen:function(L, r){
    var b = ri(r, 2, 9), q = ri(r, 2, 9), a = b * q, o = pk(r, ['사탕', '연필', '쿠키', '구슬', '딱지', '공책', '귤']);
    if (L === 1) return r() < .5 ? N(a + ' ÷ ' + b + ' =', q, { hint: b + '단 곱셈구구를 떠올려요' }) : N(o + ' ' + a + '개를 ' + b + '명이 똑같이 나누면 한 명에 몇 개?', q);
    if (L === 2) return r() < .5 ? N(b + ' × ' + q + ' = ' + a + ' 이면 ' + a + ' ÷ ' + b + ' = □', q) : N('□ × ' + b + ' = ' + a, q);
    return many(r, [function(){ return N(o + ' ' + a + '개를 ' + b + '개씩 묶으면 몇 묶음?', q); },
      function(){ return N(a + ' ÷ ' + b + ' = ' + q + ' 이면 ' + b + ' × □ = ' + a, q); },
      function(){ return N(a + ' ÷ □ = ' + q, b); }]);
  } },

{ id:'g3-mul21', code:'[4수01-04]', area:'num', title:'(두 자리 수) × (한 자리 수)', desc:'일의 자리부터 곱하고, 올림을 더해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ b = ri(r, 2, 3); a = ri(r, 1, Math.floor(9 / b)) * 10 + ri(r, 1, Math.floor(9 / b)); }
    else if (L === 2){ b = ri(r, 2, 4); a = ri(r, 1, Math.floor(9 / b)) * 10 + ri(r, Math.ceil(10 / b), 9); }
    else { b = ri(r, 3, 9); a = ri(r, Math.ceil(10 / b) + 1, 9) * 10 + ri(r, 2, 9); }
    return N(a + ' × ' + b + ' =', a * b);
  } },

{ id:'g3-mm', code:'[4수03-15]', area:'geo', title:'mm와 km', desc:'자로 mm까지 재고, 알맞은 단위를 골라요.',
  gen:function(L, r){
    var o = pk(r, LOBJ);
    if (L === 1){ var l = ri(r, 21, 59); if (l % 10 === 0) l++; return N(o + '의 길이는 몇 mm일까요?', l, { svg: rulerSvg(0, l), hint: '1 cm = 10 mm' }); }
    if (L === 2){ var IT = [['개미의 길이', 5, 'mm'], ['동전의 두께', 2, 'mm'], ['학교에서 시청까지 거리', 3, 'km'], ['마라톤 거리', 42, 'km'], ['연필심의 굵기', 2, 'mm'], ['교실의 긴 쪽', 9, 'm'], ['서울에서 부산까지', 400, 'km'], ['손톱의 길이', 10, 'mm'], ['나무의 높이', 6, 'm'], ['색연필의 길이', 17, 'cm'], ['한라산의 높이', 2, 'km'], ['공책의 두께', 4, 'mm']];
      var it = pk(r, IT); return CH(r, it[0] + ': 약 ' + it[1] + ' □', it[2], ['mm', 'cm', 'm', 'km'], null, true); }
    var s = ri(r, 1, 3) * 10, l3 = ri(r, 12, 45); if (l3 % 10 === 0) l3++;
    return N(o + '의 길이는 몇 mm일까요?', l3, { svg: rulerSvg(s, l3), hint: '시작한 눈금부터 세어요' });
  } },

{ id:'g3-lenconv', code:'[4수03-16]', area:'geo', title:'cm와 mm, km와 m', desc:'1 cm = 10 mm, 1 km = 1000 m 로 바꿔요.',
  gen:function(L, r){
    var c = ri(r, 1, 30), m = ri(r, 1, 9), k = ri(r, 1, 9), mm = ri(r, 1, 9) * 100 + ri(r, 0, 9) * 10;
    if (L === 1) return many(r, [function(){ return N(c + ' cm ' + m + ' mm = ___ mm', c * 10 + m); }, function(){ return N(k + ' km = ___ m', k * 1000); }]);
    if (L === 2) return many(r, [function(){ return N((c * 10 + m) + ' mm = ' + c + ' cm ___ mm', m); }, function(){ return N(k + ' km ' + mm + ' m = ___ m', k * 1000 + mm); }]);
    var mm2 = ri(r, 1, 99); return many(r, [function(){ return N(k + ' km ' + mm2 + ' m = ___ m', k * 1000 + mm2, { hint: '1 km 5 m = 1005 m' }); },
      function(){ return N((k * 1000 + mm2) + ' m = ' + k + ' km ___ m', mm2); }, function(){ return N((k * 1000 + mm2) + ' m = ___ km ' + mm2 + ' m', k); }]);
  } },

{ id:'g3-sec', code:'[4수03-13]', area:'geo', title:'1분과 1초', desc:'1분 = 60초. 초바늘까지 읽어요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var m = ri(r, 1, 6); return N(m + '분 = ___ 초', m * 60); }, function(){ var m = ri(r, 1, 3), s = ri(r, 1, 11) * 5; return N(m + '분 ' + s + '초 = ___ 초', m * 60 + s); }]);
    if (L === 2) return many(r, [function(){ var t = ri(r, 61, 299); return N(t + '초 = ' + Math.floor(t / 60) + '분 ___ 초', t % 60); }, function(){ var m = ri(r, 1, 5), s = ri(r, 1, 59); return N(m + '분 ' + s + '초 = ___ 초', m * 60 + s); }]);
    var h = ri(r, 1, 12), m2 = ri(r, 0, 59), s2 = ri(r, 1, 11) * 5;
    return N(jo(pk(r, NAMES), '이', '가') + ' ' + actAt(r, h) + ' 시각은 몇 시 몇 분 몇 초?', h + ':' + (m2 < 10 ? '0' : '') + m2 + ':' + (s2 < 10 ? '0' : '') + s2, { svg: clockSvg(h, m2, s2), hint: '점선이 초바늘이에요. 3:20:15 처럼 써요' });
  } },

{ id:'g3-timecalc', code:'[4수03-14]', area:'geo', title:'시간의 덧셈과 뺄셈', desc:'몇 분 뒤, 몇 분 전, 걸린 시간을 구해요.',
  gen:function(L, r){
    var h = ri(r, 1, 10), m, d;
    if (L === 1){ m = ri(r, 0, 5) * 5; d = ri(r, 1, 59 - m); if (r() < .5) return N(hm(h, m) + '에서 ' + d + '분 뒤의 시각은?', addTime(h, m, d), { hint: '시각은 3:45 처럼 써요' });
      m = ri(r, 30, 59); d = ri(r, 1, m); return N(hm(h, m) + '에서 ' + d + '분 전의 시각은?', addTime(h, m, -d)); }
    if (L === 2){ m = ri(r, 20, 55); var dh = ri(r, 1, 2), dm = ri(r, 61 - m, 59); return r() < .6 ? N(hm(h, m) + '에서 ' + dh + '시간 ' + dm + '분 뒤는?', addTime(h, m, dh * 60 + dm))
      : (function(){ var m2 = ri(r, 0, 30), dm2 = ri(r, m2 + 1, 59); return N(hm(h + 1, m2) + '에서 ' + dm2 + '분 전은?', addTime(h + 1, m2, -dm2)); })(); }
    var a1 = ri(r, 2, 9), b1 = ri(r, 10, 59), a2 = ri(r, 1, 5), b2 = ri(r, 61 - b1, 59);
    if (r() < .5){ var tot = (a1 + a2) * 60 + b1 + b2; return N(a1 + '분 ' + b1 + '초 + ' + a2 + '분 ' + b2 + '초 = ' + Math.floor(tot / 60) + '분 □초', tot % 60, { hint: '60초 = 1분' }); }
    var x1 = ri(r, 6, 15), y1 = ri(r, 0, 40), x2 = ri(r, 1, x1 - 2), y2 = ri(r, y1 + 1, 59), diff = (x1 - x2) * 60 + y1 - y2;
    return N(x1 + '분 ' + y1 + '초 - ' + x2 + '분 ' + y2 + '초 = ' + Math.floor(diff / 60) + '분 □초', diff % 60, { hint: '1분을 60초로 바꿔 빼요' });
  } },

{ id:'g3-frac', code:'[4수01-09]', area:'num', title:'분수 알기', desc:'전체를 똑같이 나눈 것 중의 얼마인지 분수로 써요. 3/4 처럼 써요.',
  gen:function(L, r){
    var d = L === 1 ? ri(r, 2, 6) : ri(r, 3, 10), n = ri(r, 1, d - 1), c = pk(r, FCTX);
    if (L === 1) return r() < .6 ? N(c + '에서 색칠한 부분은 전체의 얼마?', n + '/' + d, { svg: fracBarSvg(n, d), hint: '분모 = 전체 칸 수, 분자 = 색칠한 칸 수' })
      : N('전체를 똑같이 ' + ro(d) + ' 나눈 것 중의 ' + jo(n, '은', '는') + '?', n + '/' + d);
    if (L === 2) return many(r, [function(){ return N(c + '에서 색칠하지 않은 부분은 전체의 얼마?', (d - n) + '/' + d, { svg: pieSvg(n, d) }); },
      function(){ return N('1/' + d + '이 ' + n + '개이면?', n + '/' + d); }, function(){ return N(n + '/' + d + '은 1/' + d + '이 몇 개?', n); }]);
    var dd = ri(r, 2, 6), k = ri(r, 2, 6), nn = ri(r, 1, dd - 1), whole = dd * k;
    return N(whole + '의 ' + nn + '/' + dd + '은 얼마일까요?', whole / dd * nn, { hint: jo(whole, '을', '를') + ' 똑같이 ' + dd + '묶음으로 나눠요' });
  } },

{ id:'g3-dec1', code:'[4수01-12]', area:'num', title:'소수 한 자리 수', desc:'0.1, 0.2 … 처럼 소수를 알아요.',
  gen:function(L, r){
    var n = ri(r, 1, 9);
    if (L === 1) return many(r, [function(){ return N('0.1이 ' + n + '개인 수는?', '0.' + n); }, function(){ return N(n + '/10을 소수로 쓰면?', '0.' + n, { hint: '1/10 = 0.1' }); }]);
    var w = ri(r, 1, 9);
    if (L === 2) return many(r, [function(){ return N(jo(w, '과', '와') + ' 0.' + n + '만큼인 수는?', w + '.' + n); }, function(){ return N(w + '.' + jo(n, '은', '는') + ' 0.1이 몇 개?', w * 10 + n); }, function(){ var k = w * 10 + n; return N('0.1이 ' + k + '개인 수는?', w + '.' + n); }]);
    return many(r, [function(){ return N(w + ' cm ' + n + ' mm = ___ cm', w + '.' + n, { hint: '1 mm = 0.1 cm' }); }, function(){ return N((w * 10 + n) + ' mm = ___ cm', w + '.' + n); }, function(){ return N(w + '.' + n + ' cm = ___ mm', w * 10 + n); }]);
  } },

{ id:'g3-deccmp', code:'[4수01-14]', area:'num', title:'소수의 크기 비교 (한 자리)', desc:'자연수 부분부터, 소수 첫째 자리까지 비교해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 1, 9); b = ri(r, 1, 9); return CMP(r, '0.' + a + ' ○ 0.' + b, a, b); }
    if (L === 2){ a = ri(r, 1, 99); b = r() < .5 ? ri(r, 1, 99) : Math.floor(a / 10) * 10 + ri(r, 0, 9); return CMP(r, nf(a / 10) + ' ○ ' + nf(b / 10), a, b); }
    if (r() < .5){ var x = ri(r, 1, 9), y = ri(r, 1, 9); return CMP(r, '0.' + x + ' ○ ' + y + '/10', x, y); }
    var p = []; while (p.length < 3){ var v = ri(r, 5, 60); if (p.indexOf(v) < 0) p.push(v); } var big = r() < .5;
    return CH(r, p.map(function(v){ return nf(v / 10); }).join(', ') + ' 중 가장 ' + (big ? '큰' : '작은') + ' 수는?', nf((big ? Math.max : Math.min).apply(null, p) / 10), p.map(function(v){ return nf(v / 10); }), null, true);
  } },

{ id:'g3-mul2', code:'[4수01-04]', area:'num', title:'(세 자리 수) × (한 자리 수), (두 자리 수) × (두 자리 수)', desc:'자리마다 곱하고 더해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 101, 499); b = ri(r, 2, 6); }
    else if (L === 2){ if (r() < .5){ a = ri(r, 2, 9) * 10; b = ri(r, 2, 9) * 10; } else { a = ri(r, 12, 49); b = ri(r, 2, 9) * 10; } }
    else { a = ri(r, 12, 98); b = ri(r, 12, 59); if (b % 10 === 0) b++; }
    return N(a + ' × ' + b + ' =', a * b);
  } },

{ id:'g3-div1', code:'[4수01-06]', area:'num', title:'(두 자리 수) ÷ (한 자리 수)', desc:'몫과 나머지를 구해요.',
  gen:function(L, r){
    var b, q, rem, a;
    if (L === 1){ b = ri(r, 2, 4); q = ri(r, 1, Math.floor(9 / b)) * 10 + ri(r, 1, Math.floor(9 / b)); return N(b * q + ' ÷ ' + b + ' =', q); }
    if (L === 2){ b = ri(r, 3, 9); q = ri(r, 2, Math.floor(99 / b) - 1); rem = ri(r, 1, b - 1); a = b * q + rem; if (a > 99){ q--; a = b * q + rem; }
      return r() < .5 ? N(a + ' ÷ ' + b + '의 몫은?', q) : N(a + ' ÷ ' + b + '의 나머지는?', rem, { hint: '나머지는 나누는 수보다 작아요' }); }
    b = ri(r, 3, 9); q = ri(r, 21, Math.floor(999 / b)); rem = ri(r, 0, b - 1); a = b * q + rem;
    if (rem === 0) return N(a + ' ÷ ' + b + ' =', q);
    return many(r, [function(){ return N(a + ' ÷ ' + b + '의 몫은?', q); }, function(){ return N(a + ' ÷ ' + b + '의 나머지는?', rem); },
      function(){ return N('□ ÷ ' + b + ' = ' + q + ' … ' + rem, a, { hint: '나누는 수 × 몫 + 나머지' }); }]);
  } },

{ id:'g3-circle', code:'[4수03-06]', area:'geo', title:'원의 중심 · 반지름 · 지름', desc:'지름은 반지름의 2배예요.',
  gen:function(L, r){
    var rr = ri(r, 2, 15);
    function cSvg(lab, dia){ var b = Ci(60, 50, 44, LF, 2) + Dot(60, 50); b += dia ? Ln(16, 50, 104, 50, 1.6) : Ln(60, 50, 104, 50, 1.6); return SV(120, 100, b + T(dia ? 60 : 82, 44, lab, 11)); }
    if (L === 1) return r() < .5 ? N('반지름이 ' + rr + ' cm인 원의 지름은 몇 cm?', 2 * rr, { svg: cSvg(rr + 'cm', false) }) : N('지름이 ' + 2 * rr + ' cm인 원의 반지름은 몇 cm?', rr, { svg: cSvg(2 * rr + 'cm', true) });
    if (L === 2){ var n = ri(r, 2, 4), b = '';
      for (var i = 0; i < n; i++) b += Ci(20 + i * 36 + 18, 26, 18, LF);
      return N('반지름 ' + rr + ' cm인 원 ' + n + '개를 한 줄로 맞붙였어요. 전체 길이는?', 2 * rr * n, { svg: SV(n * 36 + 40, 52, b + Ln(20, 50, 20 + n * 36, 50, 1.2)) }); }
    return many(r, [function(){ return N('한 변이 ' + 2 * rr + ' cm인 정사각형 안에 꼭 맞는 원의 반지름은?', rr); },
      function(){ var k = ri(r, 2, 4); return N('지름이 ' + 2 * rr * k + ' cm인 큰 원 안에 같은 원 ' + k + '개를 한 줄로 꼭 맞게 그렸어요. 작은 원의 반지름은?', rr); },
      function(){ return N('한 원에서 반지름이 ' + rr + ' cm이면 지름 2개의 길이의 합은?', 4 * rr); }]);
  } },

{ id:'g3-compass', code:'[4수03-07]', area:'geo', title:'컴퍼스로 원 그리기', desc:'컴퍼스를 벌린 길이가 반지름이에요.',
  gen:function(L, r){
    var rr = ri(r, 1, 15);
    if (L === 1) return r() < .5 ? N('반지름 ' + rr + ' cm인 원을 그리려면 컴퍼스를 몇 cm 벌려요?', rr) : N('컴퍼스를 ' + rr + ' cm 벌려 그린 원의 반지름은?', rr);
    if (L === 2) return r() < .5 ? N('지름 ' + 2 * rr + ' cm인 원을 그리려면 컴퍼스를 몇 cm 벌려요?', rr) : N('컴퍼스를 ' + rr + ' cm 벌려 그린 원의 지름은?', 2 * rr);
    var a = ri(r, 1, 6), b = ri(r, a + 1, 10);
    return N('한 점을 중심으로 컴퍼스를 ' + a + ' cm, ' + b + ' cm 벌려 원 2개를 그렸어요. 두 원의 지름의 차는?', 2 * (b - a));
  } },

{ id:'g3-frac2', code:'[4수01-10]', area:'num', title:'진분수 · 가분수 · 대분수', desc:'세 가지 분수를 알고 서로 바꿔요.',
  gen:function(L, r){
    var d = ri(r, 2, 9);
    if (L === 1){ var t = ri(r, 0, 2), n, txt, ans;
      if (t === 0){ n = ri(r, 1, d - 1); txt = n + '/' + d; ans = '진분수'; } else if (t === 1){ n = ri(r, d, d * 3); txt = n + '/' + d; ans = '가분수'; } else { txt = mx(ri(r, 1, 5), ri(r, 1, d - 1), d); ans = '대분수'; }
      return CH(r, txt + jo(String(d), '은', '는') + ' 어떤 분수일까요?', ans, ['진분수', '가분수', '대분수'], { hint: '분자가 분모보다 작으면 진분수' }, true); }
    var w = ri(r, 1, 4), nn = ri(r, 1, d - 1);
    if (L === 2) return N(jo(w, '과', '와') + ' ' + nn + '/' + jo(d, '을', '를') + ' 가분수로 나타내면?', (w * d + nn) + '/' + d, { hint: '자연수 1 = ' + d + '/' + d });
    return r() < .5 ? N((w * d + nn) + '/' + d + ' = ' + jo(w, '과', '와') + ' □/' + d, nn) : N((w * d + nn) + '/' + d + ' = □와 ' + nn + '/' + d, w);
  } },

{ id:'g3-fraccmp', code:'[4수01-11]', area:'num', title:'분수의 크기 비교', desc:'분모가 같은 분수, 단위분수끼리 비교해요.',
  gen:function(L, r){
    if (L === 1){ var d = ri(r, 3, 12), a = ri(r, 1, d + 3), b = ri(r, 1, d + 3); return CMP(r, a + '/' + d + ' ○ ' + b + '/' + d, a, b, { hint: '분모가 같으면 분자가 큰 쪽이 커요' }); }
    if (L === 2){ var x = ri(r, 2, 12), y = ri(r, 2, 12); return CMP(r, '1/' + x + ' ○ 1/' + y, y, x, { hint: '단위분수는 분모가 작을수록 커요' }); }
    var dd = ri(r, 2, 9), w = ri(r, 1, 4), n = ri(r, 1, dd - 1), m = w * dd + n + pk(r, [-2, -1, 0, 1, 2]);
    return CMP(r, mx(w, n, dd) + ' ○ ' + m + '/' + dd, w * dd + n, m, { hint: '대분수를 가분수로 바꿔 비교해요' });
  } },

{ id:'g3-unit', code:'[4수03-17]', area:'geo', title:'알맞은 단위 고르기 (들이 · 무게)', desc:'mL, L, g, kg, t 중 알맞은 단위를 골라요.',
  gen:function(L, r){
    if (L === 1){ var u = pk(r, UL); return CH(r, u[0] + '의 들이: 약 ' + u[1] + ' □', u[2], ['mL', 'L'], null, true); }
    if (L === 2){ var w = pk(r, UW); return CH(r, u2(w[0]) + '의 무게: 약 ' + w[1] + ' □', w[2], ['g', 'kg'], null, true); }
    var x = pk(r, r() < .4 ? UT : UW); return CH(r, x[0] + '의 무게: 약 ' + x[1] + ' □', x[2], ['g', 'kg', 't'], null, true);
    function u2(s){ return s; }
  } },

{ id:'g3-lconv', code:'[4수03-18]', area:'geo', title:'L와 mL', desc:'1 L = 1000 mL 로 바꿔요.',
  gen:function(L, r){
    var l = ri(r, 1, 9), ml = ri(r, 1, 9) * 100;
    if (L === 1) return r() < .5 ? N(l + ' L = ___ mL', l * 1000) : N(l + ' L ' + ml + ' mL = ___ mL', l * 1000 + ml);
    var ml2 = ri(r, 101, 999);
    if (L === 2) return r() < .5 ? N(l + ' L ' + ml2 + ' mL = ___ mL', l * 1000 + ml2) : N((l * 1000 + ml2) + ' mL = ' + l + ' L ___ mL', ml2);
    var ml3 = ri(r, 1, 99); return many(r, [function(){ return N(l + ' L ' + ml3 + ' mL = ___ mL', l * 1000 + ml3, { hint: '1 L 50 mL = 1050 mL' }); },
      function(){ return N((l * 1000 + ml3) + ' mL = ' + l + ' L ___ mL', ml3); }, function(){ return N((l * 1000 + ml2) + ' mL = ___ L ' + ml2 + ' mL', l); }]);
  } },

{ id:'g3-ladd', code:'[4수03-19]', area:'geo', title:'들이의 덧셈과 뺄셈', desc:'L는 L끼리, mL는 mL끼리 계산해요.',
  gen:function(L, r){
    var a = ri(r, 1, 5), b = ri(r, 1, 4), x, y;
    if (L === 1){ x = ri(r, 1, 5) * 100; y = ri(r, 1, 9 - x / 100) * 100; return N(a + ' L ' + x + ' mL + ' + b + ' L ' + y + ' mL는 몇 mL?', (a + b) * 1000 + x + y); }
    if (L === 2){ x = ri(r, 400, 900); y = ri(r, 1001 - x, 950); return N(a + ' L ' + x + ' mL + ' + b + ' L ' + y + ' mL는 몇 mL?', (a + b) * 1000 + x + y, { hint: '1000 mL = 1 L' }); }
    var big = ri(r, 4, 9); x = ri(r, 50, 500); y = ri(r, x + 1, 950); b = ri(r, 1, big - 1);
    return N(big + ' L ' + x + ' mL - ' + b + ' L ' + y + ' mL는 몇 mL?', (big - b) * 1000 + x - y, { hint: '1 L를 1000 mL로 바꿔 빼요' });
  } },

{ id:'g3-kg', code:'[4수03-21]', area:'geo', title:'kg과 g (그리고 t)', desc:'1 kg = 1000 g, 1 t = 1000 kg 으로 바꿔요.',
  gen:function(L, r){
    var k = ri(r, 1, 9), g = ri(r, 1, 9) * 100, g2 = ri(r, 101, 999);
    if (L === 1) return r() < .5 ? N(k + ' kg = ___ g', k * 1000) : N(k + ' kg ' + g + ' g = ___ g', k * 1000 + g);
    if (L === 2) return r() < .5 ? N(k + ' kg ' + g2 + ' g = ___ g', k * 1000 + g2) : N((k * 1000 + g2) + ' g = ' + k + ' kg ___ g', g2);
    return many(r, [function(){ return N(k + ' t = ___ kg', k * 1000); }, function(){ return N(k * 1000 + ' kg = ___ t', k); },
      function(){ var g3 = ri(r, 1, 99); return N(k + ' kg ' + g3 + ' g = ___ g', k * 1000 + g3); }]);
  } },

{ id:'g3-kgadd', code:'[4수03-23]', area:'geo', title:'무게의 덧셈과 뺄셈', desc:'kg은 kg끼리, g은 g끼리 계산해요.',
  gen:function(L, r){
    var a = ri(r, 1, 5), b = ri(r, 1, 4), x, y;
    if (L === 1){ x = ri(r, 1, 5) * 100; y = ri(r, 1, 9 - x / 100) * 100; return N(a + ' kg ' + x + ' g + ' + b + ' kg ' + y + ' g는 몇 g?', (a + b) * 1000 + x + y); }
    if (L === 2){ x = ri(r, 400, 900); y = ri(r, 1001 - x, 950); return N(a + ' kg ' + x + ' g + ' + b + ' kg ' + y + ' g는 몇 g?', (a + b) * 1000 + x + y, { hint: '1000 g = 1 kg' }); }
    var big = ri(r, 4, 9); x = ri(r, 50, 500); y = ri(r, x + 1, 950); b = ri(r, 1, big - 1);
    return N(big + ' kg ' + x + ' g - ' + b + ' kg ' + y + ' g는 몇 g?', (big - b) * 1000 + x - y, { hint: '1 kg을 1000 g으로 바꿔 빼요' });
  } },

{ id:'g3-picto', code:'[4수04-01]', area:'data', title:'그림그래프', desc:'큰 그림과 작은 그림이 나타내는 수를 세어요.',
  gen:function(L, r){
    var vil = sh(r, ['가', '나', '다', '라']).slice(0, 4).sort().map(function(x){ return x + ' 마을'; }), th = pk(r, [['사과', '상자'], ['감자', '상자'], ['우유', '병'], ['쌀', '포대'], ['귤', '상자']]);
    var big = L === 1 ? 10 : 100, small = L === 1 ? 1 : 10, v = vil.map(function(){ return (ri(r, 1, 4) * 10 + ri(r, 0, 5)) * small; }), i = ri(r, 0, 3);
    var svg = pictoSvg(vil, v, big, small, th[1]);
    if (L < 3) return N(vil[i] + '의 ' + jo(th[0], '은', '는') + ' 몇 ' + th[1] + '일까요?', v[i], { svg: svg });
    if (r() < .5) return N('네 마을의 ' + jo(th[0], '은', '는') + ' 모두 몇 ' + th[1] + '일까요?', v.reduce(function(s, x){ return s + x; }, 0), { svg: svg });
    var j = (i + ri(r, 1, 3)) % 4; if (v[i] === v[j]){ v[i] += small; svg = pictoSvg(vil, v, big, small, th[1]); }
    var a = v[i] > v[j] ? i : j, c = a === i ? j : i;
    return N(jo(vil[a], '은', '는') + ' ' + vil[c] + '보다 몇 ' + th[1] + ' 더 많을까요?', v[a] - v[c], { svg: svg });
  } }
];

/* =================== 4학년 =================== */
var FP = [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]];   // 대칭이 없는 'F' 모양 조각 (3×3 칸)
function tf(cells, op){ return cells.map(function(c){ var x = c[0], y = c[1];
  if (op === 'R') return [2 - y, x]; if (op === 'H') return [2 - x, y]; if (op === 'V') return [x, 2 - y]; return [x, y]; }); }
function tfs(cells, ops){ ops.split('').forEach(function(o){ cells = tf(cells, o); }); return cells; }
function key(cells){ return cells.map(function(c){ return c[0] + '' + c[1]; }).sort().join('|'); }
function cellsSvg(cells, x, y, s){ var b = R(x, y, 3 * s, 3 * s, 'none', .6); cells.forEach(function(c){ b += R(x + c[0] * s, y + c[1] * s, s, s, DF, 1.2); }); return b; }

function quadSvg(kind){ // 사각형 그림
  var P = { '사다리꼴': [[40, 10], [110, 10], [140, 70], [10, 70]], '평행사변형': [[40, 10], [140, 10], [110, 70], [10, 70]], '마름모': [[75, 4], [130, 40], [75, 76], [20, 40]],
    '직사각형': [[15, 15], [135, 15], [135, 70], [15, 70]], '정사각형': [[40, 6], [110, 6], [110, 76], [40, 76]] };
  return SV(150, 82, Pg(P[kind], LF, 2)); }

var G4 = [
{ id:'g4-big', code:'[4수01-01]', area:'num', title:'큰 수 (만 · 억 · 조)', desc:'10000 이상의 큰 수를 읽고 써요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var a = ri(r, 1, 9), b = ri(r, 0, 9), c = ri(r, 0, 9); return N('10000이 ' + a + ', 1000이 ' + b + ', 100이 ' + c + '개인 수는?', a * 10000 + b * 1000 + c * 100); },
      function(){ var m = ri(r, 2, 99); return N('10000이 ' + m + '개인 수는?', m * 10000); }, function(){ var m = ri(r, 2, 9); return N('1000이 ' + m * 10 + '개인 수는?', m * 10000); }]);
    if (L === 2) return many(r, [function(){ var m = ri(r, 11, 999), t = ri(r, 1, 9); return N(m + '만 ' + t + '천을 수로 쓰면?', m * 10000 + t * 1000); },
      function(){ var s = String(ri(r, 1, 9)) + String(ri(r, 1000000, 9999999)), PL = ['천만', '백만', '십만', '만', '천', '백', '십', '일'];   // 8자리 수라 맨 앞이 천만의 자리
        var i = ri(r, 0, 4), d = s[i], tries = 0;
        while ((d === '0' || s.split(d).length !== 2) && tries++ < 200){ if (tries % 10 === 0) s = String(ri(r, 1, 9)) + String(ri(r, 1000000, 9999999)); i = ri(r, 0, 4); d = s[i]; }
        return CH(r, cm3(s) + '에서 숫자 ' + jo(d, '은', '는') + ' 어느 자리?', PL[i] + '의 자리', PL.slice(0, 6).map(function(p){ return p + '의 자리'; })); }]);
    return many(r, [function(){ return CH(r, '1억은 1000만이 몇 개인 수일까요?', '10', ['10', '100', '1000']); },
      function(){ var a = ri(r, 2, 9), b = ri(r, 1, 9); return N(a + '억 ' + b + '천만은 만이 몇 개인 수?', a * 10000 + b * 1000); },
      function(){ var a = ri(r, 2, 9); return N(a + '조는 1000억이 몇 개인 수일까요?', a * 10); },
      function(){ var a = ri(r, 12, 98); return N(a + '000만 = □억' + (a % 10 ? ' ' + a % 10 + '000만' : '') + '일 때 □는?', Math.floor(a / 10), { hint: '10000만 = 1억' }); }]);
  } },

{ id:'g4-bigcmp', code:'[4수01-02]', area:'num', title:'큰 수의 뛰어 세기와 크기 비교', desc:'자릿수부터 비교해요.',
  gen:function(L, r){
    if (L === 1){ var d = pk(r, [10000, 100000, 1000000]), st = ri(r, 1, 50) * 1000 + ri(r, 1, 9) * d; return N(d + '씩 뛰어 세기: ' + cm3(st) + ', ' + cm3(st + d) + ', □', st + 2 * d, { hint: '쉼표 없이 숫자만 써요' }); }
    if (L === 2){ var a = ri(r, 100000, 9999999), b = r() < .5 ? a + pk(r, [-1, 1]) * ri(r, 1, 9) * Math.pow(10, ri(r, 2, 5)) : ri(r, 100000, 9999999); if (b < 10000) b = a + 1000; return CMP(r, cm3(a) + ' ○ ' + cm3(b), a, b, { hint: '자릿수가 같으면 높은 자리부터' }); }
    return many(r, [function(){ var m = ri(r, 12, 99), k = pk(r, [10, 100]); return N(m + '만의 ' + k + '배는 몇 만?', m * k); },
      function(){ var m = ri(r, 2, 9) * 1000; return N(m + '만을 10배 하면 몇 억?', m / 1000, { hint: '10000만 = 1억' }); },
      function(){ var d = pk(r, [100000000, 10000000]), st = ri(r, 3, 9) * d; return N(d === 1e8 ? '1억씩 거꾸로: ' + st / 1e8 + '억, ' + (st / 1e8 - 1) + '억, □억' : '1000만씩 거꾸로: ' + st / 1e7 + '000만, ' + (st / 1e7 - 1) + '000만, □000만', d === 1e8 ? st / 1e8 - 2 : st / 1e7 - 2); }]);
  } },

{ id:'g4-deg', code:'[4수03-24]', area:'geo', title:'각도', desc:'각의 크기 단위 1°를 알고, 각도의 합과 차를 구해요.',
  gen:function(L, r){
    if (L === 1){ if (r() < .4){ var d = ri(r, 2, 16) * 10, opts = [d, Math.max(10, (d + 60) % 180), Math.max(10, (d + 120) % 180)];
        return CH(r, '그림의 각은 약 몇 도일까요? (' + pk(r, ['각 ㄱㄴㄷ', '각 ㄹㅁㅂ', '각 ㅅㅇㅈ']) + ')', '약 ' + d + '°', opts.map(function(x){ return '약 ' + x + '°'; }), { svg: angleSvg(d) }); }
      var a = ri(r, 2, 12) * 5, b = ri(r, 2, 12) * 5; return N(a + '° + ' + b + '° = ___°', a + b); }
    if (L === 2){ var x = ri(r, 10, 34) * 5, y = ri(r, 2, x / 5 - 1) * 5; return r() < .5 ? N(x + '° - ' + y + '° = ___°', x - y) : N('180° - ' + x + '° = ___°', 180 - x); }
    return many(r, [function(){ var h = pk(r, [1, 2, 3, 4, 5]); return N('시계가 ' + h + '시일 때 두 바늘이 이루는 작은 쪽 각은?', h * 30, { svg: clockSvg(h, 0), hint: '숫자 한 칸은 30°' }); },
      function(){ var a = ri(r, 20, 160); return N('직선 위에서 한 각이 ' + a + '°이면 나머지 각은?', 180 - a, { hint: '직선이 이루는 각은 180°' }); },
      function(){ var a = ri(r, 10, 80); return N('직각을 두 각으로 나눴어요. 한 각이 ' + a + '°이면 다른 각은?', 90 - a); }]);
  } },

{ id:'g4-acute', code:'[4수03-02]', area:'geo', title:'예각과 둔각', desc:'직각보다 작으면 예각, 크면 둔각이에요.',
  gen:function(L, r){
    var names = ['예각', '직각', '둔각'];
    function kind(d){ return d < 90 ? '예각' : (d === 90 ? '직각' : '둔각'); }
    if (L === 1){ var d = pk(r, [ri(r, 10, 70), 90, ri(r, 110, 170)]); return CH(r, d + '°는 어떤 각일까요?', kind(d), names, null, true); }
    if (L === 2){ var e = pk(r, [ri(r, 2, 8) * 10, 90, ri(r, 10, 17) * 10]); return CH(r, '그림의 각은 어떤 각일까요? (' + pk(r, ['각 ㄱㄴㄷ', '각 ㄹㅁㅂ', '각 ㅅㅇㅈ', '각 가', '각 나']) + ')', kind(e), names, { svg: angleSvg(e) }, true); }
    return many(r, [function(){ var d2 = pk(r, [89, 91, 85, 95, 179, 1, 100, 80]); return CH(r, d2 + '°는 어떤 각일까요?', kind(d2), names, null, true); },
      function(){ var h = ri(r, 1, 11), ang = Math.min(h, 12 - h) * 30; return CH(r, h + '시에 두 바늘이 이루는 작은 쪽 각은?', kind(ang), names, null, true); },
      function(){ var a = ri(r, 2, 16) * 10, b = ri(r, 1, 17 - a / 10) * 10; return CH(r, a + '°와 ' + b + '°를 합한 각은?', kind(a + b), names, null, true); }]);
  } },

{ id:'g4-inner', code:'[4수03-25]', area:'geo', title:'삼각형 · 사각형의 각의 합', desc:'삼각형은 180°, 사각형은 360°예요.',
  gen:function(L, r){
    if (L === 1){ var a = ri(r, 20, 100), b = ri(r, 20, 160 - a); return N('삼각형의 두 각이 ' + a + '°, ' + b + '°이면 나머지 한 각은?', 180 - a - b); }
    if (L === 2){ var x = ri(r, 50, 130), y = ri(r, 50, 130), z = ri(r, Math.max(40, 190 - x - y), Math.min(150, 340 - x - y)); return N('사각형의 세 각이 ' + x + '°, ' + y + '°, ' + z + '°이면 나머지 한 각은?', 360 - x - y - z); }
    return many(r, [function(){ var t = ri(r, 10, 40) * 2; return N('이등변삼각형의 꼭지각이 ' + t + '°이면 한 밑각은?', (180 - t) / 2); },
      function(){ var n = ri(r, 5, 8); return N(n + '각형의 모든 각의 크기의 합은?', (n - 2) * 180, { hint: '삼각형 몇 개로 나눌 수 있나요?' }); },
      function(){ var a = ri(r, 20, 70); return N('직각삼각형의 한 각이 ' + a + '°이면 직각이 아닌 다른 한 각은?', 90 - a); }]);
  } },

{ id:'g4-mul32', code:'[4수01-04]', area:'num', title:'(세 자리 수) × (두 자리 수)', desc:'곱하는 수를 몇십과 몇으로 나눠 곱해요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 1, 9) * 100; b = ri(r, 1, 9) * 10; if (r() < .5) a += ri(r, 1, 9) * 10; }
    else if (L === 2){ a = ri(r, 101, 499); b = ri(r, 2, 9) * 10; }
    else { a = ri(r, 123, 987); b = ri(r, 12, 98); if (b % 10 === 0) b++; }
    return N(a + ' × ' + b + ' =', a * b);
  } },

{ id:'g4-div2', code:'[4수01-07]', area:'num', title:'나누는 수가 두 자리 수인 나눗셈', desc:'몫을 어림하고 나머지를 구해요.',
  gen:function(L, r){
    var b, q, rem;
    if (L === 1){ b = ri(r, 1, 9) * 10; q = ri(r, 2, 9); return N(b * q + ' ÷ ' + b + ' =', q); }
    if (L === 2){ b = ri(r, 12, 39); q = ri(r, 2, Math.floor(99 / b)); rem = ri(r, 0, b - 1); if (b * q + rem > 99) rem = 99 - b * q;
      return rem && r() < .5 ? N((b * q + rem) + ' ÷ ' + b + '의 나머지는?', rem) : N((b * q + rem) + ' ÷ ' + b + '의 몫은?', q); }
    b = ri(r, 12, 59); q = ri(r, 3, Math.floor(999 / b)); rem = ri(r, 0, b - 1); var a = b * q + rem; if (a > 999){ q--; a = b * q + rem; }
    return many(r, [function(){ return N(a + ' ÷ ' + b + '의 몫은?', q); }, function(){ return N(a + ' ÷ ' + b + '의 나머지는?', rem); },
      function(){ return N('□ ÷ ' + b + ' = ' + q + ' … ' + rem, a); }]);
  } },

{ id:'g4-estimate', code:'[4수01-08]', area:'num', title:'어림셈', desc:'대강 얼마쯤인지 어림해서 판단해요.',
  gen:function(L, r){
    if (L === 1){ var a = ri(r, 2, 7) * 100 + pk(r, [-ri(r, 1, 15), ri(r, 1, 15)]), b = ri(r, 1, 2) * 100 + pk(r, [-ri(r, 1, 15), ri(r, 1, 15)]), plus = r() < .6;
      var e = Math.round(a / 100) * 100 + (plus ? 1 : -1) * Math.round(b / 100) * 100;
      return CH(r, a + (plus ? ' + ' : ' - ') + jo(b, '은', '는') + ' 약 얼마일까요?', '약 ' + e, ['약 ' + (e + 100), '약 ' + (e - 100), '약 ' + (e + 1000)].filter(function(x){ return x !== '약 0'; }), { hint: '몇백으로 어림해요' }); }
    if (L === 2){ var x = ri(r, 2, 9) * 10 + pk(r, [-1, 1, -2, 2]), y = ri(r, 2, 9) * 10 + pk(r, [-1, 1]), ex = Math.round(x / 10) * 10 * Math.round(y / 10) * 10;
      return CH(r, x + ' × ' + jo(y, '은', '는') + ' 약 얼마일까요?', '약 ' + ex, ['약 ' + ex * 10, '약 ' + ex / 10, '약 ' + (ex + 1000)], { hint: '몇십 × 몇십으로 어림해요' }); }
    var price = ri(r, 2, 9) * 1000 - pk(r, [20, 50, 100, 150]), n = ri(r, 2, 5), money = Math.round(price * n / 1000) * 1000 + pk(r, [-1000, 0, 1000]), item = pk(r, ['공책', '필통', '물감', '공', '책', '양말']);
    return CH(r, price + '원짜리 ' + item + ' ' + n + '개, ' + money + '원으로 살 수 있을까요?', price * n <= money ? '살 수 있어요' : '살 수 없어요', ['살 수 있어요', '살 수 없어요'], { hint: price + '원은 약 ' + Math.round(price / 1000) * 1000 + '원' }, true);
  } },

{ id:'g4-move', code:'[4수03-04]', area:'geo', title:'평면도형의 밀기 · 뒤집기 · 돌리기', desc:'움직인 뒤의 모양을 찾아요.',
  gen:function(L, r){
    var OPS = L === 1 ? [['오른쪽으로 밀면', ''], ['왼쪽으로 뒤집으면', 'H'], ['오른쪽으로 뒤집으면', 'H'], ['위쪽으로 뒤집으면', 'V'], ['아래쪽으로 뒤집으면', 'V'], ['아래쪽으로 밀면', '']]
      : (L === 2 ? [['시계 방향으로 90° 돌리면', 'R'], ['시계 방향으로 180° 돌리면', 'RR'], ['시계 반대 방향으로 90° 돌리면', 'RRR'], ['시계 방향으로 270° 돌리면', 'RRR'], ['시계 반대 방향으로 180° 돌리면', 'RR']]
      : [['오른쪽으로 뒤집고 시계 방향으로 90° 돌리면', 'HR'], ['위쪽으로 뒤집고 시계 방향으로 90° 돌리면', 'VR'], ['시계 방향으로 90° 돌리고 오른쪽으로 뒤집으면', 'RH'], ['오른쪽으로 두 번 뒤집으면', 'HH'], ['아래쪽으로 뒤집고 오른쪽으로 뒤집으면', 'VH'], ['시계 방향으로 90° 돌리고 위쪽으로 뒤집으면', 'RV']]);
    var base = tfs(FP, pk(r, ['', 'R', 'RR', 'RRR'])), op = pk(r, OPS), ans = tfs(base, op[1]);
    var all = ['', 'R', 'RR', 'RRR', 'H', 'HR', 'HRR', 'HRRR'].map(function(o){ return tfs(base, o); }), seen = {}, wrong = [];
    seen[key(ans)] = 1; sh(r, all).forEach(function(c){ if (!seen[key(c)] && wrong.length < 3){ seen[key(c)] = 1; wrong.push(c); } });
    var opts = sh(r, [ans].concat(wrong)), marks = ['①', '②', '③', '④'], s = 12, b = cellsSvg(base, 4, 14, s) + T(22, 64, '처음', 9);
    b += Ln(44, 32, 54, 32, 1.2) + arrowHead(57, 32, 90, 5);
    opts.forEach(function(c, i){ b += cellsSvg(c, 64 + i * 46, 14, s) + T(82 + i * 46, 64, marks[i], 11); });
    var ai = opts.indexOf(ans);
    return CH(r, '처음 모양을 ' + op[0] + '?', marks[ai], marks, { svg: SV(250, 70, b), hint: '뒤집으면 좌우나 위아래가 바뀌어요' }, true);
  } },

{ id:'g4-point', code:'[4수03-05]', area:'geo', title:'점의 이동', desc:'오른쪽 · 왼쪽 · 위 · 아래로 몇 칸 옮겼는지 말해요.',
  gen:function(L, r){
    var n = 7, c = 22, x = ri(r, 1, 5), y = ri(r, 1, 5), b = '', i;
    for (i = 0; i <= n; i++){ b += Ln(6 + i * c, 6, 6 + i * c, 6 + n * c, .6) + Ln(6, 6 + i * c, 6 + n * c, 6 + i * c, .6); }
    function P(px, py){ return [6 + px * c, 6 + (n - py) * c]; }
    var dx, dy; do { dx = ri(r, -x, n - x); dy = L === 1 ? 0 : ri(r, -y, n - y); if (L === 1 && r() < .5){ dy = dx; dx = 0; if (y + dy < 0 || y + dy > n) dy = 0; } } while (dx === 0 && dy === 0);
    var tx = x + dx, ty = y + dy, p0 = P(x, y);
    b += Ci(p0[0], p0[1], 6, '#fff', 2) + Dot(p0[0], p0[1], 2);
    function words(dx, dy){ var w = []; if (dx) w.push((dx > 0 ? '오른쪽' : '왼쪽') + '으로 ' + Math.abs(dx) + '칸'); if (dy) w.push((dy > 0 ? '위쪽' : '아래쪽') + '으로 ' + Math.abs(dy) + '칸'); return w.join(', '); }
    if (L === 3){ var p1 = P(tx, ty); b += Dot(p1[0], p1[1], 4) + T(p1[0] + 8, p1[1] - 6, 'ㄱ', 11, 'start');
      var askX = dx !== 0 && (dy === 0 || r() < .5);
      return N('○을 점 ㄱ으로 옮기려면 ' + (askX ? (dx > 0 ? '오른쪽' : '왼쪽') : (dy > 0 ? '위쪽' : '아래쪽')) + '으로 몇 cm? (한 칸 1 cm)', Math.abs(askX ? dx : dy), { svg: SV(n * c + 12, n * c + 12, b) }); }
    var spots = [[tx, ty]], tries = 0; while (spots.length < 4 && tries++ < 100){ var q = [ri(r, 0, n), ri(r, 0, n)]; if ((q[0] !== x || q[1] !== y) && !spots.some(function(s){ return s[0] === q[0] && s[1] === q[1]; })) spots.push(q); }
    var lab = sh(r, ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ']).slice(0, spots.length);
    spots.forEach(function(s, k){ var p = P(s[0], s[1]); b += Dot(p[0], p[1], 4) + T(p[0] + 7, p[1] - 6, lab[k], 11, 'start'); });
    return CH(r, '○을 ' + words(dx, dy) + ' 옮기면 어느 점?', lab[0], lab, { svg: SV(n * c + 20, n * c + 12, b) });
  } },

{ id:'g4-bar', code:'[4수04-01]', area:'data', title:'막대그래프', desc:'막대의 길이로 수를 읽어요.',
  gen:function(L, r){
    var t = theme(r, 4), step = L === 1 ? 1 : (L === 2 ? 2 : 5), v = t.items.map(function(){ return ri(r, 1, 10) * step; }), i = ri(r, 0, 3);
    var svg = barSvg(t.items, v, step, '명');
    if (L < 3) return N(jo(t.items[i], '을', '를') + ' 좋아하는 학생은 몇 명?', v[i], { svg: svg, hint: '눈금 한 칸은 ' + step + '명' });
    var j = (i + ri(r, 1, 3)) % 4; if (v[i] === v[j]){ v[i] = v[i] === 50 ? 45 : v[i] + 5; svg = barSvg(t.items, v, step, '명'); }
    var a = v[i] > v[j] ? i : j, c = a === i ? j : i;
    return r() < .5 ? N(jo(t.items[a], '은', '는') + ' ' + t.items[c] + '보다 몇 명 더 많을까요?', v[a] - v[c], { svg: svg, hint: '눈금 한 칸은 5명' })
      : N('조사한 학생은 모두 몇 명일까요?' + ' (' + t.head + ')', v.reduce(function(s, x){ return s + x; }, 0), { svg: svg, hint: '눈금 한 칸은 5명' });
  } },

{ id:'g4-pattern', code:'[4수02-01]', area:'rel', title:'규칙을 수나 식으로 나타내기', desc:'변하는 규칙을 찾아 다음 수를 구해요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var a = ri(r, 1, 5), k = pk(r, [2, 3]), s = [a, a * k, a * k * k, a * k * k * k]; return N(s.join(', ') + ', □', a * Math.pow(k, 4)); },
      function(){ var a = ri(r, 100, 900), d = pk(r, [100, 1000, 1100, 101, 110]), s = [a, a + d, a + 2 * d, a + 3 * d]; return N(s.join(', ') + ', □', a + 4 * d); }]);
    if (L === 2) return many(r, [function(){ var a = ri(r, 1, 10), s = [a]; for (var i = 1; i < 5; i++) s.push(s[i - 1] + i * pk(r, [1]) + 0); return N(s.slice(0, 4).join(', ') + ', □', s[4], { hint: '더하는 수가 커져요' }); },
      function(){ var k = ri(r, 2, 6), add = ri(r, 0, 3); return N('첫째 ' + (k + add) + '개, 둘째 ' + (2 * k + add) + '개, 셋째 ' + (3 * k + add) + '개… 여섯째는?', 6 * k + add); }]);
    return many(r, [function(){ return N('첫째 1개, 둘째 4개, 셋째 9개, 넷째 16개… 다섯째는?', 25, { hint: '1×1, 2×2, 3×3' }); },
      function(){ var k = ri(r, 2, 5), c = ri(r, 1, 4), x = ri(r, 7, 15); return N('□ × ' + k + ' + ' + c + ' 규칙: 1→' + (k + c) + ', 2→' + (2 * k + c) + '. ' + x + '→?', x * k + c); },
      function(){ var n = ri(r, 4, 9); return N('정사각형을 한 줄로 이어 붙여요. 1개는 성냥 4개, 2개는 7개. ' + n + '개는?', 3 * n + 1); }]);
  } },

{ id:'g4-calcpat', code:'[4수02-02]', area:'rel', title:'계산식의 배열에서 규칙 찾기', desc:'계산식이 변하는 규칙을 찾아 결과를 추측해요.',
  gen:function(L, r){
    function eqSvg(lines){ var b = ''; lines.forEach(function(l, i){ b += T(10, 20 + i * 20, l, 13, 'start'); }); return SV(220, lines.length * 20 + 10, b); }
    if (L === 1){ var a = ri(r, 1, 5) * 100, b = ri(r, 1, 4) * 100, d = pk(r, [100, 10]);
      var lines = []; for (var i = 0; i < 3; i++) lines.push((a + i * d) + ' + ' + (b + i * d) + ' = ' + (a + b + 2 * i * d));
      return N('규칙대로: ' + (a + 4 * d) + ' + ' + (b + 4 * d) + ' = ?', a + b + 8 * d, { svg: eqSvg(lines) }); }
    if (L === 2){ var x = ri(r, 11, 30), y = ri(r, 2, 5), ln = []; for (var j = 0; j < 3; j++) ln.push(x + ' × ' + y * Math.pow(2, j) + ' = ' + x * y * Math.pow(2, j));
      return N('규칙대로: ' + x + ' × ' + y * 16 + ' = ?', x * y * 16, { svg: eqSvg(ln), hint: '곱하는 수가 2배가 되면?' }); }
    return many(r, [function(){ var ps = sh(r, [12, 23, 34, 45, 56, 67, 78, 89, 21, 37, 48, 59, 73]).slice(0, 4), ln2 = ps.slice(0, 3).map(function(p){ return p + ' × 101 = ' + p * 101; });
        return N('규칙대로: ' + ps[3] + ' × 101 = ?', ps[3] * 101, { svg: eqSvg(ln2) }); },
      function(){ var k = ri(r, 2, 9), ln3 = [1, 2, 3].map(function(n){ return k * 11 * n + ' ÷ ' + n + ' = ' + k * 11; }); var m = ri(r, 4, 9); return N('규칙대로: ' + k * 11 * m + ' ÷ ' + m + ' = ?', k * 11, { svg: eqSvg(ln3) }); },
      function(){ var a2 = ri(r, 2, 8), ln4 = [1, 2, 3].map(function(n){ return a2 + ' × ' + (n * 9 + n % 1) + '…'; }); var ln5 = [0, 1, 2].map(function(n){ return (100 + n * 100 + a2) + ' - ' + (a2 + n) + ' = ' + (100 + n * 100 - n); });
        return N('규칙대로: ' + (500 + a2) + ' - ' + (a2 + 4) + ' = ?', 496, { svg: eqSvg(ln5) }); }]);
  } },

{ id:'g4-equal', code:'[4수02-03]', area:'rel', title:'등호(=)로 같은 양 나타내기', desc:'= 양쪽의 크기가 같도록 □를 구해요.',
  gen:function(L, r){
    var a = ri(r, 12, 49), b = ri(r, 3, 29), c = Math.round((a + ri(r, -5, 5)) / 10) * 10;
    if (L === 1){ if (a + b - c <= 0) c = a; return N(a + ' + ' + b + ' = ' + c + ' + □', a + b - c, { hint: '양쪽 합이 같아야 해요' }); }
    if (L === 2){ var x = ri(r, 30, 99), y = ri(r, 5, 25), z = x + ri(r, 1, 9); return N(x + ' - ' + y + ' = ' + z + ' - □', z - x + y, { hint: '빼어지는 수가 커지면 빼는 수도 커져요' }); }
    return many(r, [function(){ var p = ri(r, 2, 9), q = pk(r, [2, 4, 6, 8]), m = p * q; return N(p + ' × ' + q + ' = ' + (q / 2) + ' × □', 2 * p); },
      function(){ var p = ri(r, 2, 9), q = ri(r, 2, 9); return N('□ × ' + p + ' = ' + q + ' × ' + p * 2, q * 2); },
      function(){ var o = ri(r, 11, 40), k = ri(r, 2, 9); return CH(r, o + ' + ' + k + ' = ' + (o + 1) + ' + ' + (k - 1) + ' 는 옳은 식일까요?', '예', ['예', '아니요'], null, true); },
      function(){ var o = ri(r, 11, 40), k = ri(r, 2, 9); return CH(r, o + ' - ' + k + ' = ' + (o + 1) + ' - ' + (k - 1) + ' 는 옳은 식일까요?', '아니요', ['예', '아니요'], { hint: '빼는 수가 줄면 결과는 커져요' }, true); }]);
  } },

{ id:'g4-fracadd', code:'[4수01-15]', area:'num', title:'분모가 같은 분수의 덧셈과 뺄셈', desc:'분모는 그대로, 분자끼리 계산해요. 답은 가분수로 써도 돼요.',
  gen:function(L, r){
    var d = ri(r, 3, 12), a, b;
    if (L === 1){ a = ri(r, 1, d - 2); b = ri(r, 1, d - 1 - a); return r() < .5 ? N(a + '/' + d + ' + ' + b + '/' + d + ' =', (a + b) + '/' + d) : N((a + b) + '/' + d + ' - ' + b + '/' + d + ' =', a + '/' + d); }
    if (L === 2){ a = ri(r, 2, d - 1); b = ri(r, d - a, d - 1); var s = a + b; return N(a + '/' + d + ' + ' + b + '/' + d + ' =', s === d ? '1' : s + '/' + d, { alt: s === d ? [d + '/' + d] : [], hint: '가분수 그대로 써도 좋아요' }); }
    var w1 = ri(r, 2, 4), n1 = ri(r, 0, d - 1), w2 = ri(r, 1, w1 - 1), n2 = ri(r, n1 + 1, d - 1);
    if (r() < .5){ var top = w1 * d + n1 - (w2 * d + n2); return N((n1 ? mx(w1, n1, d) : w1) + ' - ' + mx(w2, n2, d) + ' =', top % d === 0 ? String(top / d) : top + '/' + d, { alt: top % d === 0 ? [top + '/' + d] : [], hint: '가분수로 바꿔 빼요' }); }
    var m1 = ri(r, 1, d - 1), m2 = ri(r, d - m1, d - 1), x = ri(r, 1, 3), y = ri(r, 1, 3), tot = (x + y) * d + m1 + m2;
    return N(mx(x, m1, d) + ' + ' + mx(y, m2, d) + ' =', tot % d === 0 ? String(tot / d) : tot + '/' + d, { alt: tot % d === 0 ? [tot + '/' + d] : [], hint: '답은 가분수로 써요' });
  } },

{ id:'g4-tri', code:'[4수03-08]', area:'geo', title:'이등변삼각형과 정삼각형', desc:'두 변 또는 세 변의 길이가 같은 삼각형이에요.',
  gen:function(L, r){
    var s = ri(r, 3, 15);
    if (L === 1) return r() < .5 ? N('한 변이 ' + s + ' cm인 정삼각형의 세 변의 길이의 합은?', 3 * s) : N('세 변의 길이의 합이 ' + 3 * s + ' cm인 정삼각형의 한 변은?', s);
    if (L === 2){ var a = ri(r, 4, 12), b = ri(r, 2, 2 * a - 1); return r() < .5 ? N('길이가 같은 두 변이 ' + a + ' cm, 나머지 한 변이 ' + b + ' cm인 이등변삼각형의 세 변의 합은?', 2 * a + b)
      : (function(){ var t = ri(r, 10, 40) * 2; return N('이등변삼각형의 꼭지각이 ' + t + '°일 때 한 밑각은?', (180 - t) / 2); })(); }
    return many(r, [function(){ var m = ri(r, 30, 80); return N('이등변삼각형의 한 밑각이 ' + m + '°이면 꼭지각은?', 180 - 2 * m); },
      function(){ return N('정삼각형의 한 각의 크기는 몇 도일까요?', 60); },
      function(){ var a = ri(r, 5, 12), p = 2 * a + ri(r, 2, 8); return N('둘레 ' + p + ' cm인 이등변삼각형의 같은 두 변이 ' + a + ' cm씩이면 나머지 한 변은?', p - 2 * a); },
      function(){ var x = ri(r, 4, 10); return N('정삼각형 ' + x + '개를 이어 붙여 큰 정삼각형 하나를 만들 때 한 변 3 cm인 작은 정삼각형 4개면 큰 정삼각형 한 변은?', 6); }].slice(0, 3));
  } },

{ id:'g4-tri2', code:'[4수03-09]', area:'geo', title:'예각 · 직각 · 둔각삼각형', desc:'가장 큰 각을 보고 삼각형을 나눠요.',
  gen:function(L, r){
    var names = ['예각삼각형', '직각삼각형', '둔각삼각형'];
    function k(m){ return m < 90 ? names[0] : (m === 90 ? names[1] : names[2]); }
    var big = L === 1 ? pk(r, [ri(r, 60, 80), 90, ri(r, 100, 140)]) : pk(r, [ri(r, 70, 89), 90, ri(r, 91, 130)]), a = ri(r, 10, 180 - big - 10), b = 180 - big - a;
    if (big < 90 && (a >= 90 || b >= 90)) { a = 60; b = 120 - big + 60 - 60; b = 180 - big - a; }
    var m = Math.max(big, a, b), ang = sh(r, [big, a, b]);
    if (L === 1) return CH(r, '세 각이 ' + ang.join('°, ') + '°인 삼각형은?', k(m), names, null, true);
    return CH(r, '두 각이 ' + ang[0] + '°, ' + ang[1] + '°인 삼각형은?', k(m), names, { hint: '나머지 한 각을 먼저 구해요' }, true);
  } },

{ id:'g4-dec23', code:'[4수01-13]', area:'num', title:'소수 두 자리 수 · 세 자리 수', desc:'0.01, 0.001 의 자리를 알아요.',
  gen:function(L, r){
    if (L === 1) return many(r, [function(){ var n = ri(r, 11, 99); if (n % 10 === 0) n++; return N('0.01이 ' + n + '개인 수는?', nf(n / 100)); },
      function(){ var n = ri(r, 101, 999); if (n % 10 === 0) n++; return N('0.001이 ' + n + '개인 수는?', nf(n / 1000)); }]);
    if (L === 2) return many(r, [function(){ var dg = sh(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]), s = dg[0] + '.' + dg[1] + dg[2] + dg[3], i = pk(r, [2, 3, 4]), d = s[i]; /* 네 숫자가 모두 달라요 */ return N(s + '에서 숫자 ' + jo(d, '은', '는') + ' 얼마를 나타낼까요?', nf(+d / Math.pow(10, i - 1)), { hint: '소수 둘째 자리 숫자 3은 0.03' }); },
      function(){ var m = ri(r, 1, 9), c = ri(r, 1, 99); return N(m + ' m ' + c + ' cm = ___ m', nf(m + c / 100)); }]);
    return many(r, [function(){ var x = ri(r, 11, 999) / 10; return N(nf(x) + '의 1/10은?', nf(x / 10)); },
      function(){ var x = ri(r, 101, 999) / 1000; return N(nf(x) + '의 10배는?', nf(x * 10)); },
      function(){ var g = ri(r, 1001, 9999); return N(g + ' g = ___ kg', nf(g / 1000)); }]);
  } },

{ id:'g4-deccmp', code:'[4수01-14]', area:'num', title:'소수의 크기 비교', desc:'자연수 부분, 소수 첫째 자리, 둘째 자리 차례로 비교해요.',
  gen:function(L, r){
    if (L === 1){ var a = ri(r, 101, 999), b = Math.floor(a / 10) * 10 + ri(r, 0, 9); return CMP(r, nf(a / 100) + ' ○ ' + nf(b / 100), a, b); }
    if (L === 2){ var x = ri(r, 11, 99), y = ri(r, 101, 999); return r() < .5 ? CMP(r, nf(x / 10) + ' ○ ' + nf(y / 100), x * 10, y) : CMP(r, nf(y / 100) + ' ○ ' + nf(x / 10), y, x * 10); }
    var p = []; while (p.length < 3){ var v = ri(r, 1001, 1999); if (p.indexOf(v) < 0 && v % 10) p.push(v); } p[1] = Math.floor(p[0] / 10) * 10 + ri(r, 1, 9); if (p[1] === p[0]) p[1] = p[0] + (p[0] % 10 === 9 ? -1 : 1);
    var big = r() < .5, ans = (big ? Math.max : Math.min).apply(null, p);
    return CH(r, p.map(function(v){ return nf(v / 1000); }).join(', ') + ' 중 가장 ' + (big ? '큰' : '작은') + ' 수는?', nf(ans / 1000), p.map(function(v){ return nf(v / 1000); }), null, true);
  } },

{ id:'g4-decadd', code:'[4수01-16]', area:'num', title:'소수의 덧셈과 뺄셈', desc:'소수점의 자리를 맞추어 계산해요.',
  gen:function(L, r){
    var a, b, plus = r() < .5;
    if (L === 1){ a = ri(r, 11, 89); b = ri(r, 11, 89); }
    else if (L === 2){ a = ri(r, 101, 899); b = ri(r, 101, 899); return plus ? N(nf(a / 100) + ' + ' + nf(b / 100) + ' =', nf((a + b) / 100)) : N(nf(Math.max(a, b) / 100) + ' - ' + nf(Math.min(a, b) / 100) + ' =', nf(Math.abs(a - b) / 100)); }
    else { a = ri(r, 11, 99); b = ri(r, 101, 999); if (b % 10 === 0) b++; return plus ? N(nf(a / 10) + ' + ' + nf(b / 100) + ' =', nf((a * 10 + b) / 100), { hint: '소수점끼리 맞춰요' })
      : N(nf(Math.max(a * 10, b) / 100) + ' - ' + nf(Math.min(a * 10, b) / 100) + ' =', nf(Math.abs(a * 10 - b) / 100), { hint: '소수점끼리 맞춰요' }); }
    return plus ? N(nf(a / 10) + ' + ' + nf(b / 10) + ' =', nf((a + b) / 10)) : N(nf(Math.max(a, b) / 10) + ' - ' + nf(Math.min(a, b) / 10) + ' =', nf(Math.abs(a - b) / 10));
  } },

{ id:'g4-perp', code:'[4수03-03]', area:'geo', title:'수직과 평행', desc:'수선과 평행선, 평행선 사이의 거리를 알아요.',
  gen:function(L, r){
    var F = [['정사각형에서 서로 평행한 변은 몇 쌍?', 2], ['직사각형에서 서로 평행한 변은 몇 쌍?', 2], ['평행사변형에서 서로 평행한 변은 몇 쌍?', 2], ['마름모에서 서로 평행한 변은 몇 쌍?', 2],
      ['정육각형에서 서로 평행한 변은 몇 쌍?', 3], ['정팔각형에서 서로 평행한 변은 몇 쌍?', 4], ['정삼각형에서 서로 평행한 변은 몇 쌍?', 0], ['직사각형에서 한 변에 수직인 변은 몇 개?', 2],
      ['정사각형에서 서로 수직인 변은 몇 쌍?', 4], ['두 직선이 수직으로 만날 때 생기는 각은 몇 도?', 90]];
    var g = pk(r, ['가', '나', '다']), h = pk(r, ['라', '마', '바']);
    if (L === 1){ if (r() < .5){ var f = pk(r, F); return N(f[0], f[1]); }
      var dist = ri(r, 2, 9), sl = dist + ri(r, 1, 4), b = Ln(10, 20, 200, 20, 2) + Ln(10, 80, 200, 80, 2) + Ln(60, 20, 60, 80, 1.4) + R(60, 72, 8, 8, 'none', 1) + Ln(120, 20, 170, 80, 1.4) + T(56, 55, dist + 'cm', 10, 'end') + T(152, 46, sl + 'cm', 10, 'start') + T(204, 24, g, 11, 'start') + T(204, 84, h, 11, 'start');
      return N('직선 ' + jo(g, '과', '와') + ' 직선 ' + h + '는 평행해요. 평행선 사이의 거리는 몇 cm?', dist, { svg: SV(220, 96, b), hint: '수선의 길이가 거리예요' }); }
    if (L === 2){ var p = ri(r, 2, 9), q = ri(r, 2, 9); return r() < .5 ? N('평행한 직선 가, 나, 다가 차례로 있어요. 가와 나 사이 ' + p + ' cm, 나와 다 사이 ' + q + ' cm이면 가와 다 사이는?', p + q)
      : N('평행한 직선 가, 나, 다가 차례로 있어요. 가와 다 사이 ' + (p + q) + ' cm, 가와 나 사이 ' + p + ' cm이면 나와 다 사이는?', q); }
    return many(r, [function(){ var a = ri(r, 15, 75); return N('직선 가와 수선이 만나서 생긴 직각을 다른 직선이 둘로 나눴어요. 한 각이 ' + a + '°이면 다른 한 각은?', 90 - a); },
      function(){ var f = pk(r, F); return N(f[0], f[1]); },
      function(){ var s = ri(r, 2, 6), n = ri(r, 3, 5); return N('간격이 ' + s + ' cm인 평행선 ' + n + '개가 있어요. 맨 바깥 두 선 사이의 거리는?', s * (n - 1)); }]);
  } },

{ id:'g4-quad', code:'[4수03-10]', area:'geo', title:'여러 가지 사각형', desc:'사다리꼴, 평행사변형, 마름모를 알아요.',
  gen:function(L, r){
    var names = ['사다리꼴', '평행사변형', '마름모', '직사각형', '정사각형'];
    if (L === 1){ var k = pk(r, names.slice(0, 3)); return CH(r, jo(pk(r, NAMES), '이', '가') + ' 그린 사각형의 가장 알맞은 이름은?', k, names.slice(0, 3).concat(['정사각형']), { svg: quadSvg(k) }); }
    if (L === 2) return many(r, [function(){ var a = ri(r, 40, 80); return N('평행사변형의 한 각이 ' + a + '°이면 이웃한 각은?', 180 - a, { hint: '이웃한 두 각의 합은 180°' }); },
      function(){ var s = ri(r, 3, 15); return N('한 변이 ' + s + ' cm인 마름모의 네 변의 길이의 합은?', 4 * s); },
      function(){ var a = ri(r, 5, 15), b = ri(r, 3, a); return N('평행사변형의 이웃한 두 변이 ' + a + ' cm, ' + b + ' cm이면 네 변의 합은?', 2 * (a + b)); }]);
    var Q = [['네 변의 길이가 모두 같은 사각형은?', '마름모', ['직사각형', '사다리꼴', '평행사변형']], ['평행한 변이 한 쌍이라도 있는 사각형은?', '사다리꼴', ['마름모', '정사각형', '직사각형']],
      ['마주 보는 두 쌍의 변이 평행한 사각형은?', '평행사변형', ['사다리꼴', '삼각형']], ['네 각이 모두 직각인 사각형은?', '직사각형', ['마름모', '사다리꼴', '평행사변형']],
      ['네 변이 같고 네 각이 직각인 사각형은?', '정사각형', ['마름모', '직사각형', '사다리꼴']]];
    if (r() < .5){ var q = pk(r, Q); return CH(r, q[0], q[1], q[2]); }
    var a2 = ri(r, 50, 80); return N('마름모의 한 각이 ' + a2 + '°이면 마주 보는 각은?', a2);
  } },

{ id:'g4-line', code:'[4수04-02]', area:'data', title:'꺾은선그래프', desc:'선이 오르고 내리는 모양으로 변화를 읽어요.',
  gen:function(L, r){
    var TH = [['기온', ['9시', '10시', '11시', '12시', '1시'], '도', '°C', 10], ['식물의 키', ['1일', '5일', '9일', '13일', '17일'], 'cm', 'cm', 2], ['물의 온도', ['0분', '2분', '4분', '6분', '8분'], '도', '°C', 20], ['강아지 몸무게', ['1월', '2월', '3월', '4월', '5월'], 'kg', 'kg', 2]];
    var t = pk(r, TH), step = L === 3 ? 0.5 : (L === 2 ? 2 : 1), base = L === 3 ? t[4] : 0, v = [], cur = ri(r, 1, 3);
    for (var i = 0; i < 5; i++){ v.push(base + cur * step); cur = Math.min(8, Math.max(0, cur + pk(r, [-1, 1, 1, 2]))); }
    var svg = lineSvg(t[1], v, base, step, t[3]), j = ri(r, 0, 4);
    if (L === 1) return N(t[1][j] + '의 ' + jo(t[0], '은', '는') + ' 몇 ' + t[2] + '일까요?', nf(v[j]), { svg: svg });
    if (L === 2){ var k = ri(r, 1, 4), dlt = v[k] - v[k - 1]; if (dlt === 0) return N(t[1][k] + '의 ' + jo(t[0], '은', '는') + ' 몇 ' + t[2] + '일까요?', nf(v[k]), { svg: svg });
      return N(t[1][k - 1] + '부터 ' + t[1][k] + '까지 ' + t[0] + '의 변화는 몇 ' + t[2] + '?', nf(Math.abs(dlt)), { svg: svg, hint: '눈금 한 칸은 ' + step }); }
    return N(t[1][j] + '의 ' + jo(t[0], '은', '는') + ' 몇 ' + t[2] + '일까요?', nf(v[j]), { svg: svg, hint: '물결선 아래는 줄여 그렸어요. 한 칸 0.5' });
  } },

{ id:'g4-poly', code:'[4수03-11]', area:'geo', title:'다각형과 정다각형', desc:'변의 수로 이름을 짓고, 대각선을 세어요.',
  gen:function(L, r){
    var PN = ['', '', '', '삼각형', '사각형', '오각형', '육각형', '칠각형', '팔각형', '구각형', '십각형'];
    if (L === 1){ var n = ri(r, 3, 10), side = r() < .5; return CH(r, (side ? '변이 ' : '꼭짓점이 ') + n + '개인 다각형은?', PN[n], [PN[n - 1] || PN[n + 2], PN[n + 1] || PN[n - 2], PN[Math.min(10, n + 2)] === PN[n] ? PN[n - 1] : PN[Math.min(10, n + 2)]], null); }
    if (L === 2){ var m = ri(r, 3, 10), s = ri(r, 2, 12); return r() < .5 ? N('한 변이 ' + s + ' cm인 정' + PN[m] + '의 모든 변의 길이의 합은?', m * s, { svg: regSvg(m, s + 'cm') }) : N('모든 변의 합이 ' + m * s + ' cm인 정' + PN[m] + '의 한 변은?', s); }
    return many(r, [function(){ var k = ri(r, 4, 8); return N(PN[k] + '의 대각선은 모두 몇 개?', k * (k - 3) / 2, { hint: '한 꼭짓점에서 그을 수 있는 대각선부터' }); },
      function(){ var k = pk(r, [5, 6, 8]); return N('정' + PN[k] + '의 한 각의 크기는?', (k - 2) * 180 / k, { hint: '모든 각의 합 ÷ 각의 수' }); },
      function(){ return CH(r, '두 대각선의 길이가 같고 서로 수직인 사각형은?', '정사각형', ['직사각형', '마름모', '평행사변형']); }]);
  } }
];

/* =================== 5학년 =================== */
function divisors(n){ var d = []; for (var i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; }
function paraSvg(base, h, lb, lh, tri){ // 평행사변형 · 삼각형 (밑변, 높이 점선)
  var k = Math.min(140 / (base + 4), 70 / h), B = base * k, H = h * k, x0 = 20, y0 = 10 + H, off = 30, b;
  if (tri){ b = Pg([[x0, y0], [x0 + B, y0], [x0 + B * .35, y0 - H]], LF, 2) + Ln(x0 + B * .35, y0 - H, x0 + B * .35, y0, 1.2, '4 3'); }
  else { b = Pg([[x0, y0], [x0 + B, y0], [x0 + B + off, y0 - H], [x0 + off, y0 - H]], LF, 2) + Ln(x0 + off, y0 - H, x0 + off, y0, 1.2, '4 3'); }
  return SV(B + off + 40, H + 30, b + T(x0 + B / 2, y0 + 15, lb, 11) + T((tri ? x0 + B * .35 : x0 + off) + 4, y0 - H / 2 + 4, lh, 11, 'start')); }
function trapSvg(a, b2, h){ var k = Math.min(140 / Math.max(a, b2), 60 / h), A = a * k, B = b2 * k, H = h * k, x0 = 20, y0 = 16 + H, sx = x0 + (B - A) / 2;
  return SV(B + 50, H + 36, Pg([[x0, y0], [x0 + B, y0], [sx + A, y0 - H], [sx, y0 - H]], LF, 2) + Ln(sx, y0 - H, sx, y0, 1.2, '4 3') + T(sx + A / 2, y0 - H - 4, a + 'cm', 11) + T(x0 + B / 2, y0 + 15, b2 + 'cm', 11) + T(sx + 4, y0 - H / 2 + 4, h + 'cm', 11, 'start')); }
function lSvg(W, H, w, h){ var k = Math.min(150 / W, 90 / H), x0 = 20, y0 = 10, b = Pg([[x0, y0], [x0 + (W - w) * k, y0], [x0 + (W - w) * k, y0 + h * k], [x0 + W * k, y0 + h * k], [x0 + W * k, y0 + H * k], [x0, y0 + H * k]], LF, 2);
  return SV(W * k + 50, H * k + 30, b + T(x0 + W * k / 2, y0 + H * k + 15, W + 'cm', 11) + T(x0 - 4, y0 + H * k / 2, H + 'cm', 11, 'end') + T(x0 + (W - w / 2) * k, y0 + h * k - 4, w + 'cm', 10) + T(x0 + W * k + 4, y0 + h * k / 2 + 4, h + 'cm', 10, 'start')); }
function triPair(a, b, c){ // 합동인 두 삼각형
  var p = [[10, 70], [80, 70], [30, 12]], q = p.map(function(v){ return [v[0] + 110, v[1]]; }), s = Pg(p, LF, 2) + Pg(q, LF, 2);
  var L1 = ['ㄱ', 'ㄴ', 'ㄷ'], L2 = ['ㄹ', 'ㅁ', 'ㅂ'], off = [[-8, 12], [8, 12], [0, -4]];
  for (var i = 0; i < 3; i++){ s += T(p[i][0] + off[i][0], p[i][1] + off[i][1], L1[i], 11) + T(q[i][0] + off[i][0], q[i][1] + off[i][1], L2[i], 11); }
  return SV(220, 90, s); }
function spinSvg(parts, labels){ var b = '', cx = 60, cy = 60, rr = 52, acc = 0, tot = parts.reduce(function(s, x){ return s + x; }, 0), fills = ['#fff', MF, DF, LF];
  parts.forEach(function(p, i){ var a0 = acc / tot * 360, a1 = (acc + p) / tot * 360, A = polar(cx, cy, rr, a0), B = polar(cx, cy, rr, a1), M = polar(cx, cy, rr * .6, (a0 + a1) / 2);
    b += Pa('M' + cx + ',' + cy + ' L' + f1(A[0]) + ',' + f1(A[1]) + ' A' + rr + ',' + rr + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + f1(B[0]) + ',' + f1(B[1]) + ' Z', fills[i % 4]) + T(M[0], M[1] + 4, labels[i], 12, 'middle', true); acc += p; });
  if (parts.length === 1) b = Ci(cx, cy, rr, '#fff') + T(cx, cy + 4, labels[0], 12);
  return SV(120, 120, b + Dot(cx, cy, 3)); }

var BOX = ['상자', '주머니', '통'];
function chanceWord(k, n){ if (k === 0) return '불가능하다'; if (k === n) return '확실하다'; if (2 * k === n) return '반반이다'; return 2 * k > n ? '~일 것 같다' : '~아닐 것 같다'; }
var CW = ['불가능하다', '~아닐 것 같다', '반반이다', '~일 것 같다', '확실하다'];

var G5 = [
{ id:'g5-mix', code:'[6수01-01]', area:'num', title:'자연수의 혼합 계산', desc:'( ) 안 → ×, ÷ → +, − 순서로 계산해요.',
  gen:function(L, r){
    var a, b, c, d;
    if (L === 1) return many(r, [function(){ a = ri(r, 20, 60); b = ri(r, 5, 19); c = ri(r, 2, 15); return N(a + ' - ' + b + ' + ' + c + ' =', a - b + c); },
      function(){ a = ri(r, 40, 90); b = ri(r, 5, 20); c = ri(r, 3, 15); return N(a + ' - (' + b + ' + ' + c + ') =', a - b - c, { hint: '( ) 안을 먼저' }); },
      function(){ a = ri(r, 2, 9); b = ri(r, 2, 9); c = ri(r, 2, 9); d = a * b * c; return N(d + ' ÷ ' + a + ' × ' + c + ' =', d / a * c); }].slice(0, 3));
    if (L === 2) return many(r, [function(){ a = ri(r, 5, 40); b = ri(r, 2, 9); c = ri(r, 2, 9); return N(a + ' + ' + b + ' × ' + c + ' =', a + b * c, { hint: '곱셈을 먼저' }); },
      function(){ b = ri(r, 2, 9); c = ri(r, 2, 9); a = b * c; d = ri(r, 1, c - 1); return N(a + ' ÷ ' + b + ' - ' + d + ' =', c - d); },
      function(){ a = ri(r, 2, 9); b = ri(r, 8, 20); c = ri(r, 1, b - 1); return N(a + ' × (' + b + ' - ' + c + ') =', a * (b - c)); }]);
    return many(r, [function(){ b = ri(r, 2, 6); c = ri(r, 2, 9); var m = ri(r, 2, 5); a = b * c * m + ri(r, 10, 30); d = ri(r, 1, 9); var div = b * c; return N(a + ' - ' + div + ' ÷ ' + b + ' × ' + m + ' + ' + d + ' =', a - c * m + d); },
      function(){ b = ri(r, 2, 9); var s = b * ri(r, 2, 6); a = ri(r, 1, s - 1); c = s - a; d = ri(r, 2, 9); return N('(' + a + ' + ' + c + ') ÷ ' + b + ' × ' + d + ' =', (a + c) / b * d); },
      function(){ a = ri(r, 3, 9); b = ri(r, 2, 9); c = ri(r, 2, 5); d = ri(r, 1, Math.min(9, Math.floor(a * b / c))); return N(a + ' × ' + b + ' - ' + c + ' × ' + d + ' + ' + (c + d) + ' =', a * b - c * d + c + d); }]);
  } },

{ id:'g5-factor', code:'[6수01-04]', area:'num', title:'약수와 최대공약수', desc:'나누어떨어지게 하는 수를 찾아요.',
  gen:function(L, r){
    if (L === 1){ var n = ri(r, 6, 48); return r() < .6 ? N(n + '의 약수는 모두 몇 개?', divisors(n).length) : N(n + '의 약수 중 가장 큰 수와 가장 작은 수의 합은?', n + 1); }
    var g = L === 2 ? ri(r, 2, 6) : ri(r, 4, 15), p, q; do { p = ri(r, 2, 7); q = ri(r, 2, 7); } while (gcd(p, q) !== 1 || p === q);
    var A = g * p, B = g * q;
    if (L === 2) return r() < .5 ? N(jo(A, '과', '와') + ' ' + B + '의 최대공약수는?', g) : N(jo(A, '과', '와') + ' ' + B + '의 공약수는 모두 몇 개?', divisors(g).length, { hint: '최대공약수의 약수가 공약수예요' });
    var it = sh(r, [['사과', '배'], ['연필', '지우개'], ['사탕', '초콜릿'], ['공책', '색연필']])[0];
    return r() < .5 ? N(jo(A, '과', '와') + ' ' + B + '의 최대공약수는?', g) : N(it[0] + ' ' + A + '개, ' + it[1] + ' ' + B + '개를 남김없이 똑같이 나눠 줄 수 있는 최대 사람 수는?', g);
  } },

{ id:'g5-multiple', code:'[6수01-05]', area:'num', title:'배수와 최소공배수', desc:'몇 배 한 수를 찾아요.',
  gen:function(L, r){
    if (L === 1){ var n = ri(r, 3, 15), k = ri(r, 3, 9); return r() < .5 ? N(n + '의 배수를 작은 수부터 쓸 때 ' + k + '번째 수는?', n * k) : N('1부터 100까지의 수 중 ' + n + '의 배수는 몇 개?', Math.floor(100 / n)); }
    var a = ri(r, 2, L === 2 ? 9 : 15), b; do { b = ri(r, 2, L === 2 ? 12 : 18); } while (b === a || a % b === 0 || b % a === 0);
    if (L === 2) return N(jo(a, '과', '와') + ' ' + b + '의 최소공배수는?', lcm(a, b));
    return many(r, [function(){ return N('버스 두 대가 ' + a + '분, ' + b + '분마다 떠나요. 동시에 떠난 뒤 다시 동시에 떠나는 건 몇 분 뒤?', lcm(a, b)); },
      function(){ return N(jo(a, '과', '와') + ' ' + b + '의 공배수 중 두 번째로 작은 수는?', 2 * lcm(a, b)); },
      function(){ return N('가로 ' + a + ' cm, 세로 ' + b + ' cm 카드를 겹치지 않게 놓아 만드는 가장 작은 정사각형의 한 변은?', lcm(a, b)); }]);
  } },

{ id:'g5-corr', code:'[6수02-01]', area:'rel', title:'규칙과 대응', desc:'두 양 사이의 대응 관계를 식으로 나타내요.',
  gen:function(L, r){
    // 물건, 세는 말, 딸린 것, 세는 말, 하나에 몇
    var TT = [['의자', '개', '다리', '개', 4], ['세발자전거', '대', '바퀴', '개', 3], ['문어', '마리', '다리', '개', 8], ['자동차', '대', '바퀴', '개', 4], ['오리', '마리', '다리', '개', 2], ['꽃', '송이', '꽃잎', '장', 5], ['거미', '마리', '다리', '개', 8], ['모둠', '개', '학생', '명', 6]];
    if (L === 1){ var t = pk(r, TT), x = ri(r, 5, 15); return N(t[0] + ' 1' + t[1] + '에 ' + t[2] + ' ' + t[4] + t[3] + '. ' + t[0] + ' ' + x + t[1] + '면 ' + jo(t[2], '은', '는') + ' 몇 ' + t[3] + '?', t[4] * x); }
    var k = ri(r, 2, 9), c = L === 2 ? 0 : ri(r, -5, 9), sym = r() < .5;
    function f(v){ return sym ? v * k + c : v + k * 3 + c; }
    if (f(1) < 0) c = 0;   // 표에 음수가 나오지 않게 (표를 그리기 전에)
    var b = '', xs = [1, 2, 3, 4];
    b += R(2, 2, 40, 22, LF, 1) + T(22, 17, '□', 12) + R(2, 24, 40, 22, LF, 1) + T(22, 39, '△', 12);
    xs.forEach(function(v, i){ b += R(42 + i * 36, 2, 36, 22, 'none', 1) + T(60 + i * 36, 17, v, 11) + R(42 + i * 36, 24, 36, 22, 'none', 1) + T(60 + i * 36, 39, f(v), 11); });
    var svg = SV(190, 50, b);
    if (L === 2 || r() < .5){ var X = ri(r, 7, 20); return N('표를 보고: □가 ' + X + '이면 △는?', f(X), { svg: svg }); }
    var right = sym ? '△ = □ × ' + k + (c ? (c > 0 ? ' + ' + c : ' - ' + (-c)) : '') : '△ = □ + ' + (k * 3 + c);
    var wrong = sym ? ['△ = □ + ' + (k + c), '△ = □ × ' + (k + 1), '□ = △ × ' + k] : ['△ = □ × ' + (k * 3 + c), '△ = □ - ' + (k * 3 + c), '□ = △ + ' + (k * 3 + c)];
    return CH(r, '표의 □와 △ 사이의 관계를 바르게 나타낸 식은? (' + f(1) + '부터)', right, wrong, { svg: svg });
  } },

{ id:'g5-reduce', code:'[6수01-06]', area:'num', title:'약분과 통분', desc:'크기가 같은 분수를 만들고, 분모를 같게 해요.',
  gen:function(L, r){
    if (L === 1){ var p, q; do { p = ri(r, 1, 8); q = ri(r, 2, 9); } while (p >= q || gcd(p, q) !== 1); var k = ri(r, 2, 6); return N(p * k + '/' + jo(q * k, '을', '를') + ' 기약분수로 나타내면?', p + '/' + q, { hint: '분모와 분자를 최대공약수로 나눠요' }); }
    if (L === 2){ var a, b; do { a = ri(r, 1, 8); b = ri(r, 2, 9); } while (a >= b); var m = ri(r, 2, 6); return r() < .5 ? N(a + '/' + b + ' = □/' + b * m, a * m) : N(a + '/' + b + ' = ' + a * m + '/□', b * m); }
    var x = ri(r, 2, 12), y; do { y = ri(r, 2, 15); } while (y === x);
    var n1, n2, L2 = lcm(x, y); do { n1 = ri(r, 1, x - 1); } while (gcd(n1, x) !== 1); do { n2 = ri(r, 1, y - 1); } while (gcd(n2, y) !== 1);   // 기약분수끼리만
    return r() < .5 ? N(n1 + '/' + x + '과 ' + n2 + '/' + jo(y, '을', '를') + ' 통분할 때 가장 작은 공통분모는?', L2) : N(n1 + '/' + jo(x, '을', '를') + ' 분모가 ' + L2 * 2 + '인 분수로: 분자는?', n1 * L2 * 2 / x);
  } },

{ id:'g5-fraccmp', code:'[6수01-07]', area:'num', title:'분모가 다른 분수의 크기 비교', desc:'통분해서 비교해요.',
  gen:function(L, r){
    var a, b, c, d;
    if (L === 1){ b = ri(r, 2, 6); d = b * ri(r, 2, 3); a = ri(r, 1, b - 1); c = ri(r, 1, d - 1); return CMP(r, a + '/' + b + ' ○ ' + c + '/' + d, a * d, c * b); }
    if (L === 2){ b = ri(r, 3, 9); do { d = ri(r, 3, 10); } while (d === b); a = ri(r, 1, b - 1); c = ri(r, 1, d - 1); return CMP(r, a + '/' + b + ' ○ ' + c + '/' + d, a * d, c * b, { hint: '통분하거나 1/2과 비교해 봐요' }); }
    var fs = [], vals = []; while (fs.length < 3){ var q = ri(r, 3, 12), p = ri(r, 1, q - 1), v = p / q; if (vals.some(function(x){ return Math.abs(x - v) < 1e-9; })) continue; fs.push(p + '/' + q); vals.push(v); }
    var big = r() < .5, idx = vals.indexOf((big ? Math.max : Math.min).apply(null, vals));
    return CH(r, fs.join(', ') + ' 중 가장 ' + (big ? '큰' : '작은') + ' 분수는?', fs[idx], fs, null, true);
  } },

{ id:'g5-fdcmp', code:'[6수01-12]', area:'num', title:'분수와 소수', desc:'분수를 소수로, 소수를 분수로 바꾸고 비교해요.',
  gen:function(L, r){
    var EZ = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 20], [3, 20], [7, 20], [9, 20], [1, 25], [3, 25], [6, 25], [1, 8], [3, 8], [5, 8], [7, 50], [11, 50]];
    if (L === 1){ var d = pk(r, [10, 100]), n = ri(r, 1, d - 1); if (n % 10 === 0) n++; return N(n + '/' + jo(d, '을', '를') + ' 소수로 나타내면?', nf(n / d)); }
    if (L === 2){ var e = pk(r, EZ); return r() < .55 ? N(e[0] + '/' + jo(e[1], '을', '를') + ' 소수로 나타내면?', nf(e[0] / e[1]), { hint: '분모를 10, 100, 1000으로 만들어요' }) : N(jo(nf(e[0] / e[1]), '을', '를') + ' 기약분수로 나타내면?', fr(e[0], e[1])); }
    var f = pk(r, EZ), dec = ri(r, 1, 99) / 100;
    return CMP(r, f[0] + '/' + f[1] + ' ○ ' + nf(dec), Math.round(f[0] / f[1] * 1000), Math.round(dec * 1000));
  } },

{ id:'g5-fracadd', code:'[6수01-08]', area:'num', title:'분모가 다른 분수의 덧셈과 뺄셈', desc:'통분한 뒤 계산해요. 답은 기약분수(가분수도 좋아요).',
  gen:function(L, r){
    var b, d, a, c;
    function pickPair(lo, hi){ b = ri(r, lo, hi); do { d = ri(r, lo, hi); } while (d === b); a = ri(r, 1, b - 1); c = ri(r, 1, d - 1); }
    if (L === 1){ do { pickPair(2, 8); } while (a * d + c * b >= b * d); var den = b * d / gcd(b, d), num = a * den / b + c * den / d;
      return r() < .5 ? N(a + '/' + b + ' + ' + c + '/' + d + ' =', fr(num, den), { alt: fa(num, den), hint: '통분해서 더해요' })
        : (function(){ var big = a * d >= c * b ? [a, b, c, d] : [c, d, a, b]; if (a * d === c * b) return N(a + '/' + b + ' + ' + c + '/' + d + ' =', fr(num, den)); var dn = lcm(big[1], big[3]), nm = big[0] * dn / big[1] - big[2] * dn / big[3]; return N(big[0] + '/' + big[1] + ' - ' + big[2] + '/' + big[3] + ' =', fr(nm, dn), { alt: fa(nm, dn) }); })(); }
    if (L === 2){ do { pickPair(3, 10); } while (a * d + c * b <= b * d); var dn2 = lcm(b, d), nm2 = a * dn2 / b + c * dn2 / d; return N(a + '/' + b + ' + ' + c + '/' + d + ' =', fr(nm2, dn2), { alt: fa(nm2, dn2), hint: '답은 가분수로 써도 돼요' }); }
    pickPair(2, 9); var w1 = ri(r, 2, 4), w2 = ri(r, 1, w1 - 1), dn3 = lcm(b, d), x = (w1 * b + a) * dn3 / b, y = (w2 * d + c) * dn3 / d, plus = r() < .5;
    return plus ? N(mx(w1, a, b) + ' + ' + mx(w2, c, d) + ' =', fr(x + y, dn3), { alt: fa(x + y, dn3), hint: '가분수로 답해요' }) : N(mx(w1, a, b) + ' - ' + mx(w2, c, d) + ' =', fr(x - y, dn3), { alt: fa(x - y, dn3), hint: '가분수로 답해요' });
  } },

{ id:'g5-perim', code:'[6수03-11]', area:'geo', title:'평면도형의 둘레', desc:'도형을 둘러싼 길이를 구해요.',
  gen:function(L, r){
    var w = ri(r, 3, 20), h = ri(r, 2, 15);
    if (L === 1) return r() < .6 ? N('가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형의 둘레는?', 2 * (w + h), { svg: rectSvg(w, h, w + 'cm', h + 'cm') }) : N('한 변이 ' + w + 'cm인 정사각형의 둘레는?', 4 * w, { svg: rectSvg(1, 1, w + 'cm', w + 'cm') });
    if (L === 2) return many(r, [function(){ var n = ri(r, 5, 8); return N('한 변이 ' + h + 'cm인 정' + ['', '', '', '', '', '오', '육', '칠', '팔'][n] + '각형의 둘레는?', n * h, { svg: regSvg(n, h + 'cm') }); },
      function(){ return N('이웃한 두 변이 ' + w + 'cm, ' + h + 'cm인 평행사변형의 둘레는?', 2 * (w + h)); }, function(){ return N('한 변이 ' + h + 'cm인 마름모의 둘레는?', 4 * h); }]);
    return many(r, [function(){ return N('둘레가 ' + 2 * (w + h) + 'cm, 가로가 ' + w + 'cm인 직사각형의 세로는?', h); },
      function(){ var W = w + ri(r, 4, 10), H = h + ri(r, 4, 10), cw = ri(r, 2, W - 2), ch = ri(r, 2, H - 2); return N('그림과 같은 도형의 둘레는 몇 cm?', 2 * (W + H), { svg: lSvg(W, H, cw, ch), hint: '변을 옮기면 직사각형이 돼요' }); },
      function(){ return N('둘레가 ' + 4 * w + 'cm인 정사각형의 한 변은?', w); }]);
  } },

{ id:'g5-areaunit', code:'[6수03-12]', area:'geo', title:'넓이의 단위', desc:'1 m² = 10000 cm², 1 km² = 1000000 m²',
  gen:function(L, r){
    var n = ri(r, 1, 9);
    if (L === 1) return r() < .5 ? N(n + ' m² = ___ cm²', n * 10000) : N(n * 10000 + ' cm² = ___ m²', n);
    if (L === 2) return many(r, [function(){ return N(n + ' km² = ___ m²', n * 1000000); }, function(){ return N(n * 1000000 + ' m² = ___ km²', n); }, function(){ var d = ri(r, 1, 9); return N('0.' + d + ' m² = ___ cm²', d * 1000); }]);
    var P = [['교실 바닥', 60, 'm²'], ['우표', 6, 'cm²'], ['서울특별시', 605, 'km²'], ['공책 표지', 500, 'cm²'], ['학교 운동장', 5000, 'm²'], ['제주도', 1850, 'km²'], ['스마트폰 화면', 90, 'cm²'], ['우리 집 거실', 30, 'm²'], ['울릉도', 73, 'km²'], ['손바닥', 100, 'cm²'], ['농구장', 420, 'm²']];
    var p = pk(r, P); return CH(r, p[0] + '의 넓이: 약 ' + p[1] + ' □', p[2], ['cm²', 'm²', 'km²'], null, true);
  } },

{ id:'g5-rectarea', code:'[6수03-13]', area:'geo', title:'직사각형과 정사각형의 넓이', desc:'(가로) × (세로)',
  gen:function(L, r){
    var w = ri(r, 3, 20), h = ri(r, 2, 15);
    if (L === 1) return N('가로 ' + w + 'cm, 세로 ' + h + 'cm인 직사각형의 넓이는? (cm²)', w * h, { svg: rectSvg(w, h, w + 'cm', h + 'cm') });
    if (L === 2) return many(r, [function(){ return N('한 변이 ' + w + 'cm인 정사각형의 넓이는? (cm²)', w * w); }, function(){ return N('넓이 ' + w * h + 'cm², 가로 ' + w + 'cm인 직사각형의 세로는?', h); }, function(){ var s = ri(r, 2, 12); return N('넓이가 ' + s * s + 'cm²인 정사각형의 한 변은?', s); }]);
    var W = w + ri(r, 4, 10), H = h + ri(r, 4, 10), cw = ri(r, 2, W - 2), ch = ri(r, 2, H - 2);
    return N('그림과 같은 도형의 넓이는? (cm²)', W * H - cw * ch, { svg: lSvg(W, H, cw, ch), hint: '큰 직사각형에서 빈 곳을 빼요' });
  } },

{ id:'g5-area', code:'[6수03-14]', area:'geo', title:'평행사변형 · 삼각형 · 사다리꼴 · 마름모의 넓이', desc:'밑변, 높이, 대각선으로 넓이를 구해요.',
  gen:function(L, r){
    var b = ri(r, 3, 20), h = ri(r, 2, 14);
    if (L === 1) return N('밑변 ' + b + 'cm, 높이 ' + h + 'cm인 평행사변형의 넓이는? (cm²)', b * h, { svg: paraSvg(b, h, b + 'cm', h + 'cm', false) });
    if (L === 2){ if (b * h % 2) b++; return r() < .7 ? N('밑변 ' + b + 'cm, 높이 ' + h + 'cm인 삼각형의 넓이는? (cm²)', b * h / 2, { svg: paraSvg(b, h, b + 'cm', h + 'cm', true), hint: '평행사변형 넓이의 반' })
      : N('넓이 ' + b * h / 2 + 'cm², 밑변 ' + b + 'cm인 삼각형의 높이는?', h); }
    if (r() < .55){ var a = ri(r, 2, 12), c = ri(r, a + 1, 20), hh = ri(r, 2, 12); if ((a + c) * hh % 2) hh++; return N('사다리꼴의 넓이는 몇 cm²일까요?', (a + c) * hh / 2, { svg: trapSvg(a, c, hh), hint: '(윗변 + 아랫변) × 높이 ÷ 2' }); }
    var d1 = ri(r, 4, 20), d2 = ri(r, 2, 16); if (d1 * d2 % 2) d2++; return N('두 대각선이 ' + d1 + 'cm, ' + d2 + 'cm인 마름모의 넓이는? (cm²)', d1 * d2 / 2);
  } },

{ id:'g5-range', code:'[6수01-02]', area:'num', title:'이상 · 이하 · 초과 · 미만', desc:'수의 범위를 말로 나타내요.',
  gen:function(L, r){
    var a = ri(r, 10, 50), b = a + ri(r, 3, 12), n = ri(r, a - 2, b + 2);
    var K2 = [['이상', function(x){ return x >= a; }], ['이하', function(x){ return x <= a; }], ['초과', function(x){ return x > a; }], ['미만', function(x){ return x < a; }]];
    if (L === 1){ var k = pk(r, K2), m = pk(r, [a - 1, a, a + 1, a + ri(r, 2, 5)]); return CH(r, jo(m, '은', '는') + ' ' + a + ' ' + k[0] + '인 수에 들어갈까요?', k[1](m) ? '예' : '아니요', ['예', '아니요'], null, true); }
    var lo = pk(r, ['이상', '초과']), hi = pk(r, ['이하', '미만']);
    var cnt = (hi === '이하' ? b : b - 1) - (lo === '이상' ? a : a + 1) + 1;
    if (L === 2) return N(a + ' ' + lo + ' ' + b + ' ' + hi + '인 자연수는 몇 개?', cnt);
    return many(r, [function(){ return N(a + ' ' + lo + ' ' + b + ' ' + hi + '인 자연수 중 가장 큰 수는?', hi === '이하' ? b : b - 1); },
      function(){ var h0 = ri(r, 110, 140); return N('키 ' + h0 + 'cm 이상만 탈 수 있어요. ' + (h0 - ri(r, 1, 5)) + 'cm인 친구는 몇 cm 더 커야 할까요?', 0, {}); }].slice(0, 1).concat([
      function(){ var w0 = ri(r, 3, 9); return N('무게가 ' + w0 + 'kg 초과 ' + (w0 + 5) + 'kg 이하인 상자 무게가 될 수 있는 자연수(kg)는 몇 개?', 5); },
      function(){ return N(a + ' ' + lo + ' ' + b + ' ' + hi + '인 자연수 중 가장 작은 수는?', lo === '이상' ? a : a + 1); }]));
  } },

{ id:'g5-round', code:'[6수01-03]', area:'num', title:'올림 · 버림 · 반올림', desc:'어림값을 구해요.',
  gen:function(L, r){
    var n = ri(r, 1001, 9999), P = [['십', 10], ['백', 100], ['천', 1000]];
    function rd(x, u, how){ return how === '올림' ? Math.ceil(x / u) * u : (how === '버림' ? Math.floor(x / u) * u : Math.round(x / u) * u); }
    if (L === 1){ var p = P[ri(r, 0, 1)]; return N(jo(n, '을', '를') + ' 반올림하여 ' + p[0] + '의 자리까지 나타내면?', rd(n, p[1], '반올림'), { hint: '바로 아래 자리가 5 이상이면 올려요' }); }
    if (L === 2){ var how = pk(r, ['올림', '버림']), q = pk(r, P); if (n % q[1] === 0) n++; return N(jo(n, '을', '를') + ' ' + how + '하여 ' + q[0] + '의 자리까지 나타내면?', rd(n, q[1], how)); }
    return many(r, [function(){ var x = ri(r, 1001, 9999) / 1000; return N(jo(nf(x), '을', '를') + ' 반올림하여 소수 첫째 자리까지 나타내면?', (Math.round(x * 10) / 10).toFixed(1)); },
      function(){ var tot = ri(r, 120, 990), per = pk(r, [10, 100]); if (tot % per === 0) tot++; return N('귤 ' + tot + '개를 ' + per + '개씩 상자에 담아 팔아요. 팔 수 있는 상자는 최대 몇 개?', Math.floor(tot / per), { hint: '남는 것은 팔 수 없어요 (버림)' }); },
      function(){ var st = ri(r, 121, 389), per = pk(r, [10, 40]); if (st % per === 0) st++; return N('학생 ' + st + '명이 ' + per + '명씩 타는 버스를 타요. 버스는 적어도 몇 대?', Math.ceil(st / per), { hint: '남는 학생도 타야 해요 (올림)' }); }]);
  } },

{ id:'g5-fracmul', code:'[6수01-09]', area:'num', title:'분수의 곱셈', desc:'분자끼리, 분모끼리 곱하고 약분해요.',
  gen:function(L, r){
    var a, b, c, d;
    if (L === 1){ b = ri(r, 2, 12); a = ri(r, 1, b - 1); c = ri(r, 2, 9); return r() < .5 ? N(a + '/' + b + ' × ' + c + ' =', fr(a * c, b), { alt: fa(a * c, b), hint: '약분해서 써요' }) : N(c + ' × ' + a + '/' + b + ' =', fr(a * c, b), { alt: fa(a * c, b) }); }
    if (L === 2){ b = ri(r, 2, 10); a = ri(r, 1, b - 1); d = ri(r, 2, 10); c = ri(r, 1, d - 1); return N(a + '/' + b + ' × ' + c + '/' + d + ' =', fr(a * c, b * d), { alt: fa(a * c, b * d) }); }
    b = ri(r, 2, 6); a = ri(r, 1, b - 1); d = ri(r, 2, 6); c = ri(r, 1, d - 1); var w1 = ri(r, 1, 3), w2 = ri(r, 1, 2);
    if (r() < .5){ var k = ri(r, 2, 6); return N(mx(w1, a, b) + ' × ' + k + ' =', fr((w1 * b + a) * k, b), { alt: fa((w1 * b + a) * k, b), hint: '대분수를 가분수로 바꿔요' }); }
    var nu = (w1 * b + a) * (w2 * d + c), de = b * d; return N(mx(w1, a, b) + ' × ' + mx(w2, c, d) + ' =', fr(nu, de), { alt: fa(nu, de), hint: '가분수로 답해요' });
  } },

{ id:'g5-congruent', code:'[6수03-01]', area:'geo', title:'합동', desc:'모양과 크기가 같은 두 도형에서 대응하는 변과 각을 찾아요.',
  gen:function(L, r){
    var svg = triPair(), V = [['ㄱㄴ', 'ㄹㅁ'], ['ㄴㄷ', 'ㅁㅂ'], ['ㄷㄱ', 'ㅂㄹ']], A = [['ㄱㄴㄷ', 'ㄹㅁㅂ'], ['ㄴㄷㄱ', 'ㅁㅂㄹ'], ['ㄷㄱㄴ', 'ㅂㄹㅁ']];
    if (L === 1){ var v = pk(r, V), s = ri(r, 3, 15); return N('두 삼각형은 합동이에요. 변 ' + v[0] + '이 ' + s + ' cm이면 변 ' + v[1] + '은?', s, { svg: svg, hint: '대응변의 길이는 같아요' }); }
    if (L === 2){ if (r() < .5){ var a = pk(r, A), x = ri(r, 30, 100); return N('합동인 두 삼각형에서 각 ' + a[0] + '이 ' + x + '°이면 각 ' + a[1] + '은?', x, { svg: svg }); }
      var p = ri(r, 30, 80), q = ri(r, 30, 150 - p); return N('합동인 두 삼각형에서 각 ㄱ = ' + p + '°, 각 ㄴ = ' + q + '°이면 각 ㅂ은?', 180 - p - q, { svg: svg, hint: '각 ㅂ은 각 ㄷ과 대응해요' }); }
    var s1 = ri(r, 3, 12), s2 = ri(r, 3, 12), s3 = ri(r, Math.abs(s1 - s2) + 1, s1 + s2 - 1);
    return r() < .5 ? N('합동인 두 삼각형의 세 변이 ' + s1 + ', ' + s2 + ', ' + s3 + ' cm예요. 두 삼각형의 둘레의 합은?', 2 * (s1 + s2 + s3), { svg: svg })
      : N('삼각형 ㄱㄴㄷ의 둘레는 ' + (s1 + s2 + s3) + ' cm예요. 변 ㄹㅁ = ' + s1 + ' cm, 변 ㅁㅂ = ' + s2 + ' cm이면 변 ㄷㄱ은?', s3, { svg: svg });
  } },

{ id:'g5-sym', code:'[6수03-02]', area:'geo', title:'선대칭도형과 점대칭도형', desc:'접어서 겹치거나, 180° 돌려서 겹치는 도형이에요.',
  gen:function(L, r){
    var SY = [['정삼각형', '선대칭도형만', 3], ['정사각형', '둘 다', 4], ['직사각형', '둘 다', 2], ['평행사변형', '점대칭도형만', 0], ['이등변삼각형', '선대칭도형만', 1], ['정오각형', '선대칭도형만', 5],
      ['정육각형', '둘 다', 6], ['마름모', '둘 다', 2], ['원', '둘 다', 0], ['정팔각형', '둘 다', 8], ['직각삼각형(두 변이 다른)', '둘 다 아님', 0]];
    var cats = ['선대칭도형만', '점대칭도형만', '둘 다', '둘 다 아님'];
    if (L === 1){ var s = pk(r, SY.slice(0, 10)), lineQ = r() < .5, isLine = s[1] === '선대칭도형만' || s[1] === '둘 다', isPt = s[1] === '점대칭도형만' || s[1] === '둘 다';
      return CH(r, jo(s[0], '은', '는') + ' ' + (lineQ ? '선대칭도형' : '점대칭도형') + '일까요?', (lineQ ? isLine : isPt) ? '예' : '아니요', ['예', '아니요'], null, true); }
    if (L === 2){ var t = pk(r, SY); return CH(r, jo(t[0], '은', '는') + ' 어떤 도형일까요?', t[1], cats, null, true); }
    var u = pk(r, SY.filter(function(x){ return x[2] > 0; }));
    if (r() < .5) return N(u[0] + '의 대칭축은 몇 개일까요?', u[2]);
    var len = ri(r, 3, 12); return N('선대칭도형에서 대칭축과 한 점 사이가 ' + len + ' cm이면, 그 점과 대응점 사이는?', 2 * len, { hint: '대칭축이 가운데를 나눠요' });
  } },

{ id:'g5-decmul', code:'[6수01-13]', area:'num', title:'소수의 곱셈', desc:'자연수처럼 곱하고 소수점을 찍어요.',
  gen:function(L, r){
    var a, b;
    if (L === 1){ a = ri(r, 2, 99) / 10; b = ri(r, 2, 9); if (a * 10 % 10 === 0) a += .1; return r() < .5 ? N(nf(a) + ' × ' + b + ' =', nf(a * b)) : N(b + ' × ' + nf(a) + ' =', nf(a * b)); }
    if (L === 2){ if (r() < .5){ a = ri(r, 11, 59) / 10; b = ri(r, 2, 9) / 10; return N(nf(a) + ' × ' + nf(b) + ' =', nf(Math.round(a * 10 * b * 10) / 100)); }
      a = ri(r, 11, 99) / 100; b = ri(r, 2, 9); return N(nf(a) + ' × ' + b + ' =', nf(Math.round(a * 100 * b) / 100)); }
    a = ri(r, 101, 999) / 100; b = ri(r, 11, 49) / 10; if (Math.round(a * 100) % 10 === 0) a += .01;
    if (r() < .3){ var c = ri(r, 11, 99) / 100, d = ri(r, 2, 9) / 10; return N(nf(c) + ' × ' + nf(d) + ' =', nf(Math.round(c * 100 * d * 10) / 1000), { hint: '소수점 아래 자리 수를 더해요' }); }
    return N(nf(a) + ' × ' + nf(b) + ' =', nf(Math.round(a * 100) * Math.round(b * 10) / 1000));
  } },

{ id:'g5-cuboid', code:'[6수03-03]', area:'geo', title:'직육면체와 정육면체', desc:'면, 모서리, 꼭짓점과 그 성질을 알아요.',
  gen:function(L, r){
    function boxSvg(a, b, c){ var k = 6, A = a * k, C = c * k, B = b * k * .5, x0 = 12, y0 = 10 + B, s = '';
      s += R(x0, y0, A, C, LF, 2) + Pg([[x0, y0], [x0 + B, y0 - B], [x0 + A + B, y0 - B], [x0 + A, y0]], MF, 2) + Pg([[x0 + A, y0], [x0 + A + B, y0 - B], [x0 + A + B, y0 - B + C], [x0 + A, y0 + C]], DF, 2);
      s += Ln(x0, y0 + C, x0 + B, y0 + C - B, 1, '3 3') + Ln(x0 + B, y0 + C - B, x0 + B, y0 - B, 1, '3 3') + Ln(x0 + B, y0 + C - B, x0 + A + B, y0 + C - B, 1, '3 3');
      return SV(A + B + 30, C + B + 24, s + T(x0 + A / 2, y0 + C + 14, a + 'cm', 10) + T(x0 + A + B + 3, y0 - B + C / 2 + 4, c + 'cm', 10, 'start') + T(x0 + A + B / 2 + 6, y0 - B / 2 + 2, b + 'cm', 10, 'start')); }
    if (L === 1){ var F = [['직육면체의 면은 몇 개?', 6], ['직육면체의 모서리는 몇 개?', 12], ['직육면체의 꼭짓점은 몇 개?', 8], ['정육면체의 면은 몇 개?', 6], ['정육면체의 모서리는 몇 개?', 12], ['정육면체의 꼭짓점은 몇 개?', 8], ['직육면체에서 한 면과 수직인 면은 몇 개?', 4], ['직육면체에서 서로 평행한 면은 몇 쌍?', 3]];
      if (r() < .5){ var f = pk(r, F); return N(f[0], f[1]); } var e = ri(r, 2, 15); return N('한 모서리가 ' + e + 'cm인 정육면체의 모든 모서리 길이의 합은?', 12 * e); }
    var a = ri(r, 3, 15), b = ri(r, 2, 10), c = ri(r, 2, 10);
    if (L === 2) return N('그림 직육면체의 모든 모서리 길이의 합은 몇 cm?', 4 * (a + b + c), { svg: boxSvg(a, b, c), hint: '같은 길이 모서리가 4개씩' });
    var G = [['직육면체 겨냥도에서 보이는 모서리는 몇 개?', 9], ['직육면체 겨냥도에서 보이지 않는 모서리는 몇 개?', 3], ['직육면체 겨냥도에서 보이지 않는 꼭짓점은 몇 개?', 1], ['직육면체 겨냥도에서 보이는 면은 몇 개?', 3], ['직육면체 전개도는 면 몇 개로 이루어져 있을까요?', 6]];
    if (r() < .4){ var g = pk(r, G); return N(g[0], g[1], { svg: boxSvg(6, 4, 4) }); }
    var e2 = ri(r, 2, 15); return N('모든 모서리 길이의 합이 ' + 12 * e2 + 'cm인 정육면체의 한 모서리는?', e2);
  } },

{ id:'g5-avg', code:'[6수04-01]', area:'data', title:'평균', desc:'자료를 모두 더해 자료의 수로 나눠요.',
  gen:function(L, r){
    var n = L === 1 ? pk(r, [3, 4]) : 5, m = ri(r, L === 1 ? 4 : 10, L === 1 ? 20 : 40), v = [], s = 0, i;
    for (i = 0; i < n - 1; i++){ v.push(m + ri(r, -3, 3) * (L === 1 ? 1 : 2)); s += v[i]; } v.push(m * n - s); if (v[n - 1] <= 0){ v = v.map(function(){ return m; }); }
    if (L === 1) return N(v.join(', ') + '의 평균은?', m);
    var who = pk(r, NAMES), what = pk(r, [['줄넘기 기록', '번'], ['읽은 책', '권'], ['받은 칭찬 스티커', '장'], ['훌라후프 기록', '번']]);
    if (L === 2) return N(who + '의 ' + what[0] + ': ' + v.join(', ') + '. 평균은 몇 ' + what[1] + '?', m);
    var k = ri(r, 0, n - 1), shown = v.slice(); shown[k] = '□';
    return N(shown.join(', ') + '의 평균이 ' + m + '일 때 □는?', v[k], { hint: '평균 × 개수 = 합' });
  } },

{ id:'g5-chance', code:'[6수04-04]', area:'data', title:'가능성을 말로 나타내기', desc:'불가능하다 ~ 확실하다로 말해요.',
  gen:function(L, r){
    var red, blue, box = pk(r, BOX), kind = pk(r, ['빨간 공', '흰 바둑돌', '당첨 제비', '노란 구슬']);
    if (L === 1){ var t = ri(r, 0, 2), n = ri(r, 2, 10); red = t === 0 ? 0 : (t === 1 ? n : n / 2); if (t === 2 && n % 2) { n++; red = n / 2; }
      return CH(r, box + '에 ' + kind + ' ' + red + '개, 다른 것 ' + (n - red) + '개. ' + jo(kind, '을', '를') + ' 꺼낼 가능성은?', chanceWord(red, n), ['불가능하다', '반반이다', '확실하다'], null, true); }
    if (L === 2){ var N2 = ri(r, 4, 12); red = ri(r, 0, N2); var ans = chanceWord(red, N2), opts = CW.filter(function(x){ return x !== ans; }); opts = sh(r, opts).slice(0, 3).concat([ans]);
      return CH(r, box + '에 ' + kind + ' ' + red + '개, 다른 것 ' + (N2 - red) + '개. ' + jo(kind, '을', '를') + ' 꺼낼 가능성은?', ans, CW.filter(function(x){ return opts.indexOf(x) >= 0; }), null, true); }
    var a1 = ri(r, 1, 6), b1 = ri(r, 1, 6), a2 = ri(r, 1, 6), b2 = ri(r, 1, 6), p1 = a1 / (a1 + b1), p2 = a2 / (a2 + b2);
    var ans2 = Math.abs(p1 - p2) < 1e-9 ? '같아요' : (p1 > p2 ? '가' : '나');
    return CH(r, '가: 빨강 ' + a1 + ', 파랑 ' + b1 + ' / 나: 빨강 ' + a2 + ', 파랑 ' + b2 + '. 빨간 공이 나올 가능성이 큰 쪽은?', ans2, ['가', '나', '같아요'], null, true);
  } },

{ id:'g5-chance2', code:'[6수04-05]', area:'data', title:'가능성을 수로 나타내기', desc:'불가능하면 0, 반반이면 1/2, 확실하면 1',
  gen:function(L, r){
    var opts = ['0', '1/2', '1'];
    var S1 = [['주사위를 던져 7이 나올 가능성', '0'], ['동전을 던져 그림 면이 나올 가능성', '1/2'], ['주사위를 던져 6 이하의 수가 나올 가능성', '1'], ['주사위를 던져 짝수가 나올 가능성', '1/2'],
      ['주사위를 던져 홀수가 나올 가능성', '1/2'], ['월요일 다음 날이 화요일일 가능성', '1'], ['1월 다음 달이 3월일 가능성', '0'], ['주사위를 던져 0이 나올 가능성', '0'], ['주사위를 던져 4 이상의 수가 나올 가능성', '1/2'], ['동전 2개를 던져 그림 면이 3개 나올 가능성', '0']];
    if (L === 1){ var s = pk(r, S1); return CH(r, s[0] + '은?', s[1], opts, null, true); }
    var n = pk(r, [2, 4, 6, 8, 10]), t = ri(r, 0, 2), k = t === 0 ? 0 : (t === 1 ? n / 2 : n), col = pk(r, ['빨간', '파란', '노란', '흰']);
    if (L === 2) return CH(r, '공 ' + n + '개 중 ' + col + ' 공이 ' + k + '개. ' + col + ' 공을 꺼낼 가능성은?', t === 0 ? '0' : (t === 1 ? '1/2' : '1'), opts, null, true);
    var m = pk(r, [4, 6, 8, 10]), cards = [], cond = pk(r, [['짝수', function(x){ return x % 2 === 0; }], ['홀수', function(x){ return x % 2 === 1; }], [m + ' 이하인 수', function(x){ return x <= m; }], [(m + 1) + ' 이상인 수', function(x){ return x > m; }]]);
    var cnt = 0; for (var i = 1; i <= m; i++) if (cond[1](i)) cnt++;
    return CH(r, '1부터 ' + m + '까지 수 카드 ' + m + '장 중 한 장을 뽑을 때 ' + cond[0] + '가 나올 가능성은?', cnt === 0 ? '0' : (cnt === m ? '1' : '1/2'), opts, null, true);
  } },

{ id:'g5-predict', code:'[6수04-06]', area:'data', title:'가능성을 예상하고 판단하기', desc:'회전판과 실험 결과로 가능성을 예상해요.',
  gen:function(L, r){
    if (L <= 2){ var n = L === 1 ? 2 : 3, parts = sh(r, L === 1 ? [1, 3] : [1, 2, 3]).map(function(x){ return x * ri(r, 1, 1); }), lab = sh(r, ['가', '나', '다', '라']).slice(0, n), most = r() < .5 || L === 1;
        var idx = parts.indexOf(most ? Math.max.apply(null, parts) : Math.min.apply(null, parts));
        return CH(r, '회전판을 돌릴 때 화살이 멈출 가능성이 가장 ' + (most ? '높은' : '낮은') + ' 칸은? (' + lab.join('·') + ')', lab[idx], lab, { svg: spinSvg(parts, lab), hint: '넓은 칸일수록 잘 멈춰요' }); }
    var tot = pk(r, [10, 20]), a = ri(r, 1, tot - 1), col = pk(r, [['빨강', '파랑'], ['흰색', '검은색'], ['노랑', '초록']]), more = pk(r, [2, 3, 5]);
    if (r() < .5) return CH(r, '공을 ' + tot + '번 꺼냈다 넣었더니 ' + col[0] + ' ' + a + '번, ' + col[1] + ' ' + (tot - a) + '번. 다음에 나올 가능성이 더 높은 색은?', 2 * a === tot ? '비슷해요' : (2 * a > tot ? col[0] : col[1]), [col[0], col[1], '비슷해요'], null, true);
    return N('공을 ' + tot + '번 꺼냈다 넣었더니 ' + col[0] + ' ' + a + '번. 같은 방법으로 ' + tot * more + '번 하면 ' + col[0] + '은 약 몇 번?', a * more);
  } }
];

/* =================== 6학년 =================== */
var PNK = ['', '', '', '삼각', '사각', '오각', '육각', '칠각', '팔각', '구각', '십각'];
function gridNumSvg(g){ var rows = g.length, cols = g[0].length, s = 30, b = '';
  for (var i = 0; i < rows; i++) for (var j = 0; j < cols; j++){ if (!g[i][j]) continue; b += R(8 + j * s, 8 + i * s, s, s, LF, 1.5) + T(8 + j * s + s / 2, 8 + i * s + 20, g[i][j], 14, 'middle', true); }
  return SV(cols * s + 16, rows * s + 30, b + T(8 + cols * s / 2, rows * s + 26, '▲ 앞', 10)); }
function makeGrid(r, rows, cols, maxH){ var g = [], i, j; for (i = 0; i < rows; i++){ g.push([]); for (j = 0; j < cols; j++) g[i].push(ri(r, 0, maxH)); }
  if (!g[rows - 1].some(function(x){ return x; })) g[rows - 1][0] = 1; for (j = 0; j < cols; j++){ var any = false; for (i = 0; i < rows; i++) if (g[i][j]) any = true; if (!any) g[ri(r, 0, rows - 1)][j] = ri(r, 1, maxH); }
  if (g[0][0] === 0 && g[0][1] === 0) g[0][0] = 1; return g; }
function sum2(g){ return g.reduce(function(s, row){ return s + row.reduce(function(a, b){ return a + b; }, 0); }, 0); }
function bandSvg(items, lab, pie){ var b = '', acc = 0, fills = [LF, MF, '#fff', DF, LF];
  // ? 로 가린 칸은 100에서 나머지를 뺀 만큼 그려요
  var known = lab.reduce(function(s, v){ return v === '?' ? s : s + v; }, 0), pct = lab.map(function(v){ return v === '?' ? 100 - known : v; });
  if (!pie){ items.forEach(function(it, i){ var w = pct[i] * 2.2; b += R(5 + acc * 2.2, 8, w, 40, fills[i % 5], 1.5) + T(5 + acc * 2.2 + w / 2, 25, it, 10) + T(5 + acc * 2.2 + w / 2, 41, lab[i] === '?' ? '?' : pct[i] + '%', 10); acc += pct[i]; }); return SV(230, 56, b); }
  items.forEach(function(it, i){ var a0 = acc * 3.6, a1 = (acc + pct[i]) * 3.6, A = polar(65, 65, 58, a0), B = polar(65, 65, 58, a1), M = polar(65, 65, 34, (a0 + a1) / 2);
    b += Pa('M65,65 L' + f1(A[0]) + ',' + f1(A[1]) + ' A58,58 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + f1(B[0]) + ',' + f1(B[1]) + ' Z', fills[i % 5]) + T(M[0], M[1], it, 9) + T(M[0], M[1] + 11, pct[i] + '%', 9); acc += pct[i]; });
  return SV(130, 130, b); }
function pcts(r, n){ while (true){ var p = [], left = 20 - n * 2; for (var i = 0; i < n - 1; i++){ var x = ri(r, 0, Math.min(left, 8)); p.push((x + 2) * 5); left -= x; } p.push((left + 2) * 5); if (p.every(function(v){ return v >= 10; })) return sh(r, p); } }

var G6 = [
{ id:'g6-divfrac', code:'[6수01-10]', area:'num', title:'(자연수) ÷ (자연수)의 몫을 분수로', desc:'a ÷ b = a/b',
  gen:function(L, r){
    var a, b;
    if (L === 1){ b = ri(r, 2, 12); a = ri(r, 1, b - 1); return N(a + ' ÷ ' + b + ' =', fr(a, b), { alt: fa(a, b), hint: '나누는 수가 분모예요' }); }
    if (L === 2){ b = ri(r, 2, 9); a = ri(r, b + 1, 4 * b); if (a % b === 0) a++; return N(a + ' ÷ ' + b + ' =', fr(a, b), { alt: fa(a, b), hint: '가분수로 써요' }); }
    b = ri(r, 3, 12); a = ri(r, 1, b + 5); if (a % b === 0) a++;
    return many(r, [function(){ return N('리본 ' + a + ' m를 ' + b + '명이 똑같이 나누면 한 명은 몇 m?', fr(a, b), { alt: fa(a, b) }); },
      function(){ return N('□ ÷ ' + b + ' = ' + a + '/' + b, a); }, function(){ return N('물 ' + a + ' L를 병 ' + b + '개에 똑같이 담으면 한 병에 몇 L?', fr(a, b), { alt: fa(a, b) }); }]);
  } },

{ id:'g6-fracdiv1', code:'[6수01-11]', area:'num', title:'(분수) ÷ (자연수)', desc:'분모에 자연수를 곱하거나, 분자를 나눠요.',
  gen:function(L, r){
    var b = ri(r, 2, 11), k = ri(r, 2, 5), a;
    if (L === 1){ a = k * ri(r, 1, Math.max(1, Math.floor((b - 1) / k))); if (a >= b) b = a + 1; return N(a + '/' + b + ' ÷ ' + k + ' =', fr(a / k, b), { alt: fa(a / k, b), hint: '분자를 ' + k + '로 나눠요' }); }
    if (L === 2){ a = ri(r, 1, b - 1); if (a % k === 0) a = a + 1 < b ? a + 1 : a - 1; if (a < 1) a = 1; return N(a + '/' + b + ' ÷ ' + k + ' =', fr(a, b * k), { alt: fa(a, b * k), hint: '× 1/' + k + ' 로 바꿔요' }); }
    var d = ri(r, 2, 6), w = ri(r, 1, 3), n = ri(r, 1, d - 1), top = w * d + n; if (r() < .5) return N(top + '/' + d + ' ÷ ' + k + ' =', fr(top, d * k), { alt: fa(top, d * k) });
    return N(mx(w, n, d) + ' ÷ ' + k + ' =', fr(top, d * k), { alt: fa(top, d * k), hint: '가분수로 바꾼 뒤 나눠요' });
  } },

{ id:'g6-prism', code:'[6수03-05]', area:'geo', title:'각기둥과 각뿔', desc:'면, 모서리, 꼭짓점의 수를 알아요.',
  gen:function(L, r){
    var n = ri(r, 3, 10), parts = [['면', function(n){ return n + 2; }, function(n){ return n + 1; }], ['모서리', function(n){ return 3 * n; }, function(n){ return 2 * n; }], ['꼭짓점', function(n){ return 2 * n; }, function(n){ return n + 1; }]];
    var p = pk(r, parts);
    if (L === 1) return N(PNK[n] + '기둥의 ' + jo(p[0], '은', '는') + ' 몇 개일까요?', p[1](n), { hint: '밑면은 2개, 옆면은 ' + PNK[n] + '형의 변 수만큼' });
    if (L === 2) return N(PNK[n] + '뿔의 ' + jo(p[0], '은', '는') + ' 몇 개일까요?', p[2](n));
    return many(r, [function(){ var names = [PNK[n] + '기둥', PNK[Math.max(3, n - 1)] + '기둥', PNK[Math.min(10, n + 1)] + '기둥', PNK[n] + '뿔'];
        return CH(r, '모서리가 ' + 3 * n + '개인 각기둥의 이름은?', names[0], names.slice(1)); },
      function(){ return N('꼭짓점이 ' + (n + 1) + '개인 각뿔의 면은 몇 개?', n + 1); },
      function(){ return N(PNK[n] + '기둥과 ' + PNK[n] + '뿔의 ' + p[0] + ' 수의 차는?', p[1](n) - p[2](n)); }]);
  } },

{ id:'g6-decdiv1', code:'[6수01-15]', area:'num', title:'(소수) ÷ (자연수)', desc:'자연수의 나눗셈처럼 하고 소수점을 올려 찍어요.',
  gen:function(L, r){
    var k = ri(r, 2, 9), q;
    if (L === 1){ q = ri(r, 11, 99) / 10; return N(nf(q * k) + ' ÷ ' + k + ' =', nf(q)); }
    if (L === 2){ q = ri(r, 11, 99) / 100; return N(nf(Math.round(q * k * 100) / 100) + ' ÷ ' + k + ' =', nf(q), { hint: '몫이 1보다 작으면 0.을 먼저' }); }
    q = ri(r, 101, 999) / 100; k = pk(r, [2, 4, 5, 6, 8]); var a = Math.round(q * k * 100) / 100;
    return N(nf(a) + ' ÷ ' + k + ' =', nf(q));
  } },

{ id:'g6-decq', code:'[6수01-14]', area:'num', title:'(자연수) ÷ (자연수)의 몫을 소수로', desc:'나누어떨어질 때까지 0을 내려 계산해요.',
  gen:function(L, r){
    var b, a;
    if (L === 1){ b = pk(r, [2, 5, 10]); a = ri(r, 1, 49); if (a % b === 0) a++; return N(a + ' ÷ ' + b + ' =', nf(a / b)); }
    if (L === 2){ b = pk(r, [4, 8, 20, 25]); a = ri(r, 1, 60); if (a % b === 0) a++; return N(a + ' ÷ ' + b + ' =', nf(a / b)); }
    b = pk(r, [4, 5, 8, 16, 40]); a = ri(r, 3, 99); if (a % b === 0) a++;
    return r() < .5 ? N('주스 ' + a + ' L를 ' + b + '명이 똑같이 나누면 한 명은 몇 L? (소수로)', nf(a / b)) : N(a + ' ÷ ' + b + '의 몫을 소수로 나타내면?', nf(a / b));
  } },

{ id:'g6-ratio', code:'[6수02-02]', area:'rel', title:'비', desc:'두 수를 나눗셈으로 비교할 때 기호 : 를 써요.',
  gen:function(L, r){
    var a = ri(r, 1, 20), b = ri(r, 1, 20); if (a === b) b++;
    if (L === 1) return many(r, [function(){ return N(a + ' 대 ' + jo(b, '을', '를') + ' 비로 쓰면?', a + ':' + b); }, function(){ return N(jo(String(a), '과', '와') + ' ' + b + '의 비를 쓰면?', a + ':' + b); }]);
    if (L === 2) return many(r, [function(){ return N(b + '에 대한 ' + a + '의 비를 쓰면?', a + ':' + b, { hint: '~에 대한 쪽이 뒤로' }); }, function(){ return N(a + '의 ' + b + '에 대한 비를 쓰면?', a + ':' + b); }]);
    var g = ri(r, 5, 25), bo = ri(r, 5, 25), W = pk(r, [['남학생', '여학생', '명'], ['사과', '배', '개'], ['빨간 색종이', '파란 색종이', '장']]);
    return many(r, [function(){ return N(W[0] + ' ' + g + W[2] + ', ' + W[1] + ' ' + bo + W[2] + '. ' + W[1] + ' 수에 대한 ' + W[0] + ' 수의 비는?', g + ':' + bo, { alt: [fr(g, bo).replace('/', ':')] }); },
      function(){ return N(W[0] + ' ' + g + W[2] + ', ' + W[1] + ' ' + bo + W[2] + '. 전체에 대한 ' + W[1] + ' 수의 비는?', bo + ':' + (g + bo)); },
      function(){ return N(a + ':' + b + '에서 기준량은?', b); }, function(){ return N(a + ':' + b + '에서 비교하는 양은?', a); }]);
  } },

{ id:'g6-rate', code:'[6수02-03]', area:'rel', title:'비율과 백분율', desc:'비율을 분수, 소수, 백분율로 나타내요.',
  gen:function(L, r){
    var EZ = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [3, 10], [7, 10], [9, 20], [7, 25], [3, 20], [11, 20], [9, 25]];
    var e = pk(r, EZ);
    if (L === 1) return r() < .5 ? N(e[0] + ':' + e[1] + '의 비율을 분수로 나타내면?', e[0] + '/' + e[1]) : N(e[0] + ':' + e[1] + '의 비율을 소수로 나타내면?', nf(e[0] / e[1]));
    if (L === 2) return many(r, [function(){ return N(jo(nf(e[0] / e[1]), '을', '를') + ' 백분율로 나타내면 몇 %?', nf(e[0] / e[1] * 100)); }, function(){ return N(e[0] + '/' + jo(e[1], '을', '를') + ' 백분율로 나타내면 몇 %?', nf(e[0] / e[1] * 100)); },
      function(){ var p = ri(r, 1, 99); return N(p + '%를 소수로 나타내면?', nf(p / 100)); }]);
    return many(r, [function(){ var n = pk(r, [20, 25, 40, 50]), k = ri(r, 1, n - 1); return N(n + '명 중 ' + k + '명이 찬성했어요. 찬성한 사람은 몇 %?', nf(k / n * 100)); },
      function(){ var price = ri(r, 2, 20) * 1000, d = pk(r, [10, 20, 25, 30, 50]); return N(price + '원짜리 물건을 ' + d + '% 할인하면 얼마?', price * (100 - d) / 100); },
      function(){ var shot = pk(r, [10, 20, 25]), goal = ri(r, 1, shot - 1); return N('공을 ' + shot + '번 던져 ' + goal + '번 넣었어요. 성공률은 몇 %?', nf(goal / shot * 100)); }]);
  } },

{ id:'g6-band', code:'[6수04-02]', area:'data', title:'띠그래프와 원그래프', desc:'전체에 대한 각 부분의 비율을 읽어요.',
  gen:function(L, r){
    var t = theme(r, 4), p = pcts(r, 4), pie = r() < .5, i = ri(r, 0, 3);
    if (L === 1){ var shown = p.slice(); shown[i] = '?'; if (pie){ var j2 = ri(r, 0, 3); return N(jo(t.items[j2], '은', '는') + ' 전체의 몇 %일까요?', p[j2], { svg: bandSvg(t.items, p, true) }); }
      return N('띠그래프에서 ' + jo(t.items[i], '은', '는') + ' 몇 %일까요?', p[i], { svg: bandSvg(t.items, shown, false), hint: '전체는 100%' }); }
    if (L === 2){ var j = (i + ri(r, 1, 3)) % 4; while ((p[i] % p[j] && p[j] % p[i]) || p[i] === p[j]) { p = pcts(r, 4); }
      var a = p[i] >= p[j] ? i : j, c = a === i ? j : i; if (p[a] % p[c]) return N(jo(t.items[a], '은', '는') + ' ' + t.items[c] + '보다 몇 %p 더 많을까요?', p[a] - p[c], { svg: bandSvg(t.items, p, pie), hint: '큰 비율 - 작은 비율' });
      return N(t.items[a] + '의 비율은 ' + t.items[c] + '의 몇 배일까요?', p[a] / p[c], { svg: bandSvg(t.items, p, pie) }); }
    var tot = pk(r, [200, 300, 400, 500, 600]); return N('전체 ' + tot + '명이면 ' + jo(t.items[i], '을', '를') + ' 고른 사람은 몇 명?', tot * p[i] / 100, { svg: bandSvg(t.items, p, pie) });
  } },

{ id:'g6-surface', code:'[6수03-17]', area:'geo', title:'직육면체 · 정육면체의 겉넓이', desc:'여섯 면의 넓이를 모두 더해요.',
  gen:function(L, r){
    var a = ri(r, 2, 12), b = ri(r, 2, 10), c = ri(r, 2, 10);
    if (L === 1) return N('한 모서리가 ' + a + 'cm인 정육면체의 겉넓이는? (cm²)', 6 * a * a);
    if (L === 2) return N('가로 ' + a + ', 세로 ' + b + ', 높이 ' + c + 'cm 직육면체의 겉넓이는? (cm²)', 2 * (a * b + b * c + c * a), { hint: '(한 꼭짓점에 모인 세 면) × 2' });
    return r() < .5 ? N('겉넓이가 ' + 6 * a * a + 'cm²인 정육면체의 한 모서리는?', a) : N('가로 ' + a + ', 세로 ' + b + 'cm, 겉넓이 ' + 2 * (a * b + b * c + c * a) + 'cm²인 직육면체의 높이는?', c);
  } },

{ id:'g6-vunit', code:'[6수03-18]', area:'geo', title:'부피의 단위', desc:'1 m³ = 1000000 cm³',
  gen:function(L, r){
    var n = ri(r, 1, 9);
    if (L === 1) return r() < .5 ? N(n + ' m³ = ___ cm³', n * 1000000) : N(n * 1000000 + ' cm³ = ___ m³', n);
    if (L === 2){ var d = ri(r, 1, 9); return r() < .5 ? N('0.' + d + ' m³ = ___ cm³', d * 100000) : N(d * 100000 + ' cm³ = ___ m³', '0.' + d); }
    var a = ri(r, 1, 5), b = ri(r, 1, 4), c = pk(r, [50, 100, 200]);
    return N('가로 ' + a + ' m, 세로 ' + b + ' m, 높이 ' + c + ' cm인 직육면체의 부피는 몇 m³?', nf(a * b * c / 100), { hint: '먼저 단위를 m로 맞춰요' });
  } },

{ id:'g6-volume', code:'[6수03-19]', area:'geo', title:'직육면체 · 정육면체의 부피', desc:'(가로) × (세로) × (높이)',
  gen:function(L, r){
    var a = ri(r, 2, 15), b = ri(r, 2, 10), c = ri(r, 2, 10);
    if (L === 1) return N('가로 ' + a + ', 세로 ' + b + ', 높이 ' + c + 'cm 직육면체의 부피는? (cm³)', a * b * c);
    if (L === 2) return r() < .6 ? N('한 모서리가 ' + a + 'cm인 정육면체의 부피는? (cm³)', a * a * a) : N('부피 ' + a * b * c + 'cm³, 가로 ' + a + 'cm, 세로 ' + b + 'cm인 직육면체의 높이는?', c);
    return many(r, [function(){ var s = ri(r, 2, 9); return N('부피가 ' + s * s * s + 'cm³인 정육면체의 한 모서리는?', s); },
      function(){ var k = pk(r, [2, 3]); return N('한 모서리 ' + a + 'cm 정육면체의 모서리를 ' + k + '배로 늘리면 부피는 몇 배?', k * k * k); },
      function(){ return N('1 cm³ 쌓기나무로 가로 ' + a + '개, 세로 ' + b + '개, ' + c + '층을 쌓았어요. 부피는? (cm³)', a * b * c); }]);
  } },

{ id:'g6-fracdiv2', code:'[6수01-11]', area:'num', title:'(분수) ÷ (분수), (자연수) ÷ (분수)', desc:'나누는 분수를 뒤집어 곱해요.',
  gen:function(L, r){
    var a, b, c, d;
    if (L === 1){ d = ri(r, 3, 13); c = ri(r, 1, Math.floor((d - 1) / 2)); a = c * ri(r, 1, Math.floor((d - 1) / c)); return N(a + '/' + d + ' ÷ ' + c + '/' + d + ' =', a / c, { hint: '분모가 같으면 분자끼리 나눠요' }); }
    if (L === 2){ b = ri(r, 2, 9); a = ri(r, 1, b - 1); d = ri(r, 2, 9); c = ri(r, 1, d - 1); return N(a + '/' + b + ' ÷ ' + c + '/' + d + ' =', fr(a * d, b * c), { alt: fa(a * d, b * c), hint: '× ' + d + '/' + c }); }
    return many(r, [function(){ var n = ri(r, 2, 9), q = ri(r, 2, 7), p = ri(r, 1, q - 1); return N(n + ' ÷ ' + p + '/' + q + ' =', fr(n * q, p), { alt: fa(n * q, p) }); },
      function(){ var w = ri(r, 1, 3), q = ri(r, 2, 6), p = ri(r, 1, q - 1), dd = ri(r, 2, 8), cc = ri(r, 1, dd - 1); return N(mx(w, p, q) + ' ÷ ' + cc + '/' + dd + ' =', fr((w * q + p) * dd, q * cc), { alt: fa((w * q + p) * dd, q * cc), hint: '가분수로 바꿔 계산해요' }); },
      function(){ var q = ri(r, 2, 6), p = ri(r, 1, q - 1), n = p * ri(r, 2, 6); return N('물 ' + n + ' L를 ' + p + '/' + q + ' L씩 병에 담으면 몇 병?', n * q / p); }]);
  } },

{ id:'g6-decdiv2', code:'[6수01-15]', area:'num', title:'(소수) ÷ (소수), (자연수) ÷ (소수)', desc:'나누는 수와 나누어지는 수의 소수점을 똑같이 옮겨요.',
  gen:function(L, r){
    var d, q;
    if (L === 1){ d = ri(r, 2, 9) / 10; q = ri(r, 2, 15); return N(nf(Math.round(d * q * 10) / 10) + ' ÷ ' + nf(d) + ' =', q); }
    if (L === 2){ if (r() < .5){ d = ri(r, 11, 49) / 10; q = ri(r, 2, 9); return N(nf(Math.round(d * q * 10) / 10) + ' ÷ ' + nf(d) + ' =', q); }
      d = pk(r, [0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2.5]); var n = ri(r, 1, 12); q = n / d; if (q % 1){ n = 3; d = 0.25; q = 12; } return N(n + ' ÷ ' + nf(d) + ' =', nf(q)); }
    d = ri(r, 11, 49) / 10; q = ri(r, 11, 99) / 10; return N(nf(Math.round(d * q * 100) / 100) + ' ÷ ' + nf(d) + ' =', nf(q), { hint: '몫도 소수일 수 있어요' });
  } },

{ id:'g6-cubes', code:'[6수03-09]', area:'geo', title:'쌓기나무의 개수', desc:'위에서 본 모양에 쓴 수를 보고 개수를 세어요.',
  gen:function(L, r){
    var g = L === 1 ? makeGrid(r, 2, 2, 3) : makeGrid(r, 3, 3, L === 2 ? 3 : 4), who = pk(r, NAMES), svg = gridNumSvg(g), tot = sum2(g);
    function cntAt(f){ var c = 0; g.forEach(function(row){ row.forEach(function(h){ if (h >= f) c++; }); }); return c; }
    if (L === 1) return r() < .6 ? N(jo(who, '이', '가') + ' 쌓은 쌓기나무는 모두 몇 개?', tot, { svg: svg, hint: '칸에 쓴 수는 그 자리에 쌓은 개수' }) : N(who + '의 쌓기나무에서 1층은 몇 개?', cntAt(1), { svg: svg });
    if (L === 2) return r() < .6 ? N(jo(who, '이', '가') + ' 쌓은 쌓기나무는 모두 몇 개?', tot, { svg: svg }) : N(who + '의 쌓기나무에서 2층에 있는 것은 몇 개?', cntAt(2), { svg: svg });
    var mxh = Math.max.apply(null, g.map(function(row){ return Math.max.apply(null, row); }));
    return many(r, [function(){ return N(who + '의 쌓기나무에서 3층 이상에 있는 것은 몇 개?', g.reduce(function(s, row){ return s + row.reduce(function(a, h){ return a + Math.max(0, h - 2); }, 0); }, 0), { svg: svg }); },
      function(){ return N(who + '의 쌓기나무로 3×3×' + mxh + ' 직육면체를 만들려면 몇 개 더?', 9 * mxh - tot, { svg: svg }); },
      function(){ return N(jo(who, '이', '가') + ' 쌓은 쌓기나무는 모두 몇 개?', tot, { svg: svg }); }]);
  } },

{ id:'g6-views', code:'[6수03-10]', area:'geo', title:'위 · 앞 · 옆에서 본 모양', desc:'쌓은 모양을 여러 방향에서 본 칸 수를 세어요.',
  gen:function(L, r){
    var g = L === 1 ? makeGrid(r, 2, 2, 3) : makeGrid(r, 3, 3, 3), rows = g.length, cols = g[0].length, who = pk(r, NAMES), svg = gridNumSvg(g), i, j;
    var front = 0, side = 0, top = 0; for (j = 0; j < cols; j++){ var m = 0; for (i = 0; i < rows; i++) m = Math.max(m, g[i][j]); front += m; }
    for (i = 0; i < rows; i++){ side += Math.max.apply(null, g[i]); for (j = 0; j < cols; j++) if (g[i][j]) top++; }
    if (L === 1) return r() < .5 ? N(who + '의 쌓기나무를 위에서 보면 몇 칸으로 보일까요?', top, { svg: svg }) : N(who + '의 쌓기나무를 앞에서 보면 몇 칸으로 보일까요?', front, { svg: svg, hint: '세로줄마다 가장 높은 층' });
    if (L === 2) return N(who + '의 쌓기나무를 앞에서 보면 몇 칸으로 보일까요?', front, { svg: svg, hint: '세로줄마다 가장 높은 층' });
    return r() < .5 ? N(who + '의 쌓기나무를 오른쪽 옆에서 보면 몇 칸?', side, { svg: svg, hint: '가로줄마다 가장 높은 층' }) : N(who + '의 쌓기나무를 위에서 보면 몇 칸으로 보일까요?', top, { svg: svg });
  } },

{ id:'g6-prop', code:'[6수02-04]', area:'rel', title:'비례식', desc:'외항의 곱 = 내항의 곱',
  gen:function(L, r){
    var a = ri(r, 1, 9), b = ri(r, 2, 9), k = ri(r, 2, 6);
    if (a === b) b++;
    if (L === 1) return r() < .5 ? N(a + ':' + b + ' = ' + a * k + ':□', b * k) : N(a + ':' + b + ' = □:' + b * k, a * k);
    if (L === 2) return r() < .5 ? N('□:' + b * k + ' = ' + a + ':' + b, a * k, { hint: '외항의 곱 = 내항의 곱' }) : N(a * k + ':□ = ' + a + ':' + b, b * k);
    var W = pk(r, [['설탕', '물', '컵'], ['밀가루', '우유', '컵'], ['빨간 물감', '흰 물감', '방울']]);
    return many(r, [function(){ return N(W[0] + ' ' + a + W[2] + '에 ' + W[1] + ' ' + b + W[2] + '. ' + W[0] + ' ' + a * k + W[2] + '이면 ' + W[1] + '는 몇 ' + W[2] + '?', b * k); },
      function(){ var x = ri(r, 2, 9) * 10; return N('지도에서 1 cm가 실제 ' + x + ' m예요. 지도에서 ' + a + ' cm는 실제 몇 m?', a * x); },
      function(){ return N(a * k + ':' + jo(b * k, '을', '를') + ' 가장 간단한 자연수의 비로 쓰면?', fr(a, b).indexOf('/') > 0 ? fr(a, b).replace('/', ':') : fr(a, b) + ':1', { hint: '최대공약수로 나눠요' }); }]);
  } },

{ id:'g6-share', code:'[6수02-05]', area:'rel', title:'비례배분', desc:'전체를 주어진 비로 나눠요.',
  gen:function(L, r){
    var a = ri(r, 1, 5), b = ri(r, 1, 6); if (a === b) b++; var u = L === 1 ? ri(r, 2, 6) : (L === 2 ? ri(r, 5, 20) : ri(r, 10, 60) * 10), tot = (a + b) * u, first = r() < .5;
    if (L < 3) return N(jo(tot, '을', '를') + ' ' + a + ':' + ro(b) + ' 나누면 ' + (first ? '앞' : '뒤') + '의 양은?', (first ? a : b) * u, { hint: '전체 × ' + (first ? a : b) + '/' + (a + b) });
    var who = sh(r, NAMES).slice(0, 2);
    return N(jo(who[0], '과', '와') + ' ' + who[1] + '가 ' + tot + '원을 ' + a + ':' + ro(b) + ' 나누면 ' + jo(who[first ? 0 : 1], '은', '는') + ' 얼마?', (first ? a : b) * u);
  } },

{ id:'g6-pi', code:'[6수03-15]', area:'geo', title:'원주율', desc:'(원주) ÷ (지름) = 원주율, 약 3.14',
  gen:function(L, r){
    var d = ri(r, 2, 30);
    if (L === 1) return N('지름 ' + d + ' cm, 원주 ' + nf(d * 3.14) + ' cm인 원의 원주율은?', '3.14', { hint: '원주 ÷ 지름' });
    if (L === 2) return r() < .5 ? N('원주가 ' + nf(d * 3.14) + ' cm인 원의 지름은? (원주율 3.14)', d) : N('원주가 ' + d * 3 + ' cm인 원의 지름은? (원주율 3)', d);
    return many(r, [function(){ return CH(r, '지름이 ' + d + ' cm인 원과 ' + (d + 10) + ' cm인 원의 원주율을 비교하면?', '같아요', ['큰 원이 커요', '작은 원이 커요'], null); },
      function(){ return N('원주가 ' + nf(d * 3.1) + ' cm, 지름이 ' + d + ' cm예요. 원주율을 반올림하여 소수 첫째 자리까지?', '3.1'); },
      function(){ return N('지름 ' + d + ' cm인 바퀴가 한 바퀴 굴러간 거리는? (원주율 3)', d * 3); }]);
  } },

{ id:'g6-circle', code:'[6수03-16]', area:'geo', title:'원주와 원의 넓이', desc:'원주 = 지름 × 원주율, 넓이 = 반지름 × 반지름 × 원주율',
  gen:function(L, r){
    var rr = ri(r, 2, 15);
    if (L === 1) return r() < .5 ? N('지름이 ' + 2 * rr + ' cm인 원의 원주는? (원주율 3.14)', nf(2 * rr * 3.14)) : N('반지름이 ' + rr + ' cm인 원의 원주는? (원주율 3)', 6 * rr);
    if (L === 2) return r() < .5 ? N('반지름이 ' + rr + ' cm인 원의 넓이는? (원주율 3.14, cm²)', nf(rr * rr * 3.14)) : N('지름이 ' + 2 * rr + ' cm인 원의 넓이는? (원주율 3, cm²)', 3 * rr * rr);
    return many(r, [function(){ return N('반지름 ' + rr + ' cm인 반원의 넓이는? (원주율 3.14, cm²)', nf(rr * rr * 3.14 / 2)); },
      function(){ return N('원주가 ' + 6 * rr + ' cm인 원의 넓이는? (원주율 3, cm²)', 3 * rr * rr, { hint: '먼저 반지름을 구해요' }); },
      function(){ return N('한 변이 ' + 2 * rr + ' cm인 정사각형 안에 꼭 맞는 원의 넓이는? (원주율 3)', 3 * rr * rr); }]);
  } },

{ id:'g6-solids', code:'[6수03-07]', area:'geo', title:'원기둥 · 원뿔 · 구', desc:'둥근 입체도형의 구성 요소를 알아요.',
  gen:function(L, r){
    var names = ['원기둥', '원뿔', '구', '각기둥'];
    var D = [['밑면이 2개이고 원 모양, 옆면이 굽은 면인 입체도형은?', '원기둥'], ['밑면이 1개인 원이고 뾰족한 꼭짓점이 있는 입체도형은?', '원뿔'], ['어느 방향에서 봐도 원 모양인 입체도형은?', '구'],
      ['직사각형을 한 변을 기준으로 한 바퀴 돌리면?', '원기둥'], ['직각삼각형을 한 변을 기준으로 한 바퀴 돌리면?', '원뿔'], ['반원을 지름을 기준으로 한 바퀴 돌리면?', '구'],
      ['음료수 캔과 같은 모양의 입체도형은?', '원기둥'], ['고깔모자와 같은 모양의 입체도형은?', '원뿔'], ['농구공과 같은 모양의 입체도형은?', '구'], ['옆면이 모두 직사각형이고 밑면이 다각형인 입체도형은?', '각기둥']];
    if (L === 1){ var d = pk(r, D); return CH(r, d[0], d[1], names, null, true); }
    var h = ri(r, 3, 15), rr = ri(r, 2, 10), l = ri(r, rr + 2, rr + 10);
    if (L === 2) return many(r, [function(){ return N('밑면 반지름 ' + rr + ' cm 원기둥의 전개도에서 옆면의 가로는? (원주율 3)', 6 * rr, { hint: '옆면의 가로 = 밑면의 둘레' }); },
      function(){ return N('높이가 ' + h + ' cm인 원기둥의 전개도에서 옆면의 세로는?', h); }, function(){ return N('반지름이 ' + rr + ' cm인 구의 지름은?', 2 * rr); }]);
    return many(r, [function(){ return N('반지름 ' + rr + ' cm, 높이 ' + h + ' cm 원기둥을 앞에서 본 모양의 넓이는? (cm²)', 2 * rr * h, { hint: '앞에서 보면 직사각형' }); },
      function(){ return N('밑면 지름 ' + 2 * rr + ' cm, 모선 ' + l + ' cm인 원뿔을 앞에서 본 삼각형의 둘레는?', 2 * rr + 2 * l); },
      function(){ return N('밑면 반지름 ' + rr + ' cm, 높이 ' + h + ' cm 원기둥 전개도의 옆면 넓이는? (원주율 3)', 6 * rr * h); }]);
  } }
];

/* 분수는 '6분의 3'처럼 위 숫자를 마지막에 읽으니, 뒤에 오는 조사(은 · 는 · 이 · 가 · 을 · 를 · 과 · 와)도 위 숫자에 맞춰요 */
var FP = ['은는', '이가', '을를', '과와'];
function fracJo(t){ return typeof t !== 'string' ? t : t.replace(/(\d+)\/(\d+)(은|는|이|가|을|를|과|와)(?=[\s,?]|$)/g, function(m, n, d, j){
  var pair = FP.filter(function(p){ return p.indexOf(j) >= 0; })[0]; return n + '/' + d + pair['013678'.indexOf(n.slice(-1)) >= 0 ? 0 : 1]; }); }
[G1, G2, G3, G4, G5, G6].forEach(function(G){ G.forEach(function(s){ var g = s.gen; s.gen = function(L, r){ var p = g(L, r); if (p){ p.q = fracJo(p.q); if (p.hint) p.hint = fracJo(p.hint); } return p; }; }); });

window.SUHAK = {
  areas: { num: '수와 연산', rel: '변화와 관계', geo: '도형과 측정', data: '자료와 가능성' },
  grades: [ { g: 1, steps: G1 }, { g: 2, steps: G2 }, { g: 3, steps: G3 }, { g: 4, steps: G4 }, { g: 5, steps: G5 }, { g: 6, steps: G6 } ]
};
})();
