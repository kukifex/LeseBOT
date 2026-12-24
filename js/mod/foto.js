/* Foto von der Buehne: LB.foto.mache({ svg, name }) → Promise mit einem PNG (Blob), 1600 × 1200.
   Der Roboter wird so aufgenommen, wie er gerade steht: Farben und laufende Bewegungen werden aus der Seite gelesen und fest in eine Kopie
   geschrieben (ein Bild kennt das Stylesheet der Seite nicht). Dahinter liegt der gewaehlte Hintergrund oder die Buehne, darunter das Namensschild. */
(function () {
    'use strict';
    var LB = window.LB, B = 1600, H = 1200, NS = 'http://www.w3.org/2000/svg';
    var LESEN = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity'];
    function bezug(w) { return String(w).replace(/url\(["']?[^"'#)]*#([^"')]+)["']?\)/g, 'url(#$1)'); }

    function kopie(svg) {
        var neu = svg.cloneNode(true), alt = svg.querySelectorAll('*'), k = neu.querySelectorAll('*'), i, cs, s;
        for (i = 0; i < alt.length; i++) {
            cs = getComputedStyle(alt[i]);
            if (cs.display === 'none') { k[i].setAttribute('style', 'display:none'); continue; }
            s = LESEN.map(function (n) { return n + ':' + bezug(cs.getPropertyValue(n)); });
            if (cs.transform && cs.transform !== 'none') { s.push('transform:' + cs.transform, 'transform-origin:' + cs.transformOrigin, 'transform-box:' + (cs.transformBox || 'view-box')); }
            k[i].setAttribute('style', s.join(';'));
        }
        neu.removeAttribute('class'); neu.removeAttribute('style'); neu.setAttribute('overflow', 'visible');
        return neu;
    }
    /* Bewegung des ganzen Roboters (Salto, Huepfer) auf die Groesse im Foto umgerechnet */
    function haltung(svg, f) {
        var cs = getComputedStyle(svg), m = /^matrix\(([^)]+)\)$/.exec(cs.transform || ''), o, z;
        if (!m) { return ''; }
        z = m[1].split(',').map(Number); o = cs.transformOrigin.split(' ').map(parseFloat);
        return 'translate(' + o[0] * f + ' ' + o[1] * f + ') matrix(' + [z[0], z[1], z[2], z[3], z[4] * f, z[5] * f].join(' ') + ') translate(' + -o[0] * f + ' ' + -o[1] * f + ')';
    }
    function buehne() {
        return '<defs><radialGradient id="ft-b" cx=".5" cy="1.1" r="1.05"><stop offset="0" stop-color="#6a4bc0"/><stop offset=".48" stop-color="#1f1648"/><stop offset="1" stop-color="#07060f"/></radialGradient></defs>' +
            '<rect width="1600" height="1200" fill="url(#ft-b)"/><path d="M330,-20 L20,1200 L620,1200Z M1270,-20 L980,1200 L1580,1200Z" fill="#fffad2" fill-opacity=".14"/><path d="M800,-20 L480,1200 L1120,1200Z" fill="#29e6ff" fill-opacity=".12"/>' +
            [0, 1500].map(function (x) { return '<rect x="' + x + '" width="100" height="1200" fill="#84141f"/><path d="M' + (x + 22) + ',0 V1200 M' + (x + 50) + ',0 V1200 M' + (x + 78) + ',0 V1200" stroke="#5a0c17" stroke-width="7"/>'; }).join('');
    }
    function mache(o) {
        var svg = o.svg, hoch = 960, breit = hoch * 400 / 530, f = breit / (svg.clientWidth || svg.parentNode.clientWidth), id = LB.stand && LB.extras.stand().hintergrund, lacke = document.querySelector('#rb-lacke defs');
        var wurzel = document.createElementNS(NS, 'svg'), rob = kopie(svg), g, hinten;
        wurzel.setAttribute('xmlns', NS); wurzel.setAttribute('width', B); wurzel.setAttribute('height', H); wurzel.setAttribute('viewBox', '0 0 ' + B + ' ' + H);
        hinten = id ? LB.show.szene(id).replace(/^<svg[^>]*>/, '<svg width="1600" height="1200" viewBox="0 0 600 400" preserveAspectRatio="xMidYMax slice">') : buehne();
        wurzel.innerHTML = (lacke ? '<defs>' + lacke.innerHTML + '</defs>' : '') + hinten + '<ellipse cx="800" cy="' + (o.name ? 1006 : 1086) + '" rx="400" ry="52" fill="#000" fill-opacity=".34"/>';
        g = document.createElementNS(NS, 'g');
        g.setAttribute('transform', 'translate(' + (B - breit) / 2 + ' ' + (o.name ? 70 : 150) + ') ' + haltung(svg, f));
        rob.setAttribute('width', breit); rob.setAttribute('height', hoch);
        g.appendChild(rob); wurzel.appendChild(g);
        return new Promise(function (ok, nein) {
            var bild = new Image(), uhr = setTimeout(function () { nein(new Error('Foto dauert zu lange')); }, 8000);
            bild.onerror = function () { clearTimeout(uhr); nein(new Error('Foto nicht lesbar')); };
            bild.onload = function () {
                var c = document.createElement('canvas'), x = c.getContext('2d');
                clearTimeout(uhr); c.width = B; c.height = H;
                try {
                    x.drawImage(bild, 0, 0, B, H);
                    if (o.name) { schild(x, o.name); }
                    c.toBlob(function (b) { if (b) { ok(b); } else { nein(new Error('Foto leer')); } }, 'image/png');
                } catch (e) { nein(e); }
            };
            bild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(wurzel));
        });
    }
    function schild(x, name) {
        var b, v;
        x.font = '700 92px Andika, sans-serif'; b = Math.max(360, x.measureText(name).width + 130);
        v = x.createLinearGradient(0, 1048, 0, 1172); v.addColorStop(0, '#ffe89a'); v.addColorStop(1, '#f0b730');
        x.beginPath();
        if (x.roundRect) { x.roundRect(800 - b / 2, 1048, b, 124, 26); } else { x.rect(800 - b / 2, 1048, b, 124); }
        x.fillStyle = v; x.fill(); x.lineWidth = 9; x.strokeStyle = '#fff3c4'; x.stroke();
        x.fillStyle = '#1b2748'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 800, 1114);
    }
    LB.foto = { mache: mache, B: B, H: H };
})();
