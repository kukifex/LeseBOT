/* Geschichte und Welt: Figuren (Piko und die Gauner Krakel, Kritzel, Knurps), 15 Gebiete in drei Kapiteln, Karte als Reise, Tor am Ende jedes Gebiets, Siegesfeier.
   Kapitel 1 steht hier, Kapitel 2 und 3 (Daten, Zeichnungen, neue Team-Mitglieder) in fernwelt.js. Am Ende eines Kapitels kommt sein Gauner ins Team.
   Jede geschaffte Lese-Runde ist ein Einsatz im aktuellen Gebiet. Sind alle Einsaetze geschafft, wartet Krakel am Tor
   (Lese-Spiel 'tor'). Danach: Feier, eine Kapsel, der Hintergrund des Gebiets, naechstes Gebiet. Niemand wird ausgesperrt: die Spiele bleiben immer spielbar.
   Nach dem letzten Gebiet geht es mit Stoerungen weiter: reihum ein Gebiet, vier Einsaetze, kleines Tor, eine Kapsel –
   der Gauner des Gebiets gehoert dann zum Team und "hilft". Lange Gebiete (Kapitel 2 und 3) haben in der Mitte einen Fund: eine Kapsel.
   Welt (Stilblatt css/s-welt.css): Bei jedem Bildschirmwechsel bekommt <body> die Klasse gebiet-<id> (dazu "stoerung" und
   "welt-ruhig" = Effekte aus). Daran haengen die Kulissen der Lese-Runden. Gleichzeitig tauscht LB.runde.PANNEN die Pannen des
   Gebiets ein, Krakel tritt in Lese-Runden kurz auf (Schicht .kw, faengt nie einen Tipp), und Piko erzaehlt, was Krakel angestellt hat. */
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
    /* Krakels Mienen: LB.figur.krakel('kr-frech' | 'kr-schreck' | 'kr-schleich' | 'kr-freund'). Die Zusaetze liegen ueber Mund und Augen
       der Grundfigur. Ohne Klasse bleibt die Figur genau wie bisher (das Tor-Spiel haengt seine eigene Mimik an). */
    var FLICK = '<path class="a n" d="M-27,8 L29,6 L25,30 L-23,32Z"/>';      /* deckt den Zahn-Mund ab */
    var MIENE = {
        'kr-frech': '<path class="r" d="M-5,24 q-2,16 7,16 q9,0 6,-16Z"/><path class="k" d="M4,27 v8"/>' +
            '<circle class="d n" cx="16" cy="-14" r="8"/><path class="l" d="M9,-12 Q16,-21 23,-12"/>',
        'kr-schreck': FLICK + '<ellipse class="d" cx="1" cy="20" rx="12" ry="10"/><ellipse class="r n" cx="1" cy="25" rx="6" ry="4"/>' +
            '<circle class="w" cx="-14" cy="-13" r="12"/><circle class="d n" cx="-13" cy="-12" r="3"/><circle class="w" cx="16" cy="-14" r="8"/><circle class="d n" cx="17" cy="-13" r="2"/>' +
            '<path class="t" d="M-52,-50 q-9,14 0,20 q9,-6 0,-20Z"/>',
        'kr-schleich': '<path class="d n" d="M-28,-26 h56 v11 h-56Z"/><path class="k" d="M-26,-15 H-2 M9,-15 H24"/>' +
            '<circle class="d n" cx="-7" cy="-9" r="4"/><circle class="d n" cx="20" cy="-11" r="2.4"/>' +
            FLICK + '<path class="k" d="M-12,21 Q2,16 16,20"/><circle class="w" cx="20" cy="19" r="3"/>',
        'kr-freund': '<rect class="d n" x="-29" y="-26" width="60" height="26" rx="6"/><path class="l" d="M-25,-8 Q-14,-25 -3,-8"/><path class="l" d="M8,-10 Q16,-22 24,-10"/>' +
            FLICK + '<path class="w" d="M-20,13 Q2,38 24,12 Q2,21 -20,13Z"/><circle class="r n" cx="-31" cy="9" r="5" opacity=".55"/><circle class="r n" cx="33" cy="7" r="5" opacity=".55"/>'
    };
    /* Die Verwandtschaft: gleiche Figur, andere Farben und Sachen */
    var GAUNER = {
        Krakel: { f: ['#8e24aa', '#7dff5a', '#ff6bf0'], er: 'Er', dazu: '' },
        Kritzel: {
            f: ['#00a99d', '#ffe23c', '#ff6bf0'], er: 'Sie',
            dazu: '<path class="b" d="M0,-46 L-23,-61 L-21,-33Z M0,-46 L23,-61 L21,-33Z"/><circle class="g" cx="0" cy="-46" r="7"/><path class="k" d="M-28,-23 l-8,-5 M-24,-28 l-6,-9"/>'
        },
        Knurps: {
            f: ['#ef6c00', '#4db6ff', '#7dff5a'], er: 'Er',
            dazu: '<path class="d" d="M-26,-42 Q-26,-68 2,-68 Q30,-68 30,-42Z"/><path class="b" d="M-27,-51 H31 V-43 H-28Z"/><path class="d" d="M-45,-44 H47 V-36 H-45Z"/>' +
                '<path class="w" d="M1,6 Q-12,-3 -25,7 Q-37,16 -45,6 Q-40,28 -19,23 Q-6,21 1,12 Q8,21 21,21 Q40,25 46,4 Q38,14 28,5 Q14,-3 1,6Z"/>'
        }
    };
    function krakel(klasse, wer) {
        var extra = '', G = GAUNER[wer] || GAUNER.Krakel;
        String(klasse || '').split(/\s+/).forEach(function (k) { if (MIENE.hasOwnProperty(k)) { extra += MIENE[k]; } });
        return '<svg class="rb fig ' + (klasse || '') + '" viewBox="-60 -70 120 130" style="--c1:' + G.f[0] + ';--c2:' + G.f[1] + ';--c3:' + G.f[2] + '" aria-hidden="true">' +
            '<path class="k" d="M-10,-40 Q-30,-66 -16,-68 Q-4,-66 -22,-54"/><path class="k" d="M12,-40 Q22,-60 34,-52"/><circle class="b" cx="34" cy="-52" r="5"/>' +
            '<path class="a" d="M-40,-30 L-34,-42 L30,-44 L44,-26 L40,26 L24,40 L-28,38 L-44,20Z"/>' +
            '<path class="s" d="M44,-26 L40,26 L24,40 L-28,38 L-30,30 L20,30 L34,20Z"/>' +
            '<rect class="d" x="-32" y="-28" width="66" height="30" rx="8"/><circle class="g" cx="-14" cy="-13" r="11"/><circle class="b" cx="16" cy="-14" r="6"/>' +
            '<circle class="d n" cx="-12" cy="-12" r="4"/><circle class="d n" cx="17" cy="-14" r="2"/>' +
            '<path class="w" d="M-24,12 L26,10 L22,26 L-20,28Z"/><path class="k" d="M-12,12 L-11,27 M0,11 L1,27 M12,11 L12,26"/>' +
            '<path class="m" d="M-44,0 L-58,-8 L-56,8 L-46,12Z"/><path class="m" d="M42,2 L58,-4 L56,12 L42,14Z"/>' +
            '<rect class="d" x="-22" y="38" width="12" height="16" rx="3"/><rect class="d" x="10" y="40" width="12" height="14" rx="3"/>' +
            '<path class="b" d="M-30,54 L-6,54 L-8,60 L-30,60Z"/><path class="b" d="M6,54 L28,54 L30,60 L6,60Z"/>' + extra + G.dazu + '</svg>';
    }
    LB.figur = {
        piko: piko, GAUNER: GAUNER, MIENEN: Object.keys(MIENE),
        /* ohne Angaben (so rufen die Spiele): der Gauner des Gebiets, in dem das Kind gerade ist */
        krakel: function (klasse, wer) { return krakel(klasse, wer || (klasse ? '' : gaunerVon(aktuell()))); },
        /* 'Krakel hat …' am Anfang eines Satzes wird 'Kritzel hat …', wenn gerade Kritzel dran ist */
        text: function (t) { return t.replace(/^Krakel\b/, gaunerVon(aktuell())); },
        gauner: function (klasse) { return krakel(klasse, gaunerVon(aktuell())); }       /* wer in diesem Gebiet Unsinn macht */
    };

    /* ---------- Gebiete ---------- */
    var GEBIETE = [
        { id: 'werkstatt', n: 'Robo-Werkstatt', bild: '🏭', missionen: 5, tor: 'Krakel hat das Werkstatt-Tor verriegelt!', crew: ['Kora', '#1e88e5'], ort: 'in der Werkstatt' },
        { id: 'hoehle', n: 'Kristallhöhle', bild: '💎', missionen: 7, tor: 'Krakel hat die Kristall-Brücke versperrt!', crew: ['Volt', '#fb8c00'], ort: 'in der Kristallhöhle' },
        { id: 'nebel', n: 'Nebelpfad', bild: '🌫️', missionen: 8, tor: 'Krakel hat die Wegschilder geklaut!', crew: ['Nox', '#8e24aa'], ort: 'auf dem Nebelpfad' },
        { id: 'himmel', n: 'Himmelstation', bild: '🛰️', missionen: 9, tor: 'Krakel hat die Funkmasten verdreht!', crew: ['Terra', '#43a047'], ort: 'auf der Himmelstation' },
        { id: 'stern', n: 'Sternentor', bild: '🌟', missionen: 10, tor: 'Krakel steht vor dem Sternentor!', crew: ['Krakel', '#8e24aa'], ort: 'am Sternentor' }
    ];
    var F = LB.fernwelt, KAPITEL = F.KAPITEL, JE = 5;          /* JE = Gebiete je Kapitel (eine Kartenseite) */
    GEBIETE.forEach(function (g) { g.kapitel = 0; });
    GEBIETE = GEBIETE.concat(F.GEBIETE);
    function gaunerVon(g) { return KAPITEL[(g && g.kapitel) || 0].gauner; }

    /* Was jedes Gebiet eigen hat: Pannen (Liste des Rahmens, LB.runde.PANNEN), Pikos Saetze zum Einsatzbeginn (sprueche; hilft = bei
       Stoerungen, der Gauner ist Mitspieler), das Ding, das Krakel beim Auftritt fallen laesst, und der Satz am Tor einer Stoerung.
       Alles gesprochene Saetze von Piko – nichts davon muss das Kind lesen. */
    var WELT = {
        werkstatt: {
            ding: '🔩', stoerTor: 'Ups! Krakel hat beim Helfen das Werkstatt-Tor verriegelt!',
            pannen: [
                { z: ['🛢️', '💦'], ton: 'puff', t: 'Pffft! Ein Ölspritzer!' }, { z: ['🌀', '🔩'], ton: 'panne', t: 'Boing! Eine Feder hüpft raus!' },
                { z: ['🔩', '🔩', '🔩'], ton: 'schraube', t: 'Die Schrauben kullern weg!' }, { z: ['💨', '♨️'], ton: 'puff', t: 'Zisch! Dampf aus dem Rohr!' },
                { z: ['🧲'], ton: 'panne', t: 'Der Magnet klebt fest!' }
            ],
            sprueche: [
                'Krakel hat Schrauben in der ganzen Werkstatt verstreut!', 'Krakel hat die Ölkanne umgekippt. Vorsicht, rutschig!',
                'Die Maschinen stehen still. Krakel hat die Schilder vertauscht!', 'Krakel hat alle Kabel verknotet. Das kriegen wir hin!',
                'Hörst du das Klappern? Krakel hockt im Lüftungsrohr!', 'Krakel hat die Werkzeugkiste versteckt. Dein Roboter findet sie!'
            ],
            hilft: ['Störung in der Werkstatt! Krakel hält schon die Leiter.', 'Krakel wollte helfen. Jetzt klemmt das Förderband!', 'Krakel reicht dir die Schrauben. Na ja, fast alle.', 'Krakel hat geölt. Leider den Fußboden!']
        },
        hoehle: {
            ding: '💎', stoerTor: 'Ups! Krakel hat beim Helfen die Kristall-Brücke versperrt!',
            pannen: [
                { z: ['🦇', '🦇', '🦇'], ton: 'puff', t: 'Huch, Fledermäuse!' }, { z: ['💧', '💧'], ton: 'panne', t: 'Plitsch! Es tropft von oben!' },
                { z: ['💎'], ton: 'schraube', t: 'Ein Kristall kullert weg!' }, { z: ['🔦'], ton: 'panne', t: 'Die Lampe flackert!' },
                { z: ['🗣️', '🗣️'], ton: 'troete', t: 'Echo! Echo! Echo!' }
            ],
            sprueche: [
                'Krakel hat die Kristalle vertauscht!', 'Ganz schön dunkel! Krakel hat die Lampen ausgeknipst.',
                'Krakel hat die Fledermäuse aufgeweckt. Psst, leise!', 'Die Kristalle leuchten nicht mehr. Krakel hat die Stecker gezogen!',
                'Krakel hat sich in der Höhle verlaufen. Wir finden den Weg!', 'Hörst du das Echo? Krakel kichert da hinten!'
            ],
            hilft: ['Störung in der Höhle! Krakel leuchtet mit der Lampe.', 'Krakel hat die Kristalle geputzt. Jetzt sind sie verrutscht!', 'Krakel passt auf die Fledermäuse auf. Die mögen ihn!', 'Krakel ruft ins Echo: Wir schaffen das!']
        },
        nebel: {
            ding: '🏮', stoerTor: 'Ups! Krakel hat beim Helfen die Schranke zugemacht!',
            pannen: [
                { z: ['🔔'], ton: 'bumm', t: 'Gooong!' }, { z: ['🐉', '🎏'], ton: 'puff', t: 'Ein Drache aus Papier!' },
                { z: ['🌫️', '🌫️'], ton: 'puff', t: 'Zu viel Nebel!' }, { z: ['🎋', '🍃'], ton: 'panne', t: 'Der Bambus kitzelt!' },
                { z: ['🏮'], ton: 'panne', t: 'Die Laterne schaukelt!' }
            ],
            sprueche: [
                'Krakel hat die Wegschilder verdreht!', 'So viel Nebel! Krakel hat die Nebelmaschine aufgedreht.',
                'Krakel hat die Laternen ausgepustet. Wir zünden sie wieder an!', 'Psst! Krakel schleicht durch den Bambus.',
                'Krakel hat den Gong versteckt. Dein Roboter sucht mit!', 'Die Brücke wackelt. Krakel hat die Bretter vertauscht!'
            ],
            hilft: ['Störung am Nebelpfad! Krakel trägt die Laterne.', 'Krakel wollte den Nebel wegpusten. Jetzt ist es noch mehr!', 'Krakel hält die Schilder fest. Heute verdreht er nichts!', 'Krakel schlägt den Gong: Los geht es!']
        },
        himmel: {
            ding: '🎩', stoerTor: 'Ups! Krakel hat beim Helfen die Luke verriegelt!',
            pannen: [
                { z: ['🎩', '💨'], ton: 'puff', t: 'Hui! Der Hut fliegt weg!' }, { z: ['🐦'], ton: 'troete', t: 'Kreisch! Eine Möwe!' },
                { z: ['☁️', '☁️'], ton: 'puff', t: 'Mitten in die Wolke!' }, { z: ['🎈'], ton: 'panne', t: 'Ein Ballon fliegt davon!' },
                { z: ['📡', '⚡'], ton: 'panne', t: 'Die Antenne wackelt!' }
            ],
            sprueche: [
                'Krakel hat die Funkmasten verdreht!', 'Halt dich fest! Krakel hat den großen Ventilator angestellt.',
                'Krakel hat die Wolken durcheinandergepustet!', 'Die Station blinkt wild. Krakel hat alle Knöpfe gedrückt!',
                'Krakel hat die Lichter der Landebahn vertauscht!', 'Schau mal nach unten: Krakel winkt von einer Wolke!'
            ],
            hilft: ['Störung auf der Station! Krakel hält die Antenne fest.', 'Krakel wollte die Wolken sortieren. Ups!', 'Krakel drückt heute nur einen Knopf. Versprochen!', 'Krakel pustet die Wolken weg. Freie Sicht!']
        },
        stern: {
            ding: '⭐', stoerTor: 'Ups! Krakel hat beim Helfen das Sternentor zugeklappt!',
            pannen: [
                { z: ['☄️'], ton: 'bumm', t: 'Plopp! Ein Mini-Meteor!' }, { z: ['🧦', '🧦'], ton: 'puff', t: 'Schwebende Socken!' },
                { z: ['👽'], ton: 'troete', t: 'Ein Alien winkt!' }, { z: ['🛸'], ton: 'stern', t: 'Ein Ufo saust vorbei!' },
                { z: ['⭐', '💫'], ton: 'stern', t: 'Sternenstaub in der Nase! Hatschi!' }
            ],
            sprueche: [
                'Krakel hat die Sterne durcheinandergewirbelt!', 'Das Sternentor flackert. Krakel hat am Ring gedreht!',
                'Alles schwebt! Krakel hat die Schwerkraft ausgeknipst.', 'Krakel hat die Sternenkarte zerknüllt. Wir glätten sie wieder!',
                'Krakel wird langsam nervös. Gleich sind wir am Tor!', 'Krakel hat Sternenstaub auf die Schalter gestreut. Hatschi!'
            ],
            hilft: ['Störung am Sternentor! Krakel fegt den Sternenstaub weg.', 'Krakel wollte die Sterne zählen. Jetzt sind sie durcheinander!', 'Krakel poliert den Ring. Er glänzt schon!', 'Krakel fängt die schwebenden Socken ein.']
        }
    };
    Object.keys(F.WELT).forEach(function (id) { WELT[id] = F.WELT[id]; });
    Object.keys(WELT).forEach(function (id) { WELT[id].pannen.forEach(function (p) { p.gebiet = id; }); });

    /* Stoerungen (nach dem letzten Gebiet): gleiche Felder wie ein Gebiet, damit Karte, Tor-Spiel und Zuhoerer nichts merken muessen */
    var STOER_MISSIONEN = 4;
    var STOERUNGEN = GEBIETE.map(function (g) {
        return { id: g.id, n: g.n, bild: g.bild, missionen: STOER_MISSIONEN, tor: WELT[g.id].stoerTor, kapitel: g.kapitel, crew: [gaunerVon(g), GAUNER[gaunerVon(g)].f[0]], ort: g.ort, stoerung: true };
    });

    function K() {
        var S = LB.stand;
        if (!S.kampagne) { S.kampagne = { gebiet: 0, mission: 0 }; }
        if (!(S.kampagne.stoerungen >= 0)) { S.kampagne.stoerungen = 0; }
        return S.kampagne;
    }
    function fertig() { return K().gebiet >= GEBIETE.length; }                /* alle Gebiete geschafft: alle Gauner sind im Team */
    function aktuell() { var k = K(); return GEBIETE[k.gebiet] || STOERUNGEN[k.stoerungen % STOERUNGEN.length]; }
    function torOffen() { var g = aktuell(); return !!g && K().mission >= g.missionen; }

    function rundeFertig(spiel) {
        var k = K(), g = aktuell(), d;
        if (!g) { return; }
        if (spiel === 'tor') { return gebietFertig(); }
        if (k.mission < g.missionen) {
            k.mission += 1;
            d = { gebiet: g.id, nr: k.mission, von: g.missionen, spiel: spiel };
            if (g.stoerung) { d.stoerung = true; }
            if (g.fund && k.mission === g.fund) { d.fund = true; LB.belohnung.kapsel('fund'); }          /* halber Weg: eine Kapsel */
            LB.speicher.ereignis('mission', d);
        }
    }
    function gebietFertig() {
        var k = K(), g = aktuell();
        if (!g) { return; }
        k.feier = g.id; k.mission = 0;
        if (g.stoerung) {
            /* Stoerung behoben: eine Kapsel, kurze Feier. In der Ereignisliste eigener Typ, damit die Auswertung kein Gebiet doppelt zaehlt. */
            k.feierArt = 'stoerung'; k.stoerungen += 1;
            LB.belohnung.kapsel('stoerung');
            LB.speicher.ereignis('stoerung', { gebiet: g.id, nr: k.stoerungen });
            LB.melde('gebiet', { gebiet: g, nr: k.gebiet, stoerung: true, stoerungen: k.stoerungen });
        } else {
            k.feierArt = null; k.gebiet += 1;
            k.crew = (k.crew || []).concat([g.crew[0]]);
            LB.belohnung.kapsel('gebiet');           /* eine Kapsel; dazu schenkt extras.js den Hintergrund des Gebiets */
            LB.speicher.ereignis('gebiet', { gebiet: g.id, nr: k.gebiet });
            LB.melde('gebiet', { gebiet: g, nr: k.gebiet });
        }
        LB.speicher.sichern(true);
    }

    /* ---------- Kulisse: Klasse am <body>, Pannen des Gebiets ---------- */
    function effekteAus() { var S = LB.stand; return !!(S && S.einstellungen && S.einstellungen.effekte === false); }
    /* Die Liste des Rahmens bleibt dasselbe Array (der Rahmen haelt sie fest): allgemeine Pannen bleiben, die des Gebiets wechseln */
    function pannenSetzen(g) {
        var P = LB.runde && LB.runde.PANNEN, rest;
        if (!P || typeof P.push !== 'function') { return; }
        rest = P.filter(function (p) { return !p.gebiet; });
        P.length = 0;
        Array.prototype.push.apply(P, rest.concat(g && WELT[g.id] ? WELT[g.id].pannen : []));
    }
    var kulisseFuer = '';
    function kulisse() {
        if (!LB.stand || !document.body) { return; }
        var g = aktuell(), c = document.body.classList;
        GEBIETE.forEach(function (x) { c.toggle('gebiet-' + x.id, !!g && x.id === g.id); });
        c.toggle('stoerung', !!(g && g.stoerung));
        c.toggle('welt-ruhig', effekteAus());
        c.toggle('gebiet-fern', !!(g && g.kapitel));
        if (g && g.kapitel && kulisseFuer !== g.id) { kulisseFuer = g.id; document.body.style.setProperty('--kulisse', F.adresse(g.id)); }      /* eine Zeichnung fuer Karte, Kulisse und Hangar */
        pannenSetzen(g);
    }

    /* ---------- Pikos Saetze zum Einsatzbeginn ---------- */
    var letzterSpruch = '', rundenNr = 0, vomRahmen = false;
    function spruchNeu() {
        var g = aktuell(), w = g && WELT[g.id], l = w ? (g.stoerung ? w.hilft : w.sprueche) : [], t = '';
        if (!l.length) { return ''; }
        do { t = LB.wahl(l); } while (l.length > 1 && t === letzterSpruch);
        letzterSpruch = t;
        return t;
    }
    function spruchDran() { rundenNr += 1; return rundenNr % 2 === 1; }          /* jede zweite Lese-Runde, die erste der Sitzung immer */
    /* Fuer den Rahmen: zu Beginn einer Lese-Runde fragen. Liefert den Satz fuer diese Runde oder '' (nicht jede Runde, nie am Tor).
       Wer hier fragt, sagt den Satz selbst – die Kampagne schweigt dann in dieser Runde. */
    function spruch() {
        vomRahmen = true;
        if (LB.app.aktuell() === 'tor') { return ''; }
        return spruchDran() ? spruchNeu() : '';
    }

    /* ---------- Krakel schaut vorbei ---------- */
    /* Eine feste Schicht genau ueber dem Spielfeld (nie ueber der Kopfzeile), unter Pikos Sprechblase, ohne Zeiger-Ereignisse.
       art 'auftritt' = zwei Sekunden quer durchs Feld zu Beginn der Runde, 'guck' = eine Sekunde von einer Kante hereinschauen. */
    var gast = { el: null, timer: [] }, lauf = 0;
    /* Spiele, in denen Krakel schon selbst auf der Buehne ist (am Tor, am Schreibtisch bei "Krakels Zettel"): kein Auftritt von aussen */
    var KRAKEL_DA = { tor: 1, zettel: 1 };
    function krakelDa(name) { return !!KRAKEL_DA[name || LB.app.aktuell()]; }
    function zeit(fn, ms) { var id = setTimeout(fn, ms); gast.timer.push(id); return id; }
    function gastWeg() {
        gast.timer.forEach(clearTimeout); gast.timer = [];
        if (gast.el) { gast.el.remove(); gast.el = null; }
    }
    /* das Spielfeld der laufenden Lese-Runde – nichts, wenn gerade ein Ergebnis oder ein Hinweis zu sehen ist */
    function feld() {
        var f = LB.q('#buehne .rd .rd-feld');
        return f && f.offsetParent !== null && !LB.q('#buehne .ergebnis') ? f : null;
    }
    /* die Schicht deckt genau das Spielfeld (--kw-b = seine Breite, daran haengen die Wege der Bewegung) */
    function gastLage(el, r) {
        el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
        el.style.setProperty('--kw-b', Math.round(r.width) + 'px');
    }
    function gastZeig(art, opt) {
        opt = opt || {};
        var f = feld(), g = aktuell(), r, el, freund = !!(g && g.stoerung), wer = gaunerVon(g), kante = '', miene, ding, gang;
        if (!f || !g || effekteAus() || krakelDa() || LB.q('#buehne .ergebnis')) { return null; }
        gang = WELT[g.id].gang || g.id;
        r = f.getBoundingClientRect();
        if (r.width < 240 || r.height < 200) { return null; }
        if (gast.el) { gast.el.remove(); gast.el = null; }
        if (art === 'guck') {
            kante = opt.kante || LB.wahl(['links', 'rechts', 'unten']);
            if (g.kapitel && !freund && !opt.bleib && LB.rnd() < 0.3) { wer = KAPITEL[LB.ganz(g.kapitel)].gauner; freund = true; }        /* einer von denen, die schon helfen */
            miene = freund ? 'kr-freund' : LB.wahl(['kr-schleich', 'kr-frech', 'kr-schleich']);
        } else {
            art = 'auftritt';
            miene = freund ? 'kr-freund' : (gang === 'nebel' ? 'kr-schleich' : (gang === 'himmel' ? 'kr-schreck' : 'kr-frech'));
        }
        ding = freund ? '🔧' : ((WELT[g.id] && WELT[g.id].ding) || '🔩');
        el = LB.el('div', { class: 'kw kw-' + art + ' kw-' + gang + (freund ? ' kw-freund' : '') + (kante ? ' kw-' + kante : ''), 'aria-hidden': 'true' },
            '<div class="kw-fig"><div class="kw-in">' + krakel(miene, wer) + '</div></div>' + (art === 'auftritt' ? '<span class="kw-ding">' + ding + '</span>' : ''));
        el.style.cssText = 'position:fixed;z-index:30;overflow:hidden;pointer-events:none';     /* gilt auch, wenn das Stilblatt fehlt: nie ein Tipp-Ziel */
        gastLage(el, r);
        el.style.setProperty('--kw-p', (opt.platz != null ? opt.platz : 22 + LB.ganz(48)) + '%');     /* Stelle an der Kante */
        document.body.appendChild(el); gast.el = el;
        if (art === 'auftritt') { zeit(function () { if (gast.el === el) { LB.ton.spiel('schraube'); } }, 900); }
        if (!opt.bleib) { zeit(function () { if (gast.el === el) { el.remove(); gast.el = null; } }, art === 'auftritt' ? 2300 : 1500); }
        return el;
    }
    function planGuck(meinLauf) {
        zeit(function () {
            if (meinLauf !== lauf) { return; }
            if (!LB.q('#buehne .rd') || LB.q('#buehne .ergebnis')) { return; }      /* Runde vorbei: bis zum naechsten Bildschirm nichts mehr */
            if (!document.hidden) { gastZeig('guck'); }
            planGuck(meinLauf);
        }, 40000 + LB.ganz(30001));
    }
    /* Pikos Satz kommt, sobald die Ansage des Rahmens vorbei ist (keine Blase mehr, Stimme still) – er redet nie dazwischen */
    function planSpruch(meinLauf) {
        var n = 0;
        (function schau() {
            zeit(function () {
                var redet = false, t;
                if (meinLauf !== lauf || !feld()) { return; }
                n += 1;
                redet = LB.ton.redet();
                if (LB.q('.fx-blase') || redet) { if (n < 26) { schau(); } return; }
                t = spruchNeu();
                if (t) { LB.fx.sag(t, { dauer: 3200 }); }
            }, n ? 300 : 1300);
        })();
    }

    LB.an('schirm', function (d) {
        var rahmen = vomRahmen;
        vomRahmen = false;
        lauf += 1; gastWeg();
        kulisse();
        if (!d || d.art !== 'lesen' || krakelDa(d.name) || !feld()) { return; }      /* am Tor und am Schreibtisch sitzt Krakel schon selbst auf der Buehne */
        if (!rahmen && spruchDran()) { planSpruch(lauf); }
        if (effekteAus()) { return; }
        gastZeig('auftritt');
        planGuck(lauf);
    });
    LB.an('runde', function () { gastWeg(); });                                  /* gleich kommt das Ergebnis: Krakel ist weg */
    window.addEventListener('resize', function () {                             /* Geraet gedreht: die Schicht folgt dem Feld */
        var f = gast.el && feld();
        if (f) { gastLage(gast.el, f.getBoundingClientRect()); } else if (gast.el) { gast.el.remove(); gast.el = null; }
    });

    /* ---------- Karte: die Reise ---------- */
    /* kleine gezeichnete Szenen der fuenf Stationen (160 x 120); Kapitel 2 und 3: F.svg */
    var U = ' stroke="#0e1420" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    var SZENE = {
        werkstatt: '<rect width="160" height="120" fill="#27344f"/><rect y="94" width="160" height="26" fill="#3c4b70"/>' +
            '<rect x="102" y="20" width="14" height="40" fill="#6b7690"' + U + '/><circle cx="110" cy="11" r="6" fill="#c9d3e6" opacity=".75"/><circle cx="121" cy="5" r="4" fill="#c9d3e6" opacity=".55"/>' +
            '<path d="M16,94 V52 L42,36 V52 L68,36 V52 L94,36 V52 H122 V94Z" fill="#93a0ba"' + U + '/>' +
            '<rect x="28" y="64" width="28" height="30" fill="#ffc531"' + U + '/><path d="M28,78 L42,64 M28,92 L56,64 M42,94 L56,80" fill="none"' + U + '/>' +
            '<rect x="66" y="62" width="16" height="13" fill="#29e6ff"' + U + '/><rect x="92" y="62" width="16" height="13" fill="#29e6ff"' + U + '/>' +
            '<circle cx="136" cy="80" r="15" fill="none" stroke="#0e1420" stroke-width="13" stroke-dasharray="6.8 5"/>' +
            '<circle cx="136" cy="80" r="15" fill="none" stroke="#ff8a1e" stroke-width="8" stroke-dasharray="4.8 7" stroke-dashoffset="-1"/>' +
            '<circle cx="136" cy="80" r="12" fill="#ff8a1e"' + U + '/><circle cx="136" cy="80" r="4" fill="#27344f"' + U + '/>',
        hoehle: '<rect width="160" height="120" fill="#1b1540"/><circle cx="80" cy="104" r="46" fill="#49e2ff" opacity=".16"/>' +
            '<path d="M-4,124 V70 L26,30 L50,54 L80,12 L112,50 L136,26 L164,66 V124Z" fill="#40347a"' + U + '/>' +
            '<path d="M80,12 L92,32 L80,40 L70,30Z" fill="#5a4c9c" stroke="none"/>' +
            '<path d="M50,124 V88 Q80,50 110,88 V124Z" fill="#0d0a20"' + U + '/>' +
            '<path d="M60,120 L66,94 L74,88 L79,120Z" fill="#49e2ff"' + U + '/><path d="M80,120 L87,82 L95,91 L98,120Z" fill="#b07bff"' + U + '/>' +
            '<path d="M14,120 L19,100 L27,106 L30,120Z" fill="#49e2ff"' + U + '/><path d="M128,120 L134,96 L143,104 L146,120Z" fill="#ff6bf0"' + U + '/>' +
            '<path d="M68,96 L72,92 L74,108Z" fill="#fff" opacity=".5"/>',
        nebel: '<rect width="160" height="120" fill="#1d3d3c"/><circle cx="126" cy="26" r="14" fill="#f3f0d0" opacity=".85"/>' +
            '<rect x="12" y="-4" width="10" height="128" fill="#3f7a55"' + U + '/><rect x="28" y="8" width="7" height="116" fill="#2f5f44"' + U + '/><rect x="142" y="-4" width="10" height="128" fill="#3f7a55"' + U + '/>' +
            '<path d="M12,30 h10 M12,66 h10 M12,100 h10 M28,44 h7 M28,84 h7 M142,22 h10 M142,58 h10 M142,94 h10" fill="none"' + U + '/>' +
            '<rect x="50" y="52" width="9" height="62" fill="#d1493a"' + U + '/><rect x="101" y="52" width="9" height="62" fill="#d1493a"' + U + '/>' +
            '<path d="M38,44 Q80,36 122,44 L119,56 Q80,48 41,56Z" fill="#d1493a"' + U + '/><rect x="46" y="64" width="68" height="7" fill="#d1493a"' + U + '/>' +
            '<rect x="67" y="74" width="10" height="15" rx="4" fill="#ffc531"' + U + '/><rect x="84" y="74" width="10" height="15" rx="4" fill="#ffc531"' + U + '/>' +
            '<rect x="20" y="78" width="124" height="8" rx="4" fill="#e8f4f0" opacity=".22"/><rect x="-6" y="92" width="150" height="12" rx="6" fill="#e8f4f0" opacity=".4"/><rect x="30" y="106" width="140" height="11" rx="5" fill="#e8f4f0" opacity=".5"/>',
        himmel: '<rect width="160" height="120" fill="#2a6aa8"/><rect y="72" width="160" height="48" fill="#4f93c9"/>' +
            '<circle cx="134" cy="22" r="22" fill="#ffe27a" opacity=".3"/><circle cx="134" cy="22" r="12" fill="#ffe27a"/>' +
            '<path d="M56,80 L70,100 H90 L104,80" fill="none" stroke="#0e1420" stroke-width="4" stroke-linejoin="round"/><path d="M73,100 L80,113 L87,100Z" fill="#ff8a1e"' + U + '/>' +
            '<path d="M80,40 V14" fill="none"' + U + '/><circle cx="80" cy="12" r="4" fill="#ff5a3c"' + U + '/>' +
            '<path d="M54,66 Q80,28 106,66Z" fill="#bfe9ff"' + U + '/><path d="M34,66 H126 L114,80 H46Z" fill="#9aa7b8"' + U + '/>' +
            '<path d="M112,50 q12,-14 22,-2 l-13,10Z" fill="#eceff4"' + U + '/><circle cx="62" cy="73" r="3" fill="#ffc531"/><circle cx="80" cy="73" r="3" fill="#ffc531"/><circle cx="98" cy="73" r="3" fill="#ffc531"/>' +
            '<g fill="#fff" opacity=".92"><circle cx="14" cy="110" r="14"/><circle cx="36" cy="104" r="17"/><circle cx="124" cy="106" r="16"/><circle cx="148" cy="112" r="14"/><rect y="110" width="160" height="12"/><circle cx="62" cy="116" r="10"/><circle cx="100" cy="116" r="10"/></g>',
        stern: '<rect width="160" height="120" fill="#0b0a26"/><circle cx="44" cy="38" r="42" fill="#b446dc" opacity=".24"/><circle cx="122" cy="84" r="38" fill="#28c8dc" opacity=".2"/>' +
            '<g fill="#fff"><circle cx="14" cy="16" r="1.6"/><circle cx="36" cy="92" r="1.3"/><circle cx="142" cy="18" r="1.8"/><circle cx="150" cy="56" r="1.2"/><circle cx="22" cy="60" r="1.2"/><circle cx="120" cy="8" r="1.2"/><circle cx="10" cy="104" r="1.5"/></g>' +
            '<path d="M50,116 L62,96 H98 L110,116Z" fill="#6b7690"' + U + '/>' +
            '<circle cx="80" cy="56" r="29" fill="#29e6ff" opacity=".4"/><circle cx="80" cy="56" r="17" fill="#fff" opacity=".4"/>' +
            '<circle cx="80" cy="56" r="36" fill="none" stroke="#0e1420" stroke-width="15"/><circle cx="80" cy="56" r="36" fill="none" stroke="#d8bd6c" stroke-width="9" stroke-dasharray="19.6 3"/>' +
            '<path d="M80,42 L84,52 L95,53 L87,60 L89,71 L80,65 L71,71 L73,60 L65,53 L76,52Z" fill="#ffe27a"' + U + '/>'
    };
    function szene(id) { return !SZENE[id] ? F.svg(id) : '<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (SZENE[id] || '') + '</svg>'; }

    /* Lage der Stationen in Prozent der Kartenflaeche: quer steigt der Weg von links unten nach rechts oben, hoch im Zickzack von
       unten nach oben. Das Tor eines Gebiets steht am Eingang der naechsten Station (Stilblatt rueckt es an deren Ecke),
       das letzte am Ende des Wegs (ziel). */
    var WEG = {
        quer: { orte: [[10, 57], [29, 72], [48, 49], [66, 31], [82, 18]], ziel: [93, 26] },
        hoch: { orte: [[26, 84], [72, 68], [27, 52], [72, 35], [40, 15]], ziel: [80, 13] }
    };
    function punkte(l) { return l.map(function (p) { return (Math.round(p[0] * 10) / 10) + ',' + (Math.round(p[1] * 10) / 10); }).join(' '); }
    function wegHtml(k, g, seite) {
        var hier = k.gebiet - seite * JE;                /* Station auf dieser Kartenseite */
        function eins(form, klasse) {
            var w = WEG[form], ganz = w.orte.concat([w.ziel]), licht, a, b, f;
            if (fertig() || hier >= JE) { licht = ganz; } else {
                /* der Weg leuchtet bis zur Station, an der er steht, und mit jedem Einsatz ein Stueck weiter auf das Tor zu */
                a = w.orte[hier]; b = ganz[hier + 1]; f = Math.min(1, k.mission / g.missionen) * (hier + 1 < w.orte.length ? 0.6 : 0.8);
                licht = w.orte.slice(0, hier + 1).concat(f > 0 ? [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]] : []);
            }
            return '<g class="' + klasse + '"><polyline class="grund" points="' + punkte(ganz) + '"/><polyline class="tupfen" points="' + punkte(ganz) + '"/>' +
                (licht.length > 1 ? '<polyline class="glut" points="' + punkte(licht) + '"/><polyline class="licht" points="' + punkte(licht) + '"/>' : '') + '</g>';
        }
        return '<svg class="wl-pfad" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + eins('quer', 'quer') + eins('hoch', 'hoch') + '</svg>';
    }
    function lage(form, i) { return WEG[form].orte[i] || WEG[form].ziel; }
    function lageStil(i) { var q = lage('quer', i), h = lage('hoch', i); return ' style="--x:' + q[0] + ';--y:' + q[1] + ';--px:' + h[0] + ';--py:' + h[1] + '"'; }

    LB.app.registriere('karte', function (B, daten) {
        /* Eine Seite je Kapitel. Offen sind die Seiten bis zu der, auf der er gerade ist; Pfeile blaettern zurueck und vor. */
        var bis = fertig() ? KAPITEL.length - 1 : aktuell().kapitel, dran = aktuell().kapitel;
        var seite = daten && daten.seite >= 0 ? Math.min(daten.seite, bis) : dran, ab = seite * JE;
        var k = K(), offen = torOffen(), g = aktuell(), alles = fertig(), hier = GEBIETE.map(function (x) { return x.id; }).indexOf(g.id) - ab, s = '', j;
        var orte = GEBIETE.slice(ab, ab + JE).map(function (x, i) {
            var geschafft = alles || ab + i < k.gebiet, da = i === hier, p = '';
            if (da) { for (j = 0; j < g.missionen; j++) { p += '<i class="' + (j < k.mission ? 'voll' : '') + (g.fund === j + 1 && j >= k.mission ? ' fund' : '') + '"></i>'; } }
            return '<div class="wl-ort wl-' + x.id + (geschafft ? ' fertig' : '') + (da ? ' hier' : '') + (da && g.stoerung ? ' stoer' : '') + '"' + lageStil(i) + '>' +
                '<div class="wl-bild">' + szene(x.id) + '</div>' +
                (geschafft && !(da && g.stoerung) ? '<div class="wl-haken">✔</div>' : '') + (da && g.stoerung ? '<div class="wl-warn"><span>⚠️</span></div>' : '') +
                '<b>' + LB.esc(x.n) + '</b>' + (da ? '<div class="ka-punkte">' + p + '</div><div class="wl-rob">' + LB.robot.svg(LB.stand.robot, { klasse: 'rb-idle' }) + '</div>' : '') + '</div>';
        }).join('');
        /* Krakel wartet am naechsten Tor; bei einer Stoerung steht das kleine Tor gleich neben der Station, Krakel hilft mit */
        s = '<div class="wl-tor' + (offen ? ' da' : '') + (g.stoerung ? ' bei' : (hier + 1 < JE ? ' vor' : ' ende')) + '"' + lageStil(g.stoerung ? hier : hier + 1) + '>' +
            '<div class="wl-bogen"><svg viewBox="0 0 60 64" aria-hidden="true"><path d="M5,62 V28 Q30,-8 55,28 V62Z" fill="#7a5a36"' + U + '/><path d="M30,8 V62 M5,36 H55" fill="none"' + U + '/>' +
            '<rect x="21" y="34" width="18" height="15" rx="3" fill="#ffc531"' + U + '/><path d="M25,34 v-5 q5,-7 10,0 v5" fill="none"' + U + '/></svg></div>' +
            '<div class="wl-krakel">' + krakel(g.stoerung ? 'kr-freund' : 'kr-frech', gaunerVon(g)) + '</div></div>';
        if (seite !== dran) { s = ''; }
        s += (seite > 0 ? '<button class="rund wl-blatt wl-vorige" data-seite="' + (seite - 1) + '" aria-label="Karte davor">◀</button>' : '') +
            (seite < bis ? '<button class="rund wl-blatt wl-naechste" data-seite="' + (seite + 1) + '" aria-label="Karte danach">▶</button>' : '');
        B.innerHTML = '<div class="karte-s wl wl-k' + (seite + 1) + (alles ? ' wl-heil' : '') + '"><div class="wl-himmel"></div><div class="ka-oben"><button class="rund ka-raus" aria-label="Zurück">✕</button><h2>' +
            LB.esc(seite !== dran ? KAPITEL[seite].n : (g.stoerung ? 'Störung ' + g.ort + '!' : g.n)) + '</h2></div><div class="wl-karte">' + wegHtml(k, g, seite) + orte + s + '</div><div class="ka-unten">' +
            (offen ? '<button class="knopf los" data-tor="1"><span class="ic">🚪</span><span class="wort">Zum Tor</span></button>'
                : '<button class="knopf los" data-los="1"><span class="ic">▶</span><span class="wort">Los</span></button>') + '</div></div>';
        if (offen && seite === dran && !(LB.heute && LB.heute.muede())) { setTimeout(function () { if (LB.app.aktuell() === 'karte') { LB.fx.sag(g.tor + ' Knack das Schloss!', { dauer: 4200 }); } }, 500); }
        B.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) { return; }
            LB.ton.spiel('klick');
            if (b.classList.contains('ka-raus')) { return LB.app.zeige('hangar'); }
            if (b.dataset.seite) { return LB.app.zeige('karte', { seite: parseInt(b.dataset.seite, 10) }); }
            if (b.dataset.los) { return LB.app.zeige('mission'); }
            if (b.dataset.tor) {
                /* Feierabend gilt auch am Tor (wie bei "Los" → mission): der Roboter schlaeft, das Tor wartet bis morgen */
                if (LB.heute && LB.heute.muede()) {
                    LB.app.zeige('hangar');
                    return LB.fx.sag('Dein Roboter schläft. Morgen geht es weiter!', { dauer: 3200 });
                }
                var tor = LB.spiele.hol('tor');
                if (tor && LB.spiele.bereit(tor)) { return LB.app.zeige('tor'); }
                gebietFertig(); return LB.app.weiter();        /* kein Tor-Spiel moeglich (zu wenige Buchstaben): Tor geht so auf */
            }
        });
    });

    /* ---------- Siegesfeier nach einem Gebiet, kurze Feier nach einer Stoerung ---------- */
    LB.app.registriere('sieg', function (B) {
        var k = K(), g = GEBIETE.filter(function (x) { return x.id === k.feier; })[0], S = LB.stand, stoer = k.feierArt === 'stoerung', wer = gaunerVon(g), ende = !!g && g.crew[0] === wer;
        function zu() { k.feier = null; k.feierArt = null; }
        if (!g) { zu(); return LB.app.weiter(); }
        var crew = (k.crew || []).map(function (n) {
            var x = GEBIETE.filter(function (y) { return y.crew[0] === n; })[0];
            if (GAUNER[n] || !x) { return '<div class="sg-crew">' + krakel('kr-freund', n) + '<b>' + LB.esc(n) + '</b></div>'; }
            var c = LB.robot.standard(); c.farben = { c1: x.crew[1], c2: '#eceff4', c3: '#29e6ff' };
            return '<div class="sg-crew">' + LB.robot.svg(c, { klasse: 'rb-jubel' }) + '<b>' + LB.esc(n) + '</b></div>';
        }).join('');
        if (stoer) { crew = '<div class="sg-crew">' + krakel('kr-freund', wer) + '<b>' + wer + '</b></div>'; }
        B.innerHTML = '<div class="sieg' + (stoer ? ' sg-stoer' : '') + '"><div class="strahlen"></div><h2>' + (stoer ? 'Störung behoben!' : (ende ? KAPITEL[g.kapitel].ende : LB.esc(g.n) + ' geschafft!')) + '</h2>' +
            '<div class="sg-reihe"><div class="sg-ich">' + LB.robot.svg(S.robot, { klasse: 'rb-jubel' }) + '</div>' + crew + '</div>' +
            '<p class="sg-text">' + (stoer ? LB.esc(g.n) + ': alles läuft wieder. ' + wer + ' hat mitgeholfen!'
                : (ende ? wer + ' ist jetzt nett. ' + GAUNER[wer].er + ' gehört zum Team!' : LB.esc(g.crew[0]) + ' kommt ins Team! ' + wer + ' flitzt davon.')) + '</p>' +
            '<div class="reihe">' + (!stoer && LB.drucken && LB.drucken.urkunde ? '<button class="knopf" data-urkunde="1"><span class="ic">📜</span><span class="wort">Urkunde</span></button>' : '') +
            '<button class="knopf los" data-w="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div></div>';
        LB.ton.spiel(stoer ? 'kapsel' : 'jubel'); LB.fx.konfetti();
        if (!stoer) { setTimeout(function () { if (LB.app.aktuell() === 'sieg') { LB.ton.spiel('kapsel'); LB.fx.konfetti(); } }, 1200); }
        B.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) { return; }
            if (b.dataset.urkunde) { return LB.drucken.urkunde(g); }
            zu(); LB.speicher.sichern(); LB.ton.spiel('klick'); LB.app.weiter();
        });
    });

    /* Ein neues Kapitel beginnt: drei Bilder erzaehlen, wohin es geht und wer dort Unsinn macht (Bildschirm 'kapitel' in mod/intro.js), einmal je Kapitel */
    LB.app.vorHangar(function () {
        var k = K(), g = aktuell(), nr = g && !g.stoerung ? g.kapitel : 0;
        return nr && !(k.kapitel >= nr) ? { schirm: 'kapitel', daten: { nr: nr } } : null;
    });

    LB.hangar.knopf({ bild: '🗺️', wort: 'Karte', klick: function () { LB.app.zeige('karte'); }, marke: function () { return torOffen() ? '!' : ''; } });

    LB.kampagne = {
        KAPITEL: KAPITEL, gauner: function () { return gaunerVon(aktuell()); }, gaunerVon: gaunerVon,
        GEBIETE: GEBIETE, STOERUNGEN: STOERUNGEN, WELT: WELT, aktuell: aktuell, torOffen: torOffen, rundeFertig: rundeFertig, gebietFertig: gebietFertig, stand: K,
        fertig: fertig,                 /* alle Gebiete geschafft (es laufen Stoerungen) */
        kulisse: kulisse,               /* Klasse am <body> und Pannen-Liste jetzt nach dem Stand setzen (sonst bei jedem Bildschirmwechsel) */
        spruch: spruch,                 /* fuer den Rahmen: Pikos Satz zu Beginn dieser Lese-Runde oder '' */
        gast: gastZeig                  /* Krakel jetzt zeigen: 'auftritt' | 'guck', opt { kante, platz, bleib } – liefert das Element oder null */
    };
})();
