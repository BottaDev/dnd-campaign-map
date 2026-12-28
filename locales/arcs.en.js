// Interface strings of the arcs feature — English. One namespace (`arcs`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js, tests/arcs.test.js).
(function (root, register) {
  const dict = {
    arcs: {
      // The section (js/chronicle-arcs-view.js): the list, its own search, its filters panel (status, kind, character) and the order.
      title: "Narrative arcs",
      sub: "Active: {active} of {count}",
      empty: "No narrative arcs have been recorded yet.",
      findPlaceholder: "Name or content…",
      findShort: "Search the arcs…",
      findAria: "Search narrative arcs",
      found: { one: "{shown} of {count} arc", other: "{shown} of {count} arcs" },
      show: { one: "Show {count} arc", other: "Show {count} arcs" },
      shown: { one: "{count} arc shown", other: "{count} arcs shown" },
      none: "No arcs match your search.",
      noneFiltered: "No arc matches the chosen filters.",
      filter: { status: "Status", scope: "Kind", person: "Character" },
      all: "All",
      sortAria: "Order arcs",
      sortUpdated: "Latest update",
      sortStart: "Chronological start",
      anyone: "Anyone",
      status: { active: "Active", suspended: "Suspended", resolved: "Resolved", abandoned: "Abandoned" },
      scope: { individual: "Individual", group: "Group", world: "World" },
      role: { revelation: "Revelation", conflict: "Conflict", decision: "Decision", turning: "Turning point", step: "Step" },
      beats: { one: "{count} moment", other: "{count} moments" },
      openCount: { one: "{count} unresolved", other: "{count} unresolved" },
      protagonist: "Protagonist",
      protagonists: "Protagonists",
      group: { open: "Open", over: "Closed" },
      participant: "Appears",
      // On a character's page: the ones they lead and the ones that only include them.
      leads: "As protagonist",
      takesPart: "Also appears in",
      countOwn: { one: "{count} their own", other: "{count} their own" },
      countNoneOwn: "none of their own under way",
      countIn: { one: "{count} more that names them", other: "{count} more that name them" },
      // A moment's mark: the doubt is about its link with THIS arc, never about the event.
      unsure: "link with this arc unconfirmed",
      // An arc's page.
      situation: "Where it stands",
      lastMoment: "Latest moment (session {n}): {title}",
      lastRecorded: "Latest recorded moment",
      noSituation: "The arc records no situation: this is the latest moment recorded.",
      open: "Unresolved",
      fromEvents: "Left open in its events",
      changed: "What changed",
      hypothesis: "Hypothesis",
      resolution: "Resolution",
      evolution: "How it unfolded",
      tab: { aria: "Parts of the arc", now: "Situation", links: "Ties" },
      alsoInvolved: "Also names",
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
      shares: "Both include: {list}",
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
