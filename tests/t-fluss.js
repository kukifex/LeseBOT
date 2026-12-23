/* Test fuer den Rahmen der zweiten Ausbaustufe: Eroeffnung (js/mod/intro.js), Tagesauftrag (js/mod/tag.js), Abschluss-Bildschirm,
   Feierabend, Besuch – alles, was test.html nicht abdeckt. Aufruf (nur als Datei):
   dev.html?demo=1&mit=js/mod/intro.js,js/mod/tag.js,css/s-intro.css,css/s-tag.css,tests/t-fluss.js&schirm=<name>
     t-fluss                  ganzer Durchlauf, Ergebnis als Liste (Ampel oben links); laeuft auch von selbst, wenn schirm= fehlt
     t-bild&id=<was>          Standbild mit fertig gelaufenen Einblendungen: ergebnis | viele | feierabend | schlaf | besuch | kinder | auftrag
     intro&id=0…6             eine Phase der Eroeffnung als Standbild (das kann intro.js selbst)
   Ohne ?demo= (echte Datenbank, tools\Shot.ps1 -Echtzeit -Profil <Ordner>, zweimal nacheinander):
     t-db                     Lauf 1 legt zwei Kinder und einen Besuch an, Lauf 2 prueft nach dem Neustart, was geblieben ist */
