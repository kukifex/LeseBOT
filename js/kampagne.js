/* Geschichte: zwei Figuren (Piko, Krakel), fuenf Gebiete, Karte, Tor am Ende jedes Gebiets, Siegesfeier.
   Jede geschaffte Lese-Runde ist ein Einsatz im aktuellen Gebiet. Sind alle Einsaetze geschafft, wartet Krakel am Tor
   (Lese-Spiel 'tor'). Danach: Feier, drei Kapseln, naechstes Gebiet. Niemand wird ausgesperrt: die Spiele bleiben immer spielbar. */
(function () {
    'use strict';
    var LB = window.LB;

    /* ---------- Figuren (SVG, gleiche Farbklassen wie die Roboterteile) ---------- */
    function piko(klasse) {
        return '<svg class="rb fig ' + (klasse || '') + '" viewBox="-50 -60 100 110" style="--c1:#f4f7fc;--c2:#29b6c9;--c3:#29e6ff" aria-hidden="true">' +
            '<rect class="m" x="-3" y="-58" width="6" height="14" rx="3"/><circle class="g" cx="0" cy="-58" r="6"/>' +
            '<ellipse class="a" cx="0" cy="0" rx="40" ry="36"/><path class="h" d="M-30,-12 Q-22,-30 -2,-32 L-2,-26 Q-18,-24 -24,-10Z"/>' +
            '<rect class="d" x="-28" y="-16" width="56" height="26" rx="12"/><circle class="g" cx="-12" cy="-3" r="7"/><circle class="g" cx="12" cy="-3" r="7"/>' +
            '<circle class="w n" cx="-14" cy="-5" r="2"/><circle class="w n" cx="10" cy="-5" r="2"/><path class="l" d="M-8,20 Q0,27 8,20"/>' +
            '<ellipse class="b" cx="-42" cy="4" rx="7" ry="11"/><ellipse class="b" cx="42" cy="4" rx="7" ry="11"/>' +
            '<path class="b" d="M-16,34 L-22,46 L-6,46 L-6,36Z"/><path class="b" d="M16,34 L22,46 L6,46 L6,36Z"/></svg>';
    }
    function krakel(klasse) {
        return '<svg class="rb fig ' + (klasse || '') + '" viewBox="-60 -70 120 130" style="--c1:#8e24aa;--c2:#7dff5a;--c3:#ff6bf0" aria-hidden="true">' +
            '<path class="k" d="M-10,-40 Q-30,-66 -16,-68 Q-4,-66 -22,-54"/><path class="k" d="M12,-40 Q22,-60 34,-52"/><circle class="b" cx="34" cy="-52" r="5"/>' +
            '<path class="a" d="M-40,-30 L-34,-42 L30,-44 L44,-26 L40,26 L24,40 L-28,38 L-44,20Z"/>' +
            '<path class="s" d="M44,-26 L40,26 L24,40 L-28,38 L-30,30 L20,30 L34,20Z"/>' +
            '<rect class="d" x="-32" y="-28" width="66" height="30" rx="8"/><circle class="g" cx="-14" cy="-13" r="11"/><circle class="b" cx="16" cy="-14" r="6"/>' +
            '<circle class="d n" cx="-12" cy="-12" r="4"/><circle class="d n" cx="17" cy="-14" r="2"/>' +
            '<path class="w" d="M-24,12 L26,10 L22,26 L-20,28Z"/><path class="k" d="M-12,12 L-11,27 M0,11 L1,27 M12,11 L12,26"/>' +
            '<path class="m" d="M-44,0 L-58,-8 L-56,8 L-46,12Z"/><path class="m" d="M42,2 L58,-4 L56,12 L42,14Z"/>' +
            '<rect class="d" x="-22" y="38" width="12" height="16" rx="3"/><rect class="d" x="10" y="40" width="12" height="14" rx="3"/>' +
            '<path class="b" d="M-30,54 L-6,54 L-8,60 L-30,60Z"/><path class="b" d="M6,54 L28,54 L30,60 L6,60Z"/></svg>';
    }
    LB.figur = { piko: piko, krakel: krakel };

    /* ---------- Gebiete ---------- */
    var GEBIETE = [
        { id: 'werkstatt', n: 'Robo-Werkstatt', bild: '🏭', missionen: 5, tor: 'Krakel hat das Werkstatt-Tor verriegelt!', crew: ['Kora', '#1e88e5'] },
        { id: 'hoehle', n: 'Kristallhöhle', bild: '💎', missionen: 7, tor: 'Krakel hat die Kristall-Brücke versperrt!', crew: ['Volt', '#fb8c00'] },
        { id: 'nebel', n: 'Nebelpfad', bild: '🌫️', missionen: 8, tor: 'Krakel hat die Wegschilder geklaut!', crew: ['Nox', '#8e24aa'] },
        { id: 'himmel', n: 'Himmelstation', bild: '🛰️', missionen: 9, tor: 'Krakel hat die Funkmasten verdreht!', crew: ['Terra', '#43a047'] },
        { id: 'stern', n: 'Sternentor', bild: '🌟', missionen: 10, tor: 'Krakel steht vor dem Sternentor!', crew: ['Krakel', '#8e24aa'] }
    ];
    function K() { var S = LB.stand; if (!S.kampagne) { S.kampagne = { gebiet: 0, mission: 0 }; } return S.kampagne; }
    function aktuell() { return GEBIETE[K().gebiet] || null; }
    function torOffen() { var g = aktuell(); return !!g && K().mission >= g.missionen; }

    function rundeFertig(spiel) {
        var k = K(), g = aktuell();
        if (!g) { return; }
        if (spiel === 'tor') { return gebietFertig(); }
        if (k.mission < g.missionen) {
            k.mission += 1;
            LB.speicher.ereignis('mission', { gebiet: g.id, nr: k.mission, von: g.missionen, spiel: spiel });
        }
    }
    function gebietFertig() {
        var k = K(), g = aktuell(), i;
        if (!g) { return; }
        k.feier = g.id; k.gebiet += 1; k.mission = 0;
        k.crew = (k.crew || []).concat([g.crew[0]]);
        for (i = 0; i < 3; i++) { LB.belohnung.kapsel('gebiet'); }
        LB.speicher.ereignis('gebiet', { gebiet: g.id, nr: k.gebiet });
        LB.melde('gebiet', { gebiet: g, nr: k.gebiet });
        LB.speicher.sichern(true);
    }

    /* ---------- Karte ---------- */
    LB.app.registriere('karte', function (B) {
        var k = K(), offen = torOffen(), g = aktuell();
        B.innerHTML = '<div class="karte-s"><div class="ka-oben"><button class="rund ka-raus" aria-label="Zurück">✕</button><h2>' +
            (g ? LB.esc(g.n) : 'Alles repariert!') + '</h2></div><div class="ka-weg">' + GEBIETE.map(function (x, i) {
                var fertig = i < k.gebiet, hier = i === k.gebiet, punkte = '', j;
                for (j = 0; j < x.missionen; j++) { punkte += '<i class="' + (fertig || (hier && j < k.mission) ? 'voll' : '') + '"></i>'; }
                return '<div class="ka-ort' + (fertig ? ' fertig' : '') + (hier ? ' hier' : '') + '"><div class="ka-bild">' + x.bild + '</div><b>' + LB.esc(x.n) + '</b>' +
                    '<div class="ka-punkte">' + punkte + '</div>' + (hier ? '<div class="ka-rob">' + LB.robot.svg(LB.stand.robot, { klasse: 'rb-idle' }) + '</div>' : '') +
                    (hier ? '<div class="ka-krakel' + (offen ? ' da' : '') + '">' + krakel() + '</div>' : '') + (fertig ? '<div class="ka-haken">✔</div>' : '') + '</div>';
            }).join('') + '</div><div class="ka-unten">' +
            (offen ? '<button class="knopf los" data-tor="1"><span class="ic">🚪</span><span class="wort">Zum Tor</span></button>'
                : '<button class="knopf los" data-los="1"><span class="ic">▶</span><span class="wort">Los</span></button>') + '</div></div>';
        if (offen) { setTimeout(function () { if (LB.app.aktuell() === 'karte') { LB.fx.sag(g.tor + ' Knack das Schloss!', { dauer: 4200 }); } }, 500); }
        B.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) { return; }
            LB.ton.spiel('klick');
            if (b.classList.contains('ka-raus')) { return LB.app.zeige('hangar'); }
            if (b.dataset.los) { return LB.app.zeige('mission'); }
            if (b.dataset.tor) {
                var tor = LB.spiele.hol('tor');
                if (tor && LB.spiele.bereit(tor)) { return LB.app.zeige('tor'); }
                gebietFertig(); return LB.app.weiter();        /* kein Tor-Spiel moeglich (zu wenige Buchstaben): Tor geht so auf */
            }
        });
    });

    /* ---------- Siegesfeier nach einem Gebiet ---------- */
    LB.app.registriere('sieg', function (B) {
        var k = K(), g = GEBIETE.filter(function (x) { return x.id === k.feier; })[0], S = LB.stand, ende = k.gebiet >= GEBIETE.length;
        if (!g) { k.feier = null; return LB.app.weiter(); }
        var crew = (k.crew || []).map(function (n) {
            var x = GEBIETE.filter(function (y) { return y.crew[0] === n; })[0];
            if (n === 'Krakel') { return '<div class="sg-crew">' + krakel() + '<b>Krakel</b></div>'; }
            var c = LB.robot.standard(); c.farben = { c1: x.crew[1], c2: '#eceff4', c3: '#29e6ff' };
            return '<div class="sg-crew">' + LB.robot.svg(c, { klasse: 'rb-jubel' }) + '<b>' + LB.esc(n) + '</b></div>';
        }).join('');
        B.innerHTML = '<div class="sieg"><div class="strahlen"></div><h2>' + (ende ? 'Neo-Luma leuchtet wieder!' : LB.esc(g.n) + ' geschafft!') + '</h2>' +
            '<div class="sg-reihe"><div class="sg-ich">' + LB.robot.svg(S.robot, { klasse: 'rb-jubel' }) + '</div>' + crew + '</div>' +
            '<p class="sg-text">' + (ende ? 'Krakel will jetzt auch lesen lernen. Er gehört zum Team!' : LB.esc(g.crew[0]) + ' kommt ins Team! Krakel flitzt davon.') + '</p>' +
            '<div class="reihe">' + (LB.drucken && LB.drucken.urkunde ? '<button class="knopf" data-urkunde="1"><span class="ic">📜</span><span class="wort">Urkunde</span></button>' : '') +
            '<button class="knopf los" data-w="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div></div>';
        LB.ton.spiel('jubel'); LB.fx.konfetti();
        setTimeout(function () { if (LB.app.aktuell() === 'sieg') { LB.ton.spiel('kapsel'); LB.fx.konfetti(); } }, 1200);
        B.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) { return; }
            if (b.dataset.urkunde) { return LB.drucken.urkunde(g); }
            k.feier = null; LB.speicher.sichern(); LB.ton.spiel('klick'); LB.app.weiter();
        });
    });

    LB.hangar.knopf({ bild: '🗺️', wort: 'Karte', klick: function () { LB.app.zeige('karte'); }, marke: function () { return torOffen() ? '!' : ''; } });

    LB.kampagne = { GEBIETE: GEBIETE, aktuell: aktuell, torOffen: torOffen, rundeFertig: rundeFertig, gebietFertig: gebietFertig, stand: K };
})();
