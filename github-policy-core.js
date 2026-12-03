/* github-policy-core.js — the GitHub repositories, policies and rules that Inventory and the Policy page share.

   One seed, one set of matching rules: a policy created on either page is seen identically by both. Moved verbatim from data-inventory.html (2026-12-03). */

function seedPolicies() {
  return [
    { id: 'p1', prio: 1, name: 'Regulated repos - hourly', enabled: true, sla: 'Gold - SaaS', freq: 'Every 1 hour', ret: 365, direct: [], rule: { project: ['Regulated'] } },
    { id: 'p2', prio: 2, name: 'Critical repos - hourly', enabled: true, sla: 'Gold - SaaS', freq: 'Every 1 hour', ret: 90, direct: ['vendor-adapters'] },   // vendor-adapters is in the marketing integration, which Default Backup doesn't cover: leaving this policy leaves it with nothing
    { id: 'p3', prio: 3, name: 'CasePilot repos - daily', enabled: true, sla: 'Silver - SaaS', freq: 'Every 1 day', ret: 180, direct: [], rule: { project: ['CasePilot'] } },
    { id: 'p4', prio: 4, name: 'Critical repos - weekly', enabled: true, sla: 'Silver - SaaS', freq: 'Every 1 week', ret: 365, direct: ['whiskerworks-api', 'whiskerworks-docs'] },
    { id: 'p5', prio: 5, name: 'Experiments - daily', enabled: false, sla: 'Bronze - SaaS', freq: 'Every 1 day', ret: 30, direct: ['whiskerworks-legacy'] },
    { id: 'p6', prio: 6, name: 'Archive repos - monthly', enabled: true, sla: 'Bronze - SaaS', freq: 'Every 1 month', ret: 730, direct: ['whiskerworks-shop'], rule: { archived: true } }
  ].concat(genPolicies(7));
}
/* a realistic tail so the list has real scale: sequential priorities, none of them cover the seeded objects */

function genPolicies(start) {
  var names = ['Platform services - hourly', 'Payments - hourly', 'Identity - hourly', 'Mobile apps - daily', 'Data pipelines - daily', 'Infra as code - daily', 'Customer portals - daily', 'Internal tools - daily', 'Docs sites - weekly', 'Design systems - weekly', 'Sandbox repos - weekly', 'Contractor repos - weekly', 'Open source - weekly', 'Training - monthly', 'Forks - monthly', 'Prototypes - monthly', 'Legacy services - monthly', 'Vendor adapters - monthly', 'Hackathon - monthly', 'Research - monthly', 'Support tooling - monthly', 'Mirrors - monthly'];
  var spec = { hourly: ['Gold - SaaS', 'Every 1 hour', [90, 180, 365]], daily: ['Silver - SaaS', 'Every 1 day', [30, 90, 180]], weekly: ['Bronze - SaaS', 'Every 1 week', [180, 365]], monthly: ['Bronze - SaaS', 'Every 1 month', [365, 730]] };
  var off = { 'Sandbox repos - weekly': 1, 'Prototypes - monthly': 1, 'Hackathon - monthly': 1 };
  return names.map(function (n, i) { var c = spec[n.split(' - ')[1]]; return { id: 'g' + i, prio: start + i, name: n, enabled: !off[n], sla: c[0], freq: c[1], ret: c[2][i % c[2].length], direct: [], rule: { project: [n.split(' - ')[0]] } }; });
}

var DEFAULT_POLICY = { id: 'pd', prio: 99, name: 'Default Backup - e-commerce', enabled: true, sla: 'Bronze - SaaS', freq: 'Every 1 day', ret: 30, direct: [], isDefault: true, integration: 'e-commerce' };

var GH_OBJECTS = [
  { id: 'whiskerworks-api',      integ: 'e-commerce', project: 'E-commerce' },
  { id: 'whiskerworks-shop',     integ: 'e-commerce', project: 'CasePilot' },
  { id: 'ledger-service',        integ: 'e-commerce', project: 'Regulated' },
  { id: 'whiskerworks-docs',     integ: 'e-commerce', project: 'E-commerce',  archived: true },
  { id: 'whiskerworks-sandbox',  integ: 'marketing',  project: 'Marketing', noEdit: true },   // the user can't edit any policy that could include it: reaches the empty state in the Add to policy page
  { id: 'whiskerworks-legacy',   integ: 'marketing',  project: 'Marketing' },
  { id: 'vendor-adapters',       integ: 'marketing',  project: 'Marketing' },
  { id: 'old-payments',          integ: 'e-commerce', project: 'E-commerce' }
];
/* a realistic tail so the table spans several pages (130 repositories, 13 pages at the default 10 per page): the eight above stay as they are because policies and scenarios refer to them by ID.
   Mix on purpose: some covered by a project rule, some only by Default Backup (e-commerce), and 60+ with no effective policy (the Growth / Analytics / Internal tooling projects sit in the marketing integration, which Default Backup doesn't cover). */
