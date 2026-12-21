// Interface strings of the calendar feature — Spanish (Argentina). One namespace (`calendar`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js). Filled in by the feature's owner.
(function (root, register) {
  const dict = {
    calendar: {},
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
