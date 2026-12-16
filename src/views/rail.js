import { $, el, esc, pct } from '../ui.js';
import { state, activeCompany, newCompany, deleteCompany, touchCompany, saveLocal } from '../store.js';
import { projMetrics, sparkFor } from './metrics.js';
import { openModal, closeModal } from '../modal.js';
import { stageProgress } from '../progress.js';
import { retTone } from '../data/fields.js';

let onChange = () => {};
let onOpen = () => {};
// The row button opens the hub (onOpen); Resume jumps past it into a stage, so it
// needs the router itself. There is no [data-go] button for the report, so the
// rail cannot get there by proxying a nav click.
let nav = () => {};
export function initRail(opts = {}) {
  onChange = opts.onChange || onChange;
  onOpen = opts.onOpen || onOpen;
  nav = opts.nav || nav;
  $('#newproj').addEventListener('click', promptNew);
}

const CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 5l7 7-7 7"/></svg>';

/**
 * Where this company stands, in one line, in the funnel's own order — built
 * from `sp.next`, the same next step the hub, My Companies and Resume use, so
 * the rail can never say one thing while Resume goes somewhere else.
 * "Scorecard · 4 of 16" → "Diamond · 6 of 16" → "Model · not started" →
 * "Model · 6 of 18" → "Report ready".
 *
 * Both numbers are true rather than convenient. The Scorecard and Diamond
 * counts are derived from `s` and `g` — a key exists only where a score was
 * pressed. The model count is the size of `prog.t`, the record of inputs the
 * user actually touched, because `i` is pre-filled and its values prove
 * nothing. "Reviewed", never "changed".
 */
function stageLine(sp) {
  if (sp.next === 'sc') return 'Scorecard &middot; ' + sp.scorecard.n + ' of ' + sp.scorecard.of;
  if (sp.next === 'dd') return 'Diamond &middot; ' + sp.diamond.n + ' of ' + sp.diamond.of;
  if (sp.next === 'irr') {
    return sp.model.n ? 'Model &middot; ' + sp.model.n + ' of ' + sp.model.of
                      : 'Model &middot; not started';
  }
  return 'Report ready';
}

const STAGE_NAME = { sc: 'the Industry Scorecard', dd: 'the Double Diamond', irr: 'the deal model', report: 'the report' };

/* Both buttons in a row select the company identically, so which one you press
   can never leave the app in two different states. */
function activate(id) {
  state.active = id; saveLocal(); touchCompany(id); onChange();
}

