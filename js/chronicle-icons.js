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

  return { ICON_SHAPES, EVENT_ICON_SHAPES, STATUS_ICON_SHAPES, PLACE_ICON_SHAPES, PERSON_ICON_SHAPES, SETS, CONCEPTS, find, shapeOf };
});
