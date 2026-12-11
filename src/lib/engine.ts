"use client";

/**
 * Stockfish 19 (lite, single-threaded WASM) running in a Web Worker.
 * One shared engine per tab; requests are queued and run one at a time.
 * Scores are returned from WHITE's point of view.
 */

export interface EngineLine {
  /** centipawns, white POV (undefined when mate) */
  cp?: number;
  /** mate in N, white POV: positive = white mates */
  mate?: number;
  pv: string[];
}

export interface EngineResult {
  fen: string;
  depth: number;
  lines: EngineLine[];
}

interface Job {
  fen: string;
  depth: number;
  multipv: number;
  movetime: number;
  resolve: (r: EngineResult) => void;
  reject: (e: Error) => void;
  lines: EngineLine[];
  depthReached: number;
  whiteToMove: boolean;
}

class Engine {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private queue: Job[] = [];
  private current: Job | null = null;
  private multipv = 1;

  private boot() {
    if (this.ready) return this.ready;
    this.ready = new Promise<void>((resolve, reject) => {
      try {
        this.worker = new Worker("/stockfish/stockfish.js");
      } catch (e) {
        reject(e as Error);
        return;
      }
      const onMsg = (e: MessageEvent) => {
        const line = String(e.data);
        if (line === "uciok") {
          this.send("setoption name Hash value 32");
          this.send("isready");
        } else if (line === "readyok") {
          this.worker!.removeEventListener("message", onMsg);
          this.worker!.addEventListener("message", (ev) => this.onLine(String(ev.data)));
          resolve();
        }
      };
      this.worker.addEventListener("message", onMsg);
      this.worker.addEventListener("error", () => reject(new Error("Engine failed to load")));
      this.send("uci");
    });
    return this.ready;
  }

  private send(cmd: string) {
    this.worker?.postMessage(cmd);
  }

  private onLine(line: string) {
    const job = this.current;
    if (!job) return;
    if (line.startsWith("info") && line.includes(" pv ") && !line.includes("bound")) {
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const k = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
      const cp = /score cp (-?\d+)/.exec(line);
      const mate = /score mate (-?\d+)/.exec(line);
      const pv = line.split(" pv ")[1]?.trim().split(" ") ?? [];
      const sign = job.whiteToMove ? 1 : -1;
      job.lines[k] = {
        cp: cp ? sign * Number(cp[1]) : undefined,
        mate: mate ? sign * Number(mate[1]) : undefined,
        pv,
      };
      job.depthReached = Math.max(job.depthReached, depth);
    } else if (line.startsWith("bestmove")) {
      // Terminal positions (mate/stalemate) are handled by the caller with chess.js.
      this.current = null;
      job.resolve({ fen: job.fen, depth: job.depthReached, lines: job.lines.filter(Boolean) });
      this.pump();
    }
  }

  private pump() {
    if (this.current || !this.queue.length) return;
    const job = this.queue.shift()!;
    this.current = job;
    if (job.multipv !== this.multipv) {
      this.send(`setoption name MultiPV value ${job.multipv}`);
      this.multipv = job.multipv;
    }
    this.send(`position fen ${job.fen}`);
    this.send(`go depth ${job.depth} movetime ${job.movetime}`);
  }

  async analyse(fen: string, opts: { depth?: number; multipv?: number; movetime?: number } = {}): Promise<EngineResult> {
    await this.boot();
    return new Promise((resolve, reject) => {
      this.queue.push({
        fen,
        depth: opts.depth ?? 14,
        multipv: opts.multipv ?? 1,
        movetime: opts.movetime ?? 1500,
        resolve,
        reject,
        lines: [],
        depthReached: 0,
        whiteToMove: fen.split(" ")[1] !== "b",
      });
      this.pump();
    });
  }

  /** Drop queued work (the running search finishes quickly on its own). */
  cancel() {
    const q = this.queue;
    this.queue = [];
    q.forEach((j) => j.reject(new Error("cancelled")));
    if (this.current) this.send("stop");
  }
}

let engine: Engine | null = null;
export function getEngine() {
  if (!engine) engine = new Engine();
  return engine;
}

/** Strength settings tuned for the device. */
export function engineBudget(mode: "review" | "scan") {
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  const mobile = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
  const strong = cores >= 8 && !mobile;
  if (mode === "scan") return { depth: strong ? 11 : 9, movetime: strong ? 500 : 350, multipv: 1 };
  return { depth: strong ? 15 : 12, movetime: strong ? 1400 : 900, multipv: 2 };
}
