/* Testhilfe fuer den Einheitlichkeits-Durchgang (Plan 1.6): misst den Bildschirm, der gerade offen ist, und schreibt das Ergebnis
   in eine schmale Zeile am oberen Rand (gruen = nichts gefunden, rot = etwas gefunden).
   Aufruf: dev.html?demo=1&schirm=<id>&runden=30&mit=tests/mass.js[&nach=<ms>]
   Gemessen wird nach 2,5 s (oder &nach=): sichtbare Tippflaechen unter 56 px, Lesetext (Klasse lesetext) unter 28 px oder nicht in der
   Leseschrift, Tippflaechen und Lesetext ausserhalb des Fensters, Pikos Blase ueber Lesetext, mehr als ein Roboter im Bild. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    function sichtbar(el) {
        var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05 && !el.closest('[hidden]');
    }
    function name(el) { return (String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).split(' ').filter(Boolean).slice(0, 2).join('.') || el.tagName.toLowerCase()); }
    function mass() {
        /* Uebergaenge laufen in der Testzeit nicht mit (ein Licht, das angeht, bliebe im Bild dunkel): zu Ende fuehren */
        document.getAnimations().forEach(function (an) { try { if (window.CSSTransition && an instanceof CSSTransition) { an.finish(); } } catch (e) { /* egal */ } });
        var B = document.getElementById('buehne'), iw = window.innerWidth, ih = window.innerHeight, klein = [], schrift = [], raus = [], blase = [], bl = LB.q('.fx-blase'), br = bl ? bl.getBoundingClientRect() : null, z, rob;
        LB.qa('button', B).forEach(function (b) {
            var r = b.getBoundingClientRect();
            if (!sichtbar(b)) { return; }
            if (r.width < 55.5 || r.height < 55.5) { klein.push(name(b) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
            if (r.left < -1 || r.top < -1 || r.right > iw + 1 || r.bottom > ih + 1) { raus.push(name(b)); }
        });
        LB.qa('.lesetext', B).forEach(function (e) {
            var r = e.getBoundingClientRect(), cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
            if (!sichtbar(e) || !e.textContent.trim()) { return; }
            if (fs < 27.5) { schrift.push(name(e) + ' ' + Math.round(fs) + 'px'); }
            if (!/Andika/.test(cs.fontFamily)) { schrift.push(name(e) + ' Schrift ' + cs.fontFamily.slice(0, 18)); }
            if (r.left < -1 || r.top < -1 || r.right > iw + 1 || r.bottom > ih + 1) { raus.push(name(e) + ' „' + e.textContent.trim().slice(0, 12) + '“'); }
            if (br && r.left < br.right && r.right > br.left && r.top < br.bottom - 4 && r.bottom > br.top + 4) { blase.push(name(e) + ' „' + e.textContent.trim().slice(0, 12) + '“'); }
        });
        rob = LB.qa('svg.rb', B).filter(function (s) { return sichtbar(s) && !s.classList.contains('fig') && s.getBoundingClientRect().height > 60; }).length;
        function teil(n, l) { return l.length ? n + ' ' + l.length + ': ' + l.filter(function (x, i) { return l.indexOf(x) === i; }).slice(0, 5).join(', ') + ' · ' : ''; }
        var t = teil('ZU KLEIN', klein) + teil('SCHRIFT', schrift) + teil('AUSSERHALB', raus) + teil('BLASE ÜBER TEXT', blase) + (rob > 1 ? 'ROBOTER ' + rob + ' · ' : '') + (LB.fehler.length ? 'SKRIPT ' + LB.fehler.join(' | ') : '');
        z = document.createElement('div');
        z.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99;padding:1px 6px;font:11px/1.25 Consolas,monospace;pointer-events:none;color:#000;background:' + (t ? '#ff8a7a' : '#7dff8a');
        z.textContent = (P.get('schirm') || '') + ' ' + iw + '×' + ih + ' · ' + LB.qa('button', B).filter(sichtbar).length + ' Tippflächen, ' + LB.qa('.lesetext', B).filter(sichtbar).length + ' Lesetexte · ' + (t || 'nichts gefunden');
        document.body.appendChild(z);
    }
    window.addEventListener('load', function () { setTimeout(mass, parseInt(P.get('nach'), 10) || 2500); });
})();
