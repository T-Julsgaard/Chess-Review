import {INSIGHT_LABELS} from './button-insights.js';
// Only these extension-owned labels are sent to content scripts.
export const SITE_LABELS = [
  "Analyze with Chess Review", "Opening review…", "Couldn't open review — retry", "Reload the page ↻",
  "Not in archive — retry",
  "Waiting for Chess.com…",
  "Waiting for Lichess…", "Paste a URL or PGN.",
  "Some game archives could not be loaded. Retry or paste the PGN.",
  "Share → PGN → Paste in Chess Review",
  "Game missing from Chess.com’s public archives. If it just ended, retry in a few minutes or paste the PGN now.",
  "Open your full game review", "Accuracy preview unavailable", "Analyzing…", ...INSIGHT_LABELS,
  "White", "Black", "You", "{0} · No scored decisions", "{0} played with {1} accuracy",
  "Estimated locally at depth 8. The full review may give a different score.", "From your saved full review.",
  "The extension didn't confirm opening the review. Reload the page and try again.",
];
