// Interface strings of the dashboard «Now» — English. One namespace (`now`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Now",
      through: "Up to date through session {n}",
      empty: "Nothing recorded yet: the dashboard fills in with the first session.",
      where: "Where things stand",
      date: "Date",
      // The party as a whole. The "…Log" texts only when the session log itself says who was where (partyAt).
      group: {
        together: "Last seen together at {place}",
        togetherLog: "Together at {place}",
        samePlace: "Same place ({place}), different scenes; not recorded as together",
        samePlaceLog: "Same place ({place}), separate groups",
        partial: "Partly separated",
        several: "Split up, in {n} places",
        unknown: "Not recorded where everyone is",
        nowhere: "Not recorded where the party is",
        // Those in one place who are not one group: the groups, a dot between them.
        apart: "{names}, in different scenes",
        apartLog: "{names}, separately",
        src: "By their latest scenes, session {n}.",
        srcLog: "As the session {n} log leaves them.",
        missing: "No place recorded in session {n}: {names}.",
      },
      // The last recorded session: "{n} · {title}" beside it, and its log's closing line.
      last: "Last session",
      closing: "How it ended",
      deadlines: "Open commitments",
      settled: "Settled in session {n}:",
      party: "The party",
      atClose: "At the close",
      scene: "Latest scene",
      lastPlace: "Last place",
      noPlace: "Place not recorded",
      notSeen: "none recorded",
      state: "Situation now",
      stateOf: "Situation now ({count})",
      // A goal of one's own; one shared by everybody its quest names; one recorded as somebody else's, which names them too.
      goal: "Personal goal",
      with: "Shared with {names}",
      theirs: "In a goal of {names}",
      arc: "Arc",
      due: { one: "Commitment", other: "Commitments" },
      objectives: "Recorded objectives",
      quests: "The party's quests",
      noQuests: "No quest in progress.",
      onCards: "Every quest in progress is somebody's own: see their cards.",
      allQuests: { one: "See {count} quest in progress", other: "See all {count} quests in progress" },
      updated: "Latest: session {n}",
      arcs: "Open stories",
      allArcs: { one: "See {count} active arc", other: "See all {count} active arcs" },
      openItems: { one: "{count} open thread", other: "{count} open threads" },
      battles: "Aftermath of battles",
      ongoing: "Still under way",
      underWay: "{n} under way",
      mentioned: "appears again in session {n}",
      remember: "To remember",
      effectsSrc: "Session {n} log",
      links: "Read on",
      link: { session: "Session {n}", recap: "Recap" },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
