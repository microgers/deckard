import { $, $$, el, esc, money, dollars, pct, keepInPlace, markScrollers } from '../ui.js';
import { model } from '../engine.js';
import { FIELDS, DEF, RULES, retTone, covTone, loanCover } from '../data/fields.js';
import { activeCompany, touchCompany, markTouched, clearProgress, confirmModel } from '../store.js';
import { stageProgress } from '../progress.js';

let nav = () => {};
let notify = () => {};
export function initModel(opts = {}) { notify = opts.onChange || notify; nav = opts.nav || nav; }
/**
 * runModel() already ends in onChange() on every path, including the error
 * paths. Composing the end-of-stage bar INTO that call is how the live
 * "N of 18 reviewed" figure follows an edit without any input handler having
 * to know the bar is there.
 */
function onChange() { renderIrrConfirm(); notify(); }

/**
 * The foot of the Model: the explicit act that finishes the stage.
 *
 * It has to be an act, not a threshold. `i` is pre-filled from DEF the moment a
 * company is born, so accepting a default is a real review that leaves no trace
 * — any "edited N of 18" rule would leave the stage permanently uncompletable
 * for a buyer who genuinely agrees with a 25% tax rate. The count beside the
 * button is therefore INFORMATIONAL: it shows what the confirmation is being
 * asserted on top of, and never decides anything by itself.
 *
 * "Reviewed", never "changed" — dragging a slider and putting it back is still
 * a review. The denominator is the 18 ALL_FIELDS inputs; `etype` is recorded as
 * engagement but excluded from the count, so this can never read "18 of 19".
 */
export function renderIrrConfirm(){
  var w=$("#irrconfirm"); if(!w) return;
  var p=activeCompany();
  // No company means no hub to return to, and no progress to assert.
  if(!p){ w.innerHTML=""; return; }
  var sp=stageProgress(p), name=esc(p.name);
  var h='<div class="btnrow stagebar">'+
    // The measure is capped on the INNER span, not the paragraph: the paragraph
    // itself must stay a full-width flex line so the two buttons sit together on
    // the row below it, the way the Diamond's bar already reads.
    '<button class="btn ghost sm" id="irrback">&larr; Back to '+name+'</button>';
  if(sp.model.done){
    h+='<span class="pill ok stagepill">&#10003; Done</span>'+
       '<button class="btn ghost sm" id="irrreopen">Change the numbers</button>';
  }else{
    h+='<button class="btn stagego" id="irrdone">Done &mdash; use these numbers</button>';
  }
  h+='<span class="stagecount">'+sp.model.n+' of '+sp.model.of+' reviewed</span></div>';
  w.innerHTML=h;
  // Resolve the company inside each handler, never from this render's closure:
  // the rail can make a different company active while this panel is on screen.
  var back=$("#irrback"); if(back) back.onclick=function(){ nav("hub"); };
  var go=$("#irrdone"); if(go) go.onclick=function(){
    var c=activeCompany(); if(!c) return;
    confirmModel(c);        // stamps prog.modelDone and saves
    touchCompany();         // and dates the company by the act of finishing it
    onChange();             // bar to its Reviewed state, rail and hub to done
    nav("hub");
  };
  var re=$("#irrreopen"); if(re) re.onclick=function(){
    var c=activeCompany(); if(!c||!c.prog) return;
    // Only modelDone. The touched keys are a record of what the user did, and
    // re-opening the stage does not un-review the fields they went through.
    c.prog.modelDone=0; touchCompany(); onChange();
  };
}

export let P = { ...DEF };
let lastPrice = 4800000;

export function syncPfromProject() { const p = activeCompany(); P = p ? p.i : { ...DEF }; }
function persist() { const p = activeCompany(); if (p) p.i = P; touchCompany(); }
/**
 * A USER edit. Machine writes keep plain persist(): the standby clamp in
 * runModel() fires on a bare page load, and marking a field "reviewed" because
 * the page opened is exactly the lie the progress count must not tell.
 *
 * The company is resolved here, inside the handler — never captured when the
 * inputs were rendered — because P aliases whichever company was active then,
 * and the active company can change under a rendered field.
 *
 * markTouched first, so the saveLocal inside persist() carries the new key.
 */
function persistEdit(k) { const p = activeCompany(); if (p) markTouched(p, k); persist(); }

