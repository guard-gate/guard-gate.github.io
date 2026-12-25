/* Mazzix launch counter v1 — counts one device/browser per game, on first launch only.
   Silent by design: never blocks a game, never breaks offline play, never shows an error.
   Usage in a game's HTML (one line, anywhere before </body>):
   <script>(function(){try{var s=document.createElement("script");s.src="https://guard-gate.github.io/counter.js?g=GAMEKEY";s.async=true;document.head.appendChild(s);}catch(e){}})();</script>
   Read a total: https://abacus.jasoncameron.dev/get/mazzix/GAMEKEY  ->  {"value":N}
*/
(function () {
  try {
    var src = (document.currentScript && document.currentScript.src) || "";
    var m = src.match(/[?&]g=([^&]*)/);
    if (!m) return;
    var G = decodeURIComponent(m[1]).replace(/[^a-zA-Z0-9_-]/g, "");
    if (!G) return;
    if (document.visibilityState === "prerender") return;
    var K = "mz_lc_" + G;
    try { if (localStorage.getItem(K)) return; } catch (e) {}
    if (navigator.onLine === false) return;
    if (!window.fetch) return;
    var U = "https://abacus.jasoncameron.dev/hit/mazzix/" + G;
    fetch(U, { mode: "cors", cache: "no-store", keepalive: true, credentials: "omit" })
      .then(function (r) {
        if (r && r.ok) { try { localStorage.setItem(K, String(Date.now())); } catch (e) {} }
      })
      .catch(function () {});
  } catch (e) {}
})();
