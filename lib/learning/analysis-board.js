import {Chess, DEFAULT_POSITION} from '../chess.js';
import {PositionEditor, checkedPosition, colorOf, EMPTY} from './position-editor.js';
import {playUci} from './content.js';
import {COACHES, engineOptions, searchPlan, chooseMove, scoreValue} from './coaches.js';
import {CoachPortrait} from './coach-portrait.js';
import {explainMove, explanationPv} from '../move-explanation.js';
import {coachPicker, coachReply, coachVoice} from './coach-voice.js';

const names = {K:'king', Q:'queen', R:'rook', B:'bishop', N:'knight', P:'pawn'};
const side = color => color==='w'?'White':'Black';
const pieceLabel = code => side(colorOf(code))+' '+names[code.toUpperCase()];
const icons = {
  flip:'M3 7h17l-4-4M21 17H4l4 4', copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  erase:'M3 14 14 3l7 7-11 11H9zM8 9l7 7M10 21h11',
  image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.1',
  first:'M6 5v14M18 5l-7 7 7 7', previous:'M15 5l-7 7 7 7',
  next:'M9 5l7 7-7 7', last:'M18 5v14M6 5l7 7-7 7', done:'M4 13l5 5L20 7',
  back:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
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
    this.coach = COACHES[0];
    this.portrait = new CoachPortrait(workspace);
  }
  // Coach games explain moves already made, without showing the engine's next move.
  get playing() { return !this.draft && !!this.match; }
  open({position,game}) {
    this.w.activity = {kind:'analysis'};
    if (game) {
      // Analyse a copy so variations and takebacks cannot change the coach game.
      const copy = this.newGame(game.initialFen);
      copy.line = game.line.slice();
      copy.moves = game.moves.slice();
      copy.index = game.index;
      for (const move of copy.line.slice(0,copy.index)) playUci(copy.chess,move);
      this.game = copy;
      return this.resume();
    }
    this.w.flipped = this.flipped;
    if (position && this.draft && position!==this.draft.fen()) {
      this.draft = new PositionEditor(position);
      this.message = this.playAs = null;
      this.w.flipped = this.side==='b';
    }
    if (this.draft) this.w.render();
    else this.resume();
  }
  leave() {
    if (this.match) this.cancelCoachTurn();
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
    this.returnFlipped = this.w.flipped;
    this.w.stopPuzzleAnalysis();
    this.w.selected = this.w.promotionPending = null;
    this.reset(this.game.chess.fen());
  }
  checkedFen() {
    try {
      return checkedPosition(this.input ?? this.draft.fen()).fen();
    } catch (error) {
      this.message = error.message;
      this.refresh();
      return null;
    }
  }
  // Pasting a complete position loads it at once. Enter also reports what is wrong with it.
  typeFen(value) {
    this.input = value;
    try { checkedPosition(value); } catch { return; }
    this.reset(value.trim().replace(/\s+/g,' '));
  }
  newGame(fen) {
    return {initialFen:fen,chess:new Chess(fen),line:[],index:0,moves:[],branches:new Map()};
  }
  startAnalysis() {
    const fen = this.checkedFen();
    if (!fen) return;
    if (this.match || this.game?.chess.fen()!==fen) this.game = this.newGame(fen);
    this.match = null;
    this.resume();
  }
  // Play whoever is to move unless the user chose a side.
  get side() { return this.playAs || this.draft.turn; }
  startMatch() {
    const fen = this.checkedFen();
    if (!fen) return;
    this.match = {coach:this.coach,color:this.side,replies:[],phrases:[]};
    this.game = this.newGame(fen);
    this.w.flipped = this.match.color==='b';
    this.portrait.feel('neutral');
    this.resume();
  }
  // Moving a piece while choosing a coach starts the game with that move.
  openWith(move) {
    if (this.w.page!=='play') return;
    this.startMatch();
    if (this.playing) this.w.submitMove(move);
  }
  cancelCoachTurn() {
    this.match.thinking = null;
    this.w.cancelPuzzleReply();
    this.w.cancelBoardInput?.();
    this.w.selected = this.w.promotionPending = null;
  }
  endMatch() {
    this.cancelCoachTurn();
    this.returnFlipped = this.w.flipped;
    this.playAs = this.match.color;
    this.coach = this.match.coach;
    this.w.stopPuzzleAnalysis();
    this.portrait.feel('neutral');
    this.portrait.look('center');
    this.reset(this.game.initialFen);
  }
  analyseMatch() {
    return this.w.navigate('analysis',{game:this.game});
  }
  canPlay() {
    const a = this.game, m = this.match;
    return a.index===a.line.length && !m.thinking && !this.w.pendingOpponent && a.chess.turn()===m.color && !a.chess.isGameOver();
  }
  takeBackLength() {
    const a = this.game, start = a.initialFen.split(' ')[1]==='w'?0:1;
    const own = ply=>((ply+start)%2===0?'w':'b')===this.match.color;
    let length = a.line.length-1;
    while (length>=0 && !own(length)) length--;
    return length;
  }
  takeBack() {
    const a = this.game, length = this.takeBackLength();
    if (length<0) return;
    Object.assign(this.match,{thinking:null,done:false,score:null,error:null});
    a.line = a.line.slice(0,length);
    a.moves = a.moves.slice(0,length);
    this.match.replies.length = length;
    this.match.phrases.length = length;
    a.branches.clear();
    this.w.stepPuzzleAnalysis(length);
  }
  async playCoach() {
    const w = this.w, a = this.game, m = this.match, over = a.chess.isGameOver();
    a.pending = a.best = a.score = a.error = null;
    const due = !m.thinking && !m.error && a.index===a.line.length && a.chess.turn()!==m.color && !over;
    const turn = {fen:a.chess.fen()};
    if (due) m.thinking = turn;
    if (m.thinking && a.index===a.line.length && !w.pendingOpponent) {
      w.beginOpponentReply(m.thinking.fen,m.color);
    }
    this.portrait.look(m.thinking?'left':'center');
    if (over && a.index===a.line.length) this.reactToResult();
    w.render({preservePickup:true});
    if (!due) return;
    const valid = ()=>this.match===m && m.thinking===turn && w.puzzleAnalysis===a && !w.closed && !w.closing;
    // A short, uneven pause keeps an instant engine reply readable.
    const pause = new Promise(done=>w.doc.defaultView.setTimeout(done,w.interfaceMotionEnabled()?500+Math.random()*700:0));
    try {
      const engine = await w.getAnalysisEngine();
      if (!valid()) return;
      if (m.engine!==engine) {
        await engine.setOptions(engineOptions(m.coach));
        m.engine = engine;
      }
      const {depth,lines} = searchPlan(m.coach);
      if (!valid()) return;
      const result = await engine.analyse(turn.fen,depth,lines,{initialFen:a.initialFen,moves:[...a.line]});
      await pause;
      if (!valid()) return;
      if (a.index!==a.line.length) {
        // The user looked back through the game while the coach was thinking.
        a.chess.load(a.initialFen);
        for (const move of a.line) playUci(a.chess,move);
        a.index = a.line.length;
      }
      const move = playUci(a.chess,chooseMove(m.coach,result));
      m.thinking = null;
      // Limited strength and deliberate slips can choose a different line
      // from Stockfish's first choice. Never attach that choice to the reply.
      const line = result.lines?.find(l=>l?.pv?.split(' ')[0]===move.lan);
      const pv = explanationPv(line || result)?.split(' ');
      if (pv?.[0]===move.lan) m.replies[a.index] = pv.slice(1).join(' ');
      this.recordMove(move);
      this.reactToScore(result.score);
      const reply = w.pendingOpponent;
      if (a.chess.isGameOver()) this.cancelCoachTurn();
      else if (reply) {
        reply.fen = a.chess.fen();
        reply.targets = null;
      }
      if (a.chess.get(w.selected)?.color!==m.color) w.selected = null;
      w.onPuzzleMove(move.san);
      this.playCoach();
      this.portrait.speak();
      await w.animatePuzzleReply(move.lan);
      if (reply && w.pendingOpponent===reply) w.settleOpponentReply(reply,true);
    } catch {
      if (!valid()) return;
      this.cancelCoachTurn();
      m.error = true;
      w.releaseAnalysisEngine();
      this.refresh();
    }
  }
  retryCoach() {
    this.match.error = null;
    this.playCoach();
  }
  reactToScore(score) {
    if (!score) return;
    const m = this.match, now = scoreValue(score), change = now-(m.score??now);
    m.score = now;
    if (change>=150) this.portrait.feel('happy','nod');
    else if (change<=-150) this.portrait.feel(now<-300?'sad':'surprised');
    else this.portrait.feel(now<-300?'skeptical':now>400?'happy':'neutral');
  }
  reactToResult() {
    if (this.match.done) return;
    this.match.done = true;
    const c = this.game.chess;
    if (!c.isCheckmate()) this.portrait.feel('skeptical','shrug');
    else if (c.turn()===this.match.color) this.portrait.feel('happy','nod');
    else this.portrait.feel('sad','shake');
  }
  resume() {
    this.cancelScan();
    if (this.match) this.match.thinking = this.match.error = null;
    this.draft = this.input = this.selected = this.tool = this.message = null;
    this.w.puzzleAnalysis = this.game;
    this.w.scrollToTop(true);
    this.w.analysisRequest = this.w.requestPuzzleAnalysis();
  }
  back() {
    this.w.flipped = this.returnFlipped;
    this.w.selected = this.w.promotionPending = null;
    this.resume();
  }
  change() {
    this.cancelScan();
    this.selected = this.input = this.message = null;
    this.refresh();
  }
  place(sq,code,from) {
    const previous = this.draft.put(sq,code,from);
    this.uncertain.delete(sq);
    this.uncertain.delete(previous);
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
    if (!event.isPrimary) return;
    if (from && event.button===2) return this.sweep(event,null);
    if (event.button!==0) return;
    if (from && this.tool) {
      return this.sweep(event,this.tool==='erase'?null:this.tool);
    }
    if (!code) return;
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
  // Update just the touched squares until release. A full render ends the gesture.
  sweep(event,code) {
    event.preventDefault();
    const w = this.w, doc = w.doc, view = doc.defaultView;
    w.cancelBoardInput?.();
    this.cancelScan();
    const board = w.boardElement || w.root.querySelector('.learn-board');
    const button = event.button===2?2:1;
    let last = event;
    const paint = (x,y)=>{
      const cell = doc.elementFromPoint(x,y)?.closest('[data-square]');
      if (!cell || !board.contains(cell)) return;
      const sq = cell.dataset.square;
      if (this.uncertain.delete(sq)) cell.classList.remove('setup-uncertain');
      if ((this.draft.pieces.get(sq)??null)===code) return;
      const previous = this.draft.put(sq,code);
      if (previous) {
        const source = board.querySelector('[data-square='+previous+']');
        source.querySelector('img')?.remove();
        source.classList.remove('setup-uncertain');
        this.uncertain.delete(previous);
      }
      cell.querySelector('img')?.remove();
      if (code) {
        const image = w.makePiece(code.toLowerCase(),colorOf(code));
        image.draggable = false;
        cell.prepend(image);
      }
    };
    const extend = e=>{
      // A fast stroke can skip squares between two events.
      const dx = e.clientX-last.clientX, dy = e.clientY-last.clientY;
      const steps = Math.max(1,Math.ceil(Math.hypot(dx,dy)/(board.getBoundingClientRect().width/24||1)));
      for (let i=1;i<=steps;i++) paint(last.clientX+dx*i/steps,last.clientY+dy*i/steps);
      last = e;
    };
    const move = e=>{
      if (e.pointerId!==event.pointerId) return;
      if (event.buttons && !(e.buttons&button)) return up(e);
      extend(e);
    };
    const cleanup = ()=>{
      view.removeEventListener('pointermove',move);
      view.removeEventListener('pointerup',up);
      view.removeEventListener('pointercancel',up);
      view.removeEventListener('blur',up);
      w.cancelBoardInput = null;
    };
    const up = e=>{
      if (e.pointerId!=null && e.pointerId!==event.pointerId) return;
      if (e.type==='pointerup') extend(e);
      cleanup();
      this.change();
    };
    view.addEventListener('pointermove',move);
    view.addEventListener('pointerup',up);
    view.addEventListener('pointercancel',up);
    view.addEventListener('blur',up);
    w.cancelBoardInput = cleanup;
    paint(event.clientX,event.clientY);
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
        // Show the board the way the image does.
        this.w.flipped = !!data.flipped;
        this.change();
      };
      worker.onerror = ()=>{ if (this.worker===worker) fail(); };
      this.timeout = this.w.doc.defaultView.setTimeout(fail,30000);
      worker.postMessage(file);
      this.message = null;
      this.refresh();
    } catch { fail(); }
  }
  button(label,action,key,attrs={}) {
    const button = this.w.button(label,action,{'data-focus':'study-'+label,...attrs});
    if (key) button.prepend(icon(this.w.doc,key));
    return button;
  }
  iconButton(label,action,key,attrs={}) {
    const button = this.w.button('',action,{'data-focus':'study-'+label,title:label,'aria-label':label,class:'learn-button study-icon',...attrs});
    button.append(icon(this.w.doc,key));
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
    const w = this.w, h = this.h, d = this.draft;
    const flip = w.page==='analysis' && this.iconButton('Flip board',()=>w.flipBoard(),'flip');
    const body = d ? (w.page==='play'?this.coachView():this.setupView(flip)) :
      this.match ? this.matchView() : [
        h('div',{class:'study-row study-head'},w.heading(this.positionTitle()),flip),...this.playView()];
    return h('div',{class:'learn-study study-board'},this.boardView(),
      h('section',{class:'study-panel'},...body));
  }
  boardView() {
    const w = this.w, d = this.draft, a = this.game;
    if (d) {
      if (w.page==='play') try {
        return w.board(checkedPosition(d.fen()).fen(),{interactive:d.turn===this.side});
      } catch {
        const preview = w.board(d.fen(),{editor:this});
        // The embedded layout moves the squares into its own board.
        for (const cell of preview.querySelectorAll('[data-square]')) cell.inert = true;
        return preview;
      }
      return w.board(d.fen(),{editor:this});
    }
    const board = w.board(a.chess.fen(),{interactive:!this.match || !!w.pendingOpponent || this.canPlay(),last:a.line[a.index-1]});
    if (!this.match) board.classList.add('has-puzzle-analysis');
    return board;
  }
  // Keep the coach's iframe where it is and swap everything around it. Returns false
  // when the previous panel has no live coach to keep.
  updateAround(previous,view) {
    const stage = previous?.querySelector('.coach-stage'), next = view.querySelector('.coach-stage');
    if (!next) return false;
    const live = this.portrait.node;
    if (!stage?.contains(live)) {
      next.prepend(live);
      this.portrait.show(this.playing?this.match.coach:this.coach);
      return false;
    }
    const study = stage.closest('.study-board'), panel = stage.parentElement, fresh = [...next.parentElement.children];
    study.querySelector(':scope > .learn-board-column')?.remove();
    study.prepend(view.querySelector('.learn-board-column'));
    for (const child of [...panel.children]) if (child!==stage) child.remove();
    stage.before(...fresh.slice(0,fresh.indexOf(next)));
    stage.after(...fresh.slice(fresh.indexOf(next)+1));
    for (const child of [...stage.children]) if (child!==live) child.remove();
    stage.append(...next.children);
    stage.className = next.className;
    this.portrait.show(this.playing?this.match.coach:this.coach);
    return true;
  }
  setupView(flip) {
    const h = this.h, w = this.w, d = this.draft;
    const pieces = [...'KQRBNPkqrbnp'].map(code=>{
      const label = pieceLabel(code);
      const img = w.makePiece(code.toLowerCase(),colorOf(code));
      img.draggable = false;
      return h('button',{type:'button','aria-label':label,'aria-pressed':String(this.tool===code),
        'data-focus':'piece-'+code,onpointerdown:e=>this.pickup(e,code),onclick:()=>this.choose(code)},img);
    });
    const fen = h('input',{type:'text','aria-label':'FEN','data-focus':'study-fen',spellcheck:'false',maxlength:160,
      value:this.input??d.fen(),oninput:e=>this.typeFen(e.target.value),onfocus:e=>e.target.select(),
      onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();const fen=this.checkedFen();if(fen)this.reset(fen);}}});
    const file = h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:true,
      onchange:e=>this.scan(e.target.files[0])});
    const ep = d.possibleEp();
    return [
      h('div',{class:'study-block'},
        h('div',{class:'study-note'},'Select a piece, then drag to fill squares. Right-drag to erase.'),
        h('div',{class:'study-palette'},pieces),
        h('div',{class:'study-row study-edit-tools'},
          this.button('Eraser',()=>this.choose('erase'),'erase',{'aria-pressed':String(this.tool==='erase')}),
          this.button('Clear board',()=>this.reset(EMPTY)),
          this.button('Start position',()=>this.reset(DEFAULT_POSITION)),flip)),
      h('div',{class:'study-block study-options'},
        h('div',{class:'study-row'},h('strong',{},'Side to move'),
          this.sides(d.turn,c=>{if(d.turn!==c){d.turn=c;d.ep='-';this.change();}})),
        this.castlingOptions(),
        ep.length>0 && h('label',{class:'study-row'},h('strong',{},'En passant'),
          h('select',{'aria-label':'En passant',onchange:e=>{d.ep=e.target.value;if(d.ep!=='-')d.half='0';this.change();}},
            ['-',...ep].map(s=>h('option',{value:s,selected:d.ep===s},s==='-'?'None':s))))),
      h('div',{class:'study-block'},
        h('div',{class:'study-row study-input'},h('strong',{},'FEN'),fen,this.iconButton('Copy FEN',async event=>{
          const button = event.currentTarget;
          try { await w.doc.defaultView.navigator.clipboard.writeText(fen.value); } catch { return; }
          button.replaceChildren(icon(w.doc,'done'));
          w.doc.defaultView.setTimeout(()=>button.replaceChildren(icon(w.doc,'copy')),1500);
        },'copy')),
        h('div',{class:'study-row study-imports'},file,
          this.worker?this.button('Cancel scan',()=>{this.cancelScan();this.refresh();}):
            this.button('Load from image',()=>file.click(),'image'),
          w.embedded?.fen && this.button('Review position',()=>this.reset(w.embedded.fen),null,{title:'Use the position from Game Review'}))),
      ...this.problem(),
      (this.worker || this.image) && h('div',{class:'study-note',role:'status'},this.worker?'Reading the board on this device…':
        (this.warning?'Some pieces may be wrong. ':'')+'Check the position, turn and castling rights.'),
      this.startRow('Start analysis',()=>this.startAnalysis())
    ];
  }
  castlingOptions() {
    const h = this.h, d = this.draft;
    const checkbox = r=>h('label',{},h('input',{type:'checkbox','data-focus':'castle-'+r,
      'aria-labelledby':'castle-'+colorOf(r)+' castle-'+(r.toLowerCase()==='k'?'kingside':'queenside'),
      checked:d.rights.includes(r),disabled:!d.canCastle(r),onchange:e=>{
        d.rights = [...'KQkq'].filter(k=>k===r?e.target.checked:d.rights.includes(k)).join('');
        this.change();
      }}));
    return h('div',{class:'study-rights',role:'group','aria-labelledby':'castle-heading','aria-describedby':'castle-help'},
      h('strong',{id:'castle-heading'},'Castling rights'),
      h('span',{id:'castle-kingside'},'Kingside'),h('span',{id:'castle-queenside'},'Queenside'),
      h('span',{id:'castle-w'},'White'),checkbox('K'),checkbox('Q'),
      h('span',{id:'castle-b'},'Black'),checkbox('k'),checkbox('q'),
      h('div',{class:'study-note',id:'castle-help'},'Check each side where the king and rook have never moved.'));
  }
  problem() { return this.message ? [this.h('div',{class:'study-error',role:'alert'},this.message)] : []; }
  startRow(label,action) {
    const editing = this.game && this.w.page==='analysis';
    const unchanged = editing && !this.match && !this.worker && this.draft.fen()===this.game.chess.fen();
    const back = this.match?'Back to game':'Back to analysis';
    if (unchanged) return this.h('div',{class:'study-row study-actions'},
      this.button(back,()=>this.back(),'back',{class:'learn-button study-primary'}));
    return this.h('div',{class:'study-row study-actions'},
      this.game && this.button(back,()=>this.back(),'back'),
      this.button(editing?'Analyse new position':label,action,null,{class:'learn-button study-primary',disabled:!!this.worker}));
  }
  sides(current,choose) {
    return this.h('div',{class:'study-switch'},['w','b'].map(c=>
      this.button(side(c),()=>choose(c),null,{'data-side':c,'aria-pressed':String(current===c)})));
  }
  coachView() {
    const h = this.h, coach = this.coach;
    return [
      this.stage(coach,h('p',{},coach.about)),
      h('div',{class:'coach-roster',role:'group','aria-label':'Coaches'},COACHES.map(c=>
        h('button',{type:'button','data-coach-name':c.name,title:c.name,'aria-label':c.name+', '+c.rating,'aria-pressed':String(c===coach),'data-focus':'coach-'+c.id,
          onclick:()=>{if(this.coach===c)this.portrait.greet();this.coach=c;this.refresh();}},
          h('img',{src:this.w.url('data/coaches-anim/thumbnails/'+c.id+'.svg'),alt:'',draggable:'false'}),h('span',{},c.rating)))),
      h('div',{class:'study-row coach-side',role:'group','aria-label':'You play as'},h('strong',{},'You play as'),
        this.sides(this.side,c=>{this.playAs=c;this.w.flipped=c==='b';this.refresh();}),
        this.draft.fen()!==DEFAULT_POSITION && this.button('Start position',()=>{
          this.w.flipped=this.playAs==='b';
          this.reset(DEFAULT_POSITION);
        })),
      ...this.problem(),
      this.startRow('Start game',()=>this.startMatch())
    ];
  }
  stage(coach,...copy) {
    const h = this.h;
    return h('div',{class:'coach-stage'+(this.playing?' is-playing':'')},
      h('div',{class:'coach-copy'},
        !this.playing && h('h2',{'data-coach-name':coach.name},coach.name),
        !this.playing && h('span',{class:'coach-rating'},coach.rating),...copy));
  }
  result() {
    const c = this.game.chess;
    if (!c.isCheckmate()) return c.isStalemate()?'Stalemate':'Draw';
    return c.turn()===this.match.color?'Checkmate. You lost.':'Checkmate. You won!';
  }
  matchView() {
    const h = this.h, a = this.game, m = this.match, over = a.chess.isGameOver() && a.index===a.line.length;
    const history = a.index<a.line.length;
    const status = history?'Looking back':m.error?'The coach could not move.':over?this.result():
      m.thinking?'Thinking…':!a.index?'Make your first move on the board.':null;
    const reply = a.index && (history || !status || over && a.chess.isCheckmate()) ? this.commentary() : null;
    return [
      this.stage(m.coach,
        this.button('Take back',()=>this.takeBack(),'back',{
          class:'learn-button coach-takeback',disabled:this.takeBackLength()<0}),
        h('div',{class:'coach-message'},
          status && h('p',{class:'coach-status'+(over?' is-over':''),role:'status'},status),
          reply && h('p',{class:'coach-commentary',role:'status'},reply),
          !history && m.error && this.button('Try again',()=>this.retryCoach()))),
      this.moveList(''),
      h('div',{class:'study-row study-actions'},
        this.button('New game',()=>this.endMatch(),null,{class:'learn-button'+(over?' study-primary':'')}),
        this.button('Analyse game',()=>this.analyseMatch(),null,{disabled:!a.line.length}))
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
      a.branches.set([...prefix,a.line[a.index]].join(' '),{line:a.line,moves:a.moves});
    }
    const saved = a.branches.get([...prefix,move.lan].join(' '));
    a.line = saved?.line || [...prefix,move.lan];
    a.moves = saved?.moves || [...a.moves.slice(0,a.index),move];
    a.index++;
  }
  explain(move,index,afterPv,best=false) {
    const a = this.game, m = this.match, w = this.w, language = w.explanationLanguage();
    const speaker = m && !language && coachVoice(m.coach.id,move,move.color!==m.color,index,coachPicker(m.phrases,index));
    const result = explainMove({
      beforeFen:move.before,afterFen:move.after,afterPv,
      earlierFens:a.moves.slice(Math.max(0,index-12),index).map(m=>m.before),
      category:best?'best':'played', language, workspace:w.translate,
      viewerSide:m && m.coach.id!=='nature_documentarian'?m.color:null,voice:speaker?.voice,
      draw:!best && index===a.index-1 && a.chess.isThreefoldRepetition()?'threefold':null,
    });
    const summary = speaker?.mate || (result?.generic && !best ? result.played?.text : result?.summary);
    return {move,summary:summary || move.san,focus:result?.focus,generic:!result || result.generic};
  }
  commentary() {
    const a = this.game, m = this.match, last = a.index-1, move = a.moves[last];
    const id = this.w.explanationLanguage() ? null : m.coach.id;
    const current = this.explain(move,last,m.replies[last]);
    if (move.san.endsWith('#')) return id ? current.summary : '';
    // Looking back to a player's move must never reveal the coach's next move.
    const previous = move.color!==m.color && last>0
      ? this.explain(a.moves[last-1],last-1,[move.lan,m.replies[last]].filter(Boolean).join(' ')) : null;
    return coachReply(id,current,previous,coachPicker(m.phrases,last));
  }
  positionTitle() {
    const c = this.game.chess;
    if (c.isCheckmate()) return 'Checkmate';
    if (c.isStalemate()) return 'Stalemate';
    if (c.isDraw()) return 'Draw';
    return side(c.turn())+(c.isCheck()?' in check':' to move');
  }
  moveList(empty) {
    const w = this.w, h = this.h, a = this.game;
    const start = a.initialFen.split(' '), offset = start[1]==='b'?1:0;
    const step = index=>w.stepPuzzleAnalysis(index);
    const moves = a.moves.map(({san},i)=>{
      const ply = i+offset, number = Number(start[5])+Math.floor(ply/2);
      const prefix = ply%2===0?number+'. ':i===0?number+'… ':'';
      return this.button(prefix+san,()=>step(i+1),null,{'data-focus':'ply-'+i,'aria-current':a.index===i+1?'step':null});
    });
    const path = a.line.slice(0,a.index);
    const alternatives = [...a.branches.values()].filter(b=>b.line.length>a.index && b.line[a.index]!==a.line[a.index] &&
      path.every((move,i)=>move===b.line[i]));
    const otherMoves = [...new Map(alternatives.map(b=>[b.line[a.index],b.moves[a.index].san]))];
    const controls = [['First position','first',0],['Previous position','previous',a.index-1],
      ['Next position','next',a.index+1],['Last position','last',a.line.length]].map(([label,key,index])=>
      this.button('',()=>step(index),key,{title:label,'aria-label':label,'data-focus':key,
        disabled:index===a.index || index<0 || index>a.line.length}));
    return h('div',{class:'study-block study-line'},
      h('div',{class:'study-row'},h('strong',{},'Moves'),h('span',{class:'study-count'},a.index+' / '+a.line.length)),
      h('div',{class:'study-moves'},moves.length?moves:empty),
      !this.match && otherMoves.length>0 && h('div',{class:'study-branches'},'Other lines ',otherMoves.map(([lan,san])=>this.button(san,()=>w.submitMove(lan)))),
      h('div',{class:'study-row study-controls'},controls));
  }
  playView() {
    const w = this.w, h = this.h, a = this.game;
    return [
      h('div',{class:'study-block study-engine'},
        h('div',{class:'study-row'},h('strong',{},'Stockfish'),h('span',{class:'study-score','aria-live':'polite'})),
        h('div',{class:'study-reasons','aria-live':'polite'}),
        h('div',{class:'study-pv'}),
        !a.chess.isGameOver() && this.button('Play best move',()=>{if(a.best)w.submitMove(a.best);},null,{class:'learn-button study-best study-primary',disabled:true}),
        this.button('Retry analysis',()=>{w.releaseAnalysisEngine();w.analysisRequest=w.requestPuzzleAnalysis();},null,
          {class:'learn-button puzzle-analysis-retry',hidden:!a.error})),
      this.moveList('Move either by dragging or clicking a piece and its destination.'),
      h('div',{class:'study-row study-exports'},
        this.copy('Copy FEN',()=>a.chess.fen()),
        this.copy('Copy PGN',()=>{
          const c = new Chess(a.initialFen);
          for (const move of a.line) c.move(move);
          return c.pgn();
        })),
      h('div',{class:'study-row study-actions'},
        this.button('Edit position',()=>this.edit()))
    ];
  }
  paint() {
    const a = this.game, root = this.w.root;
    const panel = root.querySelector('.study-engine');
    if (!panel) return;
    panel.setAttribute('aria-busy',String(!!a.pending));
    const score = a.score;
    const status = a.error?'Unavailable':a.pending?'Thinking…':a.chess.isCheckmate()?'#':
      score?.mate!=null?(score.mate<0?'−':'')+'M'+Math.abs(score.mate):
      (score?.cp>0?'+':'')+((score?.cp||0)/100).toFixed(2);
    panel.querySelector('.study-score').textContent = status;
    const variation = panel.querySelector('.study-pv');
    variation.textContent = a.error || (a.pending?'Depth target '+(this.w.settings().engineDepth||16):
      a.pv || (a.chess.isGameOver()?this.positionTitle():''));
    // A one-move line already appears beside its explanation.
    variation.hidden = !!a.best && variation.textContent===a.suggestion?.move.san;
    const button = panel.querySelector('.study-best');
    if (button) button.disabled = !a.best;
    const reasons = panel.querySelector('.study-reasons'), h = this.h;
    const row = (label,move,index,pv,best)=>h('div',{class:'study-reason'},
      h('strong',{},h('span',{},label),' ',h('b',{translate:'no'},move.san)),this.explain(move,index,pv,best).summary);
    const last = a.moves[a.index-1], next = a.best && a.suggestion;
    reasons.replaceChildren(...[
      last && row('Last move',last,a.index-1,next?.pv,false),
      next && row('Best move',next.move,a.index,next.pv.split(' ').slice(1).join(' '),true),
    ].filter(Boolean));
  }
  variation(result) {
    const a = this.game, c = new Chess(a.chess.fen()), line = [];
    const pv = explanationPv(result)?.split(' ') || [];
    for (const move of (pv[0]===a.best?pv:[a.best]).slice(0,8)) {
      if (!move) break;
      try { line.push(playUci(c,move)); } catch { break; }
    }
    a.suggestion = line.length ? {move:line[0],pv:line.map(m=>m.lan).join(' ')} : null;
    a.pv = line.map(m=>m.san).join('  ');
  }
}
