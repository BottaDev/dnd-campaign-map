// Textos de la interfaz del tablero «Ahora» — español (Argentina). Un solo espacio de nombres (`now`), con las mismas
// claves que el inglés (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Ahora",
      through: "Al día hasta la sesión {n}",
      empty: "Todavía no hay nada registrado: el tablero se completa con la primera sesión.",
      where: "Situación actual",
      date: "Fecha",
      recorded: "El registro dice {date}.",
      // El grupo en conjunto. Los textos «…Log», solo cuando el propio registro dice quién estaba dónde (partyAt).
      group: {
        together: "Vistos juntos por última vez en {place}",
        togetherLog: "Reunidos en {place}",
        samePlace: "Mismo lugar ({place}), escenas distintas; no consta que sigan juntos",
        samePlaceLog: "Mismo lugar ({place}), en grupos separados",
        partial: "Separados en parte",
        several: "Separados, en {n} lugares",
        unknown: "No consta dónde están todos",
        nowhere: "No consta dónde está el grupo",
        src: "Según sus últimas escenas, sesión {n}.",
        srcLog: "Como los deja el registro de la sesión {n}.",
        missing: "Sin lugar registrado en la sesión {n}: {names}.",
      },
      situationSrc: "Así terminó la sesión {n}.",
      readAll: "Leerlo completo",
      deadlines: "Plazos",
      settled: "Resuelto en la sesión {n}:",
      party: "El grupo",
      atClose: "Al cierre",
      scene: "Última escena",
      lastPlace: "Último lugar",
      noPlace: "Lugar sin registrar",
      notSeen: "sin registrar",
      state: "Situación",
      stateOf: "Situación (1 de {count})",
      goal: { one: "Objetivo", other: "Objetivos" },
      with: "Con {names}",
      arc: { one: "Arco", other: "Arcos" },
      due: "Plazo",
      objectives: "Objetivos registrados",
      quests: "Misiones del grupo",
      noQuests: "No hay misiones activas.",
      onCards: "Todas las misiones activas son de alguien: están en sus fichas.",
      allQuests: { one: "Ver {count} misión activa", other: "Ver las {count} misiones activas" },
      allQuestsShort: { one: "Ver {count}", other: "Ver las {count}" },
      updated: "Actualizada en la sesión {n}",
      updatedNow: "Novedades en la sesión {n}",
      arcs: "Historias abiertas",
      allArcs: { one: "Ver {count} arco activo", other: "Ver los {count} arcos activos" },
      allArcsShort: { one: "Ver {count}", other: "Ver los {count}" },
      openItems: { one: "{count} cuestión abierta", other: "{count} cuestiones abiertas" },
      battles: "Secuelas de combates",
      ongoing: "Todavía en curso",
      mentioned: "vuelve a aparecer en la sesión {n}",
      remember: "Para recordar",
      effectsSrc: "Registro de la sesión {n}",
      links: "Accesos rápidos",
      link: { recap: "Último resumen", session: "Sesión {n}", calendar: "Calendario" },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
