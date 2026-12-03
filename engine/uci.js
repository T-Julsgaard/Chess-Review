// engine/uci.js — thin wrapper around the Stockfish worker (UCI protocol).
// Runs positions sequentially via a queue; one engine instance at a time.
// Supports MultiPV (multiple lines per position) for the Engine panel.

import { browserAPI } from "../browser-compat.js";
import { Chess } from "../lib/chess.js";
import { CoherentProgress } from "./progress.js";

// Validate and snapshot history before a queued search starts. Setup-FEN games use their own
// initial board; requiring the replayed FEN to match prevents mixing a branch with its mainline.
export function positionCommand(fen, history = null) {
  if (!history) return `position fen ${fen}`;
  if (!history.initialFen || !Array.isArray(history.moves)) throw new Error("Invalid search history");
  const chess = new Chess(history.initialFen);
  const initial = chess.fen(), moves = [...history.moves];
  for (const uci of moves) {
    if (typeof uci !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error("Invalid history move");
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  if (chess.fen() !== new Chess(fen).fen()) throw new Error("Search history does not reach position");
  return `position fen ${initial}` + (moves.length ? ` moves ${moves.join(" ")}` : "");
}

// Chess960 castling is written as the king taking its own rook, and Stockfish reads and
// writes it that way only with UCI_Chess960 on. A position needs it when its castling field
// names rook files (Shredder-FEN, as chess.js writes Chess960 boards) or when chess.js reads
// its KQkq as X-FEN because a king or castling rook is off its standard square.
export function commandNeedsChess960(command) {
  const match = /^position fen (\S+ [wb] (\S+) \S+ \d+ \d+)/.exec(command || "");
  if (!match || match[2] === "-") return false;
  if (/[A-Ha-h]/.test(match[2])) return true;
  try { return new Chess(match[1]).isChess960(); } catch { return false; }
}

// Each engine revisits a root for best/played/rating searches. Cache only an exact
// immutable context, after its first successful legal replay. Limit retained text
// as well as entry count so unusually long imported games cannot grow this cache.
export class PositionCommandCache {
  constructor(limit = 4) { this.limit = limit; this.entries = new Map(); }
  get(fen, history) {
    if (!history || typeof fen !== "string" || typeof history.initialFen !== "string"
      || !Array.isArray(history.moves)) return positionCommand(fen, history);
    const snapshot = {initialFen: history.initialFen, moves: [...history.moves]};
    if (!snapshot.moves.every(move => typeof move === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))) {
      throw Error("Invalid history move");
    }
    const key = JSON.stringify([fen, snapshot.initialFen, snapshot.moves]);
    if (this.entries.has(key)) {
      const command = this.entries.get(key);
      this.entries.delete(key); this.entries.set(key, command);
      return command;
    }
    const command = positionCommand(fen, snapshot);
    if (key.length <= 16384 && this.limit > 0) {
      this.entries.set(key, command);
      if (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value);
    }
    return command;
  }
  clear() { this.entries.clear(); }
}

// How long to wait for the engine's "readyok" handshake before declaring the build dead.
// If a build can't be instantiated (CSP change, missing/blocked wasm, a future browser
// change), the worker never replies — without this cap _ready would hang forever and every
// analysis would silently stall. On timeout the handshake REJECTS, which lets the caller
// fall back to the next build (see createEngine() in analysis.js).
// Cold WebAssembly compilation and NNUE initialization can take longer on a
// slow CPU, especially while other tabs are busy. Keep a finite recovery bound.
const HANDSHAKE_TIMEOUT_MS = 60000;
// A silent worker must not leave review or Explore waiting forever. Reset on engine output
// so a deep search that is still reporting progress is allowed to continue.
const SEARCH_SILENCE_TIMEOUT_MS = 120000;

// Both bundled builds use SIMD. Trying the other build cannot fix a missing
// browser/CPU capability, so report the shared requirement before loading either.
export function engineCapabilityError(wasm = globalThis.WebAssembly) {
  let message;
  if (!wasm || typeof wasm.validate !== "function") {
    message = "WebAssembly is unavailable. Use an up-to-date browser with WebAssembly enabled.";
  } else {
    const simd = new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]);
    try { if (wasm.validate(simd)) return null; } catch {}
    message = "WebAssembly SIMD is unavailable in this browser or on this CPU. The bundled Stockfish engines require it. Try an up-to-date Chrome, Edge, or Firefox browser; older CPUs may remain unsupported.";
  }
  const error = new Error(message);
  error.code = "ENGINE_UNSUPPORTED";
  return error;
}