export function renderProjects() {
  const w = $('#plist'); w.innerHTML = '';
  const ids = Object.keys(state.companies)
    // Newest company first, by when it was CREATED. Sorting on `updated` made
    // the row you just opened jump to the top from under the cursor.
    .sort((a, b) => (state.companies[b].created || 0) - (state.companies[a].created || 0));
  if (!ids.length) {
    w.innerHTML = '<div class="empty">No companies saved yet.<br>Add a company, or save one from Rate.</div>';
  } else {
    ids.forEach((id) => {
      const p = state.companies[id], mm = projMetrics(p), sp = stageProgress(p);
      // TWO SIBLING buttons in a wrapper, never one nested inside the other: a
      // <button> inside a <button> is invalid, Chromium reparents it out of the
      // row, and the row's own click handler stops being reliable.
      const row = el('div', 'prow');
      const b = el('button', 'pitem' + (id === state.active ? ' active' : ''));
      const irrTxt = mm.irr != null ? pct(mm.irr, 0) : '—';
      const irrCls = { up: 'color:var(--up)', down: 'color:var(--down)' }[retTone(mm.irr)] || '';
      b.innerHTML =
        '<span class="pn"><b title="' + esc(p.name) + '">' + esc(p.name) + '</b><span>' + (p.id === 'seed-cascade' ? 'Example &middot; ' : '') + stageLine(sp) + '</span></span>' +
        sparkFor(p) +
        '<span class="pr"><b style="' + irrCls + '">' + irrTxt + '</b><span>IRR</span></span>' +
        '<span class="pgo" aria-hidden="true">' + CHEV + '</span>';
      // The row opens the hub now, not the report — the report is one stage of the
      // funnel you reach FROM the hub.
      b.setAttribute('aria-label', 'Open ' + p.name);
      b.onclick = () => { activate(id); onOpen(); };

      const done = sp.next === 'report';
      const r = el('button', 'presume');
      r.textContent = done ? 'Report' : 'Resume';
      r.setAttribute('aria-label',
        (done ? 'Open the report for ' : 'Resume ' + STAGE_NAME[sp.next] + ' for ') + p.name);
      // Straight to the stage the funnel says is next — one tap, no hub in between.
      r.onclick = () => { activate(id); nav(sp.next); };

      row.appendChild(b); row.appendChild(r);
      w.appendChild(row);
    });
  }
  const f = $('#railfoot');
  f.innerHTML = ids.length
    ? '<p class="tiny railsel">Selected: <b>' + esc((activeCompany() || {}).name || '') + '</b></p>' +
      '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
      '<button class="btn ghost sm" id="renproj">Rename</button>' +
      '<button class="btn ghost sm" id="dupproj">Duplicate</button>' +
      '<button class="btn danger sm" id="delproj">Delete</button></div>' : '';
  if (ids.length) {
    $('#renproj').onclick = promptRename;
    $('#dupproj').onclick = duplicate;
    $('#delproj').onclick = promptDelete;
  }
}

