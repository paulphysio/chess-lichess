import type { Color, Game, Result } from "./types";

export interface Record3 {
  n: number;
  win: number;
  loss: number;
  draw: number;
}

export const emptyRecord = (): Record3 => ({ n: 0, win: 0, loss: 0, draw: 0 });

export function add(r: Record3, res: Result) {
  r.n++;
  r[res]++;
}

/** Score as a fraction: wins + half draws. */
export const score = (r: Record3) => (r.n ? (r.win + r.draw / 2) / r.n : NaN);
export const winRate = (r: Record3) => (r.n ? r.win / r.n : NaN);

export interface OpeningStat extends Record3 {
  family: string;
  color: Color;
  eco?: string;
  avgOpp: number;
  variations: { name: string; n: number; score: number }[];
  lastPlayed: number;
  sampleGame?: Game;
}

export interface DayCell extends Record3 {
  date: string;
}

export interface Bucket extends Record3 {
  label: string;
}

export interface Insight {
  tone: "good" | "bad" | "neutral";
  title: string;
  body: string;
}

export interface Analytics {
  total: Record3;
  byColor: Record<Color, Record3>;
  byTimeClass: { key: string; rec: Record3 }[];
  winTerminations: { label: string; n: number }[];
  lossTerminations: { label: string; n: number }[];
  drawTerminations: { label: string; n: number }[];
  openings: OpeningStat[];
  /** weekday (0 = Mon) × hour */
  heat: Record3[][];
  hourly: Record3[];
  days: Map<string, DayCell>;
  streaks: { longestWin: number; longestLoss: number; currentType: Result | null; currentLen: number; longestUnbeaten: number };
  ratingGap: Bucket[];
  lengthBuckets: Bucket[];
  bestWins: Game[];
  upsetLosses: Game[];
  opponents: { username: string; title?: string; rec: Record3; avgRating: number; last: number }[];
  accuracy: { avg?: number; byResult: Partial<Record<Result, number>>; count: number; best?: Game };
  firstMoves: { move: string; color: Color; rec: Record3 }[];
  avgOpponent: number;
  performance?: number;
  avgMoves: number;
  insights: Insight[];
  span: { from: number; to: number };
}