export class Engine {
  constructor(scriptPath = "engine/stockfish-nnue.js", wasmPath = scriptPath.replace(/\.js$/, ".wasm")) {
    // Give Stockfish the explicit wasm path via the URL hash (nmrugg reads
    // self.location.hash as the wasm path). Use an absolute extension URL so it's
    // unambiguous regardless of the worker's base URL.
    const wasmUrl = browserAPI?.runtime?.getURL ? browserAPI.runtime.getURL(wasmPath) : wasmPath;
    this.scriptPath = scriptPath;
    this.dead = false;
    this.queue = [];
    this.positionCommands = new PositionCommandCache();
    this.current = null;
    this.multipv = 1;
    this.chess960 = false; // Stockfish's default
    const unsupported = engineCapabilityError();
    if (unsupported) {
      this.dead = true;
      this._ready = Promise.reject(unsupported);
      this._ready.catch(() => {});
      return;
    }
    // A worker whose script URL is bad throws synchronously from the constructor — treat that the
    // same as any other load failure so createEngine() can fall back instead of crashing the page.
    try {
      this.worker = new Worker(`${scriptPath}#${wasmUrl}`);
    } catch (e) {
      this.dead = true;
      this._ready = Promise.reject(new Error(`engine worker could not be created (${scriptPath}): ${e?.message || e}`));
      this._ready.catch(() => {}); // pre-attach so an unconsumed rejection never warns
      return;
    }
    // Listen BEFORE the handshake, so a (possibly synchronous) reply isn't lost.
    this.worker.onmessage = (e) => this._onLine(typeof e.data === "string" ? e.data : e.data?.data || "");
    // A runtime error in the worker (failed wasm instantiation, a crash mid-search) surfaces here.
    // During the handshake it rejects _ready (→ fall back); after readiness it fails any in-flight
    // job so a Promise.all over the batch can't hang forever on a dead worker.
    this.worker.onerror = (e) => this._onWorkerError(e?.message || "engine worker error");
    this._ready = this._handshake();
  }

  _onWorkerError(message) {
    this.dead = true;
    clearTimeout(this._searchTimer);
    try { this.worker?.terminate(); } catch {}
    const err = new Error(message);
    if (this._onFail) { this._failHandshake(err); return; }
    // Past the handshake: reject the running job and everything queued behind it.
    if (this.current) { try { this.current.reject(err); } catch {} this.current = null; }
    while (this.queue.length) { const j = this.queue.shift(); try { j.reject(err); } catch {} }
  }

  _failHandshake(err) {
    clearTimeout(this._handshakeTimer);
    this.dead = true;
    try { this.worker?.terminate(); } catch {}
    const fail = this._onFail;
    this._onReady = null;
    this._onFail = null;
    if (fail) fail(err);
  }

  _send(cmd) {
    if (this.dead || !this.worker) return;
    try { this.worker.postMessage(cmd); } catch (e) { this._onWorkerError(e?.message || "engine message failed"); }
  }

