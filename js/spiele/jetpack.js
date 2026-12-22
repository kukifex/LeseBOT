/* Spass-Spiel "Jetpack-Flug" (ohne Lesen): Finger halten = steigen, loslassen = sinken. Schrauben sammeln, Gewitterwolken ausweichen.
   Kein Game Over: eine Wolke bremst nur. Genug Schrauben = eine Kapsel mit einem neuen Teil.
   Muster fuer ein Spass-Spiel mit dem Rahmen LB.spass (siehe README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 45, ZIEL = 20;

    LB.spiele.reg({
        id: 'jetpack', art: 'spass', n: 'Jetpack-Flug', bild: '🚀', braucht: 'ruecken-flieger-s',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'jetpack', dauer: DAUER, ziel: ZIEL, tipp: 'Finger halten = hoch' });
            F.feld.innerHTML = '<canvas></canvas><div class="jp-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-flug' }) + '</div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), rob = LB.q('.jp-rob', F.feld);
            var W = 0, H = 0, y = 0.5, vy = 0, halten = false, naechst = 0.6, turbo = 0, bremse = 0;
            var dinge = [], funken = [], hinten = [], stadt = [], i;
            F.extra.schrauben = 0; F.extra.sterne = 0; F.extra.turbo = 0;

            function groesse() {
                var r = F.feld.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
                W = r.width; H = r.height;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                c.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
            groesse();
            for (i = 0; i < 60; i++) { hinten.push({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 1.8 + 0.4, v: 0.02 + Math.random() * 0.05 }); }
            for (i = 0; i < 26; i++) { stadt.push({ x: i / 13, b: 0.04 + Math.random() * 0.05, h: 0.08 + Math.random() * 0.22, f: Math.random() < 0.5 }); }

            function setze() {
                var art = Math.random(), yy = 0.12 + Math.random() * 0.74, k;
                if (art < 0.16) { dinge.push({ a: 'wolke', x: 1.1, y: yy, r: 0.085 }); }
                else if (art < 0.23) { dinge.push({ a: 'stern', x: 1.1, y: yy, r: 0.05 }); }
                else if (art < 0.28 && turbo <= 0) { dinge.push({ a: 'turbo', x: 1.1, y: yy, r: 0.09 }); }
                else if (art < 0.55) { for (k = 0; k < 5; k++) { dinge.push({ a: 'schraube', x: 1.1 + k * 0.07, y: LB.klemm(yy + Math.sin(k * 0.9) * 0.09, 0.1, 0.9), r: 0.035, w: Math.random() * 6 }); } }
                else { dinge.push({ a: 'schraube', x: 1.1, y: yy, r: 0.035, w: Math.random() * 6 }); }
            }
            function stieb(x, yy, farbe, n) {
                for (var k = 0; k < n; k++) {
                    funken.push({ x: x, y: yy, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, l: 0.5 + Math.random() * 0.3, f: farbe, r: 2 + Math.random() * 4 });
                }
            }
            function schritt(dt) {
                var tempo = (0.42 + F.zeit / DAUER * 0.18) * (turbo > 0 ? 1.9 : 1) * (bremse > 0 ? 0.45 : 1);
                var rx = W * 0.24, ry, rr = H * 0.085, k, d, dx, dy;
                if (turbo > 0) { turbo -= dt; } if (bremse > 0) { bremse -= dt; }
                vy += (halten ? -2.3 : 1.7) * dt; vy = LB.klemm(vy, -0.85, 0.85);
                y += vy * dt;
                if (y < 0.1) { y = 0.1; vy = 0; } if (y > 0.88) { y = 0.88; vy = 0; }
                ry = y * H;
                naechst -= dt * (turbo > 0 ? 1.6 : 1);
                if (naechst <= 0) { setze(); naechst = 0.32 + Math.random() * 0.3; }
                for (k = dinge.length - 1; k >= 0; k--) {
                    d = dinge[k]; d.x -= tempo * dt; if (d.w != null) { d.w += dt * 4; }
                    dx = d.x * W - rx; dy = d.y * H - ry;
                    if (dx * dx + dy * dy < Math.pow(rr + d.r * H, 2)) {
                        if (d.a === 'schraube') { F.punkt(1); F.extra.schrauben += 1; LB.ton.spiel('schraube'); stieb(d.x * W, d.y * H, '#ffd23c', 6); dinge.splice(k, 1); }
                        else if (d.a === 'stern') { F.punkt(5); F.extra.sterne += 1; LB.ton.spiel('stern'); stieb(d.x * W, d.y * H, '#ffffff', 18); dinge.splice(k, 1); }
                        else if (d.a === 'turbo') { turbo = 2.6; F.extra.turbo += 1; LB.ton.spiel('turbo'); stieb(d.x * W, d.y * H, '#29e6ff', 18); dinge.splice(k, 1); }
                        else if (d.a === 'wolke' && !d.hit && turbo <= 0) { d.hit = true; bremse = 0.9; F.bumm(); stieb(rx, ry, '#9fb3ff', 14); }
                        continue;
                    }
                    if (d.x < -0.2) { dinge.splice(k, 1); }
                }
                if (halten || turbo > 0) { funken.push({ x: rx - rr * 0.5, y: ry + rr * 0.4, vx: -260 - Math.random() * 120, vy: 60 + Math.random() * 80, l: 0.35, f: Math.random() < 0.5 ? '#ff9d2e' : '#ffe14a', r: 5 + Math.random() * 6 }); }
                for (k = funken.length - 1; k >= 0; k--) {
                    d = funken[k]; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt;
                    if (d.l <= 0) { funken.splice(k, 1); }
                }
                hinten.forEach(function (s) { s.x -= s.v * dt * (turbo > 0 ? 3 : 1); if (s.x < 0) { s.x += 1; } });
                stadt.forEach(function (s) { s.x -= 0.12 * tempo * dt; if (s.x < -0.1) { s.x += 2; } });
            }
            function mal() {
                var g = c.createLinearGradient(0, 0, 0, H), k, d, x, yy, r;
                g.addColorStop(0, '#141a3c'); g.addColorStop(0.6, '#3b2a6b'); g.addColorStop(1, '#e0634a');
                c.fillStyle = g; c.fillRect(0, 0, W, H);
                c.fillStyle = '#fff';
                hinten.forEach(function (s) { c.globalAlpha = 0.4 + s.r * 0.25; c.beginPath(); c.arc(s.x * W, s.y * H, s.r, 0, 7); c.fill(); });
                c.globalAlpha = 1;
                stadt.forEach(function (s) {
                    c.fillStyle = s.f ? '#1b1740' : '#251d52';
                    c.fillRect(s.x * W, H - s.h * H, s.b * W + 2, s.h * H);
                    c.fillStyle = 'rgba(255,220,120,.55)';
                    for (k = 0; k < 3; k++) { c.fillRect(s.x * W + s.b * W * 0.25, H - s.h * H + 10 + k * 22, s.b * W * 0.2, 8); }
                });
                for (k = 0; k < dinge.length; k++) {
                    d = dinge[k]; x = d.x * W; yy = d.y * H; r = d.r * H;
                    if (d.a === 'schraube') {
                        c.save(); c.translate(x, yy); c.rotate(d.w);
                        c.fillStyle = '#ffd23c'; c.strokeStyle = '#3a2c00'; c.lineWidth = 3; c.beginPath();
                        for (var e = 0; e < 6; e++) { c.lineTo(Math.cos(e * Math.PI / 3) * r, Math.sin(e * Math.PI / 3) * r); }
                        c.closePath(); c.fill(); c.stroke();
                        c.fillStyle = '#3a2c00'; c.beginPath(); c.arc(0, 0, r * 0.42, 0, 7); c.fill(); c.restore();
                    } else if (d.a === 'stern') {
                        c.font = (r * 2.2) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', x, yy);
                    } else if (d.a === 'turbo') {
                        c.strokeStyle = '#29e6ff'; c.lineWidth = 8; c.beginPath(); c.ellipse(x, yy, r * 0.55, r, 0, 0, 7); c.stroke();
                        c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, yy, r * 0.55, r, 0, 0, 7); c.stroke();
                        c.fillStyle = '#fff'; c.font = '700 ' + Math.max(16, r * 0.42) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
                        c.fillText('Turbo', x, yy - r - 4);
                    } else {
                        c.globalAlpha = d.hit ? 0.35 : 1; c.fillStyle = '#4a4f6a'; c.strokeStyle = '#141829'; c.lineWidth = 3;
                        [[-0.7, 0.15, 0.6], [0, -0.2, 0.8], [0.7, 0.15, 0.6], [0, 0.3, 0.7]].forEach(function (b) {
                            c.beginPath(); c.arc(x + b[0] * r, yy + b[1] * r, b[2] * r, 0, 7); c.fill(); c.stroke();
                        });
                        c.fillStyle = '#4a4f6a'; c.fillRect(x - r * 0.8, yy - r * 0.2, r * 1.6, r * 0.6);
                        c.font = (r * 0.9) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', x, yy + r * 0.1); c.globalAlpha = 1;
                    }
                }
                for (k = 0; k < funken.length; k++) {
                    d = funken[k]; c.globalAlpha = Math.max(0, d.l * 2); c.fillStyle = d.f; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill();
                }
                c.globalAlpha = 1;
                rob.style.transform = 'translate(' + (W * 0.24) + 'px,' + (y * H) + 'px) translate(-50%,-50%) rotate(' + (vy * 22 + (turbo > 0 ? 8 : 0)) + 'deg)';
            }
            F.horche(F.feld, 'pointerdown', function (e) { e.preventDefault(); halten = true; });
            F.horche(window, 'pointerup', function () { halten = false; });
            F.horche(window, 'pointercancel', function () { halten = false; });
            F.horche(window, 'keydown', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); halten = true; F.los(); } });
            F.horche(window, 'keyup', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp') { halten = false; } });
            F.horche(window, 'resize', function () { groesse(); mal(); });   /* nach dem Drehen des Tablets sofort neu malen */
            if (new URLSearchParams(location.search).get('auto')) {   /* Bildschirmfoto: ein Stueck vorspulen */
                F.los();
                for (i = 0; i < 400; i++) { halten = (i % 60) < 26; F.zeit += 0.016; schritt(0.016); }
            }
            F.schleife(schritt, mal);
            return F.aufraeumen;
        }
    });
})();
