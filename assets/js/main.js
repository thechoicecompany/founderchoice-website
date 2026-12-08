/* Page logic. Reads data-page on <body> and runs the matching renderer. */
(function () {
  "use strict";
  var FC = window.FC, P = window.PRODUCTS, Cart = window.Cart, WA = window.WA, fmt = window.fmt;
  var PH = "assets/images/placeholder.svg";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function img(src, alt, w, h, eager) {
    return '<img src="' + esc(src) + '" alt="' + esc(alt) + '" width="' + w + '" height="' + h + '"' + (eager ? "" : ' loading="lazy"') +
      " decoding=\"async\" onerror=\"this.onerror=null;this.src='" + PH + "'\">";
  }
  function param(k) { return new URLSearchParams(location.search).get(k) || ""; }
  function byId(id) { return P.filter(function (p) { return p.id === id; })[0]; }
  function unitLabel(p, qty) {
    var price = qty === undefined ? Cart.startingPrice(p) : Cart.unitPrice(p, qty);
    return Cart.minimum(p) > 1 ? "From " + fmt(price) + " each" : fmt(price);
  }
  function categories() {
    var m = {}; P.forEach(function (p) { m[p.category] = (m[p.category] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { name: k, n: m[k] }; });
  }
  function toast(msg) {
    var t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }
  function reveal(root) {
    var els = $$(".reveal:not(.in)", root);
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }
  function card(p) {
    var url = "product.html?id=" + encodeURIComponent(p.id);
    var min = Cart.minimum(p);
    var addLabel = esc("Add " + (min > 1 ? min + " units of " : "") + p.name + " to cart");
    var quickAdd = p.inStock
      ? '<button type="button" class="quick-add" data-add="' + esc(p.id) + '" aria-label="' + addLabel + '" title="' + addLabel + '"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 8.5h12l1 12H5l1-12Z"/><path d="M9 9V6a3 3 0 1 1 6 0v3m-6 5.5h6m-3-3v6"/></svg></button>'
      : '<span class="card-stock">Sold out</span>';
    return '<article class="card"><div class="card-plate">' +
      '<a class="card-img" href="' + url + '" tabindex="-1" aria-hidden="true">' + img(p.images[0], "", 640, 640) + '</a>' + quickAdd + '</div>' +
      '<div class="card-body"><p class="card-category">' + esc(p.category) + '</p><h3><a href="' + url + '">' + esc(p.name) + '</a></h3>' +
      '<p class="card-price">' + unitLabel(p) + '</p>' +
      (min > 1 ? '<p class="card-min">Min. ' + min + ' units</p>' : "") + '</div></article>';
  }

  /* ---------- shared chrome ---------- */
  function chrome() {
    var header = $(".store-header"), nav = $("#nav"), menu = $(".nav-toggle");
    var search = $(".header-search"), query = $("#header-query");

    function toggleMenu(open) {
      nav.classList.toggle("is-open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    menu.addEventListener("click", function () {
      var open = menu.getAttribute("aria-expanded") !== "true";
      search.open = false;
      toggleMenu(open);
      if (open) $("a", nav).focus();
    });
    $("summary", search).addEventListener("click", function () { toggleMenu(false); });
    search.addEventListener("toggle", function () { if (search.open) query.focus(); });
    document.addEventListener("click", function (event) {
      if (!search.contains(event.target)) search.open = false;
      if (!header.contains(event.target)) toggleMenu(false);
    });
    header.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !header.contains(event.relatedTarget)) {
        search.open = false;
        toggleMenu(false);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (search.open) {
        search.open = false;
        $("summary", search).focus();
      } else if (menu.getAttribute("aria-expanded") === "true") {
        toggleMenu(false);
        menu.focus();
      }
    });
    var compactHeader = window.matchMedia && window.matchMedia("(max-width: 850px)");
    if (compactHeader && compactHeader.addEventListener) {
      compactHeader.addEventListener("change", function () { toggleMenu(false); });
    }
    chrome.collection = function (category, searchTerm) {
      query.value = searchTerm;
      $$("#nav a").forEach(function (link) {
        var target = new URL(link.href).searchParams;
        if ((target.get("cat") || "") === category && (target.get("q") || "") === searchTerm) {
          link.setAttribute("aria-current", "page");
        } else link.removeAttribute("aria-current");
      });
    };
    if (document.body.dataset.page === "cart") $(".store-cart").setAttribute("aria-current", "page");
    chrome.wa();
    $$("[data-fc]").forEach(function (el) { var v = FC[el.getAttribute("data-fc")]; if (v) el.textContent = v; });
    $$("[data-fc-mail]").forEach(function (a) { a.href = "mailto:" + FC.email; a.textContent = FC.email; });
    $$("[data-fc-tel]").forEach(function (a) { a.href = "tel:" + FC.phone.replace(/[^\d+]/g, ""); a.textContent = FC.phone; });
    var y = $("[data-year]"); if (y) y.textContent = new Date().getFullYear();
    Cart.badge();
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]"); if (!b) return;
      var p = byId(b.getAttribute("data-add")); if (!p) return;
      Cart.add(p.id); toast(p.name + " added to cart");
    });
  }

  /* ---------- home ---------- */
  function home() {
    var picks = [
      "crest-faux-leather-laptop-bag-15-inch",
      "premium-eco-friendly-corporate-gift-set",
      "smart-temperature-display-vacuum-bottle-500ml",
      "diamond-cut-crystal-glass-jar-candle"
    ];
    $("#featured").innerHTML = picks.map(byId).filter(Boolean).map(card).join("");

    var campaign = $("[data-campaign]");
    var image = $("#campaignImage"), source = $("source", campaign);
    var label = $("#campaignLabel"), title = $("#campaignTitle span"), emphasis = $("#campaignTitle em");
    var intro = $("#campaignIntro"), link = $("#campaignLink"), linkText = $("span", link);
    var edits = [
      {
        image: "everyday-edit", alt: image.alt, label: label.textContent, title: title.textContent,
        emphasis: emphasis.textContent, intro: intro.textContent, action: linkText.textContent, url: link.getAttribute("href")
      },
      {
        image: "desk-edit", alt: "Two cloth and leather journals with a brass-trimmed pen",
        label: "The desk edit", title: "Room for", emphasis: "your ideas.",
        intro: "Diaries, pen sets and stationery for meeting notes, first drafts and plans worth keeping.",
        action: "Shop stationery", url: "products.html?cat=Stationery"
      },
      {
        image: "gifting-edit", alt: "A forest green gift box with a notebook, copper bottle and pen",
        label: "The gifting edit", title: "Gifts with", emphasis: "a personal touch.",
        intro: "Find boxed sets for team welcomes, festive gatherings and the people who make work better.",
        action: "Shop gift sets", url: "products.html?q=gift%20set"
      }
    ];
    var current = 0;
    $(".campaign-controls", campaign).hidden = false;
    campaign.addEventListener("click", function (event) {
      var button = event.target.closest("[data-slide]");
      if (!button) return;
      current = (current + Number(button.dataset.slide) + edits.length) % edits.length;
      var edit = edits[current];
      var imagePath = "assets/images/hero/" + edit.image;
      source.srcset = imagePath + "-small.webp";
      image.src = imagePath + ".webp";
      image.alt = edit.alt;
      campaign.dataset.edit = edit.image;
      label.textContent = edit.label;
      title.textContent = edit.title;
      emphasis.textContent = edit.emphasis;
      intro.textContent = edit.intro;
      link.href = edit.url;
      linkText.textContent = edit.action;
      $("#campaignNumber").textContent = String(current + 1).padStart(2, "0");
      $("#campaignStatus").textContent = edit.label + ", collection " + (current + 1) + " of " + edits.length;
    });
  }

  /* ---------- products ---------- */
  function products() {
    var q = $("#q"), sort = $("#sort"), category = $("#category"), grid = $("#grid");
    var clear = $("#clearFilters");
    categories().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (c) {
      category.add(new Option(c.name, c.name));
    });
    q.value = param("q");
    category.value = param("cat");
    if (category.selectedIndex < 0) category.value = "";
    sort.value = ["low", "high"].includes(param("sort")) ? param("sort") : "new";
    function draw() {
      var query = q.value.trim(), search = query.toLowerCase(), cat = category.value;
      chrome.collection(cat, query);
      var list = P.filter(function (p) {
        return (!cat || p.category === cat) && (!search || (p.name + " " + p.category + " " + p.short).toLowerCase().includes(search));
      });
      if (sort.value !== "new") {
        var direction = sort.value === "low" ? 1 : -1;
        list.sort(function (a, b) { return direction * (Cart.startingPrice(a) - Cart.startingPrice(b)); });
      }
      $("#collectionTitle").textContent = cat || "All products";
      grid.innerHTML = list.map(card).join("");
      $("#empty").hidden = list.length > 0;
      grid.hidden = list.length === 0;
      clear.hidden = !(cat || query);
      $("#resultCount").textContent = list.length + (list.length === 1 ? " product" : " products") + (query ? " matching “" + query + "”" : "");
    }
    function update() {
      var url = new URL(location.href);
      var filters = { q: q.value.trim(), cat: category.value, sort: sort.value === "new" ? "" : sort.value };
      Object.keys(filters).forEach(function (key) {
        if (filters[key]) url.searchParams.set(key, filters[key]);
        else url.searchParams.delete(key);
      });
      if (location.protocol !== "file:") history.replaceState(null, "", url);
      draw();
    }
    function reset() {
      q.value = ""; category.value = "";
      update(); q.focus();
    }
    q.addEventListener("input", update);
    sort.addEventListener("change", update);
    category.addEventListener("change", update);
    clear.addEventListener("click", reset);
    $("#resetFilters").addEventListener("click", reset);
    draw();
  }

  /* ---------- product detail ---------- */
  function product() {
    var root = $("#pd"), p = byId(param("id"));
    if (!p) {
      $(".shop-crumbs").hidden = true;
      root.innerHTML = '<div class="shop-empty"><h1>Product unavailable</h1><p>Browse the shop to find another option.</p><a class="btn" href="products.html">See all products</a></div>';
      $("#relatedWrap").hidden = true; document.title = "Product not found | " + FC.brand; return;
    }
    var url = FC.site + "/product.html?id=" + encodeURIComponent(p.id);
    document.title = p.name + " | " + FC.brand;
    var md = $('meta[name="description"]'); if (md) md.content = p.short;
    var cn = $('link[rel="canonical"]'); if (cn) cn.href = url;
    var og = $('meta[property="og:title"]'); if (og) og.content = p.name + " | " + FC.brand;
    $("#crumbCat").textContent = p.category; $("#crumbCat").href = "products.html?cat=" + encodeURIComponent(p.category);
    $("#crumbName").textContent = p.name;

    var min = Cart.minimum(p), max = Cart.maximum(p), bulk = min > 1;
    var rates = [{ minQuantity: min, price: p.price }].concat(p.priceTiers || []);
    var rateList = rates.length > 1 ? '<details class="product-details"><summary>Bulk pricing</summary><table class="rate-table"><thead><tr><th scope="col">Quantity</th><th scope="col">Unit price</th></tr></thead><tbody>' + rates.map(function (rate, i) {
      var next = rates[i + 1];
      var range = next ? rate.minQuantity + "–" + (next.minQuantity - 1) : rate.minQuantity + "+";
      return "<tr><td>" + range + " units</td><td>" + fmt(rate.price) + "</td></tr>";
    }).join("") + "</tbody></table></details>" : "";
    var thumbs = p.images.length > 1 ? '<div class="thumbs">' + p.images.map(function (s, i) {
      return '<button type="button" data-thumb="' + i + '" aria-label="Show image ' + (i + 1) + '" aria-pressed="' + (i === 0) + '">' + img(s, "", 120, 150) + "</button>";
    }).join("") + "</div>" : "";
    root.innerHTML =
      '<div class="pd"><div class="gallery"><div class="gal-main" id="galMain">' + img(p.images[0], p.name, 900, 1125, true) + "</div>" + thumbs + "</div>" +
      '<div class="pd-info"><a class="product-category" href="products.html?cat=' + encodeURIComponent(p.category) + '">' + esc(p.category) + '</a><h1>' + esc(p.name) + '</h1>' +
      '<div class="product-pricing"><p class="unit-price" id="unitPrice">' + unitLabel(p, min) + '</p>' +
      (bulk ? '<p class="product-min">Minimum order of ' + min + ' units</p>' : '') + '</div><p class="product-description">' + esc(p.short) + '</p>' +
      (p.inStock ? '<div class="purchase"><label for="qty">Quantity</label><div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button>' +
        '<input id="qty" type="number" inputmode="numeric" min="' + min + '" max="' + max + '" value="' + min + '"><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>' +
        '<button type="button" class="btn" id="addBtn">Add to cart</button></div>' +
        '<a class="wa-order" id="waOrder" target="_blank" rel="noopener" href="#">' + (bulk ? "Request a quote on WhatsApp" : "Order on WhatsApp") + ' <span aria-hidden="true">&nearr;</span></a>' +
        '<p class="order-note">We’ll confirm stock, the final price and delivery before you pay.</p></div>'
        : '<div class="purchase"><p>Currently sold out</p><a class="wa-order" data-wa-link href="contact.html">Ask about availability on WhatsApp <span aria-hidden="true">&nearr;</span></a></div>') +
      '<details class="product-details" open><summary>Product details</summary><ul class="specs">' + p.details.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + '</ul></details>' + rateList +
      "</div></div>";
    chrome.wa();

    var main = $("#galMain");
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-thumb]");
      if (t) { main.innerHTML = img(p.images[+t.getAttribute("data-thumb")], p.name, 900, 1125, true); $$("[data-thumb]", root).forEach(function (b) { b.setAttribute("aria-pressed", String(b === t)); }); }
    });
    var qty = $("#qty");
    if (qty) {
      function n() { return Cart.quantity(p, qty.value); }
      function wa() {
        $("#unitPrice").textContent = unitLabel(p, n());
        $("#waOrder").href = WA.link(WA.single(p, n()));
        $('[data-q="-1"]', root).disabled = n() <= min;
        $('[data-q="1"]', root).disabled = n() >= max;
      }
      qty.addEventListener("input", wa); qty.addEventListener("change", function () { qty.value = n(); wa(); });
      $$("[data-q]", root).forEach(function (b) { b.addEventListener("click", function () { qty.value = Cart.quantity(p, n() + Number(b.getAttribute("data-q"))); wa(); }); });
      $("#addBtn").addEventListener("click", function () { Cart.add(p.id, n()); toast("Added to cart"); });
      wa();
    }

    var rel = P.filter(function (x) { return x.id !== p.id && x.category === p.category; });
    if (rel.length < 3) rel = rel.concat(P.filter(function (x) { return x.id !== p.id && x.category !== p.category; }));
    var rb = $("#related"); rb.innerHTML = rel.slice(0, 4).map(card).join(""); reveal(rb);

    var ld = document.createElement("script"); ld.type = "application/ld+json";
    var offer = { "@type": "Offer", url: url, priceCurrency: "INR", availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" };
    if (bulk) {
      offer.seller = { "@type": "Organization", name: FC.brand };
      offer.eligibleQuantity = { "@type": "QuantitativeValue", minValue: min, unitCode: "C62" };
      offer.priceSpecification = rates.map(function (rate, i) {
        var eligible = { "@type": "QuantitativeValue", minValue: rate.minQuantity, unitCode: "C62" };
        if (rates[i + 1]) eligible.maxValue = rates[i + 1].minQuantity - 1;
        return { "@type": "UnitPriceSpecification", minPrice: rate.price, priceCurrency: "INR", unitCode: "C62", eligibleQuantity: eligible };
      });
    } else { offer.price = p.price; }
    var brand = p.brand || (bulk ? null : FC.brand);
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short, category: p.category,
      image: p.images.map(function (s) { return new URL(s, FC.site + "/").href; }), brand: brand ? { "@type": "Brand", name: brand } : undefined,
      offers: offer });
    document.head.appendChild(ld);
  }

  /* ---------- cart ---------- */
  function cart() {
    var list = $("#cartList"), wrap = $("#cartWrap"), empty = $("#cartEmpty"), form = $("#orderForm");
    function updateLine(row, product, qty) {
      var min = Cart.minimum(product), bulk = min > 1;
      $("[data-quantity]", row).value = qty;
      $('[data-cq="-1"]', row).disabled = bulk && qty === min;
      $('[data-cq="1"]', row).disabled = qty === Cart.maximum(product);
      $(".line-unit", row).textContent = unitLabel(product, qty) + (bulk ? " · Min. " + min : " each");
      $(".line-end span", row).textContent = (bulk ? "From " : "") + fmt(Cart.unitPrice(product, qty) * qty);
    }
    function updateTotal() {
      var hasBulk = Cart.lines().some(function (line) { return Cart.minimum(line.p) > 1; });
      $("#cartTotalLabel").textContent = hasBulk ? "Estimated total" : "Total";
      $("#cartTotal").textContent = (hasBulk ? "From " : "") + fmt(Cart.total());
      $("#orderAction").textContent = hasBulk ? "Request quote on WhatsApp" : "Send order on WhatsApp";
    }
    function draw() {
      var L = Cart.lines();
      empty.hidden = L.length > 0; wrap.hidden = L.length === 0;
      if (!L.length) return;
      list.innerHTML = L.map(function (l) {
        var u = "product.html?id=" + encodeURIComponent(l.p.id), min = Cart.minimum(l.p);
        return '<li class="line"><a class="line-img" href="' + u + '" tabindex="-1" aria-hidden="true">' + img(l.p.images[0], "", 176, 220) + "</a>" +
          '<div class="line-info"><a href="' + u + '">' + esc(l.p.name) + '</a><span class="line-unit"></span>' +
          '<div class="qty sm"><button type="button" data-cq="-1" aria-label="Decrease quantity of ' + esc(l.p.name) + '">−</button>' +
          '<input type="number" inputmode="numeric" data-quantity="' + esc(l.p.id) + '" min="' + min + '" max="' + Cart.maximum(l.p) + '" aria-label="Quantity of ' + esc(l.p.name) + '">' +
          '<button type="button" data-cq="1" aria-label="Increase quantity of ' + esc(l.p.name) + '">+</button></div></div>' +
          '<div class="line-end"><span></span><button type="button" class="shop-link" data-rm="' + esc(l.p.id) + '" aria-label="Remove ' + esc(l.p.name) + '">Remove</button></div></li>';
      }).join("");
      L.forEach(function (line, i) { updateLine(list.children[i], line.p, line.qty); });
      updateTotal();
    }
    function setQuantity(input, value) {
      var product = byId(input.dataset.quantity);
      var qty = Cart.quantity(product, value);
      Cart.setQty(product.id, qty);
      updateLine(input.closest(".line"), product, qty);
      updateTotal();
    }
    list.addEventListener("change", function (e) {
      var input = e.target.closest("[data-quantity]");
      if (input) setQuantity(input, input.value);
    });
    list.addEventListener("click", function (e) {
      var q = e.target.closest("[data-cq]"), r = e.target.closest("[data-rm]");
      if (q) {
        var input = $("[data-quantity]", q.closest(".line"));
        var value = Number(input.value) + Number(q.dataset.cq);
        if (value <= 0) { Cart.remove(input.dataset.quantity); draw(); }
        else setQuantity(input, value);
      }
      if (r) { Cart.remove(r.getAttribute("data-rm")); draw(); }
    });
    $("#clearCart").addEventListener("click", function () { Cart.clear(); draw(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var ok = true;
      function check(id, test, msg) {
        var f = $("#" + id), er = $("#" + id + "-err"), bad = !test(f.value.trim());
        er.textContent = bad ? msg : ""; f.setAttribute("aria-invalid", String(bad));
        if (bad && ok) f.focus(); ok = ok && !bad;
      }
      check("c-name", function (v) { return v.length >= 2; }, "Please enter your name.");
      check("c-phone", function (v) { var d = v.replace(/\D/g, ""); return d.length >= 10 && d.length <= 13; }, "Enter a phone number with 10 to 13 digits.");
      check("c-address", function (v) { return v.length >= 8; }, "Please enter your full delivery address.");
      if (!ok) return;
      var text = WA.order(Cart.lines(), { name: $("#c-name").value.trim(), phone: $("#c-phone").value.trim(), address: $("#c-address").value.trim(), note: $("#c-note").value.trim() });
      window.open(WA.link(text), "_blank", "noopener");
    });
    draw();
  }

  /* ---------- contact ---------- */
  function contact() {
    var f = $("#msgForm"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = $("#m-name"), m = $("#m-msg"), ok = true;
      [[n, "m-name"], [m, "m-msg"]].forEach(function (x) {
        var bad = x[0].value.trim().length < 2; $("#" + x[1] + "-err").textContent = bad ? "This field is required." : "";
        x[0].setAttribute("aria-invalid", String(bad)); if (bad && ok) x[0].focus(); ok = ok && !bad;
      });
      if (ok) window.open(WA.link("Hi " + FC.brand + ", this is " + n.value.trim() + ".\n" + m.value.trim()), "_blank", "noopener");
    });
  }

  chrome.wa = function () { $$("[data-wa-link]").forEach(function (a) { a.href = WA.link("Hi " + FC.brand + ", I have a question."); a.target = "_blank"; a.rel = "noopener"; }); };
  chrome();
  var page = document.body.getAttribute("data-page");
  var map = { home: home, products: products, product: product, cart: cart, contact: contact };
  if (map[page]) map[page]();
  reveal(document);
})();
