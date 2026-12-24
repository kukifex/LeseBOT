/* Drucken: ein Behaelter direkt in der Seite, den nur das Druck-Stylesheet zeigt (css/s-familie.css, css/s-woche.css).
   LB.druck.blatt(id, html, opt) – id 'fam-druck' oder 'wo-druck'; opt.klasse, opt.einpassen = auf eine Seite verkleinern. Liefert den Behaelter oder null.

   Zwei Eigenheiten des iPads, die hier stecken (Quellen im README, "Printing"):
   1. window.print() kehrt sofort zurueck und "afterprint" kommt, waehrend der Druckdialog noch offen ist; er liest die Seite spaeter und bei jeder
      Aenderung im Dialog noch einmal. Darum bleibt das Blatt stehen, bis das naechste gedruckt wird – sonst kommt eine leere Seite aus dem Drucker.
   2. Es druckt Millimeter etwa 7 % groesser und beachtet @page size nicht. Darum ist ein Blatt hoechstens HOCH × BREIT gross und nicht volles A4. */
(function () {
    'use strict';
    var LB = window.LB, BREIT = 172, HOCH = 240, MM = 96 / 25.4;
    function raeume() {
        ['fam-druck', 'wo-druck'].forEach(function (id) { var d = document.getElementById(id); if (d) { d.remove(); } });
        document.documentElement.classList.remove('wo-druckt');
    }
    /* Inhalt mit fliessender Hoehe so weit verkleinern, dass er auf eine Seite passt; die Breite bleibt ausgenutzt */
    function einpassen(d) {
        var p = d.firstElementChild, z;
        d.style.cssText = 'display:block;position:absolute;left:-9999px;top:0;width:' + BREIT + 'mm';
        for (z = 1; z >= 0.4; z -= 0.03) {
            p.style.maxWidth = 'none'; p.style.zoom = 1; p.style.width = (BREIT / z).toFixed(1) + 'mm';
            if (p.getBoundingClientRect().height * z <= HOCH * MM) { break; }
        }
        p.style.zoom = z.toFixed(2); d.dataset.zoom = z.toFixed(2);
        d.style.cssText = '';
    }
    function blatt(id, html, opt) {
        var d;
        opt = opt || {};
        raeume();
        d = LB.el('div', { id: id, class: opt.klasse || '' }, html);
        document.body.appendChild(d);
        if (id === 'wo-druck') { document.documentElement.classList.add('wo-druckt'); }
        if (opt.einpassen) { einpassen(d); }
        if (typeof window.print !== 'function') { raeume(); return null; }
        try { window.print(); } catch (e) { raeume(); return null; }
        return d;
    }
    LB.druck = { blatt: blatt, raeume: raeume, BREIT: BREIT, HOCH: HOCH };
})();
