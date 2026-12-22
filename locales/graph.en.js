// Interface strings of the graph feature — English. One namespace (`graph`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/graph.test.js).
(function (root, register) {
  const dict = {
    graph: {
      mode: "Graph",
      aria: "Relationship graph of {name}: {people} people, {edges} relations. The list below says the same in words.",
      centre: "Centre",
      centreAria: "Person at the centre of the graph",
      isCentre: "centre",
      more: { one: "{count} more relation to show", other: "{count} more relations to show" },
      filters: "Filters",
      filtersN: "Filters ({count})",
      resetView: "Reset view",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      fit: "Fit to view",
      hint: "Drag to move, wheel or pinch to zoom. Arrow keys move between people; Enter opens one; + and − expand and collapse.",
      type: {
        family: "Family", romance: "Romance", friend: "Friendship", ally: "Alliance", acquaintance: "Acquaintance", pact: "Pact",
        patronage: "Patronage", devotion: "Devotion", service: "Service", mentorship: "Mentorship", protection: "Protection",
        binding: "Binding", enemy: "Enmity", membership: "Membership", unknown: "Unclassified",
      },
      role: {
        parent: "parent", child: "child", patron: "patron", warlock: "warlock", deity: "deity", devotee: "devotee",
        master: "master", servant: "servant", mentor: "mentor", student: "student", protector: "protector", protected: "protected",
        binder: "binder", bound: "bound", aggressor: "aggressor", target: "target", faction: "faction", member: "member",
      },
      certainty: { all: "All", confirmed: "Confirmed", suspected: "Suspected" },
      filter: {
        categories: "Kind of entity",
        types: "Kind of relation",
        certainty: "Certainty",
        party: "Only relations of the party",
        factions: "Factions",
        clear: "Clear filters",
        hidden: { one: "{count} person hidden by the filters", other: "{count} people hidden by the filters" },
        allHidden: "The filters hide every relation of {name}.",
      },
      find: {
        count: { one: "{shown} of {count} match is in the graph", other: "{shown} of {count} matches are in the graph" },
        none: "Nobody in the graph matches.",
        select: "Select {name}",
        centreOn: "Centre on {name}",
      },
      card: {
        open: "Open page",
        centreHere: "Centre here",
        expand: "Expand",
        collapse: "Collapse",
        toCentre: "With {name}",
        edges: "Relations shown",
        close: "Close",
      },
      panel: {
        title: "Relation",
        onPage: "On {name}'s page",
        memberOf: "{member} is a member of {faction}",
        events: "Recorded in",
        noEvents: "No events recorded for this relation.",
        since: "Since {when}",
        directed: "{from} → {to}",
        undirected: "{a} ↔ {b}",
      },
      legend: {
        title: "Legend",
        types: "Relations",
        shapes: "Entities",
        lines: "Lines",
        confirmed: "Confirmed",
        suspected: "Suspected (dashed, “?”)",
        directed: "Directed: from the acting or senior party",
        centre: "Centre",
      },
      list: {
        title: "Relations as a list ({count})",
        lead: "{name} and the people around them, ring by ring.",
        events: { one: "{count} event", other: "{count} events" },
        centre: "Centre",
      },
      say: {
        expanded: { one: "{name}: {count} more person", other: "{name}: {count} more people" },
        collapsed: "{name} collapsed",
        centred: "Centred on {name}",
      },
      empty: {
        none: "No relations are recorded yet.",
        person: "{name} has no recorded relations.",
        unknown: "There is nobody called “{id}” in the chronicle.",
        pick: "Choose someone to centre the graph on:",
      },
      block: {
        title: "Relations in detail",
        open: "See in the graph",
      },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
