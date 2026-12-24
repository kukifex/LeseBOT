/* Test fuer js/mod/woche.js. Aufruf (README, "Testing a game"):
   dev.html?demo=1&mit=tests/demo-daten.js,js/mod/woche.js,css/s-woche.css,tests/t-woche.js&schirm=eltern&id=woche   -> ganzer Durchlauf mit LB.testlog
   …&szene=<name>  -> nur ein Bild:  seite (erfundenes Jahr)  klein (die kleine Liste des Tests, Empfehlung „Fokus“)  leer (keine Ereignisse)
                      druck (Druckblatt bleibt stehen: mit --print-to-pdf ansehen; &schau=1 zeigt es am Bildschirm) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), szene = p.get('szene');
    var fehler = 0, echteListe = null;
    function t(text, ok, info) { if (!ok) { fehler += 1; } LB.testlog(text + (ok || info == null ? '' : ' → ' + info), !!ok); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function B() { return document.getElementById('buehne'); }
    function klick(el) { if (el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    function reiter() { LB.app.zeige('eltern', { test: true, id: 'woche' }); return warte(60); }
    function nur(liste) { if (!echteListe) { echteListe = LB.speicher.ereignisse; } LB.speicher.ereignisse = function () { return Promise.resolve(liste.slice()); }; }
    function echt() { if (echteListe) { LB.speicher.ereignisse = echteListe; echteListe = null; } }

    /* ---------- Baukasten fuer Ereignisse ---------- */
    function bau(jetzt) {
        var ev = [], h0 = new Date(jetzt); h0.setHours(0, 0, 0, 0);
        var X = {
            ev: ev,
            zeit: function (tage, std, min) { var d = new Date(h0.getTime()); d.setDate(d.getDate() + tage); d.setHours(std, min || 0, 0, 0); return d.getTime(); },
            e: function (typ, zeit, d) { d = d || {}; d.typ = typ; d.t = zeit; d.sid = 's' + LB.tag(zeit); ev.push(d); return X; },
            lm: function (zeit, item, text, stufe, g, selbst, n) {
                for (var i = 0; i < (n || 1); i++) { X.e('lesemoment', zeit, { spiel: 'kran', stufe: stufe, art: 'x', item: item, ziel: text, selbst: !!selbst, versuche: selbst ? 1 : 2, hilfe: false, ms: 5000, g: g }); }
                return X;
            }
        };
        return X;
    }
    /* Die kleine Liste zum Nachzaehlen von Hand (Erwartung steht im Test unten) */
    function klein(jetzt) {
        var X = bau(jetzt), alt = X.zeit(-20, 16), t14 = X.zeit(-14, 23, 50), t13 = X.zeit(-13, 0, 10), t7 = X.zeit(-7, 23, 30),
            t6 = X.zeit(-6, 0, 30), t4 = X.zeit(-4, 15), t2 = X.zeit(-2, 15), t0 = X.zeit(0, 0, 1), i;
        /* frueher (vor beiden Wochen) */
        X.lm(alt, 'b-s', 's', 'buchstabe', ['s'], true, 4).lm(alt, 'b-t', 't', 'buchstabe', ['t'], true, 6)
            .lm(alt, 'w-lama', 'Lama', 'wort', ['l', 'a', 'm'], true, 5).lm(alt, 'w-oma', 'Oma', 'wort', ['o', 'm', 'a'], true, 6);
        X.lm(t14, 'b-e', 'e', 'buchstabe', ['e'], false, 3);                                  /* 23:50 am Tag vor der Vorwoche: zaehlt in keiner Woche */
        /* Vorwoche: 2 Spieltage, 5 Lesemomente (2 beim ersten Griff), 4 min Lesen, 1 min Spass */
        X.e('ansicht', t13, { name: 'jetpack', art: 'spass', ms: 60000 }).e('spass', t13, { spiel: 'jetpack', ms: 45000, punkte: 9 });
        X.e('ansicht', t7, { name: 'kran', art: 'lesen', ms: 240000 }).lm(t7, 'b-e', 'e', 'buchstabe', ['e'], false, 3).lm(t7, 'b-n', 'n', 'buchstabe', ['n'], true, 2)
            .e('runde', t7, { spiel: 'kran', art: 'lesen', n: 5, selbst: 2, ms: 200000, abbruch: false });
        /* diese Woche: 3 Spieltage, 12 Lesemomente (9 beim ersten Griff) */
        X.e('ansicht', t6, { name: 'kran', art: 'lesen', ms: 60000 }).lm(t6, 'b-r', 'r', 'buchstabe', ['r'], true, 2);                    /* 00:30 am ersten Tag der Woche */
        X.e('ansicht', t4, { name: 'hangar', art: 'sonst', ms: 20000 });                                                                  /* nur kurz offen: kein Spieltag */
        X.e('ansicht', t2, { name: 'kran', art: 'lesen', ms: 600000 }).e('ansicht', t2, { name: 'werkstatt', art: 'bauen', ms: 180000 })
            .lm(t2, 'b-e', 'e', 'buchstabe', ['e'], true).lm(t2, 'b-e', 'e', 'buchstabe', ['e'], false).lm(t2, 'b-r', 'r', 'buchstabe', ['r'], true, 2)
            .lm(t2, 'w-limo', 'Limo', 'wort', ['l', 'i', 'm', 'o'], false).lm(t2, 'b-n', 'n', 'buchstabe', ['n'], true)
            .e('runde', t2, { spiel: 'kran', art: 'lesen', n: 5, selbst: 4, ms: 300000, abbruch: false }).e('runde', t2, { spiel: 'schmiede', art: 'lesen', n: 1, selbst: 0, ms: 40000, abbruch: true })
            .e('hilfe', t2, { spiel: 'kran', stufe: 'wort', grund: 'wartezeit' });
        X.e('ansicht', t0, { name: 'kran', art: 'lesen', ms: 300000 }).e('ansicht', t0, { name: 'jetpack', art: 'spass', ms: 120000 })
            .lm(t0, 'b-s', 's', 'buchstabe', ['s'], true, 2).lm(t0, 'w-lama', 'Lama', 'wort', ['l', 'a', 'm'], true).lm(t0, 'w-limo', 'Limo', 'wort', ['l', 'i', 'm', 'o'], false)
            .e('runde', t0, { spiel: 'kran', art: 'lesen', n: 4, selbst: 3, ms: 280000, abbruch: false }).e('spass', t0, { spiel: 'jetpack', ms: 45000, punkte: 12 })
            .e('hilfe', t0, { spiel: 'kran', stufe: 'wort', grund: 'fehlgriffe' })
            .e('anleitung', t0, { spiel: 'kran', auto: true }).e('anleitung', t0, { spiel: 'kran', auto: true }).e('anleitung', t0, { spiel: 'kran', auto: false })
            .e('tandem', t0, { was: 'start', text: 'td1-lila' });
        for (i = 1; i <= 3; i++) { X.e('tandem', t0, { was: 'durchgang', text: 'td1-lila', nr: i, sek: 14 }); }
        X.e('tandem', t0, { was: 'fertig', text: 'td1-lila', sek: [14, 14, 14], akku: 1 });
        return X.ev;
    }
    /* Ein Fall fuer die Empfehlung: n Lesemomente diese Woche, davon k beim ersten Griff */
    function fall(jetzt, o) {
        var X = bau(jetzt), z1 = X.zeit(-1, 16), i;
        X.e('ansicht', z1, { name: 'kran', art: 'lesen', ms: 400000 });
        X.lm(z1, 'x-gut', 'gut', o.stufe || 'wort', [], true, o.selbst).lm(z1, 'x-fehl', 'fehl', o.stufe || 'wort', o.g || [], false, o.n - o.selbst);
        for (i = 0; i < (o.hilfen || 0); i++) { X.e('hilfe', z1, { spiel: 'kran', stufe: 'wort', grund: 'fehlgriffe' }); }
        for (i = 0; i < (o.auto || 0); i++) { X.e('anleitung', z1, { spiel: 'kran', auto: true }); }
        for (i = 0; i < (o.runden || 0); i++) { X.e('runde', z1, { spiel: 'kran', art: 'lesen', n: 5, selbst: 3, ms: 100000, abbruch: i < (o.abbruch || 0) }); }
        for (i = 0; i < (o.schnell || 0); i++) { X.e('versuch', z1, { spiel: 'kran', stufe: 'wort', ziel: 'a', wahl: 'b', ok: false, nr: 1, ms: 900, pos: 1, posOk: 2 }); }
        return X.ev;
    }
    function standMit(bekannt, fokus, stufe) { return { grapheme: { bekannt: bekannt, fokus: fokus || [] }, einstellungen: { lesestufe: stufe || 'auto' } }; }

    function alles() {
        var S = LB.stand, W = LB.woche, J = new Date(2026, 11, 22, 18, 0, 0).getTime(), alleZ = LB.inhalt.alleZeichen(), w, d, v, r, m, gedruckt = 0, blatt;
        S.einstellungen.sprache = false; S.grapheme.fokus = [];

        /* 1 Zahlen gegen die Handzaehlung (Stichtag Di 22.12.2026, 18 Uhr) */
        w = W.rechne(klein(J), standMit(alleZ), J); d = w.diese; v = w.vor;
        t('Zeitraum: 16.12. bis 22.12., davor 09.12. bis 15.12.', LB.tag(w.ab) === '2026-12-16' && LB.tag(w.bis) === '2026-12-22' && LB.tag(w.abVor) === '2026-12-09' && LB.tag(w.bisVor) === '2026-12-15', LB.tag(w.ab) + ' ' + LB.tag(w.bis) + ' ' + LB.tag(w.abVor) + ' ' + LB.tag(w.bisVor));
        t('Spieltage 3 (Vorwoche 2)', d.tage === 3 && v.tage === 2, d.tage + ' / ' + v.tage);
        t('Minuten Lesen 16 / Spaß 2 / Bauen 3 (Vorwoche 4 / 1 / 0)', d.msLesen === 960000 && d.msSpass === 120000 && d.msBauen === 180000 && v.msLesen === 240000 && v.msSpass === 60000 && v.msBauen === 0,
            [d.msLesen, d.msSpass, d.msBauen, v.msLesen, v.msSpass, v.msBauen].join(' '));
        t('Spielzeit gesamt 21,3 min (Vorwoche 5)', d.ms === 1280000 && v.ms === 300000, d.ms + ' / ' + v.ms);
        t('Lesemomente 12, davon 9 beim ersten Griff = 75 % (Vorwoche 5, 2 = 40 %)', d.lesemomente === 12 && d.selbst === 9 && Math.round(d.quote * 100) === 75 && v.lesemomente === 5 && v.selbst === 2 && Math.round(v.quote * 100) === 40,
            [d.lesemomente, d.selbst, v.lesemomente, v.selbst].join(' '));
        t('Lese-Runden 2 fertig + 1 abgebrochen, Spaß-Runden 1 (Vorwoche 1 + 0, 1)', d.rundenLesen === 2 && d.abbruch === 1 && d.rundenSpass === 1 && v.rundenLesen === 1 && v.abbruch === 0 && v.rundenSpass === 1);
        t('Hilfen 2, davon 1 nach langem Warten (Vorwoche 0)', d.hilfen === 2 && d.hilfeWarten === 1 && v.hilfen === 0, d.hilfen + ' ' + d.hilfeWarten);
        t('Anleitung: 2 von selbst, 1 mit dem Ohr-Knopf', d.anleitungAuto === 2 && d.anleitungHand === 1, d.anleitungAuto + ' ' + d.anleitungHand);
        t('Zu zweit: 1 fertige Sitzung (Vorwoche 0)', d.tandem === 1 && d.tandemStart === 1 && v.tandem === 0, d.tandem + ' ' + v.tandem);
        m = w.tage.map(function (x) { return x.wt + (x.gespielt ? Math.round(x.ms / 60000) : (x.ms ? 'k' : '-')); }).join(' ');
        t('Sieben Tage: Mi 1 min · Do – · Fr kurz offen · Sa – · So 13 min · Mo – · Di 7 min', m === 'Mi1 Do- Frk Sa- So13 Mo- Di7', m);
        t('Tageskästen: Stufen 1 0 0 0 3 0 2, der letzte ist heute', w.tage.map(function (x) { return x.stufe; }).join('') === '1000302' && w.tage[6].heute && !w.tage[5].heute, w.tage.map(function (x) { return x.stufe; }).join(''));
        t('Neu sicher: Zeichen s (t, a, m waren es schon), Wort Lama (Oma war es schon)', w.neuSicher.zeichen.join(',') === 's' && w.neuSicher.woerter.join(',') === 'Lama', w.neuSicher.zeichen.join(',') + ' / ' + w.neuSicher.woerter.join(','));
        m = w.schwer.zeichen.map(function (x) { return x.text + ' ' + x.selbst + '/' + x.n; }).join(', ');
        t('Am schwierigsten, Zeichen: e 1/8, l 6/8, o 6/8', m === 'e 1/8, l 6/8, o 6/8', m);
        m = w.schwer.woerter.map(function (x) { return x.text + ' ' + x.selbst + '/' + x.n; }).join(', ');
        t('Am schwierigsten, Wörter: Limo 0/2', m === 'Limo 0/2', m);
        m = w.spiele.map(function (x) { return x.id + ' ' + x.runden; }).join(', ');
        t('Am meisten gespielt: kran 2, jetpack 1, schmiede 1', m === 'kran 2, jetpack 1, schmiede 1', m);
        t('Empfehlung dazu: Fokus auf „e“', w.rat.id === 'fokus' && w.rat.fokus.join(',') === 'e' && /„e“/.test(w.rat.text) && /13 %/.test(w.rat.grund), w.rat.id + ' · ' + w.rat.text + ' ' + w.rat.grund);

        /* 2 jede Regel der Empfehlung */
        function regel(name, liste, stand, id, muster) {
            var x = W.rechne(liste, stand, J).rat;
            t('Regel ' + name + ' → ' + id + ': ' + x.text + ' ' + x.grund, x.id === id && (!muster || muster.test(x.text + ' ' + x.grund)), x.id);
            t('   ein Satz und ein Grund', /[.!]$/.test(x.text) && /[.!]$/.test(x.grund) && x.text.length < 140, x.text);
        }
        m = bau(J); m.lm(m.zeit(-9, 16), 'x', 'x', 'wort', [], true, 8).e('ansicht', m.zeit(-9, 16), { name: 'kran', art: 'lesen', ms: 300000 });
        regel('nicht gespielt', m.ev, standMit(alleZ), 'anstoss', /nicht gespielt \(in der Woche davor an 1 Tag\)/);
        regel('zu wenig Daten (5 Lesemomente)', fall(J, { n: 5, selbst: 1 }), standMit(alleZ), 'abwarten', /5 Lesemomenten/);
        regel('zu schwer bei Wörtern (8 von 20)', fall(J, { n: 20, selbst: 8, stufe: 'wort' }), standMit(alleZ), 'leichter', /nur Silben.*40 %/);
        regel('zu schwer bei Silben', fall(J, { n: 20, selbst: 8, stufe: 'silbe' }), standMit(alleZ), 'leichter', /nur Buchstaben/);
        regel('zu schwer bei Buchstaben (tiefer geht es nicht)', fall(J, { n: 20, selbst: 8, stufe: 'buchstabe' }), standMit(alleZ), 'zusammen', /leichtere Stufe gibt es nicht/);
        regel('zu schwer, Stufe steht schon auf „nur Silben“', fall(J, { n: 20, selbst: 8, stufe: 'wort' }), standMit(alleZ, [], 'silbe'), 'zusammen');
        regel('viele Hilfen (5 bei 20)', fall(J, { n: 20, selbst: 15, hilfen: 5 }), standMit(alleZ), 'zusammen', /5-mal die Lösung/);
        regel('Anleitung oft wiederholt (7 bei 20)', fall(J, { n: 20, selbst: 15, auto: 7 }), standMit(alleZ), 'zusammen', /7-mal von selbst/);
        regel('schnelle Fehlgriffe (8 von 8 unter 1,5 s)', fall(J, { n: 20, selbst: 15, schnell: 8 }), standMit(alleZ), 'zusammen', /Raten/);
        regel('viele Abbrüche (2 von 4 Runden)', fall(J, { n: 20, selbst: 15, runden: 4, abbruch: 2 }), standMit(alleZ), 'zusammen', /2 von 4 Lese-Runden/);
        regel('ein schwieriges Zeichen (b: 0 von 5)', fall(J, { n: 20, selbst: 15, g: ['b'] }), standMit(alleZ), 'fokus', /Fokus auf „b“/);
        regel('dasselbe, b ist schon Fokus', fall(J, { n: 20, selbst: 15, g: ['b'] }), standMit(alleZ, ['b']), 'nichts', /75 %/);
        regel('zu leicht (24 von 24), nur m a l o i freigegeben', fall(J, { n: 24, selbst: 24 }), standMit(['m', 'a', 'l', 'o', 'i']), 'mehr', /Mehr Buchstaben freigeben.*„.+“ \(\+\d+ W/);
        regel('zu leicht, aber alle Buchstaben sind frei', fall(J, { n: 24, selbst: 24 }), standMit(alleZ), 'nichts', /alle Buchstaben/);
        regel('passt (16 von 20)', fall(J, { n: 20, selbst: 16 }), standMit(alleZ), 'nichts', /80 %.*1 Spieltag /);

        /* 3 Seite mit dem erfundenen Jahr */
        return reiter().then(function () {
            var box = LB.q('.el-inhalt .wo', B()), text = box ? box.textContent : '';
            t('Reiter „Woche“ ist da und gewählt', !!LB.q('.el-reiter button.an[data-reiter="woche"]', B()) && !!box);
            t('Reiter „Nutzung“ ist auch da (fehlte bis 0.5.0 in den Seiten)', !!window.NUTZUNG && !!LB.q('.el-reiter button[data-reiter="nutzung"]', B()));
            return LB.speicher.ereignisse().then(function (ev) {
                t('Erfundenes Jahr geladen: ' + ev.length + ' Ereignisse', ev.length > 1000);
                t('Seite: 7 Tageskästen, 4 Kacheln, Tabelle mit 6 Zeilen, eine Empfehlung', LB.qa('.wo-tag', box).length === 7 && LB.qa('.wo-kacheln .st-kachel', box).length === 4 && LB.qa('.wo-tab tr', box).length === 7 && LB.qa('.wo-rat', box).length === 1,
                    [LB.qa('.wo-tag', box).length, LB.qa('.wo-kacheln .st-kachel', box).length, LB.qa('.wo-tab tr', box).length].join(' '));
                t('Empfehlung aus dem erfundenen Jahr: ' + LB.q('.wo-rat', box).textContent.replace('Nächster Schritt: ', ''), LB.q('.wo-rat-text', box).textContent.length > 10 && LB.q('.wo-rat-grund', box).textContent.length > 10);
                t('Keine kaputten Zahlen im Text (NaN, undefined, null)', !/NaN|undefined|null|Infinity/.test(text), (text.match(/.{20}(NaN|undefined|null|Infinity).{10}/) || [])[0]);
                r = W.rechne(ev, S);
                t('Zahlen des Jahres: ' + r.diese.tage + ' Spieltage, ' + r.diese.lesemomente + ' Lesemomente, ' + Math.round(r.diese.quote * 100) + ' % (Vorwoche ' + r.vor.tage + ', ' + r.vor.lesemomente + '); neu sicher ' +
                    r.neuSicher.zeichen.length + ' Zeichen / ' + r.neuSicher.woerter.length + ' Wörter; schwierig ' + r.schwer.zeichen.length + ' / ' + r.schwer.woerter.length,
                    r.diese.tage >= 1 && r.diese.lesemomente > 0 && r.schwer.zeichen.length === 3 && r.schwer.woerter.length >= 3);
                m = LB.qa('.wo *', B()).filter(function (el) { return ['reiter', 'fertig', 'z', 'fokus', 'alle', 'keine', 'probe', 'zeit', 'fokusvorschlag', 'bericht', 'kopie', 'export', 'loesch', 'set', 'name', 'import'].some(function (k) { return el.dataset[k] !== undefined; }); });
                t('Keine data-Namen, auf die eltern.js hört', !m.length, m.length);
                m = LB.q('.el-inhalt', B());
                t('Passt in die Breite (nichts ragt heraus)', box.scrollWidth <= m.clientWidth, box.scrollWidth + ' > ' + m.clientWidth);

                /* 4 Drucken */
                window.print = function () { gedruckt += 1; };
                klick(LB.q('.wo-drucken', box));
                blatt = document.getElementById('wo-druck');
                t('Drucken: ruft den Druckdialog und baut den Druck-Behälter direkt in der Seite', gedruckt === 1 && !!blatt && blatt.parentNode === document.body && document.documentElement.classList.contains('wo-druckt'));
                t('Druckblatt: 7 Tage, Kacheln, Tabelle, Empfehlung – und kein Knopf', !!blatt && LB.qa('.wo-tag', blatt).length === 7 && LB.qa('.st-kachel', blatt).length === 4 && LB.qa('.wo-tab tr', blatt).length === 7 &&
                    !!LB.q('.wo-rat', blatt) && !LB.q('button', blatt) && /gedruckt am \d\d\.\d\d\.\d{4}/.test(blatt.textContent));
                t('Druckblatt: auf dem Bildschirm unsichtbar', getComputedStyle(blatt).display === 'none');
                window.dispatchEvent(new Event('afterprint')); document.dispatchEvent(new Event('pointerdown'));
                t('Druckblatt: auf eine Seite verkleinert (' + blatt.dataset.zoom + ') und bleibt nach dem Drucken stehen', +blatt.dataset.zoom <= 1 && +blatt.dataset.zoom >= 0.4 && document.getElementById('wo-druck') === blatt);
                return LB.speicher.ereignisse();
            });
        }).then(function (ev) {
            m = ev.filter(function (e) { return e.typ === 'woche'; }).map(function (e) { return e.was; }).join(',');
            /* angesehen zweimal: einmal beim Start der Seite (schirm=eltern&id=woche), einmal durch den Test */
            t('Ereignisse woche: angesehen, gedruckt (ohne Inhalt, nur die Art der Empfehlung)', /^(angesehen,)+gedruckt$/.test(m) &&
                ev.filter(function (e) { return e.typ === 'woche'; }).every(function (e) { return e.rat === 'fokus' && e.text === undefined && e.grund === undefined; }),
                m + ' · Felder: ' + Object.keys(ev.filter(function (e) { return e.typ === 'woche'; })[0] || {}).join(','));
            /* 5 Knopf „Diesen Fokus jetzt setzen“ */
            nur(klein(LB.jetzt()));
            return reiter();
        }).then(function () {
            var k = LB.q('.wo-fokus', B());
            t('Kleine Liste im Reiter: Empfehlung Fokus mit Knopf', !!k && LB.q('.wo-rat', B()).dataset.woRat === 'fokus', LB.q('.wo-rat', B()).dataset.woRat);
            t('Kleine Liste im Reiter: 3 Spieltage, 12 Lesemomente, 75 %', /3 von 7/.test(LB.q('.wo-kacheln', B()).textContent) && /75 %/.test(LB.q('.wo-kacheln', B()).textContent), LB.q('.wo-kacheln', B()).textContent);
            klick(k);
            return warte(60);
        }).then(function () {
            t('Knopf setzt den Fokus (e) und die Seite rechnet neu', S.grapheme.fokus.join(',') === 'e' && LB.q('.wo-rat', B()).dataset.woRat === 'nichts' && !LB.q('.wo-fokus', B()), S.grapheme.fokus.join(',') + ' / ' + LB.q('.wo-rat', B()).dataset.woRat);
            S.grapheme.fokus = [];
            nur([]);
            return reiter();
        }).then(function () {
            t('Ohne Ereignisse: Seite steht, Empfehlung „einmal zusammen spielen“', LB.q('.wo-rat', B()).dataset.woRat === 'anstoss' && LB.qa('.wo-tag.wo-s0', B()).length === 7 && !/NaN|undefined/.test(LB.q('.wo', B()).textContent));
            echt();
            t('Keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
            LB.testlog(fehler ? 'FEHLER: ' + fehler : 'ALLES GRÜN', !fehler);
        }).catch(function (x) { echt(); t('Durchlauf abgebrochen', false, x.message + ' ' + String(x.stack || '').split('\n')[1]); });
    }

    var SZENEN = {
        seite: function () { return reiter(); },
        klein: function () { nur(klein(LB.jetzt())); return reiter(); },
        leer: function () { nur([]); return reiter(); },
        druck: function () {
            window.print = function () { /* Blatt bleibt stehen */ };
            return reiter().then(function () {
                klick(LB.q('.wo-drucken', B()));
                if (p.get('schau')) {
                    var s = document.createElement('style');
                    s.textContent = '#wo-druck { display: block !important; position: fixed; inset: 0; z-index: 90; overflow: auto; padding: 10mm; background: #fff; }';
                    document.head.appendChild(s);
                }
            });
        }
    };

    function start() {
        if (!LB.stand || !LB.app.aktuell()) { return setTimeout(start, 50); }
        if (!szene) { try { alles(); } catch (x) { t('Durchlauf abgebrochen', false, x.message + ' ' + String(x.stack || '').split('\n')[1]); } return; }
        if (!SZENEN[szene]) { return LB.testlog('Szene unbekannt: ' + szene, false); }
        Promise.resolve(SZENEN[szene]()).catch(function (x) { LB.testlog(x.message, false); });
    }
    window.addEventListener('load', function () { setTimeout(start, 200); });
})();
