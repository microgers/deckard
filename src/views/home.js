import { $, el, esc, pct } from '../ui.js';
import { state, activeCompany, SEED_ID } from '../store.js';
import { projMetrics } from './metrics.js';
import { stageProgress } from '../progress.js';
import { scoreAssessment as assessScore } from '../data/questions.js';
import { ALL_CRIT } from '../data/criteria.js';
import { ITEMS } from '../data/curriculum.js';
import { isDue } from '../srs.js';

let nav = () => {};
export function initHome(opts = {}) { nav = opts.nav || nav; }

/**
 * The home hero headlines the strongest thing the user has actually established
 * about the active company, and nothing more.
 *
 *   model confirmed  → the modelled equity IRR
 *   16/16 scored     → the two diamond scores
 *   anything else    → no number at all
 *
 * projMetrics already withholds `irr` until prog.modelDone is set, so the first
 * branch cannot fire on the model's own defaults — a brand-new company used to
 * headline a DEF-derived 62.6% as if it were a finding about that business. The
 * middle branch exists so gating the IRR does not also hide a diamond verdict
 * the user really did earn.
 */
/**
 * What the site is, before anything about one company. Home used to open on the
 * worked example's IRR, which told a first-time visitor nothing about what
 * Deckard does and looked like someone else's data.
 */
function renderIntro(){
  var box=$("#homeintro"); if(!box) return;
  var steps=[
    {go:"dd",t:"Rate the business",s:"Score sixteen criteria on the Double Diamond: the business and the deal."},
    {go:"irr",t:"Price the deal",s:"Build the IRR model to see what return is left at the asking price."},
    {go:"assess",t:"Rate yourself",s:"Optional. Twelve questions on whether you are built to own and run a business."},
    {go:"learn",t:"Learn the method",s:"Lessons on every part, with quizzes that come back until they stick."}
  ];
  box.innerHTML='<div class="intro">'+
    '<div class="kicker"><span class="dotb"></span>For buying a small business</div>'+
    '<h1 class="big">Is this business worth buying, and at what price?</h1>'+
    '<p class="lede">Deckard gives you a clear verdict and a price on any company you are looking at. Use the tools in whatever order you like. '+
    'Every company you rate is saved, so you can come back and update it as you learn more.</p>'+
    '<div class="introsteps">'+steps.map(function(s,i){
      return '<button class="introstep" data-i="'+i+'"><b>'+s.t+'</b><span>'+s.s+'</span></button>';
    }).join('')+'</div>'+
    '<div class="btnrow"><button class="btn" id="introadd">Rate a company</button>'+
    (state.user?'':'<button class="btn ghost" id="introsign">Sign in to save across devices</button>')+'</div></div>';
  Array.prototype.forEach.call(box.querySelectorAll(".introstep"),function(b){ b.onclick=function(){ nav(steps[+b.dataset.i].go) }; });
  $("#introadd").onclick=function(){ $("#newproj").click() };
  if($("#introsign")) $("#introsign").onclick=function(){ $("#acct").click() };
}