(function () {
    'use strict';
    var LB = window.LB, VERBOTEN = /(^|[^a-zäöüß])(aufgabe|übung|richtig|falsch|level|lesen|lernen)([^a-zäöüß]|$)/i;
    function B() { return document.getElementById('buehne'); }
    function klick(el) { if (el) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function fertigLaufen() { if (document.getAnimations) { document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* endlos */ } }); } }
    function drin(el) { if (!el) { return false; } var r = el.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1; }
    function wo(liste) { return liste.filter(function (el) { return !drin(el); }).map(function (el) { if (!el) { return 'fehlt'; } var r = el.getBoundingClientRect(); return (el.getAttribute('class') || el.tagName) + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); }).join(' | '); }
    function zaehl(ev, typ, was) { return ev.filter(function (x) { return x.typ === typ && (!was || x.was === was); }).length; }
    function lies(id, selbst) {
        var w = LB.inhalt.WOERTER.filter(function (x) { return x.id === id; })[0];
        var a = LB.lernen.eigene({ spiel: 'test', stufe: 'wort', art: 'test', item: id, zielText: w ? w.text : id });
        if (selbst === false) { LB.lernen.versuch(a, { text: 'x', ok: false }); }
        LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
    }

    /* ---------- Standbilder ---------- */
    LB.app.registriere('t-bild', function (Bx, d) {
        var S = LB.stand, was = d.id || 'ergebnis', fehlt = LB.belohnung.fehlend();
        if (LB.tagesauftrag) { LB.tagesauftrag.an(true); }
        if (was === 'ergebnis') {
            /* alles auf einmal: neues Teil, Extra, Tagesauftrag geschafft, Bauplan-Wahl */
            S.akku = 2; S.bauplan = null; S.besitz.push(fehlt[0]); S.zeigen = [fehlt[0]];
            if (LB.extras) { LB.extras.gib('hut-krone', 'test'); LB.extras.stand().zeig = ['hut-krone']; }
            LB.tagesauftrag.setze({ art: 'runden', ziel: 2, bild: '🚀', text: 'Tagesauftrag: Schaff heute zwei Einsätze!' });
            S.tag.fort = 2; S.tag.fertig = LB.jetzt(); S.tag.bonus = 1;
            LB.app.zeige('ergebnis');
        } else if (was === 'viele') {
            /* wie nach dem Tor: das Bauplan-Teil und drei Kapseln auf einmal, dazu Extra und Bauplan-Wahl */
            S.akku = 3; S.bauplan = null; S.zeigen = [];
            fehlt.slice(0, 40).filter(function (id, i) { return i % 10 === 3; }).forEach(function (id) { S.besitz.push(id); S.zeigen.push(id); });
            if (LB.extras) { LB.extras.gib('hupe-troete', 'test'); LB.extras.stand().zeig = ['hupe-troete']; }
            LB.app.zeige('ergebnis');
        } else if (was === 'feierabend') {
            S.einstellungen.feierabend = 3; LB.heute.stand().runden = 3;
            LB.app.zeige('feierabend');
        } else if (was === 'schlaf') {
            S.einstellungen.feierabend = 3; LB.heute.stand().runden = 3; LB.heute.stand().feierabend = LB.jetzt(); S.gesehen.hangar = 1;
            LB.app.zeige('hangar');
        } else if (was === 'auftrag') {
            S.gesehen.hangar = 1;
            LB.tagesauftrag.setze({ art: 'selbst', ziel: 5, bild: '🎯', text: 'Tagesauftrag: Triff fünfmal gleich beim ersten Griff!' });
            S.tag.fort = 2; S.tag.gesagt = 1;
            LB.app.zeige('hangar');
            setTimeout(function () { LB.tagesauftrag.sag(); }, 100);
        } else if (was === 'besuch') {
            LB.speicher.gastStart().then(function () { LB.stand.gesehen.hangar = 1; LB.app.neuStart(); setTimeout(fertigLaufen, 60); });
        } else if (was === 'kinder') {
            S.name = 'Kind A';
            LB.speicher.profilNeu('Kind B').then(function () { LB.app.zeige('eltern', { test: true, id: 'kinder' }); });
        }
        setTimeout(fertigLaufen, 60);
    });

    /* ---------- Ganzer Durchlauf ---------- */
    LB.app.registriere('t-fluss', function () {
        var S = LB.stand, zeilen = [], toene = [], altTon = LB.ton.spiel;
        function log(text, ok) { zeilen.push([text, ok]); LB.testlog(text, ok); }
        function t(text, ok, mehr) { log(text + (ok ? '' : ' → ' + (mehr === undefined ? '' : mehr)), !!ok); }
        function ziele(wo) {
            /* das Zahnrad zum Elternbereich ist mit Absicht klein und blass (44 px): kein Ziel fuer das Kind */
            var alle = LB.qa('button', B()).filter(function (b) { var r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !b.classList.contains('zahnrad'); });
            var klein = alle.filter(function (b) { var r = b.getBoundingClientRect(); return r.width < 56 || r.height < 56; });
            var raus = alle.filter(function (b) { return !drin(b); });
            t(wo + ': ' + alle.length + ' Tippflächen ≥ 56 px und im Bild', !klein.length && !raus.length,
                klein.concat(raus).map(function (b) { var r = b.getBoundingClientRect(); return (b.className || b.textContent) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' @' + Math.round(r.left) + ',' + Math.round(r.top); }).join(', '));
        }
        function worte(wo) { var m = VERBOTEN.exec(B().textContent); t(wo + ': keine verbotenen Wörter', !m, m && m[2]); }
        S.einstellungen.ton = true; S.einstellungen.sprache = false;
        LB.ton.spiel = function (n) { toene.push(n); };          /* mitschreiben statt spielen */
        LB.tagesauftrag.an(true);

        async function eroeffnung() {
            var i, w, r, kr, ki, W = window.innerWidth;
            log('— Eröffnung: Standbilder —');
            for (i = 0; i <= 6; i++) {
                LB.app.zeige('intro', { test: true, id: String(i) });
                w = LB.q('.intro', B()); kr = LB.q('.in-krakel', B()).getBoundingClientRect(); ki = LB.q('.in-kiste', B()).getBoundingClientRect(); r = LB.q('.in-rob', B());
                if (i === 0) { t('Phase 0: Nacht im Hangar – Roboter schläft im Bild, Krakel noch draußen, Kiste und Hebel da', drin(r) && !!LB.q('.in-rob svg.rb-schlaf', B()) && kr.left >= W && drin(LB.q('.in-kiste', B())) && drin(LB.q('.in-hebel', B())), Math.round(kr.left)); }
                if (i === 1) { t('Phase 1: Krakel steht am Hebel (links)', kr.left < W * 0.3 && kr.left > 0 && kr.width > 60, Math.round(kr.left)); }
                if (i === 2) { t('Phase 2: Hebel umgelegt', getComputedStyle(LB.q('.in-hebel i', B())).transform !== getComputedStyle(document.body).transform && w.classList.contains('ph2')); }
                if (i === 3) { t('Phase 3: Krakel an der Kiste, Kiste angehoben', Math.abs(kr.right - ki.left) < 80 && w.classList.contains('ph3'), Math.round(kr.right) + ' / ' + Math.round(ki.left)); }
                if (i === 4) { t('Phase 4: Krakel und die Kiste sind weg, „Hihihi!“', kr.left >= W && ki.left >= W && getComputedStyle(LB.q('.in-hihi', B())).opacity === '1', Math.round(kr.left) + ' / ' + Math.round(ki.left)); }
                if (i === 5) { t('Phase 5: Licht aus', parseFloat(getComputedStyle(LB.q('.in-dunkel', B())).opacity) > 0.8 && parseFloat(getComputedStyle(LB.q('.in-lampe', B())).opacity) < 0.2); }
                if (i === 6) {
                    t('Phase 6: Piko ist da, der Roboter wach, Piko sagt den Satz', drin(LB.q('.in-piko', B())) && !!LB.q('.in-rob svg.rb-jubel', B()) && !!LB.q('.fx-blase') && LB.q('.fx-blase').textContent.indexOf('Krakel hat alle Schrauben geklaut! Hol sie zurück!') >= 0);
                    worte('Eröffnung');
                }
            }
            t('Standbild merkt sich nichts', S.gesehen.intro === 1);       /* im Demo-Betrieb vorbelegt; ein Standbild aendert nichts */

            log('— Eröffnung: Ablauf in Echtzeit (20 s) —');
            delete S.gesehen.intro; toene = [];
            LB.app.weiter();
            t('weiter() zeigt die Eröffnung, solange sie nicht gesehen ist', LB.app.aktuell() === 'intro' && S.gesehen.intro === 1, LB.app.aktuell());
            w = LB.q('.intro', B());
            await warte(1300); t('nach 1,3 s Phase 1', w.classList.contains('ph1') && !w.classList.contains('ph2'), w.className);
            await warte(4000); t('nach 5,3 s Phase 2 (Hebel)', w.classList.contains('ph2') && !w.classList.contains('ph3'), w.className);
            await warte(1400); t('nach 6,7 s Phase 3 (Kiste)', w.classList.contains('ph3') && !w.classList.contains('ph4'), w.className);
            await warte(2400); t('nach 9,1 s Phase 4 (weg)', w.classList.contains('ph4') && !w.classList.contains('ph5'), w.className);
            await warte(1400); t('nach 10,5 s Phase 5 (dunkel)', w.classList.contains('ph5') && !w.classList.contains('ph6'), w.className);
            await warte(1600); t('nach 12,1 s Phase 6 (Piko)', w.classList.contains('ph6') && !LB.q('.fx-blase'), w.className);
            await warte(1500); t('nach 13,6 s spricht Piko', !!LB.q('.fx-blase') && /Hol sie zurück!/.test(LB.q('.fx-blase').textContent));
            t('noch im Bild bis kurz vor Schluss', LB.app.aktuell() === 'intro');
            await warte(6600);
            t('nach 20 s von selbst in den Hangar', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            t('Geräusche: Schleichen, Hebel, Schrauben, Davonsausen, Licht aus, Piko', ['klick', 'greifer', 'panne', 'schraube', 'turbo', 'stern', 'puff', 'zelle'].every(function (n) { return toene.indexOf(n) >= 0; }), toene.join(' '));
            LB.app.weiter();
            t('danach nie wieder', LB.app.aktuell() === 'hangar');

            log('— Eröffnung: überspringen —');
            delete S.gesehen.intro;
            LB.app.weiter();
            await warte(200); klick(LB.q('.intro', B()));
            t('ein Tipp in der ersten halben Sekunde zählt nicht', LB.app.aktuell() === 'intro');
            await warte(700); klick(LB.q('.intro', B()));
            t('ein Tipp überspringt', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            await warte(21000);
            t('die Uhr der übersprungenen Szene läuft nicht weiter', LB.app.aktuell() === 'hangar');
            r = await LB.speicher.ereignisse();
            t('Ereignisse intro: einmal ganz, einmal übersprungen', zaehl(r, 'intro') === 2 && r.filter(function (x) { return x.typ === 'intro' && x.uebersprungen; }).length === 1 &&
                r.filter(function (x) { return x.typ === 'intro' && !x.uebersprungen && x.ms >= 19000; }).length === 1, JSON.stringify(r.filter(function (x) { return x.typ === 'intro'; })));
        }

        async function abschluss() {
            var id, alt, k, n;
            LB.app.ohneZwischen = true;     /* ab hier ohne Gutschein und Codewort (familie.js) zwischen Runde und Hangar; die Eroeffnung oben brauchte sie an */
            log('— Abschluss-Bildschirm —');
            /* laufender Bauplan: keine Wahl, sein Kasten mit Zellen */
            delete S.tag; S.zeigen = []; if (LB.extras) { LB.extras.stand().zeig = []; }
            LB.app.zeige('ergebnis');
            t('laufender Bauplan: sein Kasten, keine Wahl, keine Karten', !!LB.q('.eg-bau', B()) && !LB.q('[data-plan]', B()) && !LB.qa('.eg-karte', B()).length);
            klick(LB.q('[data-w]', B()));
            t('Weiter führt gleich in den Hangar', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            /* die Zugabe macht ein Teil fertig: es steht sofort als Karte da, und die Wahl kommt */
            id = S.bauplan.id; S.bauplan.fort = S.bauplan.bedarf - 1;
            LB.tagesauftrag.setze({ art: 'runden', ziel: 2, bild: '🚀', text: 'x' }); S.tag.fertig = LB.jetzt(); S.tag.bonus = 1;
            alt = JSON.stringify(S.robot.teile[LB.robot.teil(id).platz]);
            LB.app.zeige('ergebnis'); fertigLaufen();
            k = LB.q('.eg-teil[data-teil="' + id + '"]', B());
            t('Zugabe-Zelle macht das Teil fertig: Karte, Orden und Bauplan-Wahl auf einem Bild', !!k && !!LB.q('.ta-orden', B()) && LB.qa('[data-plan]', B()).length === 2 && LB.belohnung.hat(id) && !S.bauplan);
            ziele('Abschluss'); worte('Abschluss');
            t('alles im Bild: Roboter, Karten, Baupläne, Weiter', [LB.q('.eg-rob', B()), k, LB.q('.eg-wahl', B()), LB.q('[data-w]', B())].every(drin));
            klick(k);
            t('Tipp baut an', JSON.stringify(S.robot.teile[LB.robot.teil(id).platz]) !== alt && k.classList.contains('an'));
            klick(k);
            t('noch ein Tipp nimmt es wieder ab', JSON.stringify(S.robot.teile[LB.robot.teil(id).platz]) === alt && !k.classList.contains('an'));
            t('Wahl steht aus: Klasse „offen“ (Baupläne leuchten, Weiter tritt zurück)', LB.q('.ergebnis', B()).classList.contains('offen'));
            klick(LB.q('[data-w]', B()));
            t('Weiter ohne Bauplan: gleich Hangar ohne Bauplan, Knopf „Neues Teil“ – kein Bildschirm dazwischen', LB.app.aktuell() === 'hangar' && !S.bauplan && !!LB.q('[data-wahl]', B()) && !(S.zeigen || []).length, LB.app.aktuell());
            klick(LB.q('[data-wahl]', B()));
            t('der Knopf im Hangar öffnet die Bauplan-Wahl wie bisher', LB.app.aktuell() === 'wahl' && LB.qa('.wahlkarte', B()).length === 2);
            klick(LB.q('.wahlkarte', B())); await warte(700);
            t('gewählt: zurück im Hangar mit Bauplan', LB.app.aktuell() === 'hangar' && !!S.bauplan);
            /* alte Wege bleiben: Kapsel aus einem Spass-Spiel, Abbruch */
            t('in dieser Runde gab es schon ein Teil: die Kapsel wartet', LB.belohnung.kapsel('test') === null && LB.belohnung.kapselWartet() === 1); S.kapselWartet = 0; S.teilRunde = 0;
            n = LB.belohnung.kapsel('test');
            LB.app.weiter();
            t('Kapsel außerhalb einer Runde: „Neues Teil“ erscheint wie bisher', LB.app.aktuell() === 'teil' && !!n, LB.app.aktuell());
            klick(LB.qa('button', B())[1]);
            t('danach Hangar', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            /* eine fehlerhafte Karte eines Moduls haelt den Bildschirm nicht auf */
            LB.app.abschlussKarte(function () { if (window.lbKaputt) { throw new Error('kaputt'); } return null; });
            window.lbKaputt = true; LB.app.zeige('ergebnis'); window.lbKaputt = false;
            t('Karte mit Fehler: Bildschirm steht trotzdem', !!LB.q('.ergebnis [data-w]', B()) && LB.fehler.length === 1 && /Abschluss-Karte/.test(LB.fehler[0]), LB.fehler.join('|'));
            LB.fehler.length = 0; var box = document.getElementById('fehlerbox'); if (box) { box.remove(); }
            klick(LB.q('[data-w]', B()));
        }

        async function rahmen() {
            var u, o, b;
            log('— Kopfzeile der Lese-Runden —');
            LB.app.zeige('kran'); await warte(700);
            u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rd-unten')); o = LB.q('.rd-oben', B()).getBoundingClientRect(); b = LB.q('.fx-blase');
            t('Rahmen misst die Kopfzeile (--rd-unten = ' + u + ' px)', Math.abs(u - o.bottom) <= 1, o.bottom);
            t('Pikos Blase sitzt direkt unter der Kopfzeile', !!b && b.classList.contains('oben') && Math.abs(b.offsetTop - (u + 6)) <= 2, b ? b.offsetTop : 'keine');
            ziele('Kopfzeile');
            klick(LB.q('.rd-raus', B()));
            /* Satz der Geschichte (LB.kampagne.spruch) vor der Ansage */
            var echt = LB.kampagne.spruch, gefragt = 0, text = function () { var x = LB.q('.fx-blase .txt'); return x ? x.textContent : ''; };
            /* die echte Funktion wird mit gefragt: nur so weiss die Kampagne, dass der Rahmen den Satz sagt, und schweigt selbst */
            LB.kampagne.spruch = function () { gefragt += 1; echt(); return 'Krakel war hier!'; };
            LB.app.zeige('kran'); await warte(700);
            t('Runde beginnt mit dem Satz der Geschichte (einmal gefragt)', gefragt === 1 && text() === 'Krakel war hier!', gefragt + ' ' + text());
            await warte(3500);
            t('3,5 s später sagt Piko, was zu tun ist', !!text() && text() !== 'Krakel war hier!', text());
            klick(LB.q('.rd-raus', B()));
            LB.app.zeige('kran'); await warte(700);
            LB.q('.rd-feld', B()).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            await warte(3700);
            t('hat das Kind inzwischen getippt, kommt die späte Ansage nicht dazwischen', gefragt === 2 && !LB.q('.fx-blase'), text());
            klick(LB.q('.rd-ohr', B())); await warte(100);
            t('das Ohr sagt sie trotzdem', !!text() && text() !== 'Krakel war hier!');
            klick(LB.q('.rd-raus', B()));
            LB.kampagne.spruch = function () { gefragt += 1; echt(); return ''; };
            LB.app.zeige('kran'); await warte(700);
            t('ohne Satz der Geschichte: die Ansage gleich', gefragt === 3 && !!text(), text());
            klick(LB.q('.rd-raus', B()));
            LB.kampagne.spruch = echt;
        }

        async function auftrag() {
            var d, k, vor = null, schlecht = [], gleich = 0, i, ev, x, zellen;
            log('— Tagesauftrag —');
            for (i = 0; i < 60; i++) {
                d = LB.tag(Date.UTC(2027, 0, 1) + i * 86400000);
                k = LB.tagesauftrag.waehle(d, vor);
                if (!k || !k.text || !k.bild || !(k.ziel > 0)) { schlecht.push(d); } else { if (k.art === vor) { gleich++; } vor = k.art; }
            }
            t('60 Tage: jeden Tag ein Auftrag, nie zweimal hintereinander dieselbe Sorte', !schlecht.length && gleich === 0, schlecht.join(' ') + ' gleich ' + gleich);
            /* fuenf Treffer beim ersten Griff */
            delete S.tag; LB.tagesauftrag.setze({ art: 'selbst', ziel: 5, bild: '🎯', text: 'x' });
            lies('w-oma'); lies('w-opa'); lies('w-lama', false); lies('w-mama'); lies('w-papa');
            t('„fünfmal beim ersten Griff“: ein Fehlgriff zählt nicht (4 von 5)', S.tag.fort === 4 && !S.tag.fertig, S.tag.fort);
            lies('w-sofa');
            t('der fünfte Treffer: geschafft, Zugabe wartet', S.tag.fort === 5 && !!S.tag.fertig && S.tag.bonus === 1);
            lies('w-dose');
            t('danach zählt nichts mehr hoch', S.tag.fort === 5 && S.tag.bonus === 1);
            /* neuer Tag: die nicht abgeholte Zugabe bleibt, der neue Auftrag ist offen */
            S.tag.tag = '2000-01-01';
            LB.app.zeige('hangar');
            t('neuer Tag ohne Runde dazwischen: neuer Auftrag, die Zugabe von gestern wartet noch', S.tag.tag === LB.tag() && !S.tag.fertig && S.tag.bonus === 1 && !!LB.q('.ta-marke', B()), JSON.stringify(S.tag));
            ziele('Hangar mit Marke'); worte('Hangar mit Marke');
            zellen = (S.bauplan ? S.bauplan.fort : 0) + (S.zellen || 0);
            LB.app.zeige('ergebnis');
            t('nächster Abschluss holt sie ab: eine Zelle mehr', !!LB.q('.ta-orden', B()) && S.tag.bonus === 0 && (S.bauplan ? S.bauplan.fort : 0) + (S.zellen || 0) === zellen + 1);
            klick(LB.q('[data-w]', B()));
            /* zwei Einsaetze */
            LB.tagesauftrag.setze({ art: 'runden', ziel: 2, bild: '🚀', text: 'x' });
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            LB.app.zeige('hangar');
            t('„zwei Einsätze“: nach einem 1 von 2 Punkten an der Marke', S.tag.fort === 1 && LB.qa('.ta-punkte i.voll', B()).length === 1 && LB.qa('.ta-punkte i', B()).length === 2);
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            t('nach dem zweiten geschafft; die Marke im offenen Hangar wird grün', !!S.tag.fertig && !!LB.q('.ta-marke.fertig', B()));
            S.tag.bonus = 0;
            /* Hut */
            if (LB.extras) {
                x = LB.extras.stand(); LB.extras.gib('hut-krone', 'test'); LB.extras.gib('hut-topf', 'test'); LB.extras.trage('hut', 'hut-krone');
                k = LB.tagesauftrag.kandidaten().filter(function (c) { return c.art === 'hut'; })[0];
                t('Hut-Auftrag wird angeboten, wenn es einen anderen Hut gibt', !!k && k.merk.hut === 'hut-krone' && /anderen Hut/.test(k.text));
                LB.tagesauftrag.setze(k);
                LB.app.zeige('werkstatt'); LB.app.zeige('hangar');
                t('derselbe Hut wie vorher zählt nicht', !S.tag.fertig);
                LB.extras.trage('hut', 'hut-topf'); LB.app.zeige('hangar');
                t('anderer Hut aufgesetzt: geschafft', !!S.tag.fertig && S.tag.bonus === 1);
                S.tag.bonus = 0;
                /* Album */
                k = LB.tagesauftrag.kandidaten().filter(function (c) { return c.art === 'album'; })[0];
                t('Album-Auftrag wird angeboten', !!k && k.ziel === 3);
                LB.tagesauftrag.setze(k);
                lies('w-oma'); lies('w-hai'); lies('w-wal');
                t('schon gefundene Wörter zählen nicht (2 neue)', S.tag.fort === 2 && !S.tag.fertig, S.tag.fort);
                lies('w-ufo');
                t('drittes neues Bild: geschafft', !!S.tag.fertig, S.tag.fort);
                S.tag.bonus = 0;
            }
            /* Teil fertig bauen */
            k = LB.tagesauftrag.kandidaten().filter(function (c) { return c.art === 'teil'; })[0];
            t('Teil-Auftrag wird angeboten, solange ein Bauplan läuft', !!k && !!S.bauplan);
            LB.tagesauftrag.setze(k);
            while (S.bauplan) { LB.belohnung.schritt(); }
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            t('Bauplan fertig: geschafft', !!S.tag.fertig);
            t('ohne Bauplan kein Teil-Auftrag', !LB.tagesauftrag.kandidaten().some(function (c) { return c.art === 'teil'; }));
            /* genanntes Spiel faellt weg */
            S.tag.bonus = 0; S.zeigen = [];
            LB.tagesauftrag.setze({ art: 'spiel', spiel: 'gibt-es-nicht', ziel: 1, bild: '❓', text: 'x' });
            LB.app.zeige('hangar');
            t('wird das genannte Spiel nicht mehr angeboten, kommt ein anderer Auftrag', S.tag.art !== 'spiel' && S.tag.tag === LB.tag(), S.tag.art);
            /* wenige Buchstaben / keine */
            S.grapheme.bekannt = [];
            t('ohne Buchstaben: kein Auftrag mit Einsätzen', LB.tagesauftrag.kandidaten().every(function (c) { return c.art === 'hut'; }));
            S.grapheme.bekannt = LB.inhalt.alleZeichen();
            ev = await LB.speicher.ereignisse();
            t('Ereignisse tagesauftrag: neu, geschafft, zugabe', zaehl(ev, 'tagesauftrag', 'neu') >= 6 && zaehl(ev, 'tagesauftrag', 'geschafft') >= 4 && zaehl(ev, 'tagesauftrag', 'zugabe') >= 2, JSON.stringify([zaehl(ev, 'tagesauftrag', 'neu'), zaehl(ev, 'tagesauftrag', 'geschafft'), zaehl(ev, 'tagesauftrag', 'zugabe')]));
            delete S.tag; LB.tagesauftrag.an(false);
            LB.app.zeige('hangar');
            t('ausgeschaltet: keine Marke', !LB.q('.ta-marke', B()));
        }

        async function schlaf() {
            log('— Feierabend und Besuch: Bildschirme —');
            S.einstellungen.feierabend = 3; S.heute = { tag: LB.tag(), runden: 3, feierabend: 0, wach: false }; S.zeigen = [];
            if (!S.bauplan) { LB.belohnung.waehle(LB.belohnung.angebot()[0]); }
            LB.app.weiter(); await warte(60); fertigLaufen();
            var teile = [LB.q('.fa-rob', B()), LB.q('.fa-piko', B()), LB.q('.fa-mond', B()), LB.q('.feierabend h2', B()), LB.q('.fa-dock', B())];
            t('Feierabend-Bildschirm: Roboter in der Ladestation, Piko, Mond, „Bis morgen!“', LB.app.aktuell() === 'feierabend' && teile.every(drin), LB.app.aktuell() + ' ' + wo(teile));
            ziele('Feierabend'); worte('Feierabend');
            klick(LB.q('[data-w]', B())); await warte(60); fertigLaufen();
            teile = [LB.q('.hg-dock', B()), LB.q('[data-schlaf]', B()), LB.q('.hg-mond', B()), LB.q('.hg-zzz', B())];
            t('Hangar: Roboter schläft', !!LB.q('.hangar.schlaeft', B()) && teile.every(drin), wo(teile));
            ziele('Hangar schlafend'); worte('Hangar schlafend');
            LB.app.zeige('spielhalle');
            t('Spielhalle bleibt offen', LB.app.aktuell() === 'spielhalle');
            LB.app.zeige('album');
            t('Album bleibt offen', LB.app.aktuell() === 'album' || !LB.extras);
            S.einstellungen.feierabend = 0;
            await LB.speicher.gastStart(); LB.app.neuStart();
            t('Besuch: Schild im Hangar', drin(LB.q('.hg-besuch', B())));
            ziele('Hangar Besuch'); worte('Hangar Besuch');
            t('Besuch: Stand ist als Besuch markiert, Eröffnung kommt nicht', LB.stand.gast === true && LB.app.aktuell() === 'hangar');
            LB.speicher.gastEnde(); LB.app.neuStart();
            t('Besuch beendet: Stand ohne Marke', LB.stand === S && !S.gast && !LB.q('.hg-besuch', B()));
        }

        function ende() {
            var gut = zeilen.filter(function (z) { return z[1] === true; }).length, schlecht = zeilen.filter(function (z) { return z[1] === false; }).length, alt = document.getElementById('testlog'), o;
            LB.ton.spiel = altTon;
            if (LB.fehler.length) { log('Skriptfehler: ' + LB.fehler.join(' | '), false); schlecht++; } else { log('keine Skriptfehler', true); gut++; }
            if (alt) { alt.style.display = 'none'; }
            LB.qa('.fx-blase, #fx').forEach(function (e) { e.remove(); });
            o = LB.el('div', { style: 'position:fixed;inset:0;z-index:97;overflow:auto;padding:6px 10px 6px 72px;background:#0b1020;color:#fff;font:' + (window.innerWidth > window.innerHeight ? '11px/1.25' : '12px/1.25') +
                ' Consolas,monospace;columns:' + (window.innerWidth > window.innerHeight ? 3 : 2) + ';column-gap:14px' });
            o.appendChild(LB.el('div', { style: 'font-weight:700;font-size:15px;margin-bottom:4px;color:' + (schlecht ? '#ff6b5a' : '#7dff8a'), text: 't-fluss (' + window.innerWidth + '×' + window.innerHeight + '): ' + gut + ' ok, ' + schlecht + ' FEHLER' }));
            zeilen.forEach(function (z) { o.appendChild(LB.el('div', { style: 'break-inside:avoid;color:' + (z[1] === false ? '#ff6b5a' : (z[1] === true ? '#b9f7c0' : '#ffd23c')), text: (z[1] === false ? 'FEHLER ' : (z[1] === true ? 'ok ' : '')) + z[0] })); });
            document.body.appendChild(o);
        }
        setTimeout(function () {
            eroeffnung().then(abschluss).then(rahmen).then(auftrag).then(schlaf).catch(function (e) { log('abgebrochen: ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 2).join(' ') : e), false); }).then(ende);
        }, 100);
    });

    /* ohne schirm= (und nur im Demo-Betrieb): der ganze Durchlauf startet von selbst */
    (function () {
        var P = new URLSearchParams(location.search);
        if (P.get('demo') && !P.get('schirm') && location.protocol === 'file:') {
            window.addEventListener('load', function () { setTimeout(function wart() { if (LB.stand && LB.app.aktuell()) { LB.app.zeige('t-fluss'); } else { setTimeout(wart, 100); } }, 200); });
        }
    })();

    /* ---------- Echte Datenbank: zwei Laeufe mit demselben Browser-Profil ---------- */
    LB.app.registriere('t-db', function (Bx) {
        var lauf = parseInt(localStorage.getItem('lb-t-db') || '0', 10) + 1, S = LB.stand;
        function t(text, ok, mehr) { LB.testlog(text + (ok ? '' : ' → ' + (mehr === undefined ? '' : mehr)), !!ok); }
        function typen(ev) { return ev.map(function (e) { return e.typ; }).filter(function (x) { return /^probe/.test(x); }).join(','); }
        Bx.innerHTML = '<div style="padding:90px 20px;font:700 30px Consolas,monospace">t-db Lauf ' + lauf + '</div>';
        localStorage.setItem('lb-t-db', String(lauf));
        t('Lauf ' + lauf + ': Datenbank da', !LB.speicher.ohneDb());
        if (lauf === 1) {
            t('1 frisch: ein Kind (haupt), nichts eingerichtet', LB.speicher.profil() === 'haupt' && !S.grapheme.eingerichtet);
            S.name = 'A'; S.akku = 1; S.grapheme.eingerichtet = true; S.grapheme.bekannt = ['m', 'a', 'l', 'o', 'i'];
            LB.speicher.ereignis('probe-a', {});
            return void LB.speicher.sichern(true).then(function () { return LB.speicher.profilNeu('B'); }).then(function (id) {
                t('1 zweites Kind angelegt', id === 'profil-2');
                return LB.speicher.wechsle(id);
            }).then(function () {
                LB.stand.akku = 2; LB.stand.grapheme.eingerichtet = true; LB.belohnung.start();
                LB.speicher.ereignis('probe-b', {});
                return LB.speicher.sichern(true);
            }).then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
                t('1 B sieht nur probe-b', typen(ev) === 'probe-b', typen(ev));
                return LB.speicher.gastStart();
            }).then(function () {
                LB.stand.akku = 3; LB.speicher.ereignis('probe-gast', {});
                return LB.speicher.sichern(true);
            }).then(function (r) {
                t('1 Besuch: Schreiben findet nicht statt', r === false && LB.speicher.gast());
                t('1 fertig – jetzt mit demselben Profil-Ordner noch einmal starten', true);
            });
        }
        if (lauf === 2) {
            t('2 nach Neustart: B ist dran (gemerkt), kein Besuch mehr, Akku 2', LB.speicher.profil() === 'profil-2' && !LB.speicher.gast() && S.name === 'B' && S.akku === 2, LB.speicher.profil() + ' ' + S.name + ' ' + S.akku);
            return void LB.speicher.ereignisse().then(function (ev) {
                t('2 B: nur probe-b, nichts vom Besuch', typen(ev) === 'probe-b', typen(ev));
                return LB.speicher.profile();
            }).then(function (l) {
                t('2 zwei Kinder: A und B', l.length === 2 && l[0].name === 'A' && l[1].name === 'B' && l[1].aktiv, JSON.stringify(l));
                return LB.speicher.wechsle('haupt');
            }).then(function () {
                t('2 Wechsel zu A: Akku 1', LB.stand.name === 'A' && LB.stand.akku === 1);
                return LB.speicher.ereignisse();
            }).then(function (ev) {
                t('2 A: nur probe-a', typen(ev) === 'probe-a', typen(ev));
                return LB.speicher.exportiere(true);
            }).then(function (x) {
                x.ereignisse = [{ t: 1, typ: 'probe-datei' }]; x.stand.akku = 3;
                return LB.speicher.importiere(x);
            }).then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
                t('2 Laden ersetzt nur A', typen(ev) === 'probe-datei' && LB.stand.akku === 3, typen(ev));
                return LB.speicher.allesLoeschen();
            }).then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
                t('2 Alles löschen: A leer', typen(ev) === '' && LB.stand.akku === 0);
                return LB.speicher.wechsle('profil-2');
            }).then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
                t('2 B unberührt', typen(ev) === 'probe-b' && LB.stand.akku === 2, typen(ev));
                return LB.speicher.profilLoeschen('profil-2');
            }).then(function (jetzt) {
                return LB.speicher.profile().then(function (l) {
                    t('2 B gelöscht: ein Kind bleibt, haupt ist dran', jetzt === 'haupt' && l.length === 1 && l[0].id === 'haupt', jetzt + ' ' + JSON.stringify(l));
                    return LB.speicher.wechsle('profil-2').then(function () { return 'ging'; }, function () { return 'abgelehnt'; });
                });
            }).then(function (r) {
                t('2 gelöschtes Kind lässt sich nicht mehr wählen', r === 'abgelehnt');
                t('2 fertig', true);
            });
        }
        t('Lauf ' + lauf + ': nichts mehr zu tun (Profil-Ordner löschen für einen neuen Durchgang)', true);
    });
})();
