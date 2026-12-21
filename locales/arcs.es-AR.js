// Interface strings of the arcs feature — Spanish (Argentina). One namespace (`arcs`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/arcs.test.js).
(function (root, register) {
  const dict = {
    arcs: {
      // La sección (js/chronicle-arcs-view.js): listado, buscador propio y filtros (estado, tipo, personaje, orden).
      title: "Arcos narrativos",
      sub: { one: "{active} en curso · {count} registrado.", other: "{active} en curso · {count} registrados." },
      empty: "Aún no hay arcos narrativos registrados.",
      findPlaceholder: "Buscar arcos por nombre o contenido…",
      findShort: "Nombre o contenido…",
      findAria: "Buscar arcos narrativos",
      found: { one: "{shown} de {count} arco", other: "{shown} de {count} arcos" },
      shown: { one: "{count} arco a la vista", other: "{count} arcos a la vista" },
      none: "No encontramos arcos que coincidan con tu búsqueda.",
      noneFiltered: "Ningún arco coincide con los filtros elegidos.",
      clearFilters: "Quitar los filtros",
      all: "Todos",
      statusAria: "Filtrar arcos por estado",
      scopeAria: "Filtrar arcos por tipo",
      sortAria: "Ordenar arcos",
      sortUpdated: "Última actualización",
      sortStart: "Inicio cronológico",
      person: "Personaje",
      anyone: "Cualquier personaje",
      status: { active: "Activo", suspended: "Suspendido", resolved: "Resuelto", abandoned: "Abandonado" },
      scope: { individual: "Individual", group: "Grupal", world: "Mundo" },
      role: { revelation: "Revelación", conflict: "Conflicto", decision: "Decisión", turning: "Punto de inflexión", step: "Paso" },
      beats: { one: "{count} momento", other: "{count} momentos" },
      updated: "Actualizado en la sesión {n}",
      protagonist: "Protagonista",
      participant: "Participa",
      // La página de un arco.
      situation: "Situación actual",
      lastRecorded: "Último momento registrado",
      noSituation: "El arco no registra su situación: este es el último momento que quedó registrado.",
      open: "Sin resolver",
      fromEvents: "Abierto en sus acontecimientos",
      hypothesis: "Hipótesis",
      resolution: "Resolución",
      evolution: "Evolución",
      alsoInvolved: "También participan",
      inBeats: { one: "en {count} momento", other: "en {count} momentos" },
      more: { one: "Ver 1 más", other: "Ver {count} más" },
      quests: "Misiones relacionadas",
      places: "Lugares",
      first: "Primera aparición",
      last: "Última aparición",
      span: "En el mundo",
      parent: "Forma parte de",
      children: "Arcos secundarios",
      related: "Arcos relacionados",
      inEnglish: "Todavía no está traducido: se muestra en inglés.",
      // Lo que cada ficha agrega al final (personajes, acontecimientos, misiones, lugares, sesiones).
      block: {
        character: "Arcos narrativos",
        event: "En los arcos narrativos",
        quest: "Forma parte de los arcos",
        place: "Arcos que pasan por aquí",
        session: "Arcos que avanzaron",
      },
      // Dónde encontró las palabras el buscador de la sección.
      field: {
        summary: "Resumen",
        situation: "Situación",
        resolution: "Resolución",
        open: "Sin resolver",
        note: "Momento",
        event: "Acontecimiento",
        person: "Personaje",
        place: "Lugar",
        quest: "Misión",
      },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
