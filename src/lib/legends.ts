/* The legends and their immortal games. Accuracy figures come from Stockfish (see legendStats.json). */
import type { Game } from "./types";
import STATS from "./legendStats.json";

export interface Legend {
  id: string;
  name: string;
  years: string;
  country: string;
  crown: string;
  style: string;
  /** what you learn from them */
  lesson: string;
}

export interface LegendGame {
  id: string;
  legend: string;
  title: string;
  white: string;
  black: string;
  event: string;
  year: number;
  result: "1-0" | "0-1" | "1/2-1/2";
  termination: string;
  opening: string;
  pgn: string;
  story: string;
}

export const LEGENDS: Legend[] = [
  { id: "morphy", name: "Paul Morphy", years: "1837–1884", country: "USA", crown: "Unofficial world's best, 1858", style: "Lightning development, open lines, then a sudden kill.", lesson: "Develop every piece before you attack — and open the position when you're ahead in development." },
  { id: "anderssen", name: "Adolf Anderssen", years: "1818–1879", country: "Germany", crown: "World's leading player, 1851", style: "Romantic sacrifices: give everything, mate the king.", lesson: "Material only matters if the king survives." },
  { id: "steinitz", name: "Wilhelm Steinitz", years: "1836–1900", country: "Austria / USA", crown: "1st World Champion, 1886–94", style: "The father of positional chess — and still a ferocious attacker.", lesson: "Accumulate small advantages; the attack comes when the position is ready." },
  { id: "lasker", name: "Emanuel Lasker", years: "1868–1941", country: "Germany", crown: "World Champion, 1894–1921", style: "Practical, psychological, impossible to beat.", lesson: "Play the move that is hardest for your opponent, not just the 'best' one." },
  { id: "reti", name: "Richard Réti", years: "1889–1929", country: "Czechoslovakia", crown: "Hypermodern pioneer", style: "Control the centre from a distance.", lesson: "An opponent who grabs material in the opening often pays with their king." },
  { id: "botvinnik", name: "Mikhail Botvinnik", years: "1911–1995", country: "USSR", crown: "World Champion, 1948–57, 58–60, 61–63", style: "Scientific preparation and iron logic.", lesson: "Build the position first — the combination is the reward." },
  { id: "tal", name: "Mikhail Tal", years: "1936–1992", country: "Latvia / USSR", crown: "World Champion, 1960–61", style: "The Magician from Riga: sacrifices that defy calculation.", lesson: "Initiative is worth material. Make your opponent solve problems at the board." },
  { id: "fischer", name: "Bobby Fischer", years: "1943–2008", country: "USA", crown: "World Champion, 1972–75", style: "Crystal-clear, relentless, perfect technique.", lesson: "Clarity wins: active pieces, no weaknesses, then convert." },
  { id: "kasparov", name: "Garry Kasparov", years: "b. 1963", country: "Russia", crown: "World Champion, 1985–2000", style: "Dynamic energy and the deepest preparation ever seen.", lesson: "Dynamic factors — activity, initiative, king safety — beat static ones." },
  { id: "carlsen", name: "Magnus Carlsen", years: "b. 1990", country: "Norway", crown: "World Champion, 2013–23", style: "Universal: squeezes water from stone, attacks when it's right.", lesson: "Keep making good moves — pressure eventually breaks anyone." },
];

