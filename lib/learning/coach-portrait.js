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
    this.coach = coach;
    this.ready = false;
    const frame = this.w.h('iframe',{class:'coach-frame',title:coach.name,tabindex:'-1',scrolling:'no',src:this.w.url(RIGS+coach.rig)});
    frame.addEventListener('load',()=>{
      const doc = this.node.contains(frame) && frame.contentDocument;
      if (!doc?.head) return;
      const style = doc.createElement('style');
      style.textContent = FIT;
      doc.head.append(style);
      frame.classList.add('ready');
      this.ready = true;
      this.send('emotion',this.emotion||'neutral');
      this.send('look',this.direction||'center');
      this.idle();
    });
    this.node.replaceChildren(frame);
  }
  send(coachCmd,value) {
    if (this.ready) this.node.firstChild?.contentWindow?.postMessage({coachCmd,value},'*');
  }
  feel(emotion,gesture) {
    if (this.emotion!==emotion) this.send('emotion',emotion);
    this.emotion = emotion;
    if (gesture) this.send(gesture);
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
      if (!this.w.doc.hidden && (this.direction||'center')==='center') this.send('ambient');
      this.idle();
    },3000+Math.random()*4000);
  }
}
