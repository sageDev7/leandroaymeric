/* Kit base sageDev — main.js (sirve para el index y las páginas internas: todo está protegido con «if»). */
(function () {
  "use strict";

  /* ---------- WhatsApp: número único; cada botón .js-wa trae su propio data-msg ---------- */
  var WA_NUMBER = "5491131323835";
  function waUrl(msg) { return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg); }
  document.querySelectorAll(".js-wa").forEach(function (a) {
    a.href = waUrl(a.getAttribute("data-msg") || "Hola, quisiera hacer una consulta.");
    a.target = "_blank"; a.rel = "noopener";
  });
  /* links a páginas que todavía no existen */
  document.querySelectorAll("[data-soon]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); }); });

  var body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header: transparente arriba, sólido al scrollear ---------- */
  var hdr = document.getElementById("hdr");
  if (hdr) {
    var fabPre = document.getElementById("waFloat");
    var onScroll = function () { hdr.classList.toggle("sc", window.scrollY > 40); if (fabPre) fabPre.classList.toggle("pre", window.scrollY < 120); };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- menú mobile: la hamburguesa se transforma en cruz (un solo botón) ---------- */
  var burger = document.getElementById("burger");
  function setNav(open) {
    body.classList.toggle("nav-open", open);
    if (!burger) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  }
  if (burger) {
    burger.addEventListener("click", function () { setNav(!body.classList.contains("nav-open")); });
    var ov = document.getElementById("mnavOv"); if (ov) ov.addEventListener("click", function () { setNav(false); });
    document.querySelectorAll(".mnav a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
  }

  /* ---------- reveals (usar .on, no .in, para otros estados) ---------- */
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- flotante de WhatsApp: se oculta en contacto y footer ---------- */
  var fab = document.getElementById("waFloat");
  if (fab && "IntersectionObserver" in window) {
    var hidden = new Set();
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) hidden.add(en.target); else hidden.delete(en.target); });
      fab.classList.toggle("hide", hidden.size > 0);
    });
    document.querySelectorAll("#contacto, #ftr").forEach(function (el) { fio.observe(el); });
  }

  /* ---------- formulario: se envía por email (FormSubmit) o por WhatsApp ----------
     Si el proyecto no lleva el botón de WhatsApp, borrar #formWaBtn del HTML: el resto sigue andando.
     El email es obligatorio solo para el envío por email. */
  var form = document.getElementById("contactForm");
  var modal = document.getElementById("okModal");
  if (form) {
    var btn = document.getElementById("formSubmitBtn"), waBtn = document.getElementById("formWaBtn");
    var email = document.getElementById("fEmail");
    var btnTxt = btn ? btn.textContent : "", sending = false;
    var valid = function (input, porEmail) {
      var v = input.value.trim();
      var ok = input === email ? (v === "" ? !porEmail : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) : v !== "";
      input.closest(".field").classList.toggle("err", !ok);
      return ok;
    };
    var check = function (porEmail) {
      var ok = true;
      form.querySelectorAll("[required]").forEach(function (i) { if (!valid(i, porEmail)) ok = false; });
      if (email && !valid(email, porEmail)) ok = false;
      if (!ok) { var f = form.querySelector(".field.err input,.field.err select,.field.err textarea"); if (f) f.focus(); }
      return ok;
    };
    var reset = function (txt) { sending = false; btn.disabled = false; btn.textContent = txt || btnTxt; };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!btn) { if (waBtn) waBtn.click(); return; } // formulario solo WhatsApp (sin #formSubmitBtn): Enter envía por WhatsApp
      if (sending || !check(true)) return;
      sending = true; btn.disabled = true; btn.textContent = "Enviando...";
      // endpoint AJAX de FormSubmit: responde JSON y permite saber si el envío salió de verdad
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
      fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
        method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { return r.json(); }).then(function (d) {
        clearTimeout(t);
        if (String(d.success) !== "true") throw new Error(d.message || "error");
        form.reset(); reset();
        if (modal) modal.classList.add("show");
      }).catch(function () {
        clearTimeout(t); reset("Error al enviar, probá de nuevo");
        setTimeout(function () { if (!sending) btn.textContent = btnTxt; }, 6000);
      });
    });
    if (waBtn) waBtn.addEventListener("click", function () {
      if (!check(false)) return;
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; };
      var txt = "Hola, soy " + val("fNombre") + "." + (val("fArea") ? " Quisiera hacer una consulta sobre " + val("fArea") + "." : "") +
        "\n\n" + val("fMsg") + "\n\nTeléfono: " + val("fTel") + (val("fEmail") ? "\nEmail: " + val("fEmail") : "");
      window.open(waUrl(txt), "_blank", "noopener");
    });
    form.querySelectorAll("input:not([type=hidden]),select,textarea").forEach(function (i) {
      var re = function () { var f = i.closest(".field"); if (f && f.classList.contains("err")) valid(i, false); };
      i.addEventListener("input", re); i.addEventListener("change", re);
    });
  }
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal || e.target.hasAttribute("data-close")) modal.classList.remove("show"); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    setNav(false); if (modal) modal.classList.remove("show");
  });

  /* ---------- áreas: pestañas ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  function showTab(t, focus) {
    tabs.forEach(function (b) {
      var on = b === t, p = document.getElementById(b.getAttribute("aria-controls"));
      b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
      if (p) { p.hidden = !on; p.classList.toggle("on", on); }
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showTab(t); });
    t.addEventListener("keydown", function (e) {
      var k = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (k) { e.preventDefault(); showTab(tabs[(i + k + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- hero: la cifra cuenta de 1 a 10 ---------- */
  var cifra = document.querySelector(".hero-cifra b");
  if (cifra && !reduce) {
    var fin = parseInt(cifra.textContent, 10) || 10;
    cifra.textContent = "1";
    setTimeout(function () {
      var t0 = null, dur = 1600;
      var paso = function (t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        cifra.textContent = String(Math.max(1, Math.round(1 + (fin - 1) * e)));
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }, 900);
  }

  var yr = document.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---------- FAQ: abrir y cerrar con transición suave (~0,35 s); solo una abierta a la vez ---------- */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll(".faq details"));
  if (!items.length) return;
  var canAnim = "animate" in Element.prototype;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function toggle(d, open) {
    var sum = d.querySelector("summary");
    if (d._anim) d._anim.cancel();
    if (!canAnim || reduce) { d.open = open; return; }
    var start = d.offsetHeight + "px", end;
    d.style.overflow = "hidden";
    if (!open) end = sum.offsetHeight + "px";
    else { d.open = true; end = d.offsetHeight + "px"; }
    var a = d._anim = d.animate({ height: [start, end] }, { duration: 340, easing: "cubic-bezier(.2,.7,.2,1)" });
    a.onfinish = function () { if (!open) d.open = false; d.style.overflow = ""; d._anim = null; };
    a.oncancel = function () { d.style.overflow = ""; };
    var body = d.querySelector("summary ~ *");
    if (body && open) body.animate({ opacity: [0, 1], transform: ["translateY(-6px)", "none"] }, { duration: 340, easing: "ease-out" });
  }
  items.forEach(function (d) {
    var sum = d.querySelector("summary");
    if (!sum) return;
    sum.addEventListener("click", function (e) {
      e.preventDefault();
      var open = !d.open || (d._anim && d._closing);
      d._closing = !open;
      if (open) items.forEach(function (o) { if (o !== d && o.open) { o._closing = true; toggle(o, false); } });
      toggle(d, open);
    });
  });
})();
