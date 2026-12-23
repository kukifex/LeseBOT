/* Roboter: ein Geruest, zehn Plaetze, Teile als SVG-Text.
   Koordinaten: Ursprung = Mitte des Torsos. Jedes Teil wird in den Koordinaten SEINES Platzes gezeichnet
   (Ursprung = Ankerpunkt des Platzes). Vertrag fuer Teile: siehe README im Projektordner. */
(function () {
    'use strict';
    var LB = window.LB;

    /* Platz: n = Name, pos = Anker im Roboter, box = [x, y, breite, hoehe] fuer die Einzelansicht,
       paar = wird gespiegelt ein zweites Mal gezeichnet, seiten = links und rechts einzeln waehlbar */
    var PLATZ = {
        ruecken:   { n: 'Rücken',    pos: [0, -20],   box: [-190, -160, 380, 310] },
        beine:     { n: 'Beine',     pos: [0, 88],    box: [-80, -12, 160, 140] },
        fuesse:    { n: 'Füße',      pos: [-40, 206], box: [-46, -12, 90, 60], paar: true },
        torso:     { n: 'Körper',    pos: [0, 0],     box: [-90, -96, 180, 192] },
        kern:      { n: 'Kern',      pos: [0, -8],    box: [-34, -34, 68, 68] },
        arme:      { n: 'Arme',      pos: [-80, -62], box: [-44, -22, 70, 146], paar: true, seiten: true },
        haende:    { n: 'Hände',     pos: [-12, 112], box: [-38, -10, 76, 76], paar: true, seiten: true },
        schultern: { n: 'Schultern', pos: [-80, -62], box: [-50, -46, 84, 78], paar: true, seiten: true },
        kopf:      { n: 'Kopf',      pos: [0, -90],   box: [-74, -134, 148, 146] },
        visier:    { n: 'Augen',     pos: [0, 0],     box: [-46, -22, 92, 44] }
    };
    var REIHE = ['kopf', 'visier', 'torso', 'kern', 'arme', 'haende', 'schultern', 'beine', 'fuesse', 'ruecken'];
    var STILE = {
        hightech: 'Hightech', ninja: 'Ninja', dino: 'Dino', weltraum: 'Weltraum', gigant: 'Gigant',
        flieger: 'Flieger', tier: 'Tier', baustelle: 'Baustelle', rettung: 'Rettung', elementar: 'Elementar'
    };
    var FARBEN = [
        ['#e53935', 'Rot'], ['#1e88e5', 'Blau'], ['#43a047', 'Grün'], ['#fdd835', 'Gelb'], ['#ec407a', 'Pink'],
        ['#212936', 'Schwarz'], ['#eceff4', 'Weiß'], ['#fb8c00', 'Orange'], ['#8e24aa', 'Lila'], ['#00acc1', 'Türkis'],
        ['#c0a040', 'Gold'], ['#8d99a8', 'Silber']
    ];
    var LICHT = [['#29e6ff', 'Eis'], ['#7dff5a', 'Gift'], ['#ffd23c', 'Sonne'], ['#ff5a3c', 'Feuer'], ['#ff6bf0', 'Laser'], ['#ffffff', 'Stern']];

    var ueber = [];         /* Zusatzschichten: fn(cfg) -> { kopf: svg, torso: svg, hinten: svg, vorn: svg } (hinten/vorn = Effekte um den ganzen Roboter) */
    var alle = {};          /* id -> Teil */
    var jePlatz = {};       /* platz -> [Teil] */

    function reg(platz, liste) {
        if (!PLATZ[platz]) { throw new Error('Unbekannter Platz: ' + platz); }
        jePlatz[platz] = jePlatz[platz] || [];
        liste.forEach(function (t) {
            if (alle[t.id]) { throw new Error('Teil doppelt: ' + t.id); }
            t.platz = platz;
            alle[t.id] = t;
            jePlatz[platz].push(t);
        });
    }

    function teil(id) { return alle[id] || null; }
    function svgVon(id) { var t = alle[id]; return t ? t.svg : ''; }
    function g(tx, ty, inhalt, klasse, spiegel) {
        return '<g' + (klasse ? ' class="' + klasse + '"' : '') + ' transform="translate(' + tx + ',' + ty + ')' +
            (spiegel ? ' scale(-1,1)' : '') + '">' + inhalt + '</g>';
    }

    /* Standardausruestung: erstes Teil jedes Platzes */
    function standard() {
        var c = { teile: {}, farben: { c1: FARBEN[0][0], c2: FARBEN[6][0], c3: LICHT[0][0] } };
        REIHE.forEach(function (p) {
            var erst = (jePlatz[p] || [])[0];
            var id = erst ? erst.id : null;
            c.teile[p] = PLATZ[p].seiten ? [id, id] : id;
        });
        return c;
    }

    function seite(cfg, platz, i) {
        var v = cfg.teile[platz];
        return Array.isArray(v) ? v[i] : v;
    }

    /* Innenleben des Roboters (ohne <svg>-Huelle) */
    function innen(cfg) {
        var P = PLATZ, s = '';
        var kopf = teil(cfg.teile.kopf), f = (kopf && kopf.f) || [0, -60, 1];
        function arm(i) {
            var hand = g(P.haende.pos[0], P.haende.pos[1], svgVon(seite(cfg, 'haende', i)), 'rb-hand');
            var a = '<g class="rb-arm">' + svgVon(seite(cfg, 'arme', i)) + hand + '</g>';
            var sch = svgVon(seite(cfg, 'schultern', i));
            return g(i ? 80 : -80, -62, a + sch, i ? 'rb-armR' : 'rb-armL', i === 1);
        }
        s += g(P.ruecken.pos[0], P.ruecken.pos[1], svgVon(cfg.teile.ruecken), 'rb-ruecken');
        s += g(P.beine.pos[0], P.beine.pos[1], svgVon(cfg.teile.beine), 'rb-beine');
        s += g(-40, 206, svgVon(cfg.teile.fuesse), 'rb-fussL') + g(40, 206, svgVon(cfg.teile.fuesse), 'rb-fussR', true);
        s += '<g class="rb-koerper">';
        s += g(0, 0, svgVon(cfg.teile.torso), 'rb-torso');
        s += g(P.kern.pos[0], P.kern.pos[1], svgVon(cfg.teile.kern), 'rb-kern');
        var extraKopf = '', extraTorso = '', hinten = '', vorn = '';
        ueber.forEach(function (fn) { var x = fn(cfg) || {}; extraKopf += x.kopf || ''; extraTorso += x.torso || ''; hinten += x.hinten || ''; vorn += x.vorn || ''; });
        s += g(0, 0, extraTorso, 'rb-extra');
        s += arm(0) + arm(1);
        s += g(0, -90, '<g class="rb-kopf">' + svgVon(cfg.teile.kopf) +
            '<g transform="translate(' + f[0] + ',' + f[1] + ') scale(' + (f[2] || 1) + ')">' + svgVon(cfg.teile.visier) + '</g>' + extraKopf + '</g>', 'rb-kopfanker');
        s += '</g>';
        return hinten + s + vorn;
    }

    function stil(farben) {
        var f = farben || {};
        return '--c1:' + (f.c1 || FARBEN[0][0]) + ';--c2:' + (f.c2 || FARBEN[6][0]) + ';--c3:' + (f.c3 || LICHT[0][0]);
    }

    /* Ganzer Roboter als SVG-Text. opt.klasse z. B. 'rb-idle', 'rb-jubel', 'rb-flug' */
    function svg(cfg, opt) {
        opt = opt || {};
        return '<svg class="rb ' + (opt.klasse || 'rb-idle') + '" viewBox="-200 -260 400 530" style="' + stil(cfg.farben) +
            '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + innen(cfg) + '</svg>';
    }

    /* Einzelnes Teil als kleine Karte, aus genau demselben SVG-Text */
    function bild(id, farben) {
        var t = teil(id);
        if (!t) { return ''; }
        var b = PLATZ[t.platz].box, extra = '';
        if (t.platz === 'visier') { extra = '<rect class="d" x="-44" y="-20" width="88" height="40" rx="12"/>'; }
        return '<svg class="rb" viewBox="' + b.join(' ') + '" style="' + stil(farben) + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
            extra + t.svg + '</svg>';
    }

    LB.robot = {
        PLATZ: PLATZ, REIHE: REIHE, STILE: STILE, FARBEN: FARBEN, LICHT: LICHT,
        reg: reg, teil: teil, alle: alle, jePlatz: jePlatz, ueber: function (fn) { ueber.push(fn); },
        standard: standard, svg: svg, bild: bild, seite: seite
    };
})();
