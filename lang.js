(function () {
  var lang = "es";
  var saved = null;
  try {
    saved = localStorage.getItem("jsred.lang");
  } catch (e) {}
  var preferred =
    (navigator.languages && navigator.languages[0]) ||
    navigator.language ||
    "";
  preferred = preferred.toLowerCase();
  if (saved === "en" || saved === "es") lang = saved;
  else if (preferred === "en" || preferred.indexOf("en-") === 0) lang = "en";
  document.documentElement.lang = lang;
})();
