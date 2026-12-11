/* Opening courses: every move comes with the idea behind it, opponent replies branch, and opponent mistakes come with the refutation. */

export interface ONode {
  san: string;
  /** user move: what to aim for, shown before the move (never names it) */
  idea?: string;
  /** user move: why it's played. opponent move: what it means. */
  why: string;
  /** opponent move that is a mistake: why */
  mistake?: string;
  /** relative frequency when the opponent picks a reply */
  w?: number;
  next?: ONode[];
}

export interface Structure {
  name: string;
  you: string[];
  them: string[];
  breaks: string;
}

export interface Opening {
  id: string;
  name: string;
  side: "white" | "black";
  eco: string;
  tagline: string;
  /** substrings matched against the player's opening names, to recommend courses */
  match: string[];
  structure: Structure;
  root: ONode[];
}

const u = (san: string, idea: string, why: string, ...next: ONode[]): ONode => ({ san, idea, why, next });
const o = (san: string, why: string, ...next: ONode[]): ONode => ({ san, why, w: 3, next });
const x = (san: string, mistake: string, ...next: ONode[]): ONode => ({ san, why: mistake, mistake, w: 1, next });

export const OPENINGS: Opening[] = [
  {
    id: "italian",
    name: "Italian Game",
    side: "white",
    eco: "C50",
    tagline: "Classical development aimed at f7. The perfect first opening.",
    match: ["Italian", "Giuoco", "Two Knights", "Fried Liver"],
    structure: {
      name: "The Italian centre: c3–d3–e4 vs e5",
      you: [
        "Castle, then Re1, h3 and the knight tour Nbd2–f1–g3 to eye f5.",
        "Prepare d3–d4 when your pieces are ready — the pawn on c3 supports it.",
        "Keep the c4-bishop on the a2–g8 diagonal (retreat to b3/a2 if attacked by ...Na5 or ...d5).",
      ],
      them: ["Break with ...d5 to free their position.", "Gain queenside space with ...a5–a4 and ...b5."],
      breaks: "Your break: d3–d4. Theirs: ...d5. Whoever achieves their break on good terms gets the better game.",
    },
    root: [
      u(
        "e4",
        "Claim the centre with a pawn and open lines for your queen and bishop.",
        "1.e4 grabs the centre and frees your f1-bishop and queen.",
        o(
          "e5",
          "Black mirrors you and claims a share of the centre.",
          u(
            "Nf3",
            "Develop with a threat — attack Black's centre pawn.",
            "2.Nf3 develops toward the centre and attacks e5. Knights before bishops.",
            o(
              "Nc6",
              "The natural reply: defends e5 while developing.",
              u(
                "Bc4",
                "Put your light-squared bishop on its most active diagonal, aiming at Black's weakest square.",
                "3.Bc4 eyes f7 — the one square only Black's king defends.",
                o(
                  "Bc5",
                  "Giuoco Piano: Black copies you and aims at your f2.",
                  u(
                    "c3",
                    "Prepare to build a big centre with your d-pawn.",
                    "4.c3 supports a later d2–d4 and gives your bishop a retreat on c2/b3.",
                    o(
                      "Nf6",
                      "Black counter-attacks your e4 pawn.",
                      u(
                        "d3",
                        "Protect e4 calmly — keep a solid, flexible centre.",
                        "5.d3 is the modern 'Giuoco Pianissimo': slow, solid, and full of ideas. Understanding beats memorisation here.",
                        o(
                          "d6",
                          "Solid: supports e5 and opens the c8-bishop.",
                          u("O-O", "Safety first: tuck your king away before the middlegame starts.", "6.O-O. Next: Re1, h3, Nbd2–f1–g3 and, at the right moment, d3–d4."),
                        ),
                        o("O-O", "Black castles too.", u("O-O", "Get your king safe as well.", "6.O-O. Both sides are ready for a long manoeuvring game — follow the structure plan below.")),
                      ),
                    ),
                  ),
                ),
                o(
                  "Nf6",
                  "Two Knights Defence: Black counter-attacks e4 instead of copying you.",
                  u(
                    "Ng5",
                    "f7 is already attacked once. Attack it a second time.",
                    "4.Ng5 — knight and bishop both hit f7.",
                    o(
                      "d5",
                      "The only good defence: block the bishop's line to f7.",
                      u(
                        "exd5",
                        "Remove the pawn that is attacking your bishop.",
                        "5.exd5 — you take a pawn and keep the pressure.",
                        o(
                          "Na5",
                          "The main line: Black kicks your bishop and gives a pawn for fast development.",
                          u(
                            "Bb5+",
                            "Keep your bishop active — move it with tempo.",
                            "6.Bb5+ gains time with check.",
                            o("c6", "Black blocks the check.", u("dxc6", "Grab the pawn that attacks your bishop.", "7.dxc6 bxc6 8.Be2 — you're a pawn up; Black has activity in return. Develop quickly and castle.")),
                          ),
                        ),
                        x(
                          "Nxd5",
                          "5...Nxd5?! recaptures, but now the d5 knight and f7 are both weak. Your knight on g5 and bishop are perfectly placed to exploit it.",
                          u(
                            "Nxf7",
                            "Sacrifice on the square you've been attacking — drag the king into the open.",
                            "6.Nxf7! — the Fried Liver Attack. After 6...Kxf7 the king is exposed and the d5 knight is pinned.",
                            o(
                              "Kxf7",
                              "Black takes the knight; the king is now in the open.",
                              u(
                                "Qf3+",
                                "Check the king and attack the d5 knight at the same time.",
                                "7.Qf3+ forces 7...Ke6 to keep the knight — a king on e6 in the opening is in big trouble.",
                                o("Ke6", "Forced, to defend the d5 knight.", u("Nc3", "Bring another attacker onto the pinned knight.", "8.Nc3 piles on d5. Follow with d4 and O-O: Black's king can't escape your army.")),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                x(
                  "Nd4",
                  "3...Nd4?! moves the knight twice and abandons e5 — it's a trap. If you grab 4.Nxe5? then 4...Qg5! hits your knight and g2, and Black's attack is crushing.",
                  u("Nxd4", "Don't take the bait on e5 — remove the annoying knight instead.", "4.Nxd4! exd4 5.c3 (or 5.O-O) — you're ahead in development and Black wasted time."),
                ),
              ),
            ),
            x(
              "f6",
              "2...f6? (the Damiano) defends e5 with a pawn, but opens the e8–h5 diagonal to Black's king and takes the best square from the g8-knight.",
              u(
                "Nxe5",
                "The pawn on f6 is a poor defender. Can a sacrifice expose Black's king?",
                "3.Nxe5! If Black takes back, the king gets hit along the open diagonal.",
                o(
                  "Qe7",
                  "Black's best: counter-attack your knight instead of taking it.",
                  u("Nf3", "You're a pawn up — retreat the knight to safety.", "4.Nf3 Qxe4+ 5.Be2 — you're a pawn ahead and far ahead in development."),
                ),
                x(
                  "fxe5",
                  "3...fxe5? opens the diagonal to the king completely.",
                  u(
                    "Qh5+",
                    "The e8–h5 diagonal is open. Give a check!",
                    "4.Qh5+ — the king can't hide.",
                    o("g6", "Blocks the check, but the queen now has a new target.", u("Qxe5+", "Check again — and look at the rook on h8.", "5.Qxe5+ forks the king and the h8 rook. After 5...Qe7 6.Qxh8 you're a rook up.")),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ],
  },
  {
    id: "london",
    name: "London System",
    side: "white",
    eco: "D02",
    tagline: "One setup against everything. Solid, easy to learn, hard to beat.",
    match: ["London"],
    structure: {
      name: "The London triangle: c3–d4–e3",
      you: [
        "Bishop on f4 (outside the chain), knights on f3 and d2, bishop on d3, castle short.",
        "Use e5 as an outpost for your knight, then attack the kingside (Qf3/h4/g4 ideas).",
        "Push e3–e4 when Black allows it to open lines for your pieces.",
      ],
      them: ["Pressure d4 with ...c5 and ...Nc6.", "Hit b2 with ...Qb6.", "Break with ...e5 if you let them."],
      breaks: "Your break: e3–e4. Theirs: ...c5 and ...e5. Never let Black play ...e5 for free.",
    },
    root: [
      u(
        "d4",
        "Take the centre with the pawn your queen already protects.",
        "1.d4 — a stable centre: the queen defends d4.",
        o(
          "d5",
          "Black meets you in the centre.",
          u(
            "Bf4",
            "Get your dark-squared bishop out BEFORE playing e3 and locking it in.",
            "2.Bf4 — the London's signature move.",
            o(
              "Nf6",
              "Natural development.",
              u(
                "e3",
                "Support d4 and open your other bishop.",
                "3.e3 builds the London triangle.",
                o(
                  "c5",
                  "The most testing plan: Black strikes at d4.",
                  u(
                    "c3",
                    "Reinforce d4 so you never have to give up the centre.",
                    "4.c3 — your centre is now rock solid.",
                    o(
                      "Nc6",
                      "Black adds pressure on d4.",
                      u(
                        "Nd2",
                        "Develop toward the centre and keep f3 for the other knight.",
                        "5.Nd2 — supports e4 later and keeps your structure hole-free.",
                        o("Qb6", "The classic try against the London: pressure on b2 and d4.", u("Qb3", "Offer a queen trade that improves your pawn structure.", "6.Qb3 — if Black trades, axb3 opens the a-file for your rook.")),
                        o("e6", "Solid development.", u("Ngf3", "Develop your last minor piece.", "6.Ngf3, then Bd3 and O-O: the full London setup.")),
                      ),
                    ),
                  ),
                ),
                o("e6", "Solid: Black opens the f8-bishop.", u("Nf3", "Develop toward the centre.", "4.Nf3. Next Bd3, Nbd2, c3 and O-O — then look for Ne5.")),
              ),
            ),
            x(
              "e5",
              "2...e5? gives away a pawn: your bishop and d-pawn already hit e5, and nothing defends it.",
              u("Bxe5", "Count attackers and defenders on e5.", "3.Bxe5 wins a clean pawn. Always count before your opponent does."),
            ),
          ),
        ),
        o(
          "Nf6",
          "Flexible: Black keeps their options open.",
          u(
            "Bf4",
            "Same plan as always: bishop out before e3.",
            "2.Bf4 works against almost anything — that's the London's strength.",
            o("g6", "Black aims for a King's Indian setup.", u("e3", "Build your triangle.", "3.e3, then Nf3, h3 (so ...Nh5 can't hit your bishop), Be2 and O-O.")),
            o("d5", "Transposes to the main line.", u("e3", "Build your triangle.", "3.e3 — the same setup: c3, Nd2, Ngf3, Bd3, O-O.")),
          ),
        ),
      ),
    ],
  },
  {
    id: "qg",
    name: "Queen's Gambit",
    side: "white",
    eco: "D06",
    tagline: "The classical way to fight for the centre. Played by every world champion.",
    match: ["Queen's Gambit", "Queens Gambit", "Slav"],
    structure: {
      name: "The Carlsbad structure (after cxd5 exd5)",
      you: ["Minority attack: push b4–b5 to leave Black with a weak pawn on c6.", "Pressure the half-open c-file with Rc1 and Qc2.", "Alternatively, prepare e3–e4 with f3 for a big centre."],
      them: ["Kingside play: ...Ne4, ...f5 and a pawn storm.", "Use the half-open e-file for their rooks."],
      breaks: "Your breaks: b4–b5 or e3–e4. Theirs: ...c5 and kingside pawn pushes.",
    },
    root: [
      u(
        "d4",
        "Take the centre with your queen's pawn.",
        "1.d4 — a stable centre pawn.",
        o(
          "d5",
          "Black meets you in the centre.",
          u(
            "c4",
            "Challenge Black's centre pawn from the side.",
            "2.c4 — the Queen's Gambit: you offer a wing pawn to deflect Black's centre pawn.",
            o(
              "e6",
              "Queen's Gambit Declined: Black keeps d5 with a pawn.",
              u(
                "Nc3",
                "Add pressure to d5.",
                "3.Nc3 — a second attacker on d5.",
                o(
                  "Nf6",
                  "Black adds a defender.",
                  u(
                    "Bg5",
                    "Pin the piece that defends d5.",
                    "4.Bg5 pins the f6-knight to the queen — indirect pressure on d5.",
                    o("Be7", "Black breaks the pin.", u("e3", "Open your f1-bishop and prepare to castle.", "5.e3, then Nf3, Rc1 and Bd3. After cxd5 exd5 you get the Carlsbad structure — see the plan below.")),
                  ),
                ),
              ),
            ),
            o(
              "dxc4",
              "Queen's Gambit Accepted: Black takes the pawn but gives up the centre.",
              u(
                "e3",
                "Prepare to win the pawn back with your bishop.",
                "3.e3 — the f1-bishop will recapture on c4 and you keep a big centre.",
                o("Nf6", "Development — Black won't hold on to the pawn.", u("Bxc4", "Take your pawn back.", "4.Bxc4 — material is level and you own the centre. Next Nf3, O-O and e3–e4.")),
                x(
                  "b5",
                  "3...b5? tries to keep the pawn, but weakens the a8–h1 diagonal and the queenside.",
                  u(
                    "a4",
                    "Undermine the pawn chain that protects c4.",
                    "4.a4! attacks b5 — the pawn chain starts to crumble.",
                    o(
                      "c6",
                      "Black defends b5 with another pawn.",
                      u(
                        "axb5",
                        "Break the chain.",
                        "5.axb5 cxb5 — the long diagonal is now wide open.",
                        o("cxb5", "Black recaptures.", u("Qf3", "The long diagonal is open. What's undefended at the end of it?", "6.Qf3! hits the rook on a8 — Black must give up material.")),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            o("c6", "Slav Defence: Black supports d5 without blocking the c8-bishop.", u("Nf3", "Develop your kingside knight.", "3.Nf3 — natural development. Plan: Nc3, e3 and a well-timed e4.")),
          ),
        ),
      ),
    ],
  },
  {
    id: "caro",
    name: "Caro-Kann Defence",
    side: "black",
    eco: "B12",
    tagline: "Rock-solid against 1.e4 — your bishop gets out before the pawn chain closes.",
    match: ["Caro-Kann", "Caro Kann"],
    structure: {
      name: "The Caro-Kann shell: c6–d5–e6",
      you: ["Develop the c8-bishop to f5/g4 BEFORE playing ...e6.", "Free your position with ...c5 (hitting d4) or ...e5.", "Use the half-open d-file after ...dxe4."],
      them: ["Use their extra space for a kingside attack (h4–h5 against a bishop on g6).", "Put a knight on e5."],
      breaks: "Your breaks: ...c5 and ...e5. In the Advance Variation, ...c5 hits the base of White's chain.",
    },
    root: [
      o(
        "e4",
        "White claims the centre.",
        u(
          "c6",
          "Prepare to challenge e4 with your d-pawn — but give it a pawn to lean on first.",
          "1...c6 prepares ...d5 with the c-pawn backing it up.",
          o(
            "d4",
            "White builds the ideal centre.",
            u(
              "d5",
              "Strike the centre now.",
              "2...d5 — e4 is attacked, the central tension begins.",
              o(
                "Nc3",
                "White defends e4 with a piece.",
                u(
                  "dxe4",
                  "Release the tension and remove White's centre pawn.",
                  "3...dxe4 4.Nxe4 — now your bishop can come out.",
                  o(
                    "Nxe4",
                    "White recaptures.",
                    u(
                      "Bf5",
                      "Develop the bishop that gets stuck in other defences — and hit the knight.",
                      "4...Bf5 — the whole point of the Caro-Kann: the bishop is outside the pawn chain.",
                      o("Ng3", "White kicks your bishop with tempo.", u("Bg6", "Keep the bishop on its diagonal.", "5...Bg6, then ...e6, ...Nd7 and ...Ngf6 — a solid fortress.")),
                    ),
                  ),
                ),
              ),
              o(
                "e5",
                "Advance Variation: White grabs space.",
                u(
                  "Bf5",
                  "Develop the light bishop before ...e6 locks it in.",
                  "3...Bf5 — bishop out first.",
                  o("Nf3", "White develops.", u("e6", "Now build your pawn structure.", "4...e6. Plan: ...c5 and ...Nc6 to hit d4 — the base of White's pawn chain.")),
                ),
              ),
              o("exd5", "Exchange Variation: symmetrical structure.", u("cxd5", "Recapture toward the centre.", "3...cxd5. Develop quickly: ...Nc6, ...Nf6, ...Bg4.")),
            ),
          ),
          x(
            "Bc4",
            "2.Bc4? puts the bishop on the diagonal you're about to block — ...d5 will hit it AND e4 at once.",
            u("d5", "One pawn move can attack two things. Gain time.", "2...d5! 3.exd5 cxd5 and the bishop must move again — you get the centre with tempo."),
          ),
        ),
      ),
    ],
  },
  {
    id: "najdorf",
    name: "Sicilian Najdorf",
    side: "black",
    eco: "B90",
    tagline: "The fighting answer to 1.e4. Imbalance, counterplay and winning chances.",
    match: ["Sicilian"],
    structure: {
      name: "Open Sicilian: two centre pawns vs one",
      you: ["Counter-attack on the queenside: the half-open c-file, ...b5–b4, ...Rc8.", "Aim for the central break ...d5 — when it works, you usually equalise or better.", "Keep the d6 pawn well protected; it's your structural weak spot."],
      them: ["Kingside pawn storm with f3, g4, h4 (English Attack) or f4–f5.", "Use the d5 outpost for a knight."],
      breaks: "Your breaks: ...d5 and ...b5. The race between your queenside and their kingside decides the game.",
    },
    root: [
      o(
        "e4",
        "White claims the centre.",
        u(
          "c5",
          "Fight for the d4 square from the side — choose an unbalanced game.",
          "1...c5 controls d4 and creates imbalance: exactly what you need to play for a win as Black.",
          o(
            "Nf3",
            "White prepares d4.",
            u(
              "d6",
              "Control e5 and open your c8-bishop.",
              "2...d6 prepares ...Nf6 without allowing e5.",
              o(
                "d4",
                "Open Sicilian: White opens the centre.",
                u(
                  "cxd4",
                  "Trade your wing pawn for White's centre pawn.",
                  "3...cxd4 — you'll have two centre pawns against one and the half-open c-file.",
                  o(
                    "Nxd4",
                    "White recaptures with the knight.",
                    u(
                      "Nf6",
                      "Develop with a threat against e4.",
                      "4...Nf6 attacks e4 and forces Nc3.",
                      o("Nc3", "White defends e4.", u("a6", "A useful prophylactic move: take b5 away from White's pieces and prepare queenside expansion.", "5...a6 — the Najdorf. Next ...e5 or ...e6, and ...b5.")),
                      x(
                        "Bd3",
                        "5.Bd3?! defends e4 passively — and blocks the queen's line to d4. The knight on d4 has lost its support.",
                        u("Nc6", "Attack the knight that has lost its queen support.", "5...Nc6! hits d4. After 6.Nxc6 bxc6 you get a strong centre and the open b-file."),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          o(
            "c3",
            "Alapin: White prepares d4 with a pawn.",
            u(
              "Nf6",
              "Attack e4 right away, before White completes the centre.",
              "2...Nf6 hits e4.",
              o("e5", "White gains space with tempo.", u("Nd5", "Find the knight a strong central square.", "3...Nd5 — a great post. Next ...d6 to challenge e5.")),
            ),
          ),
          o("Nc3", "Closed Sicilian / Grand Prix ideas.", u("Nc6", "Develop and keep control of d4.", "2...Nc6. Plan ...g6 and ...Bg7: your bishop rakes the long diagonal.")),
        ),
      ),
    ],
  },
  {
    id: "qgd",
    name: "Queen's Gambit Declined",
    side: "black",
    eco: "D30",
    tagline: "The classical fortress against 1.d4 — plus one of the oldest traps in chess.",
    match: ["Queen's Gambit Declined", "Queens Gambit Declined", "Queen's Pawn"],
    structure: {
      name: "The Carlsbad from Black's side",
      you: ["Kingside play: ...Ne4, ...f5 and pieces toward White's king.", "Use the half-open e-file for your rooks.", "Free your c8-bishop (via ...b6 and ...Bb7, or ...Bf5)."],
      them: ["The minority attack b4–b5 to create a weak pawn on c6.", "Pressure on the c-file."],
      breaks: "Your breaks: ...c5 and ...e5 (in the main QGD) or a kingside pawn advance in the Carlsbad.",
    },
    root: [
      o(
        "d4",
        "White takes the centre.",
        u(
          "d5",
          "Meet the centre with the centre.",
          "1...d5 stakes an equal claim to the middle.",
          o(
            "c4",
            "The Queen's Gambit.",
            u(
              "e6",
              "Support your centre pawn with another pawn — and open your dark-squared bishop.",
              "2...e6 — the Queen's Gambit Declined. d5 stays.",
              o(
                "Nc3",
                "More pressure on d5.",
                u(
                  "Nf6",
                  "Develop toward the centre, adding a defender to d5.",
                  "3...Nf6 — defend and develop at once.",
                  o(
                    "Bg5",
                    "White pins your knight.",
                    u(
                      "Nbd7",
                      "Develop your other knight to support f6 — it also sets a famous trap.",
                      "4...Nbd7 looks like it leaves d5 loose. It doesn't — this is the Elephant Trap.",
                      o("e3", "White plays solidly.", u("Be7", "Break the pin and prepare to castle.", "5...Be7, ...O-O and ...c6: the classical QGD fortress.")),
                      o(
                        "cxd5",
                        "White exchanges in the centre.",
                        u(
                          "exd5",
                          "Recapture with the pawn to keep a centre pawn.",
                          "5...exd5 — the Carlsbad structure. The e-file is yours.",
                          o("Nf3", "Normal development.", u("c6", "Secure d5 with a pawn.", "6...c6, then ...Be7 and ...O-O. Plan: kingside play with ...Ne4 and ...f5.")),
                          x(
                            "Nxd5",
                            "6.Nxd5?? grabs a pawn because the f6-knight looks pinned — but the pin is fake.",
                            u(
                              "Nxd5",
                              "The 'pinned' knight can move! What happens if White takes your queen?",
                              "6...Nxd5! — let White take the queen.",
                              o("Bxd8", "White takes your queen…", u("Bb4+", "Check! Your queen comes back with interest.", "7...Bb4+ 8.Qd2 Bxd2+ 9.Kxd2 Kxd8 — you're a whole piece up.")),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          o("Nf3", "Quiet development.", u("Nf6", "Develop symmetrically.", "2...Nf6 — the same QGD setup (...e6, ...Be7, ...O-O) works against almost everything.")),
          o("Bf4", "The London System.", u("c5", "Hit the London's centre before it's complete.", "2...c5! — the most testing reply: pressure on d4 and ...Qb6 against b2.")),
        ),
      ),
    ],
  },
];

/** All root-to-leaf lines of an opening, as SAN arrays. */
export function allLines(op: Opening): string[][] {
  const out: string[][] = [];
  const walk = (nodes: ONode[], path: string[]) => {
    for (const n of nodes) {
      const p = [...path, n.san];
      if (!n.next?.length) out.push(p);
      else walk(n.next, p);
    }
  };
  walk(op.root, []);
  return out;
}
