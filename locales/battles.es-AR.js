// Interface strings of the battles feature — Spanish (Argentina). One namespace (`battles`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js). La sección es «Combates» (nav.battles, locales
// principales); un registro es un «Enfrentamiento» (kinds.battle) — nunca «Combate», que es el tipo de acontecimiento.
(function (root, register) {
  const dict = {
    battles: {
      sub: { one: "{count} enfrentamiento registrado: quién luchó, qué lo decidió y cómo terminó.", other: "{count} enfrentamientos registrados: quién luchó, qué los decidió y cómo terminaron." },
      empty: "Todavía no hay enfrentamientos registrados.",
      findPlaceholder: "Buscá un enfrentamiento, un combatiente o un lugar…",
      findShort: "Enfrentamiento, combatiente, lugar…",
      findAria: "Buscar un enfrentamiento",
      found: { one: "{shown} de {count} enfrentamiento", other: "{shown} de {count} enfrentamientos" },
      none: "Ningún enfrentamiento coincide.",
      noneFiltered: "Los filtros dejan afuera todos los enfrentamientos.",
      filters: "Filtros",
      filtersAria: "Filtrar los enfrentamientos",
      filter: { session: "Sesión", person: "Personaje", place: "Lugar", result: "Resultado" },
      anySession: "Cualquier sesión",
      anyPerson: "Cualquiera",
      anyPlace: "Cualquier lugar",
      anyResult: "Cualquier resultado",
      clearFilters: "Borrar filtros",
      orderAria: "Orden de los enfrentamientos",
      oldest: "Más antiguos primero",
      latest: "Más recientes primero",
      oldestTitle: "Del primer enfrentamiento al último",
      latestTitle: "Del último enfrentamiento al primero",
      status: { ongoing: "En curso", finished: "Terminado", unknown: "Estado desconocido" },
      result: { victory: "Victoria", defeat: "Derrota", retreat: "Retirada", interrupted: "Interrumpido", inconclusive: "Inconcluso", ambiguous: "Ambiguo" },
      noOutcome: "Resultado no registrado",
      resultFrom: "{result} — para {side}",
      involvement: { confirmed: "Confirmada", indirect: "Indirecta", unknown: "Participación desconocida" },
      personal: { survived: "Sobrevivió", defeated: "Derrotado", dead: "Murió", captured: "Capturado", escaped: "Escapó", unknown: "Destino desconocido" },
      role: { prelude: "Antes del combate", start: "Inicio", join: "Se suma", action: "Acción", turn: "Giro", revelation: "Revelación", outcome: "Desenlace", aftermath: "Después" },
      joined: "se sumó en «{event}»",
      left: "se retiró en «{event}»",
      neutral: "Tercero",
      evidence: "Registrado en «{event}»",
      to: "para",
      approx: "{text} (aproximado)",
      noPlace: "Sin lugar registrado",
      calendar: "Ver en el calendario",
      context: "Contexto",
      sides: "Bandos",
      development: "Desarrollo",
      around: { one: "{count} momento antes o después del combate", other: "{count} momentos antes o después del combate" },
      noMoments: "Todavía no hay momentos registrados: este enfrentamiento está incompleto.",
      outcome: "Resultado",
      consequences: "Consecuencias",
      fromEvents: "Según los acontecimientos",
      rewards: "Recompensas",
      quests: "Misiones",
      arcs: "Arcos narrativos",
      field: { context: "Contexto", side: "Bando", participant: "Combatiente", later: "Después", moment: "Momento", outcome: "Resultado", consequence: "Consecuencia", reward: "Recompensa" },
      block: { character: "Combates", event: "Parte de un enfrentamiento", session: "Enfrentamientos de la sesión", place: "Enfrentamientos aquí" },
      sideIs: "bando: {side}",
      inside: "en {place}",
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
