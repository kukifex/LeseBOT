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
        flieger: 'Flieger', tier: 'Tier', baustelle: 'Baustelle', rettung: 'Rettung', elementar: 'Elementar',
        /* zweite Lieferung (js/teile/<platz>2.js) */
        ritter: 'Ritter', pirat: 'Piraten', samurai: 'Samurai', polizei: 'Polizei', rennwagen: 'Rennwagen',
        tiefsee: 'Tiefsee', kaefer: 'Käfer', monster: 'Monster', musik: 'Musik', dampf: 'Dampf'
    };
    var FARBEN = [
        ['#e53935', 'Rot'], ['#1e88e5', 'Blau'], ['#43a047', 'Grün'], ['#fdd835', 'Gelb'], ['#ec407a', 'Pink'],
        ['#212936', 'Schwarz'], ['#eceff4', 'Weiß'], ['#fb8c00', 'Orange'], ['#8e24aa', 'Lila'], ['#00acc1', 'Türkis'],
        ['#c0a040', 'Senf'], ['#8d99a8', 'Grau'],
        ['#1c3f94', 'Dunkelblau'], ['#7cc8ff', 'Hellblau'], ['#9be15d', 'Hellgrün'], ['#1f6b3a', 'Dunkelgrün'], ['#8f1d3a', 'Weinrot'], ['#8a5a3c', 'Braun'],
        ['#ecd9b0', 'Sand'], ['#556074', 'Schiefer'], ['#ff7f66', 'Koralle'], ['#c7a6ff', 'Flieder'], ['#8ff0c8', 'Minze'], ['#e6ff3d', 'Neon']
    ];
    /* Metallic und Zauberfarben: Verlaeufe im gemeinsamen <svg id="rb-lacke"> der Seite. Der Wert im Spielstand ist 'url(#lack-gold) #d8a21c':
       der Verlauf fuer fill, dahinter die einfache Farbe, falls er fehlt. Wo nur eine Farbe geht (Rahmen, Schatten): LB.robot.farbe(wert). */
    var METALLIC = [
        ['gold', 'Gold', '#d8a21c'], ['silber', 'Silber', '#a9b4c2'], ['bronze', 'Bronze', '#a8703a'], ['kupfer', 'Kupfer', '#c8683c'], ['rosegold', 'Roségold', '#d9917f'], ['stahl', 'Stahl', '#64748c'],
        ['schwarzchrom', 'Schwarzchrom', '#3a4252'], ['platin', 'Platin', '#cfd6dc'], ['rubin', 'Rubin', '#c4142f'], ['saphir', 'Saphir', '#1650c8'], ['smaragd', 'Smaragd', '#0e9150'], ['amethyst', 'Amethyst', '#7d35c4'],
        ['bernstein', 'Bernstein', '#e07b12'], ['petrol', 'Petrol', '#0d7f8c'], ['pinkchrom', 'Pink-Chrom', '#dc3f9a'], ['eisblau', 'Eisblau', '#69b8dc'], ['limette', 'Limette', '#8dbb1e'], ['nachtblau', 'Nachtblau', '#26337a']
    ];
    var ZAUBER = [
        ['regenbogen', 'Regenbogen', ['#ff3b3b', '#ff9a1e', '#ffe23c', '#37d65a', '#2f9bff', '#8a4bff']], ['feuer', 'Feuer', ['#fff07a', '#ffb31e', '#ff5a1e', '#b3140f']], ['lava', 'Lava', ['#3a1a1a', '#7a1d12', '#ff5a1e', '#ffc531']],
        ['ozean', 'Ozean', ['#8ff3ff', '#29b6f6', '#1257b8', '#0b2a66']], ['eis', 'Gletscher', ['#ffffff', '#c9f1ff', '#7fc8f0', '#5a8fd8']], ['dschungel', 'Dschungel', ['#d3ff6b', '#5fcf4a', '#1f8a3c', '#0f4a2c']],
        ['abendrot', 'Abendrot', ['#ffe08a', '#ff9a5a', '#f0508a', '#6a3a9a']], ['galaxie', 'Galaxie', ['#120a3a', '#4b1f9a', '#c63fd0', '#4fd0ff']], ['nordlicht', 'Nordlicht', ['#0f2a5a', '#1fae8a', '#8dffb0', '#7a5bff']],
        ['bonbon', 'Bonbon', ['#ffd0ea', '#ff7ac0', '#a58bff', '#7fe0ff']], ['chamaeleon', 'Chamäleon', ['#2fd07a', '#c8e23c', '#ff9a3c', '#d048c0']], ['gewitter', 'Gewitter', ['#262c48', '#4d5a86', '#ffe94a', '#39406a']],
        ['drache', 'Drache', ['#ffcf4a', '#d6382a', '#6a1030', '#1c0a20']], ['nixe', 'Nixe', ['#7affd8', '#27b8b0', '#5a6be0', '#c07aff']], ['pfau', 'Pfau', ['#1a3fb0', '#10a0b0', '#3fd06a', '#ffd23c']],
        ['gift', 'Gift', ['#1a2a1a', '#2f8a2a', '#8dff3c', '#f0ff7a']], ['perle', 'Perle', ['#fff6fb', '#ffd9ec', '#d9e6ff', '#d6fff0']], ['mitternacht', 'Mitternacht', ['#05060f', '#1a1f4a', '#3a3f9a', '#0a0c22']]
    ];
    var LICHT = [['#29e6ff', 'Eis'], ['#7dff5a', 'Gift'], ['#ffd23c', 'Sonne'], ['#ff5a3c', 'Feuer'], ['#ff6bf0', 'Laser'], ['#ffffff', 'Stern'],
        ['#5affc8', 'Minze'], ['#5ab4ff', 'Himmel'], ['#4d74ff', 'Blau'], ['#a66bff', 'Lila'], ['#ff9ac8', 'Rosa'], ['#ff3355', 'Rot'],
        ['#ff9a2e', 'Orange'], ['#f4ff5a', 'Zitrone'], ['#2ee66b', 'Grün'], ['#00e0d0', 'Türkis'], ['#ffb38a', 'Pfirsich'], ['#cfe0ff', 'Silber']];
    function misch(a, b, t) {      /* Farbe a zu t in Richtung b */
        function k(h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }
        return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(k(a, i) + (k(b, i) - k(a, i)) * t).toString(16)).slice(-2); }).join('');
    }
    /* f = [Wert, Name, Gruppe, einfache Farbe, CSS fuer den Farbknopf] */
    var LACKE = '';
    FARBEN = FARBEN.map(function (f) { return [f[0], f[1], 'farbe', f[0], f[0]]; }).concat(
        METALLIC.map(function (m) {
            var w = '#ffffff', s = '#0a0d18', h = m[2];
            return lack(m, 'metall', h, [[0, misch(h, s, 0.38)], [18, h], [36, misch(h, w, 0.72)], [46, misch(h, w, 0.2)], [68, misch(h, s, 0.18)], [84, misch(h, w, 0.3)], [100, misch(h, s, 0.45)]]);
        }), ZAUBER.map(function (m) {
            return lack(m, 'zauber', m[2][1], m[2].map(function (f, i) { return [Math.round(100 * i / (m[2].length - 1)), f]; }));
        }));
    function lack(m, gruppe, h, stufen) {
        LACKE += '<linearGradient id="lack-' + m[0] + '" x1="0" y1="0" x2="' + (gruppe === 'metall' ? '.45' : '.25') + '" y2="1">' + stufen.map(function (s) { return '<stop offset="' + s[0] + '%" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>';
        return ['url(#lack-' + m[0] + ') ' + h, m[1], gruppe, h, 'linear-gradient(155deg, ' + stufen.map(function (s) { return s[1] + ' ' + s[0] + '%'; }).join(', ') + ')'];
    }
    function farbe(wert) { var t = /#[0-9a-f]{3,8}$/i.exec(String(wert || '')); return t ? t[0] : FARBEN[0][0]; }
    function lackHin() {
        if (document.getElementById('rb-lacke')) { return; }
        document.body.insertAdjacentHTML('beforeend', '<svg id="rb-lacke" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + LACKE + '</defs></svg>');
    }
    if (document.body) { lackHin(); } else { document.addEventListener('DOMContentLoaded', lackHin); }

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
        PLATZ: PLATZ, REIHE: REIHE, STILE: STILE, FARBEN: FARBEN, LICHT: LICHT, farbe: farbe,
        reg: reg, teil: teil, alle: alle, jePlatz: jePlatz, ueber: function (fn) { ueber.push(fn); },
        standard: standard, svg: svg, bild: bild, seite: seite
    };
})();
