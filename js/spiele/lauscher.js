/* Lese-Spiel "Lauscher" (Laut <-> Zeichen, ohne Bild): Pikos Funk sagt ein Wort (Stimme des Geraets), in der Mitte pulsiert ein
   grosser Lautsprecher – antippen sagt das Wort noch einmal. Das Kind tippt das Zeichen an, mit dem das Wort anfaengt.
   Sitzen sechs Zeichen, wird es etwas schwerer: fuenf Tasten, und ab und zu geht es um das ENDE des Wortes (das sagt die Ansage,
   der Streifen unter dem Lautsprecher zeigt es; Eintraege 'aus-n'). Gesprochen werden nur ganze Woerter, nie ein Buchstabenname.
   Stoff, Eintraege ('an-m') und Verwechsler kommen aus anlaut.js (LB.spiele.hol('anlaut').intern): ein Lernstand je Zeichen fuer beide Spiele.
   Angeboten wird das Spiel nur, wenn das Geraet eine deutsche Stimme hat. Rahmen: LB.runde (README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;
    var SICHER_AB = 6;                                  /* ab so vielen sicheren Zeichen: fuenf Tasten und ab und zu das Wortende */
    var INTRO = 'Krakel stört den Funk! Hör genau hin, was Piko sagt. Tippe an, womit das Wort anfängt.';
    var ANSAGE = {
        an: 'Hör genau hin. Womit fängt das Wort an? Tippe das Zeichen an.',
        aus: 'Aufgepasst, jetzt das Ende! Womit hört das Wort auf? Tippe das Zeichen an.'
    };
    var RAUSCHEN = ['Krrrk! Nur Rauschen!', 'Chrrr! Funkstille!', 'Pfffft! Krakel stört!', 'Knister! Das war es nicht!'];

    function stoff() { var s = LB.spiele.hol('anlaut'); return (s && s.intern) || null; }
    function bereit() { var I = stoff(); return !!I && I.bereit() && I.stimmeDa(); }      /* ohne deutsche Stimme (oder mit abgestellter Sprache) gibt es das Spiel nicht */
    function schwer() { var I = stoff(); return !!I && I.sichere() >= SICHER_AB; }
    function hinweis(B, bild, zeilen) {
        B.innerHTML = '<div class="hinweis"><div class="gross">' + bild + '</div>' + zeilen.map(function (z, i) { return '<p' + (i ? ' class="klein"' : '') + '>' + z + '</p>'; }).join('') +
            '<button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
        B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
    }

    LB.spiele.reg({
        id: 'lauscher', art: 'lesen', n: 'Lauscher', bild: '👂', ab: 1,
        intern: { SICHER_AB: SICHER_AB, ANSAGE: ANSAGE, schwer: schwer },
        bereit: bereit,
        start: function (B) {
            var I = stoff();
            if (!I || !I.bereit()) { hinweis(B, '🔤', ['Es sind noch zu wenige Buchstaben freigegeben.', 'Eltern: Zahnrad im Hangar → Buchstaben.']); return null; }
            if (!I.stimmeDa()) {
                hinweis(B, '🔇', LB.ton.hatStimme() ? ['Hier wird gesprochen – aber Piko ist stumm geschaltet.', 'Eltern: Zahnrad im Hangar → „Piko spricht“ einschalten.']
                    : ['Hier wird gesprochen – dem Tablet fehlt eine deutsche Stimme.', 'Eltern: im Tablet eine deutsche Stimme laden; die Auswahl steht im Zahnrad bei „Stimme“.']);
                return null;
            }
            var Z = { benutzt: {}, woerter: {}, zuletzt: '' }, a = null, zu = false, nr = 0, letzteAnsage = '', wartet = 0, i, s = '';
            var mitEnde = schwer(), tasten = mitEnde ? 5 : 4;
            var R = LB.runde.neu(B, { spiel: 'lauscher', neu: neu, hilfe: function () { zeigeHilfe(); }, intro: INTRO });
            for (i = 0; i < R.n; i++) { s += '<i class="ls-fach"></i>'; }
            R.mitte.innerHTML = '<div class="ls-laderaum" style="--n:' + R.n + '"><span class="ls-funk">📻</span>' + s + '</div>';
            R.feld.innerHTML = '<div class="ls-raum">' +
                '<div class="ls-seite ls-links"><div class="ls-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div>' +
                '<div class="ls-pegel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>' +
                '<div class="ls-mitte"><button class="ls-box" aria-label="Noch einmal hören"><i class="ls-ring r1"></i><i class="ls-ring r2"></i><i class="ls-ring r3"></i>' +
                '<span class="ls-schnee"></span><span class="ls-kappe">🔊</span></button>' +
                '<div class="ls-stelle" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>' +
                '<div class="ls-seite ls-rechts"><div class="ls-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div>' +
                '<div class="ls-stoer" aria-hidden="true"><i></i><i></i><i></i></div></div>' +
                '<div class="ls-wort lesetafel" hidden><span class="ls-bild"></span><span class="lesetext"></span></div></div>' +
                '<div class="ls-pult"><div class="ls-reihe"></div></div>';
            var wurzel = LB.q('.rd', B), raum = LB.q('.ls-raum', B), box = LB.q('.ls-box', B), kappe = LB.q('.ls-kappe', B), reihe = LB.q('.ls-reihe', B), krakel = LB.q('.ls-krakel', B);
            var wort = LB.q('.ls-wort', B), wortBild = LB.q('.ls-bild', B), wortText = LB.q('.ls-wort .lesetext', B), stelleEl = LB.qa('.ls-stelle i', B), faecher = LB.qa('.ls-fach', B);

            function neu() {
                var stelle = (mitEnde && nr % 3 === 2) ? 'aus' : 'an', text;        /* in der schwereren Runde jeder dritte Lesemoment: das Wortende */
                a = I.aufgabe('lauscher', Z, { stelle: stelle, tasten: tasten });
                if (!a && stelle === 'aus') { stelle = 'an'; a = I.aufgabe('lauscher', Z, { stelle: 'an', tasten: tasten }); }
                if (!a) { return R.ende(); }
                nr += 1; zu = false; text = ANSAGE[stelle];
                raum.classList.toggle('ende', stelle === 'aus'); raum.classList.remove('rauscht');
                box.classList.remove('da', 'spricht'); kappe.textContent = '🔊'; wort.hidden = true; wort.classList.remove('nur');
                stelleEl.forEach(function (x, k) { x.classList.toggle('an', stelle === 'aus' ? k === stelleEl.length - 1 : k === 0); });
                reihe.className = 'ls-reihe n' + a.optionen.length;
                reihe.innerHTML = a.optionen.map(function (o, k) {
                    return '<button class="ls-taste" data-i="' + k + '"><i class="ls-led"></i><span class="ls-schild lesetext">' + LB.esc(I.schild(o.text)) + '</span></button>';
                }).join('');
                a.start = LB.jetzt();
                R.aufgabe(a, text);
                /* Wechselt es zwischen Anfang und Ende, sagt Piko das sofort (zu Beginn der Runde sagt der Rahmen die Ansage). Danach kommt das Wort. */
                if (nr > 1 && text !== letzteAnsage) { LB.fx.sag(text, { dauer: 3000 }); }
                letzteAnsage = text;
                wortWennStill(nr === 1 ? 700 : 0);
            }
            /* Der Funk sagt das Wort (nur das Wort, ohne Sprechblase – dort stuende sonst sein erster Buchstabe). Beim ersten Mal beginnt die Zeitmessung. */
            function sagWort() {
                if (!a || R.tot()) { return; }
                wartet += 1;                                    /* ein geplantes "gleich kommt das Wort" ist damit erledigt */
                if (!a.gesagt) { a.gesagt = true; a.start = LB.jetzt(); }
                box.classList.remove('spricht'); void box.offsetWidth; box.classList.add('spricht');
                LB.ton.spiel('ziel'); LB.ton.sprich(a.zettel.wort);
            }
            /* Das Wort kommt, sobald Piko ausgeredet hat: keine Sprechblase mehr und die Stimme still, und das eine knappe Sekunde lang
               (Ansage des Rahmens, Satz der Geschichte, Panne, Hilfe – nichts davon wird abgeschnitten). Nur der juengste Auftrag gilt.
               Meldet das Geraet die Stimme faelschlich als "spricht noch", kommt das Wort drei Sekunden nach der letzten Sprechblase. */
            function wortWennStill(vorher) {
                var mein = a, meinNr = ++wartet, still = 0, leer = 0;
                function schau() {
                    R.spaeter(function () {
                        var redet = false, blase = !!LB.q('.fx-blase');
                        if (a !== mein || a.fertig || meinNr !== wartet) { return; }
                        try { redet = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { redet = false; }
                        leer = (zu || blase) ? 0 : leer + 1;
                        still = (zu || blase || redet) ? 0 : still + 1;
                        if (still >= 3 || leer >= 10) { sagWort(); return; }
                        schau();
                    }, 300);
                }
                if (vorher) { R.spaeter(schau, vorher); } else { schau(); }
            }
            /* Hilfe: die passende Taste leuchtet, Bild und Wort stehen da (das gesuchte Zeichen hervorgehoben). Tippen muss das Kind weiter selbst. */
            function zeigeHilfe() {
                var mein = a;
                if (!a || a.fertig || R.tot()) { return; }
                if (zu) { R.spaeter(function () { if (a === mein) { zeigeHilfe(); } }, 700); return; }
                LB.qa('.ls-taste', reihe).forEach(function (x, k) { if (a.optionen[k].ok) { x.classList.add('tipp'); } });
                wortBild.textContent = a.zettel.bild; wortText.innerHTML = I.wortHtml(a.zettel.wort, a.zielText, a.zettel.stelle); wort.classList.remove('nur'); wort.hidden = false;
                LB.fx.sag('Schau mal, das leuchtet!', { dauer: 2000 });
                wortWennStill(0);
            }
            function tippe(k) {
                var nummer = parseInt(k.dataset.i, 10);
                if (zu || !a || a.fertig || k.disabled) { return; }
                if (!a.gesagt) { sagWort(); return; }            /* erst hoeren, dann tippen: vor dem Wort zaehlt kein Griff */
                zu = true;
                LB.qa('.ls-taste', reihe).forEach(function (x) { x.classList.toggle('ziel', x === k); });
                LB.ton.spiel('ziel');
                R.spaeter(function () { werte(k, nummer); }, 450);
            }
            function werte(k, nummer) {
                var hilfe, mein = a;
                if (R.versuch(a, nummer)) {
                    a.fertig = true;
                    box.classList.remove('spricht'); box.classList.add('da'); kappe.textContent = a.zettel.bild;          /* jetzt zeigt der Lautsprecher, was es war */
                    k.classList.remove('tipp', 'ziel'); k.classList.add('gut'); LB.ton.spiel('stern');
                    if (wort.hidden) { wortBild.textContent = ''; wortText.innerHTML = '<b>' + LB.esc(I.schild(a.zielText)) + '</b>'; wort.classList.add('nur'); wort.hidden = false; }   /* nur das Zeichen, kein Wort */
                    LB.speicher.ereignis('lauscher', { was: 'wort', wort: a.zettel.wort, zeichen: a.zielText, stelle: a.zettel.stelle, versuche: a.versuche, hilfe: a.hilfe });
                    R.geschafft(a, box, { zeichen: [a.zettel.bild, '✨', '⭐'], pause: 2000 });
                    R.spaeter(function () { fliege(mein.zettel.bild); }, 900);
                    return;
                }
                raum.classList.add('rauscht'); krakel.classList.add('lacht'); LB.ton.spiel('puff');
                hilfe = R.fehl(a, box, LB.wahl(RAUSCHEN), ['⚡', '〰️', '💨']);
                R.spaeter(function () {
                    raum.classList.remove('rauscht'); krakel.classList.remove('lacht');
                    k.classList.remove('ziel'); k.classList.add('aus'); k.disabled = true; zu = false;
                    if (hilfe) { zeigeHilfe(); } else { wortWennStill(0); }        /* nach der Panne kommt das Wort von selbst noch einmal */
                }, 2400);
            }
            /* Das Bild fliegt aus dem Lautsprecher in das naechste freie Fach */
            function fliege(bild) {
                var fach = faecher[R.nr - 1], v, n, f;
                if (!fach) { return; }
                v = kappe.getBoundingClientRect(); n = fach.getBoundingClientRect();
                f = LB.el('span', { class: 'ls-flug', text: bild });
                f.style.left = (v.left + v.width / 2) + 'px'; f.style.top = (v.top + v.height / 2) + 'px';
                f.style.fontSize = getComputedStyle(kappe).fontSize;
                wurzel.appendChild(f); kappe.textContent = '🔊'; box.classList.remove('da'); void f.offsetWidth;
                f.style.transform = 'translate(-50%, -50%) translate(' + (n.left + n.width / 2 - v.left - v.width / 2) + 'px, ' + (n.top + n.height / 2 - v.top - v.height / 2) + 'px) scale(.4)';
                R.spaeter(function () { f.remove(); fach.textContent = bild; fach.classList.add('voll'); LB.ton.spiel('schraube'); }, 600);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('ls-taste')) { tippe(k); return; }
                if (k.classList.contains('ls-box') && a && !a.fertig && !zu) {
                    if (a.gesagt) { LB.speicher.ereignis('lauscher', { was: 'nochmal', item: a.item, wort: a.zettel.wort }); }
                    sagWort();
                }
            });
            /* Ohr-Knopf und Wiederholung nach Warten sagen die Ansage (Rahmen) – hier folgt danach noch einmal das Wort.
               R.sage steht nicht im Spielvertrag: fehlt es, bleibt es bei der Ansage allein. */
            if (typeof R.sage === 'function') {
                var ansage = R.sage;
                R.sage = function (auto) { ansage(auto); if (a && !a.fertig) { wortWennStill(0); } };
            }
            R.start();
            return R.aufraeumen;
        }
    });
})();
