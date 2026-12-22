/* Lese-Spiel "Frachtkran": Der Zettel zeigt, was gebraucht wird. Kiste antippen (Kran faehrt hin), dann "Greifen".
   Nur wer die Schilder liest, findet die richtige Kiste schnell. Falsche Kiste = harmlose Panne, die Zeit kostet.
   Muster fuer ein Lese-Spiel mit dem Rahmen LB.runde (siehe README, "Game contract"). */
(function () {
    'use strict';
    var LB = window.LB;

    LB.spiele.reg({
        id: 'kran', art: 'lesen', n: 'Frachtkran', bild: '🏗️',
        bereit: function () { return !!LB.lernen.stufe('kran'); },
        start: function (B) {
            if (!LB.lernen.stufe('kran')) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, ziel = -1, zu = false;
            var ANSAGE = {
                'bild-wort': 'Welche Kiste passt zum Bild? Tippe sie an und drück auf Greifen.',
                'wort-bild': 'Lies den Zettel. Tippe die passende Kiste an und drück auf Greifen.',
                silbe: 'Finde die gleiche Silbe. Tippe die Kiste an und drück auf Greifen.',
                'gross-klein': 'Finde den gleichen Buchstaben. Tippe die Kiste an und drück auf Greifen.',
                'klein-gross': 'Finde den gleichen Buchstaben. Tippe die Kiste an und drück auf Greifen.'
            };
            function zeigeTipp() {
                LB.qa('.kr-kiste', kisten).forEach(function (x, i) { if (a.optionen[i].ok) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, die leuchtet!', { dauer: 2200 });
            }
            var R = LB.runde.neu(B, { spiel: 'kran', neu: neu, hilfe: zeigeTipp, intro: 'Krakel hat alle Kisten vertauscht! Hol die richtige Kiste.' });
            R.mitte.innerHTML = '<div class="kr-zettel"><div class="kr-zinhalt"></div><button class="rund laut" hidden aria-label="Anhören">🔊</button></div>';
            R.feld.innerHTML = '<div class="kr-halle"><div class="kr-schiene"></div><div class="kr-wagen"><div class="kr-seil"><div class="kr-greifer"></div></div></div>' +
                '<div class="kr-kisten"></div><div class="kr-boden"></div></div>' +
                '<div class="kr-unten"><button class="knopf los greif"><span class="ic">🦾</span><span class="wort">Greifen</span></button></div>';
            var halle = LB.q('.kr-halle', B), wagen = LB.q('.kr-wagen', B), seil = LB.q('.kr-seil', B), kisten = LB.q('.kr-kisten', B);
            var zinhalt = LB.q('.kr-zinhalt', B), laut = LB.q('.laut', B);

            function neu() {
                a = LB.lernen.aufgabe('kran', benutzt);
                if (!a) { return R.ende(); }
                benutzt[a.item] = 1; ziel = -1; zu = false;
                zinhalt.className = 'kr-zinhalt ' + (a.zettel.bild ? 'bild' : 'text');
                zinhalt.textContent = a.zettel.bild || a.zettel.text;
                laut.hidden = !a.zettel.sprich;
                var maxLen = 1;
                a.optionen.forEach(function (o) { if (!o.bild && o.text.length > maxLen) { maxLen = o.text.length; } });
                kisten.innerHTML = a.optionen.map(function (o, i) {
                    return '<button class="kr-kiste" data-i="' + i + '"><span class="deckel"></span><span class="schild ' + (o.bild ? 'bild' : 'text') + '">' +
                        LB.esc(o.bild || o.text) + '</span></button>';
                }).join('');
                /* Schrift so gross wie moeglich, aber das laengste Wort muss auf das Schild passen */
                var breite = (kisten.clientWidth / a.optionen.length) - 30;
                kisten.style.setProperty('--schild', Math.max(20, Math.min(60, Math.floor(breite / (maxLen * 0.62)))) + 'px');
                wagen.style.left = '50%'; seil.style.height = '';
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE[a.art]);
            }
            function peile(i) {
                var k = kisten.children[i]; if (!k || k.classList.contains('leer')) { return; }
                ziel = i;
                LB.qa('.kr-kiste', kisten).forEach(function (x) { x.classList.toggle('ziel', x === k); });
                var r = k.getBoundingClientRect(), h = halle.getBoundingClientRect();
                wagen.style.left = (r.left + r.width / 2 - h.left) + 'px';
                LB.ton.spiel('ziel');
            }
            function greife() {
                if (zu) { return; }
                if (ziel < 0) { LB.fx.sag('Tippe erst auf eine Kiste.'); LB.fx.ruettel(kisten); return; }
                zu = true;
                var k = kisten.children[ziel], r = k.getBoundingClientRect(), h = halle.getBoundingClientRect();
                var tief = r.top - h.top - 34, hub = Math.max(60, tief - 30);
                LB.ton.spiel('greifer');
                seil.style.height = tief + 'px';
                R.spaeter(function () { k.classList.add('haengt'); k.style.transform = 'translateY(' + (-hub) + 'px)'; seil.style.height = (tief - hub) + 'px'; }, 420);
                R.spaeter(function () { werte(k); }, 900);
            }
            function werte(k) {
                k.classList.add('offen');
                if (R.versuch(a, ziel)) {
                    var wort = LB.inhalt.WOERTER.filter(function (w) { return w.id === a.item; })[0];
                    k.classList.add('richtig');
                    R.geschafft(a, k, { zeichen: wort ? [wort.bild, '✨', '⭐'] : null });
                    return;
                }
                var hilfe = R.fehl(a, k);
                R.spaeter(function () {
                    k.style.transform = ''; k.classList.remove('haengt', 'offen', 'ziel'); k.classList.add('leer'); k.disabled = true;
                    seil.style.height = ''; ziel = -1;
                    if (hilfe) { zeigeTipp(); }

                    zu = false;
                }, 2600);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('kr-kiste')) { if (!zu) { peile(parseInt(k.dataset.i, 10)); } return; }
                if (k.classList.contains('greif')) { greife(); }
            });
            laut.addEventListener('click', function () { if (a) { LB.ton.sprich(a.zettel.sprich); } });
            R.start();
            return R.aufraeumen;
        }
    });
})();
