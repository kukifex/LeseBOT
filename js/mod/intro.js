/* Eroeffnung: ein einziges Mal beim allerersten Start nach dem Einrichten, etwa 20 Sekunden, ein Tipp ueberspringt sie.
   Nachts im Hangar: Krakel schleicht herein, zieht den grossen Hebel, schnappt die Schraubenkiste und saust kichernd davon.
   Das Licht geht aus. Piko weckt den Roboter: "Krakel hat alle Schrauben geklaut! Hol sie zurück!" – dann der Hangar.
   Aufruf: app.js zeigt den Bildschirm 'intro' aus weiter(), solange LB.stand.gesehen.intro fehlt.
   Fuer Bilder und Tests: LB.app.zeige('intro', { test: true, id: '0' … '6' }) zeigt eine Phase als Standbild (ohne Uhr). */
(function () {
    'use strict';
    var LB = window.LB;
    if (LB.intro) { return; }           /* nie doppelt (dev.html?mit=… neben der Dateiliste) */
    var SATZ = 'Krakel hat alle Schrauben geklaut! Hol sie zurück!';
    /* Phasen: Zeitpunkt in ms, Klasse ph<n> kommt dazu (alle frueheren bleiben) */
    var PLAN = [
        [1200, 1],      /* Krakel schleicht herein, bis zum Hebel */
        [5200, 2],      /* zieht den Hebel: die Lampen flackern */
        [6600, 3],      /* laeuft zur Schraubenkiste und packt sie */
        [9000, 4],      /* saust kichernd davon */
        [10400, 5],     /* das Licht geht aus */
        [12000, 6]      /* Piko kommt und weckt den Roboter */
    ];
    var ENDE = 20000;

    function ton(name) { LB.ton.spiel(name); }

    LB.app.registriere('intro', function (B, daten) {
        var S = LB.stand, uhren = [], start = LB.jetzt(), fertig = false, standbild = !!(daten && daten.test && daten.id != null && daten.id !== '');
        var schrauben = '', i;
        for (i = 0; i < 7; i++) { schrauben += '<span>🔩</span>'; }
        if (!standbild) { S.gesehen.intro = 1; LB.speicher.sichern(); }        /* gleich merken: ein Absturz zeigt sie nicht noch einmal */
        B.innerHTML = '<div class="intro' + (standbild ? ' in-still' : '') + '">' +
            '<div class="in-wand"></div><div class="in-fenster"><span>🌙</span></div>' +
            '<div class="in-lampe in-l1"></div><div class="in-lampe in-l2"></div><div class="in-lampe in-l3"></div>' +
            '<div class="in-boden"></div>' +
            '<div class="in-hebel"><b></b><i></i></div>' +
            '<div class="in-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-schlaf' }) + '<div class="hg-zzz"><span>z</span><span>z</span><span>z</span></div></div>' +
            '<div class="in-kiste"><div class="in-schrauben">' + schrauben + '</div><div class="in-kasten"></div></div>' +
            '<div class="in-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div><div class="in-hihi">Hihihi!</div>' +
            '<div class="in-dunkel"></div>' +
            '<div class="in-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div>' +
            '<div class="in-weiter"><span>▶▶</span></div></div>';
        var wurzel = LB.q('.intro', B);

        function spaeter(fn, ms) { uhren.push(setTimeout(fn, ms)); }
        function phase(n) {
            var k;
            for (k = 1; k <= n; k++) { wurzel.classList.add('ph' + k); }
            wurzel.dataset.ph = String(n);
            if (n >= 6) { LB.q('.in-rob svg', B).setAttribute('class', 'rb rb-jubel'); }
        }
        function klang(n) {
            if (n === 1) { ton('klick'); spaeter(function () { ton('klick'); }, 700); spaeter(function () { ton('klick'); }, 1400); spaeter(function () { ton('klick'); }, 2100); }
            if (n === 2) { ton('greifer'); spaeter(function () { ton('panne'); }, 350); }
            if (n === 3) { spaeter(function () { ton('schraube'); }, 1300); spaeter(function () { ton('schraube'); }, 1500); spaeter(function () { ton('einrasten'); }, 1750); }
            if (n === 4) { ton('turbo'); spaeter(function () { ton('stern'); }, 150); spaeter(function () { ton('stern'); }, 420); spaeter(function () { ton('stern'); }, 690); }
            if (n === 5) { ton('puff'); }
            if (n === 6) { ton('zelle'); spaeter(function () { LB.fx.sag(SATZ, { dauer: 6200 }); }, 1400); spaeter(function () { ton('akku'); }, 1400); }
        }
        function ende(uebersprungen) {
            if (fertig) { return; }
            fertig = true; uhren.forEach(clearTimeout);
            LB.speicher.ereignis('intro', { ms: LB.jetzt() - start, uebersprungen: !!uebersprungen, phase: parseInt(wurzel.dataset.ph || '0', 10) });
            LB.app.weiter();
        }

        if (standbild) { phase(parseInt(daten.id, 10) || 0); if (parseInt(daten.id, 10) >= 6) { LB.fx.sag(SATZ, { dauer: 60000, sprich: false }); } return null; }

        PLAN.forEach(function (p) { spaeter(function () { phase(p[1]); klang(p[1]); }, p[0]); });
        spaeter(function () { ende(false); }, ENDE);
        /* ein Tipp ueberspringt (die erste halbe Sekunde zaehlt nicht: der Tipp, der hierher gefuehrt hat) */
        B.addEventListener('click', function () { if (LB.jetzt() - start > 500) { ton('klick'); ende(true); } });
        return function () { fertig = true; uhren.forEach(clearTimeout); };
    });

    LB.intro = { SATZ: SATZ, PLAN: PLAN, ENDE: ENDE };
})();
