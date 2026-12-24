/* Test fuer js/extras.js. Aufruf (nur als Datei, mit ?demo=1):
   dev.html?demo=1&alles=1&mit=js/extras.js,css/s-extras.css,tests/t-extras.js&schirm=<name>
     t-extras                     ganzer Durchlauf mit kuenstlichen Ereignissen und Klicks, Ergebnis als Liste
     t-hangar[&hut=<hut-id>]      Hangar mit Hut, Aufkleber, Marke am Album und Hupe
     t-album[&id=gross|feier|leer|erst] Album mit Funden (gross = ein Bild angetippt, feier = Seite voll, leer = noch nichts gefunden,
                                  erst = mit Pikos Begruessung)
     t-extra[&id=<extra-id>]      Bildschirm "Ein Extra!" (Vorgabe: hut-banane) – erscheint im Spiel nicht mehr von selbst:
                                  das Extra steht nach der Runde als Karte auf dem Abschluss-Bildschirm (schirm=ergebnis)
     t-werk-extras, t-werk-merken die beiden Werkstatt-Reiter
     t-zeigen[&id=tast|pose<n>]   Buehne (tast = Tastatur offen, pose3 = dreimal angetippt)
     t-kontakt[&id=<kopf-id>]     Kontaktbogen: alle Huete und Aufkleber am Roboter; &hut=<hut-id> = ein Hut auf allen 30 Koepfen;
                                  &sticker=<sticker-id> = ein Aufkleber auf allen 30 Koerpern; &breit=<px> = Zellenbreite
     t-mass                       Messwerte der Koepfe fuer die Tabelle KOPF in extras.js */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    function X() { return LB.extras.stand(); }
    function klick(el) { if (el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    function buehne() { return document.getElementById('buehne'); }
    function sorte(art) { klick(LB.q('.ex-sorten [data-sorte="' + art + '"]')); return LB.qa('.wk-liste button.ex-karte').length; }
    function reiter(wort) { return LB.qa('.wk-reiter .reiter').filter(function (r) { return r.textContent.indexOf(wort) >= 0; })[0]; }
    function lies(id) {       /* ein geloester Lesemoment ueber den echten Weg (lernen.js) */
        var w = LB.inhalt.WOERTER.filter(function (x) { return x.id === id; })[0];
        var a = LB.lernen.eigene({ spiel: 'test', stufe: 'wort', art: 'test', item: id, zielText: w ? w.text : id });
        LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
    }
    function stil(css) { var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

    /* ---------- Vorbereitete Ansichten fuer Bildschirmfotos ---------- */
    function fuelleAlbum() {
        var rnd = LB.zufall(7), n = 0;
        LB.inhalt.WOERTER.forEach(function (w) { if (rnd() < 0.42) { LB.extras.fund(w.id); n++; } });
        X().neu = {};
        ['w-lupe', 'w-roboter', 'w-ninja', 'w-schlüssel', 'w-krokodil'].forEach(function (id) { LB.extras.fund(id); });
        X().album['w-roboter'].n = 6;
        X().feier = [];
    }
    function gibViele() {
        ['hut-banane', 'hut-krone', 'hut-topf', 'hut-propeller', 'hut-stirnband', 'sticker-blitz', 'sticker-flamme', 'sticker-eins', 'sticker-pfote',
            'hupe-troete', 'hupe-ruelpser', 'hupe-boing', 'jubel-feuer', 'jubel-weltraum'].forEach(function (id) { LB.extras.gib(id, 'test'); });
        X().frisch = { 'hut-stirnband': 1 };
    }
    LB.app.registriere('t-hangar', function () {
        gibViele(); LB.extras.gib(P.get('hut') || 'hut-party', 'test');
        LB.extras.trage('hut', P.get('hut') || 'hut-party'); LB.extras.trage('sticker', 'sticker-flamme');
        ['w-lupe', 'w-lama', 'w-sofa'].forEach(function (id) { LB.extras.fund(id); });
        LB.stand.gesehen.hangar = 1;
        LB.app.zeige('hangar');
    });
    LB.app.registriere('t-album', function (B, d) {
        if (d.id !== 'erst') { LB.stand.gesehen.album = 1; }
        if (P.get('schrift')) { LB.stand.einstellungen.schrift = parseInt(P.get('schrift'), 10); LB.app.schriftSetzen(); }   /* &schrift=0|2: kleine / grosse Leseschrift */
        if (P.get('seite')) { LB.extras.stand().seite = P.get('seite'); }
        if (d.id !== 'leer') { fuelleAlbum(); }
        LB.stand.robot.name = 'Mimo'; LB.extras.gib('hut-krone', 'test'); LB.extras.trage('hut', 'hut-krone');
        if (d.id === 'feier') { LB.stand.besitz.pop(); LB.extras.seiteVon('w-hai').w.forEach(function (id) { LB.extras.fund(id); }); }
        LB.app.zeige('album');
        if (d.id === 'gross') { klick(LB.qa('.al-bild.da').filter(function (b) { return b.textContent.indexOf('Schlüssel') >= 0 || b.textContent.indexOf('Roboter') >= 0; })[0] || LB.q('.al-bild.da')); }
    });
    LB.app.registriere('t-extra', function (B, d) {
        var id = d.id && LB.extras.VORRAT.some(function (x) { return x.id === d.id; }) ? d.id : 'hut-banane';
        LB.extras.gib(id, 'test');
        LB.app.zeige('extra', { id: id });
    });
    LB.app.registriere('t-werk-extras', function () {
        gibViele(); LB.extras.trage('hut', 'hut-banane'); LB.extras.trage('sticker', 'sticker-blitz'); LB.extras.trage('jubel', 'jubel-feuer');
        LB.app.zeige('werkstatt'); klick(reiter('Extras'));
    });
    LB.app.registriere('t-werk-merken', function () {
        var S = LB.stand;
        gibViele(); LB.extras.trage('hut', 'hut-krone'); LB.extras.trage('sticker', 'sticker-eins');
        LB.extras.merke(0);
        S.robot.teile.kopf = 'kopf-ninja-s'; S.robot.teile.torso = 'torso-dino-s'; S.robot.farben.c1 = '#1e88e5'; S.robot.farben.c3 = '#7dff5a';
        LB.extras.trage('hut', 'hut-propeller'); LB.extras.trage('sticker', null);
        LB.extras.merke(1);
        LB.app.zeige('werkstatt'); klick(reiter('Merken'));
    });
    LB.app.registriere('t-zeigen', function (B, d) {
        var n, i;
        gibViele(); LB.extras.trage('hut', P.get('hut') || 'hut-krone'); LB.extras.trage('sticker', 'sticker-blitz');
        LB.stand.robot.name = d.id === 'ohne' ? '' : 'Mimo'; LB.stand.gesehen.zeigen = 1;
        LB.app.zeige('zeigen');
        if (/^(foto|wahl-)/.test(d.id || '')) {        /* wahl-pose | wahl-effekt | wahl-hintergrund | foto [&hg=burg&ef=fluegel&trick=salto&lack=24] */
            LB.extras.VORRAT.forEach(function (x) { LB.extras.gib(x.id, 'test'); });
            if (P.get('lack')) { LB.stand.robot.farben.c1 = LB.robot.FARBEN[+P.get('lack')][0]; }
            LB.extras.trage('hintergrund', P.get('hg') === '0' ? null : 'hinter-' + (P.get('hg') || 'burg')); LB.extras.trage('effekt', 'effekt-' + (P.get('ef') || 'fluegel')); LB.app.zeige('zeigen');
            if (d.id !== 'foto') { klick(LB.q('[data-wahl="' + d.id.slice(5) + '"]')); }
            else { if (P.get('trick')) { klick(LB.q('[data-wahl="pose"]')); klick(LB.q('.zg-karte[data-id="' + P.get('trick') + '"]')); } klick(LB.q('.zg-foto')); }
        }
        if (d.id === 'tast') { klick(LB.q('.zg-name')); klick(LB.qa('.zg-taste').filter(function (t) { return t.dataset.z === 's'; })[0]); }
        if (/^pose/.test(d.id || '')) { n = parseInt(d.id.slice(4), 10) || 1; for (i = 0; i < n; i++) { klick(LB.q('.zg-fig')); } }
        /* &zeit=<ms>: Bewegungen der Figur an diese Stelle setzen (im Bildschirmfoto laufen sie sonst nicht weiter) */
        if (P.get('zeit')) { setTimeout(function () { LB.q('.zg-fig').getAnimations({ subtree: true }).forEach(function (a) { a.pause(); a.currentTime = parseInt(P.get('zeit'), 10); }); }, 50); }
    });

    /* ---------- Kontaktbogen ---------- */
    function robMit(kopf, hut, sticker, ausschnitt) {
        var S = LB.stand, teile = JSON.parse(JSON.stringify(S.robot.teile)), s;
        if (kopf) { teile.kopf = kopf; }
        s = LB.robot.svg({ teile: teile, farben: S.robot.farben, extras: { hut: hut, sticker: sticker } }, { klasse: 'x' });
        return ausschnitt ? s.replace('viewBox="-200 -260 400 530"', 'viewBox="' + ausschnitt + '"') : s;
    }
    LB.app.registriere('t-kontakt', function (B, d) {
        var kopf = d.id && LB.robot.teil(d.id) ? d.id : LB.stand.robot.teile.kopf, hut = P.get('hut'), s = '';
        var huete = LB.extras.VORRAT.filter(function (x) { return x.art === 'hut'; }), sticker = LB.extras.VORRAT.filter(function (x) { return x.art === 'sticker'; });
        stil('.tk { height: 100%; overflow: auto; padding: 6px 8px; background: #1b2434; color: #dfe7f3; font: 12px/1.2 "Segoe UI", sans-serif; }' +
            '.tk h3 { margin: 2px 0 4px; font-size: 14px; } .tk-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(' + (P.get('breit') || 104) + 'px, 1fr)); gap: 5px; margin-bottom: 6px; }' +
            '.tk-z { background: #2b3850; border-radius: 8px; padding: 2px; text-align: center; overflow: hidden; } .tk-z svg { width: 100%; height: auto; display: block; }');
        function zelle(svg, name) { return '<div class="tk-z">' + svg + LB.esc(name) + '</div>'; }
        if (P.get('sticker')) {
            s = '<h3>' + LB.esc(P.get('sticker')) + ' auf allen Körpern</h3><div class="tk-g">' + LB.robot.jePlatz.torso.map(function (t) {
                var alt = LB.stand.robot.teile.torso, bildS;
                LB.stand.robot.teile.torso = t.id; bildS = robMit(null, null, P.get('sticker'), '-105 -100 210 210'); LB.stand.robot.teile.torso = alt;
                return zelle(bildS, t.id.slice(6));
            }).join('') + '</div>';
        } else if (hut) {
            s = '<h3>' + LB.esc(hut) + ' auf allen Köpfen</h3><div class="tk-g">' + LB.robot.jePlatz.kopf.map(function (t) {
                return zelle(robMit(t.id, hut, null, '-120 -335 240 290'), t.id.slice(5) + ' ' + LB.extras.kopfMass(t.id).join('/'));
            }).join('') + '</div>';
        } else {
            s = '<h3>Hüte auf ' + LB.esc(kopf) + ' (Maß ' + LB.extras.kopfMass(kopf).join(' / ') + ')</h3><div class="tk-g">' +
                huete.map(function (h) { return zelle(robMit(kopf, h.id, null, '-120 -335 240 290'), h.n); }).join('') + '</div>' +
                '<h3>Aufkleber</h3><div class="tk-g">' + sticker.map(function (x) { return zelle(robMit(kopf, null, x.id, '-105 -100 210 210'), x.n); }).join('') +
                zelle(robMit(kopf, huete[0].id, sticker[0].id), 'ganz') + '</div>';
        }
        B.innerHTML = '<div class="tk">' + s + '</div>';
    });
    /* Sätze des Albums zum Durchlesen (Grammatik prüft ein Mensch): &id=<Zahl> = Startwert des Zufalls, &buchst=m.a.l… = Zeichenstand */
    LB.app.registriere('t-saetze', function (B, d) {
        var rnd = LB.zufall(parseInt(d.id, 10) || 3), zeichen = P.get('buchst') ? P.get('buchst').split('.') : null, alle, z = [], i, id, s, n = parseInt(P.get('n'), 10) || 44;
        if (zeichen) { LB.stand.grapheme.bekannt = zeichen; }
        alle = LB.inhalt.woerter(LB.lernen.bekannt()).map(function (w) { return w.id; });
        for (i = 0; i < n * 6 && z.length < n; i++) {
            id = LB.wahl(alle, rnd); s = LB.extras.satz(id, { gefunden: alle, rnd: rnd });
            if (s && z.indexOf(s.text) < 0) { z.push(s.text); }
        }
        B.innerHTML = '<pre style="margin:0;padding:10px 14px;height:100%;background:#fff;color:#000;font:700 19px/1.3 Consolas,monospace;columns:2;white-space:pre-wrap">' +
            LB.esc(z.length + ' Sätze aus ' + alle.length + ' Wörtern\n' + z.join('\n')) + '</pre>';
    });
    LB.app.registriere('t-mass', function (B) {
        var z = LB.robot.jePlatz.kopf.map(function (t) {
            var m = LB.extras.messen(t.svg);
            return "'" + t.id + "': [" + (m ? m[0] + ', ' + m[1] : 'null') + ', ' + t.svg.length + '],';
        });
        B.innerHTML = '<pre style="margin:0;padding:10px;height:100%;background:#fff;color:#000;font:700 21px/1.25 Consolas,monospace;columns:2">' + LB.esc(z.join('\n')) + '</pre>';
    });

    /* ---------- Ganzer Durchlauf ---------- */
    LB.app.registriere('t-extras', function () {
        var S = LB.stand, zeilen = [], schritte = [], VERBOTEN = /(^|[^a-zäöüß])(aufgabe|übung|richtig|falsch|level|lesen|lernen)([^a-zäöüß]|$)/i;
        function log(text, ok) { zeilen.push([text, ok]); LB.testlog(text, ok); }
        function pruef(text, ok, mehr) { log(text + (ok ? '' : ' → ' + (mehr === undefined ? '' : mehr)), !!ok); }
        function ziele(wurzel, wo) {
            var alle = LB.qa('button', wurzel).filter(function (b) { var r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
            var klein = alle.filter(function (b) { var r = b.getBoundingClientRect(); return r.width < 56 || r.height < 56; });
            pruef(wo + ': ' + alle.length + ' Tippflächen ≥ 56 px', !klein.length, klein.map(function (b) { var r = b.getBoundingClientRect(); return (b.className || b.textContent) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); }).join(', '));
        }
        function worte(wo) { var t = buehne().textContent, m = VERBOTEN.exec(t); pruef(wo + ': keine verbotenen Wörter', !m, m && m[2]); }
        function schritt(name, fn) { schritte.push([name, fn]); }

        schritt('Vorrat', function () {
            var V = LB.extras.VORRAT, z = {}, schlecht = [];
            V.forEach(function (x) {
                z[x.art] = (z[x.art] || 0) + 1;
                if (x.svg) {
                    if (/fill=|stroke=|style=|<text|<image|url\(/.test(x.svg)) { schlecht.push(x.id + ' Attribut'); }
                    (x.svg.match(/class="([^"]*)"/g) || []).join(' ').replace(/class=|"/g, '').split(/\s+/).forEach(function (k) { if (k && 'abgmdwyretlkshnu'.indexOf(k) < 0) { schlecht.push(x.id + ' Klasse ' + k); } });
                }
            });
            pruef('Vorrat: ' + V.length + ' Extras (Hüte ' + z.hut + ', Aufkleber ' + z.sticker + ', Hupen ' + z.hupe + ', Jubel ' + z.jubel + ')', V.length >= 40 && z.hut >= 16 && z.sticker >= 12 && z.hupe >= 6 && z.jubel >= 6);
            pruef('Hüte und Aufkleber nur mit Farbklassen', !schlecht.length, schlecht.join(', '));
            /* Die Tabelle KOPF (Sitz des Huts je Kopf) muss zu den Koepfen passen, wie sie heute gezeichnet sind */
            var falsch = LB.robot.jePlatz.kopf.filter(function (t) {
                var k = LB.extras.KOPF[t.id], m = LB.extras.messen(t.svg);
                return !k || !m || k[0] !== m[0] || k[1] !== m[1] || k[2] !== t.svg.length;
            }).map(function (t) { return t.id; });
            pruef('Hut-Sitz: Tabelle KOPF stimmt für alle ' + LB.robot.jePlatz.kopf.length + ' Köpfe mit der Messung überein', !falsch.length, falsch.join(', ') + ' (neu messen: schirm=t-mass)');
        });
        schritt('Seiten', function () {
            var W = LB.inhalt.WOERTER, ohne = W.filter(function (w) { return !LB.extras.seiteVon(w.id); }), summe = 0, merk = {}, doppelt = [], F = LB.extras.SEITEN_FEHLER, S2 = LB.extras.SEITEN;
            var falsch = W.filter(function (w) { var s = LB.extras.seiteVon(w.id); return !s || s.w.indexOf(w.id) < 0 || S2.filter(function (x) { return x.w.indexOf(w.id) >= 0; }).length !== 1; });
            S2.forEach(function (s) { summe += s.w.length; s.w.forEach(function (id) { if (merk[id]) { doppelt.push(id); } merk[id] = 1; }); });
            pruef('Album: jedes der ' + W.length + ' Wörter hat genau eine Seite (' + S2.map(function (s) { return s.kurz + ' ' + s.w.length; }).join(', ') + ')',
                W.length === 340 && !ohne.length && summe === W.length && !doppelt.length && !falsch.length, 'ohne: ' + ohne.length + ', Summe ' + summe + ', doppelt ' + doppelt.join(' ') + ', falsch ' + falsch.length);
            pruef('Album: die Zuordnung nennt kein unbekanntes Wort, keines doppelt, keines fällt auf die letzte Seite durch',
                !F.unbekannt.length && !F.doppelt.length && !F.ohne.length, 'unbekannt ' + F.unbekannt.join(' ') + ' · doppelt ' + F.doppelt.join(' ') + ' · ohne ' + F.ohne.join(' '));
            pruef('Album: ' + S2.length + ' Seiten mit je 18 bis 33 Wörtern, Kennungen und Kurznamen eindeutig', S2.length >= 10 && S2.length <= 14 &&
                S2.every(function (s) { return s.w.length >= 18 && s.w.length <= 33; }) &&
                S2.every(function (s, i) { return S2.every(function (x, j) { return i === j || (x.id !== s.id && x.kurz !== s.kurz); }); }),
                S2.map(function (s) { return s.id + ' ' + s.w.length; }).join(', '));
        });
        /* Das Album liest zurück (Plan 3.6): ein Satz aus zwei gefundenen Wörtern, richtig gebeugt, nur wenn lesbar */
        schritt('Sätze', function () {
            var W = LB.inhalt.WOERTER, alle = W.map(function (w) { return w.id; }), N = {}, rnd = LB.zufall(11), alt = S.grapheme.bekannt, schlecht = [], formen = {}, n = 0, kein = 0, les = 0, unles = [];
            W.forEach(function (w) { N[w.id] = w; });
            function EIN(a, fall) { return a === 'die' ? (fall === 3 ? 'einer' : 'eine') : (fall === 3 ? 'einem' : (fall === 4 && a === 'der' ? 'einen' : 'ein')); }
            function GR(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
            /* unabhängig nachgebaut: so muss der Satz zu Form und Wortpaar aussehen */
            function soll(form, x, y) {
                if (form === 'hat' || form === 'will') { return GR(x.art) + ' ' + x.text + ' ' + form + ' ' + EIN(y.art, 4) + ' ' + y.text + '.'; }
                if (form === 'mag') { return GR(x.art) + ' ' + x.text + ' mag ' + (y.art === 'der' ? 'den' : y.art) + ' ' + y.text + '.'; }
                return null;
            }
            pruef('Satz: ohne zweites gefundenes Wort gibt es keinen', LB.extras.satz('w-lupe', { gefunden: [] }) === null && LB.extras.satz('w-lupe', { gefunden: ['w-lupe'] }) === null && LB.extras.satz('w-gibtsnicht', { gefunden: alle }) === null);
            pruef('Satz: ein Wort, das nicht im Album klebt, bekommt keinen', LB.extras.satz('w-lupe') === null);
            alle.forEach(function (id) {
                var s = LB.extras.satz(id, { gefunden: alle, rnd: rnd }), a = N[id], b, t;
                if (!s) { kein += 1; return; }
                n += 1; formen[s.form] = (formen[s.form] || 0) + 1; b = N[s.mit]; t = s.text;
                if (!b || b === a) { schlecht.push(t + ' (zweites Wort)'); return; }
                if (t.indexOf(a.text) < 0 || t.indexOf(b.text) < 0 || !/^[A-ZÄÖÜ][^.]*\.( Da ist [^.]*\.)?$/.test(t) || / {2}/.test(t)) { schlecht.push(t); return; }
                if (s.form === 'hat' || s.form === 'will' || s.form === 'mag') {
                    if (t !== soll(s.form, a, b) && t !== soll(s.form, b, a)) { schlecht.push(t + ' (Fall)'); }
                } else if (s.form === 'mit') {
                    if (!new RegExp('^Hier ist (ein|eine|der|die|das) \\S+ mit (' + EIN(a.art, 3) + ' ' + a.text + '|' + EIN(b.art, 3) + ' ' + b.text + ')\\.$').test(t)) { schlecht.push(t + ' (3. Fall)'); }
                } else if (s.form === 'da') {
                    if (!/^Hier ist (ein|eine|der|die|das) \S+\. Da ist (ein|eine|der|die|das) \S+\.$/.test(t)) { schlecht.push(t + ' (da)'); }
                } else { schlecht.push(t + ' (Form ' + s.form + ')'); }
                /* "einen" und "den" nur vor der-Wörtern, "eine" nur vor die-Wörtern */
                t.replace(/\b(einen|den|einem|einer|eine|ein) (\S+?)[ .]/g, function (m, art, wort) {
                    var w = N['w-' + wort.toLowerCase()];
                    if (!w) { schlecht.push(t + ' (Wort ' + wort + ')'); return m; }
                    if ((/^(einen|den)$/.test(art) && w.art !== 'der') || (/^(eine|einer)$/.test(art) && w.art !== 'die') || (/^(ein|einem)$/.test(art) && w.art === 'die')) { schlecht.push(t + ' (' + art + ' ' + wort + ')'); }
                    return m;
                });
                if (/ (den|einen|einem) (Affe|Löwe|Hase|Junge|Bär|Elefant|Drache|Planet|Komet|Satellit|Diamant)\b/.test(t)) { schlecht.push(t + ' (Endung fehlt)'); }
            });
            pruef('Satz: für alle ' + alle.length + ' Wörter gebaut (' + Object.keys(formen).map(function (k) { return k + ' ' + formen[k]; }).join(', ') + '), Begleiter und Fall stimmen',
                n === alle.length && !kein && !schlecht.length && formen.hat > 20 && formen.mag > 20, 'ohne Satz ' + kein + ' · ' + schlecht.slice(0, 6).join(' | '));
            pruef('Satz: keine verbotenen Wörter in den Formen', !VERBOTEN.test(['w-hund', 'w-ball', 'w-lupe', 'w-oma'].map(function (id) { return LB.extras.satzFormen(id, 'w-limo').map(function (f) { return f[1]; }).join(' '); }).join(' ')));
            /* wenige Zeichen: kein Satz mit einem Wort, das er nicht lesen kann */
            [['m', 'a', 'l', 'o', 'i'], ['m', 'a', 'l', 'o', 'i', 's', 'e', 'n', 'r', 't', 'u', 'h', 'd', 'ei'],
                ['m', 'a', 'l', 'o', 'i', 's', 'e', 'n', 'r', 't', 'u', 'h', 'd', 'ei', 'g', 'w', 'dd', 'b', 'k', 'ie']].forEach(function (zeichen, nr) {
                var da;
                S.grapheme.bekannt = zeichen;
                da = LB.inhalt.woerter(zeichen).map(function (w) { return w.id; }); les = 0;
                da.forEach(function (id) {
                    var s = LB.extras.satz(id, { gefunden: da, rnd: rnd });
                    if (!s) { return; }
                    les += 1;
                    s.text.replace(/[.]/g, '').split(' ').forEach(function (t) { if (!LB.inhalt.lesbar(t, zeichen)) { unles.push(s.text); } });
                });
                pruef('Satz bei ' + zeichen.length + ' Zeichen: ' + da.length + ' Wörter lesbar, ' + les + ' mit Satz, kein Satz mit ungelesenen Zeichen', !unles.length && (nr === 0 ? les === 0 : les > 0), unles.slice(0, 3).join(' | '));
            });
            S.grapheme.bekannt = alt;
        });
        schritt('Fund', function () {
            var a;
            lies('w-lupe');
            pruef('gelöstes Wort landet im Album', X().album['w-lupe'] && X().album['w-lupe'].n === 1 && X().album['w-lupe'].erst > 0, JSON.stringify(X().album));
            lies('w-lupe');
            pruef('zweites Mal zählt hoch, bleibt ein Fund', X().album['w-lupe'].n === 2 && LB.extras.anzahl() === 1, LB.extras.anzahl());
            a = LB.lernen.eigene({ spiel: 'test', stufe: 'silbe', art: 'test', item: 's-ma', zielText: 'ma' }); LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
            pruef('Silbe ist kein Fund', LB.extras.anzahl() === 1, LB.extras.anzahl());
            a = LB.lernen.eigene({ spiel: 'test', stufe: 'satz', art: 'test', item: 'satz-1', zielText: 'Oma malt ein Lama' }); a.funde = ['w-oma', 'w-lama'];
            LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
            pruef('gemeldete Wörter eines Satzes zählen mit (aufgabe.funde)', LB.extras.anzahl() === 3, LB.extras.anzahl());
            pruef('Marke im Hangar zählt neue Funde', LB.extras.marke() === '3', LB.extras.marke());
            LB.app.zeige('hangar');
            var k = LB.qa('.hg-klein .knopf'), alb = k.filter(function (b) { return b.textContent.indexOf('Album') >= 0; })[0];
            pruef('Hangar: Knopf Album mit Marke 3', alb && LB.q('.neu', alb) && LB.q('.neu', alb).textContent === '3', alb ? alb.textContent : 'kein Knopf');
            pruef('Hangar: Zeigen da, Hupe erst mit einer Hupe', k.some(function (b) { return b.textContent.indexOf('Zeigen') >= 0; }) && !!X().hupe === k.some(function (b) { return b.textContent.indexOf('Hupe') >= 0; }), k.map(function (b) { return b.textContent; }).join('|'));
        });
        var echtErreicht = LB.show.erreicht;
        schritt('Runde', function () {
            LB.show.erreicht = function () { return false; };      /* Ziele prueft t-show; hier geht es um die Ueberraschungen */
            X().besitz = []; X().zeig = []; X().frisch = {};
            var vorher = LB.robot.svg(S.robot), id, karte, name;
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            pruef('fertige Runde gibt genau ein Extra', X().besitz.length === 1 && X().zeig.length === 1, X().besitz.join(','));
            id = X().besitz[0]; name = LB.extras.VORRAT.filter(function (x) { return x.id === id; })[0].n;
            pruef('das erste Extra ist ein Hut', /^hut-/.test(id), id);
            /* Das Extra steht als Karte auf dem EINEN Abschluss-Bildschirm der Runde (kein eigener Bildschirm mehr) */
            LB.app.zeige('ergebnis');
            karte = LB.q('.ergebnis .eg-eigen');
            pruef('Abschluss-Bildschirm zeigt das Extra als Karte (' + name + ')', LB.app.aktuell() === 'ergebnis' && !!karte && karte.textContent.indexOf(name) >= 0 && !X().zeig.length, karte ? karte.textContent : 'keine Karte');
            ziele(buehne(), 'ergebnis'); worte('ergebnis');
            klick(karte);
            pruef('Tipp auf die Karte: Hut getragen, der Roboter daneben trägt ihn', X().hut === id && !!LB.q('.eg-rob .ex-hut') && karte.classList.contains('an'), X().hut);
            klick(karte);
            pruef('zweiter Tipp legt ihn wieder ab', X().hut === null && !LB.q('.eg-rob .ex-hut') && !karte.classList.contains('an'), X().hut);
            klick(karte);
            klick(LB.q('.ergebnis [data-w]'));
            pruef('Weiter: gleich im Hangar, kein Bildschirm extra dazwischen', X().hut === id && LB.app.aktuell() === 'hangar', X().hut + ' ' + LB.app.aktuell());
            pruef('Hut ändert LB.robot.svg(LB.stand.robot)', LB.robot.svg(S.robot) !== vorher && LB.robot.svg(S.robot).indexOf('ex-' + id) > 0);
            pruef('fremder Bauplan bleibt ohne Hut', LB.robot.svg(LB.robot.standard()).indexOf('ex-hut') < 0);
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 3 });
            pruef('zweite Runde: wieder genau eins, diesmal ein Kunststück', X().besitz.length === 2 && /^trick-/.test(X().besitz[1]), X().besitz.join(','));
            X().besitz.pop(); X().zeig = []; LB.extras.gib('hupe-troete', 'test'); X().zeig = ['hupe-troete'];
            pruef('die erste Hupe ist gleich meine Hupe', X().hupe === 'hupe-troete');
            LB.app.zeige('ergebnis');
            karte = LB.q('.ergebnis .eg-eigen');
            pruef('Hupe steht als Karte da', !!karte && !!LB.q('.ex-eg-hupe', karte) && !X().zeig.length, karte ? karte.textContent : 'keine Karte');
            klick(karte); klick(LB.q('.ergebnis [data-w]'));
            /* der eigene Bildschirm bleibt für andere Aufrufer */
            LB.app.zeige('extra', { id: id });
            pruef('Bildschirm extra gibt es weiter (auf Zuruf)', LB.app.aktuell() === 'extra' && /Ein Extra!/.test(buehne().textContent), LB.app.aktuell());
            ziele(buehne(), 'extra'); worte('extra');
            klick(LB.q('.ex-weiter'));
            var k = LB.qa('.hg-klein .knopf'), hup = k.filter(function (b) { return b.textContent.indexOf('Hupe') >= 0; })[0];
            pruef('Hangar: Knopf Hupe ist jetzt da', LB.app.aktuell() === 'hangar' && !!hup);
            klick(hup);
            ziele(LB.q('.hg-klein'), 'hangar'); worte('hangar');
        });
        schritt('Werkstatt Extras', function () {
            var hut = X().hut, karte;
            LB.extras.gib('sticker-blitz', 'test');
            LB.app.zeige('werkstatt');
            pruef('Werkstatt: Reiter Extras und Merken', !!reiter('Extras') && !!reiter('Merken'));
            klick(reiter('Extras'));
            var n = ['hut', 'sticker', 'hupe', 'jubel'].reduce(function (s, a) { sorte(a); return s + LB.qa('.wk-liste [data-extra]').length; }, 0); pruef('Reiter Extras zeigt alle eigenen Karten', n === X().besitz.filter(function (id) { return /^(hut|sticker|hupe|jubel)-/.test(id); }).length && n >= 3, n);
            pruef('Robot in der Werkstatt trägt den Hut', !!LB.q('.wk-fig .ex-hut'));
            sorte('hut'); klick(LB.q('.wk-liste .ex-k-hut'));
            pruef('Tipp auf den getragenen Hut legt ihn ab', X().hut === null && !LB.q('.wk-fig .ex-hut'), X().hut);
            klick(LB.q('.wk-liste .ex-k-hut'));
            pruef('zweiter Tipp setzt ihn wieder auf', X().hut === hut && !!LB.q('.wk-fig .ex-hut') && LB.q('.wk-liste .ex-k-hut').classList.contains('an'), X().hut);
            sorte('sticker'); klick(LB.q('.wk-liste .ex-k-sticker'));
            pruef('Aufkleber klebt am Roboter', X().sticker === 'sticker-blitz' && !!LB.q('.wk-fig .ex-sticker'), X().sticker);
            sorte('hupe'); karte = LB.q('.wk-liste .ex-k-hupe'); klick(karte);
            pruef('Hupe antippen: bleibt meine Hupe', X().hupe === X().besitz[1], X().hupe);
            ziele(LB.q('.wk-liste'), 'Reiter Extras'); worte('Reiter Extras');
        });
        schritt('Werkstatt Merken', function () {
            var hut = X().hut, kopf = S.robot.teile.kopf, c1 = S.robot.farben.c1, andererKopf = kopf === 'kopf-ninja-s' ? 'kopf-dino-s' : 'kopf-ninja-s';
            klick(reiter('Merken'));
            pruef('drei leere Plätze', LB.qa('.wk-liste .ex-slot').length === 3 && !LB.qa('.wk-liste .ex-slot.voll').length);
            klick(LB.qa('.wk-liste .ex-slot-bild')[0]);
            pruef('Platz 1 merkt Teile, Farben, Hut, Aufkleber', X().designs[0] && X().designs[0].teile.kopf === kopf && X().designs[0].hut === hut && X().designs[0].sticker === 'sticker-blitz' && X().designs[0].farben.c1 === c1);
            pruef('Platz 1 zeigt ein Bild mit Hut', !!LB.q('.wk-liste .ex-slot.voll svg .ex-hut'));
            S.robot.teile.kopf = andererKopf; S.robot.farben.c1 = '#1e88e5'; LB.extras.trage('hut', null); LB.extras.trage('sticker', null);
            klick(LB.qa('.wk-liste .ex-slot-bild')[1]);
            klick(LB.qa('.wk-liste .ex-slot-bild')[2]);
            pruef('Plätze 2 und 3 merken den umgebauten Roboter', X().designs[1] && X().designs[1].teile.kopf === andererKopf && X().designs[1].hut === null && !!X().designs[2]);
            klick(LB.qa('.wk-liste .ex-slot-bild')[0]);
            pruef('Platz 1 holt alles zurück', S.robot.teile.kopf === kopf && S.robot.farben.c1 === c1 && X().hut === hut && X().sticker === 'sticker-blitz', S.robot.teile.kopf + ' ' + X().hut);
            pruef('gemerktes Design bleibt eigenständig', X().designs[0].teile !== S.robot.teile && X().designs[1].teile.kopf === andererKopf);
            S.besitz = S.besitz.filter(function (id) { return id !== andererKopf; });
            klick(LB.qa('.wk-liste .ex-slot-bild')[1]);
            pruef('Teil, das er nicht besitzt, wird nicht angebaut', S.robot.teile.kopf === kopf && S.robot.farben.c1 === '#1e88e5', S.robot.teile.kopf);
            S.besitz.push(andererKopf);
            klick(LB.qa('.wk-liste .ex-slot-weg')[2]);
            pruef('× einmal: Platz 3 bleibt', !!X().designs[2] && LB.qa('.wk-liste .ex-slot-weg')[2].classList.contains('scharf'));
            ziele(LB.q('.wk-liste'), 'Reiter Merken'); worte('Reiter Merken');
            klick(LB.qa('.wk-liste .ex-slot-weg')[2]);
            pruef('× zweimal: Platz 3 ist leer', X().designs[2] === null && LB.qa('.wk-liste .ex-slot.voll').length === 2);
            klick(LB.qa('.wk-liste .ex-slot-bild')[0]);
        });
        schritt('Album', function () {
            var b;
            LB.app.zeige('album');
            pruef('Album: Zähler 3 von ' + LB.inhalt.WOERTER.length, new RegExp('3\\s*von ' + LB.inhalt.WOERTER.length).test(LB.q('.al-zahl').textContent), LB.q('.al-zahl').textContent);
            pruef('Album: ' + LB.extras.SEITEN.length + ' Seiten, jede mit einem Reiter', LB.qa('.al-tab').length === LB.extras.SEITEN.length && LB.extras.SEITEN.length === 13, LB.qa('.al-tab').length);
            b = LB.qa('.al-bild.da');
            pruef('gefundenes Bild mit Wort (lesetext)', b.length >= 1 && !!LB.q('.lesetext', b[0]) && LB.q('.neu', b[0]), b.length);
            var marke = LB.q('.neu', b[0]), mr = marke ? marke.getBoundingClientRect() : null;
            pruef('Marke „Neu“ am Bild: rot, oben rechts (' + (mr ? Math.round(mr.width) + '×' + Math.round(mr.height) : '–') + ')', !!mr && getComputedStyle(marke).position === 'absolute' && mr.width > 20 && mr.height > 14 &&
                mr.left > b[0].getBoundingClientRect().left + b[0].getBoundingClientRect().width / 2, marke ? getComputedStyle(marke).position : 'keine');
            pruef('fehlende Bilder ohne Wort', LB.qa('.al-bild.fehlt').length > 0 && !LB.qa('.al-bild.fehlt .lesetext').length && LB.qa('.al-bild.fehlt').every(function (f) { return f.textContent.replace(/\s/g, '').length <= 4; }));
            ziele(buehne(), 'album'); worte('album');
            klick(b[0]);
            pruef('Antippen zeigt das Wort groß', !!LB.q('.al-gross .al-gwort') && LB.q('.al-gross .al-gwort').textContent.length > 1, '');
            /* im Album kleben Lupe, Oma, Lama: zur Lupe gibt es einen Satz mit Oma oder Lama */
            var gs = LB.q('.al-gross .al-gsatz'), gt = gs ? gs.textContent : '', gr = gs ? gs.getBoundingClientRect() : null, wort = LB.q('.al-gross .al-gwort').textContent;
            pruef('Album liest zurück: unter „' + wort + '“ steht ein Satz („' + gt + '“, ' + (gs ? getComputedStyle(gs).fontSize : '–') + ')', !!gs && gs.classList.contains('lesetext') && gt.indexOf(wort) >= 0 && /\.$/.test(gt) &&
                /(Oma|Lama|Lupe)/.test(gt.replace(wort, '')) && parseFloat(getComputedStyle(gs).fontSize) >= 28 && gt.replace('.', '').split(' ').every(function (t) { return LB.lernen.lesbar(t); }) &&
                gr.left >= 0 && gr.right <= window.innerWidth && gr.bottom <= window.innerHeight && gr.top >= LB.q('.al-gross .al-gwort').getBoundingClientRect().bottom - 1, gt);
            worte('album Satz');
            klick(LB.q('.al-gross'));
            pruef('zweiter Tipp schließt es', !LB.q('.al-gross'));
            klick(LB.qa('.al-tab').filter(function (t) { return t.textContent.indexOf('Essen') >= 0; })[0]);
            pruef('Seitenwechsel: Essen ohne Funde', LB.qa('.al-bild').length === LB.extras.seiteVon('w-brot').w.length && LB.qa('.al-bild').length >= 18 && !LB.qa('.al-bild.da').length, LB.qa('.al-bild').length);
            klick(LB.q('.al-raus'));
            pruef('Album zu: Marke ist weg', LB.app.aktuell() === 'hangar' && LB.extras.marke() === '', LB.extras.marke());
        });
        schritt('Seite voll', function () {
            var s = LB.extras.seiteVon('w-hai'), weg = S.besitz.pop(), n = S.besitz.length;
            s.w.forEach(lies);
            pruef('Seite ' + s.kurz + ' voll: wartet auf die Feier, Marke 🎁', X().feier.length === 1 && X().feier[0] === s.id && LB.extras.marke() === '🎁', X().feier.join(','));
            LB.app.zeige('album');
            pruef('Album feiert die volle Seite', !!LB.q('.al-feier') && /Seite voll!/.test(LB.q('.al-feier').textContent));
            pruef('eine Kapsel: ein Teil mehr (' + weg + ')', S.besitz.length === n + 1 && S.besitz.indexOf(weg) >= 0 && (S.zeigen || []).indexOf(weg) >= 0, S.besitz.length - n);
            ziele(LB.q('.al-feier'), 'Seite voll'); worte('Seite voll');
            klick(LB.q('.al-feier button'));
            pruef('nach der Feier: Seite mit Stern, kein zweites Mal', !LB.q('.al-feier') && !X().feier.length && !!LB.q('.al-tab.an .al-stern'));
            klick(LB.q('.al-raus'));
            pruef('danach wird das neue Teil gezeigt', LB.app.aktuell() === 'teil', LB.app.aktuell());
            klick(LB.qa('#buehne button')[1]);
            s.w.forEach(lies);
            pruef('volle Seite wird nur einmal belohnt', !X().feier.length && LB.app.aktuell() === 'hangar', LB.app.aktuell());
        });
        schritt('Bühne', function () {
            var fig, t, i, klassen = {};
            S.robot.name = '';
            LB.app.zeige('zeigen');
            fig = LB.q('.zg-fig');
            pruef('Bühne: Roboter mit Hut, Knöpfe Pose, Effekt, Hintergrund, Foto, Konfetti, Hupe, Name', !!LB.q('.zg-fig .ex-hut') && LB.qa('.zg-knoepfe .knopf').length === 7);
            for (i = 0; i < LB.extras.POSEN.length; i++) { klick(fig); klassen[LB.q('svg', fig).getAttribute('class') + '|' + fig.className] = 1; }
            pruef('Antippen wechselt durch ' + LB.extras.POSEN.length + ' Posen', Object.keys(klassen).length === LB.extras.POSEN.length, Object.keys(klassen).join(' , '));
            klick(LB.q('.zg-konfetti')); klick(LB.q('.zg-hupe'));
            pruef('Konfetti fliegt', LB.qa('.fx-konfetti').length > 20, LB.qa('.fx-konfetti').length);
            ziele(buehne(), 'zeigen'); worte('zeigen');
            klick(LB.q('.zg-name'));
            t = LB.qa('.zg-taste');
            pruef('Tastatur: nur freigegebene Zeichen (' + t.length + ')', t.length === LB.extras.tasten().length && t.length > 0 && !t.some(function (x) { return x.dataset.z === 'dd' || x.dataset.z === 'dh'; }), t.length);
            function taste(z) { klick(LB.qa('.zg-taste').filter(function (x) { return x.dataset.z === z; })[0]); }
            taste('ß');
            pruef('ein ß am Anfang wird nicht angenommen', LB.q('.zg-tfeld').textContent === '', LB.q('.zg-tfeld').textContent);
            taste('m'); taste('i'); taste('m'); taste('o'); taste('sch');
            pruef('Tippen zeigt den Namen', /^Mimosch/.test(LB.q('.zg-tfeld').textContent), LB.q('.zg-tfeld').textContent);
            klick(LB.q('.zg-tweg')); klick(LB.q('.zg-tweg')); klick(LB.q('.zg-tweg'));
            ziele(buehne(), 'Tastatur');
            klick(LB.q('.zg-tok'));
            pruef('Name gespeichert in LB.stand.robot.name', S.robot.name === 'Mimo' && !LB.q('.zg-tast'), S.robot.name);
            pruef('Schild auf der Bühne zeigt den Namen', LB.q('.zg-schild .lesetext') && LB.q('.zg-schild .lesetext').textContent === 'Mimo');
            LB.app.zeige('album');
            pruef('Album: Schild unter dem Roboter', LB.q('.al-ich .ex-schild') && LB.q('.al-ich .ex-schild').textContent === 'Mimo');
            LB.app.zeige('hangar');
        });
        schritt('Foto', function () {
            var druck = 0, altPrint = window.print, altGib = LB.speicher.gibDatei, gesichert = null, fig;
            function wart(fn, ms) { return new Promise(function (ok) { var t = 0; (function s() { var x = fn(); if (x || t > ms) { return ok(x); } t += 60; setTimeout(s, 60); })(); }); }
            function wahl(a) { klick(LB.q('[data-wahl="' + a + '"]')); } function karte(id) { klick(LB.q('.zg-karte[data-id="' + id + '"]')); }
            ['effekt-ringe', 'hinter-stadt', 'trick-karate'].forEach(function (id) { LB.extras.gib(id, 'test'); });
            LB.app.zeige('zeigen'); fig = LB.q('.zg-fig');
            wahl('effekt'); pruef('Leiste Effekte: „Ohne“ und alle eigenen', LB.qa('.zg-karte').length === 1 + X().besitz.filter(function (id) { return /^effekt-/.test(id); }).length);
            karte('effekt-ringe'); pruef('Effekt gewählt: gilt sofort auf der Bühne', X().effekt === 'effekt-ringe' && !!LB.q('.zg-fig .ef') && LB.q('.zg-karte.an').dataset.id === 'effekt-ringe');
            karte(''); pruef('„Ohne“ nimmt ihn weg', X().effekt === null && !LB.q('.zg-fig .ef')); karte('effekt-ringe');
            wahl('hintergrund'); karte('hinter-stadt'); pruef('Hintergrund gewählt: hängt auf der Bühne', X().hintergrund === 'hinter-stadt' && !!LB.q('.zg-hinter .hi') && LB.q('.zeig').classList.contains('szene'));
            wahl('pose'); pruef('Leiste Posen: 7 feste und die eigenen Kunststücke', LB.qa('.zg-karte').length === 7 + LB.show.kann().length);
            karte('trick-karate'); pruef('Kunststück gewählt: er macht es', /rb-m-karate/.test(LB.q('svg', fig).getAttribute('class')));
            karte('stark'); pruef('Pose gewählt', /zg-p-stark/.test(LB.q('svg', fig).getAttribute('class')));
            ziele(LB.q('.zg-knoepfe'), 'Bühne'); worte('Bühne mit Leiste');
            klick(LB.q('.zg-wzu')); pruef('Leiste zu', !LB.q('.zg-wahl'));
            window.print = function () { druck += 1; }; LB.speicher.gibDatei = function (n, b) { gesichert = [n, b]; };
            klick(LB.q('.zg-foto'));
            pruef('Foto: Knöpfe weg, es zählt', getComputedStyle(LB.q('.zg-links')).visibility === 'hidden' && LB.q('.zg-zahl').textContent === '3');
            return wart(function () { return LB.q('.zg-album img'); }, 9000).then(function (img) {
                pruef('Foto ist da', !!img); if (!img) { return; }
                return img.decode().then(function () {
                    var c = document.createElement('canvas'), x, d, farben = {}, i;
                    pruef('Foto: 1600 × 1200', img.naturalWidth === 1600 && img.naturalHeight === 1200, img.naturalWidth + ' × ' + img.naturalHeight);
                    c.width = 80; c.height = 60; x = c.getContext('2d'); x.drawImage(img, 0, 0, 80, 60); d = x.getImageData(0, 0, 80, 60).data;
                    for (i = 0; i < d.length; i += 4) { farben[(d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5)] = 1; }
                    pruef('Foto zeigt etwas (' + Object.keys(farben).length + ' Farbtöne)', Object.keys(farben).length > 20);
                    klick(LB.q('.zg-fsichern')); pruef('Sichern gibt eine PNG-Datei weiter', gesichert && /\.png$/.test(gesichert[0]) && gesichert[1] instanceof Blob && gesichert[1].type === 'image/png');
                    klick(LB.q('.zg-fdruck')); pruef('Drucken: ein Blatt mit dem Foto', druck === 1 && !!LB.q('#fam-druck .fam-fotoseite img'));
                    klick(LB.q('.zg-fneu')); pruef('Noch eins: zurück auf die Bühne', !LB.q('.zg-album') && !LB.q('.zeig').classList.contains('knipst'));
                });
            }).then(function () { window.print = altPrint; LB.speicher.gibDatei = altGib; LB.druck.raeume(); LB.extras.trage('hintergrund', null); LB.extras.trage('effekt', null); LB.app.zeige('hangar'); });
        });
        schritt('wenige Buchstaben', function () {
            var alt = S.grapheme.bekannt;
            S.grapheme.bekannt = ['m', 'a', 'l', 'o', 'i'];
            LB.app.zeige('zeigen'); klick(LB.q('.zg-name'));
            pruef('fünf Buchstaben freigegeben: fünf Tasten', LB.qa('.zg-taste').length === 5, LB.qa('.zg-taste').length);
            S.grapheme.bekannt = [];
            LB.app.zeige('zeigen');
            pruef('nichts freigegeben: kein Namensknopf, das Schild mit Namen bleibt', LB.q('.zg-name').getBoundingClientRect().width === 0 && LB.q('.zg-schild').getBoundingClientRect().width > 0,
                LB.q('.zg-name').getBoundingClientRect().width + ' / ' + LB.q('.zg-schild').getBoundingClientRect().width);
            klick(LB.q('.zg-schild'));
            pruef('ohne Zeichen öffnet das Schild keine Tastatur', !LB.q('.zg-tast'));
            S.robot.name = '';
            LB.app.zeige('zeigen');
            pruef('nichts freigegeben und kein Name: auch kein leeres Schild', LB.q('.zg-schild').getBoundingClientRect().width === 0, LB.q('.zg-schild').getBoundingClientRect().width);
            S.robot.name = 'Mimo';
            S.grapheme.bekannt = alt;
            LB.app.zeige('hangar');
        });
        schritt('ganzer Vorrat', function () {
            LB.show.erreicht = echtErreicht;
            var n = 0, V = LB.extras.VORRAT.length, merk = {}, doppelt = 0;
            S.zaehler.leseRunden = 230; S.zaehler.lesemomente = 2100; S.teileGebaut = 60; S.teilRunde = 0; S.kampagne = { gebiet: 15, mission: 0 }; LB.inhalt.WOERTER.slice(0, 190).forEach(function (w) { X().album[w.id] = X().album[w.id] || { n: 1, erst: 1 }; });       /* alle Erfolge erreicht */
            while (LB.extras.naechstes() && n < 900) { LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 }); n++; }
            X().besitz.forEach(function (id) { if (merk[id]) { doppelt++; } merk[id] = 1; });
            pruef('nach ' + V + ' Runden ist alles da, nichts doppelt', X().besitz.length === V && !doppelt, X().besitz.length + ' / ' + doppelt);
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            pruef('danach kommt nichts mehr (kein Fehler)', X().besitz.length === V);
            X().zeig = [];
            LB.app.zeige('werkstatt'); klick(reiter('Extras'));
            n = ['hut', 'sticker', 'hupe', 'jubel'].map(sorte); klick(reiter('Show')); n = n.concat(['bewegung', 'effekt', 'hintergrund'].map(sorte));
            pruef('Reiter Extras und Show zeigen je Sorte 60 Karten', n.join() === '60,60,60,60,60,60,60' && !LB.q('.wk-liste .ex-offen') && !LB.q('.wk-liste .ex-ziel'), n); klick(reiter('Extras'));
            sorte('jubel'); klick(LB.qa('.wk-liste .ex-k-jubel')[0]);
            pruef('Jubel gewählt: Konfetti in seinen Farben', !!X().jubel);
            LB.app.zeige('hangar');
        });
        schritt('Hupen', function () {
            /* Jede Hupe einmal ohne Lautsprecher ausrechnen lassen: kein Fehler, hoerbarer Pegel, keine kaputten Werte */
            var hupen = LB.extras.VORRAT.filter(function (x) { return x.art === 'hupe'; }), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
            if (!OC) { log('Hupen: kein OfflineAudioContext, nicht geprüft'); return; }
            return Promise.all(hupen.map(function (h) {
                return new Promise(function (ok) {
                    var c, fertig = false;
                    setTimeout(function () { if (!fertig) { ok(h.n + ': keine Antwort'); } }, 15000);
                    try {
                        c = new OC(1, 44100 * 2, 44100);
                        h.ton.forEach(function (o) { LB.extras.osz(c, 0, o); });
                        c.startRendering().then(function (buf) {
                            var d = buf.getChannelData(0), max = 0, kaputt = 0, i, ende = 0;
                            for (i = 0; i < d.length; i++) { if (d[i] !== d[i]) { kaputt++; } else if (Math.abs(d[i]) > max) { max = Math.abs(d[i]); } if (Math.abs(d[i]) > 0.005) { ende = i; } }
                            fertig = true;
                            ok(kaputt || max < 0.03 || max > 1 ? h.n + ': Pegel ' + max.toFixed(3) + ', kaputt ' + kaputt : { n: h.n, max: max, s: ende / 44100 });
                        }, function (e) { fertig = true; ok(h.n + ': ' + e); });
                    } catch (e) { fertig = true; ok(h.n + ': ' + e); }
                });
            })).then(function (r) {
                var schlecht = r.filter(function (x) { return typeof x === 'string'; });
                pruef('alle ' + hupen.length + ' Hupen lassen sich berechnen und sind hörbar (' + r.filter(function (x) { return typeof x !== 'string'; }).map(function (x) { return x.n + ' ' + x.s.toFixed(2) + ' s/' + x.max.toFixed(2); }).join(', ') + ')',
                    !schlecht.length, schlecht.join('; '));
            });
        });
        schritt('Ereignisse', function () {
            return new Promise(function (ok) { setTimeout(ok, 3200); }).then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
                var z = {};
                ev.forEach(function (e) { var k = e.typ + (e.was ? ':' + e.was : ''); z[k] = (z[k] || 0) + 1; });
                ['extra:bekommen', 'extra:angezogen', 'extra:abgelegt', 'extra:hupe', 'design:gemerkt', 'design:geholt', 'design:geloescht', 'zeigen:auf', 'zeigen:zu', 'name',
                    'album:fund', 'album:auf', 'album:tipp', 'album:satz', 'album:seite'].forEach(function (k) { pruef('Ereignis ' + k + ' (' + (z[k] || 0) + ')', z[k] > 0); });
                pruef('Name steht nicht in den Ereignissen', !ev.some(function (e) { return JSON.stringify(e).indexOf('Mimo') >= 0; }));
            });
        });

        function ende() {
            var gut = zeilen.filter(function (z) { return z[1] === true; }).length, schlecht = zeilen.filter(function (z) { return z[1] === false; }).length, alt = document.getElementById('testlog'), o;
            if (alt) { alt.style.display = 'none'; }
            LB.qa('.fx-blase, #fx').forEach(function (e) { e.remove(); });
            o = LB.el('div', { style: 'position:fixed;inset:0;z-index:97;overflow:auto;padding:10px 14px;background:#0b1020;color:#fff;font:13px/1.32 Consolas,monospace;columns:2;column-gap:20px' });
            o.appendChild(LB.el('div', { style: 'font-weight:700;font-size:17px;margin-bottom:6px;color:' + (schlecht || LB.fehler.length ? '#ff6b5a' : '#7dff8a'), text: 't-extras: ' + gut + ' ok, ' + schlecht + ' FEHLER, Skriptfehler ' + LB.fehler.length }));
            /* Fehler zuerst: die Liste ist laenger als das Bild */
            zeilen.filter(function (z) { return z[1] === false; }).forEach(function (z) { o.appendChild(LB.el('div', { style: 'break-inside:avoid;font-weight:700;color:#ff6b5a', text: 'FEHLER ' + z[0] })); });
            zeilen.forEach(function (z) { o.appendChild(LB.el('div', { style: 'break-inside:avoid;color:' + (z[1] === false ? '#ff6b5a' : (z[1] === true ? '#b9f7c0' : '#ffd23c')), text: (z[1] === false ? 'FEHLER ' : (z[1] === true ? 'ok ' : '')) + z[0] })); });
            LB.fehler.forEach(function (f) { o.appendChild(LB.el('div', { style: 'color:#ff6b5a', text: 'SKRIPT ' + f })); });
            document.body.appendChild(o);
        }
        function lauf(i) {
            if (i >= schritte.length) { return ende(); }
            var r;
            log('— ' + schritte[i][0] + ' —');
            try { r = schritte[i][1](); } catch (e) { log(schritte[i][0] + ': ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 2).join(' ') : e), false); }
            Promise.resolve(r).catch(function (e) { log(schritte[i][0] + ': ' + e, false); }).then(function () { setTimeout(function () { lauf(i + 1); }, 60); });
        }
        setTimeout(function () { lauf(0); }, 100);
    });
})();