(function () {
  var groups = [
    ['Payments', 'e-commerce', 10, ['payments-gateway', 'card-tokenizer', 'refund-service', 'invoice-engine', 'checkout-api', 'fraud-rules']],
    ['Identity', 'e-commerce', 8, ['sso-broker', 'session-store', 'mfa-service', 'directory-sync', 'consent-manager']],
    ['Platform services', 'e-commerce', 10, ['service-mesh', 'config-center', 'event-bus', 'rate-limiter', 'job-scheduler']],
    ['Mobile apps', 'marketing', 8, ['ios-app', 'android-app', 'push-gateway', 'mobile-bff']],
    ['Data pipelines', 'marketing', 8, ['etl-orders', 'etl-catalog', 'stream-ingest', 'warehouse-loader']],
    ['Customer portals', 'e-commerce', 6, ['portal-web', 'portal-admin', 'portal-help']],
    ['E-commerce', 'e-commerce', 12, ['storefront', 'cart-service', 'catalog-api', 'search-index', 'promo-engine', 'order-tracker']],
    ['Growth', 'marketing', 24, ['campaign-tracker', 'ab-testing', 'email-templates', 'referral-engine', 'landing-pages', 'seo-tools', 'attribution', 'loyalty-program']],
    ['Analytics', 'marketing', 20, ['metrics-api', 'dashboards', 'event-collector', 'cohort-builder', 'funnel-reports', 'data-catalog']],
    ['Internal tooling', 'marketing', 16, ['admin-console', 'ops-runbooks', 'release-bot', 'access-requests', 'cost-reports']]
  ];
  var sfx = ['api', 'worker', 'sdk', 'infra', 'docs', 'jobs', 'tests'], orgs = ['whiskerworks', 'whiskerworks-labs', 'whiskerworks-eu'], n = 0;
  groups.forEach(function (g) {
    for (var k = 0; k < g[2]; k++) {
      var base = g[3][k % g[3].length], round = Math.floor(k / g[3].length), o = { id: base + (round ? '-' + sfx[round - 1] : ''), integ: g[1], project: g[0], org: orgs[n % 3] };
      if (n % 10 === 7) o.vis = 'public';
      if (n % 13 === 5) o.fork = 'true';
      if ((g[0] === 'E-commerce' || g[0] === 'Payments') && n % 9 === 4) o.archived = true;   // archived objects are caught by the Archive repos policy
      GH_OBJECTS.push(o); n++;
    }
  });
})();

function ghProps(o, i) {
  var hx = function (seed, n) { var x = seed >>> 0, s = ''; for (var k = 0; k < n; k++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; s += ((x >>> 16) & 15).toString(16); } return s; };
  var d = ['Nov 12 2026, 7:10 pm', 'Sep 7 2026, 11:16 am', 'Oct 14 2026, 10:32 pm'];
  return { id: 'sec:dd428888-a7d2-4f19-8095-3fad534d5a11:githubrepoext:131:' + hx(i * 7 + 3, 64) + '-##EXT-id:' + hx(i * 13 + 5, 64), name: o.id, org: o.org || 'whiskerworks', fork: o.fork || 'false', ds: '131', vis: o.vis || (o.id === 'whiskerworks-docs' ? 'public' : 'private'), archived: o.archived ? 'true' : 'false', created: d[i % 3], modified: d[(i + 1) % 3], oid: String(745220100 + i * 37) };
}

var INV_DATES_SLA = ['Aug 4 2026, 9:02 am', 'Sep 21 2026, 2:45 pm', 'Oct 30 2026, 4:18 pm'];

// ── SEED: Backup SLA Domains (10): configuration objects, not restorable ───────────────────────────────────────────

var SLA_ROWS = [
  ['Gold - SaaS', 'Every 1 hour', 90, 14], ['Silver - SaaS', 'Every 1 day', 180, 11], ['Bronze - SaaS', 'Every 1 week', 365, 9], ['Critical - 4h RPO', 'Every 4 hours', 90, 2], ['Compliance - 7 years', 'Every 1 day', 2555, 3],
  ['Standard - Daily', 'Every 1 day', 30, 6], ['Weekly full', 'Every 1 week', 90, 1], ['Dev and test', 'Every 1 week', 14, 2], ['Legal hold', 'Every 1 day', 3650, 1], ['Archive - monthly', 'Every 1 month', 730, 4]
].map(function (a, i) { var d = INV_DATES_SLA[i % INV_DATES_SLA.length]; return { id: 'sla-' + (i < 9 ? '0' : '') + (i + 1), name: a[0], freq: a[1], ret: a[2] + ' days', retN: a[2], used: String(a[3]), created: d, modified: d }; });

