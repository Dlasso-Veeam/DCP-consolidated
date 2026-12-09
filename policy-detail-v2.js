/* policy-detail.js — the policy detail page: create and edit a GitHub policy.
   Carried over from the Inventory prototype's Create policy page (2026-12-03) so there is ONE policy editor, on the Policy page. Inventory no longer has its own: it sends the user here
   with the scope already filled in (sessionStorage key vdc-new-policy, read by the Policy page).
   Needs github-policy-core.js (repositories, policies, matching) and securiti-icons-data.js. The host page sets window.PD_HOST = { onSaved(pol, ctx), onClose(), toast(title, body, opts) }. */

/* the DS icon store, as Inventory reads it (a store entry is { viewBox, paths }, a bare path list, or a whole <svg> string such as the workload logos) */
function pdSvg(name, size) {
  var e = window.__SECURITI_ICONS ? window.__SECURITI_ICONS[name] : null; if (!e) return null;
  if (typeof e === 'string') return e.replace(/^<svg width="[\d.]+" height="[\d.]+"/, '<svg width="' + size + '" height="' + size + '"');
  var entry = Array.isArray(e) ? { viewBox: '0 0 20 20', paths: e } : e; if (!entry.paths) return null;
  return '<svg width="' + size + '" height="' + size + '" viewBox="' + entry.viewBox + '" fill="currentColor" data-securiti-icon="' + name + '" aria-hidden="true">' + entry.paths.map(function (p) { return '<path d="' + (p.d || p) + '"/>'; }).join('') + '</svg>';
}
function pdEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function pdAttrLabel(id) { if (id === 'id') return 'Resource ID'; var a = INV_FATTRS.gh.filter(function (x) { return x.id === id; })[0]; return a ? a.label : id; }
function pdHydrate() {
  document.querySelectorAll('#npPage [data-plv-icon], dialog.np-dlg [data-plv-icon]').forEach(function (el) {
    var sz = parseInt(el.getAttribute('data-plv-icon-size'), 10) || 20;
    el.innerHTML = pdSvg(el.getAttribute('data-plv-icon'), sz) || '';
  });
}
function pdToast(title, body, opts) { if (window.PD_HOST && PD_HOST.toast) PD_HOST.toast(title, body, opts); }
/* the scope of a policy started from Inventory is inherited, so the page says where it came from (Vision Alert, Information) */
function pdOriginNote() {
  if (!NP || NP.mode !== 'create') return '';
  var what = NP.from === 'filters' ? 'the filters you applied in Inventory' : NP.from === 'single' ? 'the repository you selected in Inventory' : NP.from === 'ids' ? 'the objects you selected in Inventory' : '';
  return what ? '<div class="np-origin">' + pdAlert('info', 'The scope was filled in from ' + what + '. You can change it under Data Scope.') + '</div>' : '';
}
function pdAlert(kind, text) { return '<div class="vis-alert vis-alert-' + kind + '" role="' + (kind === 'error' ? 'alert' : 'note') + '">' + (pdSvg(kind === 'warn' ? 'alert-warning-outlined' : kind === 'error' ? 'status-error-outlined' : 'info-outlined', 24) || '') + '<div class="vis-alert-txt">' + text + '</div></div>'; }

