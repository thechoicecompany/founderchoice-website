/* Cart (localStorage) and WhatsApp message builder. No server involved. */
(function () {
  "use strict";
  var KEY = "fc_cart_v1";
  function productById(id) { return window.PRODUCTS.find(function (p) { return p.id === id; }); }
  function minimum(p) { return p.minQuantity || 1; }
  function maximum(p) { return minimum(p) > 1 ? Math.max(99999, minimum(p)) : 99; }
  function quantity(p, value) {
    var n = Math.floor(Number(value));
    return Number.isFinite(n) ? Math.max(minimum(p), Math.min(maximum(p), n)) : minimum(p);
  }
  function unitPrice(p, qty) {
    return (p.priceTiers || []).reduce(function (price, tier) {
      return qty >= tier.minQuantity ? tier.price : price;
    }, p.price);
  }
  function startingPrice(p) {
    return (p.priceTiers || []).reduce(function (lowest, tier) { return Math.min(lowest, tier.price); }, p.price);
  }
  var C = {
    minimum: minimum, maximum: maximum, quantity: quantity,
    unitPrice: unitPrice, startingPrice: startingPrice,
    get: function () {
      try {
        var items = JSON.parse(localStorage.getItem(KEY));
        if (!Array.isArray(items)) return [];
        return items.reduce(function (saved, item) {
          var p = item && productById(item.id);
          if (p && item.qty > 0) saved.push({ id: p.id, qty: quantity(p, item.qty) });
          return saved;
        }, []);
      } catch (e) { return []; }
    },
    save: function (a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} C.badge(); },
    add: function (id, qty) {
      var p = productById(id);
      if (!p || !p.inStock) return;
      var a = C.get(), i = a.find(function (x) { return x.id === id; });
      qty = quantity(p, qty);
      if (i) i.qty = quantity(p, i.qty + qty); else a.push({ id: id, qty: qty });
      C.save(a);
    },
    setQty: function (id, q) {
      var p = productById(id);
      if (!p) return;
      if (q <= 0) { C.remove(id); return; }
      C.save(C.get().map(function (x) { return x.id === id ? { id: id, qty: quantity(p, q) } : x; }));
    },
    remove: function (id) { C.save(C.get().filter(function (x) { return x.id !== id; })); },
    clear: function () { C.save([]); },
    lines: function () {
      return C.get().map(function (l) {
        var p = productById(l.id);
        return p ? { p: p, qty: l.qty } : null;
      }).filter(Boolean);
    },
    count: function () { return C.get().reduce(function (s, x) { return s + x.qty; }, 0); },
    total: function () { return C.lines().reduce(function (s, l) { return s + unitPrice(l.p, l.qty) * l.qty; }, 0); },
    badge: function () {
      var n = C.count();
      Array.prototype.forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) { el.textContent = n; el.hidden = n === 0; });
    }
  };
  function fmt(n) { return window.FC.currency + Number(n).toLocaleString("en-IN"); }
  function link(text) { return "https://wa.me/" + window.FC.whatsapp + "?text=" + encodeURIComponent(text); }
  function lineAmount(p, qty) {
    var price = unitPrice(p, qty);
    return minimum(p) > 1 ? fmt(price) + " each, from " + fmt(price * qty) : fmt(price * qty);
  }
  function order(lines, c) {
    var bulk = lines.some(function (l) { return minimum(l.p) > 1; });
    var t = (bulk ? "Quote request - " : "New order - ") + window.FC.brand + "\n\nName: " + c.name + "\nPhone: " + c.phone + "\nAddress: " + c.address + "\n\nItems:\n";
    var total = 0;
    lines.forEach(function (l, i) {
      total += unitPrice(l.p, l.qty) * l.qty;
      t += (i + 1) + ". " + l.p.name + " x" + l.qty + " - " + lineAmount(l.p, l.qty) + "\n";
    });
    t += (bulk ? "\nEstimated total: from " : "\nTotal: ") + fmt(total);
    if (c.note) t += "\nNote: " + c.note;
    return t;
  }
  function single(p, qty) {
    var u = window.FC.site + "/product.html?id=" + encodeURIComponent(p.id);
    var request = minimum(p) > 1 ? ", please quote for:\n" : ", I want to order:\n";
    return "Hi " + window.FC.brand + request + p.name + " x" + qty + " - " + lineAmount(p, qty) + "\n" + u;
  }
  window.Cart = C; window.fmt = fmt; window.WA = { link: link, order: order, single: single };
})();
