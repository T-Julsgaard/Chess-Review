// Brilliant moves — draws a shareable image of one brilliant move: the position after the move with
// its squares and badge, the move, and the player with the site the game was played on.
// The image is 1200×675 (16:9, the size social sites show without cropping), drawn on a canvas.
import {moveLabel, pgnDate} from './brilliant-moves.js';

export const IMAGE_WIDTH = 1200;
export const IMAGE_HEIGHT = 675;
const BRILLIANT = '#26c2a3';
const HEAD = '"Badge Space Grotesk", "Segoe UI", Arial, sans-serif';
const BODY = '"Badge Inter", "Segoe UI", Arial, sans-serif';
const FILES = 'abcdefgh';

/** The pieces of a FEN's board, as [{code: "wN", file 0–7, rank 0–7}] (rank 0 = rank 1). */
export function fenPieces(fen) {
  const pieces = [];
  String(fen || '').split(' ')[0].split('/').forEach((row, i) => {
    let file = 0;
    for (const char of row) {
      if (/\d/.test(char)) { file += Number(char); continue; }
      const color = char === char.toUpperCase() ? 'w' : 'b';
      pieces.push({code: color + char.toUpperCase(), file, rank: 7 - i});
      file++;
    }
  });
  return pieces;
}

function loadImageDefault(document, src) {
  return new Promise((resolve, reject) => {
    const image = new document.defaultView.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(Error('Image could not be loaded: ' + src.slice(0, 60)));
    image.src = src;
  });
}

// Text that fits a width: the font shrinks down to `min`, then the text is cut with an ellipsis.
function fitText(ctx, text, weight, size, min, family, width) {
  let current = size;
  ctx.font = `${weight} ${current}px ${family}`;
  while (current > min && ctx.measureText(text).width > width) ctx.font = `${weight} ${--current}px ${family}`;
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > width) cut = cut.slice(0, -1);
  return cut + '…';
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