export const LEGEND_GAMES: LegendGame[] = [
  {
    id: "opera",
    legend: "morphy",
    title: "The Opera Game",
    white: "Paul Morphy",
    black: "Duke Karl & Count Isouard",
    event: "Paris Opera",
    year: 1858,
    result: "1-0",
    termination: "checkmate",
    opening: "Philidor Defence",
    pgn: "1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#",
    story: "Played in a box at the Paris opera against two aristocrats. Morphy develops every piece with tempo, sacrifices to keep the king in the centre and finishes with a queen sacrifice and mate.",
  },
  {
    id: "immortal",
    legend: "anderssen",
    title: "The Immortal Game",
    white: "Adolf Anderssen",
    black: "Lionel Kieseritzky",
    event: "London",
    year: 1851,
    result: "1-0",
    termination: "checkmate",
    opening: "King's Gambit: Bishop's Gambit",
    pgn: "1.e4 e5 2.f4 exf4 3.Bc4 Qh4+ 4.Kf1 b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6 10.g4 Nf6 11.Rg1 cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3 Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2 18.Bd6 Bxg1 19.e5 Qxa1+ 20.Ke2 Na6 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7#",
    story: "Anderssen gives a bishop, both rooks and finally his queen — and mates with three minor pieces. The most famous game ever played.",
  },
  {
    id: "evergreen",
    legend: "anderssen",
    title: "The Evergreen Game",
    white: "Adolf Anderssen",
    black: "Jean Dufresne",
    event: "Berlin",
    year: 1852,
    result: "1-0",
    termination: "checkmate",
    opening: "Evans Gambit",
    pgn: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d3 8.Qb3 Qf6 9.e5 Qg6 10.Re1 Nge7 11.Ba3 b5 12.Qxb5 Rb8 13.Qa4 Bb6 14.Nbd2 Bb7 15.Ne4 Qf5 16.Bxd3 Qh5 17.Nf6+ gxf6 18.exf6 Rg8 19.Rad1 Qxf3 20.Rxe7+ Nxe7 21.Qxd7+ Kxd7 22.Bf5+ Ke8 23.Bd7+ Kf8 24.Bxe7#",
    story: "A queen sacrifice on d7 followed by a double check — a combination that has stayed 'evergreen' for over 170 years.",
  },
  {
    id: "steinitz-bardeleben",
    legend: "steinitz",
    title: "The Unmovable King",
    white: "Wilhelm Steinitz",
    black: "Curt von Bardeleben",
    event: "Hastings",
    year: 1895,
    result: "1-0",
    termination: "resignation",
    opening: "Giuoco Piano",
    pgn: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Nc3 d5 8.exd5 Nxd5 9.O-O Be6 10.Bg5 Be7 11.Bxd5 Bxd5 12.Nxd5 Qxd5 13.Bxe7 Nxe7 14.Re1 f6 15.Qe2 Qd7 16.Rac1 c6 17.d5 cxd5 18.Nd4 Kf7 19.Ne6 Rhc8 20.Qg4 g6 21.Ng5+ Ke8 22.Rxe7+ Kf8 23.Rf7+ Kg8 24.Rg7+ Kh8 25.Rxh7+",
    story: "Steinitz's rook keeps checking on the 7th rank and can't be taken — every capture leads to mate. Von Bardeleben left the hall rather than resign.",
  },
  {
    id: "lasker-bauer",
    legend: "lasker",
    title: "The Double Bishop Sacrifice",
    white: "Emanuel Lasker",
    black: "Johann Bauer",
    event: "Amsterdam",
    year: 1889,
    result: "1-0",
    termination: "resignation",
    opening: "Bird's Opening",
    pgn: "1.f4 d5 2.e3 Nf6 3.b3 e6 4.Bb2 Be7 5.Bd3 b6 6.Nc3 Bb7 7.Nf3 Nbd7 8.O-O O-O 9.Ne2 c5 10.Ng3 Qc7 11.Ne5 Nxe5 12.Bxe5 Qc6 13.Qe2 a6 14.Nh5 Nxh5 15.Bxh7+ Kxh7 16.Qxh5+ Kg8 17.Bxg7 Kxg7 18.Qg4+ Kh7 19.Rf3 e5 20.Rh3+ Qh6 21.Rxh6+ Kxh6 22.Qd7 Bf6 23.Qxb7 Kg7 24.Rf1 Rab8 25.Qd7 Rfd8 26.Qg4+ Kf8 27.fxe5 Bg7 28.e6 Rb7 29.Qg6 f6 30.Rxf6+ Bxf6 31.Qxf6+ Ke8 32.Qh8+ Ke7 33.Qg7+ Kxe6 34.Qxb7 Rd6 35.Qxa6 d4 36.exd4 cxd4 37.h4 d3 38.Qxd3",
    story: "The original double bishop sacrifice: Bxh7+ and Bxg7 strip the king bare, the rook swings in, and the queen collects everything.",
  },
  {
    id: "reti-tartakower",
    legend: "reti",
    title: "Queen Sacrifice in Eleven",
    white: "Richard Réti",
    black: "Savielly Tartakower",
    event: "Vienna",
    year: 1910,
    result: "1-0",
    termination: "checkmate",
    opening: "Caro-Kann Defence",
    pgn: "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Qd3 e5 6.dxe5 Qa5+ 7.Bd2 Qxe5 8.O-O-O Nxe4 9.Qd8+ Kxd8 10.Bg5+ Kc7 11.Bd8#",
    story: "Tartakower grabs a pawn and a knight; Réti answers with a queen sacrifice and a double check. Mate in eleven moves.",
  },
  {
    id: "botvinnik-capablanca",
    legend: "botvinnik",
    title: "AVRO Masterpiece",
    white: "Mikhail Botvinnik",
    black: "José Raúl Capablanca",
    event: "AVRO, Netherlands",
    year: 1938,
    result: "1-0",
    termination: "resignation",
    opening: "Nimzo-Indian Defence",
    pgn: "1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.e3 d5 5.a3 Bxc3+ 6.bxc3 c5 7.cxd5 exd5 8.Bd3 O-O 9.Ne2 b6 10.O-O Ba6 11.Bxa6 Nxa6 12.Bb2 Qd7 13.a4 Rfe8 14.Qd3 c4 15.Qc2 Nb8 16.Rae1 Nc6 17.Ng3 Na5 18.f3 Nb3 19.e4 Qxa4 20.e5 Nd7 21.Qf2 g6 22.f4 f5 23.exf6 Nxf6 24.f5 Rxe1 25.Rxe1 Re8 26.Re6 Rxe6 27.fxe6 Kg7 28.Qf4 Qe8 29.Qe5 Qe7 30.Ba3 Qxa3 31.Nh5+ gxh5 32.Qg5+ Kf8 33.Qxf6+ Kg8 34.e7 Qc1+ 35.Kf2 Qc2+ 36.Kg3 Qd3+ 37.Kh4 Qe4+ 38.Kxh5 Qe2+ 39.Kh4 Qe4+ 40.g4 Qe1+ 41.Kh5",
    story: "A future world champion beats a former one: a slow central build-up, then Ba3!! and Nh5+ crash through. Botvinnik's king walks to h5 to escape the checks.",
  },
  {
    id: "tal-smyslov",
    legend: "tal",
    title: "Magic against a Champion",
    white: "Mikhail Tal",
    black: "Vasily Smyslov",
    event: "Candidates, Bled",
    year: 1959,
    result: "1-0",
    termination: "resignation",
    opening: "Caro-Kann Defence",
    pgn: "1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Nd7 5.d4 dxe4 6.Nxe4 exd4 7.Qxd4 Ngf6 8.Bg5 Be7 9.O-O-O O-O 10.Nd6 Qa5 11.Bc4 b5 12.Bd2 Qa6 13.Nf5 Bd8 14.Qh4 bxc4 15.Qg5 Nh5 16.Nh6+ Kh8 17.Qxh5 Qxa2 18.Bc3 Nf6 19.Qxf7 Qa1+ 20.Kd2 Rxf7 21.Nxf7+ Kg8 22.Rxa1 Kxf7 23.Ne5+ Ke6 24.Nxc6 Ne4+ 25.Ke3 Bb6+ 26.Bd4",
    story: "Tal leaves his bishop hanging, sends his knights deep into Black's camp and gives his queen — against a former world champion.",
  },
  {
    id: "tal-larsen",
    legend: "tal",
    title: "The Knight on d5",
    white: "Mikhail Tal",
    black: "Bent Larsen",
    event: "Candidates match, Bled",
    year: 1965,
    result: "1-0",
    termination: "resignation",
    opening: "Sicilian Defence: Scheveningen",
    pgn: "1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 e6 5.Nc3 d6 6.Be3 Nf6 7.f4 Be7 8.Qf3 O-O 9.O-O-O Qc7 10.Ndb5 Qb8 11.g4 a6 12.Nd4 Nxd4 13.Bxd4 b5 14.g5 Nd7 15.Bd3 b4 16.Nd5 exd5 17.exd5 f5 18.Rde1 Rf7 19.h4 Bb7 20.Bxf5 Rxf5 21.Rxe7 Ne5 22.Qe4 Qf8 23.fxe5 Rf4 24.Qe3 Rf3 25.Qe2 Qxe7 26.Qxf3 dxe5 27.Re1 Rd8 28.Rxe5 Qd6 29.Qf4 Rf8 30.Qe4 b3 31.axb3 Rf1+ 32.Kd2 Qb4+ 33.c3 Qd6 34.Bc5 Qxc5 35.Re8+ Rf8 36.Qe6+ Kh8 37.Qf7",
    story: "The decisive game of a Candidates match: 16.Nd5!? — a sacrifice even Tal admitted he couldn't fully calculate. Larsen never recovered.",
  },
  {
    id: "byrne-fischer",
    legend: "fischer",
    title: "The Game of the Century",
    white: "Donald Byrne",
    black: "Bobby Fischer",
    event: "Rosenwald Memorial, New York",
    year: 1956,
    result: "0-1",
    termination: "checkmate",
    opening: "Grünfeld Defence",
    pgn: "1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.d4 O-O 5.Bf4 d5 6.Qb3 dxc4 7.Qxc4 c6 8.e4 Nbd7 9.Rd1 Nb6 10.Qc5 Bg4 11.Bg5 Na4 12.Qa3 Nxc3 13.bxc3 Nxe4 14.Bxe7 Qb6 15.Bc4 Nxc3 16.Bc5 Rfe8+ 17.Kf1 Be6 18.Bxb6 Bxc4+ 19.Kg1 Ne2+ 20.Kf1 Nxd4+ 21.Kg1 Ne2+ 22.Kf1 Nc3+ 23.Kg1 axb6 24.Qb4 Ra4 25.Qxb6 Nxd1 26.h3 Rxa2 27.Kh2 Nxf2 28.Re1 Rxe1 29.Qd8+ Bf8 30.Nxe1 Bd5 31.Nf3 Ne4 32.Qb8 b5 33.h4 h5 34.Ne5 Kg7 35.Kg1 Bc5+ 36.Kf1 Ng3+ 37.Ke1 Bb4+ 38.Kd1 Bb3+ 39.Kc1 Ne2+ 40.Kb1 Nc3+ 41.Kc1 Rc2#",
    story: "Fischer, aged 13, gives up his queen with 17...Be6!! and his minor pieces swarm the white king in a windmill of checks.",
  },
  {
    id: "fischer-spassky-6",
    legend: "fischer",
    title: "World Championship, Game 6",
    white: "Bobby Fischer",
    black: "Boris Spassky",
    event: "World Championship, Reykjavík",
    year: 1972,
    result: "1-0",
    termination: "resignation",
    opening: "Queen's Gambit Declined: Tartakower",
    pgn: "1.c4 e6 2.Nf3 d5 3.d4 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8 14.Bb5 a6 15.dxc5 bxc5 16.O-O Ra7 17.Be2 Nd7 18.Nd4 Qf8 19.Nxe6 fxe6 20.e4 d4 21.f4 Qe7 22.e5 Rb8 23.Bc4 Kh8 24.Qh3 Nf8 25.b3 a5 26.f5 exf5 27.Rxf5 Nh7 28.Rcf1 Qd8 29.Qg3 Re7 30.h4 Rbb7 31.e6 Rbc7 32.Qe5 Qe8 33.a4 Qd8 34.R1f2 Qe8 35.R2f3 Qd8 36.Bd3 Qe8 37.Qe4 Nf6 38.Rxf6 gxf6 39.Rxf6 Kg8 40.Bc4 Kh8 41.Qf4",
    story: "Fischer opens with 1.c4 for almost the first time in his life and plays a positional masterpiece. Spassky himself applauded at the end.",
  },
  {
    id: "kasparov-topalov",
    legend: "kasparov",
    title: "Kasparov's Immortal",
    white: "Garry Kasparov",
    black: "Veselin Topalov",
    event: "Hoogovens, Wijk aan Zee",
    year: 1999,
    result: "1-0",
    termination: "resignation",
    opening: "Pirc Defence",
    pgn: "1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 c6 6.f3 b5 7.Nge2 Nbd7 8.Bh6 Bxh6 9.Qxh6 Bb7 10.a3 e5 11.O-O-O Qe7 12.Kb1 a6 13.Nc1 O-O-O 14.Nb3 exd4 15.Rxd4 c5 16.Rd1 Nb6 17.g3 Kb8 18.Na5 Ba8 19.Bh3 d5 20.Qf4+ Ka7 21.Rhe1 d4 22.Nd5 Nbxd5 23.exd5 Qd6 24.Rxd4 cxd4 25.Re7+ Kb6 26.Qxd4+ Kxa5 27.b4+ Ka4 28.Qc3 Qxd5 29.Ra7 Bb7 30.Rxb7 Qc4 31.Qxf6 Kxa3 32.Qxa6+ Kxb4 33.c3+ Kxc3 34.Qa1+ Kd2 35.Qb2+ Kd1 36.Bf1 Rd2 37.Rd7 Rxd7 38.Bxc4 bxc4 39.Qxh8 Rd3 40.Qa8 c3 41.Qa4+ Ke1 42.f4 f5 43.Kc1 Rd2 44.Qa7",
    story: "24.Rxd4!! starts a king hunt across the whole board: Topalov's king is chased from a7 all the way to e1.",
  },
  {
    id: "karpov-kasparov-16",
    legend: "kasparov",
    title: "The Octopus Knight",
    white: "Anatoly Karpov",
    black: "Garry Kasparov",
    event: "World Championship, Moscow",
    year: 1985,
    result: "0-1",
    termination: "resignation",
    opening: "Sicilian Defence: Taimanov",
    pgn: "1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nc6 5.Nb5 d6 6.c4 Nf6 7.N1c3 a6 8.Na3 d5 9.cxd5 exd5 10.exd5 Nb4 11.Be2 Bc5 12.O-O O-O 13.Bf3 Bf5 14.Bg5 Re8 15.Qd2 b5 16.Rad1 Nd3 17.Nab1 h6 18.Bh4 b4 19.Na4 Bd6 20.Bg3 Rc8 21.b3 g5 22.Bxd6 Qxd6 23.g3 Nd7 24.Bg2 Qf6 25.a3 a5 26.axb4 axb4 27.Qa2 Bg6 28.d6 g4 29.Qd2 Kg7 30.f3 Qxd6 31.fxg4 Qd4+ 32.Kh1 Nf6 33.Rf4 Ne4 34.Qxd3 Nf2+ 35.Rxf2 Bxd3 36.Rfd2 Qe3 37.Rxd3 Rc1 38.Nb2 Qf2 39.Nd2 Rxd1+ 40.Nxd1 Re1+",
    story: "Kasparov sacrifices a pawn to plant a knight on d3, where it paralyses Karpov's whole army. The game that turned the 1985 match.",
  },
  {
    id: "carlsen-ernst",
    legend: "carlsen",
    title: "The 13-Year-Old Prodigy",
    white: "Magnus Carlsen",
    black: "Sipke Ernst",
    event: "Corus C, Wijk aan Zee",
    year: 2004,
    result: "1-0",
    termination: "checkmate",
    opening: "Caro-Kann Defence: Classical",
    pgn: "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 11.Bf4 Ngf6 12.O-O-O Be7 13.Ne4 Qa5 14.Kb1 O-O 15.Nxf6+ Nxf6 16.Ne5 Rad8 17.Qe2 c5 18.Ng6 fxg6 19.Qxe6+ Kh8 20.hxg6 Ng8 21.Bxh6 gxh6 22.Rxh6+ Nxh6 23.Qxe7 Nf7 24.gxf7 Kg7 25.Rd3 Rd6 26.Rg3+ Rg6 27.Qe5+ Kxf7 28.Qf5+ Rf6 29.Qd7#",
    story: "A 13-year-old Carlsen sacrifices a knight, a bishop and a rook to mate a grandmaster. The world noticed.",
  },
];

