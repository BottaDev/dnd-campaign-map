// Interface strings of the arcs feature — English. One namespace (`arcs`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/arcs.test.js).
(function (root, register) {
  const dict = {
    arcs: {
      // The section (js/chronicle-arcs-view.js): the list, its own search and its filters (status, kind, character, order).
      title: "Narrative arcs",
      sub: { one: "{active} under way · {count} recorded.", other: "{active} under way · {count} recorded." },
      empty: "No narrative arcs have been recorded yet.",
      findPlaceholder: "Search arcs by name or content…",
      findShort: "Name or content…",
      findAria: "Search narrative arcs",
      found: { one: "{shown} of {count} arc", other: "{shown} of {count} arcs" },
      shown: { one: "{count} arc shown", other: "{count} arcs shown" },
      none: "No arcs match your search.",
      noneFiltered: "No arc matches the chosen filters.",
      clearFilters: "Clear the filters",
      all: "All",
      statusAria: "Filter arcs by status",
      scopeAria: "Filter arcs by kind",
      sortAria: "Order arcs",
      sortUpdated: "Latest update",
      sortStart: "Chronological start",
      person: "Character",
      anyone: "Any character",
      status: { active: "Active", suspended: "Suspended", resolved: "Resolved", abandoned: "Abandoned" },
      scope: { individual: "Individual", group: "Group", world: "World" },
      role: { revelation: "Revelation", conflict: "Conflict", decision: "Decision", turning: "Turning point", step: "Step" },
      beats: { one: "{count} moment", other: "{count} moments" },
      updated: "Updated in session {n}",
      protagonist: "Protagonist",
      participant: "Takes part",
      // An arc's page.
      situation: "Where it stands",
      lastRecorded: "Latest recorded moment",
      noSituation: "The arc records no situation: this is the latest moment recorded.",
      open: "Unresolved",
      fromEvents: "Left open in its events",
      hypothesis: "Hypothesis",
      resolution: "Resolution",
      evolution: "How it unfolded",
      alsoInvolved: "Also involved",
      inBeats: { one: "in {count} moment", other: "in {count} moments" },
      more: { one: "Show 1 more", other: "Show {count} more" },
      quests: "Related quests",
      places: "Places",
      first: "First appearance",
      last: "Latest appearance",
      span: "In the world",
      parent: "Part of",
      children: "Secondary arcs",
      related: "Related arcs",
      inEnglish: "Not translated yet: shown in English.",
      // What each page adds at its end (characters, events, quests, places, sessions).
      block: {
        character: "Narrative arcs",
        event: "In the narrative arcs",
        quest: "Part of the arcs",
        place: "Arcs that pass through here",
        session: "Arcs that moved on",
      },
      // Where the section's search found the words.
      field: {
        summary: "Summary",
        situation: "Situation",
        resolution: "Resolution",
        open: "Unresolved",
        note: "Moment",
        event: "Event",
        person: "Character",
        place: "Place",
        quest: "Quest",
      },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
