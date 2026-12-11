/* Middlegame and endgame lessons. Each one is a real position with a plan; the coach (engine) then guides every move. */

export type Goal = "plan" | "win" | "mate" | "promote" | "draw";

export interface Lesson {
  id: string;
  kind: "middlegame" | "endgame";
  title: string;
  tagline: string;
  side: "white" | "black";
  /** reach the start position by playing these moves from the initial position… */
  moves?: string;
  /** …or start from this FEN */
  fen?: string;
  goal: Goal;
  /** plan/draw/win: user moves to play. mate/promote: move limit. */
  length: number;
  /** what's going on in the position */
  brief: string;
  /** your plan — ideas, never exact moves */
  plan: string[];
  /** what the opponent wants */
  watch: string[];
  /** the takeaway shown at the end */
  lesson: string;
}

export const GOAL_TEXT: Record<Goal, (n: number) => string> = {
  plan: (n) => `Play ${n} good moves that follow the plan`,
  win: (n) => `Convert the attack into a winning position within ${n} moves`,
  mate: (n) => `Checkmate within ${n} moves`,
  promote: (n) => `Make a new queen within ${n} moves`,
  draw: (n) => `Hold the draw for ${n} moves`,
};

export const LESSONS: Lesson[] = [
  /* ---------------- middlegame ---------------- */
  {
    id: "minority",
    kind: "middlegame",
    title: "The minority attack",
    tagline: "Two pawns attack three — and leave Black with a weakness for life.",
    side: "white",
    moves: "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O Nf8",
    goal: "plan",
    length: 15,
    brief: "The Carlsbad structure. You have two queenside pawns (a2, b2) against Black's three (a7, b7, c6). That sounds bad — it is actually your plan.",
    plan: [
      "Put a rook on the b-file, then push the b-pawn up the board.",
      "When your pawn reaches b5 and takes on c6, Black is left with a weak pawn on c6 or d5 to attack for the rest of the game.",
      "Keep a piece eye on e5 and the e4-square; don't let Black's knights settle there for free.",
    ],
    watch: ["Black has more space on the kingside and will bring knights toward your king (…Ne4, …Ng6, …Qd6).", "If you ignore it, a kingside attack comes faster than your queenside plan."],
    lesson: "Pawn structure decides the plan: in the Carlsbad, the side with fewer queenside pawns attacks there to create a target.",
  },
  {
    id: "iqp",
    kind: "middlegame",
    title: "Playing with the isolated pawn",
    tagline: "Space, outposts and a kingside attack — before the endgame comes.",
    side: "white",
    moves: "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O O-O",
    goal: "plan",
    length: 15,
    brief: "Your d4 pawn has no neighbours. In an endgame it is a weakness; in the middlegame it gives you space, the e5 outpost and open lines toward Black's king.",
    plan: [
      "Play actively: rooks to the centre files, queen and bishop aimed at h7.",
      "A knight on e5 is a monster — it can't be chased by a pawn.",
      "Avoid trades that don't help you; every trade brings the endgame closer.",
      "When Black's pieces are stuck blockading, the d4–d5 break can blow the centre open.",
    ],
    watch: ["Black wants to trade pieces and plant a piece on d5, in front of your pawn.", "Then they will pile up on the d4 pawn with rooks and queen."],
    lesson: "With an isolated queen's pawn, play for activity and the attack. Without pieces, the pawn is just weak.",
  },
  {
    id: "opposite",
    kind: "middlegame",
    title: "Opposite-side castling race",
    tagline: "Yugoslav Attack: open the h-file before they open the c-file.",
    side: "white",
    moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3 Ne5",
    goal: "plan",
    length: 15,
    brief: "Kings on opposite wings means pawn storms: your pawns can attack without exposing your own king. Speed is everything.",
    plan: [
      "Throw the h-pawn forward to rip open the h-file.",
      "Trade off Black's g7 bishop — it's their king's best defender.",
      "Then your queen and rook mate on the h-file.",
      "Don't waste a single tempo on slow defence unless something is attacked.",
    ],
    watch: ["Black attacks down the c-file: …Nc4, …Rxc3 sacrifices and …b5–b4 or …a5–a4 toward your king."],
    lesson: "When kings are on opposite wings, count tempi: the side that opens lines first usually wins.",
  },
  {
    id: "greek",
    kind: "middlegame",
    title: "Attack the castled king",
    tagline: "No knight on f6 means h7 has lost its best defender.",
    side: "white",
    moves: "e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 Nf3 c5 dxc5 Bxc5 Bd3 O-O",
    goal: "plan",
    length: 12,
    brief: "Black castled, but the knight that guarded h7 was pushed back to d7. Your bishop, knight and queen are all close to the black king.",
    plan: [
      "Count attackers against defenders around h7.",
      "Forcing moves first: checks, captures, threats.",
      "Your knight and queen can join the attack in one move each — make sure the king can't escape before you commit.",
    ],
    watch: ["Black wants to kick your pieces with …f6 or …Nc6 and run the king to safety.", "If the attack stalls, your bishop on d3 is gone for nothing."],
    lesson: "Before a sacrifice on h7, check three things: can the knight reach g5, can the queen reach h5, and does Black have a defender like a knight on f6?",
  },
  {
    id: "london",
    kind: "middlegame",
    title: "London: the kingside squeeze",
    tagline: "Knight to e5, then queen and rook swing toward the king.",
    side: "white",
    moves: "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3 Nc6 Nbd2 b6",
    goal: "plan",
    length: 15,
    brief: "A typical London. Your pieces point at Black's king; Black's queenside play is slow.",
    plan: [
      "Occupy e5 with a knight — supported by pawns, it can't be removed cheaply.",
      "Bring the queen toward the kingside (f3, h3, h5 are good routes).",
      "Support e5 with the f-pawn if Black trades on it.",
      "Keep the c3–d4–e3 triangle intact: it makes your centre unbreakable.",
    ],
    watch: ["Black will try …c4 to gain queenside space, or …cxd4 to open the c-file.", "…Ne4 aims to trade your attacking pieces."],
    lesson: "Systems like the London win with understanding, not memory: outpost on e5, pieces toward the king, an unbreakable centre.",
  },
  {
    id: "kid",
    kind: "middlegame",
    title: "King's Indian pawn storm",
    tagline: "Lock the centre, then throw everything at the white king.",
    side: "black",
    moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7 Nd3 f5 Bd2 Nf6 f3",
    goal: "plan",
    length: 15,
    brief: "The centre is locked. White attacks on the queenside, you attack on the kingside — the pawn chain points to where each side should play.",
    plan: [
      "Gain space on the kingside with your f-pawn, then bring the g-pawn up to open lines.",
      "Your knights and rook belong on the kingside: …Ng6, a rook lift to the 6th rank.",
      "Every move spent defending the queenside slows your attack down.",
    ],
    watch: ["White wants c4–c5 to open the c-file and invade on c7.", "A knight on b5 or d5 hitting c7 is their key idea."],
    lesson: "Attack where your pawn chain points. In the King's Indian, Black's chain (d6–e5) points to the kingside.",
  },
  {
    id: "french",
    kind: "middlegame",
    title: "Hit the base of the chain",
    tagline: "French Advance: everything Black does pressures d4.",
    side: "black",
    moves: "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3",
    goal: "plan",
    length: 15,
    brief: "White's pawn chain d4–e5 gives them space. Like every chain, it is weakest at its base: d4.",
    plan: [
      "Pile up on d4: queen, knights and the c-pawn all hit it.",
      "A knight on f5 attacks d4 and is hard to kick out.",
      "Later, the f-pawn break hits the head of the chain (e5).",
      "Your light-squared bishop is your problem piece — find it a job or trade it.",
    ],
    watch: ["White wants to keep d4 defended and attack your kingside using the space from e5.", "Bd3 and a later Bxh7 sacrifice is a typical threat once you castle."],
    lesson: "Attack a pawn chain at its base. Then strike the head with a pawn break.",
  },
  {
    id: "najdorf-b5",
    kind: "middlegame",
    title: "Najdorf counterattack",
    tagline: "English Attack: your queenside storm vs theirs on the kingside.",
    side: "black",
    moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7 g4",
    goal: "plan",
    length: 15,
    brief: "White castled long and is storming your king with g4–g5. Defending passively loses. Counter-attack.",
    plan: [
      "Your b-pawn is your battering ram: push it to kick the c3 knight and open lines.",
      "Line up on the c-file; a rook sacrifice on c3 is often part of the attack.",
      "If White plays carelessly, the …d5 break frees your whole position.",
    ],
    watch: ["White wants g5 to kick your f6 knight, then Nd5 to own the d5-square.", "h4–h5–g6 to open lines at your king."],
    lesson: "Against a pawn storm, the best defence is a faster attack — opposite-side castling is a race.",
  },

  /* ---------------- endgame ---------------- */
  {
    id: "kq",
    kind: "endgame",
    title: "Mate with king and queen",
    tagline: "Box the king in with the queen, then walk your king over.",
    side: "white",
    fen: "8/8/8/4k3/8/8/8/4K2Q w - - 0 1",
    goal: "mate",
    length: 15,
    brief: "The simplest mate — and the one most often botched with a stalemate.",
    plan: [
      "Use the queen like a fence: a knight's move away from their king shrinks its box without giving check.",
      "Push the box to the edge of the board.",
      "Then bring your king close — the queen can't mate alone.",
      "Every move, check: does their king have a legal move? If not, and it's not check, it's stalemate.",
    ],
    watch: ["Your opponent hopes for stalemate: a king with no moves that isn't in check."],
    lesson: "Shrink the box, then bring the king. And before every quiet queen move near the edge, look for stalemate.",
  },
  {
    id: "kr",
    kind: "endgame",
    title: "Mate with king and rook",
    tagline: "The rook cuts, the king takes the opposition.",
    side: "white",
    fen: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
    goal: "mate",
    length: 30,
    brief: "The rook can't mate alone. You need both pieces working together.",
    plan: [
      "Use the rook to cut the king off along a rank or file.",
      "Bring your king up so it faces their king with one square between (the opposition).",
      "When the kings face each other, a rook check pushes their king back one line.",
      "If the rook is attacked, move it far away along the same line.",
    ],
    watch: ["They try to attack your rook with the king.", "Stalemate is their only hope."],
    lesson: "Rook mates use the opposition: kings face each other, the rook checks, the box shrinks.",
  },
  {
    id: "kp",
    kind: "endgame",
    title: "King and pawn: the opposition",
    tagline: "The king leads, the pawn follows.",
    side: "white",
    fen: "8/8/8/4k3/8/8/4PK2/8 w - - 0 1",
    goal: "promote",
    length: 20,
    brief: "One pawn up. Whether it wins depends on the kings, not the pawn.",
    plan: [
      "Your king must go in front of the pawn, not behind it.",
      "Take the opposition: kings face each other with one square between, and they must move.",
      "Push the pawn only when your king already controls the squares in front of it.",
      "A spare pawn move can win the opposition back.",
    ],
    watch: ["Their king wants to stand in front of your pawn and keep the opposition. If it gets there, it's a draw."],
    lesson: "In king-and-pawn endgames: king in front, take the opposition, and keep a spare pawn tempo.",
  },
  {
    id: "breakthrough",
    kind: "endgame",
    title: "The pawn breakthrough",
    tagline: "Three against three, kings far away — one pawn will queen.",
    side: "white",
    fen: "8/ppp3k1/8/PPP5/8/8/8/6K1 w - - 0 1",
    goal: "promote",
    length: 6,
    brief: "Both kings are too far away. Whoever creates a passed pawn first wins.",
    plan: [
      "A sacrifice in the middle can force a passed pawn on the side.",
      "Count: after the captures, can their king catch your pawn?",
      "Forcing moves only — every tempo counts.",
    ],
    watch: ["If you push the wrong pawn, Black blocks everything and their king walks over."],
    lesson: "When kings are far away, pawn sacrifices that create a passed pawn decide the game. Calculate it to the end.",
  },
  {
    id: "outside",
    kind: "endgame",
    title: "The outside passed pawn",
    tagline: "Lure their king away, then eat the pawns it left behind.",
    side: "white",
    fen: "8/5p2/2k3p1/7p/P6P/6P1/5PK1/8 w - - 0 1",
    goal: "promote",
    length: 30,
    brief: "Your a-pawn is far from everything. Black's king must go and stop it — and then your king feasts on the kingside.",
    plan: [
      "Push the far-away passed pawn so their king must chase it.",
      "Meanwhile, march your king to the pawns their king abandoned.",
      "Win those pawns and queen on the other side.",
    ],
    watch: ["Black's king will try to stop your a-pawn and then race back."],
    lesson: "An outside passed pawn is a decoy: their king can't stop it and defend the rest at the same time.",
  },
  {
    id: "lucena",
    kind: "endgame",
    title: "Lucena: building a bridge",
    tagline: "The most important winning technique in rook endgames.",
    side: "white",
    fen: "1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1",
    goal: "promote",
    length: 15,
    brief: "Your pawn is on the 7th, your king is in front of it, and their king is cut off. But the king can't get out from in front of the pawn without being checked forever.",
    plan: [
      "First push their king one more file away with a rook check.",
      "Bring your rook to the 4th rank — that's the bridge.",
      "Walk your king out; when the checks come, block with the rook.",
    ],
    watch: ["Black will check your king from behind and along the side, hoping you run out of shelter."],
    lesson: "Lucena: cut off the king, rook to the 4th rank, walk out and block the checks — 'build a bridge'.",
  },
  {
    id: "philidor",
    kind: "endgame",
    title: "Philidor: holding the draw",
    tagline: "A pawn down in a rook endgame — and safe, if you know how.",
    side: "black",
    fen: "4k3/R7/7r/4PK2/8/8/8/8 b - - 0 1",
    goal: "draw",
    length: 12,
    brief: "White is a pawn up but your king is in front of the pawn. The Philidor position: the most important draw in chess.",
    plan: [
      "Keep your rook on your 3rd rank (the 6th) so White's king can't come forward.",
      "Only when the pawn steps onto that rank, drop the rook all the way back and check from behind.",
      "Keep your king on the pawn's queening square.",
    ],
    watch: ["White wants to bring the king to the 6th rank in front of your king; then mate threats on the back rank win."],
    lesson: "Philidor: rook on the 3rd rank until the pawn advances, then check from behind. Passive defence on the back rank loses.",
  },
];
