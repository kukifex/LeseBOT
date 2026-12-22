/* Spass-Spiel "Lackierkabine" (ohne Lesen, kostet keinen Akku): der eigene Roboter steht gross in der Kabine; das Kind
   sprueht Farbe auf den Koerper, stempelt Aufkleber, wischt weg. Kein Ziel, keine Zeit – "Fertig" beendet.
   Das Bild bleibt: LB.stand.lack = { bild: PNG als Daten-Adresse, 344 x 368 }. Die Zusatzschicht unten (LB.robot.ueber)
   legt es ueberall im Spiel auf den Koerper des eigenen Roboters – begrenzt auf die Form des Koerpers, den er gerade traegt;
   die dunklen Umrisse bleiben frei, so sieht es nach Lack auf Panzerplatten aus.
   Gemalt wird nur auf der Koerper-Flaeche (x -86…86, y -92…92 im Roboter-Bild); der Rest steht abgedunkelt da. */
(function () {
    'use strict';
    var LB = window.LB;
    var TB = [-86, -92, 172, 184];            /* Koerper-Flaeche im Roboter-Bild (viewBox -200 -260 400 530) */
    var CW = 344, CH = 368;                   /* Malflaeche in Bildpunkten = 2 je Einheit */
    var R = 27, RR = 36;                      /* Radius Spruehstrahl, Radius Schwamm */
    var FARBEN = [
        { typ: 'farbe', f: '#e53935', n: 'Rot' }, { typ: 'farbe', f: '#fb8c00', n: 'Orange' }, { typ: 'farbe', f: '#fdd835', n: 'Gelb' },
        { typ: 'farbe', f: '#43a047', n: 'Grün' }, { typ: 'farbe', f: '#1e88e5', n: 'Blau' }, { typ: 'farbe', f: '#8e24aa', n: 'Lila' },
        { typ: 'farbe', f: '#1a2030', n: 'Schwarz' }, { typ: 'farbe', f: '#ffffff', n: 'Weiß' },
        { typ: 'bogen', f: '#ff4fa3', n: 'Regenbogen' }, { typ: 'glitzer', f: '#ffd23c', n: 'Glitzer' }
    ];
    var STICKER = ['stern', 'flamme', 'blitz', 'wurfstern', 'zahnrad', 'krallen', 'winkel', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    var ZIFFER = '"Arial Black", "Avenir Next Condensed", "Arial Narrow", "Segoe UI", system-ui, sans-serif';
    var nr = 0;
    LB.probe = LB.probe || {};                /* Griffe fuer die Testseiten (tests\t-lack.js) */

    /* ---------- Der Lack auf dem Roboter, ueberall im Spiel ---------- */
    function gueltig(bild) { return typeof bild === 'string' && /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(bild); }
    LB.robot.ueber(function (cfg) {
        var S = LB.stand, t, id;
        if (!S || !S.robot || cfg !== S.robot || !S.lack || !gueltig(S.lack.bild)) { return null; }   /* nur der eigene Roboter */
        t = LB.robot.teil(cfg.teile.torso); id = 'lk-m' + (++nr);
        return {
            torso: (t ? '<mask id="' + id + '" class="lk-maske" maskUnits="userSpaceOnUse" x="-92" y="-98" width="184" height="196">' + t.svg + '</mask>' : '') +
                '<image class="lk-bild" href="' + S.lack.bild + '" x="' + TB[0] + '" y="' + TB[1] + '" width="' + TB[2] + '" height="' + TB[3] + '" preserveAspectRatio="none"' +
                (t ? ' mask="url(#' + id + ')"' : '') + '/>'
        };
    });

    /* ---------- Farben und Aufkleber malen ---------- */
    function rgb(hex) { var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex); return m ? parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) : '255,255,255'; }
    function bogenFarbe(c, y0, y1) {
        var g = c.createLinearGradient(0, y0, 0, y1);
        ['#ff3b3b', '#ff9a1e', '#ffe14a', '#3ddc6a', '#29b6ff', '#a24bff'].forEach(function (f, i) { g.addColorStop(i / 5, f); });
        return g;
    }
    /* Umriss eines Aufklebers als Pfad, Einheiten -1 … 1 */
    function form(c, id) {
        var i, w, r, j, x, y, P;
        c.beginPath();
        if (id === 'stern') {
            for (i = 0; i < 10; i++) { w = -Math.PI / 2 + i * Math.PI / 5; r = i % 2 ? 0.44 : 1; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.closePath();
        } else if (id === 'blitz') {
            P = [[0.3, -1], [-0.62, 0.14], [-0.06, 0.14], [-0.34, 1], [0.64, -0.24], [0.08, -0.24], [0.5, -1]];
            for (i = 0; i < P.length; i++) { c.lineTo(P[i][0], P[i][1]); } c.closePath();
        } else if (id === 'flamme') {
            c.moveTo(0, 1); c.bezierCurveTo(-0.95, 0.9, -0.92, 0, -0.46, -0.38); c.bezierCurveTo(-0.42, -0.06, -0.26, 0.04, -0.2, -0.12);
            c.bezierCurveTo(-0.3, -0.6, 0, -0.86, 0.16, -1); c.bezierCurveTo(0.14, -0.55, 0.86, -0.2, 0.8, 0.36); c.bezierCurveTo(0.78, 0.8, 0.4, 1, 0, 1); c.closePath();
        } else if (id === 'wurfstern') {
            for (i = 0; i < 8; i++) { w = -Math.PI / 2 + i * Math.PI / 4; r = i % 2 ? 0.36 : 1; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.closePath();
            c.moveTo(0.17, 0); c.arc(0, 0, 0.17, 0, Math.PI * 2, true);
        } else if (id === 'zahnrad') {
            for (i = 0; i < 32; i++) { w = (i - 0.5) * Math.PI / 16; r = (i % 4) < 2 ? 1 : 0.72; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.closePath();
            c.moveTo(0.3, 0); c.arc(0, 0, 0.3, 0, Math.PI * 2, true);
        } else if (id === 'krallen') {
            for (j = -1; j <= 1; j++) { x = j * 0.58; c.moveTo(x + 0.2, -1); c.quadraticCurveTo(x - 0.5, 0, x - 0.12, 1); c.quadraticCurveTo(x, 0, x + 0.2, -1); c.closePath(); }
        } else if (id === 'winkel') {
            for (j = 0; j < 2; j++) { y = j * 0.72 - 0.5; c.moveTo(-0.92, y + 0.45); c.lineTo(0, y - 0.45); c.lineTo(0.92, y + 0.45); c.lineTo(0.92, y + 0.85); c.lineTo(0, y - 0.05); c.lineTo(-0.92, y + 0.85); c.closePath(); }
        }
    }
    /* Ein Aufkleber: Mitte x/y, halbe Groesse gr, Farbe f (Eintrag aus FARBEN), Drehung */
    function aufkleber(c, id, x, y, gr, f, dreh) {
        var g, fuell, i;
        c.save(); c.translate(x, y); c.rotate(dreh || 0);
        if (/^\d$/.test(id)) {
            c.font = 'italic 900 ' + Math.round(gr * 2.1) + 'px ' + ZIFFER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
            fuell = f.typ === 'bogen' ? bogenFarbe(c, -gr, gr) : f.f;
            c.lineWidth = gr * 0.42; c.strokeStyle = '#0e1420'; c.strokeText(id, 0, gr * 0.08);
            c.lineWidth = gr * 0.2; c.strokeStyle = '#ffffff'; c.strokeText(id, 0, gr * 0.08);
            c.fillStyle = fuell; c.fillText(id, 0, gr * 0.08);
        } else {
            c.scale(gr, gr); form(c, id); c.lineJoin = 'round';
            c.lineWidth = 0.2; c.strokeStyle = '#0e1420'; c.stroke();
            c.fillStyle = f.typ === 'bogen' ? bogenFarbe(c, -1, 1) : f.f; c.fill('evenodd');
            g = c.createLinearGradient(0, -1, 0, 0.5); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.fill('evenodd');
        }
        if (f.typ === 'glitzer') {
            c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff';
            for (i = 0; i < 9; i++) { c.globalAlpha = 0.9; c.beginPath(); c.arc(x + Math.cos(i * 2.4) * gr * 0.5 * ((i % 3 + 1) / 3), y + Math.sin(i * 2.4) * gr * 0.5 * ((i % 3 + 1) / 3), Math.max(1, gr * 0.035), 0, 7); c.fill(); }
        }
        c.restore();
    }

    LB.spiele.reg({
        id: 'lack', art: 'spass', n: 'Lackierkabine', bild: '🎨', frei: true,
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'lack', dauer: 0, ziel: 0, zeichen: '🎨' });
            var kopie = { teile: S.robot.teile, farben: S.robot.farben };          /* gleiche Teile, aber ohne die gespeicherte Lack-Schicht */
            var torso = LB.robot.teil(S.robot.teile.torso), fb = S.robot.farben || {}, h = '<div class="lk"><div class="lk-leiste lk-farben">', i;
            for (i = 0; i < FARBEN.length; i++) {
                h += '<button class="lk-k lk-farbe lk-' + FARBEN[i].typ + '" data-f="' + i + '" aria-label="' + FARBEN[i].n + '" style="--f:' + FARBEN[i].f + '"><i></i>' + (FARBEN[i].typ === 'glitzer' ? '<b>✨</b>' : '') + '</button>';
            }
            h += '<button class="lk-k lk-wz" data-w="radier" aria-label="Wegwischen">🧽</button><button class="lk-k lk-wz" data-w="weg" aria-label="Alles weg">🚿</button></div>' +
                '<div class="lk-buehne"><div class="lk-licht"></div><div class="lk-rob">' + LB.robot.svg(kopie, { klasse: 'rb-still' }) +
                '<canvas class="lk-lack" width="' + CW + '" height="' + CH + '"></canvas>' +
                '<svg class="rb lk-linien" viewBox="' + TB.join(' ') + '" style="--c3:' + (fb.c3 || '#29e6ff') + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + (torso ? torso.svg : '') + '</svg>' +
                '</div><canvas class="lk-fx"></canvas></div><div class="lk-leiste lk-sticker">';
            for (i = 0; i < STICKER.length; i++) { h += '<button class="lk-k lk-st" data-s="' + STICKER[i] + '" aria-label="Aufkleber ' + STICKER[i] + '"><canvas width="112" height="112"></canvas></button>'; }
            F.feld.innerHTML = h + '</div></div>';

            var buehne = LB.q('.lk-buehne', F.feld), rob = LB.q('.lk-rob', F.feld), cv = LB.q('.lk-lack', F.feld), L = cv.getContext('2d');
            var fxc = LB.q('.lk-fx', F.feld), X = fxc.getContext('2d'), W = 0, H = 0, dpr = 1;
            var farbe = FARBEN[0], wz = 'spray', finger = null, weg = 0, uhr = 0, puffT = -9, leer = true, teilchen = [], ringe = [], pinsel = {}, radierer = null, tot = false;
            F.extra.striche = 0; F.extra.aufkleber = 0; F.extra.gewischt = 0; F.extra.allesWeg = 0; F.extra.farben = 0;
            var benutzt = {};

            /* Die Malflaeche zeigt nur innerhalb der Koerperform Farbe (Maske aus dem Koerper-Teil) */
            if (torso) {
                var maske = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + TB.join(' ') +
                    '"><style>*{fill:#000;stroke:#000;stroke-width:3px;stroke-linejoin:round}</style>' + torso.svg + '</svg>') + '")';
                cv.style.webkitMaskImage = maske; cv.style.maskImage = maske;
            }
            /* Was schon gemalt war, kommt wieder auf die Flaeche (unter das, was inzwischen neu gesprueht wurde) */
            var laedt = false, gewaschen = false;
            if (S.lack && gueltig(S.lack.bild)) {
                var alt = new Image();
                laedt = true;
                alt.onload = function () {
                    laedt = false; if (tot || gewaschen) { return; }
                    L.globalCompositeOperation = 'destination-over'; L.drawImage(alt, 0, 0, CW, CH); L.globalCompositeOperation = 'source-over'; leer = false;
                };
                alt.onerror = function () { laedt = false; };
                alt.src = S.lack.bild;
            }

            function groesse() {
                var r = buehne.getBoundingClientRect(), th, rh, rw;
                W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
                fxc.width = Math.round(W * dpr); fxc.height = Math.round(H * dpr); X.setTransform(dpr, 0, 0, dpr, 0, 0);
                /* Roboter so gross, dass der Koerper gut zu bemalen ist; Kopf bleibt sichtbar, die Fuesse duerfen unten hinaus */
                th = Math.min(H * 0.42, W * 0.5 * TB[3] / TB[2]); rh = th * 530 / TB[3]; rw = rh * 400 / 530;
                rob.style.width = rw + 'px'; rob.style.height = rh + 'px';
                rob.style.left = (W / 2 - rw / 2) + 'px'; rob.style.top = (H * 0.55 - rh * 260 / 530) + 'px';
            }

            /* ---------- Werkzeuge ---------- */
            function spruehBild(farbwert) {
                var k = pinsel[farbwert], c, g, a;
                if (k) { return k; }
                k = document.createElement('canvas'); k.width = k.height = R * 2; c = k.getContext('2d');
                a = farbwert.charAt(0) === '#' ? function (x) { return 'rgba(' + rgb(farbwert) + ',' + x + ')'; } : function (x) { return farbwert.replace('ALPHA', x); };
                g = c.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, a(0.6)); g.addColorStop(0.45, a(0.38)); g.addColorStop(1, a(0));
                c.fillStyle = g; c.fillRect(0, 0, R * 2, R * 2);
                pinsel[farbwert] = k; return k;
            }
            function schwamm() {
                var c, g;
                if (radierer) { return radierer; }
                radierer = document.createElement('canvas'); radierer.width = radierer.height = RR * 2; c = radierer.getContext('2d');
                g = c.createRadialGradient(RR, RR, 0, RR, RR, RR); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = g; c.fillRect(0, 0, RR * 2, RR * 2); return radierer;
            }
            function tupf(x, y) {
                var i, w, r, wert;
                if (wz === 'radier') { L.globalCompositeOperation = 'destination-out'; L.drawImage(schwamm(), x - RR, y - RR); L.globalCompositeOperation = 'source-over'; return; }
                leer = false;
                if (farbe.typ === 'glitzer') {
                    for (i = 0; i < 12; i++) {
                        w = Math.random() * 7; r = Math.sqrt(Math.random()) * R * 0.95;
                        L.globalAlpha = 0.95; L.fillStyle = ['#ffd23c', '#fff4b0', '#ffffff', '#ffb300', '#ffe680'][i % 5];
                        L.beginPath(); L.arc(x + Math.cos(w) * r, y + Math.sin(w) * r, 0.8 + Math.random() * 2.2, 0, 7); L.fill();
                    }
                    L.globalAlpha = 1; return;
                }
                wert = farbe.typ === 'bogen' ? 'hsla(' + (Math.round(weg * 0.9 / 15) * 15 % 360) + ',96%,56%,ALPHA)' : farbe.f;
                L.drawImage(spruehBild(wert), x - R, y - R);
                /* Spruehnebel: ein paar feine Troepfchen am Rand, ab und zu ein heller Glitzerpunkt */
                L.fillStyle = wert.charAt(0) === '#' ? wert : wert.replace('ALPHA', 1);
                for (i = 0; i < 2; i++) { w = Math.random() * 7; r = R * (0.75 + Math.random() * 0.55); L.globalAlpha = 0.7; L.beginPath(); L.arc(x + Math.cos(w) * r, y + Math.sin(w) * r, 0.8 + Math.random() * 1.6, 0, 7); L.fill(); }
                if (Math.random() < 0.3) { w = Math.random() * 7; r = Math.random() * R * 0.7; L.globalAlpha = 0.75; L.fillStyle = '#fff'; L.beginPath(); L.arc(x + Math.cos(w) * r, y + Math.sin(w) * r, 1.3, 0, 7); L.fill(); }
                L.globalAlpha = 1;
            }
            function strich(x0, y0, x1, y1) {
                var d = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), n = Math.max(1, Math.ceil(d / (R * 0.3))), i;
                for (i = 1; i <= n; i++) { weg += d / n; tupf(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); }
            }
            /* Zeiger -> Punkt auf der Malflaeche und auf der Buehne */
            function ort(e) {
                var a = cv.getBoundingClientRect(), b = buehne.getBoundingClientRect();
                return { x: (e.clientX - a.left) / a.width * CW, y: (e.clientY - a.top) / a.height * CH, bx: e.clientX - b.left, by: e.clientY - b.top, mass: a.width / CW };
            }
            function nebel(p, n) {
                var i, w, s, f = wz === 'radier' ? '#dff4ff' : (farbe.typ === 'bogen' ? 'hsl(' + Math.round(weg * 0.9 % 360) + ',96%,60%)' : farbe.f);
                for (i = 0; i < n; i++) {
                    w = Math.random() * 7; s = 40 + Math.random() * 190;
                    teilchen.push({ x: p.bx, y: p.by, vx: Math.cos(w) * s, vy: Math.sin(w) * s - 40, l: 0.35 + Math.random() * 0.4, r: 2 + Math.random() * 5, f: f, stern: Math.random() < 0.28 });
                }
            }
            function merke() {
                var bild = '';
                if (laedt) { return; }                       /* das alte Bild ist noch nicht auf der Flaeche: nichts ueberschreiben */
                if (!leer) { try { bild = cv.toDataURL('image/png'); } catch (e) { return; } }
                S.lack = { bild: bild }; LB.speicher.sichern();
            }
            function stempel(p) {
                var gr = CW * 0.19;
                if (p.x < -gr * 0.5 || p.y < -gr * 0.5 || p.x > CW + gr * 0.5 || p.y > CH + gr * 0.5) { return; }
                aufkleber(L, wz, p.x, p.y, gr, farbe, (Math.random() - 0.5) * (/^\d$/.test(wz) ? 0.2 : 0.5));
                leer = false; F.extra.aufkleber += 1;
                LB.ton.spiel('einrasten'); ringe.push({ x: p.bx, y: p.by, l: 0.45, r: gr * p.mass });
                nebel(p, 16); LB.fx.funken(p.bx + buehne.getBoundingClientRect().left, p.by + buehne.getBoundingClientRect().top, ['✨', '⭐'], 6);
                merke();
            }
            function allesWeg() {
                L.clearRect(0, 0, CW, CH); leer = true; gewaschen = true; laedt = false; F.extra.allesWeg += 1;
                LB.ton.spiel('puff'); LB.ton.spiel('turbo'); LB.fx.funkenAn(cv, ['🫧', '💧', '🫧'], 18);
                merke();
            }
            function waehle(k) {
                var f = k.dataset.f, w = k.dataset.w, s = k.dataset.s;
                LB.ton.spiel('klick');
                if (w === 'weg') { LB.fx.ruettel(rob); return allesWeg(); }
                if (f != null) { farbe = FARBEN[+f]; wz = 'spray'; if (!benutzt[f]) { benutzt[f] = 1; F.extra.farben += 1; } vorschau(); }   /* Farbe = spruehen; Aufkleber nehmen die Farbe mit */
                else if (w === 'radier') { wz = 'radier'; }
                else if (s) { wz = s; }
                zeigWahl();
            }
            function zeigWahl() {
                LB.qa('.lk-k', F.feld).forEach(function (k) {
                    var an = (k.dataset.f != null && FARBEN[+k.dataset.f] === farbe && wz !== 'radier') || (k.dataset.w && k.dataset.w === wz) || (k.dataset.s && k.dataset.s === wz);
                    k.classList.toggle('an', !!an);
                });
            }
            /* Die Aufkleber-Knoepfe zeigen die Aufkleber in der gewaehlten Farbe */
            function vorschau() {
                LB.qa('.lk-st canvas', F.feld).forEach(function (k) {
                    var c = k.getContext('2d'); c.clearRect(0, 0, k.width, k.height);
                    aufkleber(c, k.parentNode.dataset.s, k.width / 2, k.height / 2, k.width * 0.36, farbe, 0);
                });
            }

            /* ---------- Finger ---------- */
            F.horche(F.feld, 'click', function (e) { var k = e.target.closest ? e.target.closest('.lk-k') : null; if (k) { waehle(k); } });
            F.horche(buehne, 'pointerdown', function (e) {
                var p = ort(e);
                e.preventDefault();
                if (wz !== 'spray' && wz !== 'radier') { return stempel(p); }
                finger = { id: e.pointerId, x: p.x, y: p.y, gemalt: false };
                tupf(p.x, p.y); nebel(p, 6); finger.gemalt = true;
                if (uhr - puffT > 0.3) { puffT = uhr; LB.ton.spiel(wz === 'radier' ? 'greifer' : 'puff'); }
            });
            F.horche(window, 'pointermove', function (e) {
                var p;
                if (!finger || finger.id !== e.pointerId) { return; }
                p = ort(e); strich(finger.x, finger.y, p.x, p.y); finger.x = p.x; finger.y = p.y;
                nebel(p, 3);
                if (uhr - puffT > 0.3) { puffT = uhr; LB.ton.spiel(wz === 'radier' ? 'greifer' : 'puff'); }
            });
            function hoch(e) {
                if (!finger || finger.id !== e.pointerId) { return; }
                if (wz === 'radier') { F.extra.gewischt += 1; } else { F.extra.striche += 1; }
                finger = null; merke();
            }
            F.horche(window, 'pointerup', hoch); F.horche(window, 'pointercancel', hoch);
            F.horche(window, 'resize', groesse);
            /* "Fertig" und "Zurueck": vor dem Verlassen sicher speichern (der Hangar zeichnet den Roboter gleich danach) */
            F.horche(F.wurzel, 'click', function (e) { if (e.target.closest && e.target.closest('.sp-fertig, .sp-raus')) { finger = null; merke(); } }, true);

            /* ---------- Funken der Kabine ---------- */
            function schritt(dt) {
                var k, d;
                uhr += dt;
                for (k = teilchen.length - 1; k >= 0; k--) {
                    d = teilchen[k]; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; d.vx *= 0.96;
                    if (d.l <= 0) { teilchen.splice(k, 1); }
                }
                for (k = ringe.length - 1; k >= 0; k--) { ringe[k].l -= dt; if (ringe[k].l <= 0) { ringe.splice(k, 1); } }
            }
            function mal() {
                var k, d, a, r;
                X.clearRect(0, 0, W, H);
                for (k = 0; k < ringe.length; k++) {
                    d = ringe[k]; a = 1 - d.l / 0.45;
                    X.globalAlpha = Math.max(0, 1 - a); X.lineWidth = 6; X.strokeStyle = '#fff'; X.beginPath(); X.arc(d.x, d.y, d.r * (0.9 + a * 0.9), 0, 7); X.stroke();
                }
                for (k = 0; k < teilchen.length; k++) {
                    d = teilchen[k]; X.globalAlpha = Math.max(0, Math.min(1, d.l * 3)); X.fillStyle = d.stern ? '#fff' : d.f;
                    if (d.stern) { r = d.r * 1.5; X.beginPath(); X.moveTo(d.x, d.y - r); X.quadraticCurveTo(d.x, d.y, d.x + r, d.y); X.quadraticCurveTo(d.x, d.y, d.x, d.y + r); X.quadraticCurveTo(d.x, d.y, d.x - r, d.y); X.quadraticCurveTo(d.x, d.y, d.x, d.y - r); X.fill(); }
                    else { X.beginPath(); X.arc(d.x, d.y, d.r, 0, 7); X.fill(); }
                }
                X.globalAlpha = 1;
            }

            groesse(); vorschau(); zeigWahl();
            LB.probe.lack = {
                F: F, bild: cv,
                schritt: function (dt, n) { var i; F.los(); for (i = 0; i < (n || 1); i++) { F.zeit += dt; schritt(dt); } mal(); },
                /* Anzahl gefaerbter Bildpunkte und eine Pruefsumme der Malflaeche */
                farbig: function () { var d = L.getImageData(0, 0, CW, CH).data, n = 0, s = 0, k; for (k = 3; k < d.length; k += 4) { if (d[k] > 8) { n++; s = (s + d[k - 3] * 3 + d[k - 2] * 5 + d[k - 1] * 7 + k) % 1000003; } } return { n: n, summe: s }; },
                stand: function () { return { wz: wz, farbe: farbe.n, leer: leer, teilchen: teilchen.length }; }
            };
            F.schleife(schritt, mal);
            return function () { tot = true; finger = null; F.aufraeumen(); };
        }
    });
})();
