/* Test "Team, Verwandlung, Kombi-Mech" (js/mod/crew.js): laeuft mit kuenstlichen Klicks und meldet mit LB.testlog.
   dev.html?demo=1&alles=1&mit=js/mod/crew.js,css/s-crew.css,tests/t-crew.js&schirm=hangar

   Bilder einzelner Zustaende (dann kein Testlauf; alle Zeitgeber stehen, die Animationen sind auf die Zeit t gestellt):
   &bild=kontakt                           die vier Crew-Roboter und Krakel gross, darunter die Brustbilder
   &bild=hangar&n=0…5[&modus=1]            Hangar mit n Team-Mitgliedern, auf Wunsch mit Modus-Abzeichen
   &bild=crew&n=1…5[&tipp=Kora]            Bildschirm "Team", auf Wunsch winkt jemand
   &bild=vw&stil=ninja&t=0|1400|…|ende     Verwandlung zur Zeit t (Millisekunden) oder das Endbild
   &bild=km&n=1…5&t=0|900|…|ende           Kombi-Mech nach dem n-ten Gebiet; &kurz=1 = "Störung behoben!"
   &bild=posen[&serien=sab]                die zehn Posen der Modi nebeneinander */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), bild = P.get('bild') || '';
    var st0 = window.setTimeout, zeitgeber = [];
    var NAMEN = ['Kora', 'Volt', 'Nox', 'Terra', 'Krakel'];
    if (bild) { window.setTimeout = function () { var id = st0.apply(window, arguments); zeitgeber.push(id); return id; }; }

    function log(t, ok) {
        LB.testlog(t, ok);
        var d = document.getElementById('testlog');         /* viele Zeilen: klein und in drei Spalten, damit alles auf ein Bild passt */
        if (d && !d.dataset.klein) { d.dataset.klein = '1'; d.style.left = '70px'; d.style.maxWidth = 'none'; d.style.columns = '3'; d.style.columnGap = '10px'; d.style.font = '8.5px/1.2 Consolas,monospace'; }
    }
    function blaseFertig() { document.getAnimations().forEach(function (a) { if (a.animationName === 'blase') { try { a.finish(); } catch (e) { /* egal */ } } }); }
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function warte(ms) { return new Promise(function (r) { st0(r, ms); }); }
    function bis(fn, max) {
        return new Promise(function (r) {
            var t = 0;
            (function schau() { if (fn()) { return r(true); } t += 100; if (t > max) { return r(false); } st0(schau, 100); })();
        });
    }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function R() { return LB.robot; }
    function mass(el) { var b = el.getBoundingClientRect(); return Math.min(b.width, b.height); }
    function kleinstes(sel) { return Math.round(Math.min.apply(null, qa(sel).map(mass).concat([9999]))); }
    /* ganzer Roboter in einem Stil; serien = 'sss…' oder gemischt je Platz */
    function ganz(st, serien) {
        var c = { teile: {}, farben: LB.stand.robot.farben };
        R().REIHE.forEach(function (p, i) {
            var id = p + '-' + st + '-' + (serien ? serien.charAt(i % serien.length) : 's');
            c.teile[p] = R().PLATZ[p].seiten ? [id, id] : id;
        });
        return c;
    }
    function teamKnopf() { return qa('.hg-klein .knopf').filter(function (b) { return /Team/.test(b.textContent); })[0] || null; }
    function setzeTeam(n) {
        var k = LB.kampagne.stand(), G = LB.kampagne.GEBIETE;
        k.crew = NAMEN.slice(0, n); k.gebiet = n; k.mission = 0; k.feier = n ? G[n - 1].id : null; k.feierArt = null;
        return k;
    }
    function stelle(t) {
        document.getAnimations().forEach(function (a) { try { a.pause(); a.currentTime = t; } catch (e) { /* egal */ } });
    }

    /* ---------- Bilder ---------- */
    async function zeigeBild() {
        if (!(await bis(function () { return LB.stand && LB.app.aktuell(); }, 8000))) { return log('App startet nicht', false); }
        var S = LB.stand, n = parseInt(P.get('n') || '0', 10), t = P.get('t') || 'ende', k, d, el;
        if (bild === 'kontakt') {
            d = document.createElement('div');
            d.style.cssText = 'position:fixed;inset:0;z-index:90;background:#1b2434;display:flex;flex-direction:column;gap:10px;padding:14px;color:#fff;font:700 26px Andika,sans-serif';
            d.innerHTML = '<div style="flex:1;min-height:0;display:flex;gap:10px">' + LB.crew.liste.map(function (m) {
                return '<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;background:#2b3850;border-radius:14px;padding:8px"><div style="flex:1;min-height:0;width:100%">' +
                    LB.crew.svg(m.name, 'cw-still') + '</div><div>' + m.name + ' – ' + m.eigenart + '</div></div>';
            }).join('') + '</div><div style="flex:none;height:150px;display:flex;gap:10px;justify-content:center">' + LB.crew.liste.map(function (m) {
                return '<div style="width:150px;height:150px;background:#dfe6f3;border-radius:14px;overflow:hidden" class="t-brust">' + LB.crew.kopfSvg(m.name) + '</div>';
            }).join('') + '</div>';
            document.body.appendChild(d);
            qa('svg', d).forEach(function (s) { s.style.width = '100%'; s.style.height = '100%'; s.style.display = 'block'; });
            return;
        }
        if (bild === 'posen') {             /* die zehn Posen der Modi nebeneinander (Endbild) */
            d = document.createElement('div');
            d.style.cssText = 'position:fixed;inset:0;z-index:90;background:#1b2434;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(2,1fr);gap:8px;padding:8px;color:#fff;font:700 22px Andika,sans-serif;text-align:center';
            d.innerHTML = Object.keys(R().STILE).map(function (st) {
                return '<div class="vw-ende vw-' + st + '" style="min-height:0;display:flex;flex-direction:column;align-items:center;background:#2b3850;border-radius:14px;overflow:hidden"><div>' + LB.crew.modusName(st) +
                    '</div><div style="flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center"><div class="vw-pose">' + R().svg(ganz(st, P.get('serien') || 's'), { klasse: 'vw-rob' }) + '</div></div></div>';
            }).join('');
            document.body.appendChild(d);
            return;
        }
        if (bild === 'hangar') {
            k = setzeTeam(n); k.feier = null;
            if (P.get('stil')) { S.robot = ganz(P.get('stil')); }
            if (P.get('modus')) { S.crew = { modi: [LB.crew.stilVon(S.robot)] }; }
            LB.app.zeige('hangar');
            if (P.get('ruft')) { LB.crew.sagt(P.get('ruft')); el = q('.cw-hg [data-name="' + P.get('ruft') + '"]'); if (el) { el.classList.add('cw-ruft'); } }
            zeitgeber.forEach(clearTimeout); blaseFertig();
            return;
        }
        if (bild === 'crew') {
            k = setzeTeam(n); k.feier = null;
            S.gesehen.crew = 1;
            S.crew = { modi: (P.get('modi') || 'hightech,ninja,dino').split(',').filter(Boolean) };
            LB.app.zeige('crew');
            if (P.get('tipp')) { klick(q('.cw-mit[data-name="' + P.get('tipp') + '"]')); }
            zeitgeber.forEach(clearTimeout); blaseFertig();
            return;
        }
        if (bild === 'vw') {
            S.robot = ganz(P.get('stil') || 'ninja', P.get('serien') || 's');
            LB.app.zeige('verwandlung', { stil: P.get('stil') || 'ninja', nochmal: true });
            zeitgeber.forEach(clearTimeout);
            if (t === 'ende') { klick(q('.vw-buehne')); } else { stelle(parseInt(t, 10)); }
            return;
        }
        if (bild === 'km') {
            k = setzeTeam(n);
            if (P.get('kurz')) { k.feier = LB.kampagne.GEBIETE[2].id; k.feierArt = 'stoerung'; }
            LB.app.zeige('sieg');
            zeitgeber.forEach(clearTimeout);
            if (t === 'ende') { klick(q('.km-buehne')); } else { stelle(parseInt(t, 10)); }
            zeitgeber.forEach(clearTimeout);
            return;
        }
    }

    /* ---------- Testlauf ---------- */
    async function lauf() {
        if (!(await bis(function () { return LB.stand && LB.app.aktuell(); }, 8000))) { return log('App startet nicht', false); }
        var S = LB.stand, k = LB.kampagne.stand(), G = LB.kampagne.GEBIETE, CR = LB.crew, robos, fehl = [], zahl = 0, gleich = [], texte = [], i, n, st, el, b, blase, r1, r2, r3, ok, stile, posen = {}, titel = {};
        log('Start: Hangar, keine Verwandlung von selbst', LB.app.aktuell() === 'hangar');

        /* 1. Die Crew */
        robos = CR.liste.filter(function (m) { return !!m.cfg; });
        log('zwölf Crew-Roboter und drei Gauner', robos.length === 12 && CR.liste.length === 15 && !!CR.hol('Krakel') && CR.hol('Krakel').krakel === true);
        robos.forEach(function (m) {
            R().REIHE.forEach(function (p) {
                [].concat(m.cfg.teile[p]).forEach(function (id) { var t = R().teil(id); zahl++; if (!t || t.platz !== p) { fehl.push(m.name + ':' + id); } });
            });
        });
        log(zahl + ' Teile der Crew geprüft, alle gibt es' + (fehl.length ? ' – fehlt: ' + fehl.join(', ') : ''), fehl.length === 0 && zahl === 156);
        R().REIHE.forEach(function (p) {
            var ids = robos.map(function (m) { return [].concat(m.cfg.teile[p])[0]; });
            var n0 = p === 'kopf' || p === 'torso' ? 12 : 4; ids = ids.slice(0, n0);            /* Kopf und Koerper machen den Umriss: bei allen zwoelf anders */
            if (ids.filter(function (x, j) { return ids.indexOf(x) === j; }).length !== n0) { gleich.push(p); }
        });
        log('jeder der zehn Plätze ist bei den ersten vier ein anderes Teil, Kopf und Körper bei allen zwölf' + (gleich.length ? ' – gleich: ' + gleich.join(', ') : ''), gleich.length === 0);
        log('keiner ist der Standardroboter in anderer Farbe', robos.every(function (m) { var s = R().standard(); return R().REIHE.every(function (p) { return [].concat(m.cfg.teile[p])[0] !== [].concat(s.teile[p])[0]; }); }));
        log('zwölf verschiedene Hauptfarben', robos.map(function (m) { return m.cfg.farben.c1; }).filter(function (x, j, l) { return l.indexOf(x) === j; }).length === 12);
        log('Stile wie bestellt (Kora hightech/rettung, Volt elementar/gigant, Nox ninja, Terra baustelle/dino)', [['Kora', 'hightech rettung'], ['Volt', 'elementar gigant'], ['Nox', 'ninja'], ['Terra', 'baustelle dino']].every(function (x) {
            return R().REIHE.every(function (p) { return [].concat(CR.hol(x[0]).cfg.teile[p]).every(function (id) { return x[1].split(' ').indexOf(R().teil(id).st) >= 0; }); });
        }));
        CR.liste.forEach(function (m) { texte = texte.concat(m.sprueche, [m.eigenart, m.hallo]); });
        log('jede Figur: Eigenart und 4–5 Sprüche', CR.liste.every(function (m) { return m.eigenart && m.hallo && m.sprueche.length >= 4 && m.sprueche.length <= 5; }));
        log('kein verbotenes Wort in ' + texte.length + ' Texten', !texte.some(function (t) { return /aufgabe|übung|richtig|falsch|level|lesen|lernen/i.test(t); }));
        log('LB.crew.svg liefert jede Figur', CR.liste.every(function (m) { var s = CR.svg(m.name, 'cw-still'); return /^<svg/.test(s) && s.indexOf('undefined') < 0 && s.length > 800; }) && CR.svg('Niemand') === '');

        /* 2. Hangar und Bildschirm "Team" */
        k.crew = []; k.feier = null; S.gesehen.crew = 1;
        LB.app.zeige('hangar'); await warte(60);
        log('ohne Team: keine Figuren, kein Knopf "Team"', !q('.cw-klein') && !teamKnopf() && CR.dabei().length === 0);
        k.crew = ['Kora', 'Volt', 'Unbekannt', 'Kora'];
        LB.app.zeige('hangar'); await warte(60);
        log('dabei() kennt nur echte Namen, jeden einmal', CR.dabei().join(',') === 'Kora,Volt');
        log('zwei im Team stehen im Hangar', qa('.hg-deko .cw-klein').length === 2 && !!q('.cw-klein[data-name="Kora"] svg') && !!q('.cw-klein[data-name="Volt"] svg'));
        r1 = q('.cw-klein[data-name="Kora"]').getBoundingClientRect(); r2 = q('.hg-robot').getBoundingClientRect(); r3 = q('.cw-klein[data-name="Volt"]').getBoundingClientRect();
        log('links und rechts von seinem Roboter, kleiner als er', r1.left + r1.width / 2 < r2.left + r2.width * 0.3 && r3.left + r3.width / 2 > r2.left + r2.width * 0.7 && r1.height < r2.height * 0.6 && r1.height > 60);
        log('die Figuren im Hangar bewegen sich nicht', qa('.cw-klein .g, .cw-klein .l, .cw-klein .rb-arm, .cw-klein .rb-koerper').every(function (x) { return getComputedStyle(x).animationName === 'none'; }));
        log('Hangar-Tasten bleiben tippbar (Schmuck fängt nichts ab)', getComputedStyle(q('.cw-hg')).pointerEvents === 'none');
        b = teamKnopf();
        log('Knopf "Team" ist da', !!b && /🤝/.test(b.textContent));
        if (!b) { return log('ohne Knopf geht es nicht weiter', false); }
        klick(b); await warte(60);
        log('Knopf öffnet den Bildschirm "Team"', LB.app.aktuell() === 'crew');
        log('Aufstellung: zwei Mitglieder und sein Roboter', qa('.cw-mit[data-name]').length === 2 && qa('.cw-mit.cw-ich').length === 1);
        log('Namen als Lesetext: ' + qa('.cw-mit[data-name] .cw-name').map(function (x) { return x.textContent; }).join(', '), qa('.cw-name').every(function (x) { return x.classList.contains('lesetext'); }) && q('.cw-mit[data-name="Kora"] .cw-name').textContent === 'Kora');
        log('kleinste Schrift der Namen ' + Math.round(parseFloat(getComputedStyle(q('.cw-name')).fontSize)) + ' px', parseFloat(getComputedStyle(q('.cw-name')).fontSize) >= 28);
        log('kleinstes Tippziel ' + kleinstes('.cw-s button') + ' px', kleinstes('.cw-s button') >= 56);
        el = q('.cw-mit[data-name="Kora"]'); klick(el); await warte(80);
        blase = q('.fx-blase .txt');
        log('Tippen: Kora winkt', q('.cw-mit[data-name="Kora"] svg').classList.contains('rb-wink') && el.classList.contains('cw-dran'));
        log('… und sagt einen ihrer Sprüche: ' + (blase ? blase.textContent : '–'), !!blase && blase.textContent.indexOf('Kora: ') === 0 && CR.hol('Kora').sprueche.indexOf(blase.textContent.slice(6)) >= 0);
        log('die Sprechblase zeigt ihr Gesicht und steht oben (Namen bleiben frei)', !!q('.fx-blase.cw-blase .piko svg.rb') && q('.fx-blase').getBoundingClientRect().bottom < q('.cw-name').getBoundingClientRect().top);
        await warte(3000);
        log('danach steht sie wieder still', q('.cw-mit[data-name="Kora"] svg').classList.contains('cw-still') && !q('.cw-mit[data-name="Kora"] svg').classList.contains('rb-wink'));
        klick(q('.cw-mit.cw-ich')); await warte(60);
        log('sein eigener Roboter jubelt', q('.cw-mit.cw-ich svg').classList.contains('rb-jubel'));
        k.crew = NAMEN.slice();
        LB.app.zeige('crew'); await warte(60);
        log('fünf im Team: alle in der Aufstellung', qa('.cw-mit[data-name]').length === 5 && !!q('.cw-mit.cw-kr[data-name="Krakel"]'));
        r1 = q('.cw-reihe').getBoundingClientRect();
        log('alle Figuren und Namen im Bild', qa('.cw-mit, .cw-name').every(function (x) { var c = x.getBoundingClientRect(); return c.left >= -1 && c.right <= window.innerWidth + 1 && c.top >= r1.top - 1 && c.bottom <= window.innerHeight + 1; }) &&
            qa('.cw-mit').every(function (x) { return x.getBoundingClientRect().height > 100; }));
        r2 = q('.cw-modi').getBoundingClientRect();
        log('die Modi-Leiste liegt ganz im Bild', r2.bottom <= window.innerHeight + 1 && r2.top >= r1.bottom - 1);
        klick(q('.cw-mit[data-name="Krakel"]')); await warte(80);
        blase = q('.fx-blase .txt');
        log('Krakel wackelt und sagt etwas: ' + (blase ? blase.textContent : '–'), q('.cw-mit[data-name="Krakel"] svg').classList.contains('cw-wackel') && !!blase && blase.textContent.indexOf('Krakel: ') === 0);
        klick(q('.cw-raus')); await warte(60);
        log('✕ führt in den Hangar, dort stehen alle fünf', LB.app.aktuell() === 'hangar' && qa('.hg-deko .cw-klein').length === 5 && !!q('.cw-klein.cw-kr'));
        r1 = q('.hg-mitte').getBoundingClientRect();
        log('alle fünf zu sehen: ' + qa('.hg-deko .cw-klein').map(function (x) { var c = x.getBoundingClientRect(); return x.dataset.name + ' ' + Math.round(c.left) + '–' + Math.round(c.right); }).join(', '),
            qa('.hg-deko .cw-klein').every(function (x) { var c = x.getBoundingClientRect(), m = c.left + c.width / 2; return m > 0 && m < window.innerWidth && c.top >= r1.top - 2 && c.bottom <= r1.bottom + 2; }));
        r2 = q('.hg-seite').getBoundingClientRect();
        log('niemand steht hinter dem Bauplan-Kasten', qa('.hg-deko .cw-klein').every(function (x) { var c = x.getBoundingClientRect(); return c.right <= r2.left + 12 || c.left >= r2.right || c.bottom <= r2.top || c.top >= r2.bottom; }));
        /* ab und zu ein Spruch beim Oeffnen des Hangars */
        n = 0;
        for (i = 0; i < 6; i++) {
            LB.app.zeige('hangar'); await warte(1500);
            blase = q('.fx-blase .txt');
            if (blase && NAMEN.some(function (x) { return blase.textContent.indexOf(x + ': ') === 0; })) { n++; }
        }
        log('sechsmal Hangar geöffnet: ' + n + ' Sprüche (ab und zu, nicht jedes Mal)', n >= 1 && n <= 3);

        /* 3. Verwandlung */
        var kap = 0, woher = '', kapsel0 = LB.belohnung.kapsel, besitz0;
        LB.belohnung.kapsel = function (w) { kap++; woher = w; return kapsel0.apply(LB.belohnung, arguments); };
        S.besitz = S.besitz.filter(function (id) { return !/-b$/.test(id); });        /* die B-Serie fehlt: eine Kapsel hat etwas zu geben */
        S.zeigen = []; S.neu = []; S.crew = { modi: [] }; S.robot = R().standard();
        besitz0 = S.besitz.length;
        log('Standardroboter trägt einen ganzen Stil: ' + CR.stilVon(S.robot), CR.stilVon(S.robot) === 'hightech' && CR.offenerModus() === 'hightech');
        LB.app.zeige('hangar'); await warte(60);
        log('ohne Bauen keine Verwandlung (Hangar bleibt), kein Abzeichen', LB.app.aktuell() === 'hangar' && !q('.cw-modus') && kap === 0);
        LB.app.zeige('werkstatt'); await warte(60);
        klick(q('.werk .fertig')); await warte(80);
        log('Werkstatt → Fertig: Verwandlung', LB.app.aktuell() === 'verwandlung');
        if (LB.app.aktuell() !== 'verwandlung') { return log('ohne Verwandlung geht es nicht weiter', false); }
        log('Titel: ' + q('.vw-titel').textContent, q('.vw-titel').textContent === 'HIGHTECH-MODUS' && !!q('.vw.vw-hightech'));
        log('gemerkt in LB.stand.crew.modi', S.crew.modi.join(',') === 'hightech');
        log('eine Kapsel (woher: ' + woher + '), ein Teil mehr', kap === 1 && woher === 'modus' && S.besitz.length === besitz0 + 1 && S.zeigen.length === 1);
        log('die Augen sind als letzter Platz erkannt', !!q('.vw-rob .vw-visier'));
        log('zehn Stufen von den Füßen zum Kopf', ['.rb-fussL *', '.rb-beine *', '.rb-ruecken *', '.rb-torso *', '.rb-kern *', '.rb-hand *', '.rb-arm > :not(.rb-hand)', '.rb-armL > :not(.rb-arm)', '.rb-kopf > :not(g)', '.vw-visier *']
            .map(function (s2) { var x = q('.vw-rob ' + s2); return x ? getComputedStyle(x).getPropertyValue('--i').trim() : '?'; }).join('') === '0123456789');
        log('läuft noch (nicht übersprungen)', !q('.vw.vw-ende'));
        klick(q('.vw [data-w]')); await warte(60);
        log('erster Tipp überspringt nur: Endbild, noch derselbe Bildschirm', LB.app.aktuell() === 'verwandlung' && !!q('.vw.vw-ende'));
        log('Tippziel "Weiter" ' + kleinstes('.vw button') + ' px', kleinstes('.vw button') >= 56);
        r1 = q('.vw-titel').getBoundingClientRect(); r2 = q('.vw-pose').getBoundingClientRect();
        log('Titel passt in die Breite (' + Math.round(r1.width) + ' von ' + window.innerWidth + ' px), Schrift ' + Math.round(parseFloat(getComputedStyle(q('.vw-titel')).fontSize)) + ' px', r1.left >= 0 && r1.right <= window.innerWidth && parseFloat(getComputedStyle(q('.vw-titel')).fontSize) >= 60);
        log('Roboter groß im Bild (' + Math.round(r2.height) + ' px hoch)', r2.height > window.innerHeight * 0.4 && r2.top >= 0 && r2.bottom <= window.innerHeight + 2);
        klick(q('.vw [data-w]')); await warte(80);
        log('Weiter → das neue Teil aus der Kapsel', LB.app.aktuell() === 'teil');
        if (q('.teilneu [data-sp]')) { klick(q('.teilneu [data-sp]')); await warte(80); }
        log('danach Hangar, keine zweite Verwandlung', LB.app.aktuell() === 'hangar' && kap === 1);
        log('Abzeichen im Hangar: ' + (q('.cw-modus') ? q('.cw-modus').textContent : '–'), !!q('.cw-modus') && /HIGHTECH-MODUS/.test(q('.cw-modus').textContent));
        LB.app.zeige('werkstatt'); await warte(60); klick(q('.werk .fertig')); await warte(80);
        log('derselbe Stil noch einmal: nichts', LB.app.aktuell() === 'hangar' && kap === 1 && S.crew.modi.length === 1);
        /* gemischt */
        S.robot = ganz('ninja'); S.robot.teile.kopf = 'kopf-dino-s';
        LB.app.zeige('werkstatt'); await warte(60); klick(q('.werk .fertig')); await warte(80);
        log('gemischter Roboter (9 Ninja, 1 Dino): keine Verwandlung, kein Abzeichen', LB.app.aktuell() === 'hangar' && kap === 1 && CR.stilVon(S.robot) === null && !q('.cw-modus'));
        S.robot = ganz('ninja'); S.robot.teile.arme = ['arme-ninja-s', 'arme-tier-s'];
        LB.app.zeige('werkstatt'); await warte(60); klick(q('.werk .fertig')); await warte(80);
        log('nur der rechte Arm anders: keine Verwandlung', LB.app.aktuell() === 'hangar' && kap === 1);
        /* ueber "Neues Teil" → Anbauen (der Weg LB.app.vorHangar), Serien gemischt */
        S.robot = ganz('ninja'); S.robot.teile.kopf = 'kopf-dino-s'; S.zeigen = ['kopf-ninja-a'];
        LB.app.zeige('teil', { id: 'kopf-ninja-a' }); await warte(60);
        klick(q('.teilneu [data-an]')); await warte(80);
        log('"Neues Teil" → Anbauen macht den Satz voll: Verwandlung ' + (q('.vw-titel') ? q('.vw-titel').textContent : '–'), LB.app.aktuell() === 'verwandlung' && q('.vw-titel').textContent === 'NINJA-MODUS' && kap === 2);
        log('Serie egal (Kopf Serie A, Rest S)', S.robot.teile.kopf === 'kopf-ninja-a' && CR.stilVon(S.robot) === 'ninja');
        posen.ninja = getComputedStyle(q('.vw')).getPropertyValue('--pose').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aL').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aR').trim();
        /* Teile aendern sich ohne Werkstatt (Anbauen auf dem Abschluss-Bildschirm einer Runde): beim Weg zum Hangar faellt es auf */
        S.zeigen = []; LB.app.zeige('hangar'); await warte(60);
        log('Hangar nach der Verwandlung: bleibt', LB.app.aktuell() === 'hangar' && kap === 2);
        S.robot.teile = ganz('dino', 'sa').teile;
        LB.app.weiter(); await warte(80);
        log('Teile ohne Werkstatt gewechselt → auf dem Weg zum Hangar: ' + (q('.vw-titel') ? q('.vw-titel').textContent : '–'), LB.app.aktuell() === 'verwandlung' && q('.vw-titel').textContent === 'DINO-MODUS' && kap === 3);
        if (q('.vw')) { posen.dino = getComputedStyle(q('.vw')).getPropertyValue('--pose').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aL').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aR').trim(); }
        /* alle uebrigen Stile */
        stile = Object.keys(R().STILE);
        for (i = 0; i < stile.length; i++) {
            st = stile[i];
            if (S.crew.modi.indexOf(st) >= 0) { continue; }
            S.zeigen = []; S.robot = ganz(st, 'sab');
            LB.app.zeige('werkstatt'); await warte(40); klick(q('.werk .fertig')); await warte(60);
            titel[st] = LB.app.aktuell() === 'verwandlung' && q('.vw-titel') ? q('.vw-titel').textContent : '';
            if (q('.vw')) { posen[st] = getComputedStyle(q('.vw')).getPropertyValue('--pose').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aL').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aR').trim(); }
        }
        ok = stile.filter(function (x) { return x !== 'hightech' && x !== 'ninja' && x !== 'dino'; }).every(function (x) { return titel[x] === String(R().STILE[x]).toUpperCase() + '-MODUS'; });
        log('alle zwanzig Stile erreichbar: ' + S.crew.modi.length + ' Modi, ' + kap + ' Kapseln', ok && S.crew.modi.length === 20 && kap === 20);
        S.robot = ganz('hightech'); LB.app.zeige('verwandlung', { stil: 'hightech', nochmal: true });
        posen.hightech = getComputedStyle(q('.vw')).getPropertyValue('--pose').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aL').trim() + '|' + getComputedStyle(q('.vw')).getPropertyValue('--aR').trim();
        log('zwanzig verschiedene Posen', stile.every(function (x) { return posen[x] && posen[x].length > 6; }) && stile.map(function (x) { return posen[x]; }).filter(function (x, j, l) { return l.indexOf(x) === j; }).length === 20);
        n = 0;
        for (i = 0; i < stile.length; i++) {
            S.zeigen = []; S.robot = ganz(stile[i], 'bas');
            LB.app.zeige('werkstatt'); await warte(40); klick(q('.werk .fertig')); await warte(60);
            if (LB.app.aktuell() !== 'hangar' || !q('.cw-modus')) { n++; }
        }
        log('jeder Stil genau einmal: zweite Runde ohne Verwandlung, aber mit Abzeichen', n === 0 && kap === 20 && S.crew.modi.length === 20);
        /* Team-Bildschirm: gefundene Modi, noch einmal ansehen */
        S.crew.modi = ['hightech', 'ninja', 'dino']; S.robot = ganz('weltraum'); S.zeigen = [];
        LB.app.zeige('crew'); await warte(60);
        log('Team-Bildschirm: "' + q('.cw-mzahl').textContent.trim() + '", drei Modi offen, siebzehn "?"', /3 von 20/.test(q('.cw-mzahl').textContent) && qa('.cw-chip.an').length === 3 && qa('.cw-chip:not(.an)').length === 17);
        klick(q('.cw-chip[data-stil="dino"]')); await warte(60);
        log('Modus antippen zeigt ihn noch einmal, ohne Kapsel', LB.app.aktuell() === 'verwandlung' && q('.vw-titel').textContent === 'DINO-MODUS' && kap === 20 && S.crew.modi.length === 3);
        log('… mit einem ganzen Dino-Roboter, seiner bleibt, wie er ist', qa('.vw-rob').length === 1 && CR.stilVon(CR.cfgFuer('dino')) === 'dino' && CR.stilVon(S.robot) === 'weltraum');
        klick(q('.vw-buehne')); klick(q('.vw [data-w]')); await warte(60);
        log('Weiter führt zurück zum Team', LB.app.aktuell() === 'crew');
        S.einstellungen.effekte = false;
        LB.app.zeige('verwandlung', { stil: 'tier', nochmal: true }); await warte(40);
        log('Effekte aus: sofort das Endbild', !!q('.vw.vw-ende') && getComputedStyle(q('.vw-titel')).animationName === 'none');
        S.einstellungen.effekte = true;
        LB.belohnung.kapsel = kapsel0;

        /* 4. Kombi-Mech */
        var druck0 = LB.drucken, bekam = null, urk0, feld, fig, plan;
        log('Druck-Modul ist geladen', !!(LB.drucken && LB.drucken.urkunde));
        for (n = 1; n <= 5; n++) {
            S.zeigen = []; setzeTeam(n);
            LB.app.weiter(); await warte(80);
            if (LB.app.aktuell() !== 'sieg') { log('Gebiet ' + n + ': keine Feier', false); continue; }
            plan = CR.PLAN[Math.min(n, 4)];
            feld = q('.km-buehne').getBoundingClientRect(); fig = q('.km-figur').getBoundingClientRect();
            log('Gebiet ' + n + ' (' + G[n - 1].n + '): ' + q('.km-titel').textContent + ', Module ' + qa('.km-teil[data-name]').map(function (x) { return x.dataset.name + '=' + x.className.replace(/km-teil|km-neuer|km-kr|\s+/g, ' ').trim(); }).join(' '),
                q('.km-titel').textContent === 'KOMBI-MECH!' && qa('.km-teil[data-name]').length === n && qa('.km-teil.km-ich').length === 1 &&
                plan.every(function (rolle, j) { return q('.km-teil.km-' + rolle).dataset.name === NAMEN[j]; }) && (n < 5 ? !!q('.km-flitz') && !q('.km-kopf') : !!q('.km-kr.km-kopf') && !q('.km-flitz')));
            log('  vorgestellt: ' + q('.km-name').textContent + ' – ' + q('.km-spruch').textContent, q('.km-name').textContent === G[n - 1].crew[0] && q('.km-name').classList.contains('lesetext') && q('.km-neuer').dataset.name === G[n - 1].crew[0] && !!q('.km-portrait svg'));
            log('  der Neue dockt zuletzt an', qa('.km-teil[data-name]').every(function (x) { return parseInt(x.style.getPropertyValue('--d'), 10) <= parseInt(q('.km-neuer').style.getPropertyValue('--d'), 10); }));
            log('  Figur füllt die Bühne und bleibt im Bild (' + Math.round(fig.width) + ' × ' + Math.round(fig.height) + ' in ' + Math.round(feld.width) + ' × ' + Math.round(feld.height) + ')',
                fig.left >= feld.left - 1 && fig.right <= feld.right + 1 && fig.top >= feld.top - 1 && fig.bottom <= feld.bottom + 1 && (fig.width > feld.width - 3 || fig.height > feld.height - 3) && fig.height > 250);
            log('  Tippziele ' + kleinstes('.km button') + ' px, Titel ' + Math.round(parseFloat(getComputedStyle(q('.km-titel')).fontSize)) + ' px (Text ' + q('.km-titel').scrollWidth + ' von ' + q('.km-titel').clientWidth + ' px breit)',
                kleinstes('.km button') >= 56 && parseFloat(getComputedStyle(q('.km-titel')).fontSize) >= 60 && q('.km-titel').scrollWidth <= q('.km-titel').clientWidth + 1);
            r1 = q('.km-unten').getBoundingClientRect(); r2 = q('.km-neu').getBoundingClientRect();
            log('  Karte des Neuen und Knöpfe im Bild, nichts übereinander', r1.bottom <= window.innerHeight + 1 && r2.bottom <= q('.km-text').getBoundingClientRect().top + 1 && r2.left >= 0 && r2.right <= window.innerWidth + 1 && r2.width > 200);
            log('  Knopf "Urkunde" da (Druck-Modul geladen)', !!q('.km [data-urkunde]'));
            if (n === 2) {
                urk0 = LB.drucken.urkunde; LB.drucken.urkunde = function (g) { bekam = g; return null; };
                klick(q('.km [data-urkunde]')); await warte(40);
                LB.drucken.urkunde = urk0;
                log('  Urkunde bekommt das Gebiet aus LB.kampagne.GEBIETE, die Feier bleibt stehen', bekam === G[1] && LB.app.aktuell() === 'sieg' && k.feier === G[1].id);
            }
            if (n === 3) {
                LB.drucken = null; LB.app.zeige('sieg'); await warte(60);
                log('  ohne Druck-Modul: kein Knopf "Urkunde"', LB.app.aktuell() === 'sieg' && !q('.km [data-urkunde]') && !!q('.km [data-w]'));
                LB.drucken = druck0;
            }
            if (n === 4) {
                log('  läuft noch', !q('.km.km-ende'));
                klick(q('.km-buehne')); await warte(40);
                log('  Tipp auf das Bild überspringt das Andocken, sein Roboter jubelt', !!q('.km.km-ende') && q('.km-ich svg').classList.contains('rb-jubel') && k.feier === G[3].id);
            }
            klick(q('.km [data-w]')); await warte(80);
            log('  Weiter: feier leer, es geht weiter (' + LB.app.aktuell() + ')', k.feier === null && !k.feierArt && LB.app.aktuell() !== 'sieg');
        }
        setzeTeam(5); k.feier = G[4].id; LB.app.zeige('sieg'); await warte(60);
        log('fünftes Gebiet: "' + q('.km-ort').textContent + '" – ' + q('.km-text').textContent, /Neo-Luma/.test(q('.km-ort').textContent) && /Krakel/.test(q('.km-text').textContent) && !/lesen|lernen/i.test(q('.km-text').textContent));
        klick(q('.km [data-w]')); await warte(60);
        k.feier = null; LB.app.zeige('sieg'); await warte(60);
        log('ohne wartende Feier geht "sieg" sofort weiter (' + LB.app.aktuell() + ')', LB.app.aktuell() !== 'sieg');
        k.feier = 'gibt-es-nicht'; LB.app.zeige('sieg'); await warte(60);
        log('unbekanntes Gebiet: feier geleert, sofort weiter', LB.app.aktuell() !== 'sieg' && k.feier === null);
        S.einstellungen.effekte = false;
        setzeTeam(2); LB.app.zeige('sieg'); await warte(60);
        log('Effekte aus: sofort das Endbild', !!q('.km.km-ende') && getComputedStyle(q('.km-flug')).animationName === 'none');
        S.einstellungen.effekte = true;
        klick(q('.km [data-w]')); await warte(60);
        /* kurze Feier nach einer behobenen Stoerung */
        setzeTeam(5); k.feier = G[2].id; k.feierArt = 'stoerung'; LB.app.weiter(); await warte(60);
        log('Störung behoben (feierArt = stoerung): kurze Feier "' + (q('.km-titel') ? q('.km-titel').textContent : '–') + '", ohne Urkunde, ganzes Team, niemand wird vorgestellt',
            LB.app.aktuell() === 'sieg' && q('.km-titel').textContent === 'Störung behoben!' && !!q('.km.km-kurz') && !q('.km [data-urkunde]') && qa('.km-teil[data-name]').length === 5 && !q('.km-name') && !q('.km-flitz'));
        log('  Text: ' + (q('.km-ort') ? q('.km-ort').textContent.trim() + ' – ' + q('.km-text').textContent : '–') + ', Titel passt (' + q('.km-titel').scrollWidth + ' von ' + q('.km-titel').clientWidth + ' px)',
            /Nebelpfad/.test(q('.km-ort').textContent) && /Krakel/.test(q('.km-text').textContent) && q('.km-titel').scrollWidth <= q('.km-titel').clientWidth + 1);
        if (LB.app.aktuell() === 'sieg') { klick(q('.km [data-w]')); await warte(60); }
        log('  Weiter räumt feier und feierArt weg', k.feier === null && k.feierArt === null && LB.app.aktuell() !== 'sieg');
        setzeTeam(5); k.feier = { stoerung: 1 }; k.feierArt = null; LB.app.zeige('sieg'); await warte(60);
        log('auch eine Marke als Gegenstand gibt die kurze Feier', LB.app.aktuell() === 'sieg' && !!q('.km.km-kurz'));
        if (LB.app.aktuell() === 'sieg') { klick(q('.km [data-w]')); await warte(60); }
        log('FERTIG – Fehler im Skript: ' + LB.fehler.length + (LB.fehler.length ? ' ' + LB.fehler.join(' | ') : ''), LB.fehler.length === 0);
    }
    window.addEventListener('DOMContentLoaded', function () {
        (bild ? zeigeBild() : lauf()).catch(function (e) { log('Test abgebrochen: ' + (e && e.message) + ' ' + String(e && e.stack || '').split('\n').slice(1, 3).join(' '), false); });
    });
})();
