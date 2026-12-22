/* Saison: Schmuck im Hangar nach dem Datum – Überraschung ohne Zufallsbelohnung und ohne Pflege.
   Winter (Dez–Feb): Schnee und Eiskristalle · Frühling (Mär–Mai): Blüten · Sommer (Jun–Aug): Sonne und Wasserball ·
   Herbst (Sep–Nov): fallende Blätter. Obendrauf: 6.12. Stiefel mit Nuss · 24.–26.12. Bäumchen mit Lichtern ·
   31.12. und 1.1. Feuerwerk · Ostersonntag und Ostermontag (für das Jahr berechnet) Eier · 31.10. Kürbis.
   Die Schicht liegt hinter dem Roboter (LB.hangar.deko), fängt keine Tipper und verdeckt keinen Knopf.
   Effekte aus (Elternbereich) oder "Bewegung reduzieren" am Gerät = stehendes Bild.
   LB.saison.heute(datum?) liefert die Namen dessen, was gilt – z. B. ['winter', 'weihnachten']. */
(function () {
    'use strict';
    var LB = window.LB;
    var K = '#12203a';      /* Umrissfarbe wie bei den Roboterteilen */

    /* Ostersonntag eines Jahres (gregorianischer Kalender, Verfahren nach Gauß in der Fassung von Meeus/Jones/Butcher) */
    function ostern(jahr) {
        var a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
            g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
            l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), x = h + l - 7 * m + 114;
        return new Date(jahr, Math.floor(x / 31) - 1, (x % 31) + 1);
    }
    function gleich(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function heute(d) {
        d = d || LB.saison.datum || new Date();
        var m = d.getMonth() + 1, t = d.getDate(), o = ostern(d.getFullYear()), aus = [];
        aus.push(m === 12 || m <= 2 ? 'winter' : (m <= 5 ? 'fruehling' : (m <= 8 ? 'sommer' : 'herbst')));
        if (m === 12 && t === 6) { aus.push('nikolaus'); }
        if (m === 12 && t >= 24 && t <= 26) { aus.push('weihnachten'); }
        if ((m === 12 && t === 31) || (m === 1 && t === 1)) { aus.push('feuerwerk'); }
        if (gleich(d, o) || gleich(d, new Date(o.getFullYear(), o.getMonth(), o.getDate() + 1))) { aus.push('ostern'); }
        if (m === 10 && t === 31) { aus.push('kuerbis'); }
        return aus;
    }

    /* ---------- Bausteine ---------- */
    function zahl(x) { return Math.round(x * 10) / 10; }
    /* n fallende Dinge. Ruheplatz (--x, --y) gilt für das stehende Bild; in Bewegung starten sie oben und fallen mit --t Sekunden. */
    function fallend(n, rnd, tMin, tMax, gMin, gMax, bau) {
        var s = '', i, t, g;
        for (i = 0; i < n; i++) {
            t = tMin + rnd() * (tMax - tMin); g = gMin + rnd() * (gMax - gMin);
            s += bau('--x:' + zahl((i + rnd()) / n * 96 + 1) + '%;--y:' + zahl(rnd() * 88 + 2) + '%;--t:' + zahl(t) + 's;--d:-' + zahl(rnd() * t) + 's;--g:' + zahl(g) +
                'px;--w:' + Math.round(rnd() * 90 - 45) + 'px;--r:' + Math.round(rnd() * 500 - 250) + 'deg', i, rnd);
        }
        return s;
    }
    function kristall(stil) {
        return '<svg class="ss-kristall" style="' + stil + '" viewBox="-14 -14 28 28"><g fill="none" stroke="#cfeeff" stroke-width="1.5" stroke-linecap="round">' +
            [0, 60, 120].map(function (a) { return '<path transform="rotate(' + a + ')" d="M0,-12 V12 M0,-7 L-3,-10 M0,-7 L3,-10 M0,7 L-3,10 M0,7 L3,10"/>'; }).join('') + '</g></svg>';
    }
    function bluete(x, y, s, farbe) {
        var p = '', i;
        for (i = 0; i < 5; i++) { p += '<ellipse cx="0" cy="-7" rx="4.6" ry="6.2" transform="rotate(' + (i * 72) + ')"/>'; }
        return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="' + (farbe || '#ffc1dc') + '" stroke="#d76a9a" stroke-width=".8">' + p + '<circle r="3.2" fill="#ffd54a" stroke="none"/></g>';
    }
    var BLATTFARBEN = ['#e8862a', '#d9512c', '#f2c230', '#b5651d', '#e0a526'];
    function blatt(klasse, stil, farbe) {
        return '<svg class="' + klasse + '" style="' + stil + '" viewBox="-12 -14 24 28"><path d="M0,-12 C9,-9 11,3 0,13 C-11,3 -9,-9 0,-12Z" fill="' + farbe + '"/>' +
            '<path d="M0,-9 V13 M0,-3 L5,-7 M0,2 L-5,-2 M0,6 L4,3" stroke="rgba(60,25,0,.4)" stroke-width="1.1" fill="none" stroke-linecap="round"/></svg>';
    }
    /* Blumen am Boden (Frühling) und Blätterhaufen (Herbst) für eine Ecke */
    function blumen(seite) {
        return '<svg class="ss-ding ss-' + seite + ' ss-flach" viewBox="0 0 150 90"><g stroke="#3f9a4a" stroke-width="3" stroke-linecap="round" fill="none">' +
            '<path d="M30,90 Q28,66 34,48 M76,90 Q78,60 72,36 M120,90 Q124,70 116,54 M52,90 Q50,80 56,72 M98,90 Q100,80 94,74"/></g>' +
            '<path d="M34,70 Q46,62 50,72 Q40,76 34,70Z M72,64 Q60,56 56,66 Q66,70 72,64Z M118,72 Q130,64 134,74 Q124,78 118,72Z" fill="#4fb85a"/>' +
            bluete(34, 44, 1.6, '#ffc1dc') + bluete(72, 32, 1.8, '#fff3f8') + bluete(116, 50, 1.5, '#ffd0a8') + '</svg>';
    }
    function haufen(seite, rnd) {
        var s = '', i;
        for (i = 0; i < 7; i++) {
            s += '<g transform="translate(' + (18 + i * 19 + Math.round(rnd() * 8)) + ',' + (62 - (i % 3) * 12 - Math.round(rnd() * 6)) + ') rotate(' + Math.round(rnd() * 240 - 120) + ') scale(1.5)">' +
                '<path d="M0,-12 C9,-9 11,3 0,13 C-11,3 -9,-9 0,-12Z" fill="' + BLATTFARBEN[i % BLATTFARBEN.length] + '" stroke="rgba(60,25,0,.35)" stroke-width=".8"/><path d="M0,-9 V13" stroke="rgba(60,25,0,.4)" stroke-width="1" fill="none"/></g>';
        }
        return '<svg class="ss-ding ss-' + seite + ' ss-flach" viewBox="0 0 150 90">' + s + '</svg>';
    }

    /* ---------- Jahreszeiten: fn(rnd, ecke) – ecke.links / ecke.rechts = true, wenn ein besonderer Tag die Ecke braucht ---------- */
    var JAHRESZEIT = {
        winter: function (rnd, ecke) {
            return '<svg class="ss-boden" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0,10 V6 Q9,2 20,5 T44,5 T68,4 T88,5 T100,4 V10Z" fill="#eaf6ff"/></svg>' +
                (ecke.oben ? '' : kristall('left:3%;top:5%;width:clamp(44px,9vh,76px)') + kristall('left:15%;top:30%;width:clamp(26px,5vh,42px)') +
                    kristall('right:23%;top:3%;width:clamp(30px,6vh,52px)')) +
                (ecke.oben || ecke.rechts ? '' : kristall('right:6%;bottom:9%;width:clamp(34px,7vh,58px)')) +
                fallend(18, rnd, 13, 22, 6, 13, function (stil) { return '<i class="ss-f ss-flocke" style="' + stil + '"></i>'; });
        },
        fruehling: function (rnd, ecke) {
            return '<svg class="ss-zweig" viewBox="0 0 200 120"><g fill="none" stroke="#7a4a2a" stroke-linecap="round"><path d="M-4,16 Q60,20 112,50 T198,88" stroke-width="7"/>' +
                '<path d="M78,34 Q98,18 126,14 M134,62 Q150,50 172,50 M40,22 Q48,40 44,58" stroke-width="4"/></g>' +
                bluete(30, 18, 1.5) + bluete(62, 28, 1.9, '#fff3f8') + bluete(100, 22, 1.5) + bluete(126, 14, 1.7) + bluete(112, 52, 1.9) + bluete(44, 58, 1.5, '#fff3f8') +
                bluete(150, 54, 1.5, '#fff3f8') + bluete(172, 50, 1.7) + bluete(168, 78, 1.8) + bluete(196, 88, 1.5, '#fff3f8') + '</svg>' +
                (ecke.links ? '' : blumen('links')) + (ecke.rechts ? '' : blumen('rechts')) +
                fallend(10, rnd, 12, 19, 10, 16, function (stil, i) { return '<i class="ss-f ss-blueteblatt' + (i % 3 ? '' : ' hell') + '" style="' + stil + '"></i>'; });
        },
        sommer: function (rnd, ecke) {
            var strahlen = '', i;
            for (i = 0; i < 12; i++) { strahlen += '<path transform="rotate(' + (i * 30) + ')" d="M0,-' + (i % 2 ? 43 : 44) + ' V-' + (i % 2 ? 54 : 64) + '"/>'; }
            return '<svg class="ss-sonne" viewBox="-70 -70 140 140"><g class="ss-strahlen" stroke="#ffd75a" stroke-width="6" stroke-linecap="round">' + strahlen + '</g>' +
                '<circle r="34" fill="#ffc531" stroke="#ff9a1e" stroke-width="3"/></svg>' +
                (ecke.links ? '' : '<svg class="ss-ding ss-links ss-ball" viewBox="-52 -56 104 112"><ellipse cx="0" cy="52" rx="34" ry="4" fill="rgba(0,0,0,.3)"/><g class="ss-huepf">' +
                    '<circle r="48" fill="#fff"/><path d="M0,0 L0,-48 A48,48 0 0 1 41.6,-24Z" fill="#e53935"/><path d="M0,0 L41.6,24 A48,48 0 0 1 0,48Z" fill="#1e88e5"/>' +
                    '<path d="M0,0 L-41.6,24 A48,48 0 0 1 -41.6,-24Z" fill="#fdd835"/><circle r="48" fill="none" stroke="' + K + '" stroke-width="3"/>' +
                    '<circle r="8" fill="#fff" stroke="' + K + '" stroke-width="2.5"/></g></svg>');
        },
        herbst: function (rnd, ecke) {
            return (ecke.links ? '' : haufen('links', rnd)) + (ecke.rechts ? '' : haufen('rechts', rnd)) +
                fallend(13, rnd, 10, 17, 20, 34, function (stil, i) { return blatt('ss-f ss-blatt', stil, BLATTFARBEN[i % BLATTFARBEN.length]); });
        }
    };

    /* ---------- besondere Tage: { ecke: welche Ecke belegt ist, html(rnd) } ---------- */
    function knall(stil, farbe, ab) {
        var s = '', i;
        for (i = 0; i < 12; i++) { s += '<g transform="rotate(' + (i * 30) + ')"><path d="M0,-' + (i % 2 ? 10 : 14) + ' V-' + (i % 2 ? 30 : 36) + '"/><circle cx="0" cy="-' + (i % 2 ? 37 : 44) + '" r="2.4" stroke="none"/></g>'; }
        return '<svg class="ss-knall" style="' + stil + ';color:' + farbe + ';--d:' + ab + 's" viewBox="-50 -50 100 100"><g stroke="currentColor" fill="currentColor" stroke-width="3" stroke-linecap="round">' + s + '</g></svg>';
    }
    var TAG = {
        nikolaus: { ecke: 'links', html: function () {
            return '<svg class="ss-ding ss-links" viewBox="0 0 120 120"><g stroke="' + K + '" stroke-width="3" stroke-linejoin="round">' +
                '<path d="M40,24 H78 V68 Q78,75 86,77 L101,81 Q113,85 112,97 V104 H40Z" fill="#d93a2b"/><path d="M48,34 V92" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-linecap="round"/>' +
                '<path d="M37,104 H114 V109 Q114,114 109,114 H42 Q37,114 37,109Z" fill="#3a2a22"/><rect x="34" y="10" width="50" height="20" rx="9" fill="#fff"/>' +
                '<ellipse cx="19" cy="101" rx="14" ry="12" fill="#b9793a"/></g>' +
                '<path d="M19,90 V112 M11,95 Q15,101 11,107 M27,95 Q23,101 27,107" stroke="#7a4a1c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
        } },
        weihnachten: { ecke: 'rechts', html: function () {
            var lichter = [[60, 44, '#ffd54a'], [48, 66, '#ff5a3c'], [72, 72, '#29e6ff'], [38, 98, '#ffd54a'], [60, 104, '#ff8fb3'], [84, 100, '#ff5a3c'], [58, 82, '#7dff8a']];
            return '<svg class="ss-ding ss-rechts ss-hoch" viewBox="0 0 120 150"><g stroke="' + K + '" stroke-width="3" stroke-linejoin="round">' +
                '<rect x="52" y="122" width="16" height="22" fill="#7a4a1c"/><path d="M60,18 L86,56 H74 L96,90 H82 L106,126 H14 L38,90 H24 L46,56 H34Z" fill="#2f9e4f"/>' +
                '<path d="M60,2 L63.6,11 L73,11.6 L65.8,17.8 L68,27 L60,22 L52,27 L54.2,17.8 L47,11.6 L56.4,11Z" fill="#ffc531" stroke-width="2"/></g>' +
                lichter.map(function (l, i) { return '<circle class="ss-licht" style="--d:-' + (i * 0.37).toFixed(2) + 's" cx="' + l[0] + '" cy="' + l[1] + '" r="4.6" fill="' + l[2] + '" stroke="' + K + '" stroke-width="1.5"/>'; }).join('') + '</svg>';
        } },
        feuerwerk: { ecke: 'oben', html: function () {
            return knall('left:2%;top:3%;width:clamp(110px,30vh,220px)', '#ffd54a', -1.2) + knall('right:21%;top:2%;width:clamp(80px,20vh,150px)', '#29e6ff', -0.4) +
                knall('left:17%;top:40%;width:clamp(70px,17vh,130px)', '#ff8fb3', -2) + knall('right:19%;top:50%;width:clamp(76px,18vh,140px)', '#7dff8a', -2.7);
        } },
        ostern: { ecke: 'links', html: function () {
            return '<svg class="ss-ding ss-links" viewBox="0 0 150 112"><g stroke="' + K + '" stroke-width="3">' +
                '<ellipse cx="38" cy="62" rx="24" ry="31" fill="#ff8fb3" transform="rotate(-12 38 62)"/><ellipse cx="78" cy="54" rx="25" ry="33" fill="#6ec6ff"/>' +
                '<ellipse cx="116" cy="64" rx="23" ry="30" fill="#ffd54a" transform="rotate(14 116 64)"/></g>' +
                '<path d="M55,48 L63,40 L71,48 L79,40 L87,48 L95,40 L101,48" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>' +
                '<path d="M56,66 H100" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
                '<g fill="#fff"><circle cx="30" cy="50" r="4"/><circle cx="44" cy="60" r="4"/><circle cx="30" cy="72" r="4"/><circle cx="46" cy="78" r="3"/></g>' +
                '<path d="M100,52 Q116,46 132,56 M98,68 Q116,62 136,72" fill="none" stroke="#ff8a1e" stroke-width="4" stroke-linecap="round"/>' +
                '<path d="M0,112 L6,84 L14,104 L22,78 L30,102 L40,82 L48,104 L58,80 L66,104 L76,84 L84,104 L94,80 L102,104 L112,82 L120,104 L130,80 L138,102 L146,86 L150,112Z" fill="#3fae4f" stroke="' + K + '" stroke-width="2" stroke-linejoin="round"/></svg>';
        } },
        kuerbis: { ecke: 'links', html: function () {
            return '<svg class="ss-ding ss-links" viewBox="0 0 130 120"><g stroke="' + K + '" stroke-width="3" stroke-linejoin="round">' +
                '<path d="M60,26 Q58,10 72,6 L78,14 Q68,17 70,27Z" fill="#4c7a2a"/><ellipse cx="65" cy="70" rx="57" ry="44" fill="#f28c1e"/></g>' +
                '<path d="M65,27 Q42,70 65,113 M65,27 Q88,70 65,113 M38,33 Q14,70 38,107 M92,33 Q116,70 92,107" fill="none" stroke="#c96a0c" stroke-width="2.5"/>' +
                '<g class="ss-glut" fill="#ffe36b" stroke="' + K + '" stroke-width="2.5" stroke-linejoin="round"><path d="M34,60 L50,46 L54,63Z"/><path d="M96,60 L80,46 L76,63Z"/>' +
                '<path d="M32,76 L45,83 L54,77 L65,85 L76,77 L85,83 L98,76 Q90,101 65,101 Q40,101 32,76Z"/></g></svg>';
        } }
    };

    /* Schicht für den Hangar. namen wie von heute(); opt.still = ohne Bewegung; opt.samen = Startwert für die Verteilung */
    function html(namen, opt) {
        var rnd = LB.zufall((opt && opt.samen) || 7), ecke = {}, s = '';
        namen = namen || heute(); opt = opt || {};
        namen.forEach(function (n) { if (TAG[n] && TAG[n].ecke) { ecke[TAG[n].ecke] = true; } });
        namen.forEach(function (n) { if (JAHRESZEIT[n]) { s += JAHRESZEIT[n](rnd, ecke); } });
        namen.forEach(function (n) { if (TAG[n]) { s += TAG[n].html(rnd); } });
        return '<div class="ss ' + namen.map(function (n) { return 'ss-' + n; }).join(' ') + (opt.still ? ' ss-still' : ' ss-lauf') + '" aria-hidden="true">' + s + '</div>';
    }

    LB.saison = { heute: heute, ostern: ostern, html: html, datum: null };

    LB.hangar.deko(function () {
        var d = LB.saison.datum || new Date(), E = LB.stand && LB.stand.einstellungen;
        /* Startwert aus dem Tag: am selben Tag liegt alles am selben Platz, am nächsten Tag etwas anders */
        return html(heute(d), { still: !!(E && E.effekte === false), samen: d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate() });
    });
})();
