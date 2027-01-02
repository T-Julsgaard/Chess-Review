import {Chess} from "./chess.js";

// Bot and Coach games are missing from the public archives and share the same page.
// Keep in sync with content.js, which can't import this module.
export const isComputerGame = type => type === "computer" || type === "coach";

export function computerGameError() {
  const error = new Error("Open the finished Chess.com bot or Coach game with its full move list and result, or paste its PGN.");
  error.code = "COMPUTER_GAME";
  return error;
}

// Build a fresh PGN from legal moves. Never pass page markup or unvalidated
// player names through as PGN, or use the live-game API/cache for a bot ID.
export function computerGame(info, id, type = "computer") {
  const {moves, result, top, bottom} = info.computerGame || {};
  if (!Array.isArray(moves) || !moves.length || moves.length > 1024 ||
      !["1-0", "0-1", "1/2-1/2"].includes(result)) throw computerGameError();

  const board = new Chess();
  try {
    for (const move of moves) {
      if (typeof move !== "string" || !move || move.length > 16) throw computerGameError();
      board.move(move, {strict:true});
    }
  } catch { throw computerGameError(); }
  if (board.isCheckmate() && result !== (board.turn() === "w" ? "0-1" : "1-0") ||
      board.isStalemate() && result !== "1/2-1/2") throw computerGameError();

  const flipped = info.perspective?.boardFlip ?? info.flip;
  const name = (value, fallback) => typeof value === "string" && /^[^"\\\x00-\x1f]{1,80}$/.test(value) ? value : fallback;
  const white = name(flipped ? top : bottom, "White");
  const black = name(flipped ? bottom : top, "Black");
  const url = id ? `https://www.chess.com/game/${type}/${id}` : "";
  board.setHeader("Event", type === "coach" ? "Play vs Coach" : "Play vs Computer");
  board.setHeader("Site", "Chess.com");
  board.setHeader("White", white);
  board.setHeader("Black", black);
  board.setHeader("Result", result);
  if (url) board.setHeader("Link", url);
  return {
    url, pgn:board.pgn(), rules:"chess",
    white:{username:white, result:result === "1-0" ? "win" : ""},
    black:{username:black, result:result === "0-1" ? "win" : ""},
  };
}
