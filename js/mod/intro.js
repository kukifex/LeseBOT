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

    /* ---------- Wer ist Krakel? Ein einziges Mal, nach der Eroeffnung und vor dem ersten Spiel (auch bei alten Spielstaenden) ----------
       Beim ersten echten Spielen war unklar, wer oder was "Krakel" ist. Drei kurze Bilder: Krakel, was Krakel anstellt, Piko.
       Antippen von Krakel kichert; "Weiter" fuehrt zum naechsten Bild. */
    var WER = [
        { t: 'Das ist Krakel! Krakel ist ein frecher kleiner Roboter.', b: 'Krakel' },
        { t: 'Krakel macht überall Unsinn. Krakel versteckt Schrauben und bringt alles durcheinander!', b: 'Krakel' },
        { t: 'Und ich bin Piko! Ich helfe dir. Zusammen räumen wir auf!', b: 'Piko' }
    ];
    LB.app.registriere('krakel', function (B, daten) {
        LB.stand.gesehen.krakel = 1; LB.speicher.sichern();
        return vorstellung(B, daten, WER, 'Krakel', { was: 'krakel' });
    });
    /* Ein neues Kapitel (kampagne.js, KAPITEL[nr].bilder): dieselben drei Bilder, der Gauner dieses Kapitels */
    LB.app.registriere('kapitel', function (B, daten) {
        var KP = LB.kampagne.KAPITEL, nr = LB.klemm(parseInt(daten && daten.nr, 10) || 1, 1, KP.length - 1), k = LB.kampagne.stand();
        k.kapitel = Math.max(k.kapitel || 0, nr); LB.speicher.sichern();
        return vorstellung(B, daten, KP[nr].bilder, KP[nr].gauner, { was: 'kapitel', nr: nr });
    });
    function vorstellung(B, daten, WER, gauner, ereignis) {
        var nr = 0, uhren = [], start = LB.jetzt(), kicher = 0;
        B.innerHTML = '<div class="werk-wer"><div class="ww-strahl"></div><div class="ww-boden"></div>' +
            '<button class="ww-krakel" aria-label="Anstupsen"><span class="ww-fig"></span><b class="ww-name"></b><i class="ww-hihi">Hihihi!</i></button>' +
            '<div class="ww-teile"><span>🔩</span><span>🔩</span><span>📦</span><span>🔩</span></div>' +
            '<div class="ww-piko"><span class="ww-fig">' + (LB.figur ? LB.figur.piko() : '🤖') + '</span><b class="ww-name">Piko</b></div>' +
            '<p class="ww-text"></p><button class="knopf los ww-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>';
        var w = LB.q('.werk-wer', B), text = LB.q('.ww-text', B), kr = LB.q('.ww-krakel', B);
        function zeig() {
            var wer = WER[nr].b === 'Piko' ? gauner : WER[nr].b;
            w.className = 'werk-wer ww' + nr; text.textContent = WER[nr].t;
            LB.q('.ww-fig', kr).innerHTML = LB.figur.krakel(wer === gauner ? 'kr-frech' : 'kr-freund', wer); LB.q('.ww-name', kr).textContent = wer;
            LB.ton.spiel(['puff', 'schraube', 'zelle'][nr]);
            uhren.push(setTimeout(function () { LB.ton.sprich(WER[nr].t); }, 350));
        }
        function hihi() {
            kicher += 1; kr.classList.remove('lacht'); void kr.offsetWidth; kr.classList.add('lacht');
            ['schraube', 'stern', 'schraube'].forEach(function (k, n) { uhren.push(setTimeout(function () { ton(k); }, n * 140)); });
        }
        kr.addEventListener('click', hihi);
        LB.q('.ww-weiter', B).addEventListener('click', function () {
            LB.ton.spiel('klick'); uhren.forEach(clearTimeout); uhren = []; LB.ton.still(); nr += 1;
            if (nr < WER.length) { return zeig(); }
            ereignis.ms = LB.jetzt() - start; ereignis.kicher = kicher; LB.speicher.ereignis('intro', ereignis);
            LB.app.weiter();
        });
        if (daten && daten.test && daten.id) { nr = LB.klemm(parseInt(daten.id, 10) || 0, 0, WER.length - 1); }
        zeig();
        return function () { uhren.forEach(clearTimeout); };
    }

    LB.intro = { SATZ: SATZ, PLAN: PLAN, ENDE: ENDE, WER: WER };
})();