function disp(f, v) {
  if (f.kind === 'pct') return String(+(v * 100).toFixed(4));
  if (f.kind === 'mult') return v.toFixed(1);
  if (f.kind === 'int') return String(Math.round(v));
  return String(Math.round(v));
}
function parseF(f, s) {
  let v = parseFloat(s); if (!isFinite(v)) return null;
  if (f.kind === 'pct') v = v / 100;
  if (f.kind === 'int') v = Math.round(v);
  return Math.min(f.max, Math.max(f.min, v));
}
export function syncEtype() {
  $$('#etype button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.t === (P.etype || 'ebitda') ? 'true' : 'false'));
}
export function resetModel() {
  // Progress dies with the data that earned it — letting "18 of 18 reviewed"
  // survive a wipe back to the defaults is the definition of a lying count.
  P = { ...DEF }; clearProgress(activeCompany()); persist();
  renderInputs(); runModel(); syncEtype();
}
export function setEtype(t) { P.etype = t; syncEtype(); persistEdit('etype'); runModel(); }

/* Where each input sits, and what it is called in plain words. The eight that
   decide the answer are spread across the four questions; the other ten have
   sensible defaults and live under "More settings". The technical name stays
   beside each one, small, so it still matches Learn and a lender's vocabulary. */
const SLOT = { earnings:'st1', ownerComp:'st1', entryMultiple:'st2', sbaPct:'st3', sellerPct:'st3', growth:'st4', holdYears:'st4', exitMultiple:'st4' };
const PLAIN = {
  earnings:['Yearly profit','What the business earns in a year.'],
  ownerComp:['Pay for the owner\u2019s job','What it would cost to pay someone to run it.'],
  entryMultiple:['Price, as a multiple of profit','Small businesses often sell for 2 to 5 times yearly profit.'],
  sbaPct:['Bank loan','How much of the price a bank lends you.'],
  sellerPct:['Seller loan','How much of the price the seller lets you pay later.'],
  growth:['Profit growth per year','How fast profit grows while you own it. Try 0% to be safe.'],
  holdYears:['Years you own it','How long before you sell.'],
  exitMultiple:['Sale price, as a multiple of profit after owner pay','What the next buyer pays you, times profit after a market salary for the owner\u2019s job. Matching the multiple you paid on that same profit (shown beside it) is the safe guess.'],
  closingCosts:['Closing costs','Lawyers, accountants and bank fees. Paid from your cash.'],
  sbaRate:['Bank loan interest rate','Yearly interest on the bank loan.'],
  sbaTerm:['Bank loan length','Years to pay the bank back.'],
  sellerRate:['Seller loan interest rate','Yearly interest on the seller loan.'],
  sellerTerm:['Seller loan length','Years to pay the seller back.'],
  sellerStandby:['Years before seller payments start','The seller waits this long. Interest still adds up.'],
  capexPct:['Equipment spending','Share of profit spent replacing trucks and equipment.'],
  nwcPct:['Cash kept in the business as it grows','Share of each new dollar of profit that stays in the business.'],
  da:['Depreciation, for taxes','Lowers the profit you pay tax on.'],
  taxRate:['Tax rate','Share of taxable profit paid in tax.']
};
function renderInputs(){
  ['st1','st2','st3','st4','stMore'].forEach(function(id){ var x=$("#"+id); if(x) x.innerHTML=""; });
  Object.keys(FIELDS).forEach(function(g){
    FIELDS[g].forEach(function(f){
      var w=$("#"+(SLOT[f.k]||'stMore')); var pl=PLAIN[f.k]||[f.n,''];
      var dimmed=f.dim&&f.dim(P);
      var d=el("div","fld"); d.style.opacity=dimmed?".42":"1";
      d.innerHTML='<label for="in-'+f.k+'">'+pl[0]+'<span class="hint">'+f.n+'</span></label>'+
        '<div class="r"><input type="number" id="in-'+f.k+'" value="'+disp(f,P[f.k])+'" min="'+(f.kind==="pct"?f.min*100:f.min)+'" max="'+(f.kind==="pct"?f.max*100:f.max)+'" step="'+(f.kind==="pct"?f.step*100:f.step)+'"><span class="u">'+f.u+'</span></div>'+
        '<input type="range" id="rg-'+f.k+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+P[f.k]+'" aria-label="'+f.n+'">';
      if(pl[1]) d.insertAdjacentHTML('beforeend','<p class="fhelp">'+pl[1]+'</p>');
      w.appendChild(d);
      var num=$("#in-"+f.k,d), rg=$("#rg-"+f.k,d);
      var hold=function(fn){ keepInPlace('#in-'+f.k, fn); };
      num.oninput=function(){ var v=parseF(f,num.value); if(v==null)return; P[f.k]=v; rg.value=v; persistEdit(f.k); hold(runModel); };
      num.onblur=function(){ num.value=disp(f,P[f.k]); rg.value=P[f.k]; };
      rg.oninput=function(){ P[f.k]=parseFloat(rg.value); num.value=disp(f,P[f.k]); persistEdit(f.k); hold(runModel); };
    });
  });
}
function renderError(m){
  var head,msg;
  if(m.error==="NO_EBITDA"){ head="There is no profit left to buy.";
    msg="Paying someone to run the business costs more than it earns. Lower the pay for the owner\u2019s job, or check the yearly profit in question 1."; }
  else { head="The loans add up to more than the price.";
    msg="The bank loan and seller loan together are "+dollars(-m.equity)+" more than you need, so there is no cash of yours in the deal and no return to work out. Lower one of the loans in question 3. Banks want at least 10% from you."; }
  $("#stacknote").innerHTML="<b>"+head+"</b> "+msg;
  $("#ires").innerHTML='<div class="note bad"><b>'+head+'</b> '+msg+'</div>';
}
function runModel(){
  if(P.sellerStandby>=P.sellerTerm){
    P.sellerStandby=Math.max(0,P.sellerTerm-1); persist();
    var a=$("#in-sellerStandby"), b=$("#rg-sellerStandby");
    if(a) a.value=String(P.sellerStandby); if(b) b.value=String(P.sellerStandby);
  }
  Object.keys(FIELDS).forEach(function(g){ FIELDS[g].forEach(function(f){
    var h=$("#hint-"+f.k); if(h) h.textContent=f.hint(P,lastPrice);
    var i=$("#in-"+f.k); if(i&&f.dim) i.closest(".fld").style.opacity=f.dim(P)?".42":"1";
  })});
  var m=model(P);
  lastPrice=m.price||lastPrice;
  var so=function(id,t){ var x=$("#"+id); if(x) x.innerHTML=t; };
  so("s1out", P.etype==="sde"
    ? dollars(P.earnings)+" &minus; "+dollars(P.ownerComp)+" to pay someone to run it = <b>"+dollars(P.earnings-P.ownerComp)+" real profit</b> a year."
    : "Real profit: <b>"+dollars(P.earnings)+"</b> a year.");
  so("s2out", dollars(P.earnings)+" &times; "+P.entryMultiple.toFixed(1)+" = <b>"+dollars(m.price)+" price</b>.");
  if(m.error){ so("s3out",""); so("s4out",""); $("#ifull").innerHTML=""; renderError(m); onChange(); return; }
  so("s3out", "Bank "+dollars(m.sba)+" + seller "+dollars(m.seller)+" + <b>your cash "+dollars(m.equity)+"</b>"+(P.closingCosts?" (includes "+dollars(P.closingCosts)+" closing costs)":"")+".");
  so("s4out", "In year "+P.holdYears+" profit is "+dollars(m.exitEbitda)+". You sell for "+dollars(m.exitEbitda)+" profit after owner pay &times; "+P.exitMultiple.toFixed(1)+" = <b>"+dollars(m.exitEV)+"</b>.");
  var eqPct=m.totalUses>0? m.equity/m.totalUses : 0, nb=[];
  if(P.etype==="sde"&&m.impliedMult) nb.push("You are paying "+P.entryMultiple.toFixed(1)+"&times; the listed SDE &mdash; which, after a "+dollars(P.ownerComp)+" market salary, is <b>"+m.impliedMult.toFixed(1)+"&times; EBITDA</b>.");
  if(eqPct<0.10) nb.push("Equity is under the SBA's 10% minimum injection for a change of ownership &mdash; a lender will require more cash or a standby seller note.");
  if(m.sba>5000000) nb.push("SBA 7(a) caps at $5,000,000. This loan is "+dollars(m.sba)+" and would need a second lender or a larger equity cheque.");
  if(P.sbaTerm>10) nb.push("Goodwill and business-acquisition loans amortize over 10 years maximum unless real estate is included.");
  if(P.sellerStandby>0&&P.sellerStandby<P.sbaTerm) nb.push("To count toward the SBA equity injection, a seller note must sit on full standby for the life of the SBA loan &mdash; here that would be "+P.sbaTerm+" years, not "+P.sellerStandby+".");
  $("#stacknote").innerHTML=nb.join(" ");
  renderResult(m); onChange();
}
function cashChart(m){
  var cf=m.cfs,W=640,H=190,pad=10,n=cf.length;
  var posMax=0,negMax=0;
  cf.forEach(function(v){ if(v>=0) posMax=Math.max(posMax,v); else negMax=Math.max(negMax,-v); });
  var top=24, bot=34, avail=H-top-bot, span=(posMax+negMax)||1;
  var zero=top+avail*(posMax/span), s=avail/span;
  var gap=(W-pad*2)/n, bw=Math.min(52,gap*0.5), out="";
  for(var i=0;i<n;i++){
    var v=cf[i], x=pad+gap*i+(gap-bw)/2, h=Math.abs(v)*s, y=v>=0?zero-h:zero;
    var col=v>=0?"var(--up)":"var(--down)";
    out+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(2,h).toFixed(1)+'" rx="3" fill="'+col+'" opacity="'+(i===n-1?1:(i===0?1:.68))+'"/>';
    out+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(v>=0?y-7:y+h+15).toFixed(1)+'" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="600" font-size="11" fill="var(--tx2)">'+money(v)+'</text>';
    out+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(H-2)+'" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="600" font-size="10.5" fill="var(--tx3)">'+(i===0?"Y0":"Y"+i)+'</text>';
  }
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Equity cash flows by year">'+
    '<line x1="'+pad+'" y1="'+zero+'" x2="'+(W-pad)+'" y2="'+zero+'" stroke="var(--line)" stroke-width="1"/>'+out+'</svg>';
}
function sensGrid(){
  var ents=[],exs=[],i,j;
  for(i=-1;i<=1;i++) ents.push(Math.max(1,+(P.entryMultiple+i).toFixed(1)));
  for(j=-1.5;j<=1.5;j+=0.75) exs.push(Math.max(1,+(P.exitMultiple+j).toFixed(2)));
  var h='<table class="sens" style="min-width:440px"><thead><tr><th>Price &times;'+(P.etype==="sde"?' SDE':'')+' / sale &times; EBITDA</th>'+
    exs.map(function(x){return '<th>'+(+x.toFixed(2))+'&times;</th>'}).join("")+'</tr></thead><tbody>';
  ents.forEach(function(en){
    h+='<tr><td><b>'+en.toFixed(1)+'&times;</b></td>';
    exs.forEach(function(ex){
      var q=Object.assign({},P,{entryMultiple:en,exitMultiple:ex});
      q.da=P.da*(en/Math.max(0.01,P.entryMultiple));
      var mm=model(q), r=mm.error?{ok:false,reason:"ERR"}:mm.irr;
      if(!r.ok){ h+='<td style="color:var(--tx3)">'+(r.reason==="ABOVE_RANGE"?"&gt;1000%":"n/a")+'</td>'; return; }
      // Same bands as every other return on the site (RULES): green from 25%,
      // amber 15–25%, red below 15%. Shade deepens with distance into the band.
      var v=r.irr, tn=retTone(v), a=tn==="up"?Math.max(0,Math.min(1,(v-RULES.RET_GOOD)/0.35)):tn==="warn"?0.5:Math.max(0,Math.min(1,(RULES.RET_OK-v)/0.3));
      var bg=v<0?"var(--down)":"color-mix(in srgb, var("+(tn==="up"?"--up":tn==="warn"?"--warn":"--down")+") "+Math.round(14+a*86)+"%, transparent)";
      h+='<td class="'+((v<0||a>0.45)?"c":"")+'" style="background:'+bg+'"'+(r.unique===false?' title="Several valid IRRs — lowest shown"':'')+'>'+pct(v,0)+(r.unique===false?"*":"")+'</td>';
    });
    h+='</tr>';
  });
  return h+'</tbody></table>';
}
function renderResult(m){
  var r=m.irr, d1=m.rows.length?m.rows[0]:null;
  var y1coc=(d1&&m.equity>0)?d1.fcfe/m.equity:null;
  // Coverage is judged in the tightest year, never year 1 alone: lender basis
  // (EBITDA) for the DSCR tile, cash basis (after tax and capex) for the answer.
  var tl=m.tightLender, minDscr=tl?tl.dscr:null, LC=loanCover(m), minCash=LC.none?null:LC.c;
  var irrTxt,irrCls="",irrSub;
  if(r.ok&&r.unique){ irrTxt=pct(r.irr,1); irrCls=retTone(r.irr);
    irrSub=r.irr<0?"You lose money":r.irr<RULES.RET_OK?"Weak: below "+pct(RULES.RET_OK,0)+" a year":r.irr<RULES.RET_GOOD?"OK: buyers often aim for about "+pct(RULES.RET_GOOD,0)+" a year":r.irr>0.6?"Leverage more than genius — read MOIC":"Annualized on your equity"; }
  else if(r.ok){ irrTxt=pct(r.allRoots[0],1)+"*"; irrCls="warn";
    irrSub="Multiple valid IRRs: "+r.allRoots.map(function(x){return pct(x,1)}).join(", "); }
  else if(r.reason==="ABOVE_RANGE"){ irrTxt=">1000%"; irrCls="warn"; irrSub="Above the model's scan range — the equity cheque is negligible"; }
  else { irrTxt="—"; irrCls="down";
    irrSub=r.reason==="NO_SIGN_CHANGE"?"Equity never returns — no rate solves it":
           r.reason==="NO_ROOT_IN_RANGE"?"No real solution for this cash flow pattern":"Undefined for these inputs"; }
  var dCls=covTone(minDscr);
  var warn="";
  if(r.ok&&!r.unique) warn='<div class="note bad" style="margin-top:18px"><b>This cash flow series has '+r.allRoots.length+' valid IRRs.</b> Cash goes out more than once, so the equation has several roots &mdash; '+r.allRoots.map(function(x){return pct(x,2)}).join(" and ")+'. A spreadsheet would report just one of them without telling you. Use NPV at a stated hurdle rate instead.</div>';
  else if(!r.ok&&r.reason==="NO_SIGN_CHANGE") warn='<div class="note bad" style="margin-top:18px"><b>No IRR exists for this deal.</b> Every equity cash flow after closing is negative &mdash; including the sale. Money goes in and none comes back, so there is no rate at which it compounds. That is a real answer about the deal, not a failure of the model.</div>';
  else if(!r.ok&&r.reason==="ABOVE_RANGE") warn='<div class="note" style="margin-top:18px"><b>The return exceeds the model&rsquo;s +1000% scan range.</b> That almost always means the equity cheque has been driven near zero by the financing assumptions. An enormous IRR on a trivial amount of capital is a rounding artefact, not an opportunity &mdash; look at MOIC and at the dollars.</div>';

  var rows=m.rows.map(function(x){
    // The coverage-after-capex figure lived only in the title attribute, which a touch
    // device has no way to reach. The same already-computed value is written into the
    // cell as .tt as well; CSS hides it everywhere except the phone breakpoint, so the
    // desktop cell still renders the single lender-basis number it always did.
    var cash=x.dscrCash!=null?x.dscrCash.toFixed(2)+"×":"—";
    return '<tr><td>Year '+x.y+'</td><td>'+dollars(x.ebitda)+'</td><td>'+dollars(-x.capex)+'</td><td>'+dollars(-x.interest)+'</td><td>'+dollars(-x.principal)+'</td><td>'+dollars(-x.taxes)+'</td>'+
      '<td class="'+(x.fcfe<0?"neg":"")+'"><b>'+dollars(x.fcfe)+'</b></td>'+
      '<td class="'+(x.dscr!=null&&x.dscr<RULES.COVER?"neg":"")+'" title="After capex and tax: '+cash+'">'+(x.dscr!=null?x.dscr.toFixed(2)+"&times;":"—")+'<span class="tt">'+cash+'</span></td><td>'+dollars(x.debt)+'</td></tr>';
  }).join("");
  var table='<table><thead><tr><th>Period</th><th>EBITDA</th><th>Capex</th><th>Interest</th><th>Principal</th><th>Tax</th><th>Cash to equity</th><th>DSCR</th><th>Debt left</th></tr></thead><tbody>'+rows+
   '<tr style="background:var(--surf)"><td><b>Exit (Y'+P.holdYears+')</b></td><td>'+dollars(m.exitEbitda)+'</td><td colspan="4" style="text-align:left;color:var(--tx3)">&times; '+P.exitMultiple.toFixed(1)+' = '+dollars(m.exitEV)+' less '+dollars(m.remaining)+' debt</td><td><b>'+dollars(m.exitEquity)+'</b></td><td></td><td>&mdash;</td></tr></tbody></table>';

  var bg=m.bridge, tot=bg.growth+bg.multiple+bg.debt+bg.fees;
  var denom=Math.max(1,Math.abs(bg.growth)+Math.abs(bg.multiple)+Math.abs(bg.debt)+Math.abs(bg.fees));
  function brow(name,v,col,note){ var w=Math.abs(v)/denom*100;
    return '<div class="gauge"><div class="gh"><span class="gn">'+name+'</span><span class="gv">'+dollars(v)+'</span></div>'+
      '<div class="track"><div class="tf" style="width:'+w.toFixed(1)+'%;background:'+col+'"></div></div><div class="gd">'+note+'</div></div>'; }
  // The sale multiple is applied to EBITDA, so it is compared with the EBITDA
  // multiple the price implies (impliedMult), not the entry multiple as typed.
  var im=m.impliedMult, imTxt=im!=null?im.toFixed(1)+"&times; EBITDA":"the multiple you paid", same=im!=null&&Math.abs(P.exitMultiple-im)<0.05;
  var bridge=brow("Earnings growth",bg.growth,"var(--up)","EBITDA grew "+dollars(m.exitEbitda-m.ebitda0)+" and you sell it at the "+imTxt+" you paid. This is the part you earn.")+
    brow("Multiple change",bg.multiple,bg.multiple>=0?"var(--warn)":"var(--down)",same?"You assumed the sale multiple matches the "+imTxt+" you paid. That is the honest default — every dollar here would be a bet on the buyer pool, not on you.":P.exitMultiple>im?"You assumed a higher sale multiple ("+P.exitMultiple.toFixed(1)+"&times; EBITDA) than the "+imTxt+" you paid. Sensitivity-test this before you believe it.":"You assumed a markdown: selling at "+P.exitMultiple.toFixed(1)+"&times; EBITDA after paying "+imTxt+" — a conservative and often realistic choice.")+
    brow("Debt paydown",bg.debt,"var(--brand)","The business repaid "+dollars(bg.debt)+" of debt out of its own cash flow. That is leverage working — the balance sheet, not the operation.")+
    (P.closingCosts?brow("Fees at close",bg.fees,"var(--down)","Closing costs came out of your equity on day one and never earn anything back."):"");
  var levShare = tot>0? Math.min(1,Math.max(0,bg.debt/tot)) : null;
  var p=activeCompany(), p0=p;

  /* ── the answer, in plain words ─────────────────────────────────────── */
  var eqPct=m.totalUses>0?m.equity/m.totalUses:0, d=d1||{};
  function chk(cls,b,t){ return '<li class="'+cls+'"><i></i><span><b>'+b+'</b> '+t+'</span></li>'; }
  var checks='';
  // Same test, same words as the quick tool: tightest year, on profit left
  // after taxes and equipment, and never "can pay" in a year you add cash.
  var cov=LC.none?'':'$'+LC.c.toFixed(2)+' for every $1 of loan payments in its tightest year (year '+LC.y+'), counting profit after taxes and equipment.';
  var negY=LC.neg.length?' You add your own cash in year'+(LC.neg.length>1?'s ':' ')+LC.neg.join(', ')+'.':'';
  if(!LC.none) checks+= LC.c<1
      ? chk('down','It cannot pay its loans.','It has '+cov+negY+' Lower the price or borrow less.')
    : LC.tone!=='up'
      ? chk('warn','Loan payments are tight.','It has '+cov+negY+' Banks want $'+RULES.COVER.toFixed(2)+' or more.')
      : chk('up','It can pay its loans.','It has '+cov+' Banks want $'+RULES.COVER.toFixed(2)+' or more.');
  checks+= eqPct<RULES.MIN_DOWN
      ? chk('warn','You are not putting in enough cash.','You bring '+pct(eqPct,0)+' of the money. Banks want at least '+pct(RULES.MIN_DOWN,0)+'.')
      : chk('up','Your cash is enough for a bank.','You bring '+pct(eqPct,0)+' of the money. Banks want at least '+pct(RULES.MIN_DOWN,0)+'.');
  if(r.ok&&r.unique) checks+= r.irr<0
      ? chk('down','You lose money.','You get back less than you put in.')
    : r.irr<RULES.RET_OK
      ? chk('down','The return is weak for the risk.','Buying a small business is risky. Below '+pct(RULES.RET_OK,0)+' a year is weak; buyers often aim for about '+pct(RULES.RET_GOOD,0)+'.')
    : r.irr<RULES.RET_GOOD
      ? chk('warn','The return is OK, not great.','Buyers of small businesses often aim for about '+pct(RULES.RET_GOOD,0)+' a year.')
    : r.irr>0.6
      ? chk('warn','This return comes mostly from borrowing.','A small amount of your cash controls a big business. If profit drops, the loan payments do not.')
      : chk('up','A solid return, if these numbers hold.','Try 0% growth and a lower sale price to see if it still works.');
  var plain='<div class="card ans">'+
    '<div class="kicker" style="margin-bottom:8px">'+(p0?esc(p0.name)+' &middot; ':'')+'the answer</div>'+
    '<p class="ansline">You put in <b>'+money(m.outflow)+'</b>. Over '+P.holdYears+' years you get back <b class="'+(m.inflow>=m.outflow?'up':'down')+'">'+money(m.inflow)+'</b>.</p>'+
    '<div class="anstiles">'+
      '<div><b>'+(m.moic!=null&&isFinite(m.moic)?m.moic.toFixed(1)+'&times;':'—')+'</b><span>your money<small>MOIC</small></span></div>'+
      '<div><b class="'+irrCls+'">'+irrTxt+'</b><span>return per year<small>IRR</small></span></div>'+
      '<div><b class="'+(d.fcfe<0?'down':'')+'">'+(d1?money(d.fcfe):'—')+'</b><span>cash to you in year 1</span></div>'+
      '<div><b>'+money(m.price)+'</b><span>price you pay</span></div>'+
    '</div><ul class="anschk">'+checks+'</ul></div>';
  $("#ires").innerHTML=plain;

  /* ── the arithmetic, one line at a time ─────────────────────────────── */
  function L(t,v,c){ return '<div class="rl'+(c?' '+c:'')+'"><span>'+t+'</span><b>'+v+'</b></div>'; }
  var ds1=(d.interest||0)+(d.principal||0);
  var receipt='<div class="sectitle">The math, line by line</div><div class="rcpt">'+
    '<div class="rc"><h4>1 &middot; The price</h4>'+
      L('Yearly profit'+(P.etype==="sde"?' (owner&rsquo;s pay included)':''),dollars(P.earnings))+
      L('&times; multiple',P.entryMultiple.toFixed(1)+'&times;')+
      L('Price',dollars(m.price),'tot')+'</div>'+
    '<div class="rc"><h4>2 &middot; Who pays it</h4>'+
      L('Price'+(P.closingCosts?' + closing costs':''),dollars(m.totalUses))+
      L('&minus; bank loan ('+pct(P.sbaPct,0)+' of price)',dollars(-m.sba))+
      L('&minus; seller loan ('+pct(P.sellerPct,0)+' of price)',dollars(-m.seller))+
      L('Your cash',dollars(m.equity),'tot')+'</div>'+
    '<div class="rc"><h4>3 &middot; Year 1</h4>'+
      L('Profit',dollars(d.ebitda))+
      L('&minus; loan payments',dollars(-ds1))+
      L('&minus; taxes',dollars(-d.taxes))+
      L('&minus; equipment',dollars(-d.capex))+
      (d.dNwc?L('&minus; cash kept in the business',dollars(-d.dNwc)):'')+
      L('Cash to you',dollars(d.fcfe),'tot')+'</div>'+
    '<div class="rc"><h4>4 &middot; The sale, year '+P.holdYears+'</h4>'+
      L('Profit after owner pay that year',dollars(m.exitEbitda))+
      L('&times; sale multiple (on profit after owner pay)',P.exitMultiple.toFixed(1)+'&times;')+
      L('Sale price',dollars(m.exitEV))+
      L('&minus; loans still owed',dollars(-m.remaining))+
      L('Cash to you from the sale',dollars(m.exitEquity),'tot')+'</div>'+
    '<div class="rc wide"><h4>5 &middot; The return</h4>'+
      L('Cash you get back, all years plus the sale',dollars(m.inflow))+
      L('&divide; cash you put in',dollars(m.outflow))+
      L('Your money multiplied (MOIC)',(m.moic!=null&&isFinite(m.moic)?m.moic.toFixed(2)+'&times;':'—'),'tot')+
      '<p class="tiny" style="margin-top:10px"><b>IRR</b> is the yearly interest rate a savings account would need to turn '+money(m.outflow)+' into those same payments, on the same dates. Here that is <b>'+irrTxt+'</b> a year.</p></div>'+
    '</div>';

  $("#ifull").innerHTML=receipt+
   '<details class="morebox"><summary>See the full breakdown <span>every year, the bank&rsquo;s view, what-ifs</span></summary>'+
   '<div class="card" style="margin-top:18px">'+
     '<div class="kicker" style="margin-bottom:6px">'+(p?esc(p.name)+' &middot; ':'')+'equity IRR</div>'+
     '<div class="heroline"><span class="bignum '+irrCls+'">'+irrTxt+'</span><span class="delta">'+irrSub+'</span></div>'+
     '<div class="statrow" style="margin-top:22px">'+
      '<div class="st"><div class="k">MOIC</div><div class="v">'+(m.moic!=null&&isFinite(m.moic)?m.moic.toFixed(2)+"&times;":"—")+'</div><div class="s">'+dollars(m.inflow)+' back on '+dollars(m.outflow)+'</div></div>'+
      '<div class="st"><div class="k">Lowest DSCR'+(tl?' (year '+tl.y+')':'')+'</div><div class="v '+dCls+'">'+(minDscr!=null?minDscr.toFixed(2)+"&times;":"—")+'</div><div class="s">'+(minDscr==null?"no debt":minDscr<1?"Loan not serviceable":minDscr<RULES.COVER?"Below the "+RULES.COVER.toFixed(2)+"&times; threshold":"Clears the "+RULES.COVER.toFixed(2)+"&times; threshold")+'</div></div>'+
      '<div class="st"><div class="k">Yr-1 cash yield</div><div class="v '+(y1coc!=null&&y1coc<0?"down":"")+'">'+(y1coc!=null?pct(y1coc,0):"—")+'</div><div class="s">'+(y1coc!=null&&y1coc<0?"You fund it from savings":"On equity invested")+'</div></div>'+
      '<div class="st"><div class="k">Purchase price</div><div class="v">'+money(m.price)+'</div><div class="s">'+
        (P.etype==="sde"? dollars(P.earnings)+' SDE &times; '+P.entryMultiple.toFixed(1)+' = '+(m.impliedMult?m.impliedMult.toFixed(1):'—')+'&times; EBITDA'
                        : dollars(m.ebitda0)+' EBITDA &times; '+P.entryMultiple.toFixed(1))+'</div></div>'+
      '<div class="st"><div class="k">Equity in</div><div class="v">'+money(m.equity)+'</div><div class="s">'+pct(m.totalUses>0?m.equity/m.totalUses:0,1)+' of total uses</div></div>'+
      '<div class="st"><div class="k">Exit proceeds</div><div class="v '+(m.exitEquity<0?"down":"")+'">'+money(m.exitEquity)+'</div><div class="s">'+money(m.exitEV)+' sale less '+money(m.remaining)+' debt</div></div>'+
     '</div>'+warn+'</div>'+
   '<div class="sectitle">Equity cash flows</div>'+
   '<div class="chart">'+cashChart(m)+'</div>'+
   '<p class="tiny" style="margin-top:10px;max-width:68ch">Year 0 is the cheque you write at closing. '+(P.holdYears>2?'Years 1&ndash;'+(P.holdYears-1)+' are':'Year 1 is')+' distributions after debt service and tax. Year '+P.holdYears+' combines the final year&rsquo;s cash with the sale proceeds after the lender is repaid. IRR is the rate that discounts this exact series to zero.</p>'+
   '<div class="sectitle">Year by year</div><div class="xs">'+table+'</div>'+
   '<p class="tiny" style="margin-top:10px;max-width:68ch">Debt service runs on a true monthly amortization schedule, so each year&rsquo;s interest/principal split is exact. DSCR is shown on the lender&rsquo;s basis &mdash; EBITDA &divide; debt service &mdash; because that is the test an SBA underwriter applies. Hover a cell for coverage after capex and tax, which bottoms out at '+(minCash!=null?minCash.toFixed(2)+"&times;":"—")+(LC.none?'':' in year '+LC.y)+' &mdash; the figure the answer above uses. Both are struck after a market salary for the owner&rsquo;s job, before any distributions to you.</p>'+
   '<div class="sectitle">Where the exit value came from</div>'+
   '<p class="tiny" style="margin:-4px 0 14px;max-width:68ch">The sale proceeds, minus the cheque you wrote, split into the forces that produced it. Distributions taken during the hold sit outside this bridge &mdash; they are counted in MOIC.</p>'+
   '<div class="gauges">'+bridge+'</div>'+
   '<div class="note'+(levShare===null?" bad":"")+'" style="margin-top:18px">'+
     (levShare===null
       ? "<b>This structure destroys "+dollars(-tot)+" of equity value.</b> The sale proceeds come back below the cheque you wrote, so there is nothing to decompose. The bars above show which force did the damage."
       : "<b>"+pct(levShare,0)+" of the equity value at exit is debt paydown.</b> "+
         (levShare>0.55?"That is a leverage story. It works &mdash; right up to a bad year, when the same leverage takes your equity before it touches the bank's. Stress the downside before you believe the headline."
                       :"A healthy share is coming from the business rather than the balance sheet."))+'</div>'+
   '<div class="sectitle">IRR by entry and exit multiple</div>'+
   '<p class="tiny" style="margin:-4px 0 14px;max-width:68ch">Read the columns against the rows. In most small-cap holds, half a turn on the exit outweighs a year of margin work &mdash; which is what makes the exit multiple the riskiest line in the model, and the one you have least control over. The D&amp;A shield is scaled with price across the grid so each cell stays internally consistent.</p>'+
   '<div class="xs">'+sensGrid()+'</div>'+
   '<div class="note" style="margin-top:18px"><b>Stress it before you trust it.</b> Set growth to &minus;5%, push the exit multiple a full turn below entry, and add a year to the hold. If the deal still clears its debt service, you have a deal. If it needs growth and expansion to work, you have a hope.</div>'+'</details>';
  markScrollers();
}

export { renderInputs, runModel, renderResult, cashChart, sensGrid };
