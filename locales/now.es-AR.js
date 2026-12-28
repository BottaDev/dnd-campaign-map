// Textos de la interfaz del tablero «Ahora» — español (Argentina). Un solo espacio de nombres (`now`), con las mismas
// claves que el inglés (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Ahora",
      glance: "De un vistazo",
      // Sobre el número, en la rueda del mes.
      day: "Día",
      // Qué dibuja la rueda (al pasar el puntero): no es el día de campaña, es el del mes.
      wheel: "El mes, día por día: hoy es el {day} de {days}",
      wheelDue: "El mes, día por día: hoy es el {day} de {days}; en naranja, el próximo plazo, el {due}",
      // Los cuatro números: a la vista, el número y una o dos palabras; para el lector de pantalla, la frase entera.
      count: {
        commitments: "Compromisos", commitmentsFull: { one: "{count} compromiso abierto", other: "{count} compromisos abiertos" },
        quests: "Misiones en curso", questsFull: { one: "{count} misión en curso", other: "{count} misiones en curso" },
        arcs: "Arcos activos", arcsFull: { one: "{count} arco activo", other: "{count} arcos activos" },
        places: { one: "Lugar del grupo", other: "Lugares del grupo" }, placesFull: { one: "El grupo está en {count} lugar", other: "El grupo está en {count} lugares" },
        lastPlaces: { one: "Último lugar", other: "Últimos lugares" }, lastPlacesFull: { one: "{count} último lugar conocido del grupo", other: "{count} últimos lugares conocidos del grupo" },
      },
      through: "Al día hasta la sesión {n}",
      empty: "Todavía no hay nada registrado: el tablero se completa con la primera sesión.",
      // El grupo en conjunto. Los textos «…Log», solo cuando el propio registro dice quién estaba dónde (partyAt).
      group: {
        together: "Vistos juntos por última vez",
        togetherLog: "Reunidos",
        samePlace: "Mismo lugar, escenas distintas; no consta que sigan juntos",
        samePlaceLog: "Mismo lugar, en grupos separados",
        partial: "Separados en parte",
        several: "Separados, en {n} lugares", severalShort: { one: "En {count} lugar", other: "En {count} lugares" },
        unknown: "No consta dónde están todos",
        nowhere: "No consta dónde está el grupo",
        // Los que están en un mismo lugar: con quiénes, o que no es un solo grupo.
        beside: "con {names}",
        apart: "en escenas distintas",
        apartLog: "por separado",
        src: "Según sus últimas escenas, sesión {n}.",
        srcLog: "Como los deja el registro de la sesión {n}.",
        missing: "Sin lugar registrado en la sesión {n}", missingN: "{count} sin lugar registrado",
      },
      // La última sesión registrada; la línea de cierre de su registro se abre ahí mismo.
      last: "Última sesión",
      closing: "Cómo terminó",
      deadlines: "Compromisos abiertos",
      settled: "Resuelto en la sesión {n}:",
      atClose: "Al cierre",
      scene: "Última escena",
      lastPlace: "Último lugar",
      notSeen: "sin registrar",
      more: "Más",
      state: "Situación actual",
      // Un objetivo propio; uno que comparten todos los que nombra su misión; uno registrado como de otra persona, que también lo nombra.
      goal: "Objetivo personal",
      with: "Compartido con {names}",
      theirs: "En un objetivo de {names}",
      arc: "Arco",
      due: { one: "Compromiso", other: "Compromisos" },
      objectives: "Objetivos registrados",
      // Las pestañas; la forma corta, en un teléfono.
      open: "Secuelas, historias y misiones",
      quests: "Misiones del grupo", questsShort: "Misiones",
      allQuests: { one: "Ver {count} misión en curso", other: "Ver las {count} misiones en curso" },
      arcs: "Historias abiertas", arcsShort: "Historias",
      allArcs: { one: "Ver {count} arco activo", other: "Ver los {count} arcos activos" },
      openItems: { one: "{count} cuestión abierta", other: "{count} cuestiones abiertas" },
      battles: "Secuelas de combates", battlesShort: "Secuelas",
      ongoing: "Combate en curso",
      mentioned: "se vuelve a nombrar en la sesión {n}",
      remember: "Para recordar",
      effectsSrc: "Registro de la sesión {n}",
      recap: "Resumen",
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
