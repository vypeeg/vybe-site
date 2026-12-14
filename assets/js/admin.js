(function () {
  "use strict";

  var src = window.VYBE_CATALOG || { settings: { prices: {} }, categories: [], posters: [] };
  var state = JSON.parse(JSON.stringify(src));

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function uid() { return "poster-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7); }
  function num(v, fallback) { var n = Number(v); return Number.isFinite(n) && n >= 0 ? n : fallback; }

  var SIZES = ["10x20", "15x20", "20x30", "30x40", "40x50"];
  var SIZE_DEFAULT_ON = { "20x30": true, "30x40": true };
  var SIZE_DEFAULT_PRICE = { "20x30": 200, "30x40": 330 };
  function sizeLabel(sz) { return sz.replace("x", " × "); }

  var GOV_AR = ["القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الشرقية", "الدقهلية", "الغربية", "المنوفية", "البحيرة", "كفر الشيخ", "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "شمال سيناء", "جنوب سيناء", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح"];

  function normalize() {
    state.settings = state.settings || {};
    state.settings.whatsapp = String(state.settings.whatsapp || "").replace(/\D/g, "");
    state.settings.display = String(state.settings.display || "");
    state.settings.tiktok = String(state.settings.tiktok || "").replace(/^@/, "").trim();
    state.settings.instagram = String(state.settings.instagram || "").replace(/^@/, "").trim();
    state.settings.sheetWebhook = String(state.settings.sheetWebhook || "").trim();
    state.settings.prices = state.settings.prices || {};
    state.settings.sizeEnabled = state.settings.sizeEnabled || {};
    SIZES.forEach(function (sz) {
      state.settings.prices[sz] = num(state.settings.prices[sz], SIZE_DEFAULT_PRICE[sz] || 0);
      var on = sz in state.settings.sizeEnabled ? state.settings.sizeEnabled[sz] !== false : !!SIZE_DEFAULT_ON[sz];
      state.settings.sizeEnabled[sz] = on;
    });
    state.settings.shipping = state.settings.shipping || {};
    GOV_AR.forEach(function (g) { state.settings.shipping[g] = num(state.settings.shipping[g], 90); });
    state.settings.shippingDefault = num(state.settings.shippingDefault, 90);
    if (!Array.isArray(state.categories)) state.categories = [];
    if (!Array.isArray(state.posters)) state.posters = [];
    state.categories = state.categories.map(function (c, i) {
      return { id: String(c.id || "cat-" + (i + 1)).trim(), ar: String(c.ar || ""), en: String(c.en || "") };
    });
    var seenIds = {};
    state.posters = state.posters.map(function (p) {
      var baseId = String(p.id || "").trim() || uid();
      var uniq = baseId, nn = 2;
      while (seenIds[uniq]) uniq = baseId + "-" + (nn++);
      seenIds[uniq] = true;
      var o = {
        id: uniq,
        cat: String(p.cat || (state.categories[0] ? state.categories[0].id : "")),
        ar: String(p.ar || ""),
        en: String(p.en || ""),
        tagAr: String(p.tagAr || ""),
        tagEn: String(p.tagEn || ""),
        img: String(p.img || ""),
        descAr: String(p.descAr || ""),
        descEn: String(p.descEn || ""),
        colorsAr: String(p.colorsAr || ""),
        colorsEn: String(p.colorsEn || ""),
        available: p.available !== false,
        w: Math.max(1, Math.round(num(p.w, 700))),
        h: Math.max(1, Math.round(num(p.h, 933)))
      };
      if (p.featured) o.featured = true;
      SIZES.forEach(function (sz) {
        var ov = num(p.oldPrice && p.oldPrice[sz], 0);
        var nv = num(p.price && p.price[sz], 0);
        if (ov > 0) { o.oldPrice = o.oldPrice || {}; o.oldPrice[sz] = ov; }
        if (nv > 0) { o.price = o.price || {}; o.price[sz] = nv; }
      });
      return o;
    });
  }

  function loadSettings() {
    $("setWhatsapp").value = state.settings.whatsapp || "";
    $("setDisplay").value = state.settings.display || "";
    $("setTiktok").value = state.settings.tiktok || "";
    $("setInstagram").value = state.settings.instagram || "";
    $("setSheetWebhook").value = state.settings.sheetWebhook || "";
    $("shipDefault").value = state.settings.shippingDefault;
    renderSizes();
    renderShipping();
  }

  function renderSizes() {
    var tbody = $("sizesTable").querySelector("tbody");
    tbody.innerHTML = SIZES.map(function (sz) {
      return '<tr><td dir="ltr"><strong>' + esc(sizeLabel(sz)) + '</strong></td>' +
        '<td><label><input type="checkbox" data-size-en="' + sz + '"' + (state.settings.sizeEnabled[sz] ? " checked" : "") + '> متاح</label></td>' +
        '<td><input type="number" min="0" step="1" data-size-price="' + sz + '" value="' + esc(state.settings.prices[sz] || "") + '" placeholder="0"></td></tr>';
    }).join("");
  }

  function renderShipping() {
    var tbody = $("shipTable").querySelector("tbody");
    tbody.innerHTML = GOV_AR.map(function (g) {
      return '<tr><td>' + esc(g) + '</td><td><input type="number" min="0" step="1" data-ship="' + esc(g) + '" value="' + esc(state.settings.shipping[g]) + '"></td></tr>';
    }).join("");
  }

  function readSettings() {
    state.settings.whatsapp = $("setWhatsapp").value.replace(/\D/g, "").trim();
    state.settings.display = $("setDisplay").value.trim();
    state.settings.tiktok = $("setTiktok").value.replace(/^@/, "").trim();
    state.settings.instagram = $("setInstagram").value.replace(/^@/, "").trim();
    state.settings.sheetWebhook = $("setSheetWebhook").value.trim();
    SIZES.forEach(function (sz) {
      var pe = document.querySelector('[data-size-price="' + sz + '"]');
      var ce = document.querySelector('[data-size-en="' + sz + '"]');
      if (pe) state.settings.prices[sz] = num(pe.value, 0);
      if (ce) state.settings.sizeEnabled[sz] = ce.checked;
    });
    state.settings.shippingDefault = num($("shipDefault").value, 90);
    $$shipInputs().forEach(function (el) {
      state.settings.shipping[el.getAttribute("data-ship")] = num(el.value, 90);
    });
  }

  function $$shipInputs() { return Array.prototype.slice.call(document.querySelectorAll("[data-ship]")); }

  function renderCats() {
    var tbody = $("catsTable").querySelector("tbody");
    tbody.innerHTML = state.categories.map(function (c, i) {
      return '<tr>' +
        '<td><input data-cat="' + i + '" data-k="id" value="' + esc(c.id) + '" dir="ltr"></td>' +
        '<td><input data-cat="' + i + '" data-k="ar" value="' + esc(c.ar) + '"></td>' +
        '<td><input data-cat="' + i + '" data-k="en" value="' + esc(c.en) + '" dir="ltr"></td>' +
        '<td><button class="btn btn--danger btn--sm" type="button" data-del-cat="' + i + '">حذف</button></td>' +
        '</tr>';
    }).join("");
  }

  function catOptions(selected) {
    return state.categories.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === selected ? " selected" : "") + '>' + esc(c.ar || c.id) + ' (' + esc(c.id) + ')</option>';
    }).join("");
  }

  function renderPosters() {
    var box = $("posters");
    box.innerHTML = "";
    state.posters.forEach(function (p, i) {
      var tpl = $("posterTpl").content.cloneNode(true);
      var sbox = tpl.querySelector("[data-sizes-box]");
      var shown = SIZES.filter(function (sz) { return state.settings.sizeEnabled[sz]; });
      sbox.innerHTML = '<span class="size-prices__title">الأسعار لكل مقاس (فاضي = يستخدم السعر العام ولا يظهر خصم)</span>' + shown.map(function (sz) {
        return '<div class="size-prices__row"><span class="size-prices__label" dir="ltr">' + esc(sizeLabel(sz)) + '</span>' +
          '<label class="field"><span>السعر قبل الخصم</span><input data-k="old:' + sz + '" type="number" min="0" step="1" placeholder="بدون خصم"></label>' +
          '<label class="field"><span>السعر بعد الخصم</span><input data-k="new:' + sz + '" type="number" min="0" step="1" placeholder="السعر العام: ' + esc(state.settings.prices[sz] || 0) + '"></label></div>';
      }).join("");
      tpl.querySelector(".poster-title").textContent = (p.ar || p.id || "منتج") + " — " + (p.id || "");
      tpl.querySelectorAll("[data-k]").forEach(function (el) {
        var k = el.getAttribute("data-k");
        if (k === "cat") { el.innerHTML = catOptions(p.cat); el.value = p.cat; }
        else if (k === "featured") { el.value = p.featured ? "true" : ""; }
        else if (k.indexOf("old:") === 0) { el.value = (p.oldPrice && p.oldPrice[k.slice(4)]) || ""; }
        else if (k.indexOf("new:") === 0) { el.value = (p.price && p.price[k.slice(4)]) || ""; }
        else if (k === "available") { el.value = p.available === false ? "false" : "true"; }
        else { el.value = p[k] == null ? "" : p[k]; }
        el.setAttribute("data-i", i);
      });
      tpl.querySelector('[data-act="del"]').setAttribute("data-i", i);
      tpl.querySelector('[data-act="dup"]').setAttribute("data-i", i);
      box.appendChild(tpl);
    });
  }

  function render() { loadSettings(); renderCats(); renderPosters(); }

  function download() {
    readSettings();
    normalize();
    var header = "/*\n  VYBE catalogue\n  --------------\n  تم تحديث هذا الملف من صفحة admin.html المحلية.\n  عدّل منه الأسعار/الأقسام/المنتجات أو استخدم admin.html مرة أخرى.\n*/\n";
    var body = "window.VYBE_CATALOG = " + JSON.stringify(state, null, 2) + ";\n";
    var blob = new Blob([header + body], { type: "application/javascript;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "catalog.js";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-cat")) {
      var ci = Number(t.getAttribute("data-cat"));
      var ck = t.getAttribute("data-k");
      if (state.categories[ci]) { state.categories[ci][ck] = t.value; if (ck === "id" || ck === "ar") renderPosters(); }
      return;
    }
    if (t.hasAttribute("data-i") && t.hasAttribute("data-k")) {
      var i = Number(t.getAttribute("data-i"));
      var k = t.getAttribute("data-k");
      if (!state.posters[i]) return;
      if (k.indexOf("old:") === 0 || k.indexOf("new:") === 0) {
        var isOld = k.indexOf("old:") === 0;
        var field = isOld ? "oldPrice" : "price";
        var psz = k.slice(4);
        var pval = Math.max(0, Math.round(num(t.value, 0)));
        var box = state.posters[i][field] || {};
        if (pval > 0) box[psz] = pval;
        else delete box[psz];
        if (Object.keys(box).length) state.posters[i][field] = box;
        else delete state.posters[i][field];
        return;
      }
      if (k === "w" || k === "h") state.posters[i][k] = Math.max(1, Math.round(num(t.value, state.posters[i][k] || 1)));
      else state.posters[i][k] = t.value;
      if (k === "ar" || k === "id") t.closest(".poster-card").querySelector(".poster-title").textContent = (state.posters[i].ar || state.posters[i].id || "منتج") + " — " + (state.posters[i].id || "");
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-i") && t.getAttribute("data-k") === "featured") {
      var i = Number(t.getAttribute("data-i"));
      if (!state.posters[i]) return;
      if (t.value === "true") state.posters[i].featured = true;
      else delete state.posters[i].featured;
    }
    if (t.hasAttribute("data-i") && t.getAttribute("data-k") === "cat") {
      var j = Number(t.getAttribute("data-i"));
      if (state.posters[j]) state.posters[j].cat = t.value;
    }
    if (t.hasAttribute("data-i") && t.getAttribute("data-k") === "available") {
      var a = Number(t.getAttribute("data-i"));
      if (state.posters[a]) state.posters[a].available = t.value !== "false";
    }
  });

  document.addEventListener("click", function (e) {
    var delCat = e.target.getAttribute("data-del-cat");
    if (delCat != null) {
      var idx = Number(delCat);
      var cat = state.categories[idx];
      if (!cat) return;
      var used = state.posters.some(function (p) { return p.cat === cat.id; });
      if (used) { alert("القسم مستخدم في منتجات. غيّر قسم المنتجات أولاً."); return; }
      if (!confirm("حذف القسم؟")) return;
      state.categories.splice(idx, 1);
      render(); return;
    }
    var act = e.target.getAttribute("data-act");
    if (!act) return;
    var i = Number(e.target.getAttribute("data-i"));
    if (act === "del") {
      if (!confirm("حذف المنتج؟")) return;
      state.posters.splice(i, 1); render();
    }
    if (act === "dup") {
      var copy = JSON.parse(JSON.stringify(state.posters[i]));
      var cid = copy.id + "-copy", cn = 2;
      while (state.posters.some(function (x) { return x.id === cid; })) cid = copy.id + "-copy" + (cn++);
      copy.id = cid;
      delete copy.featured;
      state.posters.splice(i + 1, 0, copy); render();
    }
  });

  $("addCatBtn").addEventListener("click", function () {
    state.categories.push({ id: "new-cat-" + (state.categories.length + 1), ar: "قسم جديد", en: "New category" });
    render();
  });

  $("addPosterBtn").addEventListener("click", function () {
    state.posters.unshift({ id: uid(), cat: state.categories[0] ? state.categories[0].id : "", ar: "منتج جديد", en: "New poster", tagAr: "", tagEn: "", img: "images/", w: 700, h: 933 });
    render();
  });

  /* ---------- GitHub publishing ---------- */
  var GH_KEY = "vybe_admin_gh";
  var ghFields = { owner: "ghOwner", repo: "ghRepo", branch: "ghBranch", base: "ghBase", token: "ghToken" };

  function ghLoad() {
    try {
      var s = JSON.parse(localStorage.getItem(GH_KEY) || "{}");
      Object.keys(ghFields).forEach(function (k) { $(ghFields[k]).value = s[k] || (k === "branch" ? "main" : ""); });
    } catch (e) { $("ghBranch").value = "main"; }
  }
  function ghRead() {
    var s = {};
    Object.keys(ghFields).forEach(function (k) { s[k] = $(ghFields[k]).value.trim(); });
    s.base = s.base.replace(/^\/+|\/+$/g, "");
    s.branch = s.branch || "main";
    return s;
  }
  function ghSave() {
    try { localStorage.setItem(GH_KEY, JSON.stringify(ghRead())); status("تم حفظ إعدادات جيت هاب في المتصفح.", "ok"); }
    catch (e) { status("المتصفح منع حفظ الإعدادات. هتحتاج تكتبها كل مرة.", "err"); }
  }
  function status(msg, kind) {
    var el = $("status");
    el.hidden = !msg;
    el.textContent = msg || "";
    el.className = "status" + (kind ? " status--" + kind : "");
  }
  function b64Text(str) { return btoa(unescape(encodeURIComponent(str))); }
  function ghPath(s, p) { return (s.base ? s.base + "/" : "") + p; }

  function ghRequest(s, method, path, body) {
    var url = "https://api.github.com/repos/" + encodeURIComponent(s.owner) + "/" + encodeURIComponent(s.repo) + "/contents/" + path.split("/").map(encodeURIComponent).join("/") +
      (method === "GET" ? "?ref=" + encodeURIComponent(s.branch) : "");
    return fetch(url, {
      method: method,
      headers: { "Authorization": "Bearer " + s.token, "Accept": "application/vnd.github+json", "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var err = new Error(j.message || ("HTTP " + r.status)); err.status = r.status; throw err; }
        return j;
      });
    });
  }

  function ghPut(s, path, contentB64, message) {
    return ghRequest(s, "GET", path).then(function (j) { return j.sha; }, function (e) {
      if (e.status === 404) return undefined; throw e;
    }).then(function (sha) {
      var body = { message: message, content: contentB64, branch: s.branch };
      if (sha) body.sha = sha;
      return ghRequest(s, "PUT", path, body);
    });
  }

  function ghCheck(s) {
    if (!s.owner || !s.repo || !s.token) { status("املا اسم الحساب واسم الريبو والتوكن الأول.", "err"); return false; }
    return true;
  }
  function ghError(e) {
    var m = e.message || "";
    if (e.status === 401) m = "التوكن غلط أو منتهي.";
    else if (e.status === 403 || e.status === 404) m = "مفيش صلاحية أو الريبو/الـ branch/المسار غلط. اتأكد من الأسماء ومن صلاحية Contents: Read and write.";
    status("فشل: " + m, "err");
  }

  function buildCatalogText() {
    readSettings();
    normalize();
    var header = "/*\n  VYBE catalogue\n  --------------\n  تم تحديث هذا الملف من صفحة admin.html.\n*/\n";
    return header + "window.VYBE_CATALOG = " + JSON.stringify(state, null, 2) + ";\n";
  }

  function publish() {
    var s = ghRead();
    if (!ghCheck(s)) return;
    ghSave();
    var btn = $("publishBtn");
    btn.disabled = true; status("جاري النشر...");
    ghPut(s, ghPath(s, "data/catalog.js"), b64Text(buildCatalogText()), "Update catalog from admin")
      .then(function () { status("تم الحفظ على جيت هاب. الموقع هيتحدّث خلال دقيقة أو اتنين (اعمل Ctrl+Shift+R).", "ok"); })
      .catch(ghError)
      .then(function () { btn.disabled = false; });
  }

  function uploadImage(file, idx) {
    var s = ghRead();
    if (!ghCheck(s)) return;
    var safe = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
    var reader = new FileReader();
    status("جاري رفع الصورة...");
    reader.onload = function () {
      var dataUrl = String(reader.result);
      var img = new Image();
      img.onload = function () {
        ghPut(s, ghPath(s, "images/" + safe), dataUrl.split(",")[1], "Add image " + safe)
          .then(function () {
            var p = state.posters[idx];
            if (p) { p.img = "images/" + safe; p.w = img.naturalWidth; p.h = img.naturalHeight; }
            renderPosters();
            status("تم رفع الصورة وكتابة مسارها. لا تنسى تضغط \"حفظ ونشر على الموقع\".", "ok");
          }).catch(ghError);
      };
      img.onerror = function () { status("الملف مش صورة صالحة.", "err"); };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t.hasAttribute || !t.hasAttribute("data-upload") || !t.files[0]) return;
    var card = t.closest(".poster-card");
    var idx = Array.prototype.indexOf.call($("posters").children, card);
    if (idx >= 0) uploadImage(t.files[0], idx);
    t.value = "";
  });

  $("publishBtn").addEventListener("click", publish);
  $("ghSaveBtn").addEventListener("click", ghSave);
  ghLoad();

  $("downloadBtn").addEventListener("click", download);
  $("resetBtn").addEventListener("click", function () {
    if (!confirm("إلغاء التعديلات وإعادة تحميل البيانات الأصلية من الملف؟")) return;
    state = JSON.parse(JSON.stringify(window.VYBE_CATALOG || state));
    normalize(); render();
  });

  ["setWhatsapp","setDisplay","setTiktok","setInstagram","setSheetWebhook","shipDefault"].forEach(function (id) {
    $(id).addEventListener("change", readSettings);
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.hasAttribute) return;
    if (el.hasAttribute("data-ship")) readSettings();
    if (el.hasAttribute("data-size-en") || el.hasAttribute("data-size-price")) { readSettings(); renderPosters(); }
  });

  /* ---------- orders from Google Sheet ---------- */
  function jsonp(url, callbackName) {
    return new Promise(function (resolve, reject) {
      var old = window[callbackName];
      var s = document.createElement("script");
      var done = false;
      window[callbackName] = function (data) {
        done = true;
        s.remove();
        window[callbackName] = old;
        resolve(data);
      };
      s.onerror = function () {
        s.remove();
        window[callbackName] = old;
        if (!done) reject(new Error("تعذر الاتصال بالشيت"));
      };
      s.src = url + (url.indexOf("?") < 0 ? "?" : "&") + "callback=" + callbackName;
      document.head.appendChild(s);
    });
  }

  function hookUrl(action, extra) {
    var hook = String(state.settings.sheetWebhook || "").trim();
    if (!hook) return "";
    return hook + (hook.indexOf("?") < 0 ? "?" : "&") + "action=" + action + (extra || "");
  }

  function renderOrders(orders) {
    var tbody = $("ordersTable").querySelector("tbody");
    if (!orders || !orders.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted">مفيش طلبات لسه.</td></tr>';
      return;
    }
    tbody.innerHTML = orders.slice().reverse().map(function (o) {
      var statuses = ["new", "preparing", "shipped", "done"];
      var labels = { new: "جديد", preparing: "قيد التجهيز", shipped: "تم الشحن", done: "مكتمل" };
      var sel = '<select data-order-status="' + esc(o.orderId) + '">' + statuses.map(function (s) {
        return '<option value="' + s + '"' + (o.status === s ? " selected" : "") + ">" + labels[s] + "</option>";
      }).join("") + "</select>";
      return "<tr>" +
        "<td dir='ltr'>" + esc(o.orderId) + "</td>" +
        "<td>" + esc(o.name) + "<br><span class='muted small' dir='ltr'>" + esc(o.phone) + "</span></td>" +
        "<td>" + esc(o.governorate) + (o.city ? " / " + esc(o.city) : "") + "</td>" +
        "<td>" + esc(o.total) + "</td>" +
        "<td>" + esc(o.deposit) + "</td>" +
        "<td>" + sel + "</td>" +
        "</tr>";
    }).join("");
  }

  function loadOrders() {
    var url = hookUrl("list");
    if (!url) { status("حط رابط Google Sheet Webhook في الإعدادات الأول.", "err"); return; }
    status("جاري تحميل الطلبات...");
    jsonp(url, "vybeOrdersCb" + Date.now().toString(36)).then(function (data) {
      if (data && data.ok === false) { status("جوجل رد بخطأ: " + (data.error || "غير معروف") + " — شوف سكربت جوجل.", "err"); return; }
      renderOrders((data && data.orders) || []);
      status("تم تحميل الطلبات.", "ok");
    }).catch(function (e) { status("فشل تحميل الطلبات: " + e.message, "err"); });
  }

  $("loadOrdersBtn").addEventListener("click", loadOrders);

  /* ---------- اختبار رابط جوجل ---------- */
  function hookProblem(hook) {
    if (!hook) return "لسه مفيش رابط. حط رابط نشر الـ Web app من جوجل (بينتهي بـ /exec) الأول.";
    if (/\/dev(\?|$)/.test(hook)) return "الرابط ده بينتهي بـ /dev — ده رابط تجربة محتاج تسجيل دخول ومش بيشتغل مع العملاء. انشر كـ Web app وانسخ رابط /exec.";
    if (!/^https:\/\/script\.google\.com\//.test(hook)) return "ده مش رابط Google Apps Script صالح. انسخ رابط النشر اللي بيبدأ بـ https://script.google.com/macros/s/.../exec";
    if (!/\/exec(\?|$)/.test(hook)) return "الرابط لازم ينتهي بـ /exec. لو جبت الرابط من صفحة النشر غلط، اعمل Deploy ← New deployment وانسخ رابط exec URL الجديد.";
    return "";
  }

  var testBtn = $("testWebhookBtn");
  if (testBtn) testBtn.addEventListener("click", function () {
    readSettings();
    var hook = String(state.settings.sheetWebhook || "").trim();
    var problem = hookProblem(hook);
    if (problem) { status(problem, "err"); return; }
    status("جاري اختبار الرابط...");
    jsonp(hookUrl("ping"), "vybePingCb" + Date.now().toString(36)).then(function (data) {
      if (data && data.ok) status("الرابط شغال ✅ جوجل رد بنجاح. الشيت المرتبط: " + (data.sheet || "—") + " — انسخ الرابط واضغط «حفظ ونشر».", "ok");
      else status("جوجل رد بخطأ: " + ((data && data.error) || "رد غير متوقع") + " — شوف إن السكربت مربوط بشيت وإن النشر «Anyone».", "err");
    }).catch(function () {
      status("فشل الاتصال بالرابط. غالباً النشر مش «Anyone» أو دي نسخة قديمة. اعمل في Apps Script: Deploy ← New deployment ← Web app ← Execute as: Me ← Who has access: Anyone، وانسخ رابط /exec الجديد.", "err");
    });
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.hasAttribute || !el.hasAttribute("data-order-status")) return;
    var url = hookUrl("status", "&id=" + encodeURIComponent(el.getAttribute("data-order-status")) + "&status=" + encodeURIComponent(el.value));
    if (!url) { status("مفيش رابط ويب هوك.", "err"); return; }
    jsonp(url, "vybeStatusCb" + Date.now().toString(36)).then(function () {
      status("تم تحديث حالة الطلب.", "ok");
    }).catch(function (err) { status("فشل تحديث الحالة: " + err.message, "err"); });
  });

  normalize();
  render();
})();