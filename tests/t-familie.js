/* Test fuer js/familie.js. Aufruf (siehe README, "Testing a game"):
   dev.html?demo=1&mit=js/familie.js,css/s-familie.css,tests/t-familie.js&schirm=hangar          -> ganzer Durchlauf mit LB.testlog
   …&szene=<name>   -> stellt nur einen Bildschirm fuer ein Bild her:
       funk gutschein gutscheine schatz schatz-ende ab-neu ab-frage malbild hangar
       el-funk el-gutscheine el-schatz el-stimmen el-stimmen-ohne el-drucken
       druck-urkunde druck-malen druck-karten druck-agentenbuch   (Druckblatt bleibt stehen: mit --print-to-pdf ansehen) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), szene = p.get('szene');
    var fehler = 0;
    function t(text, ok, info) { if (!ok) { fehler += 1; } LB.testlog(text + (ok || info == null ? '' : ' → ' + info), !!ok); }
    function klick(el) { if (el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function B() { return document.getElementById('buehne'); }
    function F() { return LB.familie.stand(); }
    function eltern(id) { LB.app.zeige('eltern', { test: true, id: id }); return LB.q('.fam-el-' + id, B()); }
    function hangarKnopf(wort) { return LB.qa('.hg-klein button', B()).filter(function (k) { return LB.q('.wort', k).textContent === wort; })[0] || null; }
    function tippe(wort) {
        wort.toLowerCase().split('').forEach(function (c) { klick(LB.q('.fam-taste[data-c="' + c + '"]', B())); });
    }
    function still() {      /* Einblend-Animationen auf ihr Ende stellen, damit das Bild den fertigen Zustand zeigt */
        if (!document.getAnimations) { return; }
        document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* endlose Animation */ } });
    }
    /* Zwischenbilder anderer Dateien (neues Teil, Extra, Bauplan-Wahl) wegklicken, bis ein Bildschirm von hier oder der Hangar da ist */
    var MEINE = ['hangar', 'eltern', 'funk-lesen', 'gutschein', 'gutscheine', 'schatzsuche', 'agentenbuch', 'malbild'];
    function durch() {
        var n = 0, k;
        while (n++ < 8 && MEINE.indexOf(LB.app.aktuell()) < 0) {
            k = LB.qa('button', B()).filter(function (b) { return /Weiter/.test(b.textContent); })[0];
            if (!k) { break; }
            klick(k);
        }
        return LB.app.aktuell();
    }
    function weiter() { LB.app.weiter(); return durch(); }
    function woerter(n) { return LB.inhalt.woerter(LB.lernen.bekannt()).slice(0, n); }
    function gestern() { return LB.tag(LB.jetzt() - 86400000); }

    /* ---------- einzelne Bilder ---------- */
    function vorrat() {
        var w = woerter(4).map(function (x) { return x.text; });
        LB.familie.funk.sende('Hallo! ' + (w[0] || 'Mama') + ' und ' + (w[1] || 'Oma') + ' sind um 6 da. Bis gleich, dein Papa', 'Papa');
        var g1 = LB.familie.gutschein.anlegen('Papa baut mit dir ein Lama', 'Papa', 'einsatz'), g2 = LB.familie.gutschein.anlegen('Eine Folge Ninjago', 'Mama', 'einsatz');
        LB.familie.gutschein.anlegen('Wir gehen in den Zoo', 'Oma', 'gebiet', LB.kampagne.GEBIETE[0].id);
        LB.melde('runde', { spiel: 'kran', n: 5, selbst: 4 }); LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
        g2.eingeloest = LB.jetzt(); g2.gezeigt = true; g1.gezeigt = true;
        LB.familie.schatz.neu(4);
        LB.familie.schatz.tipp(F().schatz.woerter[0].text);
        F().agentenbuch.faellig = false;
        return { g1: g1, g2: g2 };
    }
    var SZENEN = {
        funk: function () { vorrat(); LB.app.zeige('funk-lesen'); return warte(1300); },
        gutschein: function () { var v = vorrat(); v.g1.gezeigt = false; LB.app.zeige('gutschein', { id: v.g1.id }); return warte(900); },
        gutscheine: function () { vorrat(); LB.app.zeige('gutscheine'); },
        schatz: function () { vorrat(); LB.app.zeige('schatzsuche'); tippe(F().schatz.woerter[1].text.slice(0, 2)); return warte(900); },
        'schatz-ende': function () {
            vorrat(); LB.app.zeige('schatzsuche');
            F().schatz.woerter.slice(1).forEach(function (x) { tippe(x.text); klick(LB.q('.fam-taste.ok', B())); });
            return warte(600);
        },
        'ab-neu': function () { F(); LB.app.zeige('agentenbuch', {}); return warte(900); },
        'ab-frage': function () {
            var w = woerter(3)[2];
            F().agentenbuch.offen = { id: w.id, text: w.text, bild: w.bild, tag: gestern() };
            LB.app.zeige('agentenbuch', { frage: true });
            tippe(w.text.slice(0, 2)); klick(LB.q('.fam-zeig', B()));
            return warte(900);
        },
        malbild: function () { LB.app.zeige('malbild'); },
        hangar: function () {
            var w = woerter(1)[0];
            vorrat();
            F().agentenbuch.offen = { id: w.id, text: w.text, bild: w.bild, tag: gestern() }; F().agentenbuch.gefragtAm = LB.tag();
            LB.app.zeige('hangar');
        },
        'el-funk': function () {
            vorrat(); F().funk[0].gelesen = LB.jetzt(); LB.familie.funk.sende('Du bist mein Roboter-Profi!', 'Mama');
            var w = eltern('funk'), ta = LB.q('.fam-text', w);
            ta.value = 'Hallo! Oma und Opa holen dich um 4 ab. Schönes Training!'; ta.dispatchEvent(new Event('input', { bubbles: true }));
        },
        'el-gutscheine': function () {
            vorrat();
            var w = eltern('gutscheine'), ta = LB.q('.fam-text', w);
            ta.value = 'Papa baut mit dir'; ta.dispatchEvent(new Event('input', { bubbles: true }));
        },
        'el-schatz': function () { vorrat(); F().schatz.woerter[0].hinweis = 'unter dem Sofa'; eltern('schatzsuche'); },
        'el-stimmen': function () {
            LB.familie.stimmen.clips().push({ id: 'a', wer: 'Papa', satz: 'Super!', zeit: LB.jetzt(), ms: 1800, typ: 'audio/mp4', daten: new ArrayBuffer(8) },
                { id: 'b', wer: 'Oma', satz: 'Ich bin stolz auf dich!', zeit: LB.jetzt(), ms: 2600, typ: 'audio/mp4', daten: new ArrayBuffer(8) });
            LB.familie.intern.mikroDa = function () { return true; };
            eltern('stimmen');
        },
        'el-stimmen-ohne': function () { LB.familie.intern.mikroDa = function () { return false; }; eltern('stimmen'); },
        /* Echte Aufnahme: braucht ein Mikrofon (im Browser ohne Fenster: --use-fake-device-for-media-stream --use-fake-ui-for-media-stream) und echte Zeit */
        aufnahme: function () {
            var w = eltern('stimmen'), i, n = 0;
            if (!LB.q('.fam-auf', w)) { return LB.testlog('Aufnahme: kein Mikrofon / kein MediaRecorder', false); }
            klick(LB.q('.fam-auf', w));
            return warte(2500).then(function () {
                LB.testlog('Aufnahme läuft, Stopp-Knopf sichtbar · ' + LB.q('.fam-meldung', B()).textContent, !LB.q('.fam-stopp', B()).hidden);
                klick(LB.q('.fam-stopp', B()));
                return warte(1500);
            }).then(function () {
                var c = LB.familie.stimmen.clips()[0];
                LB.testlog('Aufnahme gespeichert: ' + (c ? c.wer + ' · ' + c.typ + ' · ' + c.daten.byteLength + ' Bytes · ' + c.ms + ' ms' : 'nichts'), !!c);
                LB.testlog('Aufnahme dekodiert (im Spiel abspielbar): ' + (c && c.puffer ? c.puffer.duration.toFixed(2) + ' s' : 'nein'), !!(c && c.puffer));
                LB.testlog('Meldung: ' + LB.q('.fam-meldung', B()).textContent + ' · Liste: ' + LB.qa('.fam-hoer', B()).length, LB.qa('.fam-hoer', B()).length === 1);
                klick(LB.q('.fam-hoer', B()));
                return warte(600);
            }).then(function () {
                for (i = 0; i < 12; i++) { if (LB.ton.eigenesLob('selbst')) { n += 1; } }
                LB.testlog('Im Spiel: Stimme bei ' + n + ' von 12 Lesemomenten (Tonausgang ' + (LB.ton.audio() ? LB.ton.audio().state : 'fehlt') + ')', n >= 3);
                if (p.get('bleibt')) { return LB.testlog('Aufnahme bleibt gespeichert (für den Neustart-Test)'); }
                klick(LB.q('.fam-weg[data-fam-id]', B()));
                return warte(300);
            }).then(function () {
                if (!p.get('bleibt')) { LB.testlog('Löschen: Liste leer', LB.familie.stimmen.clips().length === 0 && !LB.q('.fam-hoer', B())); }
                LB.testlog('Programmfehler: ' + (LB.fehler.join(' | ') || 'keine'), !LB.fehler.length);
            });
        },
        /* Nach einem Neustart (ohne ?demo, gleiches Browser-Profil): die Aufnahme kommt aus der Datenbank lesebot-familie zurueck */
        'stimmen-da': function () {
            return LB.familie.stimmen.geladen.then(function (c) {
                LB.testlog('Nach Neustart aus der Datenbank: ' + c.length + ' Aufnahme(n)' + (c[0] ? ' · ' + c[0].wer + ' · ' + c[0].daten.byteLength + ' Bytes' : ''), c.length === 1);
                eltern('stimmen');
                LB.testlog('Reiter zeigt sie: ' + LB.qa('.fam-hoer', B()).length, LB.qa('.fam-hoer', B()).length === 1);
                klick(LB.q('.fam-hoer', B()));
                return warte(800);
            }).then(function () {
                var c = LB.familie.stimmen.clips()[0];
                LB.testlog('Anhören: dekodiert ' + !!(c && c.puffer), !!(c && c.puffer));
                klick(LB.q('.fam-weg[data-fam-id]', B()));
                return warte(500);
            }).then(function () {
                LB.testlog('Gelöscht: ' + LB.familie.stimmen.clips().length + ' übrig · Programmfehler: ' + (LB.fehler.join(' | ') || 'keine'), !LB.familie.stimmen.clips().length && !LB.fehler.length);
            });
        },
        'el-drucken': function () { vorrat(); LB.stand.kampagne.gebiet = 2; eltern('drucken'); },
        'druck-urkunde': function () { window.print = function () { /* Blatt bleibt stehen */ }; LB.stand.kampagne.gebiet = 1; LB.drucken.urkunde(LB.kampagne.GEBIETE[0]); },
        'druck-malen': function () { window.print = function () { /* Blatt bleibt stehen */ }; LB.drucken.ausmalbild(); },
        'druck-karten': function () {
            window.print = function () { /* Blatt bleibt stehen */ };
            LB.familie.schatz.neu(6); F().schatz.woerter[0].hinweis = 'unter dem Sofa'; LB.drucken.schatzkarten();
        },
        'druck-foto': function () {
            window.print = function () { /* Blatt bleibt stehen */ };
            LB.app.zeige('zeigen'); return LB.foto.mache({ svg: LB.q('.zg-fig svg'), name: 'Mimo' }).then(function (b) { var i = new Image(); i.src = URL.createObjectURL(b); return i.decode().then(function () { LB.drucken.foto(i.src); }); });
        },
        'druck-agentenbuch': function () { window.print = function () { /* Blatt bleibt stehen */ }; LB.drucken.agentenbuch(); }
    };

    /* ---------- ganzer Durchlauf ---------- */
    function alles() {
        var S = LB.stand, f = F(), zellen = 0, kapseln = 0, gedruckt = 0, altSchritt = LB.belohnung.schritt, altKapsel = LB.belohnung.kapsel, w, m, g1, g2, wort, s;
        S.einstellungen.sprache = false;
        LB.belohnung.schritt = function () { zellen += 1; return altSchritt(); };
        LB.belohnung.kapsel = function (x) { kapseln += 1; return altKapsel(x); };
        window.print = function () { gedruckt += 1; };
        f.agentenbuch.an = false;       /* erst einzeln pruefen, dann einschalten */

        /* 1 Funk */
        w = eltern('funk');
        t('Funk: Reiter da', !!w && !!LB.q('.fam-text', w));
        var ta = LB.q('.fam-text', w);
        ta.value = 'Hallo Lama! Xylophon'; ta.dispatchEvent(new Event('input', { bubbles: true }));
        t('Funk: Vorschau gruen/grau', LB.qa('.fam-vorschau .fam-w', w).length === 3, LB.q('.fam-vorschau', w).innerHTML);
        t('Funk: Hinweis "x von y Wörtern lesbar"', /\d von 3 Wörtern lesbar/.test(LB.q('.fam-zahl', w).textContent), LB.q('.fam-zahl', w).textContent);
        S.grapheme.bekannt = ['m', 'a', 'l', 'o', 'i']; ta.dispatchEvent(new Event('input', { bubbles: true }));
        t('Funk: mit m a l o i nur "Lama" lesbar', LB.qa('.fam-vorschau .fam-w.ok', w).length === 1 && /1 von 3/.test(LB.q('.fam-zahl', w).textContent), LB.q('.fam-zahl', w).textContent);
        S.grapheme.bekannt = LB.inhalt.alleZeichen();
        klick(LB.q('.fam-senden', w));
        m = f.funk[0];
        t('Funk: gespeichert { id, text, zeit, gelesen }', f.funk.length === 1 && m.id && m.text === 'Hallo Lama! Xylophon' && m.zeit > 0 && !m.gelesen, JSON.stringify(m));
        t('Funk: Liste im Reiter zeigt "noch nicht gelesen"', /noch nicht gelesen/.test(LB.q('.fam-el-funk .fam-liste', B()).textContent));
        LB.app.zeige('hangar');
        var k = hangarKnopf('Funk');
        t('Funk: Hangar-Knopf mit Marke 1', !!k && LB.q('.neu', k) && LB.q('.neu', k).textContent === '1');
        klick(k);
        return warte(1200).then(function () {
            var brief = LB.q('.fam-brief', B());
            t('Funk: Bildschirm funk-lesen, Tafel sichtbar', LB.app.aktuell() === 'funk-lesen' && brief && !brief.hidden && brief.classList.contains('lesetext'));
            t('Funk: Text vollständig auf der Tafel', brief.textContent === 'Hallo Lama! Xylophon', brief.textContent);
            klick(LB.q('.fam-ohr', B()));
            klick(LB.q('.fam-ok', B()));
            return warte(1100);
        }).then(function () {
            durch();
            t('Funk: gelesen gesetzt, zurück im Hangar', !!m.gelesen && LB.app.aktuell() === 'hangar', LB.app.aktuell());
            t('Funk: Hangar-Knopf wieder weg', !hangarKnopf('Funk'));
            return LB.speicher.ereignisse();
        }).then(function (ev) {
            var fu = ev.filter(function (e) { return e.typ === 'funk'; }), was = fu.map(function (e) { return e.was; }).join(',');
            t('Funk: Ereignisse gesendet, geoeffnet, vorgelesen, gelesen', was === 'gesendet,geoeffnet,vorgelesen,gelesen', was);
            t('Funk: Anteil lesbarer Wörter mitgeschrieben, kein Text im Ereignis', fu[0].woerter === 3 && fu[0].anteil > 0 && JSON.stringify(fu).indexOf('Lama') < 0, JSON.stringify(fu[0]));

            /* 2 Gutscheine */
            w = eltern('gutscheine');
            LB.q('.fam-text', w).value = 'Papa baut mit dir'; LB.q('.fam-wann', w).value = LB.kampagne.GEBIETE[0].id;
            klick(LB.q('.fam-neu', w));
            w = LB.q('.fam-el-gutscheine', B());
            LB.q('.fam-text', w).value = 'Ein Eis'; LB.q('.fam-wann', w).value = 'einsatz';
            klick(LB.q('.fam-neu', w));
            g1 = f.gutscheine[0]; g2 = f.gutscheine[1];
            t('Gutschein: zwei angelegt (Gebiet / Einsatz)', f.gutscheine.length === 2 && g1.wann === 'gebiet' && g2.wann === 'einsatz' && !g1.da && !g2.da, JSON.stringify(f.gutscheine));
            LB.app.zeige('hangar');
            t('Gutschein: vorher kein Hangar-Knopf', !hangarKnopf('Gutscheine'));
            LB.melde('gebiet', { gebiet: LB.kampagne.GEBIETE[0], nr: 1 });
            t('Gutschein: Gebiet geschafft → er stellt sich in die Reihe, übergeben wird noch keiner', !g1.da && !!g1.frei && !g2.da, JSON.stringify([g1, g2]));
            /* der erste kommt nach drei Einsätzen, der nächste frühestens eine Woche später */
            S.zaehler.leseRunden = 1; LB.melde('runde', { spiel: 'kran', n: 5, selbst: 4 }); t('Gutschein: nach dem ersten Einsatz noch keiner', !g1.da && !g2.da);
            S.zaehler.leseRunden = 3; LB.melde('runde', { spiel: 'kran', n: 5, selbst: 4 }); t('Gutschein: nach drei Einsätzen genau einer', !!g1.da + !!g2.da === 1, !!g1.da + ' ' + !!g2.da);
            if (g2.da) { w = g1; g1 = g2; g2 = w; }
            for (var rr = 0; rr < 6; rr++) { LB.melde('runde', { spiel: 'kran', n: 5, selbst: 4 }); }
            t('Gutschein: sechs weitere Einsätze am selben Tag → keiner mehr', !g2.da);
            weiter();
            t('Gutschein: erscheint vor dem Hangar', LB.app.aktuell() === 'gutschein' && LB.q('.fam-t-text', B()).textContent === g1.text, LB.app.aktuell());
            t('Gutschein: Knopf "Einlösen bei Papa"', LB.q('.fam-ok .wort', B()).textContent === 'Einlösen bei Papa', LB.q('.fam-ok .wort', B()).textContent);
            klick(LB.q('.fam-ok', B())); durch();
            t('Gutschein: danach Hangar mit Knopf "Gutscheine"', LB.app.aktuell() === 'hangar' && !!hangarKnopf('Gutscheine'), LB.app.aktuell());
            f.agentenbuch.an = true;
            f.gsZuletzt = g1.da = LB.jetzt() - 8 * 86400000;
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 4 });
            t('Gutschein: eine Woche später kommt der zweite', !!g2.da);
            weiter();
            t('Gutschein: zweiter erscheint', LB.app.aktuell() === 'gutschein' && LB.q('.fam-t-text', B()).textContent === g2.text, LB.app.aktuell());
            klick(LB.q('.fam-ok', B())); durch();

            /* 4 Agentenbuch (kommt gleich danach, weil die Runde heute die erste war) */
            t('Agentenbuch: nach dem Einsatz angeboten', LB.app.aktuell() === 'agentenbuch' && !!LB.q('.fam-code .lesetext', B()), LB.app.aktuell());
            wort = LB.q('.fam-code .lesetext', B()).textContent;
            t('Agentenbuch: Codewort ist lesbar', LB.lernen.lesbar(wort) && wort.length > 1, wort);
            klick(LB.q('.fam-ok', B()));
            return warte(800);
        }).then(function () {
            durch();
            t('Agentenbuch: notiert, zurück im Hangar', f.agentenbuch.offen && f.agentenbuch.offen.text === wort && LB.app.aktuell() === 'hangar', LB.app.aktuell());
            t('Agentenbuch: heute kein Codewort-Knopf', !hangarKnopf('Codewort'));
            LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 });
            weiter();
            t('Agentenbuch: höchstens einmal am Tag', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            /* naechster Tag */
            f.agentenbuch.offen.tag = gestern(); f.agentenbuch.gefragtAm = '';
            LB.app.zeige('hangar');
            return warte(100);
        }).then(function () {
            t('Agentenbuch: am nächsten Tag fragt der Hangar von selbst', LB.app.aktuell() === 'agentenbuch' && !!LB.q('.fam-tasten', B()), LB.app.aktuell());
            var vor = zellen;
            tippe('ma'); klick(LB.q('.fam-taste.ok', B()));
            t('Agentenbuch: falsche Eingabe sperrt nichts', LB.app.aktuell() === 'agentenbuch' && zellen === vor && !!f.agentenbuch.offen);
            klick(LB.q('.fam-taste.weg', B())); klick(LB.q('.fam-taste.weg', B()));
            klick(LB.q('.fam-zeig', B()));
            t('Agentenbuch: "Zeig es mir" zeigt das Wort', !LB.q('.fam-spick', B()).hidden && LB.q('.fam-spick', B()).textContent === wort);
            tippe(wort); klick(LB.q('.fam-taste.ok', B()));
            t('Agentenbuch: richtig getippt → eine Energiezelle, Wort erledigt', zellen === vor + 1 && !f.agentenbuch.offen, zellen - vor);
            return warte(1700);
        }).then(function () {
            t('Agentenbuch: danach weiter (kein Festhängen)', LB.app.aktuell() !== 'agentenbuch', LB.app.aktuell());
            durch();
            if (LB.app.aktuell() === 'wahl') { klick(LB.q('.wahlkarte', B())); }
            return warte(700);
        }).then(function () {
            f.agentenbuch.offen = { id: 'w-oma', text: 'Oma', bild: '👵', tag: gestern() }; f.agentenbuch.gefragtAm = '';
            LB.app.zeige('agentenbuch', { frage: true });
            klick(LB.q('.fam-raus', B())); durch();
            t('Agentenbuch: Überspringen geht immer, Knopf "Codewort" bleibt', LB.app.aktuell() === 'hangar' && !!hangarKnopf('Codewort'), LB.app.aktuell());
            f.agentenbuch.offen = null;

            /* Gutschein einloesen (Eltern) */
            w = eltern('gutscheine');
            var haken = LB.qa('.fam-ein', w);
            t('Gutschein: Eltern sehen zwei Haken "eingelöst"', haken.length === 2, haken.length);
            haken[0].checked = true; haken[0].dispatchEvent(new Event('change', { bubbles: true }));
            t('Gutschein: eingelöst gespeichert', f.gutscheine.filter(function (g) { return g.eingeloest; }).length === 1);
            LB.app.zeige('gutscheine');
            t('Gutschein: Liste für das Kind mit Stempel', LB.qa('.fam-ticket', B()).length === 2 && LB.qa('.fam-stempel', B()).length === 1);

            /* 3 Schatzsuche */
            w = eltern('schatzsuche');
            LB.q('.fam-anzahl', w).value = '3';
            klick(LB.q('.fam-neu', w));
            s = f.schatz;
            t('Schatzsuche: 3 lesbare Codewörter angelegt', !!s && s.woerter.length === 3 && s.woerter.every(function (x) { return LB.lernen.lesbar(x.text); }), s && s.woerter.map(function (x) { return x.text; }).join(','));
            t('Schatzsuche: Kartenvorschau im Reiter', LB.qa('.fam-el-schatzsuche .fam-karte', B()).length === 3);
            klick(LB.q('.fam-el-schatzsuche .fam-druck', B()));
            t('Schatzsuche: Karten drucken baut das Druckblatt', gedruckt === 1 && LB.qa('#fam-druck .fam-karte').length === 3, gedruckt);
            window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
            LB.app.zeige('hangar');
            klick(hangarKnopf('Schatz'));
            t('Schatzsuche: Hangar-Knopf öffnet das Terminal', LB.app.aktuell() === 'schatzsuche' && LB.qa('.fam-fund', B()).length === 4, LB.app.aktuell());
            var tasten = LB.qa('.fam-taste[data-c]', B()).map(function (x) { return x.dataset.c; }).join('');
            t('Schatzsuche: Tastatur hat a–z ä ö ü ß, ⌫ und ✔', tasten.indexOf('a') === 0 && tasten.indexOf('ß') > 0 && /wegok$/.test(tasten), tasten);
            var vz = zellen, vk = kapseln;
            tippe('aaa'); klick(LB.q('.fam-taste.ok', B()));
            t('Schatzsuche: unbekanntes Wort gibt nichts', zellen === vz && !s.woerter.some(function (x) { return x.gefunden; }));
            klick(LB.q('.fam-taste.weg', B())); klick(LB.q('.fam-taste.weg', B())); klick(LB.q('.fam-taste.weg', B()));
            tippe(s.woerter[0].text); klick(LB.q('.fam-taste.ok', B()));
            t('Schatzsuche: erstes Wort → Zelle, Feld gefüllt', zellen === vz + 1 && LB.qa('.fam-fund.voll', B()).length === 1, zellen - vz);
            tippe(s.woerter[0].text); klick(LB.q('.fam-taste.ok', B()));
            t('Schatzsuche: dasselbe Wort zählt nur einmal', zellen === vz + 1);
            tippe(s.woerter[1].text.toUpperCase()); klick(LB.q('.fam-taste.ok', B()));
            t('Schatzsuche: zweites Wort → zweite Zelle, noch keine Kapsel', zellen === vz + 2 && kapseln === vk);
            tippe(s.woerter[2].text); klick(LB.q('.fam-taste.ok', B()));
            t('Schatzsuche: letztes Wort → Zelle und genau eine Kapsel', zellen === vz + 3 && kapseln === vk + 1 && !!s.fertig, (zellen - vz) + ' / ' + (kapseln - vk));
            t('Schatzsuche: weiteres Tippen gibt nichts mehr', LB.familie.schatz.tipp(s.woerter[0].text).art === 'aus' && kapseln === vk + 1);
            t('Schatzsuche: Groß/klein egal, Umlaut nicht', (function () {
                var alt = f.schatz, r1, r2;
                f.schatz = { id: 'x', zeit: 1, fertig: 0, versuche: 0, woerter: [{ id: 'w-baer', text: 'Bär', bild: '🐻', gefunden: 0 }, { id: 'w-oma', text: 'Oma', bild: '👵', gefunden: 0 }] };
                r1 = LB.familie.schatz.tipp('Bar').art; r2 = LB.familie.schatz.tipp('bÄR').art;
                f.schatz = alt; return r1 === 'nein' && r2 === 'neu';
            })());
            return warte(3000);
        }).then(function () {
            t('Schatzsuche: nach dem Schatz weiter (neues Teil, kein Festhängen)', LB.app.aktuell() !== 'schatzsuche', LB.app.aktuell());
            LB.app.zeige('hangar');
            t('Schatzsuche: Hangar-Knopf weg, wenn fertig', !hangarKnopf('Schatz'));

            /* 6 Drucken */
            var d = LB.drucken.ausmalbild(), a, vorher = gedruckt;
            t('Drucken: Ausmalbild baut den Druck-Behälter mit dem Roboter', !!d && d.id === 'fam-druck' && !!LB.q('.fam-malen svg.rb', d) && gedruckt >= 2);
            a = LB.q('.fam-malen .rb .a', d);
            t('Drucken: Farbklassen sind überschrieben (weiß, schwarzer Umriss)', !!a && getComputedStyle(a).fill === 'rgb(255, 255, 255)' && getComputedStyle(a).stroke === 'rgb(0, 0, 0)', a && getComputedStyle(a).fill + ' / ' + getComputedStyle(a).stroke);
            t('Drucken: auf dem Bildschirm unsichtbar', getComputedStyle(d).display === 'none');
            window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
            t('Drucken: das Blatt bleibt nach afterprint und Tippen stehen (das iPad liest es erst danach)', !!document.getElementById('fam-druck') && LB.qa('#fam-druck').length === 1);
            S.name = 'Testkind';
            d = LB.drucken.urkunde(LB.kampagne.GEBIETE[0]);
            t('Drucken: Urkunde mit Gebiet, Namen, Datum, Piko', !!d && d.textContent.indexOf('Robo-Werkstatt') > 0 && d.textContent.indexOf('Testkind') > 0 && d.textContent.indexOf('Piko') > 0 && /\d\d\.\d\d\.\d{4}/.test(d.textContent) && !!LB.q('.fam-u-rob svg', d));
            S.name = '';
            window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
            d = LB.drucken.agentenbuch();
            t('Drucken: Agentenbuch-Seite (2 × A5)', !!d && LB.qa('.fam-a5', d).length === 2);
            window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
            LB.app.zeige('hangar'); klick(hangarKnopf('Malen'));
            t('Drucken: Hangar-Knopf "Malen" zeigt das Blatt', LB.app.aktuell() === 'malbild' && !!LB.q('.fam-blatt svg', B()));
            vorher = gedruckt; klick(LB.q('.fam-ok', B()));
            t('Drucken: Knopf "Drucken" ruft den Druckdialog', gedruckt === vorher + 1);
            window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
            S.kampagne.gebiet = 1; w = eltern('drucken');
            t('Drucken: Reiter mit Urkunden-Knopf für das geschaffte Gebiet', LB.qa('.fam-d-urk', w).length === 1 && !!LB.q('.fam-d-mal', w) && !!LB.q('.fam-d-ab', w));
            S.kampagne.gebiet = 0;

            /* 5 Stimmen */
            var echt = LB.familie.intern.mikroDa, spiel = LB.familie.intern.abspielen, clips = LB.familie.stimmen.clips(), folge = [], i, doppelt = false, n;
            LB.familie.intern.mikroDa = function () { return false; };
            w = eltern('stimmen');
            t('Stimmen: ohne Mikrofon nur ein Satz', !!w && LB.qa('button', w).length === 0 && /kein Mikrofon/.test(w.textContent), w && w.textContent);
            LB.familie.intern.mikroDa = function () { return true; };
            w = eltern('stimmen');
            t('Stimmen: mit Mikrofon Aufnahme-Knopf und Satzvorschläge', !!LB.q('.fam-auf', w) && LB.qa('.fam-chip', w).length >= 8);
            LB.familie.intern.mikroDa = echt;
            t('Stimmen: ohne Aufnahmen spricht Piko', LB.ton.eigenesLob('selbst') === false);
            clips.push({ id: 'a', wer: 'Papa', satz: 'Super!', puffer: {}, daten: new ArrayBuffer(4) }, { id: 'b', wer: 'Oma', satz: 'Stark!', puffer: {}, daten: new ArrayBuffer(4) }, { id: 'c', wer: 'Lena', satz: 'Mega!', puffer: {}, daten: new ArrayBuffer(4) });
            LB.familie.intern.abspielen = function (c) { folge.push(c.id); return true; };
            var spr = S.einstellungen.sprache; S.einstellungen.sprache = true;       /* Familienstimmen haengen am Regler Sprache */
            n = 0; for (i = 0; i < 300; i++) { if (LB.ton.eigenesLob('selbst')) { n += 1; } }
            for (i = 1; i < folge.length; i++) { if (folge[i] === folge[i - 1]) { doppelt = true; } }
            t('Stimmen: etwa jedes dritte Mal (' + n + ' von 300)', n >= 80 && n <= 120, n);
            t('Stimmen: nie derselbe Clip zweimal hintereinander', !doppelt && folge.length === n);
            S.einstellungen.sprache = false;
            n = 0; for (i = 0; i < 30; i++) { if (LB.ton.eigenesLob('selbst')) { n += 1; } }
            t('Stimmen: Sprache aus → keine Stimme', n === 0, n);
            S.einstellungen.sprache = spr;
            LB.familie.intern.abspielen = spiel; clips.length = 0;
            return LB.speicher.exportiere(false);
        }).then(function (x) {
            t('Bericht ohne Namen: Texte der Eltern sind entfernt', JSON.stringify(x.stand.familie).indexOf('baut') < 0 && x.stand.familie.gutscheine.length === 2 && f.gutscheine[0].text === 'Papa baut mit dir');
            var typen = {}, r;
            x.ereignisse.forEach(function (e) { typen[e.typ] = (typen[e.typ] || 0) + 1; });
            t('Ereignisse: funk, gutschein, schatzsuche, agentenbuch, stimme, drucken', ['funk', 'gutschein', 'schatzsuche', 'agentenbuch', 'stimme', 'drucken'].every(function (k) { return typen[k] > 0; }), JSON.stringify(typen));
            r = LB.familie.auswertung(x.ereignisse);
            /* gefunden: 3 aus der Schatzsuche + 1 aus der Umlaut-Probe oben */
            t('Auswertung: Zahlen stimmen (2 übergeben, 1 eingelöst, 3 + 1 gefunden, 1 Schatz)', r.gutschein.uebergeben === 2 && r.gutschein.eingeloest === 1 && r.schatzsuche.gefunden === 4 && r.schatzsuche.fertig === 1, JSON.stringify(r.gutschein) + JSON.stringify(r.schatzsuche));
            var kind = '';
            LB.familie.funk.sende('Hallo', 'Papa'); LB.app.zeige('funk-lesen'); kind += B().textContent;
            LB.app.zeige('gutscheine'); kind += B().textContent; LB.app.zeige('malbild'); kind += B().textContent;
            LB.app.zeige('agentenbuch', {}); kind += B().textContent;
            t('Kinder-Bildschirme ohne verbotene Wörter', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(kind), (kind.match(/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i) || [])[0]);
            LB.app.zeige('hangar');
            t('Keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
            LB.testlog(fehler ? 'FEHLER: ' + fehler : 'ALLES GRÜN', !fehler);
        }).catch(function (x) { t('Durchlauf abgebrochen', false, x.message + ' ' + String(x.stack || '').split('\n')[1]); });
    }

    function start() {
        if (!LB.stand || !LB.app.aktuell()) { return setTimeout(start, 50); }
        if (!szene) { return alles(); }
        if (!SZENEN[szene]) { return LB.testlog('Szene unbekannt: ' + szene, false); }
        LB.stand.einstellungen.sprache = false;
        Promise.resolve(SZENEN[szene]()).then(function () { return warte(50); }).then(still).catch(function (x) { LB.testlog(x.message, false); });
    }
    window.addEventListener('load', function () { setTimeout(start, 200); });
})();