function renderHome(){
  renderIntro();
  var p=activeCompany(), mm=p?projMetrics(p):null, r=assessScore(state.assessment);
  var sp=p?stageProgress(p):null;
  var isEx=!!(p&&p.id===SEED_ID);
  var h="";
  if(p&&mm&&mm.irr!=null){
    var cls=mm.irr<0?"down":mm.irr<0.15?"warn":"up";
    h='<div class="kicker"><span class="dotb"></span>'+esc(p.name)+'</div>'+
      '<div class="heroline"><span class="bignum '+cls+'">'+pct(mm.irr,1)+'</span>'+
      '<span class="delta">modelled equity IRR'+(mm.a!=null?' &middot; Business '+Math.round(mm.a)+' &middot; Deal '+Math.round(mm.b):'')+'</span></div>'+
      '<p class="lede" style="margin-top:14px">'+
      (mm.a!=null&&mm.a>=70&&mm.b>=70?'This one clears both diamonds &mdash; price it, then get a letter of intent.':
       mm.a!=null?'Open Diamond to see where this one loses points.':'Score the sixteen criteria in Diamond to get a verdict on this one.')+'</p>';
  } else if(p&&mm&&mm.a!=null){
    // Diamond finished, model not run. The scores are real, so they lead; the
    // lede names the one stage that is still missing rather than implying a
    // number the user has not produced.
    var dcls=(mm.a>=70&&mm.b>=70)?"up":"warn";
    h='<div class="kicker"><span class="dotb"></span>'+esc(p.name)+'</div>'+
      '<div class="heroline"><span class="bignum '+dcls+'">'+Math.round(mm.a)+' / '+Math.round(mm.b)+'</span>'+
      '<span class="delta">Business / Deal diamond scores &middot; each clears at 70 &middot; deal model not run yet</span></div>'+
      '<p class="lede" style="margin-top:14px">'+
      (mm.a>=70&&mm.b>=70?'This one clears both diamonds. Price it in the deal model to see what return is left at the asking price.'
                         :'This one does not clear both diamonds. Open Diamond to see where it loses points.')+'</p>';
  } else if(p){
    h='<div class="kicker"><span class="dotb"></span>'+esc(p.name)+'</div>'+
      '<p class="lede" style="margin-top:0">Nothing scored on this one yet. Open the Double Diamond or the deal model to begin.</p>';
  } else {
    h='<p class="lede" style="margin-top:0">No company yet.</p>'+
      '<div class="btnrow"><button class="btn" id="startnew">Add your first company</button></div>';
  }
  // The seeded company is a finished example, not the visitor's own work. Say so.
  if(isEx){
    h=h.replace('<span class="dotb"></span>','<span class="dotb"></span>Worked example &middot; ')+
      '<p class="tiny exnote">This company comes pre-filled so you can see what a finished rating looks like. Press <b>Rate a company</b> to start your own.</p>';
  }
  var nco=Object.keys(state.companies).length;
  h+='<div class="btnrow" style="margin-top:16px">'+(p?'<button class="btn ghost sm" id="heroopen">Open '+esc(p.name)+'</button>':'')+
     '<button class="btn ghost sm railjump" id="railjump">Saved companies ('+nco+')</button></div>';
  $("#homehero").innerHTML=h;
  if($("#heroopen")) $("#heroopen").onclick=function(){ nav("hub") };
  $("#railjump").onclick=function(){ var r=document.querySelector(".rail"); if(r) r.scrollIntoView({behavior:"smooth",block:"start"}) };
  if($("#startnew")) $("#startnew").onclick=function(){ $("#newproj").click() };

  renderProgress(p, sp, r);

  var gl=$("#gatelist"); gl.innerHTML="";
  var gates=[
    {go:"dd",t:"The Double Diamond",s:(mm&&mm.a!=null)?"Business / Deal &middot; each clears at 70":"Is the business worth owning?",
     v: (mm&&mm.a!=null)? Math.round(mm.a)+" / "+Math.round(mm.b) : (p? Object.keys(p.d).length+"/16":"—"),
     c: (mm&&mm.a!=null)? ((mm.a>=70&&mm.b>=70)?"var(--up)":"var(--warn)") : "var(--tx3)",
     ic:'<path d="M6.6 3 1.4 12l5.2 9 5.2-9Zm10.8 0-5.2 9 5.2 9 5.2-9Z"/>'},
    // No IRR until the user has confirmed the model. Until then the row reports
    // how far through the assumptions they are — the same count the rail and the
    // hub show — which is a fact, where the DEF-derived percentage was not.
    {go:"irr",t:"IRR & Deal Model",s:"Does the price leave a return?",
     v: (mm&&mm.irr!=null)? pct(mm.irr,0) : (sp&&sp.model.n)? sp.model.n+"/"+sp.model.of : "—",
     c: (mm&&mm.irr!=null)? (mm.irr<0?"var(--down)":"var(--up)") : "var(--tx3)",
     ic:'<path d="M3.5 20h3.2v-6.8H3.5zm6.9 0h3.2V4h-3.2zM17.3 20h3.2v-10.6h-3.2z"/>'},
    {go:"assess",t:"Operator Assessment",s:"Optional &middot; are you built to own it?",
     v: r? String(r.score) : (Object.keys(state.assessment).length? Object.keys(state.assessment).length+"/12":"—"),
     c: r? (r.score>=78?"var(--up)":r.score>=48?"var(--warn)":"var(--down)") : "var(--tx3)",
     ic:'<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 1.8c-4.3 0-7.8 2.4-7.8 5.3V21h15.6v-1.9c0-2.9-3.5-5.3-7.8-5.3Z"/>'}
  ];
  gates.forEach(function(g){
    var b=el("button","gaterow");
    b.innerHTML='<span class="gi"><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor">'+g.ic+'</svg></span>'+
      '<span class="gt"><b>'+g.t+'</b><span>'+g.s+'</span></span>'+
      '<span class="gv" style="color:'+g.c+'">'+g.v+'</span>'+
      '<span class="gc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 5l7 7-7 7"/></svg></span>';
    b.onclick=function(){ nav(g.go) };
    gl.appendChild(b);
  });
}

