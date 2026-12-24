/* Spass-Spiel "Robo-Hockey" (ohne Lesen): Lufthockey von oben fuer ZWEI an einem Tablet – das Kind gegen Papa.
   Das Tablet liegt zwischen beiden, die lange Seite ist immer die Spielrichtung. Jede Haelfte hat einen Schlaeger, der dem Finger
   in dieser Haelfte folgt (mehrere Finger gleichzeitig, je Zeiger-Nummer). Wer zuerst 5 Tore hat, gewinnt; nach jedem fertigen
   Spiel gibt es eine Kapsel, egal wer gewonnen hat. Kleiner Vorteil fuer das Kind: sein Tor ist schmaler.
   Am Anfang die Wahl: zu zweit oder allein gegen einen gemuetlichen Rechner.
   Gerechnet wird in Tischbreiten: u = Spielrichtung, 0 (Tor des Kindes) … A (Tor von Papa); v = quer, 0 … 1. */
(function () {
    'use strict';
    var LB = window.LB;
    var SIEG = 5;                 /* Tore bis zum Sieg */
    var RP = 0.045, RS = 0.1;     /* Radius Puck, Radius Schlaeger */
    var TOR_KIND = 0.34, TOR_PAPA = 0.5;   /* Breite der Tore: das Tor des Kindes ist schmaler */
    var VMAX = 1.7, REIB = 0.28, SCHLAG = 2.4;   /* hoechstes Puck-Tempo, Reibung, hoechstes Schlaeger-Tempo beim Schlag (Tischbreiten je Sekunde) */
    var KI_TEMPO = 0.5, KI_FOLGT = 0.42, KI_WACKEL = 0.15;   /* Rechner im Ein-Spieler-Spiel: Tempo, wie genau er dem Puck folgt, wie stark er schwankt */
    LB.probe = LB.probe || {};    /* Griffe fuer die Testseiten (tests\t-hockey.js) */

    function dunkel(hex) {
        var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
        return !!m && (parseInt(m[1], 16) * 0.3 + parseInt(m[2], 16) * 0.59 + parseInt(m[3], 16) * 0.11) < 70;
    }

    LB.spiele.reg({
        id: 'hockey', art: 'spass', n: 'Robo-Hockey', bild: '🏒', abGebiet: 1,
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'hockey', dauer: 0, ziel: 0, zeichen: '🥅' });
            var fb = (S.robot && S.robot.farben) || {}, K1 = LB.robot.farbe(fb.c1), K2 = LB.robot.farbe(fb.c2 || '#eceff4'), K3 = fb.c3 || '#29e6ff';
            var KB = dunkel(K1) ? K3 : K1;                       /* Bande des Kindes: nie fast schwarz */
            var P1 = '#6f8ab8', P2 = '#c7d3e8', P3 = '#9db9ee';  /* Papas Seite: graublau */
            var SCHRIFT = '"Avenir Next Condensed", "Arial Narrow", "Segoe UI", system-ui, sans-serif';

            F.feld.innerHTML = '<canvas></canvas><div class="hk-kopf">' + LB.robot.svg(S.robot, { klasse: 'rb-still' }) + '</div>' +
                '<div class="hk-wahl"><div class="hk-wrob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div><div class="hk-wreihe">' +
                '<button class="knopf hk-modus" data-zwei="1"><span class="ic">👦🧔</span><span class="wort">2 Spieler</span></button>' +
                '<button class="knopf hk-modus" data-zwei="0"><span class="ic">👦🤖</span><span class="wort">1 Spieler</span></button></div></div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), kopf = LB.q('.hk-kopf', F.feld), hint = document.createElement('canvas');
            var W = 0, H = 0, dpr = 1, E = 1, A = 1.5, tx = 0, ty = 0, tw = 0, th = 0, hoch = false, tasche = 0.03;
            var phase = 'wahl', zwei = true, pause = 0, torWer = '', blitz = 0, puls = 0, uhr = 0, kiT = 0, klickT = 0, fertig = false, kapseln = 0, spaeter = [];
            var kind = { wer: 'kind', u: 0, v: 0.5, vu: 0, vv: 0, zu: 0, zv: 0.5, finger: null, tore: 0, vmax: 7, hops: 0 };
            var papa = { wer: 'papa', u: 0, v: 0.5, vu: 0, vv: 0, zu: 0, zv: 0.5, finger: null, tore: 0, vmax: 7, hops: 0 };
            var puck = { u: 0, v: 0.5, vu: 0, vv: 0, an: true, zuletzt: '' }, spur = [], funken = [];
            F.extra.toreKind = 0; F.extra.torePapa = 0; F.extra.zweiSpieler = null; F.extra.sieger = ''; F.extra.schlaegeKind = 0; F.extra.schlaegePapa = 0;

            /* ---------- Masse und Umrechnung ---------- */
            /* Tischpunkt (u, v) -> Bildpunkt. Hochformat: das Kind sitzt unten; Querformat: das Kind sitzt links. */
            function P(u, v) { return hoch ? [tx + v * E, ty + th - u * E] : [tx + u * E, ty + v * E]; }
            function zeiger(e) {
                var r = F.feld.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
                return hoch ? { u: (ty + th - y) / E, v: (x - tx) / E } : { u: (x - tx) / E, v: (y - ty) / E };
            }
            /* Drehung, damit der Spieler seine Zahl richtig herum sieht (der andere sieht sie auf dem Kopf) */
            function winkel(wer) { return wer === 'kind' ? (hoch ? 0 : Math.PI / 2) : (hoch ? Math.PI : -Math.PI / 2); }
            function heim() {
                kind.u = kind.zu = A * 0.16; kind.v = kind.zv = 0.5; papa.u = papa.zu = A * 0.84; papa.v = papa.zv = 0.5;
                kind.vu = kind.vv = papa.vu = papa.vv = 0;
            }
            function groesse() {
                var r = F.feld.getBoundingClientRect(), oben = 78, rand = 12, hinten = 28, alt = A, f;
                dpr = Math.min(2, window.devicePixelRatio || 1);
                W = r.width; H = r.height; hoch = H > W;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                /* oben bleibt ein Streifen fuer den Zurueck-Knopf frei, hinter den Toren Platz fuer die Tortaschen */
                if (hoch) { tx = rand; ty = oben + hinten; tw = W - 2 * rand; th = H - oben - 2 * hinten; E = tw; A = th / tw; }
                else { tx = hinten; ty = oben; tw = W - 2 * hinten; th = H - oben - rand; E = th; A = tw / th; }
                if (!(E > 0) || !(A > 0)) { E = 1; A = 1.5; }
                tasche = (hinten - 6) / E;
                f = A / alt;
                [kind, papa, puck].forEach(function (o) { o.u *= f; if (o.zu != null) { o.zu *= f; } });
                spur.length = 0;
                kopf.style.width = kopf.style.height = (RS * 2 * E * 0.84) + 'px';
                hintergrund();
            }

            /* ---------- Tisch (einmal je Groesse vorgemalt) ---------- */
            function linie(h, punkte, farbe, breit, glanz) {
                var i, p;
                h.beginPath();
                for (i = 0; i < punkte.length; i++) { p = P(punkte[i][0], punkte[i][1]); if (i) { h.lineTo(p[0], p[1]); } else { h.moveTo(p[0], p[1]); } }
                h.lineCap = 'round'; h.lineJoin = 'round'; h.lineWidth = breit; h.strokeStyle = farbe;
                h.shadowColor = glanz || 'transparent'; h.shadowBlur = glanz ? 0.03 * E * dpr : 0; h.stroke(); h.shadowBlur = 0;
            }
            function flaeche(h, u0, v0, u1, v1) {
                var a = P(u0, v0), b = P(u1, v1);
                h.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
            }
            function verlauf(h, u0, u1, farbe0, farbe1) {
                var a = P(u0, 0.5), b = P(u1, 0.5), g = h.createLinearGradient(a[0], a[1], b[0], b[1]);
                g.addColorStop(0, farbe0); g.addColorStop(1, farbe1); return g;
            }
            function torbild(h, uT, breite, farbe, glanz, nach) {
                var v0 = 0.5 - breite / 2, v1 = 0.5 + breite / 2, i, p, n = 7;
                h.fillStyle = '#04070f'; flaeche(h, uT, v0, uT + nach * tasche, v1);
                for (i = 1; i < n; i++) { linie(h, [[uT, v0 + (v1 - v0) * i / n], [uT + nach * tasche, v0 + (v1 - v0) * i / n]], 'rgba(255,255,255,.22)', 1.5); }
                linie(h, [[uT + nach * tasche * 0.5, v0], [uT + nach * tasche * 0.5, v1]], 'rgba(255,255,255,.22)', 1.5);
                linie(h, [[uT, v0], [uT + nach * tasche, v0], [uT + nach * tasche, v1], [uT, v1]], farbe, 0.012 * E, glanz);
                [v0, v1].forEach(function (v) {
                    p = P(uT, v); h.beginPath(); h.arc(p[0], p[1], 0.02 * E, 0, 7); h.fillStyle = '#fff'; h.shadowColor = glanz; h.shadowBlur = 0.04 * E * dpr; h.fill(); h.shadowBlur = 0;
                });
            }
            function hintergrund() {
                var h = hint.getContext('2d'), g, m = P(A / 2, 0.5), a, b, i, j, n, p;
                hint.width = cv.width; hint.height = cv.height;
                h.setTransform(dpr, 0, 0, dpr, 0, 0);
                g = h.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080d1c'); g.addColorStop(1, '#131c38');
                h.fillStyle = g; h.fillRect(0, 0, W, H);
                h.fillStyle = '#0f1933'; flaeche(h, 0, 0, A, 1);
                h.fillStyle = verlauf(h, 0, A / 2, KB + '55', KB + '0d'); flaeche(h, 0, 0, A / 2, 1);
                h.fillStyle = verlauf(h, A, A / 2, P1 + '55', P1 + '0d'); flaeche(h, A / 2, 0, A, 1);
                /* Luftloecher */
                h.fillStyle = 'rgba(255,255,255,.10)'; n = Math.round(A / 0.07);
                for (i = 1; i < n; i++) { for (j = 1; j < 14; j++) { p = P(A * i / n, j / 14); h.beginPath(); h.arc(p[0], p[1], 1.6, 0, 7); h.fill(); } }
                /* Mittellinie, Mittelkreis, Torraeume (auf den Tisch begrenzt) */
                h.save(); a = P(0, 0); b = P(A, 1);
                h.beginPath(); h.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); h.clip();
                linie(h, [[A / 2, 0], [A / 2, 1]], 'rgba(255,255,255,.75)', 0.008 * E, '#ffffff');
                h.beginPath(); h.arc(m[0], m[1], 0.17 * E, 0, 7); h.lineWidth = 0.008 * E; h.strokeStyle = 'rgba(255,255,255,.75)'; h.stroke();
                h.beginPath(); h.arc(m[0], m[1], 0.02 * E, 0, 7); h.fillStyle = 'rgba(255,255,255,.75)'; h.fill();
                p = P(0, 0.5); h.beginPath(); h.arc(p[0], p[1], (TOR_KIND / 2 + 0.07) * E, 0, 7); h.lineWidth = 0.008 * E; h.strokeStyle = K3; h.globalAlpha = 0.8; h.stroke();
                p = P(A, 0.5); h.beginPath(); h.arc(p[0], p[1], (TOR_PAPA / 2 + 0.07) * E, 0, 7); h.strokeStyle = P3; h.stroke(); h.globalAlpha = 1;
                h.restore();
                torbild(h, 0, TOR_KIND, K3, K3, -1); torbild(h, A, TOR_PAPA, P3, P3, 1);
                /* Banden: je Haelfte in der Farbe des Spielers, an den Toren offen */
                a = 0.5 - TOR_KIND / 2; b = 0.5 + TOR_KIND / 2;
                linie(h, [[A / 2, 0], [0, 0], [0, a]], KB, 0.022 * E, K3); linie(h, [[0, b], [0, 1], [A / 2, 1]], KB, 0.022 * E, K3);
                linie(h, [[A / 2, 0], [0, 0], [0, a]], K2, 0.006 * E); linie(h, [[0, b], [0, 1], [A / 2, 1]], K2, 0.006 * E);
                a = 0.5 - TOR_PAPA / 2; b = 0.5 + TOR_PAPA / 2;
                linie(h, [[A / 2, 0], [A, 0], [A, a]], P1, 0.022 * E, P3); linie(h, [[A, b], [A, 1], [A / 2, 1]], P1, 0.022 * E, P3);
                linie(h, [[A / 2, 0], [A, 0], [A, a]], P2, 0.006 * E); linie(h, [[A, b], [A, 1], [A / 2, 1]], P2, 0.006 * E);
            }

            /* ---------- Ablauf ---------- */
            function stieb(u, v, farbe, n, kraft, ru, rv) {
                var i, w, s;
                for (i = 0; i < n; i++) {
                    w = Math.random() * Math.PI * 2; s = (0.2 + Math.random() * 0.8) * kraft;
                    funken.push({ u: u, v: v, vu: Math.cos(w) * s + (ru || 0) * Math.random(), vv: Math.sin(w) * s + (rv || 0) * Math.random(), l: 0.45 + Math.random() * 0.55, f: farbe, r: 0.006 + Math.random() * 0.012 });
                }
            }
            function anstoss(zu) {
                puck.u = A / 2; puck.v = 0.5; puck.vu = (zu === 'kind' ? -1 : 1) * 0.3; puck.vv = (Math.random() - 0.5) * 0.24;
                puck.an = true; puck.zuletzt = ''; spur.length = 0; puls = 1; phase = 'spiel';
                LB.ton.spiel('einrasten');
            }
            function tor(wer) {
                var s = wer === 'kind' ? kind : papa, uT = wer === 'kind' ? A : 0, hin = wer === 'kind' ? -1 : 1;
                s.tore += 1; s.hops = 1;
                if (wer === 'kind') { F.punkt(1); }
                F.extra.toreKind = kind.tore; F.extra.torePapa = papa.tore;
                phase = 'tor'; pause = 1.7; torWer = wer; puck.an = false; blitz = 1; spur.length = 0;
                LB.ton.spiel('stern'); LB.ton.spiel('bumm'); LB.fx.ruettel(F.wurzel);
                stieb(uT, 0.5, wer === 'kind' ? K3 : P3, 46, 0.9, hin * 1.2, 0); stieb(uT, 0.5, '#ffffff', 22, 0.7, hin * 1.4, 0);
                stieb(uT, 0.5, wer === 'kind' ? KB : P2, 30, 1.2, hin * 0.8, 0);
            }
            function treffer(s, wucht) {
                puck.zuletzt = s.wer;
                if (s === kind) { F.extra.schlaegeKind += 1; } else if (zwei) { F.extra.schlaegePapa += 1; }
                if (uhr - klickT > 0.07) { klickT = uhr; LB.ton.spiel(wucht > 0.9 ? 'einrasten' : 'ziel'); }
                stieb((puck.u + s.u) / 2, (puck.v + s.v) / 2, s === kind ? K3 : P3, 5 + Math.min(12, Math.round(wucht * 6)), 0.5 + wucht * 0.25);
            }
            function bande(u, v) {
                if (uhr - klickT > 0.07) { klickT = uhr; LB.ton.spiel('klick'); }
                stieb(u, v, '#ffffff', 4, 0.35);
            }
            function bewege(s, h) {
                var lo = s === kind ? RS : A / 2 + RS, hi = s === kind ? A / 2 - RS : A - RS;
                var du = LB.klemm(s.zu, lo, hi) - s.u, dv = LB.klemm(s.zv, RS, 1 - RS) - s.v, d = Math.sqrt(du * du + dv * dv), max = s.vmax * h, f = d > max ? max / d : 1;
                s.vu = du * f / h; s.vv = dv * f / h; s.u += du * f; s.v += dv * f;
            }
            function stoss(s) {
                var du = puck.u - s.u, dv = puck.v - s.v, d = Math.sqrt(du * du + dv * dv), min = RP + RS, nu, nv, su = s.vu, sv = s.vv, sp, rel;
                if (d >= min) { return; }
                if (d < 1e-6) { du = s === kind ? 1 : -1; dv = 0; d = 1; }
                nu = du / d; nv = dv / d;
                puck.u = s.u + nu * min; puck.v = s.v + nv * min;
                sp = Math.sqrt(su * su + sv * sv); if (sp > SCHLAG) { su *= SCHLAG / sp; sv *= SCHLAG / sp; }
                rel = (puck.vu - su) * nu + (puck.vv - sv) * nv;
                if (rel < 0) { puck.vu -= 1.85 * rel * nu; puck.vv -= 1.85 * rel * nv; treffer(s, -rel); }
            }
            /* Ein Tischende: d = Abstand der Puckmitte von der Torlinie, vd = Tempo von der Linie weg. Liefert true bei Tor. */
            function ende(amKind) {
                var d = amKind ? puck.u : A - puck.u, vd = amKind ? puck.vu : -puck.vu, halb = (amKind ? TOR_KIND : TOR_PAPA) / 2, dv = puck.v - 0.5, k, pv, ab, n1, n2, q, drin = false;
                if (d < RP) {
                    if (Math.abs(dv) <= halb) {
                        if (d < 0) {                              /* schon in der Tortasche: seitlich fuehren */
                            if (Math.abs(dv) > halb - RP) { puck.v = 0.5 + (dv < 0 ? -1 : 1) * (halb - RP); puck.vv *= -0.4; }
                            if (d < -RP * 0.6) { drin = true; }
                        } else {
                            for (k = -1; k <= 1; k += 2) {        /* die zwei Pfosten */
                                pv = 0.5 + k * halb; ab = Math.sqrt(d * d + (puck.v - pv) * (puck.v - pv));
                                if (ab < RP && ab > 1e-6) {
                                    n1 = d / ab; n2 = (puck.v - pv) / ab; d = n1 * RP; puck.v = pv + n2 * RP;
                                    q = vd * n1 + puck.vv * n2;
                                    if (q < 0) { vd -= 1.8 * q * n1; puck.vv -= 1.8 * q * n2; bande(amKind ? 0 : A, pv); }
                                }
                            }
                        }
                    } else {
                        d = RP; if (vd < 0) { if (vd < -0.15) { bande(amKind ? 0 : A, puck.v); } vd = -vd * 0.92; }
                    }
                    puck.u = amKind ? d : A - d; puck.vu = amKind ? vd : -vd;
                }
                return drin;
            }
            function puckSchritt(h) {
                var f = Math.exp(-REIB * h), sp;
                puck.vu *= f; puck.vv *= f;
                sp = Math.sqrt(puck.vu * puck.vu + puck.vv * puck.vv); if (sp > VMAX) { puck.vu *= VMAX / sp; puck.vv *= VMAX / sp; }
                puck.u += puck.vu * h; puck.v += puck.vv * h;
                stoss(kind); stoss(papa);
                if (puck.v < RP) { puck.v = RP; if (puck.vv < 0) { if (puck.vv < -0.15) { bande(puck.u, 0); } puck.vv = -puck.vv * 0.92; } }
                if (puck.v > 1 - RP) { puck.v = 1 - RP; if (puck.vv > 0) { if (puck.vv > 0.15) { bande(puck.u, 1); } puck.vv = -puck.vv * 0.92; } }
                if (ende(true)) { return tor('papa'); }
                if (ende(false)) { return tor('kind'); }
            }
            /* Allein: der Rechner spielt Papas Seite – langsam, mit Wackeln, gut zu schlagen */
            function rechner(dt) {
                var ruht = Math.sqrt(puck.vu * puck.vu + puck.vv * puck.vv) < 0.35;
                kiT += dt;
                if (puck.an && puck.u > A / 2 && (puck.vu > -0.2 || ruht)) {
                    if (papa.u > puck.u + 0.03) { papa.zu = puck.u - 0.03; papa.zv = puck.v + Math.sin(kiT * 1.3) * 0.05; }      /* von hinten durch den Puck */
                    else { papa.zu = puck.u + 0.26; papa.zv = puck.v + (puck.v > 0.5 ? -0.24 : 0.24); }                      /* erst dahinter kommen */
                } else { papa.zu = A - 0.2; papa.zv = 0.5 + (puck.v - 0.5) * KI_FOLGT + Math.sin(kiT * 0.9) * KI_WACKEL; }
            }
            function schritt(dt) {
                var i, n = 4, h = dt / n, k, d;
                uhr += dt;
                if (blitz > 0) { blitz -= dt * 1.6; } if (puls > 0) { puls -= dt * 1.4; }
                if (kind.hops > 0) { kind.hops -= dt * 1.5; } if (papa.hops > 0) { papa.hops -= dt * 1.5; }
                for (k = funken.length - 1; k >= 0; k--) {
                    d = funken[k]; d.l -= dt; d.u += d.vu * dt; d.v += d.vv * dt; d.vu *= 0.97; d.vv *= 0.97;
                    if (d.l <= 0) { funken.splice(k, 1); }
                }
                if (phase === 'wahl' || phase === 'ende') { return; }
                if (!zwei) { rechner(dt); }
                for (i = 0; i < n; i++) {
                    bewege(kind, h); bewege(papa, h);
                    if (phase === 'spiel' && puck.an) { puckSchritt(h); }
                }
                if (phase === 'spiel' && puck.an) { spur.push({ u: puck.u, v: puck.v }); if (spur.length > 16) { spur.shift(); } }
                if (phase === 'tor') {
                    pause -= dt;
                    if (pause <= 0) {
                        if (kind.tore >= SIEG || papa.tore >= SIEG) { sieg(kind.tore >= SIEG ? 'kind' : 'papa'); }
                        else { anstoss(torWer === 'kind' ? 'papa' : 'kind'); }       /* Anstoss zu dem, der das Tor bekommen hat */
                    }
                }
            }
            /* Spiel fertig: Sieger feiern, eine Kapsel (genau einmal), dann geht es mit "Weiter" hinaus */
            function sieg(wer) {
                var teil = null, o, kindVorn = wer === 'kind';
                phase = 'ende'; F.extra.sieger = wer;
                if (!fertig) { fertig = true; teil = LB.belohnung.kapsel('hockey'); kapseln += 1; F.extra.kapsel = !!teil; }
                LB.ton.spiel('jubel'); LB.fx.konfetti();
                if (teil) { spaeter.push(setTimeout(function () { LB.ton.spiel('kapsel'); }, 900)); }
                kopf.style.display = 'none'; F.wurzel.classList.add('hk-aus');
                o = LB.el('div', { class: 'hk-sieg' },
                    '<div class="hk-sreihe"><div class="hk-wer' + (kindVorn ? ' vorn' : '') + '"><span class="hk-pokal">🏆</span><div class="hk-srob">' +
                    LB.robot.svg(S.robot, { klasse: kindVorn ? 'rb-jubel' : 'rb-idle' }) + '</div></div>' +
                    '<div class="hk-stand"><b style="color:' + KB + '">' + kind.tore + '</b><i>:</i><b style="color:' + P2 + '">' + papa.tore + '</b></div>' +
                    '<div class="hk-wer' + (kindVorn ? '' : ' vorn') + '"><span class="hk-pokal">🏆</span><div class="hk-gegner">' + (zwei ? '🧔' : '🤖') + '</div></div></div>' +
                    '<div class="hk-unten">' + (teil || LB.belohnung.kapselWartet() ? '<span class="hk-kapsel">📦</span>' : '') +
                    '<button class="knopf los hk-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>');
                F.feld.appendChild(o);
                LB.q('.hk-weiter', o).addEventListener('click', function () { LB.ton.spiel('klick'); F.ende(false); });
            }

            /* ---------- Malen ---------- */
            function scheibe(u, v, r, innen, rand, glanz) {
                var p = P(u, v);
                c.beginPath(); c.arc(p[0], p[1], r * E, 0, 7); c.fillStyle = rand; c.shadowColor = glanz; c.shadowBlur = 0.05 * E * dpr; c.fill(); c.shadowBlur = 0;
                c.beginPath(); c.arc(p[0], p[1], r * E * 0.86, 0, 7); c.fillStyle = innen; c.fill();
                c.beginPath(); c.arc(p[0], p[1], r * E, 0, 7); c.lineWidth = 3; c.strokeStyle = '#0a1020'; c.stroke();
            }
            function schrift(text, u, v, px, wer, farbe, alpha, rand) {
                var p = P(u, v);
                c.save(); c.translate(p[0], p[1]); c.rotate(winkel(wer)); c.globalAlpha = alpha;
                c.font = '900 ' + Math.round(px) + 'px ' + SCHRIFT; c.textAlign = 'center'; c.textBaseline = 'middle';
                if (rand) { c.lineWidth = px * 0.1; c.lineJoin = 'round'; c.strokeStyle = rand; c.strokeText(text, 0, 0); }
                c.fillStyle = farbe; c.fillText(text, 0, 0); c.restore();
            }
            function zahl(s, farbe, uZahl, uPunkte) {
                var i, p;
                schrift(String(s.tore), uZahl, 0.5, 0.3 * E * (1 + Math.max(0, s.hops) * 0.5), s.wer, farbe, 0.55 + Math.max(0, s.hops) * 0.45, 'rgba(4,7,15,.55)');
                for (i = 0; i < SIEG; i++) {
                    p = P(uPunkte, 0.5 + (i - (SIEG - 1) / 2) * 0.075 * (s === kind ? 1 : -1));
                    c.beginPath(); c.arc(p[0], p[1], 0.02 * E, 0, 7);
                    c.globalAlpha = 0.85; c.fillStyle = i < s.tore ? farbe : 'rgba(255,255,255,.12)'; c.fill();
                    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke(); c.globalAlpha = 1;
                }
            }
            function mal() {
                var k, d, p, a, r, farbe;
                c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(hint, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
                if (blitz > 0) { c.globalAlpha = Math.min(0.5, blitz * 0.5); c.fillStyle = torWer === 'kind' ? K3 : P3; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
                zahl(kind, KB, A / 2 - 0.4, A / 2 - 0.62); zahl(papa, P2, A / 2 + 0.4, A / 2 + 0.62);
                /* Leuchtspur und Puck */
                farbe = puck.zuletzt === 'kind' ? K3 : (puck.zuletzt === 'papa' ? P3 : '#ffe14a');
                for (k = 0; k < spur.length; k++) {
                    p = P(spur[k].u, spur[k].v); a = (k + 1) / spur.length;
                    c.globalAlpha = a * 0.4; c.fillStyle = farbe; c.beginPath(); c.arc(p[0], p[1], RP * E * (0.35 + a * 0.6), 0, 7); c.fill();
                }
                c.globalAlpha = 1;
                if (puck.an) {
                    p = P(puck.u, puck.v);
                    if (puls > 0) { c.beginPath(); c.arc(p[0], p[1], RP * E * (1 + (1 - puls) * 3), 0, 7); c.lineWidth = 5; c.strokeStyle = '#fff'; c.globalAlpha = Math.max(0, puls); c.stroke(); c.globalAlpha = 1; }
                    c.beginPath(); c.arc(p[0], p[1], RP * E, 0, 7); c.fillStyle = farbe; c.shadowColor = farbe; c.shadowBlur = 0.07 * E * dpr; c.fill(); c.shadowBlur = 0;
                    c.beginPath(); c.arc(p[0], p[1], RP * E * 0.72, 0, 7); c.fillStyle = '#fff'; c.fill();
                    c.beginPath(); c.arc(p[0], p[1], RP * E * 0.3, 0, 7); c.fillStyle = farbe; c.fill();
                    c.beginPath(); c.arc(p[0], p[1], RP * E, 0, 7); c.lineWidth = 3; c.strokeStyle = '#0a1020'; c.stroke();
                }
                /* Schlaeger: Papa graublau mit Gesicht, das Kind mit dem Kopf seines Roboters (eigenes Element ueber dem Bild) */
                if (phase !== 'ende') {
                    scheibe(papa.u, papa.v, RS, P1, P2, P3);
                    p = P(papa.u, papa.v);
                    c.save(); c.translate(p[0], p[1]); c.rotate(winkel('papa')); c.font = Math.round(RS * E * 1.15) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                    c.fillText(zwei ? '🧔' : '🤖', 0, RS * E * 0.06); c.restore();
                    scheibe(kind.u, kind.v, RS, dunkel(K1) ? '#3a4660' : K1, K2, K3);
                    p = P(kind.u, kind.v);
                    kopf.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-50%) rotate(' + (hoch ? 0 : 90) + 'deg)';
                }
                /* Funken */
                for (k = 0; k < funken.length; k++) {
                    d = funken[k]; p = P(d.u, d.v); r = d.r * E;
                    c.globalAlpha = Math.max(0, Math.min(1, d.l * 2.2)); c.fillStyle = d.f; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill();
                }
                c.globalAlpha = 1;
                if (phase === 'tor') {
                    a = Math.min(1, (1.7 - pause) * 5); r = 0.27 * E * (0.6 + 0.4 * a) * (1 + Math.sin(uhr * 14) * 0.03);
                    schrift('TOR!', A / 2, 0.5, r, torWer, '#fff', Math.min(1, pause * 3), torWer === 'kind' ? KB : P1);
                }
            }

            /* ---------- Finger: je Haelfte ein eigener Zeiger ---------- */
            function setze(s, p) { s.zu = p.u; s.zv = p.v; }
            F.horche(F.feld, 'pointerdown', function (e) {
                var p, s;
                if (phase === 'wahl' || phase === 'ende') { return; }
                e.preventDefault();
                p = zeiger(e); s = p.u < A / 2 ? kind : papa;          /* jeder Schlaeger hoert nur auf seine Haelfte */
                if (s === papa && !zwei) { return; }
                s.finger = e.pointerId; setze(s, p);
            });
            F.horche(window, 'pointermove', function (e) {
                if (kind.finger === e.pointerId) { setze(kind, zeiger(e)); }
                else if (papa.finger === e.pointerId && zwei) { setze(papa, zeiger(e)); }
            });
            function los(e) { if (kind.finger === e.pointerId) { kind.finger = null; } if (papa.finger === e.pointerId) { papa.finger = null; } }
            F.horche(window, 'pointerup', los); F.horche(window, 'pointercancel', los);
            F.horche(window, 'resize', groesse);
            F.horche(F.feld, 'click', function (e) {
                var k = e.target.closest ? e.target.closest('.hk-modus') : null, w;
                if (!k || phase !== 'wahl') { return; }
                zwei = k.dataset.zwei === '1'; F.extra.zweiSpieler = zwei; papa.vmax = zwei ? 7 : KI_TEMPO;
                w = LB.q('.hk-wahl', F.feld); if (w) { w.remove(); }
                LB.ton.spiel('klick'); F.los(); heim(); anstoss('kind');
            });

            groesse(); heim(); puck.u = A / 2;
            LB.probe.hockey = {
                F: F,
                /* n Schritte zu je dt Sekunden rechnen und einmal malen (die Bilder der Tests laufen in kuenstlicher Zeit) */
                schritt: function (dt, n) { var i; F.los(); for (i = 0; i < (n || 1); i++) { if (F.tot()) { break; } F.zeit += dt; schritt(dt); } mal(); },
                stand: function () { return { phase: phase, zwei: zwei, A: A, E: E, hoch: hoch, kind: kind, papa: papa, puck: puck, kapseln: kapseln }; },
                puck: function (u, v, vu, vv) { puck.u = u; puck.v = v; puck.vu = vu || 0; puck.vv = vv || 0; puck.an = true; },
                ort: function (u, v) { var r = F.feld.getBoundingClientRect(), p = P(u, v); return { x: r.left + p[0], y: r.top + p[1] }; }
            };
            F.schleife(schritt, mal);
            return function () { spaeter.forEach(clearTimeout); if (LB.probe.hockey && LB.probe.hockey.F === F) { delete LB.probe.hockey; } F.aufraeumen(); };
        }
    });
})();
