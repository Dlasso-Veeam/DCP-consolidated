// dest-cards-audit.js — the Destination-step card audit. Run it IN protected-data.html (paste in the console, or
// fetch('/scripts/dest-cards-audit.js').then(r => r.text()).then(eval)). It renders the Destination step for one
// sample item of every resource type in every workload and returns { patterns, flags }.
//
// WHY (2026-12-15): the destination cards drifted per workload ("Source environment" vs "Original location" vs
// "Another user"; no first line on some cards; a fallback string shown as the name). Flags below are the rules:
//   1. Original card title is "Original <noun>"; Different card title is "Different <noun>".
//   2. Every card except Export has a first line: the current name on Original, "Select a/an <noun>" on Different
//      (or "none available" when locked).
//   3. The first line is never a generic fallback ("Source environment", "Original ...").
//   4. Export is the last card of the same row (never a full-width card below).
// Forest/AD needs ws.forest state, so it is not sampled here: check it by hand.
(function () {
  function dom(h) { var d = document.createElement('div'); d.innerHTML = h; return d; }
  function card(c) { return { t: ((c.querySelector('.ws-cfg-choice-title,.ws-target-card-title') || {}).textContent || '').trim(), m: [].map.call(c.querySelectorAll('.ws-target-card-meta'), function (m) { return m.textContent.trim(); }), cls: c.className }; }
  var pat = {}, flags = {};
  function flag(s) { flags[s] = 1; }
  function audit(label, h) {
    var d = dom(h), cs = [].map.call(d.querySelectorAll('.ws-cfg-choice,.ws-target-card'), card);
    pat[cs.map(function (c) { return c.t + ' => ' + (c.m[0] || '(none)').replace(/[A-Za-z0-9_.@-]{3,}$/, '<name>'); }).join(' || ')] = label;
    cs.forEach(function (c, i) {
      var exp = /export/i.test(c.t), orig = /^(Original|Source)/.test(c.t), diff = /^(Different|Another|Alternate|New)/.test(c.t);
      if (!exp && !c.m.length) flag(label + ': "' + c.t + '" has no first line');
      if (orig && !/^Original /.test(c.t)) flag(label + ': title "' + c.t + '" should be "Original <noun>"');
      if (diff && !/^Different /.test(c.t)) flag(label + ': title "' + c.t + '" should be "Different <noun>"');
      if (diff && c.m.length && !/^(Select (a|an) |— none)/.test(c.m[0]) && !c.cls.match(/is-selected/)) flag(label + ': Different card first line "' + c.m[0] + '"');
      if (c.m.length && /^(Source environment|Original )/.test(c.m[0])) flag(label + ': first line is a fallback label "' + c.m[0] + '"');
      if (exp && i !== cs.length - 1) flag(label + ': Export is not the last card');
    });
    if (d.querySelector('.ws-target-card--wide,.ws-target-card-full')) flag(label + ': full-width card (Export must sit in the row)');
  }
  var wls = ['Google Workspace', 'Jira', 'Okta WIC', 'Dynamics 365', 'Power Platform', 'GitHub', 'GitLab', 'Azure DevOps', 'Entra ID', 'Confluence', 'Microsoft 365'];
  wls.forEach(function (w) {
    var types = {}; RESOURCES.filter(function (x) { return x.wl === w; }).forEach(function (x) { types[x.type] = x; });
    Object.keys(types).forEach(function (t) {
      state.restorePlan.clear(); state.restorePlan.set(types[t].id, {}); ws.config = {};
      try {
        var h = w === 'Dynamics 365' ? wsRenderD365Destination() : w === 'Power Platform' ? wsRenderPpDestination(1, 'item', ws.config) : wsRenderReview('dest');
        if (h && dom(h).querySelector('.ws-cfg-choice,.ws-target-card')) audit(w + '/' + t, h);
      } catch (e) { flag('ERR ' + w + '/' + t + ': ' + e.message); }
    });
  });
  // D365 records and fields are not in RESOURCES (keys like "rec-accounts-0"), so they are sampled on their own: this is the cart that showed "Source environment" as the name (2026-12-15).
  ['rec-accounts-0', 'rec-contacts-1'].forEach(function (k) {
    try { if (!_resolveD365Record(k)) return; state.restorePlan.clear(); state.restorePlan.set(k, {}); ws.config = {}; audit('Dynamics 365/record ' + k, wsRenderD365Destination()); } catch (e) { flag('ERR D365 record ' + k + ': ' + e.message); }
  });
  state.restorePlan.clear();
  return { patterns: pat, flags: Object.keys(flags) };
})();
