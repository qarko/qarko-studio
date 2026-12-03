/* QARKO STUDIO — event bridge
 * A lead never waits on this file. It records what the visitor did on the page
 * and nothing else: no identifier, no cookie, no request of its own.
 *
 *   qarko.track("contact_click", { channel: "kakao", surface: "hero" });
 *
 * and any element carrying data-track="event_name" is counted when clicked, with
 * every data-track-<key> attribute passed through as an event parameter:
 *
 *   <a href="…" data-track="contact_click" data-track-channel="kakao">
 *
 * The event goes to gtag when a GA4 tag is present, otherwise it is queued on
 * window.dataLayer for a GTM container. With neither installed it stays in the
 * page, so the site still makes zero external requests. */

(function () {
  "use strict";

  var win = window;

  function track(name, params) {
    if (!name) return;
    var payload = { event: name };
    if (params) {
      for (var key in params) {
        if (Object.prototype.hasOwnProperty.call(params, key) && params[key] != null) {
          payload[key] = params[key];
        }
      }
    }

    if (typeof win.gtag === "function") {
      win.gtag("event", name, payload);
    } else {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push(payload);
    }

    try {
      win.dispatchEvent(new win.CustomEvent("qarko:track", { detail: payload }));
    } catch (err) {
      /* The queue above is the record; older browsers only miss the event. */
    }
  }

  win.qarko = win.qarko || {};
  win.qarko.track = track;

  document.addEventListener(
    "click",
    function (event) {
      var el = event.target && event.target.closest ? event.target.closest("[data-track]") : null;
      if (!el) return;
      var params = {};
      for (var i = 0; i < el.attributes.length; i++) {
        var attr = el.attributes[i];
        if (attr.name.indexOf("data-track-") === 0) {
          params[attr.name.slice(11).replace(/-/g, "_")] = attr.value;
        }
      }
      track(el.getAttribute("data-track"), params);
    },
    true
  );
})();
