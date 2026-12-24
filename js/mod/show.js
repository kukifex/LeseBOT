/* Show: Effekte um den Roboter, Hintergruende fuer Hangar und Werkstatt, Kunststuecke des Roboters – und Erfolge, fuer die man sie bekommt.
   Die drei Sorten haengen am Vorrat der Extras (js/extras.js: LB.extras.dazu): dort liegen Besitz, "getragen" und "neu".
   - effekt:      SVG hinter und vor dem Roboter (Klasse .ef, nur gross sichtbar: Hangar, Werkstatt, Abschluss, Buehne)
   - hintergrund: gezeichnete Szene (Klasse .hi)
   - bewegung:    CSS-Klasse rb-m-<id> am Roboter-SVG (css/s-show.css), einmal abgespielt
   Ein Teil traegt ein Ziel (z): das bekommt man nicht per Zufall, sondern wenn es erreicht ist – der Reiter "Show" zeigt den Stand.
   Ein erreichtes Ziel gilt sofort (extras.js: einloesen); sonst eine Ueberraschung je Runde: extras.js, LB.an('runde'). */
(function () {
    'use strict';
    var LB = window.LB;

    /* ---------- Effekte: [id, Name, hinten, vorn] ---------- */
    function n(anz, fn) { var s = '', i; for (i = 0; i < anz; i++) { s += fn(i); } return s; }
    function z(i, k) { var v = Math.sin((i + 1) * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); }                     /* fester "Zufall": jedes Mal dasselbe Bild */
    function an(x, y, klasse, i, takt, inhalt, gr) {                                                /* Teilchen am Ort x, y; versetzt im Takt */
        return '<g transform="translate(' + Math.round(x) + ',' + Math.round(y) + ')' + (gr ? ' scale(' + gr + ')' : '') + '"><g class="' + klasse + '" style="animation-delay:-' + (i * takt).toFixed(2) + 's">' + inhalt + '</g></g>';
    }
    var STERN = '<path d="M0,-16 Q2,-2 16,0 Q2,2 0,16 Q-2,2 -16,0 Q-2,-2 0,-16Z"/>', HERZ = '<path d="M0,14 Q-22,-3 -12,-13 Q-4,-18 0,-8 Q4,-18 12,-13 Q22,-3 0,14Z"/>';
    var FLAMME = '<path fill="#ff5a1e" d="M0,0 Q-34,-6 -28,-46 Q-22,-34 -15,-32 Q-20,-66 4,-92 Q2,-62 18,-50 Q22,-58 21,-66 Q40,-30 26,-8 Q18,0 0,0Z"/><path fill="#ffd23c" d="M0,0 Q-17,-4 -13,-24 Q-8,-20 -4,-22 Q-6,-38 4,-50 Q4,-34 13,-26 Q22,-6 0,0Z"/>';
    var BLITZ = '<path fill="#ffe94a" stroke="#fff" d="M12,-78 L-24,8 L-2,6 L-16,78 L30,-16 L6,-12 L28,-78Z"/>';
    var NOTE = '<path d="M-10,14 a9,7 0 1 1 6,-6 L-4,-20 L14,-26 L14,6 a9,7 0 1 1 -6,-6 L8,-14 L2,-12 L2,14Z"/>';
    var WOLKE = '<path d="M-44,14 Q-60,0 -42,-12 Q-38,-34 -14,-28 Q2,-46 20,-28 Q46,-32 46,-8 Q62,8 42,16 Q0,26 -44,14Z"/>';
    var B7 = ['#ff4d4d', '#ff9a1e', '#ffe23c', '#4fdc5a', '#38b6ff', '#5b6bff', '#c05bff'];
    var EFFEKTE = [
        ['funken', 'Funken', n(8, function (i) { return an(-180 + z(i, 1) * 360, -230 + z(i, 2) * 440, 'ef-blink', i, 0.28, '<g fill="' + ['#fff', '#ffe23c', '#29e6ff'][i % 3] + '">' + STERN + '</g>', 1 + z(i, 3)); }),
            n(6, function (i) { return an((i % 2 ? 1 : -1) * (120 + z(i, 4) * 60), -200 + i * 80, 'ef-blink', i, 0.37, '<g fill="' + ['#ffe23c', '#fff'][i % 2] + '">' + STERN + '</g>', 1.1); })],
        ['feuer', 'Feuer', n(7, function (i) { return an(-150 + i * 50, 268, 'ef-flack', i, 0.17, FLAMME, 1.5 + (3 - Math.abs(i - 3)) * 0.35); }), n(4, function (i) { return an(-165 + i * 110, 272, 'ef-flack', i, 0.23, FLAMME, 0.8); }), { z: ['runden', 10] }],
        ['blasen', 'Blubber-Blasen', n(9, function (i) { return an(-175 + z(i, 5) * 350, 260, 'ef-steig', i, 0.5, '<circle r="' + (12 + z(i, 6) * 18).toFixed(0) + '" fill="rgba(150,225,255,.38)" stroke="#d7f4ff"/><circle cx="-6" cy="-7" r="4" fill="#fff"/>'); }),
            n(4, function (i) { return an(-160 + i * 105, 260, 'ef-steig', i, 1.05, '<circle r="13" fill="rgba(150,225,255,.35)" stroke="#d7f4ff"/><circle cx="-4" cy="-5" r="3" fill="#fff"/>'); })],
        ['herzen', 'Herzen', n(8, function (i) { return an(-175 + z(i, 7) * 350, 250, 'ef-steig', i, 0.55, '<g fill="' + ['#ff4f8b', '#ff86b0', '#ff3355'][i % 3] + '">' + HERZ + '</g>', 1.1 + z(i, 8)); }), '', { z: ['album', 50] }],
        ['schnee', 'Schneefall', n(10, function (i) { return an(-185 + z(i, 9) * 370, -250, 'ef-fall', i, 0.45, '<circle r="' + (5 + z(i, 10) * 6).toFixed(0) + '" fill="#fff"/>'); }), n(6, function (i) { return an(-170 + i * 68, -250, 'ef-fall', i, 0.77, '<circle r="7" fill="#eaf7ff"/>'); })],
        ['regenbogen', 'Regenbogen', '<g class="ef-schimmer">' + n(7, function (i) { var r = 236 - i * 17; return '<path fill="none" style="stroke:' + B7[i] + ';stroke-width:18" d="M-' + r + ',150 A' + r + ',' + (r + 90) + ' 0 0 1 ' + r + ',150"/>'; }) + '</g>', '', { z: ['album', 100] }],
        ['ringe', 'Energie-Ringe', n(3, function (i) { return an(0, 210, 'ef-ring', i, 0.8, '<path fill="none" style="stroke:var(--c3);stroke-width:9" d="M-160,0 A160,34 0 0 1 160,0"/>'); }),
            n(3, function (i) { return an(0, 210, 'ef-ring', i, 0.8, '<path fill="none" style="stroke:var(--c3);stroke-width:9" d="M160,0 A160,34 0 0 1 -160,0"/>'); })],
        ['noten', 'Musik-Noten', n(8, function (i) { return an(-175 + z(i, 11) * 350, 240, 'ef-steig', i, 0.52, '<g fill="' + B7[i % 7] + '">' + NOTE + '</g>', 1.4); }), ''],
        ['rauch', 'Ninja-Rauch', n(6, function (i) { return an(-150 + i * 60, 262, 'ef-quill', i, 0.5, '<g fill="' + ['#b9a7e8', '#8d79c9'][i % 2] + '">' + WOLKE + '</g>', 1.3); }), n(4, function (i) { return an(-150 + i * 100, 276, 'ef-quill', i, 0.63, '<g fill="#a390dc">' + WOLKE + '</g>'); }), { z: ['runden', 25] }],
        ['blitze', 'Blitze', n(5, function (i) { return an([-168, 170, -120, 135, 0][i], [-120, -40, 120, 150, -215][i], 'ef-zuck', i, 0.6, BLITZ, i === 4 ? 0.7 : 1.1); }), '', { z: ['momente', 250] }],
        ['planeten', 'Planeten', '<g class="ef-dreh">' + '<circle cx="-185" cy="0" r="24" fill="#ff9a4d"/><path fill="none" style="stroke:#ffe0a8;stroke-width:7" d="M-222,12 Q-185,-14 -148,-12"/><circle cx="150" cy="-130" r="17" fill="#57d2ff"/><circle cx="110" cy="165" r="20" fill="#8cf06a"/><circle cx="116" cy="159" r="6" fill="#5cbf3f"/></g>', '', { z: ['teile', 25] }],
        ['strahlen', 'Helden-Strahlen', '<g class="ef-dreh ef-langsam">' + n(12, function (i) { return '<path fill="' + (i % 2 ? '#ffe23c' : '#fff7c4') + '" fill-opacity=".62" transform="rotate(' + i * 30 + ')" d="M0,0 L-26,-300 L26,-300Z"/>'; }) + '</g>', '', { z: ['runden', 100] }]
    ].concat(LB.effektListe(n, z, an));        /* die weiteren Zeichnungen: js/mod/effekte.js */

    /* ---------- Hintergruende: gezeichnet auf 600 × 400, der Boden beginnt bei 285 ---------- */
    function r(x, y, b, h, f, m) { return '<rect x="' + x + '" y="' + y + '" width="' + b + '" height="' + h + '" fill="' + f + '"' + (m || '') + '/>'; }
    function c(x, y, ra, f, m) { return '<circle cx="' + x + '" cy="' + y + '" r="' + ra + '" fill="' + f + '"' + (m || '') + '/>'; }
    function p(d, f, m) { return '<path d="' + d + '" fill="' + f + '"' + (m || '') + '/>'; }
    function sterne(anz, h, f) { return n(anz, function (i) { return c((z(i, 21) * 600).toFixed(0), (z(i, 22) * h).toFixed(0), (0.8 + z(i, 23) * 1.8).toFixed(1), f || '#fff', ' opacity="' + (0.45 + z(i, 24) * 0.55).toFixed(2) + '"'); }); }
    function himmel(id, a, b, e) { return '<defs><linearGradient id="hi-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".7" stop-color="' + b + '"/>' + (e ? '<stop offset="1" stop-color="' + e + '"/>' : '') + '</linearGradient></defs><rect width="600" height="400" fill="url(#hi-' + id + ')"/>'; }
    var HINTER = [
        ['werkstatt', 'Robo-Werkstatt', function () {
            return himmel('werk', '#1d3b57', '#2c5a78') + r(0, 285, 600, 115, '#3b4656') + r(0, 285, 600, 8, '#ffc531') + n(15, function (i) { return p('M' + i * 42 + ',285 l20,0 l-8,8 l-20,0Z', '#2a3342'); }) +
                r(30, 60, 150, 110, '#10202f') + r(38, 68, 64, 94, '#7fd4ff') + r(108, 68, 64, 94, '#7fd4ff') + p('M38,162 l40,-94 l22,0 l-40,94Z', '#c9efff') +
                r(400, 70, 175, 12, '#8a5a3c') + r(400, 140, 175, 12, '#8a5a3c') + r(412, 34, 26, 36, '#e53935') + r(446, 44, 38, 26, '#fdd835') + c(510, 54, 16, '#9aa7b8') + c(510, 54, 7, '#2c5a78') + r(540, 38, 22, 32, '#43a047') +
                r(418, 106, 44, 34, '#fb8c00') + c(492, 124, 15, '#1e88e5') + r(520, 104, 40, 36, '#8e24aa') +
                n(2, function (i) { return '<g transform="translate(' + (240 + i * 82) + ',' + (96 + i * 40) + ')">' + n(8, function (k) { return r(-7, -46, 14, 92, '#46698a', ' transform="rotate(' + k * 22.5 + ')"'); }) + c(0, 0, 34, '#46698a') + c(0, 0, 14, '#1d3b57') + '</g>'; }) +
                r(20, 235, 120, 50, '#c62828') + r(20, 250, 120, 5, '#7f1515') + r(70, 224, 22, 11, '#9aa7b8');
        }, { z: ['gebiet', 1] }],
        ['hoehle', 'Kristallhöhle', function () {
            return himmel('hoeh', '#1a1040', '#3b1f6e') + p('M0,0 L0,150 L40,60 L85,130 L120,30 L190,95 L240,20 L310,70 L365,15 L420,90 L470,30 L520,120 L560,50 L600,160 L600,0Z', '#140b30') +
                p('M0,400 L0,290 Q150,262 300,288 Q450,310 600,280 L600,400Z', '#2a1552') +
                [[70, 290, 1.3, '#29e6ff', '#a6f6ff'], [140, 296, 0.8, '#ff6bf0', '#ffc4fa'], [500, 290, 1.5, '#a56bff', '#dcc4ff'], [565, 292, 0.9, '#29e6ff', '#a6f6ff'], [430, 300, 0.7, '#7dff5a', '#d3ffc6'], [22, 300, 0.8, '#a56bff', '#dcc4ff']].map(function (k) {
                    return '<g transform="translate(' + k[0] + ',' + k[1] + ') scale(' + k[2] + ')">' + p('M-14,0 L-24,-70 L-8,-104 L10,-70 L6,0Z', k[3]) + p('M-8,-104 L10,-70 L6,0 L-4,0Z', k[4]) + p('M4,0 L16,-46 L30,-58 L38,-38 L26,0Z', k[3]) + p('M-16,0 L-34,-34 L-44,-24 L-32,0Z', k[4]) + '</g>';
                }).join('') + n(14, function (i) { return c((z(i, 31) * 600).toFixed(0), (110 + z(i, 32) * 160).toFixed(0), 2.5, '#d8c9ff', ' opacity=".7"'); });
        }, { z: ['gebiet', 2] }],
        ['nebel', 'Nebelpfad', function () {
            return himmel('neb', '#26405a', '#6f93a8', '#a9c4cc') + c(470, 80, 38, '#f4f1d8') + [[40, 1.1], [130, 0.8], [215, 0.6], [400, 0.65], [480, 0.9], [565, 1.15]].map(function (b, i) {
                return '<g transform="translate(' + b[0] + ',300) scale(' + b[1] + ')" opacity="' + (b[1] > 0.85 ? 1 : 0.6) + '">' + r(-9, -70, 18, 72, '#2a2a34') + p('M-62,-60 L0,-200 L62,-60Z', '#1f3a40') + p('M-50,-112 L0,-230 L50,-112Z', '#274a50') + '</g>';
            }).join('') + p('M0,300 Q300,270 600,300 L600,400 L0,400Z', '#3b5a4c') + p('M260,290 Q330,320 230,400 L420,400 Q400,330 320,288Z', '#b59b72') +
                r(150, 215, 10, 90, '#7a5230') + p('M110,215 L190,215 L212,232 L190,249 L110,249Z', '#c9945a') + r(0, 232, 600, 26, '#e8f3f5', ' opacity=".35"') + p('M0,270 Q90,240 190,268 Q310,300 420,262 Q520,238 600,266 L600,300 Q300,330 0,300Z', '#eef6f7', ' opacity=".55"');
        }, { z: ['gebiet', 3] }],
        ['himmel', 'Himmelstation', function () {
            return himmel('him', '#1f6fd0', '#8fd4ff', '#e8f8ff') + [[90, 70, 1], [330, 48, 0.7], [520, 110, 1.1], [220, 140, 0.6]].map(function (w) { return '<g transform="translate(' + w[0] + ',' + w[1] + ') scale(' + w[2] + ')" fill="#fff">' + WOLKE + '</g>'; }).join('') +
                p('M0,292 L600,292 L600,400 L0,400Z', '#d3dee8') + p('M0,292 L600,292 L600,306 L0,306Z', '#8ea6bb') + n(9, function (i) { return r(i * 70 + 10, 316, 48, 8, '#b4c6d6'); }) +
                r(66, 150, 12, 142, '#8ea6bb') + p('M22,120 Q72,190 122,120 Q72,150 22,120Z', '#eef3f8') + r(69, 96, 6, 40, '#5c7389') + c(72, 94, 8, '#e53935') +
                r(470, 190, 100, 102, '#eef3f8') + p('M470,190 Q520,130 570,190Z', '#4aa3df') + r(486, 214, 28, 34, '#29b6f6') + r(526, 214, 28, 34, '#29b6f6') + r(517, 118, 6, 26, '#5c7389') + c(520, 116, 6, '#ffc531');
        }, { z: ['gebiet', 4] }],
        ['stern', 'Sternentor', function () {
            return himmel('ste', '#080a26', '#2a1a62', '#51308f') + sterne(60, 270) + c(300, 190, 150, '#6d4bd8', ' opacity=".35"') + c(300, 190, 124, '#29e6ff', ' opacity=".3"') + c(300, 190, 96, '#dff9ff', ' opacity=".55"') +
                '<circle cx="300" cy="190" r="140" fill="none" stroke="#ffc531" stroke-width="16"/><circle cx="300" cy="190" r="140" fill="none" stroke="#7a4b00" stroke-width="3" stroke-dasharray="20 24"/>' +
                n(8, function (i) { var w = i * Math.PI / 4; return c((300 + Math.cos(w) * 140).toFixed(0), (190 + Math.sin(w) * 140).toFixed(0), 11, i % 2 ? '#ff6bf0' : '#29e6ff', ' stroke="#fff" stroke-width="3"'); }) +
                p('M0,300 L170,292 L430,292 L600,300 L600,400 L0,400Z', '#241757') + p('M220,292 L380,292 L470,400 L130,400Z', '#3a2784');
        }, { z: ['gebiet', 5] }],
        ['stadt', 'Neon-Stadt', function () {
            return himmel('sta', '#150f3a', '#432a82', '#ff6fa8') + c(120, 90, 42, '#ffe7a3') + n(11, function (i) {
                var h = 90 + z(i, 41) * 130, x = i * 56 - 8, f = ['#1b1746', '#241d5a', '#171340'][i % 3];
                return r(x, (290 - h).toFixed(0), 52, h.toFixed(0), f) + n(Math.floor(h / 26), function (k) { return n(3, function (m) { return z(i * 9 + k * 3 + m, 42) > 0.35 ? r(x + 7 + m * 14, (290 - h + 10 + k * 25).toFixed(0), 8, 12, ['#ffe23c', '#29e6ff', '#ff6bf0'][(i + k + m) % 3]) : ''; }); });
            }) + r(0, 288, 600, 112, '#2a2440') + r(0, 288, 600, 5, '#ff6bf0') + n(6, function (i) { return p('M' + (i * 110 + 10) + ',344 l60,0 l-8,10 l-60,0Z', '#ffe23c'); });
        }],
        ['dino', 'Dino-Tal', function () {
            return himmel('din', '#ff9a4d', '#ffd98a', '#fff0bd') + c(110, 90, 40, '#fff3b8') + p('M330,292 L430,110 L470,110 L590,292Z', '#7a4a3a') + p('M430,110 L470,110 L484,132 Q450,150 416,134Z', '#ff5a1e') + p('M446,132 l10,70 l10,-68Z', '#ff8a2a') +
                c(450, 78, 20, '#a08a86') + c(474, 54, 25, '#b59f9a') + c(506, 34, 28, '#c9b8b2') + p('M0,290 Q100,215 230,290Z', '#5f9a4a') + p('M180,292 Q300,240 400,292Z', '#78b357') + r(0, 288, 600, 112, '#4c8a3b') +
                p('M196,288 Q190,232 214,204 Q210,184 236,186 Q252,190 244,202 L226,206 Q224,236 262,240 Q298,244 312,286 L298,288 L292,272 L286,288 L272,288 L270,270 L234,270 L232,288 L218,288 L216,272Z', '#3b6e8f') +
                [[40, 1.2], [560, 1]].map(function (b) { return '<g transform="translate(' + b[0] + ',292) scale(' + b[1] + ')">' + r(-7, -110, 14, 112, '#8a5a3c') + n(6, function (k) { return p('M0,-110 Q36,-140 66,-104 Q30,-116 0,-110Z', k % 2 ? '#2f8a3a' : '#3fae4a', ' transform="rotate(' + k * 60 + ' 0 -110)"'); }) + '</g>'; }).join('');
        }],
        ['meer', 'Unter Wasser', function () {
            return himmel('mee', '#35c2ee', '#1273b8', '#0b3f7a') + n(4, function (i) { return p('M' + (i * 150 + 30) + ',0 l60,0 l-50,290 l-70,0Z', '#fff', ' opacity=".09"'); }) + p('M0,300 Q150,280 300,300 Q450,318 600,292 L600,400 L0,400Z', '#e2c27a') +
                n(6, function (i) { var x = [30, 70, 118, 480, 530, 575][i]; return p('M' + x + ',306 q-26,-34 0,-66 q24,-30 2,-64 q34,28 10,68 q-22,30 4,62Z', i % 2 ? '#2f9a5a' : '#3fc06a'); }) +
                [[190, 90, 1, '#ff8a2a'], [430, 70, -1.2, '#ffd23c'], [500, 170, -0.9, '#ff6b9a'], [90, 170, 0.9, '#9bff7a']].map(function (f) { return '<g transform="translate(' + f[0] + ',' + f[1] + ') scale(' + f[2] + ',' + Math.abs(f[2]) + ')">' + p('M-30,0 Q0,-26 30,0 Q0,26 -30,0Z', f[3]) + p('M-26,0 L-50,-16 L-50,16Z', f[3]) + c(14, -4, 4.5, '#fff') + c(15, -4, 2.2, '#111') + '</g>'; }).join('') +
                n(10, function (i) { return c((60 + z(i, 51) * 480).toFixed(0), (40 + z(i, 52) * 220).toFixed(0), (4 + z(i, 53) * 7).toFixed(0), 'none', ' stroke="#d7f4ff" stroke-width="2" opacity=".8"'); }) + p('M388,302 q10,-22 26,-4 q18,-18 22,8Z', '#ff6b6b');
        }],
        ['dojo', 'Ninja-Tempel', function () {
            return himmel('doj', '#6a1b2b', '#d9523f', '#ffc27a') + c(300, 150, 84, '#ffe9a8') + p('M0,292 L120,180 L210,292Z', '#4b1f33') + p('M390,292 L500,170 L600,292Z', '#4b1f33') + r(0, 288, 600, 112, '#7a4a30') + n(6, function (i) { return r(0, 300 + i * 18, 600, 2, '#5c3422'); }) +
                r(96, 130, 20, 160, '#c62828') + r(484, 130, 20, 160, '#c62828') + p('M50,112 Q300,150 550,112 L560,132 Q300,172 40,132Z', '#a01f1f') + p('M40,96 Q300,132 560,96 L574,112 Q300,150 26,112Z', '#2a2230') + r(120, 170, 360, 12, '#c62828') +
                [[150, 190], [450, 190]].map(function (l) { return r(l[0] - 1, l[1] - 10, 2, 12, '#2a2230') + '<ellipse cx="' + l[0] + '" cy="' + (l[1] + 22) + '" rx="18" ry="22" fill="#ffcf4a"/>' + r(l[0] - 10, l[1] - 2, 20, 5, '#2a2230') + r(l[0] - 10, l[1] + 41, 20, 5, '#2a2230'); }).join('');
        }, { z: ['album', 20] }],
        ['mond', 'Auf dem Mond', function () {
            return himmel('mon', '#04061a', '#10153a') + sterne(70, 280) + c(470, 96, 54, '#2f8be0') + p('M430,70 Q450,46 480,58 Q470,84 444,90Z', '#4fc060') + p('M476,100 Q506,92 516,116 Q494,144 474,130Z', '#4fc060') +
                p('M0,296 Q140,268 300,290 Q460,310 600,280 L600,400 L0,400Z', '#b9bfcc') + [[90, 330, 44, 11], [250, 366, 60, 14], [480, 336, 52, 12], [380, 308, 26, 6]].map(function (k) { return '<ellipse cx="' + k[0] + '" cy="' + k[1] + '" rx="' + k[2] + '" ry="' + k[3] + '" fill="#8f96a8"/><ellipse cx="' + k[0] + '" cy="' + (k[1] + 3) + '" rx="' + (k[2] - 7) + '" ry="' + (k[3] - 3) + '" fill="#a3aabb"/>'; }).join('') +
                r(118, 190, 4, 100, '#e6e9f0') + p('M122,190 L186,204 L122,222Z', '#e53935');
        }, { z: ['teile', 10] }],
        ['lava', 'Lava-Berg', function () {
            return himmel('lav', '#2a0a12', '#7a1d12', '#ff7a1e') + p('M0,296 L90,120 L170,220 L250,90 L330,230 L420,110 L500,210 L600,130 L600,300Z', '#26121a') + p('M250,90 L232,122 L250,138 L262,120 L276,136Z', '#ff8a1e') + p('M420,110 L404,136 L420,150 L432,132 L446,142Z', '#ff8a1e') +
                r(0, 288, 600, 112, '#ff5a1e') + p('M0,288 Q60,274 120,288 T240,288 T360,288 T480,288 T600,288 L600,306 Q300,318 0,306Z', '#ffc531') + p('M130,400 L170,306 Q300,284 430,306 L470,400Z', '#3a2026') + p('M170,306 Q300,284 430,306 Q300,322 170,306Z', '#573038') + n(12, function (i) { return c((z(i, 61) * 600).toFixed(0), (60 + z(i, 62) * 210).toFixed(0), (2 + z(i, 63) * 3).toFixed(1), '#ffb84a'); });
        }],
        ['arena', 'Robo-Arena', function () {
            return himmel('are', '#0d1b3a', '#24478a') + n(4, function (k) { return r(0, 96 + k * 40, 600, 40, ['#1b2f63', '#213a78', '#27458c', '#2d50a0'][k]) + n(26, function (i) { return c(i * 24 + (k % 2 ? 12 : 0), 114 + k * 40, 9, B7[(i * 3 + k) % 7]); }); }) + r(0, 256, 600, 34, '#e53935') + n(10, function (i) { return p('M' + (i * 62 + 10) + ',282 l12,-20 l12,20Z', '#fff'); }) +
                r(0, 288, 600, 112, '#3f6fb8') + '<ellipse cx="300" cy="342" rx="230" ry="40" fill="none" stroke="#fff" stroke-width="6"/>' + [40, 560].map(function (x) { return r(x - 4, 30, 8, 80, '#9aa7b8') + r(x - 28, 14, 56, 26, '#fff3b8'); }).join('') + p('M12,40 L68,40 L250,290 L110,290Z', '#fff', ' opacity=".13"') + p('M532,40 L588,40 L490,290 L350,290Z', '#fff', ' opacity=".13"');
        }, { z: ['runden', 50] }],
        ['schnee', 'Schneeland', function () {
            return himmel('sch', '#2b3f86', '#7ea2e0', '#dbe8ff') + sterne(30, 170) + c(500, 78, 34, '#fffbe0') + p('M0,292 L130,140 L240,292Z', '#8fa8dc') + p('M130,140 L104,172 L126,182 L142,168 L160,182Z', '#fff') + p('M360,292 L470,170 L600,292Z', '#7d98d2') + p('M470,170 L448,196 L468,204 L484,192 L500,204Z', '#fff') +
                p('M0,300 Q150,270 300,294 Q450,316 600,286 L600,400 L0,400Z', '#f3f8ff') + [[60, 1], [540, 0.9]].map(function (b) { return '<g transform="translate(' + b[0] + ',306) scale(' + b[1] + ')">' + r(-7, -30, 14, 32, '#6b4a34') + p('M-46,-26 L0,-90 L46,-26Z', '#2f7a5a') + p('M-36,-66 L0,-122 L36,-66Z', '#38906a') + p('M-18,-94 L0,-122 L18,-94 L6,-100 L-4,-92Z', '#fff') + '</g>'; }).join('') +
                c(186, 300, 26, '#fff', ' stroke="#c5d6f2" stroke-width="3"') + c(186, 262, 18, '#fff', ' stroke="#c5d6f2" stroke-width="3"') + c(180, 258, 2.6, '#222') + c(192, 258, 2.6, '#222') + p('M186,263 l16,4 l-16,3Z', '#ff8a1e') + r(172, 236, 28, 6, '#222') + r(177, 220, 18, 18, '#222');
        }]
    ];

    HINTER = HINTER.concat(LB.hinterListe({ n: n, z: z, r: r, c: c, p: p, sterne: sterne, himmel: himmel, WOLKE: WOLKE, STERN: STERN, B7: B7 }));       /* js/mod/mehr-hinter.js */
    /* die zehn Gebiete von Kapitel 2 und 3: ihre Kulisse als Belohnung (fernwelt.js) */
    LB.fernwelt.GEBIETE.forEach(function (g, i) { HINTER.push([g.id, g.n, function () { return LB.fernwelt.svg(g.id).replace(/^<svg[^>]*>|<\/svg>$/g, ''); }, { z: ['gebiet', 6 + i] }]); });

    /* ---------- Kunststuecke: [id, Name, Bild, Dauer in ms, Ton] – die Bewegung steht in css/s-show.css ---------- */
    var TRICKS = [
        ['winke', 'Doppel-Winker', '👋', 1800, 'stern'], ['salto', 'Salto', '🤸', 1500, 'turbo', { z: ['momente', 50] }], ['kreisel', 'Kreisel', '🌀', 1700, 'turbo'], ['moonwalk', 'Moonwalk', '🕺', 2600, 'zelle'],
        ['karate', 'Karate', '🥋', 1900, 'bumm'], ['kopfstand', 'Kopfstand', '🙃', 2600, 'greifer', { z: ['album', 10] }], ['robotanz', 'Robo-Tanz', '🤖', 2800, 'akku'], ['hampel', 'Hampelmann', '⭐', 2400, 'ziel'],
        ['wackel', 'Wackel-Po', '🦆', 2200, 'troete'], ['ninja', 'Ninja-Trick', '🥷', 2400, 'puff', { z: ['teile', 5] }], ['stampf', 'Stampfer', '🦶', 2200, 'bumm'], ['gummi', 'Gummi-Robo', '🎈', 2000, 'ziel'],
        ['propeller', 'Propeller', '🚁', 2600, 'turbo', { z: ['momente', 1000] }]
    ].concat(LB.trickListe);        /* js/mod/mehr-tricks.js, css/s-tricks.css */

    /* ---------- Erfolge: was wird gezaehlt? ---------- */
    var ZIEL = {
        runden: { bild: '🚀', t: function (r) { return r === 1 ? 'Nur noch ein Einsatz!' : 'Noch ' + r + ' Einsätze!'; }, ist: function () { return LB.stand.zaehler.leseRunden; }, viele: 'Noch viele Einsätze!' },
        momente: { bild: '⚡', t: function (r) { return r === 1 ? 'Nur noch eine Energiezelle!' : 'Noch ' + r + ' Energiezellen!'; }, ist: function () { return LB.stand.zaehler.lesemomente; }, viele: 'Noch viele Energiezellen!' },
        teile: { bild: '🔧', t: function (r) { return r === 1 ? 'Bau noch ein Teil!' : 'Bau noch ' + r + ' Teile!'; }, ist: function () { return LB.stand.teileGebaut || 0; }, viele: 'Bau noch viele Teile!' },
        album: { bild: '📖', t: function (r) { return r === 1 ? 'Nur noch ein Fund fürs Album!' : 'Noch ' + r + ' Funde fürs Album!'; }, ist: function () { return LB.extras.anzahl(); }, viele: 'Noch viele Funde fürs Album!' },
        gebiet: { bild: '🗺️', t: function (r, x) { return 'Schaffe das Gebiet ' + LB.kampagne.GEBIETE[x.ziel[1] - 1].n + '!'; }, ist: function () { var k = LB.kampagne && LB.kampagne.stand(); return k ? k.gebiet : 0; } }
    };
    function fort(x) { var Z = ZIEL[x.ziel[0]]; return { bild: Z.bild, ist: Math.min(Z.ist(), x.ziel[1]), soll: x.ziel[1] }; }
    function erreicht(x) { return !!x.ziel && ZIEL[x.ziel[0]].ist() >= x.ziel[1]; }
    /* gesprochen wird die Zahl nur bis 20 (jede ein eigener Satz der eingebauten Stimme), darueber "viele"; gezeigt wird immer die Zahl */
    function gesprochen(x) { var Z = ZIEL[x.ziel[0]], r = x.ziel[1] - Z.ist(); return r > 20 && Z.viele ? Z.viele : Z.t(r, x); }
    function hinweis(x) { return ZIEL[x.ziel[0]].t(x.ziel[1] - ZIEL[x.ziel[0]].ist(), x); }

    var X = LB.extras;
    X.dazu({ art: 'bewegung', n: 'Kunststücke', bild: '🤸', an: 'Vormachen', gruppe: 'show' }, TRICKS.map(function (t) { return { id: 'trick-' + t[0], kurz: t[0], n: t[1], bild: t[2], ms: t[3], ton: t[4], ziel: t[5] && t[5].z }; }));
    X.dazu({ art: 'effekt', n: 'Effekte', bild: '✨', an: 'Einschalten', gruppe: 'show' }, EFFEKTE.map(function (e) { return { id: 'effekt-' + e[0], n: e[1], hinten: e[2], vorn: e[3], ziel: e[4] && e[4].z }; }));
    X.dazu({ art: 'hintergrund', n: 'Hintergründe', bild: '🌄', an: 'Aufhängen', gruppe: 'show' }, HINTER.map(function (h) { return { id: 'hinter-' + h[0], n: h[1], szene: h[2], ziel: h[3] && h[3].z }; }));
    function extra(id) { return X.nach(id); }

    /* Ziele fuer alles, was oben noch keins hat: je Sorte bekommt ein Teil der Stuecke eins, die leichten Ziele sind ueber alle Sorten verteilt.
       Der Rest (ohne Ziel) kommt weiter als Ueberraschung. Feste Verteilung: neue Stuecke immer HINTEN an die Listen, sonst wandern Ziele. */
    (function () {
        var STUFEN = {
            runden: [2, 4, 5, 8, 12, 14, 18, 22, 28, 32, 38, 42, 48, 55, 65, 70, 80, 90, 95, 110, 120, 135, 145, 160, 170, 180, 190, 200, 220],
            momente: [10, 20, 40, 60, 80, 120, 140, 180, 200, 220, 280, 320, 380, 420, 460, 550, 600, 650, 700, 800, 850, 900, 1100, 1200, 1300, 1400, 1600, 1800, 2000],
            teile: [1, 2, 4, 6, 7, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21, 22, 23, 24, 26, 28, 30, 32, 34, 37, 40, 43, 46, 50, 55],
            album: [2, 4, 7, 12, 17, 23, 26, 33, 36, 43, 46, 53, 56, 60, 65, 70, 80, 85, 90, 95, 105, 110, 115, 120, 130, 140, 150, 165, 180]
        }, WIE = { hut: 20, jubel: 18, bewegung: 18, sticker: 20, hintergrund: 18, hupe: 18 }, arten = Object.keys(WIE), sorten = Object.keys(STUFEN), listen = {}, i = 0, k = 0, x, art;
        arten.forEach(function (a) {       /* gleichmaessig verteilt aus den Stuecken ohne Ziel */
            var frei = X.VORRAT.filter(function (y) { return y.art === a && !y.ziel; }), m = WIE[a];
            listen[a] = frei.length <= m ? [] : frei.filter(function (y, j) { return Math.floor(j * m / frei.length) !== Math.floor((j - 1) * m / frei.length); });
        });
        while (arten.some(function (a) { return listen[a].length; })) {
            art = arten[k % arten.length]; k += 1; x = listen[art].shift();
            if (x) { x.ziel = [sorten[i % 4], STUFEN[sorten[i % 4]][Math.floor(i / 4)]]; if (!x.ziel[1]) { delete x.ziel; } i += 1; }
        }
    })();

    /* ---------- Effekt am Roboter ---------- */
    LB.robot.ueber(function (cfg) {
        var id = null, e;
        if (!cfg || !cfg.teile) { return null; }
        if (LB.stand && cfg === LB.stand.robot) { id = X.stand().effekt; } else if (cfg.extras) { id = cfg.extras.effekt; }
        e = id && extra(id);
        return e && e.art === 'effekt' ? { hinten: '<g class="ef">' + e.hinten + '</g>', vorn: e.vorn ? '<g class="ef">' + e.vorn + '</g>' : '' } : null;
    });

    /* ---------- Hintergrund ---------- */
    var gemalt = {};
    function szene(id) {
        var x = extra(id);
        if (!x || x.art !== 'hintergrund') { return ''; }
        gemalt[id] = gemalt[id] || '<svg class="hi" viewBox="0 0 600 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + x.szene() + '</svg>';
        return gemalt[id];
    }
    /* der gewaehlte Hintergrund (fuer Hangar und Werkstatt) */
    function hinterHtml() { var id = LB.stand && X.stand().hintergrund; return id ? szene(id) : ''; }

    /* ---------- Kunststuecke vormachen ---------- */
    function kann() { return X.stand().besitz.map(extra).filter(function (x) { return x && x.art === 'bewegung'; }); }
    /* svg = das Roboter-SVG; danach steht er wieder in der Klasse, die er vorher hatte. Ohne x: ein kleiner Huepfer, den jeder Roboter kann */
    function bewege(svg, x, leise) {
        var klasse, ms;
        if (!svg || svg.dataset.trick) { return false; }
        klasse = svg.getAttribute('class'); ms = x ? x.ms : 700;
        svg.dataset.trick = '1'; svg.setAttribute('class', 'rb rb-m-' + (x ? x.kurz : 'huepf'));
        if (!leise) { LB.ton.spiel(x ? x.ton : 'ziel'); }
        setTimeout(function () { delete svg.dataset.trick; svg.setAttribute('class', klasse); }, ms);
        return true;
    }
    var reihum = 0;
    function naechster() { var k = kann(); if (!k.length) { return null; } reihum += 1; return k[reihum % k.length]; }

    /* Im Hangar: Antippen = Kunststueck; ab und zu macht er von allein eins */
    LB.an('schirm', function (d) {
        var svg, uhr;
        if (d.name !== 'hangar' || !LB.stand) { return; }
        svg = LB.q('.hg-robot svg');
        if (!svg) { return; }
        LB.q('.hg-robot').addEventListener('click', function () {
            if (LB.heute.muede()) { LB.ton.spiel('klick'); return; }
            if (bewege(svg, naechster())) { LB.fx.funkenAn(LB.q('.hg-robot'), null, 8); }
        });
        if (LB.heute.muede() || LB.stand.einstellungen.effekte === false) { return; }
        uhr = setInterval(function () {
            if (!document.body.contains(svg)) { return clearInterval(uhr); }
            if (!document.hidden && kann().length) { bewege(svg, naechster(), true); }
        }, 17000);
    });

    LB.show = { EFFEKTE: EFFEKTE, HINTER: HINTER, TRICKS: TRICKS, ZIEL: ZIEL, fort: fort, erreicht: erreicht, hinweis: hinweis, gesprochen: gesprochen, szene: szene, hinterHtml: hinterHtml, bewege: bewege, kann: kann, naechster: naechster };
})();
