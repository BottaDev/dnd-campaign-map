// Interface strings of the graph feature — English. One namespace (`graph`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/graph.test.js).
(function (root, register) {
  const dict = {
    graph: {
      mode: "Graph",
      aria: "Relationship graph of {name}: {people}, {edges}. The list below says the same in words.",
      people: { one: "{count} person", other: "{count} people" },
      edges: { one: "{count} relation", other: "{count} relations" },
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
      hintTouch: "Drag to move and pinch to zoom; tap someone to see their relations.",
      type: {
        family: "Family", romance: "Romance", friend: "Friendship", ally: "Alliance", acquaintance: "Acquaintance", pact: "Pact",
        patronage: "Patronage", devotion: "Devotion", service: "Service", mentorship: "Mentorship", protection: "Protection",
        binding: "Magical bond", rival: "Rivalry", enemy: "Enmity", membership: "Membership", unknown: "Unclassified",
      },
      // What a kind of relation means: the headings a person's page tells their ties under (GROUPS).
      group: {
        family: "Family", bond: "Bonds and alliances", faith: "Faith and patronage", pact: "Pacts and magical bonds", care: "Guidance and service",
        enmity: "Enmities", group: "Groups", known: "Acquaintances", other: "Other ties",
      },
      // A directed relation in words, read the way its arrow goes ({from} = who does what the word says): no tense, so it
      // also holds once it is over.
      sentence: {
        family: "{from}, parent of {to}",
        patronage: "{from}'s patronage of {to}",
        devotion: "{from}'s devotion to {to}",
        service: "{from}'s service to {to}",
        mentorship: "{from}'s mentorship of {to}",
        protection: "{from}'s protection of {to}",
        binding: "{from}'s magical hold on {to}",
        enemy: "{from}'s enmity towards {to}",
        membership: "{from}'s membership of {to}",
      },
      // What happened to a relation, and what became of it.
      change: {
        start: "It began", strengthen: "It grew stronger", strain: "It was strained", break: "It broke", betrayal: "There was a betrayal",
        reconciliation: "They reconciled", end: "It ended", nature: "It changed in nature", confirm: "It was confirmed", refute: "It was ruled out",
      },
      state: { past: "ended", strained: "strained", refuted: "ruled out", suspected: "unconfirmed" },
      certainty: { all: "All", confirmed: "Confirmed", suspected: "Suspected" },
      filter: {
        show: "Show the graph",
        categories: "Kind of entity",
        types: "Kind of relation",
        certainty: "Certainty",
        whose: "Whose",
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
        others: "With others shown",
        close: "Close",
      },
      panel: {
        title: "Relation",
        onPage: "On {name}'s page",
        changes: "What happened",
        before: "when it was of another kind",
        events: "Recorded in",
        noEvents: "No events recorded for this relation.",
        directed: "{from} → {to}",
        undirected: "{a} ↔ {b}",
      },
      // What happened to the relations on the plate, in story order.
      history: { title: "How these relations changed ({count})" },
      legend: {
        title: "Legend",
        types: "Relations",
        shapes: "Entities",
        lines: "Lines",
        confirmed: "Confirmed",
        suspected: "Suspected (dashed line, “?”)",
        directed: "The arrow starts at whoever does what the word says (protects, serves, worships, belongs) and ends at whoever it is done to; in a family, from parent to child.",
        past: "Ended (thin line)",
        refuted: "Ruled out (dotted line)",
        centre: "Centre",
      },
      list: {
        title: "Relations as a list ({count})",
        lead: "{name} and the people around them, ring by ring.",
        between: "Between them",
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
      mini: { more: "+{n} more", less: "Show fewer", left: "+{n} in the list" },
      block: {
        title: "Relations in detail",
        changed: { one: "{count} with a history", other: "{count} with a history" },
      },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
