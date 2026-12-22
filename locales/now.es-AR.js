// Textos de la interfaz del tablero «Ahora» — español (Argentina). Un solo espacio de nombres (`now`), con las mismas
// claves que el inglés (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Ahora",
      through: "Al día hasta la sesión {n}",
      empty: "Todavía no hay nada registrado: el tablero se completa con la primera sesión.",
      where: "Dónde y cuándo",
      date: "Fecha",
      session: "Última sesión",
      partyAt: "El grupo",
      split: "Separado: cada uno fue visto por última vez en un lugar distinto",
      unknownPlace: "Sin registrar",
      situationSrc: "Cierre del registro de la sesión {n}.",
      recapLink: "Leer el resumen",
      party: "El grupo",
      lastSeen: "Visto por última vez en",
      notSeen: "Sin lugar registrado",
      recently: "Sesión {n}",
      questsOf: { one: "{count} misión activa", other: "{count} misiones activas" },
      pending: "Pendiente",
      commitments: "Compromisos",
      quests: { one: "Misión activa", other: "Misiones activas · {count}" },
      noQuests: "No hay misiones activas.",
      noPriority: "Las prioridades y los próximos pasos no están registrados; primero van las actualizadas más recientemente.",
      allQuests: { one: "Ver la misión activa", other: "Ver las {count} misiones activas" },
      updated: "Actualizada en la sesión {n}",
      updatedNow: "Novedades en la sesión {n}",
      overdue: "Pasó su plazo",
      daysLeft: { one: "Queda {count} día", other: "Quedan {count} días" },
      daysLeftApprox: { one: "Queda ≈ {count} día", other: "Quedan ≈ {count} días" },
      dueUnknown: "Plazo sin días fijados",
      arcs: "Historias abiertas",
      openItems: { one: "{count} cuestión abierta", other: "{count} cuestiones abiertas" },
      battles: "Combates con secuelas",
      ongoing: "Todavía en curso",
      ongoingBadge: "En curso",
      fate: { captured: "capturado", escaped: "huyó" },
      documented: "registrado en la sesión {n}",
      remember: "Para recordar",
      effectsSrc: "Efectos activos del registro de la sesión {n}.",
      links: "Accesos rápidos",
      link: { recap: "Último resumen", session: "Sesión {n}", quests: "Misiones activas", party: "Los protagonistas",
        calendar: "Calendario", arcs: "Arcos narrativos", battles: "Combates" },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
