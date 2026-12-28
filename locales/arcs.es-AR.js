// Interface strings of the arcs feature — Spanish (Argentina). One namespace (`arcs`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/arcs.test.js).
(function (root, register) {
  const dict = {
    arcs: {
      // La sección (js/chronicle-arcs-view.js): listado, buscador propio, panel de filtros (estado, tipo, personaje) y orden.
      title: "Arcos narrativos",
      sub: "Activos: {active} de {count}",
      empty: "Aún no hay arcos narrativos registrados.",
      findPlaceholder: "Nombre o contenido…",
      findShort: "Buscar un arco…",
      findAria: "Buscar arcos narrativos",
      found: { one: "{shown} de {count} arco", other: "{shown} de {count} arcos" },
      show: { one: "Ver {count} arco", other: "Ver {count} arcos" },
      shown: { one: "{count} arco a la vista", other: "{count} arcos a la vista" },
      none: "No encontramos arcos que coincidan con tu búsqueda.",
      noneFiltered: "Ningún arco coincide con los filtros elegidos.",
      filter: { status: "Estado", scope: "Tipo", person: "Personaje" },
      all: "Todos",
      sortAria: "Ordenar arcos",
      sortUpdated: "Última actualización",
      sortStart: "Inicio cronológico",
      anyone: "Cualquiera",
      status: { active: "Activo", suspended: "Suspendido", resolved: "Resuelto", abandoned: "Abandonado" },
      scope: { individual: "Individual", group: "Grupal", world: "Mundo" },
      role: { revelation: "Revelación", conflict: "Conflicto", decision: "Decisión", turning: "Punto de inflexión", step: "Paso" },
      beats: { one: "{count} momento", other: "{count} momentos" },
      openCount: { one: "{count} sin resolver", other: "{count} sin resolver" },
      protagonist: "Protagonista",
      protagonists: "Protagonistas",
      group: { open: "Abiertos", over: "Cerrados" },
      participant: "Aparece",
      // En la página de un personaje: los que protagoniza y los que solo lo incluyen.
      leads: "Como protagonista",
      takesPart: "También aparece en",
      countOwn: { one: "{count} propio", other: "{count} propios" },
      countNoneOwn: "ninguno propio en curso",
      countIn: { one: "{count} más con su nombre", other: "{count} más con su nombre" },
      // La marca de un momento: duda de su vínculo con ESTE arco, nunca del acontecimiento.
      unsure: "vínculo con el arco sin confirmar",
      // La página de un arco.
      situation: "Situación actual",
      lastMoment: "Último momento (sesión {n}): {title}",
      lastRecorded: "Último momento registrado",
      noSituation: "El arco no registra su situación: este es el último momento que quedó registrado.",
      open: "Sin resolver",
      fromEvents: "Abierto en sus acontecimientos",
      changed: "Qué cambió",
      hypothesis: "Hipótesis",
      resolution: "Resolución",
      evolution: "Evolución",
      tab: { aria: "Partes del arco", now: "Situación", links: "Vínculos" },
      alsoInvolved: "También nombra a",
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
      shares: "Comparten: {list}",
      inEnglish: "Todavía no está traducido: se muestra en inglés.",
      // Lo que cada ficha agrega al final (personajes, acontecimientos, misiones, lugares, sesiones).
      block: {
        character: "Arcos narrativos",
        event: "En los arcos narrativos",
        quest: "Forma parte de los arcos",
        place: "Arcos que pasan por acá",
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
