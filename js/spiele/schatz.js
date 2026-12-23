/* Lese-Spiel "Schatzkarte" (Satzstufe): Krakel hat das Schrauben-Paket versteckt. Ein abgerissener Zettel sagt in einem
   kurzen Satz, wo: "Im Fass." – "Unter dem Sofa." – "In der roten Kiste." – "Es ist nicht im Fass. Es ist im Rohr."
   Die Szene zeigt Dinge mit Namensschild und sechs gleich aussehende Verstecke (Leuchtringe: in, auf, unter, hinter, neben).
   Nur wer den Satz liest, weiss, welcher Ring es ist. Falscher Ring = harmlose Panne, der Ring ist danach leer.
   Drei Schwierigkeiten: 1 = zwei Woerter (nur das Ding zaehlt), 2 = Lage oder Farbe (Ding UND Lage / Farbe zaehlen),
   3 = zwei Saetze mit "nicht". Die Schwierigkeit steigt und faellt mit dem Erfolg (LB.stand.schatz).
   Vertrag: README.md, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;

    var ANSAGE = 'Wo steckt das Paket? Der Zettel verrät es. Tippe auf das Versteck.';
    var INTRO = 'Krakel hat das Schrauben-Paket versteckt! Der Zettel sagt, wo.';

    /* ---------- Farben ---------- */
    var FARBEN = {
        rot: ['#ea4a3c', '#a82a20'], blau: ['#3f86ea', '#2253a8'], gelb: ['#f7c92f', '#b98b0c'], gruen: ['#40c25e', '#1f7d38'],
        holz: ['#c4844a', '#855020'], stahl: ['#93a1b8', '#5c6881'], lila: ['#9d6be0', '#663ca9'], orange: ['#ff9a3c', '#c2651a'],
        tuerkis: ['#35c1b8', '#1b837d'], rosa: ['#f28fc2', '#b85a8c']
    };
    var BUNT = ['rot', 'blau', 'gelb', 'gruen'];
    var FARBWORT = { rot: 'roten', blau: 'blauen', gelb: 'gelben', gruen: 'grünen' };

    /* ---------- Dinge der Szene ----------
       Gezeichnet in einem Kasten 300 x 270 (Boden bei y = 238). n = Name auf dem Schild, a = Geschlecht (fuer den Wem-Fall),
       f = Farbe ohne Farbwort, bunt = darf rot / blau / gelb / gruen sein, p = Mitte des Verstecks je Lage,
       vorn = auch "unter" liegt vor der Zeichnung (sonst schauen "hinter" und "unter" nur halb hervor).
       Klassen: f / f2 = Farbe hell / dunkel, sm = Metall, sd = dunkel, sh = Glanz, sl = nur Linie, st = Glas, sy = Licht. */
    var ORTE = {
        fass: { n: 'Fass', a: 'n', f: 'holz', bunt: true, p: { 'in': [150, 166], auf: [150, 74], hinter: [228, 150], neben: [38, 204] },
            svg: '<path class="f" d="M96,100 Q74,164 96,228 L204,228 Q226,164 204,100Z"/><path class="sh" d="M106,110 Q92,164 106,218 L119,218 Q107,164 119,110Z"/>' +
                '<path class="sm" d="M89,122 L211,122 L214,138 L86,138Z"/><path class="sm" d="M86,190 L214,190 L211,206 L89,206Z"/>' +
                '<ellipse class="f2" cx="150" cy="100" rx="54" ry="12"/><ellipse class="sd" cx="150" cy="101" rx="42" ry="7"/>' },
        kiste: { n: 'Kiste', a: 'f', f: 'holz', bunt: true, p: { 'in': [150, 168], auf: [150, 82], hinter: [230, 150], neben: [38, 204] },
            svg: '<rect class="f" x="84" y="108" width="132" height="120" rx="6"/><path class="sl" d="M117,134 L117,202 M150,134 L150,202 M183,134 L183,202"/>' +
                '<rect class="f2" x="84" y="108" width="132" height="24" rx="6"/><rect class="f2" x="84" y="204" width="132" height="24" rx="6"/>' +
                '<path class="sh" d="M94,113 L206,113 L206,119 L94,119Z"/><circle class="sm" cx="97" cy="120" r="4"/><circle class="sm" cx="203" cy="120" r="4"/>' +
                '<circle class="sm" cx="97" cy="216" r="4"/><circle class="sm" cx="203" cy="216" r="4"/>' },
        sofa: { n: 'Sofa', a: 'n', f: 'lila', bunt: true, p: { auf: [150, 142], unter: [150, 234], hinter: [248, 138], neben: [30, 206], am: [30, 206] },
            svg: '<rect class="sd" x="84" y="202" width="14" height="34" rx="3"/><rect class="sd" x="202" y="202" width="14" height="34" rx="3"/>' +
                '<rect class="f2" x="78" y="90" width="144" height="88" rx="18"/><path class="sh" d="M94,100 L206,100 L206,108 L94,108Z"/>' +
                '<rect class="f" x="72" y="156" width="156" height="50" rx="14"/><path class="sl" d="M150,160 L150,202"/>' +
                '<rect class="f" x="58" y="130" width="34" height="78" rx="14"/><rect class="f" x="208" y="130" width="34" height="78" rx="14"/>' },
        tor: { n: 'Tor', a: 'n', f: 'holz', p: { 'in': [150, 182], auf: [150, 62], hinter: [252, 130], neben: [30, 206], am: [30, 206] },
            svg: '<rect class="sm" x="62" y="76" width="26" height="160" rx="4"/><rect class="sm" x="212" y="76" width="26" height="160" rx="4"/>' +
                '<rect class="sm" x="56" y="64" width="38" height="16" rx="4"/><rect class="sm" x="206" y="64" width="38" height="16" rx="4"/>' +
                '<path class="f" d="M88,108 Q150,82 212,108 L212,234 L88,234Z"/><path class="sl" d="M119,99 L119,234 M150,95 L150,234 M181,99 L181,234"/>' +
                '<path class="f2" d="M88,138 L212,138 L212,152 L88,152Z"/><path class="f2" d="M88,196 L212,196 L212,210 L88,210Z"/>' +
                '<circle class="sm" cx="140" cy="174" r="6"/><circle class="sm" cx="160" cy="174" r="6"/>' },
        tonne: { n: 'Tonne', a: 'f', f: 'stahl', bunt: true, p: { 'in': [150, 176], auf: [150, 62], hinter: [218, 152], neben: [38, 204] },
            svg: '<path class="f" d="M96,118 L204,118 L194,230 L106,230Z"/><path class="sl" d="M124,132 L128,218 M150,132 L150,218 M176,132 L172,218"/>' +
                '<path class="sh" d="M104,126 L115,126 L121,222 L112,222Z"/><rect class="f2" x="86" y="100" width="128" height="20" rx="9"/>' +
                '<rect class="sm" x="132" y="86" width="36" height="16" rx="7"/>' },
        rohr: { n: 'Rohr', a: 'n', f: 'stahl', p: { 'in': [88, 150], auf: [158, 88], unter: [150, 228] },
            svg: '<rect class="sd" x="96" y="180" width="14" height="56" rx="3"/><rect class="sd" x="196" y="180" width="14" height="56" rx="3"/>' +
                '<rect class="f" x="72" y="116" width="164" height="68" rx="10"/><path class="sh" d="M92,124 L228,124 L228,134 L92,134Z"/>' +
                '<rect class="f2" x="204" y="108" width="18" height="84" rx="5"/><ellipse class="f2" cx="78" cy="150" rx="22" ry="40"/><ellipse class="sd" cx="78" cy="150" rx="13" ry="28"/>' },
        regal: { n: 'Regal', a: 'n', f: 'holz', p: { 'in': [150, 154], auf: [150, 46], hinter: [232, 120], neben: [38, 204] },
            svg: '<rect class="f" x="82" y="72" width="136" height="164" rx="6"/><rect class="sd" x="94" y="84" width="112" height="40" rx="3"/>' +
                '<rect class="sd" x="94" y="134" width="112" height="40" rx="3"/><rect class="sd" x="94" y="184" width="112" height="40" rx="3"/>' +
                '<rect class="sm" x="102" y="98" width="20" height="26" rx="2"/><rect class="st" x="126" y="104" width="14" height="20" rx="2"/>' +
                '<circle class="sy" cx="186" cy="210" r="12"/><rect class="sm" x="104" y="204" width="34" height="20" rx="3"/>' },
        lampe: { n: 'Lampe', a: 'f', f: 'rosa', vorn: true, p: { unter: [150, 178], neben: [52, 204] },
            svg: '<path class="lk" d="M112,116 L188,116 L232,236 L68,236Z"/><ellipse class="sd" cx="150" cy="232" rx="42" ry="9"/>' +
                '<rect class="sm" x="145" y="112" width="10" height="120" rx="3"/><path class="f" d="M102,116 L198,116 L176,58 L124,58Z"/>' +
                '<path class="sh" d="M116,108 L129,68 L139,68 L128,108Z"/>' },
        eimer: { n: 'Eimer', a: 'm', f: 'stahl', bunt: true, p: { 'in': [150, 186], hinter: [226, 164], neben: [36, 204] },
            svg: '<path class="sl" d="M92,130 Q150,38 208,130"/><path class="f" d="M88,130 L212,130 L198,230 L102,230Z"/>' +
                '<path class="sh" d="M99,144 L111,144 L119,222 L109,222Z"/><ellipse class="f2" cx="150" cy="130" rx="62" ry="12"/><ellipse class="sd" cx="150" cy="131" rx="50" ry="7"/>' },
        auto: { n: 'Auto', a: 'n', f: 'orange', bunt: true, p: { 'in': [153, 134], unter: [153, 236], hinter: [252, 152], neben: [30, 206] },
            svg: '<path class="f" d="M100,152 L116,106 L190,106 L210,152Z"/><path class="st" d="M113,148 L125,116 L148,116 L148,148Z"/><path class="st" d="M157,148 L157,116 L183,116 L197,148Z"/>' +
                '<rect class="f" x="68" y="148" width="172" height="52" rx="16"/><path class="sh" d="M86,156 L222,156 L222,163 L86,163Z"/><circle class="sy" cx="230" cy="170" r="6"/>' +
                '<circle class="sd" cx="108" cy="206" r="22"/><circle class="sm" cx="108" cy="206" r="9"/><circle class="sd" cx="200" cy="206" r="22"/><circle class="sm" cx="200" cy="206" r="9"/>' },
        tisch: { n: 'Tisch', a: 'm', f: 'holz', bunt: true, p: { auf: [150, 88], unter: [150, 198], neben: [28, 206] },
            svg: '<rect class="f2" x="80" y="136" width="14" height="100" rx="3"/><rect class="f2" x="206" y="136" width="14" height="100" rx="3"/>' +
                '<rect class="f" x="62" y="118" width="176" height="22" rx="6"/><path class="sh" d="M72,123 L228,123 L228,128 L72,128Z"/>' },
        topf: { n: 'Topf', a: 'm', f: 'tuerkis', bunt: true, p: { 'in': [150, 190], hinter: [228, 200], neben: [28, 206] },
            svg: '<rect class="sm" x="60" y="156" width="30" height="16" rx="7"/><rect class="sm" x="210" y="156" width="30" height="16" rx="7"/>' +
                '<rect class="f" x="86" y="138" width="128" height="94" rx="16"/><path class="sh" d="M98,154 L110,154 L110,220 L98,220Z"/>' +
                '<rect class="f2" x="78" y="126" width="144" height="18" rx="8"/><ellipse class="sd" cx="150" cy="129" rx="56" ry="5"/>' },
        /* frueh lesbar (Stand um Weihnachten der 1. Klasse) */
        dose: { n: 'Dose', a: 'f', f: 'stahl', bunt: true, p: { 'in': [150, 172], auf: [150, 80], hinter: [226, 156], neben: [42, 204] },
            svg: '<rect class="f" x="102" y="108" width="96" height="126" rx="12"/><path class="sh" d="M112,126 L125,126 L125,218 L112,218Z"/>' +
                '<rect class="sm" x="97" y="220" width="106" height="15" rx="6"/><rect class="sm" x="97" y="100" width="106" height="17" rx="7"/><ellipse class="sd" cx="150" cy="102" rx="42" ry="7"/>' },
        truhe: { n: 'Truhe', a: 'f', f: 'holz', bunt: true, p: { 'in': [150, 190], auf: [150, 76], hinter: [240, 140], neben: [30, 206] },
            svg: '<path class="f2" d="M76,150 Q76,92 150,92 Q224,92 224,150Z"/><rect class="f" x="76" y="148" width="148" height="86" rx="6"/><path class="sh" d="M88,156 L212,156 L212,163 L88,163Z"/>' +
                '<path class="sm" d="M96,102 L110,97 L110,234 L96,234Z"/><path class="sm" d="M190,97 L204,102 L204,234 L190,234Z"/><rect class="sm" x="136" y="138" width="28" height="30" rx="5"/><circle class="sd" cx="150" cy="152" r="5"/>' },
        hut: { n: 'Hut', a: 'm', f: 'lila', bunt: true, vorn: true, p: { unter: [150, 226], auf: [150, 84], hinter: [228, 146], neben: [28, 206] },
            svg: '<path class="f" d="M100,214 L108,112 Q150,98 192,112 L200,214Z"/><path class="sh" d="M112,120 L124,116 L118,186 L107,186Z"/>' +
                '<path class="sd" d="M102,184 L198,184 L200,208 L100,208Z"/><ellipse class="f2" cx="150" cy="216" rx="94" ry="17"/>' },
        hose: { n: 'Hose', a: 'f', f: 'blau', bunt: true, p: { 'in': [150, 124], hinter: [232, 128], neben: [32, 204] },
            svg: '<path class="f" d="M94,86 L206,86 L220,234 L168,234 L150,146 L132,234 L80,234Z"/><path class="sl" d="M150,100 L150,146 M100,112 Q116,120 118,100 M200,112 Q184,120 182,100"/>' +
                '<rect class="f2" x="90" y="76" width="120" height="18" rx="6"/><rect class="sm" x="140" y="75" width="20" height="20" rx="4"/>' },
        turm: { n: 'Turm', a: 'm', f: 'stahl', p: { 'in': [150, 194], hinter: [226, 130], neben: [38, 204], am: [38, 204] },
            svg: '<path class="f" d="M102,92 L198,92 L210,236 L90,236Z"/><path class="sh" d="M110,104 L122,104 L114,226 L101,226Z"/>' +
                '<path class="f2" d="M88,60 H110 V74 H128 V60 H172 V74 H190 V60 H212 V96 H88Z"/><rect class="sd" x="138" y="110" width="24" height="34" rx="12"/>' +
                '<path class="sl" d="M170,160 h26 M104,160 h24 M176,206 h28 M98,200 h22"/><path class="sd" d="M122,236 V188 Q150,154 178,188 V236Z"/>' },
        ofen: { n: 'Ofen', a: 'm', f: 'rosa', p: { 'in': [150, 172], hinter: [226, 130], neben: [36, 204], am: [36, 204] },
            svg: '<rect class="sm" x="172" y="34" width="22" height="60" rx="4"/><rect class="sd" x="92" y="222" width="18" height="16" rx="3"/><rect class="sd" x="190" y="222" width="18" height="16" rx="3"/>' +
                '<rect class="f" x="80" y="92" width="140" height="134" rx="14"/><rect class="f2" x="72" y="84" width="156" height="18" rx="7"/><path class="sh" d="M92,112 L104,112 L104,212 L92,212Z"/>' +
                '<rect class="sd" x="112" y="134" width="76" height="72" rx="10"/><circle class="sm" cx="124" cy="118" r="6"/><circle class="sm" cx="150" cy="118" r="6"/><circle class="sm" cx="176" cy="118" r="6"/>' },
        nest: { n: 'Nest', a: 'n', f: 'holz', p: { 'in': [150, 166], hinter: [238, 138], neben: [28, 206], am: [28, 206] },
            svg: '<ellipse class="sd" cx="150" cy="172" rx="78" ry="16"/><path class="f" d="M66,170 Q150,206 234,170 Q230,236 150,236 Q70,236 66,170Z"/>' +
                '<path class="sl" d="M80,196 Q150,222 220,196 M92,214 Q150,234 208,214 M70,182 L54,174 M230,182 L248,172 M96,222 L80,232 M206,222 L222,232"/>' }
    };

    /* Ortsangabe im Wem-Fall: "im Fass", "in der roten Kiste", "unter dem Sofa" */
    var PRAEP = { 'in': ['im', 'in der'], auf: ['auf dem', 'auf der'], unter: ['unter dem', 'unter der'], hinter: ['hinter dem', 'hinter der'], neben: ['neben dem', 'neben der'], am: ['am', 'an der'] };
    function wo(typ, rel, farbe) {
        var o = ORTE[typ];
        return PRAEP[rel][o.a === 'f' ? 1 : 0] + (farbe ? ' ' + FARBWORT[farbe] : '') + ' ' + o.n;
    }

    /* ---------- Saetze ----------
       [ feste ID, Schwierigkeit, Art der Szene, Satz, Ziel "ding lage [farbe]", bei "nicht": das ausgeschlossene Versteck ]
       Art: ort = nur das Ding zaehlt | lage = Ding und Lage zaehlen | farbe = Ding und Farbe zaehlen */
    var SAETZE = [
        ['sz-im-fass', 1, 'ort', 'Im Fass.', 'fass in'],
        ['sz-im-rohr', 1, 'ort', 'Im Rohr.', 'rohr in'],
        ['sz-im-regal', 1, 'ort', 'Im Regal.', 'regal in'],
        ['sz-im-eimer', 1, 'ort', 'Im Eimer.', 'eimer in'],
        ['sz-im-auto', 1, 'ort', 'Im Auto.', 'auto in'],
        ['sz-im-topf', 1, 'ort', 'Im Topf.', 'topf in'],
        ['sz-in-kiste', 1, 'ort', 'In der Kiste.', 'kiste in'],
        ['sz-in-tonne', 1, 'ort', 'In der Tonne.', 'tonne in'],
        ['sz-im-tor', 1, 'ort', 'Im Tor.', 'tor in'],
        ['sz-in-dose', 1, 'ort', 'In der Dose.', 'dose in'],
        ['sz-in-truhe', 1, 'ort', 'In der Truhe.', 'truhe in'],
        ['sz-in-hose', 1, 'ort', 'In der Hose.', 'hose in'],
        ['sz-im-nest', 1, 'ort', 'Im Nest.', 'nest in'],
        ['sz-im-turm', 1, 'ort', 'Im Turm.', 'turm in'],
        ['sz-im-ofen', 1, 'ort', 'Im Ofen.', 'ofen in'],

        /* "Im" oder "Am"? Ein einziger Buchstabe entscheidet – und es geht schon ohne "der" und "dem" (Buchstabenheft 2) */
        ['sz-am-tor', 2, 'lage', 'Am Tor.', 'tor am'],
        ['sz-am-nest', 2, 'lage', 'Am Nest.', 'nest am'],
        ['sz-am-turm', 2, 'lage', 'Am Turm.', 'turm am'],
        ['sz-am-ofen', 2, 'lage', 'Am Ofen.', 'ofen am'],
        ['sz-am-sofa', 2, 'lage', 'Am Sofa.', 'sofa am'],

        ['sz-auf-sofa', 2, 'lage', 'Auf dem Sofa.', 'sofa auf'],
        ['sz-unter-sofa', 2, 'lage', 'Unter dem Sofa.', 'sofa unter'],
        ['sz-hinter-sofa', 2, 'lage', 'Hinter dem Sofa.', 'sofa hinter'],
        ['sz-neben-sofa', 2, 'lage', 'Neben dem Sofa.', 'sofa neben'],
        ['sz-auf-tisch', 2, 'lage', 'Auf dem Tisch.', 'tisch auf'],
        ['sz-unter-tisch', 2, 'lage', 'Unter dem Tisch.', 'tisch unter'],
        ['sz-neben-tisch', 2, 'lage', 'Neben dem Tisch.', 'tisch neben'],
        ['sz-auf-tor', 2, 'lage', 'Auf dem Tor.', 'tor auf'],
        ['sz-hinter-tor', 2, 'lage', 'Hinter dem Tor.', 'tor hinter'],
        ['sz-neben-tor', 2, 'lage', 'Neben dem Tor.', 'tor neben'],
        ['sz-auf-fass', 2, 'lage', 'Auf dem Fass.', 'fass auf'],
        ['sz-hinter-fass', 2, 'lage', 'Hinter dem Fass.', 'fass hinter'],
        ['sz-neben-fass', 2, 'lage', 'Neben dem Fass.', 'fass neben'],
        ['sz-unter-auto', 2, 'lage', 'Unter dem Auto.', 'auto unter'],
        ['sz-hinter-auto', 2, 'lage', 'Hinter dem Auto.', 'auto hinter'],
        ['sz-neben-auto', 2, 'lage', 'Neben dem Auto.', 'auto neben'],
        ['sz-auf-regal', 2, 'lage', 'Auf dem Regal.', 'regal auf'],
        ['sz-hinter-regal', 2, 'lage', 'Hinter dem Regal.', 'regal hinter'],
        ['sz-neben-regal', 2, 'lage', 'Neben dem Regal.', 'regal neben'],
        ['sz-auf-tonne', 2, 'lage', 'Auf der Tonne.', 'tonne auf'],
        ['sz-hinter-tonne', 2, 'lage', 'Hinter der Tonne.', 'tonne hinter'],
        ['sz-neben-tonne', 2, 'lage', 'Neben der Tonne.', 'tonne neben'],
        ['sz-unter-lampe', 2, 'lage', 'Unter der Lampe.', 'lampe unter'],
        ['sz-neben-lampe', 2, 'lage', 'Neben der Lampe.', 'lampe neben'],
        ['sz-auf-kiste', 2, 'lage', 'Auf der Kiste.', 'kiste auf'],
        ['sz-hinter-kiste', 2, 'lage', 'Hinter der Kiste.', 'kiste hinter'],
        ['sz-neben-kiste', 2, 'lage', 'Neben der Kiste.', 'kiste neben'],
        ['sz-hinter-eimer', 2, 'lage', 'Hinter dem Eimer.', 'eimer hinter'],
        ['sz-neben-eimer', 2, 'lage', 'Neben dem Eimer.', 'eimer neben'],
        ['sz-auf-rohr', 2, 'lage', 'Auf dem Rohr.', 'rohr auf'],
        ['sz-unter-rohr', 2, 'lage', 'Unter dem Rohr.', 'rohr unter'],
        ['sz-hinter-topf', 2, 'lage', 'Hinter dem Topf.', 'topf hinter'],
        ['sz-neben-topf', 2, 'lage', 'Neben dem Topf.', 'topf neben'],
        ['sz-unter-hut', 2, 'lage', 'Unter dem Hut.', 'hut unter'],
        ['sz-hinter-hut', 2, 'lage', 'Hinter dem Hut.', 'hut hinter'],
        ['sz-hinter-dose', 2, 'lage', 'Hinter der Dose.', 'dose hinter'],
        ['sz-hinter-truhe', 2, 'lage', 'Hinter der Truhe.', 'truhe hinter'],
        ['sz-hinter-hose', 2, 'lage', 'Hinter der Hose.', 'hose hinter'],
        ['sz-hinter-nest', 2, 'lage', 'Hinter dem Nest.', 'nest hinter'],

        ['sz-rot-kiste', 2, 'farbe', 'In der roten Kiste.', 'kiste in rot'],
        ['sz-blau-kiste', 2, 'farbe', 'In der blauen Kiste.', 'kiste in blau'],
        ['sz-rot-fass', 2, 'farbe', 'Im roten Fass.', 'fass in rot'],
        ['sz-gelb-fass', 2, 'farbe', 'Im gelben Fass.', 'fass in gelb'],
        ['sz-blau-eimer', 2, 'farbe', 'Im blauen Eimer.', 'eimer in blau'],
        ['sz-gelb-eimer', 2, 'farbe', 'Im gelben Eimer.', 'eimer in gelb'],
        ['sz-gruen-tonne', 2, 'farbe', 'In der grünen Tonne.', 'tonne in gruen'],
        ['sz-rot-tonne', 2, 'farbe', 'In der roten Tonne.', 'tonne in rot'],
        ['sz-blau-auto', 2, 'farbe', 'Im blauen Auto.', 'auto in blau'],
        ['sz-gruen-auto', 2, 'farbe', 'Im grünen Auto.', 'auto in gruen'],
        ['sz-rot-topf', 2, 'farbe', 'Im roten Topf.', 'topf in rot'],
        ['sz-gelb-topf', 2, 'farbe', 'Im gelben Topf.', 'topf in gelb'],
        ['sz-rot-sofa', 2, 'farbe', 'Auf dem roten Sofa.', 'sofa auf rot'],
        ['sz-blau-tisch', 2, 'farbe', 'Unter dem blauen Tisch.', 'tisch unter blau'],
        ['sz-rot-dose', 2, 'farbe', 'In der roten Dose.', 'dose in rot'],
        ['sz-rot-truhe', 2, 'farbe', 'In der roten Truhe.', 'truhe in rot'],
        ['sz-rot-hose', 2, 'farbe', 'In der roten Hose.', 'hose in rot'],
        ['sz-rot-hut', 2, 'farbe', 'Unter dem roten Hut.', 'hut unter rot'],
        ['sz-gruen-truhe', 2, 'farbe', 'In der grünen Truhe.', 'truhe in gruen'],
        ['sz-gelb-hose', 2, 'farbe', 'In der gelben Hose.', 'hose in gelb'],

        ['sz-nicht-fass-rohr', 3, 'ort', 'Es ist nicht im Fass. Es ist im Rohr.', 'rohr in', 'fass in'],
        ['sz-nicht-eimer-topf', 3, 'ort', 'Es ist nicht im Eimer. Es ist im Topf.', 'topf in', 'eimer in'],
        ['sz-nicht-auto-regal', 3, 'ort', 'Es ist nicht im Auto. Es ist im Regal.', 'regal in', 'auto in'],
        ['sz-nicht-kiste-fass', 3, 'ort', 'Es ist nicht in der Kiste. Es ist im Fass.', 'fass in', 'kiste in'],
        ['sz-nicht-topf-tonne', 3, 'ort', 'Es ist nicht im Topf. Es ist in der Tonne.', 'tonne in', 'topf in'],
        ['sz-nicht-regal-kiste', 3, 'ort', 'Es ist nicht im Regal. Es ist in der Kiste.', 'kiste in', 'regal in'],
        ['sz-nicht-auf-sofa', 3, 'lage', 'Es ist nicht auf dem Sofa. Es ist unter dem Sofa.', 'sofa unter', 'sofa auf'],
        ['sz-nicht-unter-tisch', 3, 'lage', 'Es ist nicht unter dem Tisch. Es ist auf dem Tisch.', 'tisch auf', 'tisch unter'],
        ['sz-nicht-im-auto', 3, 'lage', 'Es ist nicht im Auto. Es ist unter dem Auto.', 'auto unter', 'auto in'],
        ['sz-nicht-hinter-tor', 3, 'lage', 'Es ist nicht hinter dem Tor. Es ist neben dem Tor.', 'tor neben', 'tor hinter'],
        ['sz-nicht-auf-tonne', 3, 'lage', 'Es ist nicht auf der Tonne. Es ist hinter der Tonne.', 'tonne hinter', 'tonne auf'],
        ['sz-nicht-im-fass', 3, 'lage', 'Es ist nicht im Fass. Es ist auf dem Fass.', 'fass auf', 'fass in'],
        ['sz-nicht-neben-lampe', 3, 'lage', 'Es ist nicht neben der Lampe. Es ist unter der Lampe.', 'lampe unter', 'lampe neben'],
        ['sz-nicht-auf-rohr', 3, 'lage', 'Es ist nicht auf dem Rohr. Es ist im Rohr.', 'rohr in', 'rohr auf'],
        ['sz-nicht-rot-kiste', 3, 'farbe', 'Es ist nicht in der roten Kiste. Es ist in der blauen Kiste.', 'kiste in blau', 'kiste in rot'],
        ['sz-nicht-blau-eimer', 3, 'farbe', 'Es ist nicht im blauen Eimer. Es ist im roten Eimer.', 'eimer in rot', 'eimer in blau']
    ].map(function (z) {
        function teil(x) { var t = x.split(' '); return { typ: t[0], rel: t[1], farbe: t[2] || null }; }
        return { id: z[0], st: z[1], art: z[2], t: z[3], ziel: teil(z[4]), nicht: z[5] ? teil(z[5]) : null, g: LB.inhalt.braucht(z[3]) };
    });

    /* ---------- Szene zu einem Satz ----------
       Liefert { dinge: [{ typ, farbe, orte: [{ rel, i }] }], optionen: [{ text, ok }] } – genau EIN Versteck ist das Ziel.
       Schilder nur von Dingen, deren Name lesbar ist. */
    function lesbarTyp(k) { return LB.lernen.lesbar(ORTE[k].n); }
    function szene(s, rnd) {
        rnd = rnd || LB.rnd;
        var z = s.ziel, T = z.typ, r = z.rel, dinge = [], opt = [], andere, zweit, farben;
        /* "am" und "neben" sind derselbe Platz: in einer Szene gibt es nur eines davon */
        function lagenVon(k) { return Object.keys(ORTE[k].p).filter(function (x) { return x !== (r === 'am' ? 'neben' : 'am'); }); }
        function ding(typ, farbe, lagen) { dinge.push({ typ: typ, farbe: farbe || ORTE[typ].f, orte: lagen }); }
        andere = LB.misch(Object.keys(ORTE).filter(function (k) { return k !== T && (!s.nicht || k !== s.nicht.typ) && lesbarTyp(k); }), rnd);
        if (s.art === 'ort') {
            /* bis zu sechs verschiedene Dinge, je ein Versteck in derselben Lage */
            ding(T, null, [r]);
            if (s.nicht) { ding(s.nicht.typ, null, [s.nicht.rel]); }
            andere.filter(function (k) { return ORTE[k].p[r]; }).slice(0, 6 - dinge.length).forEach(function (k) { ding(k, null, [r]); });
        } else if (s.art === 'lage') {
            /* drei Dinge mit je zwei Verstecken: die gesuchte Lage gibt es auch an den anderen Dingen */
            zweit = s.nicht ? s.nicht.rel : LB.wahl(r === 'am' && ORTE[T].p['in'] ? ['in'] : lagenVon(T).filter(function (x) { return x !== r; }), rnd);
            ding(T, null, [r, zweit]);
            andere.filter(function (k) { return ORTE[k].p[r]; }).concat(andere.filter(function (k) { return !ORTE[k].p[r]; })).slice(0, 2).forEach(function (k) {
                var p = lagenVon(k), erst = ORTE[k].p[r] ? r : (ORTE[k].p[zweit] ? zweit : LB.wahl(p, rnd));
                var rest = p.filter(function (x) { return x !== erst; });
                ding(k, null, [erst, (rest.indexOf(zweit) >= 0 && rnd() < 0.6) ? zweit : LB.wahl(rest, rnd)]);
            });
        } else {
            /* dasselbe Ding in drei Farben, dazu andere Dinge in der gesuchten Farbe */
            farben = LB.misch(BUNT.filter(function (f) { return f !== z.farbe && (!s.nicht || f !== s.nicht.farbe); }), rnd);
            ding(T, z.farbe, [r]);
            if (s.nicht) { ding(T, s.nicht.farbe, [r]); }
            while (dinge.length < 3) { ding(T, farben.shift(), [r]); }
            andere.filter(function (k) { return ORTE[k].bunt && ORTE[k].p[r]; }).slice(0, 3).forEach(function (k, i) {
                ding(k, i < 2 ? z.farbe : (s.nicht ? s.nicht.farbe : farben[0]), [r]);
            });
            if (dinge.length < 4 && farben.length) { ding(T, farben.shift(), [r]); }
        }
        dinge = LB.misch(dinge, rnd);
        dinge.forEach(function (d) {
            d.orte = d.orte.map(function (rel) {
                var bunt = s.art === 'farbe';
                opt.push({ text: wo(d.typ, rel, bunt ? d.farbe : null), ok: d.typ === T && rel === r && (!bunt || d.farbe === z.farbe) });
                return { rel: rel, i: opt.length - 1 };
            });
        });
        return { dinge: dinge, optionen: opt };
    }
    /* Spielbar: Satz lesbar und genug lesbare Dinge fuer mindestens vier Verstecke */
    function spielbar(s) { return LB.lernen.lesbar(s.t) && szene(s).optionen.length >= 4; }
    function vorrat(st) { return SAETZE.filter(function (s) { return (!st || s.st === st) && spielbar(s); }); }

    /* ---------- Schwierigkeit ---------- */
    function zustand() {
        var S = LB.stand;
        if (!S.schatz || typeof S.schatz !== 'object') { S.schatz = { stufe: 1, lauf: [] }; }
        if (!S.schatz.lauf) { S.schatz.lauf = []; }
        S.schatz.stufe = LB.klemm(parseInt(S.schatz.stufe, 10) || 1, 1, 3);
        return S.schatz;
    }
    /* Die gemerkte Schwierigkeit, sonst die naechste, fuer die mindestens vier Saetze lesbar sind (0 = es gibt keine) */
    function stufe() {
        var z = zustand(), k;
        for (k = z.stufe; k >= 1; k--) { if (vorrat(k).length >= 4) { return k; } }
        for (k = z.stufe + 1; k <= 3; k++) { if (vorrat(k).length >= 4) { return k; } }
        return 0;
    }
    function summe(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    /* Nach jeder Runde: 4 der letzten 5 allein gefunden -> schwerer; hoechstens 2 der letzten 6 -> leichter */
    function anpassen() {
        var z = zustand(), st = stufe(), l = z.lauf, neu = 0;
        if (!st) { return; }
        if (l.length >= 5 && summe(l.slice(-5)) >= 4 && st < 3 && vorrat(st + 1).length >= 4) { neu = st + 1; }
        else if (l.length >= 6 && summe(l.slice(-6)) <= 2 && st > 1 && vorrat(st - 1).length >= 4) { neu = st - 1; }
        if (neu) {
            z.stufe = neu; z.lauf = [];
            LB.speicher.ereignis('stufe', { spiel: 'schatz', von: 'Satz ' + st, nach: 'Satz ' + neu });
        } else if (z.stufe !== st) { z.stufe = st; }
    }
    LB.an('runde', function (d) { if (d && d.spiel === 'schatz') { anpassen(); } });

    /* ---------- Pannen ---------- */
    var PANNEN = [
        { z: '🕷️', t: 'Iiih, eine Spinne!' }, { z: '🧦', t: 'Nur eine alte Socke!' }, { z: '🕸️', t: 'Nur Spinnweben!' },
        { z: '🐸', t: 'Quak! Ein Frosch!' }, { z: '🥫', t: 'Nur eine leere Dose!' }, { z: '🍌', t: 'Eine Bananenschale!' }, { z: '🦴', t: 'Ein alter Knochen!' }
    ];

    function bereit() { return vorrat().length >= 6; }

    LB.spiele.reg({
        id: 'schatz', art: 'lesen', n: 'Schatzkarte', bild: '🗺️', ab: 6,
        bereit: bereit,
        intern: { SAETZE: SAETZE, ORTE: ORTE, BUNT: BUNT, szene: szene, wo: wo, vorrat: vorrat, stufe: stufe, zustand: zustand },   /* fuer tests/t-schatz.js */
        start: function (B) {
            if (!bereit()) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, satz = null, sz = null, zu = false, panneNr = LB.ganz(PANNEN.length);
            var st = stufe(), haupt = vorrat(st), leicht = st > 1 ? vorrat(st - 1) : [];

            function zeigeTipp() {
                if (!a) { return; }
                LB.qa('.sz-fleck', gitter).forEach(function (x) { if (a.optionen[parseInt(x.dataset.i, 10)].ok) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, da leuchtet etwas!', { dauer: 2200 });
            }
            var R = LB.runde.neu(B, { spiel: 'schatz', neu: neu, hilfe: zeigeTipp, intro: INTRO });
            /* Oben in der Szene ist ein Streifen ohne Text (Deckenrohr, Krakel, Brett mit den gefundenen Paketen): dort erscheint
               Pikos Sprechblase. Der Zettel liegt im Querformat in der Kopfzeile, im Hochformat unter dem Streifen. */
            R.mitte.innerHTML = '<div class="sz-kopf"><span class="sz-karte">🗺️</span></div>';
            R.feld.innerHTML = '<div class="sz-szene"><div class="sz-band"><div class="sz-rohr"></div><div class="sz-beute"></div>' +
                '<div class="sz-spaeher">' + (LB.figur ? LB.figur.krakel() : '') + '</div></div><div class="sz-zplatz"></div><div class="sz-gitter"></div><div class="sz-staub"></div></div>';
            var zettel = LB.el('div', { 'class': 'sz-zettel lesetafel' }, '<div class="sz-text"></div>');
            var text = LB.q('.sz-text', zettel), gitter = LB.q('.sz-gitter', B), beute = LB.q('.sz-beute', B), kopf = LB.q('.sz-kopf', B), zplatz = LB.q('.sz-zplatz', B);

            function malDing(d) {
                var o = ORTE[d.typ], f = FARBEN[d.farbe];
                function fleck(x) {
                    var p = o.p[x.rel];
                    return '<button class="sz-fleck sz-' + x.rel + (hinten(x) ? ' sz-hinten' : '') + '" data-i="' + x.i + '" style="left:' + (p[0] / 3).toFixed(2) + '%;top:' + (p[1] / 2.7).toFixed(2) +
                        '%" aria-label="Versteck"><i></i></button>';
                }
                function hinten(x) { return x.rel === 'hinter' || (x.rel === 'unter' && !o.vorn); }
                return '<div class="sz-ort"><div class="sz-kasten" style="--f:' + f[0] + ';--f2:' + f[1] + '">' + d.orte.filter(hinten).map(fleck).join('') +
                    '<svg class="sz-o" viewBox="0 0 300 270" aria-hidden="true"><ellipse class="sb" cx="150" cy="240" rx="104" ry="11"/>' + o.svg + '</svg>' +
                    d.orte.filter(function (x) { return !hinten(x); }).map(fleck).join('') + '<span class="sz-name lesetext">' + LB.esc(o.n) + '</span></div></div>';
            }
            /* Zettel an seinen Platz, Schrift so gross, dass jeder Satz in eine Zeile passt (nie unter 28 px); dann die Kaesten
               so gross wie moeglich in Reihen legen */
            function passe() {
                var quer = window.innerWidth > window.innerHeight, ziel = quer ? kopf : zplatz, f, g;
                if (zettel.parentNode !== ziel) { ziel.appendChild(zettel); }
                kopf.classList.toggle('mit', quer);
                if (!sz) { return; }
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                g = Math.round((quer ? 40 : 44) * f);
                function zuGross() {
                    return LB.qa('.lesetext', text).some(function (x) { return x.offsetWidth > text.clientWidth; }) || (quer && zettel.offsetHeight > 122);
                }
                text.style.setProperty('--szs', g + 'px');
                while (g > 28 && zuGross()) { g -= 2; text.style.setProperty('--szs', g + 'px'); }

                var n = sz.dinge.length, W = gitter.clientWidth, H = gitter.clientHeight, best = 0, spalten = 1, zeilen = 1, sp, ze, b;
                for (sp = 1; sp <= n; sp++) {
                    ze = Math.ceil(n / sp); b = Math.floor(Math.min(W / sp - 6, (H / ze - 4) / 0.9));
                    if (b > best) { best = b; spalten = sp; zeilen = ze; }
                }
                gitter.style.setProperty('--b', best + 'px'); gitter.style.setProperty('--zb', Math.floor(W / spalten) + 'px');
                LB.qa('.sz-ort', gitter).forEach(function (c) { c.style.width = (100 / spalten) + '%'; c.style.height = Math.floor(H / zeilen) + 'px'; });
                LB.qa('.sz-kasten', gitter).forEach(function (k) { k.style.width = best + 'px'; k.style.height = Math.round(best * 0.9) + 'px'; k.style.fontSize = (best / 30) + 'px'; });
            }
            /* Brett fuer die Pakete dieser Runde: ein Platz je Lesemoment */
            function malBeute() { var s = '', i; for (i = 0; i < R.n; i++) { s += '<i' + (i < R.nr ? ' class="da">📦' : '>') + '</i>'; } beute.innerHTML = s; }
            passe(); malBeute();

            function neu() {
                /* meist die aktuelle Schwierigkeit, ab und zu ein leichterer Satz zum Durchatmen */
                var liste = (leicht.length && LB.rnd() < 0.25) ? leicht : haupt;
                satz = LB.lernen.zieh(liste, benutzt);
                if (!satz) { return R.ende(); }
                benutzt[satz.id] = 1; zu = false;
                sz = szene(satz);
                a = LB.lernen.eigene({ spiel: 'schatz', stufe: 'satz', art: 'schatz', item: satz.id, zielText: satz.t, optionen: sz.optionen });
                text.innerHTML = (satz.t.match(/[^.]+\./g) || [satz.t]).map(function (t) { return '<span class="lesetext">' + LB.esc(t.trim()) + '</span>'; }).join(' ');
                gitter.innerHTML = sz.dinge.map(malDing).join('');
                passe();
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE);
            }

            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('.sz-fleck');
                if (!k || R.tot() || zu || k.disabled || !a) { return; }
                var i = parseInt(k.dataset.i, 10), inhalt = LB.q('i', k), meiner = satz;
                zu = true;
                LB.ton.spiel('ziel'); k.classList.add('offen');
                R.spaeter(function () {
                    var p, hilfe, selbst;
                    if (R.versuch(a, i)) {
                        inhalt.textContent = '📦'; k.classList.remove('tipp'); k.classList.add('schatz');
                        LB.ton.spiel('stern');
                        selbst = R.geschafft(a, k, { zeichen: ['🔩', '✨', '⭐', '🔩'] });
                        malBeute();
                        if (meiner.st === st) { zustand().lauf.push(selbst ? 1 : 0); if (zustand().lauf.length > 8) { zustand().lauf.shift(); } }
                        return;
                    }
                    panneNr = (panneNr + 1) % PANNEN.length; p = PANNEN[panneNr];
                    inhalt.textContent = p.z; k.classList.add('panne');
                    hilfe = R.fehl(a, null, p.t);
                    LB.fx.funkenAn(k, [p.z, '💨'], 7); LB.fx.ruettel(k.parentNode);
                    R.spaeter(function () {
                        k.classList.remove('offen', 'panne', 'tipp'); k.classList.add('leer'); k.disabled = true; inhalt.textContent = '';
                        zu = false;
                        if (hilfe) { zeigeTipp(); }
                    }, 2300);
                }, 380);
            });
            function dreh() { if (!R.tot()) { passe(); } }
            window.addEventListener('resize', dreh);
            R.start();
            return function () { window.removeEventListener('resize', dreh); R.aufraeumen(); };
        }
    });
})();