// The Brilliant badge: a teal disc with "!!", centred at (x, y).
function drawBadge(ctx, x, y, size) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = BRILLIANT; ctx.fill();
  ctx.lineWidth = Math.max(1, size / 40); ctx.strokeStyle = 'rgba(16, 37, 28, .25)'; ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(size * .56)}px ${HEAD}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${-size * .04}px`;
  ctx.fillText('!!', x, y + size * .03);
  ctx.restore();
}

/**
 * Draw the image. entry: a brilliantEntries() entry. board: {light, dark} square colours.
 * pieceUrl(code) → URL of a piece image ("wN"). Resolves to the canvas.
 */
export async function renderBrilliantImage({document, entry, board, pieceUrl, scale = 1,
  loadImage = src => loadImageDefault(document, src)}) {
  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_WIDTH * scale; canvas.height = IMAGE_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  ctx.scale(scale, scale);

  const pieces = fenPieces(entry.move.fen);
  const codes = [...new Set(pieces.map(piece => piece.code))];
  const [images] = await Promise.all([
    Promise.all(codes.map(code => loadImage(pieceUrl(code)))).then(list => new Map(codes.map((code, i) => [code, list[i]]))),
    // Wait for the fonts, so the first image is not drawn in a fallback face.
    Promise.all([`700 72px ${HEAD}`, `600 24px ${BODY}`, `500 20px ${BODY}`]
      .map(font => document.fonts?.load?.(font).catch(() => null))),
  ]);

  // Background: dark slate with a soft glow of the Brilliant colour behind the board.
  ctx.fillStyle = '#12171d';
  ctx.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  const glow = ctx.createRadialGradient(340, 337, 40, 340, 337, 560);
  glow.addColorStop(0, 'rgba(38, 194, 163, .26)');
  glow.addColorStop(1, 'rgba(38, 194, 163, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);

  // Board, from the player's side.
  const size = 563, left = 56, top = 56, square = size / 8;
  const at = (file, rank) => entry.flipped
    ? {x: left + (7 - file) * square, y: top + rank * square}
    : {x: left + file * square, y: top + (7 - rank) * square};
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = board.dark; ctx.fillRect(left, top, size, size);
  ctx.restore();
  for (let file = 0; file < 8; file++) {
    for (let rank = 0; rank < 8; rank++) {
      const {x, y} = at(file, rank);
      ctx.fillStyle = (file + rank) % 2 ? board.light : board.dark;
      ctx.fillRect(x, y, square + .5, square + .5);
    }
  }
  const squareOf = name => ({file: FILES.indexOf(name[0]), rank: Number(name[1]) - 1});
  ctx.fillStyle = 'rgba(38, 194, 163, .5)';
  for (const name of [entry.move.from, entry.move.to]) {
    const {file, rank} = squareOf(name);
    if (file < 0 || !(rank >= 0 && rank < 8)) continue;
    const {x, y} = at(file, rank);
    ctx.fillRect(x, y, square + .5, square + .5);
  }
  // Coordinates on the edge squares, in the opposite square colour.
  ctx.font = `600 13px ${BODY}`;
  for (let i = 0; i < 8; i++) {
    const file = entry.flipped ? 7 - i : i, rank = entry.flipped ? i : 7 - i;
    const bottom = at(file, entry.flipped ? 7 : 0), side = at(entry.flipped ? 7 : 0, rank);
    ctx.fillStyle = (file + (entry.flipped ? 7 : 0)) % 2 ? board.dark : board.light;
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(FILES[file], bottom.x + square - 4, bottom.y + square - 4);
    ctx.fillStyle = ((entry.flipped ? 7 : 0) + rank) % 2 ? board.dark : board.light;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(rank + 1), side.x + 4, side.y + 4);
  }
  for (const piece of pieces) {
    const {x, y} = at(piece.file, piece.rank);
    ctx.drawImage(images.get(piece.code), x + square * .04, y + square * .04, square * .92, square * .92);
  }
  // The badge on the destination square's corner, as on the review board.
  {
    const {file, rank} = squareOf(entry.move.to);
    const {x, y} = at(file, rank), badgeSize = square * .5;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    drawBadge(ctx, Math.min(left + size - badgeSize * .2, x + square - badgeSize * .12),
      Math.max(top + badgeSize * .2, y + badgeSize * .12), badgeSize);
    ctx.restore();
  }

  // Center the move and player details in the space beside the board.
  const center = (left + size + IMAGE_WIDTH) / 2, textWidth = 460;
  const platform = entry.platform?.name || '';
  const opponent = entry.opponent ? `vs ${entry.opponent}${Number.isFinite(entry.opponentRating) ? ` (${entry.opponentRating})` : ''}` : '';
  const details = [opponent, pgnDate(entry.date)].filter(Boolean);
  // Split the space left by missing rows above and below the group.
  ctx.save();
  ctx.translate(center, (platform ? 0 : 38) + (2 - details.length) * 17);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BRILLIANT;
  ctx.font = `700 28px ${HEAD}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  const heading = 'BRILLIANT MOVE';
  const headingLeft = -(52 + 16 + ctx.measureText(heading).width) / 2;
  drawBadge(ctx, headingLeft + 26, 130, 52);
  ctx.textAlign = 'left';
  ctx.fillText(heading, headingLeft + 68, 140);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f6f8';
  ctx.fillText(fitText(ctx, moveLabel(entry.move), 700, 84, 44, HEAD, textWidth), 0, 250);

  ctx.fillStyle = 'rgba(255, 255, 255, .12)';
  ctx.fillRect(-180, 296, 360, 2);

  // Player, rating and site.
  const rating = Number.isFinite(entry.rating) ? String(entry.rating) : '';
  ctx.font = `500 24px ${BODY}`;
  const ratingWidth = rating ? ctx.measureText(rating).width + 14 : 0;
  ctx.fillStyle = '#f4f6f8';
  const name = fitText(ctx, entry.player || 'Anonymous', 700, 46, 26, HEAD, textWidth - ratingWidth);
  ctx.fillText(name, -ratingWidth / 2, 370);
  if (rating) {
    const nameWidth = ctx.measureText(name).width;
    ctx.font = `500 24px ${BODY}`; ctx.fillStyle = '#9aa5b1';
    ctx.fillText(rating, (nameWidth + 14) / 2, 370);
  }
  if (platform) {
    ctx.font = `600 20px ${BODY}`;
    const pill = ctx.measureText(platform).width + 32;
    ctx.fillStyle = 'rgba(38, 194, 163, .16)';
    roundRect(ctx, -pill / 2, 400, pill, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(38, 194, 163, .55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#c9f2e8'; ctx.textBaseline = 'middle';
    ctx.fillText(platform, 0, 420);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#9aa5b1';
  const detailsTop = platform ? 482 : 406;
  details.forEach((text, i) => {
    ctx.fillText(fitText(ctx, text, 500, 22, 16, BODY, textWidth), 0, detailsTop + i * 34);
  });
  ctx.restore();

  // Signature.
  ctx.font = `600 17px ${HEAD}`; ctx.fillStyle = 'rgba(244, 246, 248, .5)';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
  ctx.fillText('Chess Review', center, IMAGE_HEIGHT - 56);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  return canvas;
}

/** The canvas as a PNG blob. */
export function canvasPng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Image could not be made')), 'image/png'));
}
