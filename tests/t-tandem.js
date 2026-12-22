/* Test fuer js/mod/tandem.js. Aufruf (README, "Testing a game"):
   dev.html?demo=1&mit=js/mod/tandem.js,css/s-tandem.css,tests/t-tandem.js&schirm=hangar      -> ganzer Durchlauf mit LB.testlog (Bild hoch: 2200)
   …&szene=<name>  -> nur ein Bildschirm fuer ein Bild:
       start (&text=<id>)  halb  ende  ende-ohne  hangar  texte (&stufe=1|2|3: alle Texte der Stufe ins Protokoll) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), szene = p.get('szene');
    var fehler = 0, VERBOTEN = /Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i;
    var SATZ_M = ['m', 'a', 'l', 'o', 'i'], SATZ_14 = ['m', 'a', 'l', 'o', 'i', 's', 'e', 'n', 'r', 't', 'u', 'd', 'h', 'k'];
    function t(text, ok, info) { if (!ok) { fehler += 1; } LB.testlog(text + (ok || info == null ? '' : ' → ' + info), !!ok); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function B() { return document.getElementById('buehne'); }
    function klick(el) { if (el) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    function zeiger(el, art, x, y) { el.dispatchEvent(new PointerEvent(art, { bubbles: true, cancelable: true, pointerId: 7, clientX: x || 0, clientY: y || 0 })); }
    function hangarKnopf() { return LB.qa('.hg-klein button', B()).filter(function (k) { return LB.q('.wort', k).textContent === 'Zu zweit'; })[0] || null; }
    function sterne() { return LB.qa('.td-stern.an', B()).length; }
    function halt() { return LB.q('.td-halt', B()); }
    function ringAnteil() { var r = LB.q('.td-ring-f', B()); return 1 - parseFloat(r.getAttribute('stroke-dashoffset')) / parseFloat(r.getAttribute('stroke-dasharray')); }
    function textId() { var z = LB.qa('.td-zeile', B()).map(function (x) { return x.textContent; }).join('|'); return (LB.tandem.TEXTE.filter(function (x) { return x.z.join('|') === z; })[0] || {}).id; }
    function bereit() { return warte(LB.tandem.sperrMs(LB.tandem.TEXTE.filter(function (x) { return x.id === textId(); })[0]) + 60); }
    function halte(ms) { zeiger(halt(), 'pointerdown'); return warte(ms).then(function () { zeiger(halt(), 'pointerup'); }); }
    function still() { if (document.getAnimations) { document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* endlos */ } }); } }
    function schnell() { LB.tandem.ZEIT.sperreGrund = 0; LB.tandem.ZEIT.sperreJeWort = 0; }
    /* eine ganze Sitzung: drei Halte-Druecke, dann das Jubel-Bild */
    function sitzung(daten) {
        LB.app.zeige('tandem', daten || {});
        var id = textId();
        return bereit().then(function () { return halte(2150); }).then(bereit).then(function () { return halte(2150); }).then(bereit)
            .then(function () { return halte(2150); }).then(function () { return warte(900); }).then(function () { return id; });
    }
    function je(satz) {
        var S = LB.stand, alt = S.grapheme.bekannt, l, z;
        S.grapheme.bekannt = satz; l = LB.tandem.lesbare(); S.grapheme.bekannt = alt;
        z = [1, 2, 3].map(function (s) { return l.filter(function (x) { return x.st === s; }).length; });
        return { n: l.length, text: l.length + ' (Stufe 1/2/3: ' + z.join('/') + ')' };
    }

    var SZENEN = {
        start: function () {
            LB.app.zeige('tandem', { text: p.get('text') });
            return bereit().then(function () {
                var z = LB.qa('.td-zeile', B())[1].getBoundingClientRect(), bl = LB.q('.td-blatt', B());
                zeiger(bl, 'pointerdown', z.left + z.width * 0.45, z.top + z.height * 0.7); zeiger(bl, 'pointerup');
            });
        },
        halb: function () {
            LB.app.zeige('tandem', { text: p.get('text') });
            return bereit().then(function () { return halte(2150); }).then(bereit).then(function () {
                zeiger(halt(), 'pointerdown');
                return warte(1150);
            }).then(function () { var jetzt = LB.jetzt(); LB.jetzt = function () { return jetzt; }; });
        },
        ende: function () { schnell(); return sitzung({ text: p.get('text') }); },
        'ende-ohne': function () { schnell(); LB.tandem.stand().akku = { tag: LB.tag(), n: 2 }; return sitzung({}); },
        hangar: function () { LB.app.zeige('hangar'); },
        texte: function () {
            var st = parseInt(p.get('stufe') || '1', 10);
            LB.tandem.TEXTE.filter(function (x) { return x.st === st; }).forEach(function (x) { LB.testlog(x.id + ' ' + x.bild + '\n   ' + x.z.join('\n   ')); });
        }
    };

    function alles() {
        var S = LB.stand, T = LB.tandem, X = T.TEXTE, ids = {}, doppelt = [], st, m, k, vorRunden = S.zaehler.leseRunden, erste, zweite, r, i, gelesenVor;
        S.einstellungen.sprache = false; S.akku = 0; S.einstellungen.akkuMax = 3;
        LB.app.ohneZwischen = true;

        /* 1 Texte */
        X.forEach(function (x) { if (ids[x.id]) { doppelt.push(x.id); } ids[x.id] = 1; });
        st = [1, 2, 3].map(function (s) { return X.filter(function (x) { return x.st === s; }).length; });
        t('Texte: ' + X.length + ' (Stufe 1/2/3: ' + st.join('/') + '), mindestens 36, je Stufe mindestens 12', X.length >= 36 && st.every(function (n) { return n >= 12; }));
        t('Texte: jede ID nur einmal', !doppelt.length, doppelt.join(','));
        t('Texte: 3 bis 5 Sätze', X.every(function (x) { return x.z.length >= 3 && x.z.length <= 5; }), X.filter(function (x) { return x.z.length < 3 || x.z.length > 5; }).map(function (x) { return x.id; }).join(','));
        m = X.filter(function (x) { return x.st === 1; }).filter(function (x) { return x.z.some(function (z) { var n = z.split(/\s+/).length; return n < 2 || n > 4; }); });
        t('Texte Stufe 1: zwei bis vier Wörter je Satz', !m.length, m.map(function (x) { return x.id; }).join(','));
        m = X.filter(function (x) { return VERBOTEN.test(x.z.join(' ')); });
        t('Texte: keine verbotenen Wörter', !m.length, m.map(function (x) { return x.id; }).join(','));
        m = X.filter(function (x) { return x.z.some(function (z) { return z.length > 39; }); });
        t('Texte: keine Zeile länger als 39 Zeichen', !m.length, m.map(function (x) { return x.id; }).join(','));
        LB.testlog('--- alle Texte der Stufe 1 ---');
        X.filter(function (x) { return x.st === 1; }).forEach(function (x) { LB.testlog(x.id + ': ' + x.z.join(' / ')); });

        /* 2 Verfuegbarkeit */
        r = je(SATZ_M); t('lesbar mit m a l o i: ' + r.text, r.n >= 3);
        r = je(SATZ_14); t('lesbar mit m a l o i s e n r t u d h k: ' + r.text, r.n >= 12);
        r = je(LB.inhalt.alleZeichen()); t('lesbar mit allen Zeichen: ' + r.text, r.n === X.length);
        r = je(['m', 'a']); t('lesbar mit m a: ' + r.text, r.n === 0);

        /* 3 Hangar-Knopf */
        S.grapheme.bekannt = ['m', 'a']; LB.app.zeige('hangar');
        t('Hangar: mit zu wenigen Buchstaben (m a) kein Knopf „Zu zweit“', !hangarKnopf());
        S.grapheme.bekannt = SATZ_M.slice(); LB.app.zeige('hangar');
        t('Hangar: mit m a l o i (3 lesbare Texte) ist der Knopf da', !!hangarKnopf());
        klick(hangarKnopf());
        t('Mit m a l o i: Bildschirm zeigt einen Text, der nur diese Buchstaben braucht', LB.app.aktuell() === 'tandem' && LB.qa('.td-zeile', B()).every(function (z) { return LB.inhalt.lesbar(z.textContent, SATZ_M); }), textId());
        t('Mit m a l o i: keine Auswahl „Anderer Text“ (nur eine Stufe lesbar)', !LB.q('.td-stufen', B()));
        S.grapheme.bekannt = LB.inhalt.alleZeichen(); LB.app.zeige('hangar');
        k = hangarKnopf();
        t('Hangar: mit allen Buchstaben ist der Knopf da (👥)', !!k && LB.q('.ic', k).textContent === '👥');

        /* 4 Bildschirm */
        klick(k);
        erste = textId();
        t('Knopf öffnet den Bildschirm tandem mit einem Text', LB.app.aktuell() === 'tandem' && !!erste, LB.app.aktuell());
        t('Drei leere Sterne', LB.qa('.td-stern', B()).length === 3 && sterne() === 0);
        t('Zeilen tragen die Klasse lesetext, mindestens 28 px', LB.qa('.td-zeile', B()).every(function (z) { return z.classList.contains('lesetext') && parseFloat(getComputedStyle(z).fontSize) >= 28; }),
            LB.qa('.td-zeile', B()).map(function (z) { return getComputedStyle(z).fontSize; }).join(','));
        m = LB.qa('.td button', B()).filter(function (b) { var q = b.getBoundingClientRect(); return q.width < 56 || q.height < 56; });
        t('Alle Tippflächen mindestens 56 px', !m.length, m.map(function (b) { var q = b.getBoundingClientRect(); return b.className + ' ' + Math.round(q.width) + '×' + Math.round(q.height); }).join(' | '));
        m = LB.q('.td-blatt', B()).getBoundingClientRect();
        t('Blatt liegt ganz im Bild', m.left >= 0 && m.right <= window.innerWidth && m.top >= 0 && m.bottom <= window.innerHeight, Math.round(m.left) + ',' + Math.round(m.top) + ' … ' + Math.round(m.right) + ',' + Math.round(m.bottom) + ' von ' + window.innerWidth + '×' + window.innerHeight);
        t('Hinweis für den Erwachsenen steht da', /Gemeinsam halblaut lesen, Finger unter der Zeile\. Bleibt er hängen: kurz warten, dann vorsagen und den Satz neu beginnen\./.test(LB.q('.td-gross', B()).textContent));
        m = B().cloneNode(true); LB.qa('.td-gross, .td-halt', m).forEach(function (x) { x.remove(); });
        t('Kinder-Bildschirm ohne verbotene Wörter (ausgenommen: Hinweis für den Erwachsenen und sein Knopf „Gelesen“ – so beauftragt)', !VERBOTEN.test(m.textContent), (m.textContent.match(VERBOTEN) || [])[0]);
        t('Am Anfang ist der Knopf noch nicht bereit', halt().classList.contains('zu'));

        return halte(2150).then(function () {
            t('Halten, bevor der Knopf bereit ist: kein Stern', sterne() === 0);
            return bereit();
        }).then(function () {
            t('Nach ' + (T.sperrMs(X.filter(function (x) { return x.id === erste; })[0]) / 1000) + ' s ist der Knopf bereit', !halt().classList.contains('zu'));
            return halte(350);
        }).then(function () {
            t('Kurzes Tippen zählt nicht', sterne() === 0 && ringAnteil() === 0, sterne() + ' / Ring ' + ringAnteil());
            return halte(1500);
        }).then(function () {
            t('1,5 s halten zählt auch nicht', sterne() === 0 && ringAnteil() === 0);
            /* Finger-Marke */
            var z = LB.qa('.td-zeile', B()), q = z[2].getBoundingClientRect(), bl = LB.q('.td-blatt', B()), f = LB.q('.td-finger', B()), vor = f.style.left + f.style.top;
            zeiger(bl, 'pointerdown', q.left + q.width * 0.5, q.top + q.height * 0.7);
            t('Finger: Tippen auf die dritte Zeile setzt die Marke dorthin', z[2].classList.contains('hier') && !z[0].classList.contains('hier') && f.style.left + f.style.top !== vor, f.style.left + ' ' + f.style.top);
            vor = f.style.left;
            zeiger(bl, 'pointermove', q.left + q.width * 0.9, q.top + q.height * 0.7); zeiger(bl, 'pointerup');
            t('Finger: Ziehen bewegt die Marke entlang der Zeile', parseFloat(f.style.left) > parseFloat(vor), vor + ' → ' + f.style.left);
            zeiger(halt(), 'pointerdown');
            return warte(1000);
        }).then(function () {
            var a = ringAnteil();
            t('Ring füllt sich beim Halten (nach 1 s etwa halb: ' + Math.round(a * 100) + ' %)', a > 0.35 && a < 0.65 && sterne() === 0);
            return warte(1200);
        }).then(function () {
            zeiger(halt(), 'pointerup');
            t('Zwei Sekunden halten: erster Stern', sterne() === 1, sterne());
            t('Danach: Marke wieder am Anfang, Auswahl „Anderer Text“ weg, Knopf kurz nicht bereit', LB.qa('.td-zeile', B())[0].classList.contains('hier') && (!LB.q('.td-stufen', B()) || LB.q('.td-stufen', B()).hidden) && halt().classList.contains('zu'));
            t('Piko sagt, wie es weitergeht', LB.q('.td-sag', B()).textContent === 'Und gleich noch mal von vorn!', LB.q('.td-sag', B()).textContent);
            klick(LB.q('.td-ohr', B()));
            return bereit();
        }).then(function () { return halte(2150); }).then(function () {
            t('Zweiter Stern', sterne() === 2, sterne());
            return bereit();
        }).then(function () { return halte(2150); }).then(function () {
            t('Dritter Stern', sterne() === 3 || !!LB.q('.td-ende', B()), sterne());
            return warte(900);
        }).then(function () {
            var e = LB.q('.td-ende', B());
            t('Jubel-Bild: Roboter jubelt, drei Sterne, „Akku geladen“', !!e && !!LB.q('.td-jubel svg.rb-jubel', e) && LB.qa('.td-stern.an', e).length === 3 && !!LB.q('.td-akkuzeile', e));
            t('Ein Akku dazu (0 → 1)', S.akku === 1, S.akku);
            t('Jubel-Bild ohne verbotene Wörter', !VERBOTEN.test(e.textContent), (e.textContent.match(VERBOTEN) || [])[0]);
            t('Text ist als gelesen gemerkt (LB.stand.tandem)', S.tandem.gelesen[erste] && S.tandem.gelesen[erste].n === 1 && S.tandem.zuletzt === erste && S.tandem.fertig === 1, JSON.stringify(S.tandem));
            klick(LB.q('.td-weiter', e));
            t('„Weiter“ führt zum Hangar', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            return LB.speicher.ereignisse();
        }).then(function (ev) {
            var td = ev.filter(function (e) { return e.typ === 'tandem'; }), was = td.map(function (e) { return e.was; }).join(','), f = td[td.length - 1];
            /* der erste Start gehoert zum Versuch mit m a l o i (verlassen ohne Stern) */
            t('Ereignisse: start, abbruch (m a l o i), start, 3 × durchgang, fertig', was === 'start,abbruch,start,durchgang,durchgang,durchgang,fertig', was);
            t('Ereignis fertig: Text-ID, drei Zeiten in Sekunden, akku 1', f.text === erste && f.sek.length === 3 && f.sek.every(function (x) { return typeof x === 'number' && x >= 2; }) && f.akku === 1, JSON.stringify(f));
            t('Durchgang: Sekunden je Durchgang mitgeschrieben', td.filter(function (e) { return e.was === 'durchgang'; }).every(function (e) { return e.text === erste && e.sek >= 2 && e.nr >= 1; }), JSON.stringify(td[3]));
            t('Keine Lese-Runde: kein Ereignis runde / lesemoment, Zähler unverändert', !ev.some(function (e) { return e.typ === 'runde' || e.typ === 'lesemoment'; }) && S.zaehler.leseRunden === vorRunden);
            t('Ohr-Knopf steht als Anleitung in der Auswertung', ev.filter(function (e) { return e.typ === 'anleitung' && e.spiel === 'tandem' && e.auto === false; }).length === 1);

            /* 5 nicht derselbe Text noch einmal */
            m = {};
            for (i = 0; i < 200; i++) { m[T.waehle().id] = 1; }
            t('Auswahl: der gelesene Text kommt nicht wieder, solange es ungelesene gibt (200 Züge, ' + Object.keys(m).length + ' verschiedene)', !m[erste] && Object.keys(m).length >= 10);
            t('Auswahl: zuerst die Stufe des letzten Textes', Object.keys(m).every(function (id) { return X.filter(function (x) { return x.id === id; })[0].st === S.tandem.stufe; }));
            schnell();
            return sitzung();
        }).then(function (id) {
            zweite = id;
            t('Zweite Sitzung: anderer Text', !!zweite && zweite !== erste, erste + ' / ' + zweite);
            t('Zweiter Akku (1 → 2)', S.akku === 2 && !!LB.q('.td-akkuzeile', B()), S.akku);
            return sitzung();
        }).then(function () {
            t('Dritte Sitzung am selben Tag: kein Akku mehr (höchstens ' + T.JE_TAG + ' am Tag), Jubel bleibt', S.akku === 2 && !!LB.q('.td-ende', B()) && !LB.q('.td-akkuzeile', B()), S.akku);
            S.tandem.akku.tag = LB.tag(LB.jetzt() - 86400000); S.akku = 3;
            return sitzung();
        }).then(function () {
            t('Neuer Tag, Akku schon voll (3 von 3): bleibt bei 3', S.akku === 3 && !LB.q('.td-akkuzeile', B()), S.akku);
            t('Der volle Akku zählt nicht als Tandem-Akku des Tages', S.tandem.akku.n === 0, JSON.stringify(S.tandem.akku));
            S.akku = 1;
            return sitzung();
        }).then(function () {
            t('Wieder Platz: Akku 1 → 2', S.akku === 2, S.akku);
            return LB.speicher.ereignisse();
        }).then(function (ev) {
            var f = ev.filter(function (e) { return e.typ === 'tandem' && e.was === 'fertig'; });
            t('Fünf fertige Sitzungen, Akkus laut Ereignissen 1,1,0,0,1', f.map(function (e) { return e.akku; }).join(',') === '1,1,0,0,1', f.map(function (e) { return e.akku; }).join(','));
            t('Fünf verschiedene Texte gelesen', Object.keys(S.tandem.gelesen).length === 5, Object.keys(S.tandem.gelesen).join(','));

            /* 6 Abbruch und Stufenwahl */
            LB.app.zeige('tandem'); gelesenVor = S.tandem.fertig;
            m = LB.qa('.td-stufe', B());
            t('Mit allen Buchstaben: Auswahl kurz / mittel / lang', m.map(function (b) { return b.textContent; }).join(',') === 'kurz,mittel,lang', m.map(function (b) { return b.textContent; }).join(','));
            klick(m[2]);
            r = X.filter(function (x) { return x.id === textId(); })[0];
            t('„lang“ zeigt einen Text der Stufe 3', LB.app.aktuell() === 'tandem' && r && r.st === 3, r && r.id);
            klick(LB.q('.td-raus', B()));
            t('✕ führt zurück in den Hangar, nichts gezählt', LB.app.aktuell() === 'hangar' && S.tandem.fertig === gelesenVor);
            return LB.speicher.ereignisse();
        }).then(function (ev) {
            var ab = ev.filter(function (e) { return e.typ === 'tandem' && e.was === 'abbruch'; }).slice(-2);
            t('Ereignisse abbruch: Wechsel des Textes und Zurück, je mit 0 Durchgängen', ab.length === 2 && ab[0].grund === 'wechsel' && ab[1].grund === 'zurueck' && ab[1].nr === 0, JSON.stringify(ab));
            /* alles gelesen: der aelteste, nie der letzte */
            X.forEach(function (x, n) { S.tandem.gelesen[x.id] = { n: 1, z: 1000 + n }; });
            S.tandem.stufe = 1; S.tandem.zuletzt = X[0].id;
            t('Alles gelesen: es kommt der Text, der am längsten zurückliegt, aber nicht der vom letzten Mal', T.waehle().id === X[1].id, T.waehle().id);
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
