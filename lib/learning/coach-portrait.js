// A live coach: one rig page in an iframe, driven by its postMessage commands.
// Moving an iframe in the document reloads it, so callers must leave `node` in place.
const RIGS = 'data/coaches-anim/rigs/';
const FIT = '.coach-ctrl,.sr-only{display:none!important}body{margin:0;overflow:hidden}.coach-wrap{padding:0!important}.coach-svg{max-width:none!important;height:100vh!important}';

export class CoachPortrait {
  constructor(workspace) {
    this.w = workspace;
    this.node = workspace.h('div',{class:'coach-live','aria-hidden':'true'});
  }
  show(coach) {
    if (this.coach===coach) return;
    const view = this.w.doc.defaultView;
    view.clearTimeout(this.greeting);
    view.clearTimeout(this.speech);
    view.clearTimeout(this.timer);
    this.coach = coach;
    this.ready = false;
    const frame = this.w.h('iframe',{class:'coach-frame','data-coach-name':coach.name,title:coach.name,tabindex:'-1',scrolling:'no',src:this.w.url(RIGS+coach.rig)});
    frame.addEventListener('load',()=>{
      const doc = this.node.contains(frame) && frame.contentDocument;
      if (!doc?.head) return;
      const style = doc.createElement('style');
      style.textContent = FIT;
      doc.head.append(style);
      const svg = doc.querySelector('.coach-svg');
      svg?.setAttribute('preserveAspectRatio','xMidYMax meet');
      svg?.addEventListener('click',()=>{if(!this.w.coachGame)this.greet();});
      frame.classList.add('ready');
      this.ready = true;
      this.send('emotion',this.emotion||'neutral');
      this.send('look',this.direction||'center');
      if (!this.w.coachGame) this.greet();
      this.idle();
    });
    this.node.replaceChildren(frame);
  }
  send(coachCmd,value) {
    if (this.ready) this.node.firstChild?.contentWindow?.postMessage({coachCmd,value},'*');
  }
  greet() {
    if (!this.ready || !this.w.interfaceMotionEnabled()) return;
    const view = this.w.doc.defaultView, id = this.coach.id;
    view.clearTimeout(this.greeting);
    this.send('emotion','happy');
    // The common raise command plays each rig's own prop action. Some
    // props are toggles, others (the photo, pawn toss, drink sequence) finish unaided.
    this.send('raise',true);
    this.send('nod');
    this.greeting = view.setTimeout(()=>{
      if (['wise_grandma','life_coach','kid_prodigy','old_soviet','professor'].includes(id)) this.send('raise',false);
      this.send('emotion',this.emotion||'neutral');
      this.send('look',this.direction||'center');
    },1900);
  }
  speak() {
    if (!this.ready || !this.w.interfaceMotionEnabled()) return;
    const view = this.w.doc.defaultView;
    view.clearTimeout(this.speech);
    this.send('talk',true);
    this.speech = view.setTimeout(()=>this.send('talk',false),1450);
  }
  feel(emotion,gesture) {
    if (this.emotion!==emotion) this.send('emotion',emotion);
    this.emotion = emotion;
    if (gesture && this.w.interfaceMotionEnabled()) this.send(gesture);
  }
  look(direction) {
    if (this.direction!==direction) this.send('look',direction);
    this.direction = direction;
  }
  // Rigs run their own longer idle moments; this only adds glances between them.
  idle() {
    const view = this.w.doc.defaultView;
    view.clearTimeout(this.timer);
    this.timer = view.setTimeout(()=>{
      if (!this.node.isConnected) return;
      if (this.w.interfaceMotionEnabled() && !this.w.doc.hidden && (this.direction||'center')==='center') this.send('ambient');
      this.idle();
    },3000+Math.random()*4000);
  }
}