export function dayKey(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function tally<K>(items: K[]) {
  const m = new Map<K, number>();
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1);
  return m;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function analyze(games: Game[]): Analytics {
  const total = emptyRecord();
  const byColor = { white: emptyRecord(), black: emptyRecord() };
  const byTC = new Map<string, Record3>();
  const heat = Array.from({ length: 7 }, () => Array.from({ length: 24 }, emptyRecord));
  const hourly = Array.from({ length: 24 }, emptyRecord);
  const days = new Map<string, DayCell>();
  const openingMap = new Map<string, OpeningStat & { oppSum: number; oppN: number; vars: Map<string, Record3> }>();
  const oppMap = new Map<string, { username: string; title?: string; rec: Record3; sum: number; cnt: number; last: number }>();
  const firstMoveMap = new Map<string, { move: string; color: Color; rec: Record3 }>();

  const gapEdges = [-Infinity, -200, -100, -25, 25, 100, 200, Infinity];
  const gapLabels = ["< −200", "−200 to −100", "−100 to −25", "±25", "+25 to +100", "+100 to +200", "> +200"];
  const ratingGap: Bucket[] = gapLabels.map((label) => ({ label, ...emptyRecord() }));

  const lenEdges = [0, 20, 30, 40, 60, Infinity];
  const lenLabels = ["≤ 20", "21–30", "31–40", "41–60", "60+"];
  const lengthBuckets: Bucket[] = lenLabels.map((label) => ({ label, ...emptyRecord() }));

  let oppSum = 0;
  let oppN = 0;
  let moveSum = 0;
  const accAll: number[] = [];
  const accBy: Record<Result, number[]> = { win: [], loss: [], draw: [] };
  let bestAcc: Game | undefined;

  for (const g of games) {
    add(total, g.result);
    add(byColor[g.color], g.result);
    if (!byTC.has(g.timeClass)) byTC.set(g.timeClass, emptyRecord());
    add(byTC.get(g.timeClass)!, g.result);

    const d = new Date(g.endTime);
    const wd = (d.getDay() + 6) % 7;
    add(heat[wd][d.getHours()], g.result);
    add(hourly[d.getHours()], g.result);

    const k = dayKey(g.endTime);
    if (!days.has(k)) days.set(k, { date: k, ...emptyRecord() });
    add(days.get(k)!, g.result);

    // openings
    const ok = `${g.color}|${g.opening.family}`;
    if (!openingMap.has(ok))
      openingMap.set(ok, {
        family: g.opening.family,
        color: g.color,
        eco: g.opening.eco,
        ...emptyRecord(),
        avgOpp: 0,
        variations: [],
        lastPlayed: 0,
        oppSum: 0,
        oppN: 0,
        vars: new Map(),
      });
    const o = openingMap.get(ok)!;
    add(o, g.result);
    if (g.endTime > o.lastPlayed) {
      o.lastPlayed = g.endTime;
      o.sampleGame = g;
    }
    if (g.opponent.rating) {
      o.oppSum += g.opponent.rating;
      o.oppN++;
    }
    if (!o.vars.has(g.opening.name)) o.vars.set(g.opening.name, emptyRecord());
    add(o.vars.get(g.opening.name)!, g.result);

    // opponents
    const ou = g.opponent.username.toLowerCase();
    if (!oppMap.has(ou)) oppMap.set(ou, { username: g.opponent.username, title: g.opponent.title, rec: emptyRecord(), sum: 0, cnt: 0, last: 0 });
    const op = oppMap.get(ou)!;
    add(op.rec, g.result);
    if (g.opponent.rating) {
      op.sum += g.opponent.rating;
      op.cnt++;
    }
    op.last = Math.max(op.last, g.endTime);

    if (g.opponent.rating) {
      oppSum += g.opponent.rating;
      oppN++;
    }

    if (g.rating && g.opponent.rating) {
      const gap = g.opponent.rating - g.rating;
      const i = gapEdges.findIndex((e, j) => gap >= e && gap < gapEdges[j + 1]);
      if (i >= 0) add(ratingGap[i], g.result);
    }

    const fullMoves = Math.ceil(g.moves.length / 2);
    moveSum += fullMoves;
    if (g.moves.length) {
      const li = lenEdges.findIndex((e, j) => fullMoves > e && fullMoves <= lenEdges[j + 1]);
      add(lengthBuckets[Math.max(0, li)], g.result);
    }

    // first moves (only from the standard start)
    if (!g.initialFen && g.moves.length >= 2) {
      const mv = g.color === "white" ? `1. ${g.moves[0]}` : `1. ${g.moves[0]} ${g.moves[1]}`;
      const fk = `${g.color}|${mv}`;
      if (!firstMoveMap.has(fk)) firstMoveMap.set(fk, { move: mv, color: g.color, rec: emptyRecord() });
      add(firstMoveMap.get(fk)!.rec, g.result);
    }

    if (g.accuracy != null) {
      accAll.push(g.accuracy);
      accBy[g.result].push(g.accuracy);
      if (!bestAcc || g.accuracy > (bestAcc.accuracy ?? 0)) bestAcc = g;
    }
  }

  // streaks, oldest → newest
  const chrono = [...games].sort((a, b) => a.endTime - b.endTime);
  let longestWin = 0,
    longestLoss = 0,
    longestUnbeaten = 0,
    run = 0,
    unbeaten = 0;
  let runType: Result | null = null;
  for (const g of chrono) {
    if (g.result === runType) run++;
    else {
      runType = g.result;
      run = 1;
    }
    if (runType === "win") longestWin = Math.max(longestWin, run);
    if (runType === "loss") longestLoss = Math.max(longestLoss, run);
    unbeaten = g.result === "loss" ? 0 : unbeaten + 1;
    longestUnbeaten = Math.max(longestUnbeaten, unbeaten);
  }

  const term = (res: Result) =>
    [...tally(games.filter((g) => g.result === res).map((g) => g.termination)).entries()]
      .map(([label, n]) => ({ label, n }))
      .sort((a, b) => b.n - a.n);

  const openings = [...openingMap.values()]
    .map((o) => ({
      family: o.family,
      color: o.color,
      eco: o.eco,
      n: o.n,
      win: o.win,
      loss: o.loss,
      draw: o.draw,
      avgOpp: o.oppN ? Math.round(o.oppSum / o.oppN) : 0,
      lastPlayed: o.lastPlayed,
      sampleGame: o.sampleGame,
      variations: [...o.vars.entries()]
        .map(([name, r]) => ({ name, n: r.n, score: score(r) }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 6),
    }))
    .sort((a, b) => b.n - a.n);

  const opponents = [...oppMap.values()]
    .map((o) => ({ username: o.username, title: o.title, rec: o.rec, avgRating: o.cnt ? Math.round(o.sum / o.cnt) : 0, last: o.last }))
    .sort((a, b) => b.rec.n - a.rec.n || b.last - a.last)
    .slice(0, 12);

  const bestWins = games
    .filter((g) => g.result === "win" && g.opponent.rating)
    .sort((a, b) => b.opponent.rating! - a.opponent.rating!)
    .slice(0, 5);

  const upsetLosses = games
    .filter((g) => g.result === "loss" && g.opponent.rating && g.rating)
    .sort((a, b) => a.opponent.rating! - a.rating! - (b.opponent.rating! - b.rating!))
    .slice(0, 5);

  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : undefined);
  const avgOpponent = oppN ? Math.round(oppSum / oppN) : 0;
  const performance =
    oppN && total.n ? Math.round(avgOpponent + (400 * (total.win - total.loss)) / total.n) : undefined;

  const a: Analytics = {
    total,
    byColor,
    byTimeClass: [...byTC.entries()].map(([key, rec]) => ({ key, rec })).sort((x, y) => y.rec.n - x.rec.n),
    winTerminations: term("win"),
    lossTerminations: term("loss"),
    drawTerminations: term("draw"),
    openings,
    heat,
    hourly,
    days,
    streaks: {
      longestWin,
      longestLoss,
      longestUnbeaten,
      currentType: games[0]?.result ?? null,
      currentLen: (() => {
        if (!games.length) return 0;
        let i = 0;
        while (i < games.length && games[i].result === games[0].result) i++;
        return i;
      })(),
    },
    ratingGap,
    lengthBuckets,
    bestWins,
    upsetLosses,
    opponents,
    accuracy: {
      avg: avg(accAll),
      byResult: { win: avg(accBy.win), loss: avg(accBy.loss), draw: avg(accBy.draw) },
      count: accAll.length,
      best: bestAcc,
    },
    firstMoves: [...firstMoveMap.values()].sort((x, y) => y.rec.n - x.rec.n),
    avgOpponent,
    performance,
    avgMoves: games.length ? Math.round(moveSum / games.length) : 0,
    insights: [],
    span: { from: chrono[0]?.endTime ?? 0, to: chrono[chrono.length - 1]?.endTime ?? 0 },
  };
  a.insights = buildInsights(a);
  return a;
}

function buildInsights(a: Analytics): Insight[] {
  const out: Insight[] = [];
  if (a.total.n < 10) return out;
  const pct = (x: number) => `${Math.round(x * 100)}%`;

  // color
  const w = score(a.byColor.white),
    b = score(a.byColor.black);
  if (a.byColor.white.n >= 5 && a.byColor.black.n >= 5 && Math.abs(w - b) >= 0.06) {
    const better = w > b ? "White" : "Black";
    out.push({
      tone: "neutral",
      title: `Stronger with ${better}`,
      body: `You score ${pct(Math.max(w, b))} with ${better} versus ${pct(Math.min(w, b))} with ${better === "White" ? "Black" : "White"}.`,
    });
  }

  // best & worst opening (min 6 games)
  const ops = a.openings.filter((o) => o.n >= 6);
  if (ops.length >= 2) {
    const best = [...ops].sort((x, y) => score(y) - score(x))[0];
    const worst = [...ops].sort((x, y) => score(x) - score(y))[0];
    out.push({
      tone: "good",
      title: `Weapon: ${best.family}`,
      body: `${pct(score(best))} score over ${best.n} games as ${best.color}. Keep it in the repertoire.`,
    });
    if (worst !== best && score(worst) < 0.45)
      out.push({
        tone: "bad",
        title: `Leak: ${worst.family}`,
        body: `Only ${pct(score(worst))} over ${worst.n} games as ${worst.color}. Worth studying or swapping out.`,
      });
  }

  // time of day
  const slots = [
    { name: "Night (00–06)", hours: [0, 1, 2, 3, 4, 5] },
    { name: "Morning (06–12)", hours: [6, 7, 8, 9, 10, 11] },
    { name: "Afternoon (12–18)", hours: [12, 13, 14, 15, 16, 17] },
    { name: "Evening (18–24)", hours: [18, 19, 20, 21, 22, 23] },
  ].map((s) => {
    const r = emptyRecord();
    for (const h of s.hours) {
      const x = a.hourly[h];
      r.n += x.n;
      r.win += x.win;
      r.loss += x.loss;
      r.draw += x.draw;
    }
    return { ...s, r };
  });
  const valid = slots.filter((s) => s.r.n >= 8);
  if (valid.length >= 2) {
    const best = [...valid].sort((x, y) => score(y.r) - score(x.r))[0];
    const worst = [...valid].sort((x, y) => score(x.r) - score(y.r))[0];
    if (score(best.r) - score(worst.r) >= 0.07)
      out.push({
        tone: "neutral",
        title: `Peak hours: ${best.name.split(" ")[0]}`,
        body: `${pct(score(best.r))} score in the ${best.name.toLowerCase()} vs ${pct(score(worst.r))} in the ${worst.name.toLowerCase()}.`,
      });
  }

  // weekday
  const wd = a.heat.map((row, i) => {
    const r = emptyRecord();
    for (const c of row) {
      r.n += c.n;
      r.win += c.win;
      r.loss += c.loss;
      r.draw += c.draw;
    }
    return { day: WEEKDAYS[i], r };
  });
  const busiest = [...wd].sort((x, y) => y.r.n - x.r.n)[0];
  if (busiest.r.n) out.push({ tone: "neutral", title: `${busiest.day}s are game day`, body: `${busiest.r.n} games (${pct(busiest.r.n / a.total.n)} of the sample) were played on a ${busiest.day}.` });

  // flagging
  const lossTimeouts = a.lossTerminations.find((t) => t.label === "Timeout")?.n ?? 0;
  if (a.total.loss >= 8 && lossTimeouts / a.total.loss >= 0.3)
    out.push({ tone: "bad", title: "Clock trouble", body: `${pct(lossTimeouts / a.total.loss)} of losses come from running out of time.` });
  const winTimeouts = a.winTerminations.find((t) => t.label === "Timeout")?.n ?? 0;
  if (a.total.win >= 8 && winTimeouts / a.total.win >= 0.3)
    out.push({ tone: "good", title: "Clock assassin", body: `${pct(winTimeouts / a.total.win)} of wins come from flagging the opponent.` });

  // giant killer
  const up = a.ratingGap.slice(5).reduce((s, r) => ({ n: s.n + r.n, win: s.win + r.win, loss: s.loss + r.loss, draw: s.draw + r.draw }), emptyRecord());
  if (up.n >= 6 && score(up) >= 0.4)
    out.push({ tone: "good", title: "Giant killer", body: `${pct(score(up))} score against opponents rated 100+ above you.` });
  const down = a.ratingGap.slice(0, 2).reduce((s, r) => ({ n: s.n + r.n, win: s.win + r.win, loss: s.loss + r.loss, draw: s.draw + r.draw }), emptyRecord());
  if (down.n >= 6 && score(down) < 0.65)
    out.push({ tone: "bad", title: "Slips vs. lower-rated", body: `Only ${pct(score(down))} against opponents 100+ below you, where ~70% is expected.` });

  if (a.streaks.longestWin >= 5)
    out.push({ tone: "good", title: `${a.streaks.longestWin}-game win streak`, body: `Longest run of consecutive wins in this sample.` });

  // short games
  const quick = a.lengthBuckets[0];
  if (quick.n >= 6 && quick.n / a.total.n >= 0.12) {
    const s = score(quick);
    out.push({
      tone: s >= 0.5 ? "good" : "bad",
      title: s >= 0.5 ? "Fast finisher" : "Early collapses",
      body: `${quick.n} games ended within 20 moves, with a ${pct(s)} score.`,
    });
  }

  return out.slice(0, 8);
}

export { WEEKDAYS };
