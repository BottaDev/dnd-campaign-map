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
      recorded: "The log says {date}.",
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
        src: "By their latest scenes, session {n}.",
        srcLog: "As the session {n} log leaves them.",
        missing: "No place recorded in session {n}: {names}.",
      },
      situationSrc: "How session {n} ended.",
      readAll: "Read it in full",
      deadlines: "Deadlines",
      settled: "Settled in session {n}:",
      party: "The party",
      atClose: "At the close",
      scene: "Latest scene",
      lastPlace: "Last place",
      noPlace: "Place not recorded",
      notSeen: "none recorded",
      state: "Situation",
      stateOf: "Situation (1 of {count})",
      goal: { one: "Goal", other: "Goals" },
      with: "With {names}",
      arc: { one: "Arc", other: "Arcs" },
      due: "Deadline",
      objectives: "Recorded objectives",
      quests: "The party's quests",
      noQuests: "No active quest.",
      onCards: "Every active quest is somebody's own: see their cards.",
      allQuests: { one: "See {count} active quest", other: "See all {count} active quests" },
      allQuestsShort: { one: "See {count}", other: "See all {count}" },
      updated: "Updated in session {n}",
      updatedNow: "News in session {n}",
      arcs: "Open stories",
      allArcs: { one: "See {count} active arc", other: "See all {count} active arcs" },
      allArcsShort: { one: "See {count}", other: "See all {count}" },
      openItems: { one: "{count} open thread", other: "{count} open threads" },
      battles: "Aftermath of battles",
      ongoing: "Still under way",
      mentioned: "appears again in session {n}",
      remember: "To remember",
      effectsSrc: "Session {n} log",
      links: "Quick links",
      link: { recap: "Latest recap", session: "Session {n}", calendar: "Calendar" },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
