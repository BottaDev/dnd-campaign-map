// Interface strings of the graph feature — Spanish (Argentina). One namespace (`graph`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/graph.test.js).
(function (root, register) {
  const dict = {
    graph: {
      mode: "Grafo",
      aria: "Grafo de relaciones de {name}: {people}, {edges}. La lista de abajo dice lo mismo en palabras.",
      people: { one: "{count} persona", other: "{count} personas" },
      edges: { one: "{count} relación", other: "{count} relaciones" },
      centre: "Centro",
      centreAria: "Persona en el centro del grafo",
      isCentre: "centro",
      more: { one: "{count} relación más para mostrar", other: "{count} relaciones más para mostrar" },
      filters: "Filtros",
      filtersN: "Filtros ({count})",
      resetView: "Restablecer vista",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      fit: "Ajustar a la vista",
      hint: "Arrastrá para moverte; rueda o pellizco para acercar. Las flechas pasan de una persona a otra; Enter la abre; + y − expanden y contraen.",
      hintTouch: "Arrastrá para moverte y pellizcá para acercar; tocá a alguien para ver sus relaciones.",
      type: {
        family: "Familia", romance: "Romance", friend: "Amistad", ally: "Alianza", acquaintance: "Conocidos", pact: "Pacto",
        patronage: "Patronazgo", devotion: "Devoción", service: "Servicio", mentorship: "Mentoría", protection: "Protección",
        binding: "Vínculo mágico", rival: "Rivalidad", enemy: "Enemistad", membership: "Pertenencia", unknown: "Sin clasificar",
      },
      // What a kind of relation means: the headings a person's page tells their ties under (GROUPS).
      group: {
        family: "Familia", bond: "Afectos y alianzas", faith: "Fe y patronazgo", pact: "Pactos y lazos mágicos", care: "Tutela y servicio",
        enmity: "Enemistades", group: "Grupos", known: "Conocidos", other: "Otros vínculos",
      },
      // A directed relation in words, read the way its arrow goes ({from} = who does what the word says): no tense, so it
      // also holds once it is over.
      sentence: {
        family: "{from}, madre o padre de {to}",
        patronage: "Patronazgo de {from} sobre {to}",
        devotion: "Devoción de {from} por {to}",
        service: "Servicio de {from} a {to}",
        mentorship: "Mentoría de {from} a {to}",
        protection: "Protección de {from} a {to}",
        binding: "Vínculo mágico de {from} sobre {to}",
        enemy: "Enemistad de {from} hacia {to}",
        membership: "Pertenencia de {from} a {to}",
      },
      // What happened to a relation, and what became of it.
      change: {
        start: "Empezó", strengthen: "Se fortaleció", strain: "Se resintió", break: "Se rompió", betrayal: "Hubo una traición",
        reconciliation: "Hubo una reconciliación", end: "Terminó", nature: "Cambió de naturaleza", confirm: "Se confirmó", refute: "Se descartó",
      },
      state: { past: "terminó", strained: "se resintió", refuted: "se descartó", suspected: "sin confirmar" },
      certainty: { all: "Todas", confirmed: "Confirmadas", suspected: "Sospechadas" },
      filter: {
        show: "Ver el grafo",
        categories: "Tipo de entidad",
        types: "Tipo de relación",
        certainty: "Certeza",
        whose: "De quién",
        party: "Solo relaciones del grupo",
        factions: "Facciones",
        clear: "Borrar filtros",
        hidden: { one: "{count} persona oculta por los filtros", other: "{count} personas ocultas por los filtros" },
        allHidden: "Los filtros ocultan todas las relaciones de {name}.",
      },
      find: {
        count: { one: "{shown} de {count} coincidencia está en el grafo", other: "{shown} de {count} coincidencias están en el grafo" },
        none: "Nadie del grafo coincide.",
        select: "Seleccionar a {name}",
        centreOn: "Centrar en {name}",
      },
      card: {
        open: "Abrir ficha",
        centreHere: "Centrar aquí",
        expand: "Expandir",
        collapse: "Contraer",
        toCentre: "Con {name}",
        edges: "Relaciones a la vista",
        others: "Con otros, a la vista",
        close: "Cerrar",
      },
      panel: {
        title: "Relación",
        onPage: "En la ficha de {name}",
        changes: "Qué pasó",
        before: "cuando era de otro tipo",
        events: "Registrada en",
        noEvents: "Sin acontecimientos registrados para esta relación.",
        directed: "{from} → {to}",
        undirected: "{a} ↔ {b}",
      },
      // What happened to the relations on the plate, in story order.
      history: { title: "Cómo cambiaron estas relaciones ({count})" },
      legend: {
        title: "Leyenda",
        types: "Relaciones",
        shapes: "Entidades",
        lines: "Líneas",
        confirmed: "Confirmada",
        suspected: "Sospechada (línea de rayas, «?»)",
        directed: "La flecha sale de quien hace lo que dice la palabra (protege, sirve, cree, pertenece) y llega a quien lo recibe; en la familia, de madre o padre a hijo.",
        past: "Terminó (línea fina)",
        refuted: "Se descartó (línea de puntos)",
        centre: "Centro",
      },
      list: {
        title: "Las relaciones en una lista ({count})",
        lead: "{name} y su entorno, anillo por anillo.",
        between: "Entre ellos",
        events: { one: "{count} acontecimiento", other: "{count} acontecimientos" },
        centre: "Centrar",
      },
      say: {
        expanded: { one: "{name}: {count} persona más", other: "{name}: {count} personas más" },
        collapsed: "{name}: contraído",
        centred: "Centrado en {name}",
      },
      empty: {
        none: "Todavía no hay relaciones registradas.",
        person: "{name} no tiene relaciones registradas.",
        unknown: "No hay nadie llamado «{id}» en la crónica.",
        pick: "Elegí a alguien para centrar el grafo:",
      },
      mini: { more: "+{n} más", less: "Ver menos", left: "+{n} en la lista" },
      block: {
        title: "Relaciones en detalle",
        changed: { one: "{count} con historia", other: "{count} con historia" },
      },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
