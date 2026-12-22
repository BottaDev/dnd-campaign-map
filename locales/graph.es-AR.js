// Interface strings of the graph feature — Spanish (Argentina). One namespace (`graph`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/graph.test.js).
(function (root, register) {
  const dict = {
    graph: {
      mode: "Grafo",
      aria: "Grafo de relaciones de {name}: {people} personas, {edges} relaciones. La lista de abajo dice lo mismo en palabras.",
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
      type: {
        family: "Familia", romance: "Romance", friend: "Amistad", ally: "Alianza", acquaintance: "Conocidos", pact: "Pacto",
        patronage: "Patronazgo", devotion: "Devoción", service: "Servicio", mentorship: "Mentoría", protection: "Protección",
        binding: "Vínculo forzado", enemy: "Enemistad", membership: "Pertenencia", unknown: "Sin clasificar",
      },
      role: {
        parent: "progenitor", child: "hijo o hija", patron: "patrón", warlock: "brujo", deity: "deidad", devotee: "devoto",
        master: "amo", servant: "servidor", mentor: "mentor", student: "discípulo", protector: "protector", protected: "protegido",
        binder: "quien ata", bound: "atado", aggressor: "agresor", target: "blanco", faction: "facción", member: "miembro",
      },
      certainty: { all: "Todas", confirmed: "Confirmadas", suspected: "Sospechadas" },
      filter: {
        categories: "Tipo de entidad",
        types: "Tipo de relación",
        certainty: "Certeza",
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
        close: "Cerrar",
      },
      panel: {
        title: "Relación",
        onPage: "En la ficha de {name}",
        memberOf: "{member} pertenece a {faction}",
        events: "Registrada en",
        noEvents: "Sin acontecimientos registrados para esta relación.",
        since: "Desde {when}",
        directed: "{from} → {to}",
        undirected: "{a} ↔ {b}",
      },
      legend: {
        title: "Leyenda",
        types: "Relaciones",
        shapes: "Entidades",
        lines: "Líneas",
        confirmed: "Confirmada",
        suspected: "Sospechada (punteada, «?»)",
        directed: "Con dirección: desde quien actúa o tiene más rango",
        centre: "Centro",
      },
      list: {
        title: "Las relaciones en una lista ({count})",
        lead: "{name} y quienes lo rodean, anillo por anillo.",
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
      block: {
        title: "Relaciones en detalle",
        open: "Ver en el grafo",
      },
    },
  };
  register("es-AR", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