  /**
   * Set global UCI options (e.g. Hash, "Skill Level"). Sent once the engine is ready.
   * opts = { Hash: 32, "Skill Level": 20, ... }
   */
  async setOptions(opts = {}) {
    await this._ready;
    for (const [name, value] of Object.entries(opts)) {
      if (value == null) continue;
      if (name === "UCI_Chess960") this.chess960 = value === true || value === "true";
      this._send(`setoption name ${name} value ${value}`);
    }
  }

  /** Abort the ongoing search (bestmove comes quickly) — used by live analysis. */
  stop() {
    try { this._send("stop"); } catch {}
  }

  /** Discard obsolete queued live searches without interrupting their Promise callers. */
  cancelPending() {
    const err = new Error("analysis superseded");
    while (this.queue.length) this.queue.shift().reject(err);
  }

  _watchSearch() {
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this._onWorkerError("engine search timed out"), SEARCH_SILENCE_TIMEOUT_MS);
  }

  _handshake() {
    return new Promise((resolve, reject) => {
      this._onReady = resolve;
      this._onFail = reject;
      this._handshakeTimer = setTimeout(
        () => this._failHandshake(new Error(`engine handshake timed out (${this.scriptPath})`)),
        HANDSHAKE_TIMEOUT_MS,
      );
      this._send("uci");
    });
  }

  _onLine(line) {
    if (!line || this.dead) return;
    if (line.startsWith("id name ")) this.identity = line.slice(8);
    if (line.includes("uciok")) {
      this._send("isready");
      return;
    }
    if (line.includes("readyok")) {
      if (this._onReady) {
        clearTimeout(this._handshakeTimer);
        const ready = this._onReady;
        this._onReady = null;
        this._onFail = null;
        ready();
      }
      if (this.current?.awaitingReady) {
        this.current.awaitingReady = false;
        this._beginSearch(this.current);
      }
      this._pump();
      return;
    }
    if (!this.current) return;
    this._watchSearch();

    if (line.startsWith("info ") && line.includes(" score ")) {
      const score = this._parseScore(line);
      if (score) {
        const mpv = parseInt((line.match(/ multipv (\d+)/) || [])[1] || "1", 10);
        const pvMatch = line.match(/ pv (.+)$/);
        const pv = pvMatch ? pvMatch[1].trim() : "";
        const depth = parseInt((line.match(/ depth (\d+)/) || [])[1] || "0", 10);
        const bound = (line.match(/\b(lowerbound|upperbound)\b/) || [])[1] || "exact";
        if (!this.current.requireExact || bound === "exact") {
          this.current.lines[mpv] = { score, pv, depth, bound, multipv: mpv };
        }
        if (mpv === 1 && (!this.current.requireExact || bound === "exact") && (!this.current.requireExact || pv)) {
          this.current.lastScore = score;
          if (pv) this.current.lastPv = pv;
        }
      }
      const job = this.current, snapshot = job.progress?.observe(line), now = Date.now();
      if (snapshot && (job.progressAt == null || now - job.progressAt >= 120)) {
        job.progressAt = now;
        try { job.onProgress(snapshot); }
        catch (error) { console.error("Search progress observer failed", error); }
      }
      return;
    }
    if (line.startsWith("bestmove")) {
      const best = line.split(/\s+/)[1] || null;
      const job = this.current;
      this.current = null;
      clearTimeout(this._searchTimer);
      const lines = Object.keys(job.lines)
        .sort((a, b) => +a - +b)
        .map((k) => job.lines[k]);
      if (job.requireExact && (!job.lastScore || job.lastPv.split(" ")[0] !== best
          || (job.searchMove && best !== job.searchMove))) {
        const error = new Error("Missing exact completed scoring evidence");
        // A node-limited search can end on a bounded PV for a different move.
        // Let the calibrated coordinator obtain an exact restricted observation.
        if (!job.searchMove && job.lastScore && best && best !== "(none)") error.scoringMove = best;
        job.reject(error);
        this._pump();
        return;
      }
      job.resolve({
        bestmove: best && best !== "(none)" ? best : null,
        score: job.lastScore || { cp: 0 },
        pv: job.lastPv || "",
        lines,
      });
      this._pump();
    }
  }

  _parseScore(line) {
    const wdl = line.match(/\bwdl (\d+) (\d+) (\d+)/);
    const extra = wdl ? { wdl: wdl.slice(1).map(Number) } : {};
    const cp = line.match(/ score cp (-?\d+)/);
    if (cp) return { cp: parseInt(cp[1], 10), ...extra };
    const mate = line.match(/ score mate (-?\d+)/);
    if (mate) return { mate: parseInt(mate[1], 10), ...extra };
    return null;
  }

  _pump() {
    if (this.dead || this.current || this.queue.length === 0) return;
    this.current = this.queue.shift();
    const job = this.current;
    this._watchSearch();
    if (this.current.multipv !== this.multipv) {
      this.multipv = this.current.multipv;
      this._send(`setoption name MultiPV value ${this.multipv}`);
    }
    this._send("ucinewgame");
    if (job.cold) {
      this._send("setoption name Clear Hash");
      job.awaitingReady = true;
      this._send("isready");
      return;
    }
    this._beginSearch(job);
  }

  _beginSearch(job) {
    // Set per search: one engine can review a standard game and then a Chess960 one.
    const chess960 = commandNeedsChess960(job.positionCommand);
    if (chess960 !== this.chess960) {
      this.chess960 = chess960;
      this._send(`setoption name UCI_Chess960 value ${chess960}`);
    }
    this._send(job.positionCommand);
    const budget = job.budget || { kind: "depth", value: job.depth };
    this._send(`go ${budget.kind} ${budget.value}` + (job.searchMove ? ` searchmoves ${job.searchMove}` : ""));
  }

  /**
   * Analyze one position.
   * Returns { bestmove, score:{cp|mate}, pv, lines:[{score,pv,depth,bound,multipv}] }.
   * lines are sorted best→worst (multipv 1..n), seen from the side to move.
   * Optional history = {initialFen,moves}; replay must reach fen, including its counters.
   * Optional onProgress receives throttled provisional exact PV snapshots. It
   * never changes the completed result returned by this promise.
   */
  async analyse(fen, depth = 12, multipv = 1, history = null, onProgress = null, options = {}) {
    const command = this.positionCommands.get(fen, history);
    const { searchMove = null, budget = null, cold = false, requireExact = false } = options;
    if (budget && (!['nodes', 'depth'].includes(budget.kind) || !Number.isSafeInteger(budget.value) || budget.value < 1)) throw Error("Invalid search budget");
    if (searchMove) {
      const legal = new Chess(fen).moves({ verbose: true }).map(move => move.from + move.to + (move.promotion || ""));
      if (!legal.includes(searchMove) || multipv !== 1) throw Error("Invalid restricted search move");
    }
    await this._ready;
    if (this.dead) throw new Error("engine is no longer running");
    const progress = onProgress ? new CoherentProgress(fen, multipv) : null;
    return new Promise((resolve, reject) => {
      this.queue.push({ fen, positionCommand: command, depth, multipv, resolve, reject, onProgress,
        searchMove, budget, cold, requireExact, progress, progressAt: null, lastScore: null, lastPv: "", lines: {} });
      this._pump();
    });
  }

  terminate() {
    this.positionCommands.clear();
    try { this._send("quit"); } catch {}
    this.dead = true;
    clearTimeout(this._searchTimer);
    const err = new Error("engine terminated");
    // Reject the current job if any
    if (this.current) {
      try { this.current.reject(err); } catch {}
      this.current = null;
    }
    // Reject all queued jobs
    while (this.queue.length) {
      const j = this.queue.shift();
      try { j.reject(err); } catch {}
    }
    // Also reject handshake if still pending
    if (this._onFail) {
      try { this._failHandshake(err); } catch {}
    }
    try { this.worker?.terminate(); } catch {}
  }
}
