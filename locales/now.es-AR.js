// Textos de la interfaz del tablero «Ahora» — español (Argentina). Un solo espacio de nombres (`now`), con las mismas
// claves que el inglés (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Ahora",
      through: "Al día hasta la sesión {n}",
      empty: "Todavía no hay nada registrado: el tablero se completa con la primera sesión.",
      // El grupo en conjunto. Los textos «…Log», solo cuando el propio registro dice quién estaba dónde (partyAt).
      group: {
        together: "Vistos juntos por última vez",
        togetherLog: "Reunidos",
        samePlace: "Mismo lugar, escenas distintas; no consta que sigan juntos",
        samePlaceLog: "Mismo lugar, en grupos separados",
        partial: "Separados en parte",
        several: "Separados, en {n} lugares",
        unknown: "No consta dónde están todos",
        nowhere: "No consta dónde está el grupo",
        // Los que están en un mismo lugar sin ser un solo grupo: los grupos, separados por un punto.
        apart: "en escenas distintas",
        apartLog: "por separado",
        src: "Según sus últimas escenas, sesión {n}.",
        srcLog: "Como los deja el registro de la sesión {n}.",
        missing: "Sin lugar registrado en la sesión {n}",
      },
      // La última sesión registrada: al lado, "{n} · {title}"; debajo, la línea de cierre de su registro.
      last: "Última sesión",
      closing: "Cómo terminó",
      deadlines: "Compromisos abiertos",
      settled: "Resuelto en la sesión {n}:",
      atClose: "Al cierre",
      scene: "Última escena",
      lastPlace: "Último lugar",
      notSeen: "sin registrar",
      state: "Situación actual",
      // Un objetivo propio; uno que comparten todos los que nombra su misión; uno registrado como de otra persona, que también lo nombra.
      goal: "Objetivo personal",
      with: "Compartido con {names}",
      theirs: "En un objetivo de {names}",
      arc: "Arco",
      due: { one: "Compromiso", other: "Compromisos" },
      // Lo que guarda la tarjeta cerrada de cada integrante.
      holds: { due: { one: "{count} compromiso", other: "{count} compromisos" }, quests: { one: "{count} misión", other: "{count} misiones" }, arcs: { one: "{count} arco", other: "{count} arcos" } },
      objectives: "Objetivos registrados",
      quests: "Misiones del grupo",
      noQuests: "No hay misiones en curso.",
      onCards: "Todas las misiones en curso son de alguien: están en sus fichas.",
      allQuests: { one: "Ver {count} misión en curso", other: "Ver las {count} misiones en curso" },
      updated: "Novedad: sesión {n}",
      arcs: "Historias abiertas",
      allArcs: { one: "Ver {count} arco activo", other: "Ver los {count} arcos activos" },
      openItems: { one: "{count} cuestión abierta", other: "{count} cuestiones abiertas" },
      battles: "Secuelas de combates",
      ongoing: "Todavía en curso",
      underWay: "{n} en curso",
      mentioned: "vuelve a aparecer en la sesión {n}",
      remember: "Para recordar",
      effectsSrc: "Registro de la sesión {n}",
      links: "Accesos rápidos",
      link: { session: "Sesión {n}", recap: "Resumen" },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