/* ══ THE NEW POLICY PAGE (full-page overlay): the policy detail page of the Policy Scope prototype, in the house design ══ */
var NP_PEOPLE = ['Darren Lasso', 'Rehan Jalil', 'Awais Azhar', 'Jonathan Cash', 'Maria Chen', 'Oliver Hart', 'Priya Shah', 'Sam Rivera'];
var NP_ACTIONS = {
  sla: { label: 'SLA Domain', icon: 'policy', req: true, choices: function () { return SLA_ROWS.slice(0, 5).map(function (r) { return r.name; }); } },
  storage: { label: 'Storage Profile', icon: 'store', req: true, choices: function () { return ['Gold - SaaS', 'Silver - SaaS', 'Archive - SaaS']; } },
  email: { label: 'Send Email Notifications', icon: 'bell', req: false, choices: function () { return ['Darren Lasso and Jonathan Cash', 'Policy owner', 'All co-owners']; } }
};
var NP = null;
function npClone(v) { return JSON.parse(JSON.stringify(v)); }
var NP_COLORS = ['#3976fe', '#77af42', '#8bb72b', '#ff7924', '#6f76c3', '#468ba3', '#8b6c95', '#7f8669'];   // the prototype's avatar palette, in the order of NP_PEOPLE
function npInitials(n) { return n.split(' ').map(function (s) { return s[0]; }).slice(0, 2).join(''); }
function npAvatar(n) { var i = NP_PEOPLE.indexOf(n); return '<span class="np-avatar" style="background:' + (NP_COLORS[i] || '#627e92') + '" aria-hidden="true">' + pdEsc(npInitials(n)) + '</span>'; }
/* the objects a rule matches (repositories only in this inventory) */
function npBaseRows() { return GH_OBJECTS.map(function (o, i) { return Object.assign({}, ghProps(o, i), { o: o }); }); }
function npRuleRows(rule) { var rows = npBaseRows(); return rule.kind === 'simple' ? rows.filter(function (r) { return rule.ids.indexOf(r.o.id) >= 0; }) : invFiltersApply(rows, rule.conditions); }
function npCovered() { var seen = {}, out = []; NP.draft.rules.forEach(function (r) { npRuleRows(r).forEach(function (x) { if (!seen[x.o.id]) { seen[x.o.id] = 1; out.push(x); } }); }); return out; }
/* Scope and Actions icons: copied from the attached policy-scope-prototype (its `shapes`); the DS icon store has no eye, trash, bell, server or branch glyph */
/* every glyph on the policy page is a DS icon from securiti-icons-data.js (Unified Icons); chevrons are the DS down chevron turned */
var NP_DS = { plus: 'add-outlined', eye: 'sd-visibility', settings: 'settings-outlined', bin: 'delete-outlined', info: 'info-outlined', list: 'checklist-outlined', branch: 'workflow-outlined', close: 'close-outlined', policy: 'policy-outlined', policyForm: 'policy-outlined', store: 'storage-outlined', bell: 'notifications-outlined', code: 'repositories-outlined', org: 'organization-outlined', group: 'projects-outlined', search: 'search-outlined', down: 'keyboard-arrow-down-outlined', left: 'keyboard-arrow-down-outlined', right: 'keyboard-arrow-down-outlined', filter: 'filter-outlined', play: 'play-arrow-outlined', table: 'table-chart-outlined', chart: 'bar-chart-outlined', dots: 'more-vert-outlined', home: 'home-filled', save: 'save-outlined', saved: 'views-outlined', spark: 'ai-sparkle', edit: 'edit-outlined' };
var NP_CODE = '<svg class="np-ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 3 12 9 18"/><polyline points="15 6 21 12 15 18"/></svg>';
var NP_TURN = { left: 90, right: -90 };
function npIc(n) { if (n === 'codeBrackets') return NP_CODE; var svg = pdSvg(NP_DS[n], 24) || ''; return svg.replace('<svg ', '<svg class="np-ic"' + (NP_TURN[n] ? ' style="transform:rotate(' + NP_TURN[n] + 'deg)"' : '') + ' '); }
function npTok(t) { return '<span class="np-token">' + pdEsc(t) + '</span>'; }
function npSumTok(vals, i) {   /* several values read as one chip: the first value, then ", +n" (the product's pattern); in the Explorer it opens the list of values, elsewhere the full list is on hover */
  var n = vals.length - 1, act = i != null ? ' role="button" aria-haspopup="dialog" onclick="npValuePop(' + i + ',this)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();npValuePop(' + i + ',this)}"' : '';
  return '<span class="np-token np-token-sum' + (i != null ? ' np-token-btn' : '') + '" tabindex="0"' + act + '>' + '<span class="np-sum-first">' + pdEsc(vals[0]) + '</span>' + (n > 0 ? '<span class="np-sum-more">, +' + n + '</span>' : '') + '</span>';
}
function npProp(t) { return '<span class="np-prop">' + pdEsc(t) + '</span>'; }
function npWord(t) { return '<span class="np-word">' + pdEsc(t) + '</span>'; }
/* the rule's expression, as the prototype writes it: the entity, then "with properties" and each condition; a selection of every object is just the entity */
/* the resource ID is the long ID column of the table, not the repository name */
function pdObjId(name) { var o = GH_OBJECTS.filter(function (x) { return x.id === name; })[0]; return o ? ghProps(o, GH_OBJECTS.indexOf(o)).id : name; }
function npIdTok(full) { return '<span class="np-token np-token-id" tabindex="0" data-plv-tip="' + pdEsc(full) + '">' + pdEsc(full) + '</span>'; }
function npTypeTokens(r) {
  var tk = [npTok('Repositories')];
  if (r.kind === 'simple') {
    tk.push(npWord('with properties'), npProp('Resource ID'), npWord(r.ids.length > 1 ? 'is one of' : 'is')); if (r.ids.length > 1) tk.push(npSumTok(r.ids.map(pdObjId))); else r.ids.forEach(function (x) { tk.push(npIdTok(pdObjId(x))); });   // a selection is a fixed list of IDs, so every ID is listed, even when it is every repository (a bare "Repositories" would read as "all, including future ones"), and none is collapsed into "+N more"
  } else {
    r.conditions.forEach(function (c, i) {
      var vs = c.values || [];
      tk.push(npWord(i ? 'and' : 'with properties'), npProp(pdAttrLabel(c.attr)), npWord(npOp(c))); vs.forEach(function (x) { tk.push(c.attr === 'id' ? npIdTok(x) : npTok(x)); });
    });
  }
  return '<div class="np-tokenbox">' + tk.join('') + '</div>';
}
/* Current Scope states what the scope covers: repositories. The organizations and projects those repositories belong to are not part of the scope, so they are not counted. */
function npMetrics() { var n = npCovered().length; return [[n, n === 1 ? 'Repository' : 'Repositories', 'code', 'purple']]; }
function npOverlapAlert() {
  if (NP.mode === 'edit') return '';   // an existing policy is not "added at priority 1"
  var cov = npCovered(), covered = cov.filter(function (x) { var e = effective(x.o, POLS); return e && !e.isDefault; }).length;
  if (!covered) return '';
  var who = covered === 1 ? 'it' : 'them';
  return pdAlert('info', '<strong>' + covered + ' of these ' + cov.length + ' ' + (cov.length === 1 ? 'object' : 'objects') + (covered === 1 ? ' is' : ' are') + ' already covered by an existing policy.</strong> '
    + (NP.draft.active ? 'Nothing changes until you create this policy. It will be added at priority 1, so once it is created it becomes the effective policy for ' + who + '.'
      : 'Nothing changes until you create and activate this policy. It will be added at priority 1, but it stays inactive, so the existing policy remains effective for ' + who + ' until you activate it.')
    + ' If you have permission, you can change the priority order of policies later on the Policy page.');
}
function npRender() {
  var d = NP.draft, p = d, err = NP.errors, body = document.getElementById('npBody');
  var fieldErr = function (k) { return err[k] ? '<div class="np-err">' + pdEsc(err[k]) + '</div>' : ''; };
  var sel = function (id, values, cur, attrs) { return '<select class="form-input np-select" id="' + id + '" ' + (attrs || '') + '>' + values.map(function (v) { return '<option value="' + pdEsc(v) + '"' + (v === cur ? ' selected' : '') + '>' + pdEsc(v) + '</option>'; }).join('') + '</select>'; };
  var meta = pdOriginNote() + '<div class="np-hero-icon">' + npIc('policyForm') + '</div><h2 class="np-h2">Backup &amp; Restore Policy</h2><p class="np-sub">A policy category for Data Backup and Restore operations</p>'
    + '<div class="np-field"><label class="np-label" for="npName">Name<span class="np-req">*</span></label><input class="form-input' + (err.title ? ' np-invalid' : '') + '" id="npName" maxlength="100" aria-invalid="' + (err.title ? 'true' : 'false') + '" value="' + pdEsc(p.title) + '" placeholder="Name this policy" oninput="npDraft(\'title\',this.value)">' + fieldErr('title') + '</div>'
    + '<div class="np-field"><label class="np-label" for="npDesc">Description</label><textarea class="form-input np-textarea" id="npDesc" oninput="npDraft(\'description\',this.value)">' + pdEsc(p.description) + '</textarea></div>'
    + '<div class="np-field"><label class="np-label" for="npOwner">Owner<span class="np-req">*</span></label><span class="np-ownerbox">' + npAvatar(p.owner) + sel('npOwner', NP_PEOPLE, p.owner, 'onchange="npDraft(\'owner\',this.value);npRender()"') + '</span></div>'
    + '<div class="np-field"><label class="np-label" for="npOwnerSearch">Co-owners</label><div class="np-search"><span class="np-search-ic">' + (pdSvg('search-outlined', 20) || '') + '</span><input class="form-input" id="npOwnerSearch" autocomplete="off" placeholder="Search and add" oninput="npLookupOwners()" onclick="npLookupOwners()"></div><div class="np-chips" id="npOwnerChips">' + npOwnerChips() + '</div></div>'
    + '<label class="np-activate"><input type="checkbox" ' + (p.active ? 'checked' : '') + ' onchange="npDraft(\'active\',this.checked)">Activate Policy</label>'
    + '<section class="np-section"><h2 class="np-h2">Workload Type</h2><p class="np-sub" id="npWlWhy">The scope is made of GitHub repositories, so the workload can’t be changed.</p><div class="np-field"><label class="np-label" for="npWl">Workload<span class="np-req">*</span></label><span class="np-ownerbox is-locked"><span class="np-wl-ic">' + (pdSvg('wl-logo-github', 20) || '') + '</span><select class="form-input np-select" id="npWl" disabled aria-describedby="npWlWhy"><option>GitHub</option></select><span class="np-lock-ic" data-plv-tip="The workload can’t be changed for this policy">' + (pdSvg('lock-outlined', 20) || '') + '</span></span></div></section>';
  var m = npMetrics(), ruleLbl = 'Repositories';
  var rules = d.rules.map(function (r) { return '<div class="np-rule"><div class="np-rule-expr" title="' + (r.kind === 'simple' ? 'Selected objects' : 'Dynamic query') + ' · ' + npRuleRows(r).length + ' matches">' + npTypeTokens(r) + '</div><div class="np-rule-acts"><button class="plv-btn plv-btn-secondary np-medium" type="button" aria-label="Edit ' + ruleLbl + ' rule" onclick="npEditRule(\'' + r.id + '\', this)">Edit</button><button class="plv-btn plv-btn-secondary plv-btn-square np-medium" type="button" aria-label="Remove ' + ruleLbl + ' rule" onclick="npRemoveRule(\'' + r.id + '\')">' + npIc('close') + '</button></div></div>'; }).join('') || '<p class="np-scope-empty">Add a scope rule to include objects in this policy.</p>';
  var has = d.rules.length > 0;
  var scope = '<section class="np-section" id="npScope"><h2 class="np-h2">Data Scope</h2><p class="np-sub">Define which data this applies to by setting scope conditions below.</p>'
    + '<div class="np-block"><div class="np-block-t">Current Scope</div><div class="np-metrics" aria-live="polite">' + m.map(function (x) { return '<span class="np-metric"><span class="np-metric-ic np-' + x[3] + '">' + npIc(x[2]) + '</span>' + x[0].toLocaleString('en-US') + ' ' + x[1] + '</span>'; }).join('') + '</div></div>'
    + '<div class="np-block" id="npOverlap"' + (npOverlapAlert() ? '' : ' hidden') + '>' + npOverlapAlert() + '</div>'
    + '<div class="np-block"><div class="np-block-t">Scope Rules <span class="np-info" tabindex="0" data-plv-tip="Explicit selections include the checked objects. Queries include matching objects as inventory changes.">' + npIc('info') + '</span></div>'
    + '<div class="np-scope-toolbar"><div class="np-bar"><button class="plv-btn plv-btn-secondary np-medium" type="button" ' + (has ? 'disabled' : '') + ' aria-label="Add Repository rule" onclick="npAddRule()">' + npIc('plus') + 'Repository</button></div></div>'
    + '<div id="npRules">' + rules + '</div></div></section>';
  var a = d.actions, rows = Object.keys(NP_ACTIONS).filter(function (k) { return a[k]; }).map(function (k) {
    var def = NP_ACTIONS[k], soft = function (label, icon, fn) { return '<button class="plv-btn plv-btn-flat np-medium is-inert" type="button" tabindex="-1" aria-disabled="true">' + npIc(icon) + label + '</button>'; };
    return '<div class="np-action-row"><span class="np-mini">' + npIc(def.icon) + '</span><div class="np-action-text">' + def.label + (k === 'email' ? '' : '<span class="np-req">*</span>') + '<span class="np-action-v">' + (k === 'email' && a[k] === def.choices()[0] ? 'Notify Users · Darren Lasso <u>+1 more</u>' : pdEsc(a[k])) + '</span></div><div class="np-action-buttons">'
      + (k !== 'email' ? soft('Preview', 'eye', 'npPreviewAction') : '') + soft('Edit', 'settings', 'npEditAction') + soft('Delete', 'bin', 'npDeleteAction') + '</div></div>';
  }).join('');
  var actions = '<section class="np-section"><h2 class="np-h2">Actions</h2><p class="np-sub">Defines the automated actions to be executed</p>' + (err.actions ? '<div class="np-err">' + pdEsc(err.actions) + '</div>' : '')
    + '<div class="np-action-list"><div class="np-add-action"><span class="np-label">Actions <span class="np-req">*</span></span><button class="plv-btn plv-btn-tertiary np-medium is-inert" type="button" tabindex="-1" aria-disabled="true">' + npIc('plus') + 'Add Actions</button></div>' + rows + '</div></section>'
    + '<div class="np-bottom"><h2 class="np-h2">Advanced Job Settings</h2><p class="np-sub">Customize advanced job settings if required</p><button class="plv-btn plv-btn-secondary is-inert" type="button" tabindex="-1" aria-disabled="true">' + npIc('settings') + 'Advanced Job Settings</button></div>'
    + '<div class="np-save"><button class="plv-btn plv-btn-secondary" type="button" onclick="npCancel()">Cancel</button><button class="plv-btn plv-btn-primary" type="button" onclick="npSave()">Save Policy</button></div>';
  var keepScroll = body.scrollTop;
  body.innerHTML = '<div class="np-frame"><div class="np-form">' + meta + scope + actions + '</div></div>';
  document.getElementById('npTitle').textContent = d.title || 'Untitled policy';
  body.scrollTop = keepScroll; pdHydrate();
}
function npDraft(k, v) { NP.draft[k] = v; if (k === 'active') { var ov = document.getElementById('npOverlap'), h = npOverlapAlert(); if (ov) { ov.innerHTML = h; ov.hidden = !h; pdHydrate(); } } if (k === 'title') { document.getElementById('npTitle').textContent = v || 'Untitled policy'; if (v.trim() && NP.errors.title) { delete NP.errors.title; var e = document.querySelector('#npName + .np-err'); if (e) e.remove(); } } }
function npOwnerChips() {
  var d = NP.draft, list = d.owners, shown = NP.expandedOwners ? list : list.slice(0, 3);
  return shown.map(function (n) { return '<span class="np-chip">' + npAvatar(n) + pdEsc(n) + '<button type="button" aria-label="Remove ' + pdEsc(n) + ' as co-owner" onclick="npRemoveOwner(' + NP_PEOPLE.indexOf(n) + ')">' + npIc('close') + '</button></span>'; }).join('')
    + (list.length > 3 ? '<button type="button" class="np-chip np-more" onclick="NP.expandedOwners=!NP.expandedOwners;npRefreshChips()">' + (NP.expandedOwners ? 'Show less' : '+' + (list.length - 3) + ' more') + '</button>' : '');
}
function npRefreshChips() { document.getElementById('npOwnerChips').innerHTML = npOwnerChips(); }
function npRemoveOwner(i) { NP.draft.owners = NP.draft.owners.filter(function (n) { return n !== NP_PEOPLE[i]; }); npRefreshChips(); }
function npLookupOwners() {
  var input = document.getElementById('npOwnerSearch'), q = input.value.trim().toLowerCase(), found = NP_PEOPLE.filter(function (n) { return NP.draft.owners.indexOf(n) < 0 && n !== NP.draft.owner && n.toLowerCase().indexOf(q) >= 0; });
  npPopup(input, found.length ? found.map(function (n) { return '<button type="button" onclick="npAddOwner(' + NP_PEOPLE.indexOf(n) + ')">' + npAvatar(n) + ' ' + pdEsc(n) + '</button>'; }).join('') : '<span class="np-nomatch">No matching co-owners</span>');
}
function npAddOwner(i) { if (NP.draft.owners.indexOf(NP_PEOPLE[i]) < 0) NP.draft.owners.push(NP_PEOPLE[i]); npClosePopup(); document.getElementById('npOwnerSearch').value = ''; npRefreshChips(); }
function npPopup(trigger, html) {
  npClosePopup(); var host = document.querySelector('dialog[open]') || document.body, p = document.createElement('div'); p.className = 'np-popup'; p.innerHTML = html; host.appendChild(p);
  var r = trigger.getBoundingClientRect(); p.style.left = Math.max(4, Math.min(r.left, innerWidth - p.offsetWidth - 6)) + 'px'; p.style.top = (r.bottom + 4 + p.offsetHeight > innerHeight ? Math.max(4, r.top - p.offsetHeight - 4) : r.bottom + 4) + 'px';
}
function npClosePopup() { [].forEach.call(document.querySelectorAll('.np-popup'), function (x) { x.remove(); }); }
document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.np-popup, #npOwnerSearch')) npClosePopup(); });
/* small dialogs: confirm, action pick/edit/preview, job settings */
function npAux(title, content, action, cb) {
  NP._aux = cb || null; var d = document.getElementById('npAux');
  d.innerHTML = '<div class="np-aux-shell"><h2 class="np-dialog-title" id="npAuxT">' + pdEsc(title) + '</h2><div class="np-aux-form">' + content + '</div><footer class="np-aux-foot"><button class="plv-btn plv-btn-secondary" type="button" onclick="document.getElementById(\'npAux\').close()">' + (action ? 'Cancel' : 'Close') + '</button>' + (action ? '<button class="plv-btn plv-btn-primary" type="button" onclick="npAuxOk()">' + pdEsc(action) + '</button>' : '') + '</footer></div>';
  d.setAttribute('aria-labelledby', 'npAuxT'); if (!d.open) d.showModal();
}
function npAuxOk() { var f = NP._aux; document.getElementById('npAux').close(); if (f) f(); }
function npPreviewAction(k) { npAux(NP_ACTIONS[k].label, '<p>' + pdEsc(NP.draft.actions[k]) + '</p>'); }
function npEditAction(k) { var def = NP_ACTIONS[k]; npAux(def.label, '<label>' + def.label + '<select id="npActChoice">' + npOpt(def.choices(), NP.draft.actions[k]) + '</select></label>', 'Apply', function () { NP.draft.actions[k] = document.getElementById('npActChoice').value; delete NP.errors.actions; npRender(); }); }
function npDeleteAction(k) { delete NP.draft.actions[k]; npRender(); pdToast('Action removed.', ''); }
function npAddAction() { var missing = Object.keys(NP_ACTIONS).filter(function (k) { return !NP.draft.actions[k]; }); npAux('Add Actions', missing.length ? missing.map(function (k) { return '<button type="button" class="np-pick-option" onclick="npPickAction(\'' + k + '\')">' + npIc(NP_ACTIONS[k].icon) + NP_ACTIONS[k].label + '</button>'; }).join('') : '<p>All available actions are already on this policy.</p>'); }
function npPickAction(k) { document.getElementById('npAux').close(); NP.draft.actions[k] = NP_ACTIONS[k].choices()[0]; npRender(); npEditAction(k); }
function npJobSettings() { npAux('Advanced Job Settings', '<label>Retry attempts<select id="npRetry">' + npOpt(['0', '1', '2', '3', '4', '5'], String(NP.draft.retry)) + '</select></label>', 'Apply', function () { NP.draft.retry = Number(document.getElementById('npRetry').value); pdToast('Job settings updated.', ''); }); }
function npRemoveRule(id) { NP.draft.rules = NP.draft.rules.filter(function (r) { return r.id !== id; }); npRender(); pdToast('Scope rule removed.', ''); }
/* Edit reopens the rule in its own editor: the object picker for a rule that lists objects, the query builder for a rule built from conditions */
function npEditRule(id) { var r = NP.draft.rules.filter(function (x) { return x.id === id; })[0]; if (r) npOpenScope('advanced', r); }
/* + Repository adds the row for every repository; Edit opens the Graph Explorer to narrow it */
function npAddRule() { NP.draft.rules.push({ id: 'r' + Date.now().toString(36), kind: 'advanced', conditions: [] }); delete NP.errors.scope; npRender(); pdToast('Scope rule added. Current Scope updated.', ''); }