var POLS = seedPolicies(); DEFAULT_POLICY.prio = POLS.length + 1;   // Default Backup is always last
/* policies created or edited on either page are kept for the browser session, so the other page shows them too */
(function () { try { var j = JSON.parse(sessionStorage.getItem('vdc-gh-pols') || 'null'); if (j && Array.isArray(j.pols)) { POLS = j.pols; DEFAULT_POLICY.prio = POLS.length + 1; } } catch (e) {} })();
function ghPersistPols() { try { sessionStorage.setItem('vdc-gh-pols', JSON.stringify({ pols: POLS })); } catch (e) {} }

function ghBase(o) { return Object.assign({}, ghProps(o, GH_OBJECTS.indexOf(o)), { o: o, ep: '' }); }   // ep is never a policy condition, so it is left empty here

function condMatch(p, o) { return !!(p.conds && invFiltersApply([ghBase(o)], p.conds).length); }   // a rule with no conditions is every repository

function ruleMatch(p, o) { return !!(p.rule && ((p.rule.project && p.rule.project.indexOf(o.project) >= 0) || (p.rule.archived && o.archived))) || condMatch(p, o); }

function covers(p, o) {
  if (p.isDefault) return p.integration === o.integ;
  return p.direct.indexOf(o.id) >= 0 || ruleMatch(p, o);
}

function effective(o, pols) {
  // PM feedback 2026-11-25: a disabled policy never becomes the effective policy; the next enabled policy that covers the object takes over (or none does)
  var c = pols.concat([DEFAULT_POLICY]).filter(function (p) { return p.enabled && covers(p, o); });
  c.sort(function (a, b) { return a.prio - b.prio; });
  return c[0] || null;
}

function polCount(p) { return p.isDefault ? 40 : (p.count != null ? p.count : 4 + (p.prio * 7) % 30); }

var INV_FATTRS = {
  gh: [{ id: 'name', label: 'Object Name', kind: 'text' }, { id: 'ep', label: 'Effective policy', kind: 'list' }, { id: 'project', label: 'Project', kind: 'list' }, { id: 'integ', label: 'Integration', kind: 'list' }, { id: 'vis', label: 'Visibility', kind: 'list' }, { id: 'archived', label: 'Archived', kind: 'list' }, { id: 'fork', label: 'Fork', kind: 'list' }, { id: 'org', label: 'GitHub Organization', kind: 'list' }, { id: 'ds', label: 'Datasource ID', kind: 'list' }],
  gws: [{ id: 'name', label: 'Object Name', kind: 'text' }, { id: 'type', label: 'Object Type', kind: 'list' }, { id: 'ctr', label: 'Container ID', kind: 'list' }, { id: 'ds', label: 'Datasource ID', kind: 'list' }],
  okta: [{ id: 'name', label: 'Object Name', kind: 'text' }, { id: 'region', label: 'Region', kind: 'list' }, { id: 'env', label: 'Environment', kind: 'list' }, { id: 'users', label: 'Users', kind: 'list' }],
  sla: [{ id: 'name', label: 'Object Name', kind: 'text' }, { id: 'freq', label: 'Backup frequency', kind: 'list' }, { id: 'ret', label: 'Retention', kind: 'list' }, { id: 'used', label: 'Used by policies', kind: 'list' }]
};

var IFP_CONDS = [
  { id: 'is-one-of', label: 'is one of', type: 'list' }, { id: 'is-not-one-of', label: 'is not one of', type: 'list' },
  { id: 'is-equal-to', label: 'is equal to', type: 'text' }, { id: 'contains', label: 'contains', type: 'text' }, { id: 'does-not-contain', label: 'does not contain', type: 'text' }, { id: 'starts-with', label: 'starts with', type: 'text' }
];

function ifpCond(id) { return IFP_CONDS.filter(function (c) { return c.id === id; })[0] || IFP_CONDS[0]; }

function invRowVal(r, attr) {
  if (attr === 'ep') return r.ep || 'No effective policy';   // the grid shows an en dash for these; as a filter option a dash can't be read, so it says what it means
  if (attr === 'project') return r.o ? r.o.project : '';
  if (attr === 'integ') return r.o ? r.o.integ : '';
  return r[attr] == null ? '' : String(r[attr]);
}

function invMatch(r, f) {
  var v = invRowVal(r, f.attr), lc = v.toLowerCase(), q = String((f.values && f.values[0]) || '').toLowerCase(), vs = f.values || [];
  switch (f.cond) {
    case 'is-not-one-of': return vs.indexOf(v) < 0;
    case 'is-equal-to': return lc === q;
    case 'contains': return lc.indexOf(q) >= 0;
    case 'does-not-contain': return lc.indexOf(q) < 0;
    case 'starts-with': return lc.indexOf(q) === 0;
    default: return vs.indexOf(v) >= 0;
  }
}

function invAttrValues(attr, rows) { var m = {}; rows.forEach(function (r) { var v = invRowVal(r, attr); if (v !== '') m[v] = (m[v] || 0) + 1; }); return m; }

function invFiltersApply(rows, filters) { return rows.filter(function (r) { return filters.every(function (f) { return invMatch(r, f); }); }); }