type Stat = { acc: number; oppAcc: number; brilliant: number; plies: number };
const stats = STATS as Record<string, Stat>;
export const gameStat = (id: string): Stat | undefined => stats[id];

export const legendOf = (id: string) => LEGENDS.find((l) => l.id === id)!;

export function legendSide(g: LegendGame): "white" | "black" {
  const name = legendOf(g.legend).name;
  return g.black === name ? "black" : "white";
}

export function sanList(pgn: string): string[] {
  return pgn
    .replace(/\d+\.(\.\.)?/g, " ")
    .split(/\s+/)
    .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
}

/** Games ranked by the legend's engine accuracy. */
export function rankedGames() {
  return [...LEGEND_GAMES].sort((a, b) => (gameStat(b.id)?.acc ?? 0) - (gameStat(a.id)?.acc ?? 0));
}

/** Legends ranked by their average accuracy across their games here. */
export function rankedLegends() {
  return LEGENDS.map((l) => {
    const gs = LEGEND_GAMES.filter((g) => g.legend === l.id);
    const accs = gs.map((g) => gameStat(g.id)?.acc).filter((x): x is number => x != null);
    return { legend: l, games: gs, acc: accs.length ? Math.round((accs.reduce((a, b) => a + b, 0) / accs.length) * 10) / 10 : 0 };
  })
    .filter((x) => x.games.length)
    .sort((a, b) => b.acc - a.acc);
}

/** A legend game in the app's Game shape, so the full engine review can run on it. */
export function asGame(g: LegendGame): Game {
  const side = legendSide(g);
  const r = g.result === "1/2-1/2" ? "draw" : (g.result === "1-0") === (side === "white") ? "win" : "loss";
  return {
    id: `legend-${g.id}`,
    url: "",
    timeClass: "classical",
    timeControl: "classical",
    rated: false,
    variant: "standard",
    endTime: Date.UTC(g.year, 0, 1),
    color: side,
    opponent: { username: side === "white" ? g.black : g.white },
    result: r,
    termination: g.termination,
    opening: { name: g.opening, family: g.opening.split(":")[0] },
    moves: sanList(g.pgn),
  };
}