/* ── scope dialogs ──────────────────────────────────────────────────────────────────────────────────────────────────────
   The object picker and the Graph Explorer, built to the attached policy-scope-prototype: its dialog structure, its controls (the Explorer's conditions are the prototype's own property / value selects, not the Inventory filter picker) and its measurements. */
var NS = null;
function npFirstCond(attr) {
  var a = npAttrs().filter(function (x) { return x.id === attr; })[0];
  if (a.kind === 'text') return { attr: attr, cond: 'contains', values: [''] };
  return { attr: attr, cond: 'is-one-of', values: [Object.keys(invAttrValues(attr, npBaseRows())).sort()[0]] };
}
function npAttrs() { return INV_FATTRS.gh.filter(function (a) { return a.id !== 'ep'; }).concat([{ id: 'id', label: 'Resource ID', kind: 'list' }]); }   // Resource ID is a property of the Graph Explorer only; an Inventory selection by ID arrives as a Resource ID condition
function npOp(c) {   // the operator as a word, the way the prototype writes it
  var cd = ifpCond(c.cond), n = (c.values || []).length;
  if (cd.type === 'text') return c.cond === 'is-equal-to' ? 'equals' : cd.label;
  return c.cond === 'is-not-one-of' ? (n > 1 ? 'is not one of' : 'is not') : (n > 1 ? 'is one of' : 'equals');
}
function npOpt(vals, cur) { return vals.map(function (v) { return '<option value="' + pdEsc(v) + '"' + (v === cur ? ' selected' : '') + '>' + pdEsc(v) + '</option>'; }).join(''); }
function npOpenScope(mode, rule) {
  var cond = rule ? (rule.kind === 'advanced' ? npClone(rule.conditions) : [{ attr: 'id', cond: 'is-one-of', values: rule.ids.map(pdObjId) }]) : (mode === 'advanced' ? [npFirstCond('project')] : []);
  NS = { mode: mode, ruleId: rule ? rule.id : null, original: rule ? rule.kind : null, ids: {}, search: '', facet: '', region: '', only: false, filters: false, page: 1, size: 20, cond: cond, results: invFiltersApply(npBaseRows(), cond), view: 'table', entity: 'root', qsearch: '', qpage: 1, qsize: 10 };
  if (rule) npRuleRows(rule).forEach(function (r) { NS.ids[r.o.id] = true; });
  if (mode === 'simple' && Object.keys(NS.ids).length) { NS.only = true; NS.filters = true; }   // opened from a rule: show what it carries over, with the Selected only filter visible and on
  npClosePopup(); npDrawScope(); var d = document.getElementById('npScopeDlg'); d.className = mode === 'simple' ? 'np-dlg np-simple' : 'np-dlg np-explorer'; if (!d.open) d.showModal();
  var f = document.getElementById(mode === 'simple' ? 'npObjSearch' : 'npScopeT'); if (f) f.focus({ preventScroll: true });
}
function npCloseScope() { npClosePopup(); document.getElementById('npScopeDlg').close(); NS = null; }
function npDrawScope() { if (NS.mode === 'simple') npDrawSimple(); else npDrawExplorer(); }
/* paging, as the prototype does it */
function npSlice(list, p, size) { var pages = Math.max(1, Math.ceil(list.length / size)), page = Math.min(p, pages), start = (page - 1) * size; return { list: list, page: page, start: start, pages: pages, items: list.slice(start, start + size) }; }
function npPager(P, size, which) {
  /* the Explorer's own footer, as in the product: arrows, the "1 - 50 of 114" range, then Rows per page; built from the suite's shared pager parts (.pg-bar, .pgds-arrow, .pgds-select) */
  var here = P.page, from = P.list.length ? P.start + 1 : 0, to = P.start + P.items.length;
  return '<div class="pg-bar np-pgbar"><div class="pgds-pages"><button type="button" class="pgds-arrow" aria-label="Previous page" ' + (here === 1 ? 'disabled' : '') + ' onclick="npPageTo(\'' + which + '\',' + (here - 1) + ')">' + npIc('left') + '</button><button type="button" class="pgds-arrow" aria-label="Next page" ' + (here === P.pages ? 'disabled' : '') + ' onclick="npPageTo(\'' + which + '\',' + (here + 1) + ')">' + npIc('right') + '</button></div>'
    + '<span class="np-pg-range">' + from + ' - ' + to + ' of ' + P.list.length + '</span>'
    + '<label class="pgds-left"><span class="pgds-txt">Rows per page:</span><select class="pgds-select" aria-label="Rows per page" onchange="npPageSize(\'' + which + '\',this.value)">' + npOpt(['10', '20', '50'], String(size)) + '</select></label></div>';
}
function npPageTo(which, p) { if (which === 'pick') { NS.page = p; npDrawInventory(); } else { NS.qpage = p; npDrawResults(); } }
function npPageSize(which, s) { if (which === 'pick') NS.size = Number(s); else NS.qsize = Number(s); npPageTo(which, 1); }
/* the object picker */
function npDrawSimple() {
  var kind = '<label>Project<select onchange="npSetFilter(\'facet\',this.value)"><option value="">All</option>' + npOpt(['E-commerce', 'CasePilot', 'Regulated', 'Marketing'], NS.facet) + '</select></label><label>Visibility<select onchange="npSetFilter(\'region\',this.value)"><option value="">All</option>' + npOpt(['private', 'public'], NS.region) + '</select></label><label><input type="checkbox" ' + (NS.only ? 'checked' : '') + ' onchange="npSetFilter(\'only\',this.checked)">Selected only</label>';
  document.getElementById('npScopeBody').innerHTML = '<div class="np-simple-shell"><div class="np-simple-head"><h2 class="np-dialog-title" tabindex="-1" id="npScopeT">GitHub Repositories</h2><p class="np-sub-g">Search by name or repository URL to find matches.</p></div><button class="plv-btn plv-btn-secondary plv-btn-square np-simple-close" type="button" aria-label="Close scope dialog" onclick="npCloseScope()">' + npIc('close') + '</button>'
    + '<div class="np-simple-grid"><div class="np-tools"><label class="np-search"><span class="np-search-ic">' + npIc('search') + '</span><input id="npObjSearch" class="np-input" type="search" value="' + pdEsc(NS.search) + '" placeholder="Search" aria-label="Search objects" oninput="npSetFilter(\'search\',this.value)"></label><button class="plv-btn plv-btn-secondary plv-btn-square" type="button" aria-label="Filters" aria-expanded="' + NS.filters + '" title="Filters" onclick="NS.filters=!NS.filters;npDrawSimple()">' + npIc('filter') + '</button></div>'
    + (NS.filters ? '<div class="np-filter-row">' + kind + '</div>' : '') + '<div id="npPickGrid"></div></div>'
    + '<div class="np-sel-status" id="npSelStatus" aria-live="polite"></div><div class="np-simple-footer"><button class="plv-btn plv-btn-secondary" type="button" onclick="npCloseScope()">Cancel</button><button class="plv-btn plv-btn-primary" id="npApply" type="button" onclick="npApplyScope()">' + (NS.ruleId ? 'Apply Selection' : 'Select and Add') + '</button></div></div>';
  npDrawInventory();
}
function npAddr(r) { return 'https://github.com/' + r.org + '/' + r.o.id; }
function npFilteredPick() {
  var q = NS.search.toLowerCase().trim();
  return npBaseRows().filter(function (r) { return (!NS.only || NS.ids[r.o.id]) && (!NS.facet || r.o.project === NS.facet) && (!NS.region || r.vis === NS.region) && (!q || [r.name, r.o.id, npAddr(r)].some(function (s) { return s.toLowerCase().indexOf(q) >= 0; })); });
}
function npSetFilter(k, v) { NS[k] = v; NS.page = 1; npDrawInventory(); }
function npDrawInventory() {
  var P = npSlice(npFilteredPick(), NS.page, NS.size), n = P.items.filter(function (r) { return NS.ids[r.o.id]; }).length; NS.page = P.page;
  document.getElementById('npPickGrid').innerHTML = '<div class="np-pick-scroll"><table class="np-gridtable"><colgroup><col class="np-check-col"><col style="width:26%"><col style="width:29%"><col></colgroup><thead><tr><th><div class="np-check-pair"><input id="npPageCheck" aria-label="Select all on this page" type="checkbox" ' + (P.items.length && n === P.items.length ? 'checked' : '') + ' onchange="npBulk(this.checked?\'page\':\'unpage\')"><button type="button" aria-label="Bulk selection options" onclick="npBulkMenu(this)">' + npIc('down') + '</button></div></th><th>Repository ID</th><th>Repository Name</th><th>Repository URL</th></tr></thead><tbody>'
    + P.items.map(function (r) { var id = r.o.id; return '<tr data-id="' + id + '" class="' + (NS.ids[id] ? 'checked' : '') + '" onclick="npCheck(\'' + id + '\',false)"><td><input type="checkbox" aria-label="Select ' + pdEsc(r.name) + '" ' + (NS.ids[id] ? 'checked' : '') + ' onclick="event.stopPropagation()" onchange="npCheck(\'' + id + '\',true)"></td><td title="' + pdEsc(r.id) + '">' + pdEsc(r.id) + '</td><td title="' + pdEsc(r.name) + '">' + pdEsc(r.name) + '</td><td title="' + pdEsc(npAddr(r)) + '">' + pdEsc(npAddr(r)) + '</td></tr>'; }).join('')
    + '</tbody></table>' + (P.items.length ? '' : '<div class="np-empty"><strong>No matches</strong>Adjust your search or filters.</div>') + '</div>' + npPager(P, NS.size, 'pick');
  document.getElementById('npPageCheck').indeterminate = n > 0 && n < P.items.length;
  document.getElementById('npApply').disabled = !Object.keys(NS.ids).length; document.getElementById('npSelStatus').textContent = Object.keys(NS.ids).length.toLocaleString('en-US') + ' selected';
}
function npCheck(id, refocus) { var sc = document.querySelector('.np-pick-scroll').scrollTop; if (NS.ids[id]) delete NS.ids[id]; else NS.ids[id] = true; npDrawInventory(); document.querySelector('.np-pick-scroll').scrollTop = sc; if (refocus) { var i = document.querySelector('tr[data-id="' + id + '"] input'); if (i) i.focus({ preventScroll: true }); } }
function npBulkMenu(btn) { npPopup(btn, '<button type="button" onclick="npBulk(\'all\')">Select all across all pages (' + npFilteredPick().length + ')</button><button type="button" onclick="npBulk(\'page\')">Select all on this page</button><button type="button" onclick="npBulk(\'none\')">Select none</button>'); }
function npBulk(k) { npClosePopup(); var P = npSlice(npFilteredPick(), NS.page, NS.size); if (k === 'none') NS.ids = {}; else (k === 'all' ? P.list : P.items).forEach(function (r) { if (k === 'unpage') delete NS.ids[r.o.id]; else NS.ids[r.o.id] = true; }); npDrawInventory(); }
/* Graph Explorer */
function npDrawExplorer() {
  /* the header and query card as the product draws them: breadcrumb over the title; Save View, Saved Views, Table | Relationship, Use Query, Cancel; then the query strip with Run Query, the builder | code toggle and the query menu, and the resize handle */
  var views = [['table', 'table', 'Table'], ['rel', 'branch', 'Relationship']];
  if (NS.view === 'graph') NS.view = 'table';
  document.getElementById('npScopeBody').innerHTML = '<div class="np-exp-shell"><div class="np-exp-head"><div class="np-exp-titles"><nav class="np-crumb" aria-label="Breadcrumb"><button type="button" class="np-crumb-home" aria-label="Home" onclick="npCloseScope()">' + npIc('home') + '</button>' + npIc('right') + '<button type="button" class="np-crumb-link" onclick="npCloseScope()">Policies</button>' + npIc('right') + '</nav><h2 class="np-dialog-title" id="npScopeT" tabindex="-1">Graph Explorer</h2></div>'
    + '<div class="np-exp-controls"><button class="plv-btn plv-btn-secondary" type="button" id="npSaveView" onclick="npSaveView()">' + npIc('save') + '<span>Save View</span></button><button class="plv-btn plv-btn-secondary" type="button" onclick="npLoadQuery(this)">' + npIc('saved') + 'Saved Views</button>'
    + '<div class="np-views" role="group" aria-label="Query result view">' + views.map(function (v) { return '<button type="button" id="npView-' + v[0] + '" aria-pressed="' + (NS.view === v[0]) + '" class="' + (NS.view === v[0] ? 'active' : '') + '" onclick="npSetView(\'' + v[0] + '\')">' + npIc(v[1]) + v[2] + '</button>'; }).join('') + '</div>'
    + '<button class="plv-btn plv-btn-primary" type="button" id="npApply" onclick="npApplyScope()">Use Query</button><button class="plv-btn plv-btn-secondary" type="button" onclick="npCloseScope()">Cancel</button></div></div>'
    + '<div class="np-exp-main"><div class="np-query-bar"><div class="np-query-editor" id="npQueryEditor"><div id="npConditions"></div></div><div class="np-exp-controls"><button class="plv-btn plv-btn-primary" type="button" id="npRun" onclick="npRun()">' + npIc('play') + 'Run Query</button>'
    + '<div class="np-views np-modes" role="group" aria-label="Query editor"><button type="button" class="active" aria-pressed="true" title="Query builder" aria-label="Query builder">' + npIc('filter') + '</button><button type="button" aria-pressed="false" title="View query definition" aria-label="View query definition" onclick="npShowDefinition()">' + npIc('codeBrackets') + '</button></div>'
    + '<button class="plv-btn plv-btn-secondary plv-btn-square" type="button" aria-label="Query options" onclick="npQueryMenu(this)">' + npIc('dots') + '</button></div></div>'
    + '<div class="np-resize" id="npResize" role="separator" aria-orientation="horizontal" aria-label="Resize query editor" title="Drag to resize"><i></i></div>'
    + '<div class="np-result-note" aria-live="polite" id="npResultNote"></div><div class="np-exp-layout"><aside class="np-entities" id="npEntities"></aside><div class="np-exp-grid"><div class="np-exp-search"><label class="np-search"><span class="np-search-ic np-search-r">' + npIc('search') + '</span><input class="np-input" id="npQSearch" type="search" aria-label="Search results" placeholder="Search" value="' + pdEsc(NS.qsearch) + '" oninput="NS.qsearch=this.value;NS.qpage=1;npDrawResults()"></label></div><div class="np-result-scroll" id="npResultRows"></div><div id="npResultPager"></div></div></div></div></div>';
  npDrawConditions(); npDrawResults(); npWireResize();
}
function npWireResize() {
  var h = document.getElementById('npResize'), ed = document.getElementById('npQueryEditor'); if (!h || !ed) return;
  h.addEventListener('pointerdown', function (e) {
    var y0 = e.clientY, h0 = ed.getBoundingClientRect().height; h.setPointerCapture(e.pointerId);
    function mv(ev) { ed.style.minHeight = Math.max(0, Math.min(320, h0 + ev.clientY - y0)) + 'px'; }
    function up() { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); }
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
  });
}
function npCondValue(c, i) {
  var cd = ifpCond(c.cond), vs = c.values || [], lbl = 'aria-label="Filter ' + (i + 1) + ' value"';
  if (cd.type === 'text') return '<input class="value" ' + lbl + ' type="text" value="' + pdEsc(vs[0] || '') + '" placeholder="Name" oninput="npCondText(' + i + ',this.value)">';
  if (vs.length > 1 && c.attr === 'id') return npSumTok(vs, i);   // a selection can carry up to 100 long IDs; one chip shows the first and how many more, the full list is on hover
  if (vs.length > 1) return npSumTok(vs, i);   // several values arrive from an Inventory filter; they read as one chip
  return '<select class="value" ' + lbl + ' onchange="npCondValueChange(' + i + ',this.value)">' + npOpt(Object.keys(invAttrValues(c.attr, npBaseRows())).sort(), vs[0]) + '</select>';
}
function npDrawConditions() {
  document.getElementById('npConditions').innerHTML = '<div class="np-cond-group"><span class="np-ent"><span class="np-ent-chip">Repositories</span>' + npWord('with properties') + '</span>' + NS.cond.map(function (c, i) {
    return (i ? npWord('and') : '') + '<span class="np-filt"><button type="button" class="vchip vchip-default np-prop-chip" id="npProp' + i + '" aria-haspopup="menu" aria-label="Filter ' + (i + 1) + ' property: ' + pdEsc(pdAttrLabel(c.attr)) + '" onclick="npPropMenu(' + i + ',this)">' + pdEsc(pdAttrLabel(c.attr)) + '</button>' + npWord(npOp(c)) + npCondValue(c, i)
      + '<button type="button" class="np-iconbtn" aria-label="Filter ' + (i + 1) + ' options" title="Filter options" onclick="npFilterMenu(' + i + ',this)">' + npIc('dots') + '</button></span>';
  }).join('') + '<button type="button" class="np-iconbtn" aria-label="Query group options" title="Query group options" onclick="npGroupMenu(this)">' + npIc('dots') + '</button></div>';
  document.getElementById('npRun').disabled = NS.cond.some(function (c) { return ifpCond(c.cond).type === 'text' && !(c.values[0] || '').trim(); });
}
/* the value list a summary chip opens: operator, search, every candidate value with a checkbox (the filter's own values first), Apply */
function npValueOptions(c) {
  var rows = npBaseRows(), cur = c.values || [], rest;
  if (c.attr === 'id') { var nm = {}; rows.forEach(function (r) { nm[r.id] = r.name; }); rest = rows.map(function (r) { return r.id; }).filter(function (v) { return cur.indexOf(v) < 0; }); return cur.concat(rest).map(function (v) { return { v: v, hint: nm[v] || '' }; }); }
  rest = Object.keys(invAttrValues(c.attr, rows)).sort().filter(function (v) { return cur.indexOf(v) < 0; }); return cur.concat(rest).map(function (v) { return { v: v, hint: '' }; });
}
function npValuePop(i, chip) {
  var c = NS.cond[i], opts = npValueOptions(c); NS._vp = { i: i, op: c.cond, sel: {}, q: '', opts: opts }; (c.values || []).forEach(function (v) { NS._vp.sel[v] = true; });
  npClosePopup(); var host = document.querySelector('dialog[open]') || document.body, p = document.createElement('div'); p.className = 'np-popup np-vpop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Edit values');
  p.innerHTML = '<select class="np-vpop-op" aria-label="Operator" onchange="NS._vp.op=this.value">' + [['is-one-of', 'Is one of'], ['is-not-one-of', 'Is not one of']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === c.cond ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
    + '<label class="np-search np-vpop-search"><span class="np-search-ic">' + npIc('search') + '</span><input class="np-input" type="search" aria-label="Search values" placeholder="Search" oninput="NS._vp.q=this.value;npValueList()"></label><div class="np-vpop-list" id="npVList"></div>'
    + '<button type="button" class="plv-btn plv-btn-primary np-vpop-apply" id="npVApply" onclick="npValueApply()">Apply</button>';
  host.appendChild(p); npValueList();
  var r = chip.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px'; p.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - p.offsetHeight - 8)) + 'px';
  var f = p.querySelector('input'); if (f) f.focus({ preventScroll: true });
}
function npValueList() {
  var vp = NS._vp, q = vp.q.trim().toLowerCase(), L = document.getElementById('npVList'); if (!L) return;
  var shown = vp.opts.filter(function (o) { return !q || o.v.toLowerCase().indexOf(q) >= 0 || o.hint.toLowerCase().indexOf(q) >= 0; });
  L.innerHTML = shown.map(function (o) { return '<label class="np-vrow' + (vp.sel[o.v] ? ' on' : '') + '"><input type="checkbox" ' + (vp.sel[o.v] ? 'checked' : '') + ' data-v="' + pdEsc(o.v) + '" onchange="npValueToggle(this)"><span class="np-vrow-t"><span class="np-vrow-v">' + pdEsc(o.v) + '</span>' + (o.hint ? '<small>' + pdEsc(o.hint) + '</small>' : '') + '</span></label>'; }).join('') || '<div class="np-empty">No matches</div>';
  document.getElementById('npVApply').disabled = !Object.keys(vp.sel).length;
}
function npValueToggle(cb) { var vp = NS._vp, v = cb.getAttribute('data-v'); if (cb.checked) vp.sel[v] = true; else delete vp.sel[v]; cb.closest('.np-vrow').classList.toggle('on', cb.checked); document.getElementById('npVApply').disabled = !Object.keys(vp.sel).length; }
function npValueApply() {
  var vp = NS._vp; if (!Object.keys(vp.sel).length) return;
  var c = NS.cond[vp.i]; c.cond = vp.op; c.values = vp.opts.map(function (o) { return o.v; }).filter(function (v) { return vp.sel[v]; });
  npClosePopup(); NS._vp = null; npDrawConditions(); npInvalidate();
}
function npPropMenu(i, btn) { npPopup(btn, npAttrs().map(function (a) { return '<button type="button" role="menuitem"' + (NS.cond[i].attr === a.id ? ' aria-current="true"' : '') + ' onclick="npClosePopup();npCondProp(' + i + ',\'' + a.id + '\')">' + pdEsc(a.label) + '</button>'; }).join('')); }
function npFilterMenu(i, btn) { npPopup(btn, '<button type="button" onclick="npClosePopup();npRemoveFilter(' + i + ')">Remove filter</button>'); }
function npGroupMenu(btn) { npPopup(btn, '<button type="button" onclick="npClosePopup();npAddFilter()">Add property filter</button>'); }
function npSaveView() { window._npSaved = window._npSaved || []; window._npSaved.push(['Saved view ' + (window._npSaved.length + 1), npClone(NS.cond)]); var b = document.getElementById('npSaveView'); b.querySelector('span').textContent = 'Saved'; setTimeout(function () { var x = document.getElementById('npSaveView'); if (x) x.querySelector('span').textContent = 'Save View'; }, 1600); }
function npInvalidate() { NS.results = null; NS.qpage = 1; NS.entity = 'root'; document.getElementById('npRun').disabled = NS.cond.some(function (c) { return ifpCond(c.cond).type === 'text' && !(c.values[0] || '').trim(); }); npDrawResults(); }
function npAddFilter() { var k = ['project', 'vis', 'name'].filter(function (f) { return !NS.cond.some(function (c) { return c.attr === f; }); })[0] || 'name'; NS.cond.push(npFirstCond(k)); npDrawConditions(); npInvalidate(); var e = document.getElementById('npProp' + (NS.cond.length - 1)); if (e) e.focus(); }
function npCondProp(i, k) { NS.cond[i] = npFirstCond(k); npDrawConditions(); npInvalidate(); var e = document.querySelector('[aria-label="Filter ' + (i + 1) + ' value"]'); if (e) e.focus(); }
function npCondValueChange(i, v) { NS.cond[i].values = [v]; npInvalidate(); }
function npCondText(i, v) { NS.cond[i].values = [v]; npInvalidate(); }
function npRemoveFilter(i) { NS.cond.splice(i, 1); npDrawConditions(); npInvalidate(); }
function npRun() { if (document.getElementById('npRun').disabled) return; NS.results = invFiltersApply(npBaseRows(), NS.cond); NS.qpage = 1; NS.qsearch = ''; document.getElementById('npQSearch').value = ''; npDrawResults(); }
function npSetView(k) { NS.view = k; NS.qpage = 1;['table', 'graph', 'rel'].forEach(function (v) { var b = document.getElementById('npView-' + v); if (!b) return; b.classList.toggle('active', v === k); b.setAttribute('aria-pressed', v === k); }); npDrawResults(); }
function npLoadQuery(btn) {
  var presets = [['All repositories', []], ['Regulated projects', [{ attr: 'project', cond: 'is-one-of', values: ['Regulated'] }]], ['Archived repositories', [{ attr: 'archived', cond: 'is-one-of', values: ['true'] }]], ['Public repositories', [{ attr: 'vis', cond: 'is-one-of', values: ['public'] }]]];
  presets = presets.concat(window._npSaved || []); window._npPresets = presets; npPopup(btn, presets.map(function (p, i) { return '<button type="button" onclick="npPreset(' + i + ')">' + pdEsc(p[0]) + '</button>'; }).join(''));
}
function npPreset(i) { npClosePopup(); NS.cond = npClone(window._npPresets[i][1]); npDrawConditions(); npInvalidate(); }
function npQueryMenu(btn) { npPopup(btn, '<button type="button" onclick="npPreset0()">Clear filters</button><button type="button" onclick="npClosePopup();npShowDefinition()">View query definition</button>'); }
function npPreset0() { npClosePopup(); NS.cond = []; npDrawConditions(); npInvalidate(); }
function npShowDefinition() { npAux('Query definition', '<p>' + npTypeTokens({ kind: 'advanced', conditions: NS.cond }) + '</p>'); }
function npQueryHelp() { npAux('Graph Explorer', '<p>Use <b>+</b> to add a property filter. Select <b>Run Query</b> to refresh the matching objects. Review the results in Table, Graph, or Relationship view, then choose <b>Use Query</b> to apply the dynamic rule.</p>'); }
function npRelPairs(r, i) { return [['Contains', 'Branches', 3 + i % 5], ['Has members', 'Contributors', 2 + (i * 3) % 9]]; }
function npResultTable(headers, rows) { return '<table class="np-gridtable"><thead><tr>' + headers.map(function (h) { return '<th>' + pdEsc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (line) { return '<tr>' + line.map(function (cell) { return '<td title="' + pdEsc(cell) + '">' + pdEsc(cell) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
function npActiveRows() { var list = NS.results || [], q = NS.qsearch.trim().toLowerCase(); return list.filter(function (r) { return !q || [r.name, r.o.project, r.org, r.vis].some(function (s) { return String(s).toLowerCase().indexOf(q) >= 0; }); }); }
function npResultsHtml(items) {
  if (NS.results === null) return '<div class="np-empty"><strong>Run Query to refresh results</strong>Your scope conditions have changed.</div>';
  if (!items.length) return '<div class="np-empty"><strong>No matches</strong>' + (NS.qsearch ? 'Try another search.' : 'Adjust the filters or use this query for future matches.') + '</div>';
  if (NS.view === 'graph') return items.map(function (r, i) { return '<div class="np-graph-row"><span class="np-node">' + pdEsc(r.name) + '</span><i class="np-line"></i><div class="np-leaves">' + npRelPairs(r, i).map(function (p) { return '<div class="np-leaf">' + p[2] + ' ' + p[1] + '</div>'; }).join('') + '</div></div>'; }).join('');
  if (NS.view === 'rel') return npResultTable(['Source', 'Relationship', 'Target', 'Count'], items.reduce(function (a, r, i) { return a.concat(npRelPairs(r, i).map(function (p) { return [r.name, p[0], p[1], String(p[2])]; })); }, []));
  return npResultTable(['Name', 'Project', 'Integration', 'Visibility', 'Archived', 'Organization'], items.map(function (r) { return [r.name, r.o.project, r.o.integ, r.vis, r.archived, r.org]; }));
}
function npDrawResults() {
  document.getElementById('npApply').disabled = NS.results === null;
  var roots = NS.results || [], P = npSlice(npActiveRows(), NS.qpage, NS.qsize); NS.qpage = P.page;
  document.getElementById('npResultNote').innerHTML = NS.results === null ? 'Run the query to preview matching objects.' : '';   // the count and paging live in the footer pager, as in the product
  document.getElementById('npEntities').innerHTML = '<div class="np-entities-title"><strong>Entities</strong><small>' + (NS.results === null ? 'Awaiting query' : P.list.length > P.items.length ? 'Displaying partial results' : 'Displaying results') + ' ' + npIc('info') + '</small></div><button type="button" class="np-entity-item active"><span class="np-dot"></span>' + npIc('code') + 'Repositories<span class="np-entity-count">' + roots.length + '</span></button>';
  document.getElementById('npResultRows').innerHTML = npResultsHtml(P.items); document.getElementById('npResultPager').innerHTML = npPager(P, NS.qsize, 'query');
  if (['10', '20', '50'].indexOf(String(NS.qsize)) < 0) { var sel = document.getElementById('npResultPager').querySelector('select'); sel.add(new Option(String(NS.qsize), String(NS.qsize), true, true)); }
}

/* ── hosting: the page is a screen of the Policy page; it is mounted once and opened with a policy to edit or a scope to start from ── */
function pdMount(container) {
  /* the header of the reference policy page: breadcrumb, the policy name as the page title, and Save Policy / Cancel / Help on the right, above the form card */
  container.innerHTML = '<div id="npPage"><div class="topbar np-topbar"><div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:16px"><div style="min-width:0">'
    + '<div class="breadcrumbs"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg><span class="bc-sep">&rsaquo;</span><span>Data Backup</span><span class="bc-sep">&rsaquo;</span><span>Data Backup &amp; Restore Policies</span></div>'
    + '<div id="npTitle" class="np-page-title">Untitled policy</div></div>'
    + '<div style="display:flex;gap:8px;align-items:center;flex:none"><button class="plv-btn plv-btn-primary" type="button" onclick="npSave()"><span data-plv-icon="save-outlined" data-plv-icon-size="20" style="display:inline-flex"></span>Save Policy</button><button class="plv-btn plv-btn-secondary" type="button" onclick="npCancel()">Cancel</button><button class="np-hd-act" type="button" aria-label="Help" onclick="npHelp()"><span data-plv-icon="help-circle-outlined" data-plv-icon-size="20"></span></button></div></div></div>'
    + '<div class="np-body"><div class="np-pagewrap"><div class="np-scroll" id="npBody"></div></div></div></div>';
  if (!document.getElementById('npScopeDlg')) {
    var w = document.createElement('div');
    w.innerHTML = '<dialog id="npScopeDlg" class="np-dlg" aria-labelledby="npScopeT"><div id="npScopeBody"></div></dialog><dialog id="npAux" class="np-dlg np-aux" aria-label="Policy"></dialog>';
    while (w.firstChild) document.body.appendChild(w.firstChild);
  }
  pdHydrate();
}
/* a stored policy as the page's scope rules: the objects it lists by ID, and the conditions it matches (a project or archived rule is the same as the equivalent conditions) */
function pdRulesOf(p) {
  var rules = [];
  if (p.direct && p.direct.length) rules.push({ id: 'r1', kind: 'simple', ids: p.direct.slice() });
  if (p.conds || p.rule) {
    var c = p.conds ? npClone(p.conds) : [];
    if (!p.conds && p.rule.project) c.push({ attr: 'project', cond: 'is-one-of', values: p.rule.project.slice() });
    if (!p.conds && p.rule.archived) c.push({ attr: 'archived', cond: 'is-one-of', values: ['true'] });
    rules.push({ id: 'r2', kind: 'advanced', conditions: c });
  }
  return rules;
}
/* o: { policy } to edit one, or { rule, from } to create one with the scope already filled in (from: 'ids' | 'filters' | 'single'), or nothing for a blank policy */
function pdOpen(o) {
  o = o || {}; var p = o.policy || null;
  NP = { mode: p ? 'edit' : 'create', polId: p ? p.id : null, expandedOwners: false, errors: {}, from: o.from || (p ? 'edit' : 'blank'),
    draft: { title: p ? p.name : '', description: p ? (p.description || '') : '', owner: p && p.owner ? p.owner : 'Darren Lasso', owners: [], active: p ? !!p.enabled : true,
      actions: { sla: p ? p.sla : 'Gold - SaaS', storage: 'Gold - SaaS', email: 'Darren Lasso and Jonathan Cash' }, retry: 3, rules: p ? pdRulesOf(p) : (o.rule ? [o.rule] : []) } };
  document.getElementById('npTitle').textContent = NP.draft.title || 'Untitled policy';
  npRender();
}
function pdClose() { NP = null; var b = document.getElementById('npBody'); if (b) b.innerHTML = ''; if (window.PD_HOST && PD_HOST.onClose) PD_HOST.onClose(); }
function npCancel() {
  if (!NP) return; var edit = NP.mode === 'edit';
  npAux(edit ? 'Discard your changes?' : 'Discard this policy?', '<p>' + (edit ? 'Your changes haven’t been saved. Leave this page and discard them?' : 'The policy hasn’t been saved. Leave this page and discard it?') + '</p>', edit ? 'Discard changes' : 'Discard policy', function () { pdClose(); });
}
function npSave() {
  var d = NP.draft, err = {};
  if (!d.title.trim()) err.title = 'Enter a policy name.';
  if (!d.actions.sla || !d.actions.storage) err.actions = 'Add an ' + (!d.actions.sla ? 'SLA Domain' : 'Storage Profile') + ' before saving.';
  if (!d.rules.length) err.scope = 'Add a scope rule.';
  NP.errors = err;
  if (Object.keys(err).length) { npRender(); var first = document.querySelector('.np-err'); if (first) first.scrollIntoView({ block: 'center' }); if (err.scope) pdToast('Add a scope rule to include objects in this policy.', ''); return; }
  var sla = SLA_ROWS.filter(function (r) { return r.name === d.actions.sla; })[0] || SLA_ROWS[0], cov = npCovered(), direct = [], adv = null, created = NP.mode === 'create', pol;
  d.rules.forEach(function (r) { if (r.kind === 'simple') direct = direct.concat(r.ids); else if (!adv) adv = r; });
  if (created) {
    var top = POLS.reduce(function (m, x) { var k = /^n(\d+)$/.exec(x.id); return k ? Math.max(m, +k[1]) : m; }, 0);
    pol = { id: 'n' + (top + 1), prio: 1 };
    POLS.forEach(function (p) { if (p.count == null) p.count = polCount(p); p.prio++; });   // a new policy takes priority 1; every other policy moves down one (their instance counts are fixed first, they are derived from the priority)
    POLS.unshift(pol); DEFAULT_POLICY.prio = POLS.length + 1;
  } else pol = POLS.filter(function (x) { return x.id === NP.polId; })[0];
  pol.name = d.title.trim(); pol.enabled = d.active; pol.sla = sla.name; pol.freq = sla.freq; pol.ret = sla.retN; pol.direct = direct; pol.count = cov.length; pol.owner = d.owner; pol.description = d.description;
  delete pol.rule; if (adv) pol.conds = npClone(adv.conditions); else delete pol.conds;
  ghPersistPols();
  var ctx = { created: created, count: cov.length, name: pol.name };
  if (window.PD_HOST && PD_HOST.onSaved) PD_HOST.onSaved(pol, ctx);
}
function npHelp() { npAux('Policy detail', '<p>' + (NP && NP.from === 'ids' ? 'The scope was filled in from your Inventory selection, by resource ID. ' : NP && NP.from === 'filters' ? 'The scope was filled in from the filters you had applied in Inventory. ' : '') + 'Open <strong>Data Scope</strong> to add or change the scope rule.</p><p>Save Policy adds a new policy to the policy list at priority 1. If you have permission, you can change the priority order of policies later on the Policy page.</p>'); }
function npApplyScope() {
  if (NS.mode === 'simple' && !Object.keys(NS.ids).length) return; if (NS.mode === 'advanced' && NS.results === null) return;
  var rule = { id: NS.ruleId || 'r' + Date.now().toString(36), kind: NS.mode };
  if (NS.mode === 'simple') rule.ids = Object.keys(NS.ids); else rule.conditions = npClone(NS.cond);
  var at = NP.draft.rules.map(function (r) { return r.id; }).indexOf(rule.id);
  if (at >= 0) NP.draft.rules[at] = rule; else NP.draft.rules.push(rule);
  delete NP.errors.scope; npCloseScope(); npRender(); pdToast('Scope rule applied. Current Scope updated.', '');
}
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape' || !NP || document.querySelector('dialog.np-dlg[open]')) return;
  var pg = document.getElementById('npPage'); if (pg && pg.offsetParent) { e.preventDefault(); npCancel(); }
});

/* tooltips of this page: fixed, clamped to the window, flipped under when there is no room above */
(function pdTips() {
  var tip = null, cur = null, SEL = '#npPage [data-plv-tip], dialog.np-dlg [data-plv-tip]';
  function el() { if (!tip) { tip = document.createElement('div'); tip.className = 'plv-tipbubble'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); } return tip; }
  function hide() { if (tip) tip.classList.remove('show'); cur = null; }
  function show(t) {
    var txt = t.getAttribute('data-plv-tip'); if (!txt) { hide(); return; }
    var b = el(), host = t.closest('dialog[open]') || document.body; if (b.parentNode !== host) host.appendChild(b);
    b.textContent = txt; b.classList.add('show'); cur = t; b.style.left = '0px'; b.style.top = '-9999px';
    var r = t.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, pad = 8, gap = 8, vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    var left = Math.max(pad, Math.min(r.left + r.width / 2 - w / 2, vw - w - pad)), top = r.top - h - gap;
    if (top < pad) top = r.bottom + gap;
    top = Math.max(pad, Math.min(top, vh - h - pad));
    b.style.left = Math.round(left) + 'px'; b.style.top = Math.round(top) + 'px';
  }
  function tipOf(e) { return e.target.closest && e.target.closest(SEL); }
  document.addEventListener('mouseover', function (e) { var t = tipOf(e); if (t && t !== cur) show(t); });
  document.addEventListener('mouseout', function (e) { var t = tipOf(e); if (!t) return; var to = e.relatedTarget; if (!to || !to.closest || to.closest(SEL) !== t) hide(); });
  document.addEventListener('focusin', function (e) { var t = tipOf(e); if (t) show(t); });
  document.addEventListener('focusout', hide);
  document.addEventListener('click', hide, true);
  window.addEventListener('scroll', hide, true);
})();
