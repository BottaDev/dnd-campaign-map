// ── Chronicle icons ─────────────────────────────────────────────────────────
// Every drawing of the interface, as data, and the one answer to «which icon is X»: CONCEPTS.
// No DOM and no colour: index.html turns a drawing into an inline SVG (svgIcon) that inherits
// currentColor, always aria-hidden and always beside its words (a label, a title or an aria-label).
//
//   ui.icon("deadline"), ui.fact("deadline", "≈ Día 41")   — the views name concepts, never drawings
//   ChronicleIcons.shapeOf("deadline")                     → the drawing: ["M19.5 10V6.5h-15…", …]
//
// A drawing is a list of 24×24 paths, stroked in one weight by the page; {fill:"…"} is a filled one. They
// are the project's own: no library, no copied asset. Legible at 16px, or it is not finished.
//
// One concept, one drawing; one drawing, one concept (tests/design.test.js). A concept that lives in two sets —
// the Quests section and its kind of event — is the same array in both, never a second copy of the paths.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ChronicleIcons = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Event types — exactly one per type of ChronicleModel.EVENT_TYPES, always with the type's name (written, or for
  // screen readers), tinted with its family colour (--ev-<family>).
  const EVENT_ICON_SHAPES = {
    combat:       ["M14.5 17.5 3 6V3h3l11.5 11.5","M13 19l6-6","M16 16l4 4","M19 21l2-2","M14.5 6.5 18 3h3v3l-3.5 3.5","M5 14l4 4","M7 17l-3 3","M3 19l2 2"],          // crossed swords: a fight, and the Battle Log
    encounter:    ["M10 10.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5z","M3.5 20c.6-3.7 3.2-6.2 6.5-6.2s5.9 2.5 6.5 6.2","M19.5 4.5V11","M19.5 14.3v.4"], // someone appears
    conversation: ["M4.5 4h9a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2H8.5L5 16.5v-3h-.5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z","M15.5 8.5h4a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2H19v3l-3.5-3H11a2 2 0 0 1-2-2v-.5"], // speech bubbles
    revelation:   ["M7 3.5h12v13","M7 3.5a2 2 0 0 0-2 2v2h4v-2a2 2 0 0 0-2-2z","M9 7.5v11a2 2 0 0 0 4 0v-2h8v2a2 2 0 0 1-2 2h-8","M12.5 8h3.5","M12.5 11.5h3.5"], // a scroll unrolled
    vision:       ["M2.5 13.5s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z","M12 16.25a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5z","M12 2.5V5","M5.6 4.6l1.5 1.9","M18.4 4.6l-1.5 1.9"], // radiant eye
    dream:        ["M9.9 6.9a5.6 5.6 0 0 1 3.9-3.4 4.4 4.4 0 0 0 6.7 6.7 5.6 5.6 0 0 1-1.3 2.5","M6.5 20.5a3.4 3.4 0 0 1-.3-6.8 4.6 4.6 0 0 1 8.9-.6 3.7 3.7 0 0 1 .4 7.4z"],                    // the moon behind a cloud
    decision:     ["M12 20.5v-7","M12 13.5 6.5 8V4.5","M12 13.5 17.5 8V4.5","M4.5 6.5l2-2 2 2","M15.5 6.5l2-2 2 2"],                                            // the way forks
    discovery:    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z","M15.8 8.2l-2.1 5.5-5.5 2.1 2.1-5.5z"],                                                         // compass
    quest:        ["M6 21V4","M6 4.5h11l-2.5 4 2.5 4H6"],                                                                                                 // the quest flag
    travel:       ["M9.5 4 4 20.5","M14.5 4 20 20.5","M12 4.5v2","M12 10v3","M12 16.5v4"],                                                                 // a road going away
    planar:       ["M5.5 20.5V10a6.5 6.5 0 0 1 13 0v10.5","M3.5 20.5h17","M12 9.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"],                         // portal: a doorway holding a star
    downtime:     ["M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z"],                                                                           // the moon: a rest
    other:        ["M12 3.5 19 12l-7 8.5L5 12z","M12 13.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z"],                                                       // plain lozenge: an event, of no kind in particular
  };

  // States, by tone — always next to the state's words (or inside a fact, which says them).
  const STATUS_ICON_SHAPES = {
    active:  ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z",{fill:"M12 7a5 5 0 0 1 0 10z"}],                      // half-filled: under way
    pending: ["M7 3.5h10","M7 20.5h10","M8 3.5c0 4.5 4 5.5 4 8.5s-4 4-4 8.5","M16 3.5c0 4.5-4 5.5-4 8.5s4 4 4 8.5"],  // hourglass: something owed — a commitment
    done:    ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M8.3 12.4l2.5 2.5 5-5.4"],                          // check
    failed:  ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M9.2 9.2l5.6 5.6","M14.8 9.2l-5.6 5.6"],             // cross
    other:   ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z",{fill:"M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"}], // nothing recorded
    late:    ["M12 4 21 19.5H3z","M12 10v4.5",{fill:"M12 17.9a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8z"}],                   // warning triangle: past its deadline
    // How a battle ended, and how each person came out of it: their own marks, never a quest's.
    victory:     ["M4.5 17 3 7.5l5 4L12 5l4 6.5 5-4L19.5 17z","M4.5 20.5h15"],                                        // crown
    defeat:      ["M12 20.5c-4.5-1.8-7-4.8-7-9V5.7l7-2.4 7 2.4v5.8c0 4.2-2.5 7.2-7 9z","M13 3.7l-2.6 5 3.2 2.9-2.4 4.6"], // broken shield
    retreat:     ["M20 19v-4.5A5.5 5.5 0 0 0 14.5 9H4.5","M8.7 4.8 4.5 9l4.2 4.2"],                                   // turning back
    interrupted: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M10 9v6","M14 9v6"],                            // pause
    undecided:   ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M8.3 12h7.4"],                                  // neither side
    ambiguous:   ["M7.5 8.4a4.6 4.6 0 1 1 7 3.9c-1.6 1-2.5 1.9-2.5 3.7",{fill:"M12 20.8a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z"}], // a question mark: it can be read two ways
    survived:    ["M12 20S4.5 15.4 4.5 9.9A4.1 4.1 0 0 1 12 7.5a4.1 4.1 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"],      // heart
    died:        ["M12 3.5a7.5 7.5 0 0 0-4.3 13.6v3.4h8.6v-3.4A7.5 7.5 0 0 0 12 3.5z","M12 17.8v2.7",{fill:"M9.2 12.9a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM14.8 12.9a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z"}], // skull
    captured:    ["M5.5 11h13v9.5h-13z","M8.3 11V7.7a3.7 3.7 0 0 1 7.4 0V11","M12 14.3v2.9"],                         // padlock
    escaped:     ["M8 11.5c-1.7 0-2.7-1.7-2.7-4S6.3 3.5 8 3.5s2.7 1.7 2.7 4-1 4-2.7 4z","M6 14.3h4c0 1.6-.8 2.4-2 2.4s-2-.8-2-2.4z",
                  "M16 15.5c-1.7 0-2.7-1.7-2.7-4s1-4 2.7-4 2.7 1.7 2.7 4-1 4-2.7 4z","M14 18.2h4c0 1.6-.8 2.4-2 2.4s-2-.8-2-2.4z"], // footprints
  };

  // Kinds of place — one per ChronicleModel.PLACE_KINDS key, plus "place" for a place recorded without a known
  // kind (place.kindKey), the marker the Places section shows too. Other planes in the arcane colour.
  const PLACE_ICON_SHAPES = {
    continent: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M6.2 7.6c1.3.4 2.6 1.3 2.6 2.7 0 1.5-1.9 1.6-1.9 3.2 0 1.5 1.6 2 1.6 3.6","M14 4c-.5 1.4.4 2.6 1.8 2.8 1.3.2 2.2-.6 3.4 0","M20.3 13.6c-1.5-.3-2.8.5-3.2 1.8-.4 1.4.5 2.7.1 4"],   // a globe and its lands
    region:    ["M2.5 19.5h19","M4 19.5 9.5 10l4 7","M11.5 19.5 15.5 13l4.5 6.5"],                                                                              // mountains
    sea:       ["M2.5 8c1.5 0 2.3-1.5 4.75-1.5s3.25 1.5 4.75 1.5 2.3-1.5 4.75-1.5 3.25 1.5 4.75 1.5","M2.5 13c1.5 0 2.3-1.5 4.75-1.5s3.25 1.5 4.75 1.5 2.3-1.5 4.75-1.5 3.25 1.5 4.75 1.5","M2.5 18c1.5 0 2.3-1.5 4.75-1.5s3.25 1.5 4.75 1.5 2.3-1.5 4.75-1.5 3.25 1.5 4.75 1.5"], // waves
    city:      ["M3.5 20.5V5.5h3.5v3h2.5v-3h5v3h2.5v-3h3.5v15h-6v-3.5a2.5 2.5 0 0 0-5 0v3.5z"],                                                              // town walls and their gate
    district:  ["M3 20.5h18","M4 20.5V12l3.5-3 3.5 3v8.5","M11 20.5V9.5l4.5-3.5 4.5 3.5v11","M7.5 20.5v-3","M15.5 20.5v-3.5","M15.5 11.5v.01"],             // houses side by side
    site:      ["M4 10.5 12 4l8 6.5","M5.5 9.3v11.2h13V9.3","M10 20.5v-4.5a2 2 0 0 1 4 0v4.5"],                                                            // one building
    plane:     ["M12 11a2 2 0 0 1 4 0 4 4 0 0 1-8 0 6 6 0 0 1 12 0 8 8 0 0 1-16 0"],                                                                     // a spiral: another plane of existence
    place:     ["M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z","M12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z"],                     // a map marker
  };

  // Kinds of people — one per ChronicleModel.PERSON_CATEGORIES key but the party's, whose members have their portraits.
  const PERSON_ICON_SHAPES = {
    person:   ["M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5z","M4.5 20.5c.8-4 3.7-6.3 7.5-6.3s6.7 2.3 7.5 6.3"],                                 // somebody
    deity:    ["M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z","M5.5 5.5l1.6 1.6","M18.5 5.5l-1.6 1.6","M5.5 18.5l1.6-1.6","M18.5 18.5l-1.6-1.6"],     // a radiant star
    creature: ["M12 12.5c2.8 0 5 2.5 5 5 0 1.8-1.3 2.8-2.9 2.8-.9 0-1.2-.4-2.1-.4s-1.2.4-2.1.4C8.3 20.3 7 19.3 7 17.5c0-2.5 2.2-5 5-5z",
               "M9.2 9.7C7.6 9 7.2 6.3 8.6 3.5c1.7 2.4 2 5 .6 6.2z","M14.8 9.7c1.6-.7 2-3.4.6-6.2-1.7 2.4-2 5-.6 6.2z","M5.6 14c-1.6-.4-2.6-2.6-2-5.2 2 1.6 2.9 3.8 2 5.2z","M18.4 14c1.6-.4 2.6-2.6 2-5.2-2 1.6-2.9 3.8-2 5.2z"], // a clawed paw
    faction:  ["M4.5 4h15","M6.5 4v16l5.5-4 5.5 4V4","M12 7.2l2.3 2.8-2.3 2.8L9.7 10z"],                                                                   // a banner hanging from its bar
  };

  // Sections, entries, what a commitment is about, and the controls.
  const ICON_SHAPES = {
    // The sections and their entries
    now:      ["M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z","M12 3v2.5","M12 18.5V21","M3 12h2.5","M18.5 12H21","M5.6 5.6l1.8 1.8","M16.6 16.6l1.8 1.8","M5.6 18.4l1.8-1.8","M16.6 7.4l1.8-1.8"],   // the sun overhead
    chronicle:["M6 3.5v17","M11 6.5h9","M11 12h9","M11 17.5h6",{fill:"M6 8.6a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2zM6 14.1a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2zM6 19.6a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2z"}],   // a timeline: one thing after another
    event:    EVENT_ICON_SHAPES.other,
    sessions: ["M7 3.5h11.5v14H7a2 2 0 0 0-2 2v-14a2 2 0 0 1 2-2z","M5 19.5A1.5 1.5 0 0 0 6.5 21h12v-3.5","M12.5 3.5v7l2-1.6 2 1.6v-7"],                    // a closed book and its ribbon: one volume of the log
    quests:   EVENT_ICON_SHAPES.quest,
    characters:["M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","M3.5 19.5c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5","M16.5 11.3a2.4 2.4 0 1 0 0-4.8","M16 14.4c2.3.3 3.9 1.9 4.5 4.6"],
    places:   PLACE_ICON_SHAPES.place,
    map:      ["M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5z","M9 4v13.5","M15 6.5V20"],
    arcs:     ["M4 5.5c2.5-1 5.5-.9 8 1 2.5-1.9 5.5-2 8-1v13c-2.5-1-5.5-.9-8 1-2.5-1.9-5.5-2-8-1z","M12 6.5v13"],                                           // an open book: a story being told
    battles:  EVENT_ICON_SHAPES.combat,
    calendar: ["M4.5 6.5h15v13h-15z","M4.5 10.5h15","M8.5 4v4","M15.5 4v4","M8.5 14h.01","M12 14h.01","M15.5 14h.01","M8.5 17h.01","M12 17h.01"],
    deadline: ["M19.5 9.5v-3h-15v13H9","M4.5 10.5H10","M8.5 4v4","M15.5 4v4","M16.5 21a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z","M16.5 14.2v2.5l1.6 1"],         // a day of the calendar and its clock
    graph:    ["M6 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z","M18 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z","M12 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z","M8.5 6.5h7","M7.3 8.8l3.5 6.6","M16.7 8.8l-3.5 6.6"],
    side:     ["M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z","M12 8v8.5","M8.5 11.5h7"],                                                         // a shield: one side of a battle
    played:   ["M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z","M12 8.2l4.3 7.3H7.7z","M12 3v5.2","M4 16.4l3.7-.9","M20 16.4l-3.7-.9"],                                   // the die: an evening at the table
    lore:     ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M3.5 12h17","M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z"],
    recap:    ["M11.5 6 5.5 12l6 6","M18.5 6l-6 6 6 6"],
    recent:   ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M12 7.5V12l3.2 2"],
    star:     ["M12 3.6l2.55 5.25 5.75.85-4.15 4.05.98 5.75L12 16.8l-5.13 2.7.98-5.75L3.7 9.7l5.75-.85z"],   // favourite (filled by CSS when on)
    // What a commitment can be about; without one, its hourglass
    heart:    ["M12 21S4.5 17 4.5 12.2A3.9 3.9 0 0 1 12 10a3.9 3.9 0 0 1 7.5 2.2C19.5 17 12 21 12 21z","M12 2.5v11.5","M9 5.7h6"],                             // a heart and the dagger in it: somebody's, taken — not «survived»
    gem:      ["M7 4.5h10l3.5 5L12 20 3.5 9.5z","M3.5 9.5h17","M9.5 9.5 12 20l2.5-10.5L12 4.5z"],                                                             // an object that matters
    page:     ["M6 3.5h8.5l4 4v13H6z","M14.5 3.5v4h4","M9 12h6.5","M9 15.5h6.5"],                                                                            // a page torn out of a book — never the log's notes
    castle:   ["M3.5 20.5h17","M4.5 20.5V11L7 5.5 9.5 11v9.5","M14.5 20.5V11L17 5.5l2.5 5.5v9.5","M4.5 11h5","M14.5 11h5","M9.5 13.5h5","M12 20.5V17"],       // two towers and the wall between them
    forge:    ["M8.5 7h12v1.5c-3 .2-5 1.8-5 4.2v1.8h2v4H8v-4h2v-1.3C10 11.7 9 11 7.5 11 5 11 3.3 9.7 3 7.5z"],                                                // an anvil
    axe:      ["M12 3v18","M12 6.2c2.2-.1 4-.9 5.6-2.7 2.5 3.4 2.5 8 0 11.4-1.6-1.8-3.4-2.6-5.6-2.7","M12 6.2c-2.2-.1-4-.9-5.6-2.7-2.5 3.4-2.5 8 0 11.4 1.6-1.8 3.4-2.6 5.6-2.7"],   // two-bladed
    // What an arc's moment does to it (a revelation and a decision have their kind of event's), and what is still open
    conflict: ["M3 12h6.5","M6.5 8.5 10 12l-3.5 3.5","M21 12h-6.5","M17.5 8.5 14 12l3.5 3.5","M12 4.5v3","M12 16.5v3"],                                       // two points meeting head on
    turning:  ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M12 14.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z","M12 3.5v6.3","M12 14.2v6.3","M3.5 12h6.3","M14.2 12h6.3"],   // fortune's wheel
    open:     ["M7.7 8.6a4.4 4.4 0 1 1 6.9 3.6c-1.8 1.2-2.6 2-2.6 3.8",{fill:"M12 17.2l2 2-2 2-2-2z"}],                                                        // a question, on the codex's lozenge: nobody has answered it yet
    // What an entry holds: the notes of a session's thread, what a quest asks for (boxes with nothing in them: the log does not tick them off)
    note:     ["M4 5.5h16v9L15.5 19H4z","M20 14.5h-4.5V19","M7.5 9.5h9"],
    objective:["M4 4.5h5.5V10H4z","M13 7.2h7","M4 14h5.5v5.5H4z","M13 16.8h7"],
    // The controls
    more:     ["M6 12h.01","M12 12h.01","M18 12h.01"],
    search:   ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z","M15.5 15.5 20.5 20.5"],
    filter:   ["M4 6.5h16","M7 12h10","M10 17.5h4"],
    compact:  ["M4 6h16","M4 10h16","M4 14h16","M4 18h16"],                    // a line per entry
    detailed: ["M4 4.5h16v6H4z","M4 13.5h16v6H4z"],                            // a card per entry
    gallery:  ["M4 4h6.5v6.5H4z","M13.5 4H20v6.5h-6.5z","M4 13.5h6.5V20H4z","M13.5 13.5H20V20h-6.5z"],   // a figure per entry
    back:     ["M14.5 5.5 8 12l6.5 6.5"],
    target:   ["M12 19.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z","M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z","M12 2.5v2","M12 19.5v2","M2.5 12h2","M19.5 12h2"],
    pin:      ["M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"],
    layers:   ["M12 4 3.5 8.5 12 13l8.5-4.5z","M3.5 12.5 12 17l8.5-4.5","M3.5 16.5 12 21l8.5-4.5"],
    external: ["M14 4.5h5.5V10","M19.5 4.5 11 13","M17.5 13.5v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5"],
    next:     ["M9.5 5.5 16 12l-6.5 6.5"],
    sort:     ["M7.5 4.5v15","M4 8l3.5-3.5L11 8","M16.5 19.5v-15","M13 16l3.5 3.5L20 16"],
    check:    ["M5 12.5l4.5 4.5L19 7.5"],
    help:     ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z","M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7","M12 16.8v.3"],
    legend:   ["M4 6.5h3","M10 6.5h10","M4 12h3","M10 12h10","M4 17.5h3","M10 17.5h10"],
    unfold:   ["M7.5 9 12 4.5 16.5 9","M7.5 15l4.5 4.5 4.5-4.5"],     // expand every branch
    fold:     ["M7.5 4.5 12 9l4.5-4.5","M7.5 19.5 12 15l4.5 4.5"],    // collapse every branch
    // The Taller del Cronista and the map editor
    quill:    ["M19.5 3.5c-6 1-10.5 5.5-12.5 13l-1.5 4","M19.5 3.5c.5 5-2.5 9.5-8 11.5","M9.5 12.5h4.5"],
    plus:     ["M12 5v14","M5 12h14"],
    edit:     ["M4.5 19.5h4l10-10-4-4-10 10z","M13 7l4 4"],
    copy:     ["M9 9h10.5v10.5H9z","M15 9V4.5H4.5V15H9"],
    download: ["M12 4v11","M7.5 10.5 12 15l4.5-4.5","M5 19.5h14"],
    upload:   ["M12 15V4","M7.5 8.5 12 4l4.5 4.5","M5 19.5h14"],
    undo:     ["M9 7.5 4.5 12 9 16.5","M4.5 12H15a4.5 4.5 0 0 1 0 9h-2"],
    trash:    ["M4.5 7h15","M9.5 7V4.5h5V7","M6.5 7l1 13h9l1-13"],
    warn:     ["M12 4 2.5 20h19z","M12 10v4.5","M12 17.3v.2"],
    crosshair:["M12 19.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z","M12 2.5v5","M12 16.5v5","M2.5 12h5","M16.5 12h5"],
  };

  // ── Emblems: the codex's thematic drawings ──
  // The second family, for what a page is about — a demand, a class, a deity, how somebody ended —, never for a control:
  // 48×48, two tones of one colour (the ink and a wash of it), made to be read at 28px and more. They are the project's own.
  // Each layer is "<how> <path>": x = a body (washed and outlined), b = only washed, s = solid, l = a line; a number after
  // the letter is its width. index.html draws them (emblemOf / ui.emblem). A name that is also a concept says the same thing.
  const EMBLEM_SHAPES = {
    // What is owed
    commitment: ["x M12 6h24c0 11-8.5 13-8.5 18S36 31 36 42H12c0-11 8.5-13 8.5-18S12 17 12 6z","s M9 4h30v4H9zM9 40h30v4H9z","s M15.5 40c1-5 5-7.5 8.5-8.5 3.5 1 7.5 3.5 8.5 8.5z","s M17 15h14c-1.5 4-5 5-7 7-2-2-5.5-3-7-7z"],   // an hourglass: something owed
    heart: ["x M24 43C15 37 7 30 7 20.5 7 14.7 11.2 11 16 11c3.5 0 6.4 1.8 8 4.8C25.6 12.8 28.5 11 32 11c4.8 0 9 3.7 9 9.5C41 30 33 37 24 43z","s M22.4 2h3.2v6h4.4v3h-4.4l-.6 17L24 32l-1-4-.6-17H18V8h4.4z"],   // a heart and the dagger in it
    gem: ["x M14 7h20l9 12-19 23L5 19z","s M17 19h14l-7 20z","l M5 19h38M14 7l3 12M34 7l-3 12M24 7v0"],   // a cut stone
    page: ["x M11 4h18l9 9v31l-4.5-2.5L29 44l-5-2.5L19 44l-4-2.5L11 44z","s M29 4v9h9z"],   // a leaf torn out of a book; a number can be written on it (mark)
    castle: ["x M6 44V20l2.5 2V17h3v3h3v-3h3v5h13v-5h3v3h3v-3h3v5l2.5-2v24z","s M19.5 44V34a4.5 4.5 0 0 1 9 0v10z","s M7 14 12.5 4 18 14zM30 14l5.5-10L41 14z","l2.6 M12.5 26v5M35.5 26v5"],   // two towers and their gate
    forge: ["x M15 14h29v4c-7 .6-11 4-11 9v4h4v9H14v-9h4v-3c0-4-2.5-6-6-6-5 0-8.5-3-9-8z","s M15 14h29v4H15z","l2.4 M24 3v5M17 5l2 4M31 5l-2 4"],   // an anvil
    axe: ["x M24 11C19 11 14 9 10 4 3 13 3 25 10 34c4-5 9-7 14-7 5 0 10 2 14 7 7-9 7-21 0-30-4 5-9 7-14 7z","s M22 3h4v42h-4z"],   // a two-bladed axe
    // What is told
    quest: ["x M12 6h27l-6 9 6 9H12z","s M8 4h4v40H8z","s M23 10l1.7 3.4 3.8.6-2.7 2.7.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.7 3.8-.6z"],   // a flag
    arc: ["x M5 10c6.5-2 13-1.5 19 2.5C30 8.5 36.5 8 43 10v29c-6.5-2-13-1.5-19 2.5C18 37.5 11.5 37 5 39z","l M24 12.5v29","l1.8 M10 18c3-.6 6-.4 9 .8M10 25c3-.6 6-.4 9 .8M38 18c-3-.6-6-.4-9 .8","s M33 3h5v13l-2.5-2.5L33 16z"],   // an open book
    session: ["x M12 5h28v32H12a4 4 0 0 0-4 4V9a4 4 0 0 1 4-4z","l M8 41a3.5 3.5 0 0 0 3.5 3.5H40V37","s M26 5h7v17l-3.5-3.5L26 22z"],   // a closed volume of the log
    combat: ["s M5 4l3 .4 22.5 24-3 3L4.5 8.5zM43 4l-3 .4-22.5 24 3 3L43.5 8.5z","s M33 25.5l3 3-8.5 8.5-3-3zM15 25.5l-3 3 8.5 8.5 3-3z","l3.4 M31.5 33.5 40 42M16.5 33.5 8 42","s M40 39.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM8 39.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"],   // crossed swords
    note: ["x M10 6h28v26c-5 1-8 4-9 10H10z","s M29 42c1-6 4-9 9-10z","l M16 14h16M16 20h16M16 26h9"],   // a note
    thread: ["x M16 11h16v26H16z","s M12 6h24v5H12zM12 37h24v5H12z","l2.4 M16 17l16 3.5M16 23l16 3.5M16 29l16 3.5M32 33c9 2 10-7 4-8s-6 8 2 9"],   // a spool, its end loose
    effect: ["x M19 7h10v12l9.5 17a5 5 0 0 1-4.5 7H14a5 5 0 0 1-4.5-7L19 19z","s M16.5 4h15v4h-15zM13.5 31h21l4 7a4 4 0 0 1-3.5 5H13a4 4 0 0 1-3.5-5z","b M21 24.5a2 2 0 1 1 0 .1zM27 20.5a1.5 1.5 0 1 1 0 .1z"],   // a flask: what still acts
    rest: ["x M39 30A17 17 0 1 1 20 7a14 14 0 0 0 19 23z","s M35 7l1.5 4L40.5 12.5 36.5 14 35 18l-1.5-4-4-1.5 4-1.5z"],   // the moon
    // Where
    place: ["x M24 45S9 31 9 19a15 15 0 0 1 30 0c0 12-15 26-15 26z","s M24 13a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"],   // a map marker
    temple: ["x M5 19 24 6l19 13v3H5z","x M8 40h32v4H8z","s M10 24h4v14h-4zM18 24h4v14h-4zM26 24h4v14h-4zM34 24h4v14h-4z","s M24 10.5l1.5 3 3.2.4-2.3 2.2.6 3.2-3-1.5-3 1.5.6-3.2-2.3-2.2 3.2-.4z"],   // a temple's front
    mountain: ["x M2 42 18 12l8 14 5-8 15 24z","s M18 12l6 10.5-3.5-1.5-2.5 3-3-3-3.5 2.5zM31 18l5 8-3-1-2 2-2.5-3-1.3-.5z"],   // a mountain
    hammer: ["x M9 8h22l6 5v5l-6 3H9z","s M9 8h7v13H9z","s M20 21h6v23h-6z"],   // a smith's hammer
    site: ["x M9 21v23h30V21","s M24 4 45 22.5l-3 3.4L24 10 6 25.9l-3-3.4z","s M19 44V33a5 5 0 0 1 10 0v11z"],   // one building
    district: ["x M4 44V26l9-8 9 8v18z","x M22 44V18L32.5 8 43 18v26z","s M10.5 44v-9h5v9zM30 44V33h5.5v11zM30 20h5.5v6H30z"],   // houses side by side
    continent: ["x M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38z","s M10 15c4-1 8 0 9 3.5 1 4-4 4-4.5 8-.5 3.5 3 4 3 8.5 0 2-1 4-2 5C9 36.5 5.5 30.5 5.5 24c0-3.5 1.5-6.5 4.5-9zM28 6c-1.5 3.5 0 6.5 4 7 3 .4 4.5-1 7 0C36.5 9.5 32.5 7 28 6zM42.5 25c-4-1.5-8 .5-9 4-1 4 1.5 6.5.5 11 5-2.5 8.5-8.5 8.5-15z"],   // a world and its lands
    city: ["x M5 44V14h5v4h4v-4h5v4h10v-4h5v4h4v-4h5v30z","s M18.5 44V34a5.5 5.5 0 0 1 11 0v10z"],   // walls and a gate
    sea: ["l3 M4 17c4 0 5-3.5 10-3.5S20 17 24 17s5-3.5 10-3.5S40 17 44 17M4 26c4 0 5-3.5 10-3.5S20 26 24 26s5-3.5 10-3.5S40 26 44 26M4 35c4 0 5-3.5 10-3.5S20 35 24 35s5-3.5 10-3.5S40 35 44 35"],   // waves
    portal: ["x M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38z","l3 M24 24a4 4 0 0 1 7 2.6c0 5-5 7.9-9.7 6.6C14 31 12 23.5 15 17.5 19 10.5 29 9.5 34.5 14.5","s M36 5l1.5 4 4 1.5-4 1.5L36 16l-1.5-4-4-1.5 4-1.5z"],   // a way to another plane
    // Who, by category; then a party member's class
    person: ["x M24 6a9 9 0 1 1 0 18 9 9 0 0 1 0-18z","x M6 43c1.5-9.5 8.5-15 18-15s16.5 5.5 18 15z"],   // somebody
    deity: ["s M24 1l3.5 13.5L24 18l-3.5-3.5zM24 47l-3.5-13.5L24 30l3.5 3.5zM1 24l13.5-3.5L18 24l-3.5 3.5zM47 24l-13.5 3.5L30 24l3.5-3.5z","x M24 13a11 11 0 1 1 0 22 11 11 0 0 1 0-22z","l2.4 M9 9l5 5M39 9l-5 5M9 39l5-5M39 39l-5-5","s M24 19a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"],   // an eight-pointed star
    creature: ["x M24 22c6 0 11 5.5 11 11.5 0 4-2.6 6.5-6 6.5-2 0-3-1-5-1s-3 1-5 1c-3.4 0-6-2.5-6-6.5C13 27.5 18 22 24 22z","s M18.5 18.5c-3.3-.6-5-3.8-4.7-7.3L15 2.5l5.3 7c1.6 2.7 1 6.8-1.8 9zM29.5 18.5c3.3-.6 5-3.8 4.7-7.3L33 2.5l-5.3 7c-1.6 2.7-1 6.8 1.8 9zM10.5 27.5c-3-.2-5.3-2.7-5.7-5.9L4 13l6.5 5.5c2 2.3 2.2 6.5 0 9zM37.5 27.5c3-.2 5.3-2.7 5.7-5.9L44 13l-6.5 5.5c-2 2.3-2.2 6.5 0 9z"],   // a clawed paw: a creature of no kind recorded
    faction: ["x M9 8h30v33L24 33 9 41z","s M6 4h36v4H6z","s M24 12l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6-5.1-2.8-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z"],   // a banner
    sword: ["s M24 2l4 6v22h-8V8z","l1.2 M24 8v20","s M12 30h24v4H12z","s M22 34h4v8h-4z","s M24 40a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"],
    warlock: ["x M24 8a16 16 0 1 1 0 32 16 16 0 0 1 0-32z","s M24 3l2.5 6h-5zM24 45l-2.5-6h5zM3 24l6-2.5v5zM45 24l-6 2.5v-5zM9 9l6 2.5-3.5 3.5zM39 39l-6-2.5 3.5-3.5zM39 9l-2.5 6-3.5-3.5zM9 39l2.5-6 3.5 3.5z","s M24 14c5 4 7 7 7 10s-2 6-7 10c-5-4-7-7-7-10s2-6 7-10z"],   // a patron's eye
    hat: ["x M24 3l9 31H15z","s M6 36c5-4 11-5 18-5s13 1 18 5c-5 3-11 4-18 4S11 39 6 36z","s M24 13l1.5 3.2 3.5.5-2.5 2.4.6 3.5-3.1-1.7-3.1 1.7.6-3.5-2.5-2.4 3.5-.5z"],   // a wizard's hat
    crusader: ["x M24 4 40 9.5V23c0 10-6.6 17.4-16 21C14.6 40.4 8 33 8 23V9.5z","s M22 11h4v8h7v4h-7v13h-4V23h-7v-4h7z"],   // a shield and its cross
    // Creatures and gods of a known kind
    dragon: ["x M24 45c-4-3-9-8-9-15L6 26l3-8-5-8 11 3 4-9 5 7 5-7 4 9 11-3-5 8 3 8-9 4c0 7-5 12-9 15z","s M16 21l6 3-1 3.5-5-2zM32 21l-6 3 1 3.5 5-2z","l2 M21 37l1.5 1.5M27 37l-1.5 1.5"],
    bat: ["x M24 14l3-4 2.5 5C34 11 40 11 46 14c-3 2-4 5-4 9-3-1.5-6-1-8 1.5-2.5-1-5 0-6.5 2.5L24 37l-3.5-10c-1.5-2.5-4-3.5-6.5-2.5C12 22 9 21.5 6 23c0-4-1-7-4-9 6-3 12-3 16.5 1l2.5-5z","s M20.5 17l3 1.5-1 2.5-2.5-1.5zM27.5 17l-3 1.5 1 2.5 2.5-1.5z"],   // a vampire
    horse: ["x M24 5C13 5 7 13 7 22.5 7 31 10 38 13 43h7c-3-6-6-13-6-20 0-6 4-11 10-11s10 5 10 11c0 7-3 14-6 20h7c3-5 6-12 6-20.5C41 13 35 5 24 5z","s M10.5 19a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM37.5 19a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM12.5 30a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM35.5 30a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM16.5 9.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM31.5 9.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z","s M11.5 41h10v3h-10zM26.5 41h10v3h-10z"],   // a horseshoe
    hound: ["x M9 4l9 9h12l9-9 1 17-5 9-7 5-4 9-4-9-7-5-5-9z","s M9 4l9 9-8 7zM39 4l-9 9 8 7zM15.5 23l6 2.5-1 3-4.5-2zM32.5 23l-6 2.5 1 3 4.5-2zM20.5 35h7L24 40z"],
    spirit: ["x M25 3c1 7 11 11 11 23 0 9-5 17-13 19 2-3 1-5-1-6-5-1-10-5-10-13 0-6 3-9 5-13 1 2 2 3 3 5 3-4 6-9 5-15z","s M19 24a2.6 3.4 0 1 1 0 6.8 2.6 3.4 0 0 1 0-6.8zM29 24a2.6 3.4 0 1 1 0 6.8 2.6 3.4 0 0 1 0-6.8z"],   // a will-o'-the-wisp
    phoenix: ["x M24 20c-3-6-9-9-20-10 2 12 8 19 15 21l-4 13 9-6 9 6-4-13c7-2 13-9 15-21-11 1-17 4-20 10z","s M24 4c3 0 5 2 5 5l4 1.5-4 2c0 4-2 6-5 10-3-4-5-6-5-10 0-5 2-8.5 5-8.5zM24 26l3 7-3 6-3-6z","l1.8 M10 15c3 6 6 9 10 11M38 15c-3 6-6 9-10 11"],
    feather: ["x M40 4c2 14-4 27-19 31l-7-1c-3-15 8-27 26-30z","l2.6 M31 14C22 22 14 31 8 44","l1.8 M22 24l-2-7M22 24l9 1M17 30l-3-6M17 30l8 1.5"],
    hands: ["x M21 45V24l-3-8 1.5-9 2 7 1-11h3l1 11 2-7L30 16l-3 8v21z","x M8 45V33l-4-6 1-8 3 6V15h2.5l1.5 10 2.5-5L15 28l-2 6v11zM40 45V33l4-6-1-8-3 6V15h-2.5L36 25l-2.5-5L33 28l2 6v11z"],   // arms reaching up
    // How a battle ended, and how each one came out of it
    victory: ["x M7 36 4 14l11 8 9-14 9 14 11-8-3 22z","s M7 38h34v5H7z","s M24 22l3 5-3 5-3-5z","s M24 4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"],   // a crown
    defeat: ["x M24 4 40 9.5V23c0 10-6.6 17.4-16 21C14.6 40.4 8 33 8 23V9.5z","s M27 5l-6 12 7 6-6 12 2 9 1.5-9 6-12-7-6L31 7.5z"],   // a broken shield
    retreat: ["l4 M41 38V28a11 11 0 0 0-11-11H10","s M18 6v22L5 17z"],   // turning back
    survived: ["x M24 43C15 37 7 30 7 20.5 7 14.7 11.2 11 16 11c3.5 0 6.4 1.8 8 4.8 1.6-3 4.5-4.8 8-4.8 4.8 0 9 3.7 9 9.5C41 30 33 37 24 43z","l3.4 M15.5 25.5l6 6.5 11-13"],
    died: ["x M24 5c-10 0-16 7-16 15.5 0 6 3 10 7 12.5v7h18v-7c4-2.5 7-6.5 7-12.5C40 12 34 5 24 5z","s M17 18a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM31 18a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM24 27l2.5 5h-5z","l1.8 M20 40v-4M24 40v-4M28 40v-4"],   // a skull
    captured: ["x M9 21h30v23H9z","l3.6 M15 21v-5a9 9 0 0 1 18 0v5","s M24 28a3.5 3.5 0 0 1 2 6.4V39h-4v-4.6a3.5 3.5 0 0 1 2-6.4z"],   // a padlock
    escaped: ["s M15 21c-4 0-6-4-6-9s2-8 6-8 6 3 6 8-2 9-6 9zM10.5 24.5h9c0 4-1.5 6-4.5 6s-4.5-2-4.5-6zM33 33c-4 0-6-4-6-9s2-8 6-8 6 3 6 8-2 9-6 9zM28.5 36.5h9c0 4-1.5 6-4.5 6s-4.5-2-4.5-6z"],   // footprints
    unknown: ["x M24 4a20 20 0 1 1 0 40 20 20 0 0 1 0-40z","l3.6 M17.5 18.5a6.7 6.7 0 1 1 10 6c-2.5 1.6-3.5 2.8-3.5 5.5","s M24 33.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"],   // not recorded
    interrupted: ["x M6 44V21a18 18 0 0 1 36 0v23h-5V21a13 13 0 0 0-26 0v23z","l2.8 M17.5 12v26M24 9v29M30.5 12v26M12 21h24M12 31h24","s M15.5 37h4l-2 6zM22 37h4l-2 6zM28.5 37h4l-2 6z"],   // a gate that came down
    undecided: ["l3 M7 12h34","s M22.4 8h3.2v32h-3.2zM14 40h20v4H14zM24 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6z","l1.8 M10 12 4.5 27M10 12l5.5 15M38 12l-5.5 15M38 12l5.5 15","x M3 27h14c0 4.2-3 7-7 7s-7-2.8-7-7zM31 27h14c0 4.2-3 7-7 7s-7-2.8-7-7z"],   // level scales
    ambiguous: ["x M24 4 40 9.5V23c0 10-6.6 17.4-16 21C14.6 40.4 8 33 8 23V9.5z","s M24 4 40 9.5V23c0 10-6.6 17.4-16 21z"],   // a shield of two halves
    consequence: ["s M24 3c3.6 5.4 5.5 8.6 5.5 11.5a5.5 5.5 0 0 1-11 0C18.5 11.6 20.4 8.4 24 3z","x M24 26c5.5 0 9.5 2 9.5 4.6s-4 4.6-9.5 4.6-9.5-2-9.5-4.6S18.5 26 24 26z","l2.4 M16.5 21.5C9 22.8 4 26.3 4 31c0 6.6 9 12 20 12s20-5.4 20-12c0-4.7-5-8.2-12.5-9.5"],   // a drop and its rings
    reward: ["x M6 23h36v20H6z","x M6 23v-4C6 11.5 10.5 7 18 7h12c7.5 0 12 4.5 12 12v4z","l2 M14 9v34M34 9v34","s M5 21h38v4H5z","s M19.5 18h9v10a4.5 4.5 0 0 1-9 0z"],   // a chest
    // What a moment did to the story
    revelation: ["x M12 8h24v32H12z","s M9 4h30a3 3 0 0 1 0 6H9a3 3 0 0 1 0-6zM9 38h30a3 3 0 0 1 0 6H9a3 3 0 0 1 0-6z","l M18 17h12M18 24h12M18 31h7"],   // a scroll unrolled
    conflict: ["s M2 20h10v-8l11 12-11 12v-8H2zM46 20H36v-8L25 24l11 12v-8h10z","l2.6 M24 4v8M24 36v8M15.5 5.5l3 6M32.5 5.5l-3 6M15.5 42.5l3-6M32.5 42.5l-3-6"],   // two charges that meet
    decision: ["s M22 3h4v42h-4z","x M26 8h13l5.5 5.5L39 19H26z","x M22 22H9l-5.5 5.5L9 33h13z","s M15 42h18v4H15z"],   // a signpost
    turning: ["x M24 6.5a17.5 17.5 0 1 1 0 35 17.5 17.5 0 0 1 0-35z","l2.8 M24 3v16M24 29v16M5.8 13.5l13.8 8M28.4 26.5l13.8 8M42.2 13.5l-13.8 8M19.6 26.5l-13.8 8","s M24 18.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z"],   // a wheel
    join: ["x M18 8a8 8 0 1 1 0 16 8 8 0 0 1 0-16z","x M3 43c1.3-9 7-14 15-14s13.7 5 15 14z","s M35.5 6h4v6h6v4h-6v6h-4v-6h-6v-4h6z"],   // one more
    // Ties
    family: ["x M24 45V24","l3 M24 45V24M24 32c-6 0-9-3-9-8M24 28c6 0 9-3 9-8","s M24 4c5 3 7 7 7 10s-2 7-7 10c-5-3-7-7-7-10s2-7 7-10zM12 13c4 2 5 5 5 7s-1 4-4 6c-4-2-6-5-6-7s1-4 5-6zM36 9c4 2 5 5 5 7s-2 5-6 7c-3-2-4-4-4-6s1-6 5-8z"],   // a tree's branches
    bond: ["l3.6 M20 28 28 20","l3.6 M22 14l5-5a8 8 0 0 1 12 12l-5 5M26 34l-5 5A8 8 0 0 1 9 27l5-5"],   // two links
    pact: ["x M10 5h28v26H10z","s M24 24a9 9 0 1 1 0 18 9 9 0 0 1 0-18z","l M16 12h16M16 18h10","s M18 38l-2 8 5-2.5M30 38l2 8-5-2.5"],   // a sealed document
    protection: ["x M24 4 40 9.5V23c0 10-6.6 17.4-16 21C14.6 40.4 8 33 8 23V9.5z","s M24 13c5 4 7 7 7 11 0 5-3 8-7 10-4-2-7-5-7-10 0-4 2-7 7-11z"],   // a shield and what it keeps
  };
  // The emblem of a person: the one their record names (`emblem`), a party member's class, a creature's race — words of the
  // records in English, never a guess —, else their category's.
  const CLASS_EMBLEMS = [[/fighter/i, "sword"], [/barbarian/i, "axe"], [/paladin/i, "crusader"], [/warlock/i, "warlock"], [/wizard|sorcerer/i, "hat"], [/cleric/i, "temple"], [/artificer/i, "hammer"]];
  const RACE_EMBLEMS = [[/dragon/i, "dragon"], [/vampire/i, "bat"], [/horse/i, "horse"], [/\b(dog|hound|wolf)\b/i, "hound"], [/spirit|ghost/i, "spirit"]];
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const match = (table, words) => { let at = Infinity, key = null; table.forEach(([re, k]) => { const m = re.exec(words || ""); if (m && m.index < at) { at = m.index; key = k; } }); return key; };
  function personEmblem(p) {
    if (!p) return "person";
    if (has(EMBLEM_SHAPES, p.emblem)) return p.emblem;
    return (p.category === "party" ? match(CLASS_EMBLEMS, p.roleEn) : p.category === "creature" ? match(RACE_EMBLEMS, p.raceEn) : null)
      || (has(EMBLEM_SHAPES, p.category) ? p.category : "person");
  }
  // The emblem of a place: the one its record names, else its kind's.
  const PLACE_EMBLEMS = { continent: "continent", city: "city", district: "district", site: "site", region: "mountain", sea: "sea", plane: "portal" };
  const placeEmblem = p => p && has(EMBLEM_SHAPES, p.emblem) ? p.emblem : (p && PLACE_EMBLEMS[p.kindKey]) || "place";

  const SETS = { ICON: ICON_SHAPES, EVENT: EVENT_ICON_SHAPES, STATUS: STATUS_ICON_SHAPES, PLACE: PLACE_ICON_SHAPES, PERSON: PERSON_ICON_SHAPES };

  // concept → its drawing. Whatever the campaign holds is named here once, and only here; a control (search,
  // next, filter…) is no concept: ui.icon() finds it by its key in ICON_SHAPES.
  const at = (set, key) => Object.freeze({ set, key });
  const CONCEPTS = Object.freeze({
    // What there is an entry of, and where it is told
    now: at("ICON", "now"), chronicle: at("ICON", "chronicle"), map: at("ICON", "map"), calendar: at("ICON", "calendar"),
    session: at("ICON", "sessions"), event: at("ICON", "event"), quest: at("ICON", "quests"), character: at("ICON", "characters"),
    place: at("ICON", "places"), arc: at("ICON", "arcs"), combat: at("ICON", "battles"), relation: at("ICON", "graph"),
    commitment: at("STATUS", "pending"), deadline: at("ICON", "deadline"), played: at("ICON", "played"), side: at("ICON", "side"),
    lore: at("ICON", "lore"), recap: at("ICON", "recap"), favourite: at("ICON", "star"), recent: at("ICON", "recent"),
    // Kinds of event (combat, quest and event — of no kind in particular — are above)
    encounter: at("EVENT", "encounter"), conversation: at("EVENT", "conversation"), revelation: at("EVENT", "revelation"),
    vision: at("EVENT", "vision"), dream: at("EVENT", "dream"), decision: at("EVENT", "decision"), discovery: at("EVENT", "discovery"),
    travel: at("EVENT", "travel"), planar: at("EVENT", "planar"), rest: at("EVENT", "downtime"),
    // States, how a battle ended and how each one came out of it
    active: at("STATUS", "active"), done: at("STATUS", "done"), failed: at("STATUS", "failed"), late: at("STATUS", "late"), unknown: at("STATUS", "other"),
    victory: at("STATUS", "victory"), defeat: at("STATUS", "defeat"), retreat: at("STATUS", "retreat"), interrupted: at("STATUS", "interrupted"),
    undecided: at("STATUS", "undecided"), ambiguous: at("STATUS", "ambiguous"),
    survived: at("STATUS", "survived"), died: at("STATUS", "died"), captured: at("STATUS", "captured"), escaped: at("STATUS", "escaped"),
    // Kinds of place (one of no known kind is a place) and of people
    continent: at("PLACE", "continent"), region: at("PLACE", "region"), sea: at("PLACE", "sea"), city: at("PLACE", "city"),
    district: at("PLACE", "district"), site: at("PLACE", "site"), plane: at("PLACE", "plane"),
    person: at("PERSON", "person"), deity: at("PERSON", "deity"), creature: at("PERSON", "creature"), faction: at("PERSON", "faction"),
    // What a moment does to its arc (revelation and decision are above); a question left open
    conflict: at("ICON", "conflict"), turning: at("ICON", "turning"), open: at("ICON", "open"),
    note: at("ICON", "note"), objective: at("ICON", "objective"),
    // What a commitment can be about
    heart: at("ICON", "heart"), gem: at("ICON", "gem"), page: at("ICON", "page"), castle: at("ICON", "castle"), forge: at("ICON", "forge"), axe: at("ICON", "axe"),
  });

  // Where the drawing of `name` is: a concept first, then a control or a section by its key; null when there is none.
  function find(name) {
    if (Object.prototype.hasOwnProperty.call(CONCEPTS, name)) return CONCEPTS[name];
    return Object.prototype.hasOwnProperty.call(ICON_SHAPES, name) ? at("ICON", name) : null;
  }
  const shapeOf = name => { const c = find(name); return c ? SETS[c.set][c.key] : null; };

  return { ICON_SHAPES, EVENT_ICON_SHAPES, STATUS_ICON_SHAPES, PLACE_ICON_SHAPES, PERSON_ICON_SHAPES, SETS, CONCEPTS, find, shapeOf,
    EMBLEM_SHAPES, CLASS_EMBLEMS, RACE_EMBLEMS, PLACE_EMBLEMS, personEmblem, placeEmblem };
});