function promptNew() {
  openModal('Add a company',
    '<p class="nc-sub">It&rsquo;s saved to your Companies right away.</p>' +
    '<label class="nc-l" for="newval">Company name</label>' +
    '<input class="txt" id="newval" placeholder="e.g. Summit HVAC Services" maxlength="60" autocomplete="off">' +
    '<label class="nc-l" for="newind">Industry</label>' +
    '<input class="txt" id="newind" list="newindlist" placeholder="Search industries" maxlength="80" autocomplete="off"><datalist id="newindlist"></datalist>' +
    '<div class="nc-chips">' + ['HVAC', 'Plumbing', 'Pest control', 'Landscaping', 'Insurance agency'].map((x) => '<button type="button" data-ind="' + x + '">' + x + '</button>').join('') + '</div>' +
    '<label class="nc-l" for="newplace">Where is it?</label>' +
    '<input class="txt" id="newplace" placeholder="City, State" maxlength="60" autocomplete="off">' +
    '<span class="nc-l">How did you find it?</span>' +
    '<div class="nc-seg" role="radiogroup">' + ['Broker', 'Proprietary', 'Other'].map((x) => '<button type="button" role="radio" aria-checked="false" data-src="' + x + '">' + x + '</button>').join('') + '</div>' +
    '<input class="txt nc-other" id="newsrcnote" placeholder="Where did you find it?" maxlength="80" autocomplete="off" hidden>',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn sm" id="newsave">Create</button>');
  const f = $('#newval'); f.focus();
  let source = '';
  document.querySelectorAll('#modalbody [data-src]').forEach((b) => { b.onclick = () => {
    source = source === b.dataset.src ? '' : b.dataset.src;
    document.querySelectorAll('#modalbody [data-src]').forEach((x) => x.setAttribute('aria-checked', x.dataset.src === source ? 'true' : 'false'));
    const note = $('#newsrcnote'); note.hidden = source !== 'Other'; if (!note.hidden) note.focus();
  }; });
  document.querySelectorAll('#modalbody [data-ind]').forEach((b) => { b.onclick = () => { $('#newind').value = b.dataset.ind; }; });
  // The industry list is the Discover atlas, loaded only when this sheet opens.
  import('../data/atlas.json').then((m) => {
    const dl = $('#newindlist'); if (!dl) return;
    const rows = (m.default || m).rows || [];
    dl.innerHTML = rows.map((r) => '<option value="' + esc(r.t) + '">').join('');
  }).catch(() => {});
  // ONE submit path, bound to both the button and the Enter key, so the two can
  // never drift apart: create, refresh, close, then open the new company's hub.
  // onOpen runs AFTER closeModal so the dialog's scroll and focus restore finish
  // before the panel swaps underneath them.
  const submit = () => {
    const name = (f.value || '').trim().slice(0, 60);
    // An empty name used to create "Untitled target" without a word. Ask instead.
    if (!name) { f.placeholder = 'Give it a name first'; f.classList.add('need'); f.focus(); return; }
    const val = (id) => (($('#' + id) || {}).value || '').trim().slice(0, 80);
    const c = newCompany(name, { industry: val('newind'), place: val('newplace'), source, sourceNote: source === 'Other' ? val('newsrcnote') : '' });
    // newCompany already made it active; pinning it makes the hub we are about to
    // open a property of THIS call rather than of whatever ran in between.
    state.active = c.id;
    onChange();
    closeModal();
    onOpen();
  };
  $('#newsave').onclick = submit;
  f.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    // FIRST, before the dialog closes. Enter fires keydown, then keypress; closing
    // moves focus back to #newproj, and Blink delivers this same keystroke's
    // keypress to whatever holds focus THEN — activating the button and re-opening
    // an identical, empty New-company dialog. The user reads that as "it stayed".
    // Preventing the keydown's default suppresses the keypress that carries it.
    // Reproduced and fixed at both 375x812 and 1360x900; it is not device-specific.
    e.preventDefault();
    submit();
  };
}
function promptRename() {
  const p = activeCompany(); if (!p) return;
  openModal('Rename company',
    '<label style="font-size:13px;font-weight:600;display:block;margin-bottom:7px">Company name</label>' +
    '<input class="txt" id="renval" value="' + esc(p.name) + '" maxlength="60">',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn sm" id="rensave">Save</button>');
  const f = $('#renval'); f.focus(); f.select();
  // Hold the ID, not the object. cloud.watch replaces state.companies[id]
  // wholesale on every snapshot, and one can land while this dialog is open —
  // writing the new name onto the company captured when it opened would store it
  // on an orphan nothing reads, and the rename would silently not happen.
  const id = p.id;
  const go = () => {
    const c = state.companies[id]; if (!c) { closeModal(); return; }
    c.name = (f.value || '').trim().slice(0, 60) || 'Untitled target';
    touchCompany(id); onChange(); closeModal();
  };
  $('#rensave').onclick = go;
  f.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    // Same guard as promptNew. Latent here only by accident: renderProjects()
    // rebuilds #railfoot and destroys #renproj, so closeModal's document.contains
    // check fails and focus is never restored to a button that could be activated.
    // One render change away from the same bug.
    e.preventDefault();
    go();
  };
}
function duplicate() {
  const p = activeCompany(); if (!p) return;
  const n = newCompany(p.name + ' (copy)');
  n.d = { ...p.d }; n.g = { ...p.g }; n.s = { ...p.s }; n.i = { ...p.i };
  // Carry the progress too, or a copy of a fully-worked deal reads "Model not
  // started" next to a full set of numbers.
  n.prog = { t: { ...(p.prog && p.prog.t) }, modelDone: (p.prog && p.prog.modelDone) || 0 };
  touchCompany(n.id); onChange();
}
function promptDelete() {
  const p = activeCompany(); if (!p) return;
  openModal('Delete company',
    '<p style="color:var(--tx2)">Delete <b style="color:var(--tx)">' + esc(p.name) +
    '</b> and its scores and model? This cannot be undone.</p>',
    '<button class="btn ghost sm" data-close>Cancel</button><button class="btn danger sm" id="delyes">Delete</button>');
  $('#delyes').onclick = () => { deleteCompany(p.id); onChange(); closeModal(); };
}