/**
 * One tracker for the whole journey: you, this company, and what you have
 * learned. Every row is a fact the app already holds — answers given, criteria
 * scored, inputs reviewed, questions met — so the bar cannot run ahead of the
 * work. The button suggests one next thing to do.
 */
function renderProgress(p, sp, r){
  var box=$("#homeprog"); if(!box) return;
  var answered=Object.keys(state.assessment||{}).length;
  var seen=ITEMS.filter(function(i){var c=state.srs[i.id];return c&&c.reps>0}).length;
  var due=ITEMS.filter(function(i){var c=state.srs[i.id];return c&&c.reps>0&&isDue(c)}).length;
  var rows=[
    {go:"dd",t:p?esc(p.name):"Company",s:"Double Diamond scored",n:sp?sp.diamond.n:0,of:16,done:!!(sp&&sp.diamond.done)},
    {go:"irr",t:p?esc(p.name):"Company",s:"Deal model reviewed",n:sp?(sp.model.done?sp.model.of:sp.model.n):0,of:18,done:!!(sp&&sp.model.done)},
    {go:"learn",t:"Learn",s:"Questions met"+(due?" · "+due+" due now":""),n:seen,of:ITEMS.length,done:seen>=ITEMS.length&&!due}
  ];
  // The assessment is optional and about the user, not the company: it never
  // counts toward the total and is never the suggested next step. It gets a row
  // only once someone has chosen to start it.
  var core=rows.slice();
  if(answered) rows.push({go:"assess",t:"You",s:"Operator assessment · optional",n:answered,of:12,done:answered>=12});
  var total=Math.round(core.reduce(function(a,x){return a+Math.min(1,x.n/x.of)},0)/core.length*100);
  // No fixed order: pick up whichever tool is already in progress.
  var D=rows[0], M=rows[1], modelFirst=!M.done&&M.n>0&&!D.n;
  var next=(!D.done&&!modelFirst)?{go:"dd",l:D.n?"Finish scoring the Diamond":"Score the Diamond"}
          :!M.done?{go:"irr",l:M.n?"Continue the deal model":"Price it in the deal model"}
          :!D.done?{go:"dd",l:"Score the Diamond"}
          :due?{go:"learn",l:"Review "+due+" due question"+(due===1?"":"s")}
          :!rows[2].done?{go:"learn",l:"Learn something new"}
          :{go:"report",l:"Open the report"};
  box.innerHTML='<div class="progcard">'+
    '<div class="proghead"><div><div class="kicker" style="margin-bottom:2px">Your progress</div>'+
    '<div class="progpct">'+total+'<span>%</span></div></div>'+
    '<button class="btn" id="prognext">'+next.l+'</button></div>'+
    '<div class="progbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+total+'" aria-label="Overall progress"><i style="width:'+total+'%"></i></div>'+
    '<div class="progrows">'+rows.map(function(x,i){
      var w=Math.round(Math.min(1,x.n/x.of)*100);
      return '<button class="progrow'+(x.done?' done':'')+'" data-i="'+i+'">'+
        '<span class="pt"><b>'+x.t+'</b><span>'+x.s+'</span></span>'+
        '<span class="pm"><span class="bar"><i style="width:'+w+'%"></i></span>'+
        '<span class="pn">'+(x.done?'Done':x.n+' / '+x.of)+'</span></span></button>';
    }).join('')+'</div></div>';
  $("#prognext").onclick=function(){ nav(next.go) };
  Array.prototype.forEach.call(box.querySelectorAll(".progrow"),function(b){
    b.onclick=function(){ nav(rows[+b.dataset.i].go) };
  });
}

export { renderHome };
