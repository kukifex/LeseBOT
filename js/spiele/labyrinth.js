/* Lese-Spiel "Schilder-Labyrinth": Der eigene Roboter steht an einer Kreuzung im Nebel. Pikos Zettel zeigt, was gesucht wird.
   Drei oder vier Tore fuehren weiter, jedes mit einem Schild. Tor antippen: der Roboter laeuft hin, das Tor geht auf.
   Richtiges Tor = Fund. Falsches Tor = lustige Sackgasse (schlafender Bot, Dusche, Krakels Gekritzel), der Roboter laeuft
   zurueck, das Tor bleibt zu. Stoff aus LB.lernen.aufgabe (Buchstaben, Silben, Woerter in beide Richtungen).
   Vertrag: README.md, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;

    /* Was zu tun ist – nie die Loesung */
    var ANSAGE = {
        'bild-wort': 'Was zeigt der Zettel? Tippe auf das Tor mit dem passenden Schild.',
        'wort-bild': 'Schau auf den Zettel. Tippe auf das Tor mit dem passenden Bild.',
        'satz-bild': 'Was steht auf dem Zettel? Tippe auf das Tor mit dem passenden Bild.',
        silbe: 'Finde die gleiche Silbe. Tippe auf das Tor mit dem passenden Schild.',
        'gross-klein': 'Finde den gleichen Buchstaben. Tippe auf das Tor mit dem passenden Schild.',
        'klein-gross': 'Finde den gleichen Buchstaben. Tippe auf das Tor mit dem passenden Schild.'
    };

    /* Sackgassen: a = grosses Bild, b = kleines Bild dazu, t = Pikos Satz, z = Funken */
    var KRITZEL = '<svg class="lb-kritzel" viewBox="0 0 100 44" aria-hidden="true"><path d="M4,30 Q12,2 22,28 T40,24 T58,26 T76,18 T96,8"/><path d="M10,40 Q30,30 52,40 T92,34"/></svg>';
    var SACK = [
        { art: 'schlaf', a: '🤖', b: '💤', t: 'Pssst! Hier schläft ein Bot.', z: ['💤'] },
        { art: 'dusche', a: '🚿', b: '💦', t: 'Platsch! Eine kalte Dusche!', z: ['💧', '💦'] },
        { art: 'krakel', a: '', b: KRITZEL, t: 'Krakel war hier! Nur Gekritzel.', z: ['🌀', '✏️'] },
        { art: 'fleder', a: '🦇', b: '🦇', t: 'Huch! Fledermäuse!', z: ['🦇'] },
        { art: 'netz', a: '🕸️', b: '🕷️', t: 'Nur Spinnweben!', z: ['🕸️'] }
    ];

    LB.spiele.reg({
        id: 'labyrinth', art: 'lesen', n: 'Schilder-Labyrinth', bild: '🧭', ab: 4,
        bereit: function () { return !!LB.lernen.stufe('labyrinth'); },
        start: function (B) {
            if (!LB.lernen.stufe('labyrinth')) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var S = LB.stand, benutzt = {}, a = null, zu = false, fund = '🔩', sackNr = LB.ganz(SACK.length), bei = null;

            function zeigeTipp() {
                if (!a) { return; }
                LB.qa('.lb-tor', tore).forEach(function (x, i) { if (a.optionen[i].ok && !x.disabled) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, ein Tor leuchtet!', { dauer: 2200 });
            }
            var R = LB.runde.neu(B, { spiel: 'labyrinth', neu: neu, hilfe: zeigeTipp, intro: 'Krakel hat alles im Nebel-Labyrinth versteckt! Finde das passende Tor.' });
            R.mitte.innerHTML = '<div class="lb-zettel"><span class="lb-piko">' + (LB.figur ? LB.figur.piko() : '') + '</span>' +
                '<div class="lb-zinhalt"></div><button class="rund laut" hidden aria-label="Anhören">🔊</button></div>';
            R.feld.innerHTML = '<div class="lb-szene lb-t0"><div class="lb-decke"><div class="lb-zacken"></div><i></i><i></i></div><div class="lb-tore"></div>' +
                '<div class="lb-platz"><div class="lb-kreis"></div></div><div class="lb-nebel"></div>' +
                '<div class="lb-glut"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
                '<div class="lb-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div><div class="lb-blende"></div></div>';
            var szene = LB.q('.lb-szene', B), tore = LB.q('.lb-tore', B), rob = LB.q('.lb-rob', B);
            var zinhalt = LB.q('.lb-zinhalt', B), laut = LB.q('.laut', B);

            function pose(klasse) { if (rob.firstChild) { rob.firstChild.setAttribute('class', 'rb ' + klasse); } }

            /* Schrift auf den Schildern: so gross wie moeglich, das laengste Wort muss ganz auf sein Schild passen (nie unter 28 px) */
            function passeSchrift() {
                var f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                var g = Math.round(58 * f), w = LB.qa('.lb-wort', tore);
                function zuBreit() { return w.some(function (x) { return x.scrollWidth > x.clientWidth + 1; }); }
                tore.style.setProperty('--lbs', g + 'px');
                while (g > 28 && zuBreit()) { g -= 2; tore.style.setProperty('--lbs', g + 'px'); }
            }
            /* Der Roboter laeuft vor ein Tor (tiefer im Gang = kleiner) oder zurueck zur Kreuzung */
            function geh(t, groesse) {
                bei = { t: t, g: groesse };
                var s = szene.getBoundingClientRect(), r = LB.q('.lb-bogen', t).getBoundingClientRect();
                var x = r.left - s.left + r.width * 0.3, y = r.bottom - s.top - 8;      /* steht IM Tor: verdeckt kein Schild darunter */
                var hx = rob.offsetLeft + rob.offsetWidth / 2, hy = rob.offsetTop + rob.offsetHeight;
                rob.style.transform = 'translate(' + Math.round(x - hx) + 'px,' + Math.round(y - hy) + 'px) scale(' + (groesse || 0.8) + ')';
            }
            function heim(sofort) {
                if (sofort) { rob.classList.add('sofort'); }
                bei = null; rob.classList.remove('weg'); rob.style.transform = '';
                if (sofort) { void rob.offsetWidth; rob.classList.remove('sofort'); }
            }

            function neu() {
                a = LB.lernen.aufgabe('labyrinth', benutzt);
                if (!a) { return R.ende(); }
                benutzt[a.item] = 1; zu = false;
                var wort = LB.inhalt.WOERTER.filter(function (w) { return w.id === a.item; })[0];
                fund = wort ? wort.bild : '🔩';
                zinhalt.className = 'lb-zinhalt ' + (a.zettel.bild ? 'bild' : 'text lesetext') + (a.stufe === 'satz' ? ' satz' : '');
                zinhalt.textContent = a.zettel.bild || a.zettel.text;
                laut.hidden = !a.zettel.sprich;
                tore.innerHTML = a.optionen.map(function (o, i) {
                    return '<button class="lb-tor" data-i="' + i + '"><span class="lb-schild lesetafel">' +
                        (o.bild ? '<span class="lb-bildz' + (a.stufe === 'satz' ? ' satz' : '') + '">' + LB.esc(o.bild) + '</span>' : '<span class="lb-wort lesetext">' + LB.esc(o.text) + '</span>') +
                        '</span><span class="lb-bogen"><span class="lb-innen"><span class="lb-fund"></span></span><span class="lb-fluegel"><i></i></span></span></button>';
                }).join('');
                passeSchrift();
                /* jeder Lesemoment ist ein Stueck tiefer im Labyrinth: andere Farbe, Nebel zieht kurz durch */
                szene.className = 'lb-szene lb-t' + (R.nr % 4);
                if (R.nr > 0) { void szene.offsetWidth; szene.classList.add('wechsel'); }
                heim(true); pose('rb-idle');
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE[a.art]);
            }

            function waehle(t, i) {
                zu = true;
                LB.ton.spiel('ziel'); geh(t);
                R.spaeter(function () {
                    var inhalt = LB.q('.lb-fund', t), s, hilfe;
                    LB.ton.spiel('einrasten');
                    if (R.versuch(a, i)) {
                        inhalt.textContent = fund;
                        t.classList.remove('tipp'); t.classList.add('offen', 'richtig');
                        pose('rb-jubel'); LB.ton.spiel('stern');
                        R.geschafft(a, LB.q('.lb-bogen', t), { zeichen: [fund, '✨', '⭐'], pause: 1900 });
                        /* weiter in den Gang hinein */
                        R.spaeter(function () { pose('rb-idle'); geh(t, 0.5); rob.classList.add('weg'); }, 1250);
                        return;
                    }
                    sackNr = (sackNr + 1) % SACK.length; s = SACK[sackNr];
                    inhalt.innerHTML = '<span class="lb-sg-a">' + (s.art === 'krakel' && LB.figur ? LB.figur.krakel() : s.a) + '</span><span class="lb-sg-b">' + s.b + '</span>';
                    t.classList.add('offen', 'sack', 'sg-' + s.art);
                    hilfe = R.fehl(a, null, LB.figur ? LB.figur.text(s.t) : s.t);
                    LB.fx.funkenAn(LB.q('.lb-bogen', t), s.z, 8); LB.fx.ruettel(LB.q('.lb-schild', t));
                    R.spaeter(function () { heim(); LB.ton.spiel('klick'); }, 1500);
                    R.spaeter(function () {
                        t.classList.remove('offen', 'tipp'); t.classList.add('zu'); t.disabled = true;
                        zu = false;
                        if (hilfe) { zeigeTipp(); }
                    }, 2400);
                }, 650);
            }

            R.feld.addEventListener('click', function (e) {
                var t = e.target.closest('.lb-tor');
                if (!t || R.tot() || zu || t.disabled || !a) { return; }
                waehle(t, parseInt(t.dataset.i, 10));
            });
            laut.addEventListener('click', function () { if (a) { LB.ton.sprich(a.zettel.sprich); } });
            function dreh() {
                if (R.tot() || !a) { return; }
                passeSchrift();
                if (bei) { rob.classList.add('sofort'); geh(bei.t, bei.g); void rob.offsetWidth; rob.classList.remove('sofort'); }
            }
            window.addEventListener('resize', dreh);
            R.start();
            return function () { window.removeEventListener('resize', dreh); R.aufraeumen(); };
        }
    });
})();
