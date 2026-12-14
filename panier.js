/* Panier Les Filets d'Erquy : stocké dans le navigateur (localStorage), partagé entre le site et l'espace clients. */
(function () {
  var KEY = 'lfe_panier_v1';
  var UNITES = ['kg', 'pièce', 'colis'];
  var mem = [];            // secours si le stockage du navigateur est bloqué
  var listeners = [];

  function clean(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    raw.slice(0, 60).forEach(function (l) {
      if (!l || typeof l.produit !== 'string') return;
      var q = parseFloat(l.quantite);
      if (!(q > 0) || q > 10000) return;
      var produit = l.produit.trim().slice(0, 120);
      if (!produit) return;
      out.push({
        produit: produit,
        calibre: typeof l.calibre === 'string' ? l.calibre.trim().slice(0, 80) : '',
        quantite: Math.round(q * 10) / 10,
        unite: UNITES.indexOf(l.unite) >= 0 ? l.unite : 'kg'
      });
    });
    return out;
  }

  function read() {
    try {
      var s = window.localStorage.getItem(KEY);
      return s ? clean(JSON.parse(s)) : [];
    } catch (e) { return clean(mem); }
  }

  function write(lines) {
    lines = clean(lines);
    mem = lines;
    try { window.localStorage.setItem(KEY, JSON.stringify(lines)); } catch (e) { /* stockage bloqué : on garde la mémoire */ }
    listeners.forEach(function (fn) { try { fn(lines); } catch (e) {} });
    return lines;
  }

  var P = {
    get: read,
    set: write,
    clear: function () { return write([]); },
    count: function () { return read().length; },
    add: function (item) {
      var lines = read();
      var q = parseFloat(item.quantite) || 1;
      var found = lines.filter(function (l) {
        return l.produit === item.produit && l.calibre === (item.calibre || '') && l.unite === item.unite;
      })[0];
      if (found) found.quantite = Math.min(10000, Math.round((found.quantite + q) * 10) / 10);
      else lines.push({ produit: item.produit, calibre: item.calibre || '', quantite: q, unite: item.unite });
      return write(lines);
    },
    remove: function (i) { var l = read(); l.splice(i, 1); return write(l); },
    onChange: function (fn) { listeners.push(fn); },
    unites: UNITES
  };

  // synchronisation entre onglets
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) listeners.forEach(function (fn) { try { fn(read()); } catch (x) {} });
  });
  window.LFEPanier = P;
})();
