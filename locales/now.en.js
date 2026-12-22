// Interface strings of the dashboard «Now» — English. One namespace (`now`), merged into the main dictionary by
// ChronicleI18n.extend; every locale has the same keys (tests/extensions.test.js).
(function (root, register) {
  const dict = {
    now: {
      title: "Now",
      through: "Up to date through session {n}",
      empty: "Nothing recorded yet: the dashboard fills in with the first session.",
      where: "Where and when",
      date: "Date",
      session: "Latest session",
      partyAt: "The party",
      split: "Split up — each one last seen in a different place",
      unknownPlace: "Not recorded",
      situationSrc: "Closing line of the session {n} log.",
      recapLink: "Read the recap",
      party: "The party",
      lastSeen: "Last seen at",
      notSeen: "No recorded place",
      recently: "Session {n}",
      questsOf: { one: "{count} active quest", other: "{count} active quests" },
      pending: "Pending",
      commitments: "Commitments",
      quests: { one: "Active quest", other: "Active quests · {count}" },
      noQuests: "No active quest.",
      noPriority: "Priorities and next steps are not recorded; the latest updated come first.",
      allQuests: { one: "See the active quest", other: "See all {count} active quests" },
      updated: "Updated in session {n}",
      updatedNow: "News in session {n}",
      overdue: "Past its deadline",
      daysLeft: { one: "{count} day left", other: "{count} days left" },
      daysLeftApprox: { one: "≈ {count} day left", other: "≈ {count} days left" },
      dueUnknown: "Deadline not set in days",
      arcs: "Open stories",
      openItems: { one: "{count} open thread", other: "{count} open threads" },
      battles: "Battles with open consequences",
      ongoing: "Still under way",
      ongoingBadge: "Under way",
      fate: { captured: "captured", escaped: "escaped" },
      documented: "documented in session {n}",
      remember: "To remember",
      effectsSrc: "Active effects in the session {n} log.",
      links: "Quick links",
      link: { recap: "Latest recap", session: "Session {n}", quests: "Active quests", party: "The protagonists",
        calendar: "Calendar", arcs: "Narrative arcs", battles: "Battle Log" },
    },
  };
  register("en", dict);
})(typeof self !== "undefined" ? self : this, function (code, dict) {
  if (typeof module === "object" && module.exports) module.exports = dict;
  else if (self.ChronicleI18n) self.ChronicleI18n.extend(code, dict);
});
