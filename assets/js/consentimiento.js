/* ===========================================================================
   HOSBEC Km0 Week — CONSENTIMIENTO DE COOKIES
   ---------------------------------------------------------------------------
   Nada de medición se carga hasta que el visitante dice que sí. No es una
   formalidad: la analítica de terceros exige consentimiento previo, y hasta
   que lo hay aquí no se pide ni un archivo a Google.

   Cómo funciona:
     1. Se declaran los valores por defecto del «consent mode» de Google, todos
        denegados. Así, si algún día se cargara una etiqueta antes de tiempo,
        ya nace sin permiso.
     2. Si no hay una decisión guardada, sale el aviso.
     3. Solo al aceptar se cargan las dos mediciones que haya configuradas:
        el Google Analytics 4 propio de HOSBEC y el Google Tag Manager de la
        agencia (que a su vez carga el píxel de Meta). Si se rechaza, no se
        carga nada y se recuerda la respuesta para no volver a preguntar.

   La decisión se guarda en el propio navegador (localStorage), nunca se envía
   a ningún sitio, y se puede cambiar desde el enlace del pie o desde la
   página de cookies.

   Los identificadores (ga4 y gtm) salen de contenido/configuracion.json. Si
   los dos están vacíos, este archivo no hace absolutamente nada: ni aviso,
   ni medición.
   =========================================================================== */
(function () {
  "use strict";

  var CFG = (window.KM0 && window.KM0.CONFIG) || {};
  var GTM = (CFG.gtm || "").trim();
  var GA4 = (CFG.ga4 || "").trim();
  var LLAVE = "km0-consentimiento";

  // --- los textos, en los dos idiomas ------------------------------------
  var T = {
    es: {
      titulo: "Queremos medir cómo va la campaña",
      texto: function (h) {
        return "Usamos " + h + " para medir las visitas a la web y los resultados " +
               "de la campaña. Son cookies de terceros: sin tu permiso no se carga ninguna.";
      },
      herr: { ga4: "Google Analytics", meta: "el píxel de Meta", y: " y " },
      mas: "Más detalle",
      si: "Aceptar",
      no: "Rechazar",
      cambiar: "Cookies"
    },
    va: {
      titulo: "Volem mesurar com va la campanya",
      texto: function (h) {
        return "Fem servir " + h + " per a mesurar les visites a la web i els resultats " +
               "de la campanya. Són galetes de tercers: sense el teu permís no se'n carrega cap.";
      },
      herr: { ga4: "Google Analytics", meta: "el píxel de Meta", y: " i " },
      mas: "Més detall",
      si: "Acceptar",
      no: "Rebutjar",
      cambiar: "Galetes"
    }
  };

  function idioma() {
    // El selector de idioma escribe el código en <html lang>.
    return /^ca/.test(document.documentElement.lang || "") ? "va" : "es";
  }
  function t(k) { return (T[idioma()] || T.es)[k]; }

  // «Google Analytics y el píxel de Meta», o solo lo que esté configurado.
  function textoAviso() {
    var h = t("herr"), lista = [];
    if (GA4) lista.push(h.ga4);
    if (GTM) lista.push(h.meta);
    return t("texto")(lista.join(h.y));
  }

  // --- la decisión guardada ----------------------------------------------
  function leer() {
    try { return localStorage.getItem(LLAVE); } catch (e) { return null; }
  }
  function guardar(v) {
    try { localStorage.setItem(LLAVE, v); } catch (e) { /* modo privado */ }
  }

  // --- consent mode: todo denegado de salida ------------------------------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "granted",   // el idioma, que es técnico
    personalization_storage: "denied",
    security_storage: "granted",
    wait_for_update: 500
  });

  // --- cargar la medición, solo cuando toca --------------------------------
  function inyectar(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  var cargado = false;
  function cargarMedicion() {
    if (cargado || !(GTM || GA4)) return;
    cargado = true;
    gtag("consent", "update", {
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      analytics_storage: "granted",
      personalization_storage: "granted"
    });
    // Google Analytics 4 de HOSBEC: la medición de visitas propia.
    if (GA4) {
      gtag("js", new Date());
      gtag("config", GA4);
      inyectar("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4));
    }
    // Contenedor de la agencia (hoy: el píxel de Meta).
    if (GTM) {
      window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      inyectar("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(GTM));
    }
  }

  // --- el aviso ------------------------------------------------------------
  var caja = null;

  function cerrar() {
    if (!caja) return;
    caja.remove();
    caja = null;
    document.removeEventListener("keydown", escape);
  }

  function escape(e) {
    // Esc equivale a rechazar: no decidir nunca puede significar aceptar.
    if (e.key === "Escape") responder("no");
  }

  function responder(v) {
    guardar(v);
    cerrar();
    if (v === "si") cargarMedicion();
  }

  function pintar() {
    if (caja) return;
    caja = document.createElement("div");
    caja.className = "consent";
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-modal", "false");
    caja.setAttribute("aria-labelledby", "consent-tit");
    caja.innerHTML =
      '<div class="consent-bd">' +
        '<h2 id="consent-tit">' + t("titulo") + "</h2>" +
        "<p>" + textoAviso() + " " +
          '<a href="cookies.html">' + t("mas") + "</a>.</p>" +
      "</div>" +
      '<div class="consent-bt">' +
        '<button type="button" class="btn btn-linea btn-sm" data-c="no">' + t("no") + "</button>" +
        '<button type="button" class="btn btn-mar btn-sm" data-c="si">' + t("si") + "</button>" +
      "</div>";
    document.body.appendChild(caja);
    caja.querySelectorAll("[data-c]").forEach(function (b) {
      b.addEventListener("click", function () { responder(b.dataset.c); });
    });
    document.addEventListener("keydown", escape);
    // El foco va a «Rechazar»: la opción que no compromete nada.
    var no = caja.querySelector('[data-c="no"]');
    if (no) setTimeout(function () { no.focus(); }, 60);
  }

  // --- volver a preguntar, desde el pie o desde la página de cookies -------
  function montarCambiar() {
    document.querySelectorAll("[data-consent]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        try { localStorage.removeItem(LLAVE); } catch (err) {}
        pintar();
      });
    });
  }

  function arrancar() {
    montarCambiar();
    if (!(GTM || GA4)) return;     // sin identificadores no hay nada que pedir
    var d = leer();
    if (d === "si") cargarMedicion();
    else if (d !== "no") pintar();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();

  // Si se cambia de idioma con el aviso abierto, se repinta en el nuevo.
  document.addEventListener("km0:idioma", function () {
    if (caja) { cerrar(); pintar(); }
  });
})();
