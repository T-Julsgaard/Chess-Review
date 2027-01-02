// Black and white Accuracy overviews: each player's results take the colour of
// their pieces. The markup is shared with the other overviews (phase rows,
// rating footer, reveal); lib/accuracy-sides.css holds the three arrangements.
export const SIDES_DESIGNS = ['sides-columns', 'sides-rows', 'sides-bars'];

// Columns and bars keep the reviewed player on the left, like every other page.
// Rows seat them at the bottom, where they sit at the board.
export const sidesOrder = (design, sides) => design === 'sides-rows' ? [...sides].reverse() : sides;

export function renderSidesOverview(design, {el, sides, busy, accuracy, loader, name, piece, phases, rating}) {
  const score = side => busy ? loader()
    : el('strong', {class: 'acc-val'}, accuracy[side] == null ? '—' : accuracy[side] >= 100 ? '100' : accuracy[side].toFixed(1));
  const king = side => el('img', {class: 'sides-king', src: piece(side + 'K'), alt: '', draggable: 'false'});
  const label = () => el('span', {class: 'sides-label'}, 'Accuracy');
  const order = sidesOrder(design, sides);
  if (design === 'sides-rows') {
    const seat = side => el('div', {class: 'sides-seat'}, king(side), name(side),
      el('div', {class: 'sides-seat-score'}, score(side), label()));
    return el('div', {class: 'sides-overview'}, seat(order[0]), phases(order), rating(), seat(order[1]));
  }
  const bars = design === 'sides-bars';
  return el('div', {class: 'sides-overview'},
    el('div', {class: 'sides-score'}, label(),
      el('div', {class: 'sides-score-values'}, ...order.map(side => el('div', {class: 'sides-score-cell'},
        ...(bars ? [sidesFill(el, busy ? null : accuracy[side], 'sides-fill-overall')] : [name(side), king(side)]), score(side))))),
    phases(order), rating());
}

// A bar as long as the score. The overview reveal grows it with the numbers.
export function sidesFill(el, value, className = '') {
  return el('i', {class: 'sides-fill ' + className, 'aria-hidden': 'true',
    style: {width: (Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0) + '%'}});
}
