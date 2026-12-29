import {Chess, DEFAULT_POSITION} from '../chess.js';
import {PositionEditor, checkedPosition, colorOf, EMPTY} from './position-editor.js';
import {flipPlacement} from './scan/fen.js';

const names = {K:'king', Q:'queen', R:'rook', B:'bishop', N:'knight', P:'pawn'};
const side = color => color==='w'?'White':'Black';
const pieceLabel = code => side(colorOf(code))+' '+names[code.toUpperCase()];
const icons = {
  flip:'M3 7h17l-4-4M21 17H4l4 4', copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  erase:'M3 14 14 3l7 7-11 11H9zM8 9l7 7M10 21h11',
  image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.1',
  first:'M6 5v14M18 5l-7 7 7 7', previous:'M15 5l-7 7 7 7',
  next:'M9 5l7 7-7 7', last:'M18 5v14M6 5l7 7-7 7',
};
function icon(doc,key) {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path = doc.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[key]);
  svg.append(path);
  return svg;
}

export class AnalysisBoard {
  constructor(workspace) {
    this.w = workspace;
    this.h = workspace.h;
    this.draft = new PositionEditor();
    this.uncertain = new Set();
    this.flipped = false;
  }
  open() {
    this.w.activity = {kind:'analysis'};
    this.w.flipped = this.flipped;
    if (this.draft) this.w.render();
    else this.resume();
  }
  leave() {
    this.flipped = this.w.flipped;
    this.cancelScan();
  }
  refresh() {
    this.w.render({restoreFocus:true});
  }
  reset(fen) {
    this.cancelScan();
    this.draft = new PositionEditor(fen);
    this.selected = this.tool = this.input = this.message = null;
    this.image = false;
    this.uncertain.clear();
    this.refresh();
  }
  edit() {
    this.w.stopPuzzleAnalysis();
    this.w.selected = this.w.promotionPending = null;
    this.reset(this.game.chess.fen());
  }
  applyFen(play) {
    let draft;
    try {
      draft = checkedPosition(this.input ?? this.draft.fen());
    } catch (error) {
      this.message = error.message;
      return this.refresh();
    }
    const fen = draft.fen();
    if (!play) return this.reset(fen);
    if (this.game?.chess.fen()!==fen) {
      this.game = {initialFen:fen,chess:new Chess(fen),line:[],index:0,notation:[],branches:new Map()};
    }
    this.resume();
  }
  resume() {
    this.cancelScan();
    this.draft = this.input = this.selected = this.tool = this.message = null;
    this.w.puzzleAnalysis = this.game;
    this.w.scrollToTop(true);
    this.w.analysisRequest = this.w.requestPuzzleAnalysis();
  }
  change() {
    this.cancelScan();
    this.selected = this.input = this.message = null;
    this.refresh();
  }
  place(sq,code,from) {
    this.draft.put(sq,code,from);
    this.uncertain.delete(sq);
    this.uncertain.delete(from);
    this.change();
  }
  pick(sq) {
    if (this.tool) return this.place(sq,this.tool==='erase'?null:this.tool);
    if (this.selected && sq!==this.selected) return this.place(sq,this.draft.pieces.get(this.selected),this.selected);
    this.selected = this.selected!==sq && this.draft.pieces.has(sq)?sq:null;
    this.refresh();
  }
  choose(code) {
    this.selected = null;
    this.tool = this.tool===code?null:code;
    this.refresh();
  }
  // Pointer events cover mouse, pen and touch. Hit-test in viewport coordinates
  // so board flipping and the review's scaled layout need no coordinate hacks.
  pickup(event,code,from) {
    if (from && event.button===2) {
      event.preventDefault();
      this.place(from,null);
      return;
    }
    if (!code || event.button!==0 || !event.isPrimary) return;
    const w = this.w, doc = w.doc, view = doc.defaultView;
    w.cancelBoardInput?.();
    const source = event.currentTarget;
    const board = w.boardElement || w.root.querySelector('.learn-board');
    let ghost, target;
    const move = e=>{
      if (e.pointerId!==event.pointerId) return;
      if (!ghost) {
        if (Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<5) return;
        ghost = w.makePiece(code.toLowerCase(),colorOf(code));
        ghost.classList.add('setup-drag');
        ghost.style.width = ghost.style.height = board.getBoundingClientRect().width/8+'px';
        doc.body.append(ghost);
        source.classList.add('setup-source');
      }
      ghost.style.left = e.clientX+'px';
      ghost.style.top = e.clientY+'px';
      target?.classList.remove('setup-over');
      const cell = doc.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]');
      target = cell && board.contains(cell)?cell:null;
      target?.classList.add('setup-over');
    };
    const cleanup = ()=>{
      view.removeEventListener('pointermove',move);
      view.removeEventListener('pointerup',up);
      view.removeEventListener('pointercancel',cleanup);
      view.removeEventListener('blur',cleanup);
      ghost?.remove();
      source.classList.remove('setup-source');
      target?.classList.remove('setup-over');
      w.cancelBoardInput = null;
    };
    const up = e=>{
      if (e.pointerId!==event.pointerId) return;
      move(e);
      cleanup();
      if (!ghost) return; // Normal click selects the tool or square.
      if (target?.dataset.square===from) return this.refresh();
      if (from || target) this.place(target?.dataset.square,code,from);
      else this.refresh();
    };
    view.addEventListener('pointermove',move);
    view.addEventListener('pointerup',up);
    view.addEventListener('pointercancel',cleanup);
    view.addEventListener('blur',cleanup);
    w.cancelBoardInput = cleanup;
  }
  cancelScan() {
    this.worker?.terminate();
    this.worker = null;
    this.w.doc.defaultView.clearTimeout(this.timeout);
  }
  scan(file) {
    if (!file) return;
    this.cancelScan();
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>16*1024*1024) {
      this.message = 'Choose a PNG, JPEG or WebP image up to 16 MB.';
      return this.refresh();
    }
    const fail = ()=>{
      this.cancelScan();
      this.message = 'Could not read the image. Try a clear screenshot of a flat board.';
      this.refresh();
    };
    try {
      const worker = this.worker = new this.w.doc.defaultView.Worker(new URL('./scan-worker.js',import.meta.url),{type:'module'});
      worker.onmessage = ({data})=>{
        if (this.worker!==worker) return;
        if (!data || data.error) return fail();
        this.cancelScan();
        this.draft = new PositionEditor(data.placement+' w - - 0 1');
        this.uncertain = new Set(data.uncertain);
        this.tool = null;
        this.image = true;
        this.warning = !data.reliable;
        this.change();
      };
      worker.onerror = ()=>{ if (this.worker===worker) fail(); };
      this.timeout = this.w.doc.defaultView.setTimeout(fail,30000);
      worker.postMessage(file);
      this.message = null;
      this.refresh();
    } catch { fail(); }
  }
  rotateImage() {
    this.draft = new PositionEditor(flipPlacement(this.draft.fen().split(' ')[0])+' '+this.draft.turn+' - - 0 1');
    this.uncertain = new Set([...this.uncertain].map(s=>'hgfedcba'['abcdefgh'.indexOf(s[0])]+(9-Number(s[1]))));
    this.change();
  }
  button(label,action,key,attrs={}) {
    const button = this.w.button(label,action,{'data-focus':'study-'+label,...attrs});
    if (key) button.prepend(icon(this.w.doc,key));
    return button;
  }
  copy(label,text) {
    return this.button(label,async event=>{
      const button = event.currentTarget;
      const node = button.lastChild;
      try {
        await this.w.doc.defaultView.navigator.clipboard.writeText(text());
        node.textContent = 'Copied';
      } catch { node.textContent = 'Copy failed'; }
      this.w.doc.defaultView.setTimeout(()=>node.textContent=label,1500);
    },'copy');
  }
  view() {
    const w = this.w, h = this.h, d = this.draft, a = this.game;
    const board = d ? w.board(d.fen(),{editor:this}) :
      w.board(a.chess.fen(),{interactive:true,last:a.line[a.index-1]});
    if (!d) board.classList.add('has-puzzle-analysis');
    return h('div',{class:'learn-study study-board'},board,
      h('section',{class:'study-panel'},
        h('div',{class:'study-row study-head'},w.heading(d?'Set up position':this.positionTitle()),
          this.button('Flip board',()=>w.flipBoard(),'flip')),
        ...(d?this.setupView():this.playView())));
  }
  setupView() {
    const h = this.h, w = this.w, d = this.draft;
    const pieces = [...'KQRBNPkqrbnp'].map(code=>{
      const label = pieceLabel(code);
      const img = w.makePiece(code.toLowerCase(),colorOf(code));
      img.draggable = false;
      return h('button',{type:'button',title:label,'aria-label':label,'aria-pressed':String(this.tool===code),
        'data-focus':'piece-'+code,onpointerdown:e=>this.pickup(e,code),onclick:()=>this.choose(code)},img);
    });
    const fen = h('input',{type:'text','aria-label':'FEN','data-focus':'study-fen',spellcheck:'false',maxlength:160,
      value:this.input??d.fen(),oninput:e=>{this.input=e.target.value;},onfocus:e=>e.target.select(),
      onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();this.applyFen(false);}}});
    const file = h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:true,
      onchange:e=>this.scan(e.target.files[0])});
    const ep = d.possibleEp();
    return [
      h('div',{class:'study-block'},
        h('div',{class:'study-palette'},pieces),
        h('div',{class:'study-row study-tools'},
          this.button('Eraser',()=>this.choose('erase'),'erase',{'aria-pressed':String(this.tool==='erase')}),
          this.button('Clear board',()=>this.reset(EMPTY)),
          this.button('Start position',()=>this.reset(DEFAULT_POSITION)))),
      h('div',{class:'study-block study-options'},
        h('div',{class:'study-row'},h('strong',{},'Side to move'),
          h('div',{class:'study-switch'},['w','b'].map(c=>this.button(side(c),()=>{
            if(d.turn!==c){d.turn=c;d.ep='-';this.change();}
          },null,{'aria-pressed':String(d.turn===c)})))),
        h('div',{class:'study-row'},h('strong',{},'Castling'),
          h('div',{class:'study-rights'},[...'KQkq'].map(r=>{
            const color = side(colorOf(r));
            const label = r.toLowerCase()==='k'?'O-O':'O-O-O';
            return this.button(label,()=>{
              d.rights = [...'KQkq'].filter(k=>d.rights.includes(k)!==(k===r)).join('');
              this.change();
            },null,{'data-focus':'castle-'+r,'data-side':colorOf(r),title:color+' '+label,'aria-label':color+' '+label,
              'aria-pressed':String(d.rights.includes(r)),disabled:!d.canCastle(r)});
          }))),
        ep.length>0 && h('label',{class:'study-row'},h('strong',{},'En passant'),
          h('select',{'aria-label':'En passant',onchange:e=>{d.ep=e.target.value;if(d.ep!=='-')d.half='0';this.change();}},
            ['-',...ep].map(s=>h('option',{value:s,selected:d.ep===s},s==='-'?'None':s))))),
      h('div',{class:'study-block'},
        h('div',{class:'study-row'},h('strong',{},'FEN'),this.copy('Copy FEN',()=>fen.value)),
        h('div',{class:'study-row study-input'},fen,this.button('Load',()=>this.applyFen(false))),
        h('div',{class:'study-row study-imports'},file,
          this.worker?this.button('Cancel scan',()=>{this.cancelScan();this.refresh();}):
            this.button('Load from image',()=>file.click(),'image'),
          this.image?this.button('Rotate position',()=>this.rotateImage()):
            w.embedded?.fen && this.button('Review position',()=>this.reset(w.embedded.fen),null,{title:'Use the position from Game Review'}))),
      this.message && h('div',{class:'study-error',role:'alert'},this.message),
      h('div',{class:'study-row study-actions'},
        this.game && this.button('Cancel',()=>this.resume()),
        this.button('Start analysis',()=>this.applyFen(true),null,{class:'learn-button study-primary',disabled:!!this.worker})),
      h('div',{class:'study-note',role:'status'},this.worker?'Reading the board on this device…':
        this.image?(this.warning?'Some pieces may be wrong. ':'')+'Check the position, orientation, turn and castling rights.':
        'Drag pieces onto the board or select a piece and click a square. Drag off the board to remove.')
    ];
  }

  recordMove(move) {
    const a = this.game;
    if (a.line[a.index]===move.lan) {
      a.index++;
      return;
    }
    const prefix = a.line.slice(0,a.index);
    if (a.index<a.line.length) {
      // A fork keeps the old continuation available at the branching point.
      a.branches.set([...prefix,a.line[a.index]].join(' '),{line:a.line,notation:a.notation});
    }
    const saved = a.branches.get([...prefix,move.lan].join(' '));
    a.line = saved?.line || [...prefix,move.lan];
    a.notation = saved?.notation || [...a.notation.slice(0,a.index),move.san];
    a.index++;
  }
  positionTitle() {
    const c = this.game.chess;
    if (c.isCheckmate()) return 'Checkmate';
    if (c.isStalemate()) return 'Stalemate';
    if (c.isDraw()) return 'Draw';
    return side(c.turn())+(c.isCheck()?' in check':' to move');
  }
  playView() {
    const w = this.w, h = this.h, a = this.game;
    const start = a.initialFen.split(' '), offset = start[1]==='b'?1:0;
    const step = index=>w.stepPuzzleAnalysis(index);
    const moves = a.notation.map((san,i)=>{
      const ply = i+offset, number = Number(start[5])+Math.floor(ply/2);
      const prefix = ply%2===0?number+'. ':i===0?number+'… ':'';
      return this.button(prefix+san,()=>step(i+1),null,{'data-focus':'ply-'+i,'aria-current':a.index===i+1?'step':null});
    });
    const path = a.line.slice(0,a.index);
    const alternatives = [...a.branches.values()].filter(b=>b.line.length>a.index && b.line[a.index]!==a.line[a.index] &&
      path.every((move,i)=>move===b.line[i]));
    const otherMoves = [...new Map(alternatives.map(b=>[b.line[a.index],b.notation[a.index]]))];
    const controls = [['First position','first',0],['Previous position','previous',a.index-1],
      ['Next position','next',a.index+1],['Last position','last',a.line.length]].map(([label,key,index])=>
      this.button('',()=>step(index),key,{title:label,'aria-label':label,'data-focus':key,
        disabled:index===a.index || index<0 || index>a.line.length}));
    return [
      h('div',{class:'study-block study-engine'},
        h('div',{class:'study-row'},h('strong',{},'Stockfish'),h('span',{class:'study-score','aria-live':'polite'})),
        h('div',{class:'study-pv'}),
        this.button('Play best move',()=>{if(a.best)w.submitMove(a.best);},null,{class:'learn-button study-best',disabled:true}),
        this.button('Retry analysis',()=>{w.releaseAnalysisEngine();w.analysisRequest=w.requestPuzzleAnalysis();},null,
          {class:'learn-button puzzle-analysis-retry',hidden:!a.error})),
      h('div',{class:'study-block'},
        h('div',{class:'study-row'},h('strong',{},'Moves'),h('span',{class:'study-count'},a.index+' / '+a.line.length)),
        h('div',{class:'study-moves'},moves.length?moves:'Move either by dragging or clicking a piece and its destination.'),
        otherMoves.length>0 && h('div',{class:'study-branches'},'Other lines ',otherMoves.map(([lan,san])=>this.button(san,()=>w.submitMove(lan)))),
        h('div',{class:'study-row study-controls'},controls)),
      h('div',{class:'study-row study-exports'},
        this.copy('Copy FEN',()=>a.chess.fen()),
        this.copy('Copy PGN',()=>{
          const c = new Chess(a.initialFen);
          for (const move of a.line) c.move(move);
          return c.pgn();
        })),
      this.button('Edit position',()=>this.edit(),null,{class:'learn-button study-primary'})
    ];
  }
  paint() {
    const a = this.game, root = this.w.root;
    const panel = root.querySelector('.study-engine');
    if (!panel) return;
    const score = a.score;
    const status = a.error?'Unavailable':a.pending?'Thinking…':a.chess.isCheckmate()?'#':
      score?.mate!=null?(score.mate<0?'−':'')+'M'+Math.abs(score.mate):
      (score?.cp>0?'+':'')+((score?.cp||0)/100).toFixed(2);
    panel.querySelector('.study-score').textContent = status;
    panel.querySelector('.study-pv').textContent = a.error || (a.pending?'Depth target '+(this.w.settings().engineDepth||16):
      a.pv || (a.chess.isGameOver()?this.positionTitle():''));
    panel.querySelector('.study-best').disabled = !a.best;
  }
  variation(result) {
    const a = this.game, c = new Chess(a.chess.fen()), line = [];
    for (const move of (result.pv || a.best || '').split(' ').slice(0,8)) {
      if (!move) break;
      try { line.push(c.move(move).san); } catch { break; }
    }
    a.pv = line.join('  ');
  }
}
