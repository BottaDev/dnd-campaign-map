// Interface strings of the dashboard «Now» — English. One namespace (`now`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Now",
      glance: "At a glance",
      // The strip of numbers: on screen, the number and one word; for a screen reader, the whole phrase.
      count: {
        commitments: "Commitments", commitmentsFull: { one: "{count} open commitment", other: "{count} open commitments" },
        quests: "Quests", questsFull: { one: "{count} quest in progress", other: "{count} quests in progress" },
        arcs: "Arcs", arcsFull: { one: "{count} active arc", other: "{count} active arcs" },
        places: "Places", placesFull: { one: "{count} place on the map", other: "{count} places on the map" },
      },
      through: "Up to date through session {n}",
      empty: "Nothing recorded yet: the dashboard fills in with the first session.",
      // The party as a whole. The "…Log" texts only when the session log itself says who was where (partyAt).
      group: {
        together: "Last seen together",
        togetherLog: "Together",
        samePlace: "Same place, different scenes; not recorded as together",
        samePlaceLog: "Same place, separate groups",
        partial: "Partly separated",
        several: "Split up, in {n} places",
        unknown: "Not recorded where everyone is",
        nowhere: "Not recorded where the party is",
        // Those in one place, on each one's card: with whom, or that they are not one group.
        beside: "with {names}",
        apart: "in different scenes",
        apartLog: "separately",
        src: "By their latest scenes, session {n}.",
        srcLog: "As the session {n} log leaves them.",
        missing: "No place recorded in session {n}",
      },
      // The last recorded session; its log's closing line opens right there.
      last: "Last session",
      closing: "How it ended",
      deadlines: "Open commitments",
      undatedMore: "{count} with no known deadline",
      settled: "Settled in session {n}:",
      atClose: "At the close",
      scene: "Latest scene",
      lastPlace: "Last place",
      notSeen: "none recorded",
      state: "Situation now",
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
      arcs: "Open stories",
      allArcs: { one: "See {count} active arc", other: "See all {count} active arcs" },
      openItems: { one: "{count} open thread", other: "{count} open threads" },
      battles: "Aftermath of battles",
      ongoing: "Still under way",
      underWay: "{n} under way",
      mentioned: "appears again in session {n}",
      remember: "To remember",
      rest: "Long rest: {date}",
      effectsSrc: "Session {n} log",
      recap: "Recap",
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
