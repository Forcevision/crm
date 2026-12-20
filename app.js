// ForceVision CRM: demo mode (fictional sample data, in memory) or team pilot mode (signed in, saved to Supabase).
(() => {
  const STAGES = ['New lead', 'Contacted', 'Site visit', 'Proposal sent', 'Negotiation', 'Won', 'Lost'];
  const OPEN = STAGES.slice(0, 5);
  const DAY = 86400000;
  // Stage reminders: a deal with no update for this many days in its stage emails its owner (weekdays, 8 AM). Keep in step with STAGE_DAYS in supabase/functions/notify.
  const STAGE_DAYS = { 'New lead': 2, 'Contacted': 4, 'Site visit': 3, 'Proposal sent': 3, 'Negotiation': 5 };
  const APP_VERSION = '20261219d'; // must match app.js?v= in index.html; used by the self-update check
  let TEAM = ['Zoltan', 'Motasim', 'Maham'];
  let CO = 'ForceVision', companyId = null, myCompanies = [], members = []; // signed in: the company being viewed and its team
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = n => { const t = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  let uid = 100;

  // ---------- Fictional sample data ----------
  let contacts = [
    { id: 1, company: 'Northgate Logistics (sample)', name: 'Dana Whitfield', firstName: 'Dana', middleName: '', lastName: 'Whitfield', title: 'Facilities Manager', email: 'dana@northgate.example', phone: '(555) 010-2001', phoneExt: '12', mobile: '(555) 010-3001', decisionMaker: true, notes: 'Prefers morning calls.' },
    { id: 9, company: 'Northgate Logistics (sample)', name: 'Alex Rivera', firstName: 'Alex', middleName: '', lastName: 'Rivera', title: 'Warehouse Supervisor', email: 'alex@northgate.example', phone: '(555) 010-2009', phoneExt: '34', mobile: '', decisionMaker: false, notes: '' },
    { id: 2, company: 'Lakeview Steel Works (sample)', name: 'Marcus Oyelaran', title: 'Plant Director', email: 'marcus@lakeviewsteel.example', phone: '(555) 010-2002', notes: '' },
    { id: 3, company: 'Harbour Cold Storage (sample)', name: 'Priya Nandakumar', title: 'Operations Lead', email: 'priya@harbourcold.example', phone: '(555) 010-2003', notes: 'Two sites in planning.' },
    { id: 4, company: 'Maple Ridge Auto Parts (sample)', name: 'Tom Brecken', title: 'Owner', email: 'tom@mapleridge.example', phone: '(555) 010-2004', notes: '' },
    { id: 5, company: 'Summit Property Group (sample)', name: 'Elena Varga', title: 'Property Manager', email: 'elena@summitpg.example', phone: '(555) 010-2005', notes: 'Manages 4 plazas.' },
    { id: 6, company: 'Riverside Distribution (sample)', name: 'Kwame Asante', title: 'Security Supervisor', email: 'kwame@riversidedist.example', phone: '(555) 010-2006', notes: '' },
    { id: 7, company: 'Elmwood Fabrication (sample)', name: 'Sophie Laurent', title: 'GM', email: 'sophie@elmwoodfab.example', phone: '(555) 010-2007', notes: '' },
    { id: 8, company: 'Crescent Food Processing (sample)', name: 'Raj Mehta', title: 'Plant Manager', email: 'raj@crescentfood.example', phone: '(555) 010-2008', notes: '' },
  ];
  contacts.forEach(c => { c.log = c.notes ? [{ at: d(-14), text: c.notes }] : []; });
  let deals = [
    { id: 11, contactId: 1, title: 'Warehouse perimeter cameras', site: '100 Example Rd, Sample City', needs: '24 exterior cameras, loading-dock coverage, 30-day retention', value: 38000, stage: 'Proposal sent', nextAction: 'Follow up on proposal', followUp: d(-3), proposal: 'https://example.com/proposal-northgate', notes: [{ at: d(-10), text: 'Site visit done. Concern: dock theft at night.' }, { at: d(-6), text: 'Proposal emailed.' }] },
    { id: 12, contactId: 2, title: 'Plant-wide NVR upgrade', site: '200 Sample Ave, Sample City', needs: 'Replace 3 legacy DVRs, 48 cameras, central NVR', value: 62000, stage: 'Negotiation', nextAction: 'Send revised pricing option', followUp: d(0), proposal: 'https://example.com/proposal-lakeview', notes: [{ at: d(-4), text: 'Asked for a phased option.' }],
      draft: { subject: 'Phased option for your plant-wide NVR upgrade', text: `Hi Marcus,\n\nThanks again for the feedback on our proposal for the plant-wide NVR upgrade. You asked whether we could phase the work, and we can.\n\nHere is the approach we would suggest:\n\nPhase 1: Replace the three legacy DVRs with one central NVR and move your existing cameras onto it, so you get one system to view and manage.\nPhase 2: Add the new cameras in the areas you see as the highest priority.\nPhase 3: Complete the remaining coverage across the plant.\n\nThis keeps the first step focused and lets you spread the cost over time. I am putting together updated pricing for each phase and will send it to you shortly.\n\nWould you have 20 minutes later this week to walk through the phases together, so we can agree on a timeline that works for the plant?\n\nBest regards,\n[Your name]\nForceVision` } },
    { id: 13, contactId: 3, title: 'Cold-storage site #1', site: '300 Test Blvd, Sample City', needs: 'Low-temp rated cameras, 12 units', value: 21500, stage: 'Site visit', nextAction: 'Confirm site-visit time', followUp: d(1), proposal: '', notes: [] },
    { id: 14, contactId: 4, title: 'Yard and showroom coverage', site: '400 Demo St, Sample Town', needs: '8 cameras, remote phone viewing', value: 9800, stage: 'Contacted', nextAction: 'Call to book site visit', followUp: d(-1), proposal: '', notes: [{ at: d(-2), text: 'Left voicemail.' }] },
    { id: 15, contactId: 5, title: 'Plaza parking-lot cameras', site: '500 Example Pkwy, Sample City', needs: 'Plate-capture at 2 entrances, 16 cameras', value: 44000, stage: 'Proposal sent', nextAction: 'Check proposal received', followUp: d(0), proposal: 'https://example.com/proposal-summit', notes: [] },
    { id: 16, contactId: 6, title: 'AI monitoring add-on', site: '600 Sample Dr, Sample City', needs: 'After-hours alerts on existing cameras', value: 12000, stage: 'New lead', nextAction: 'First call', followUp: d(2), proposal: '', notes: [] },
    { id: 17, contactId: 7, title: 'Shop floor safety cameras', site: '700 Test Rd, Sample Town', needs: '10 interior cameras', value: 14500, stage: 'Won', nextAction: 'Schedule install', followUp: d(5), proposal: 'https://example.com/proposal-elmwood', notes: [{ at: d(-8), text: 'Signed.' }] },
    { id: 18, contactId: 8, title: 'Processing line monitoring', site: '800 Demo Ave, Sample City', needs: '20 cameras, wash-down rated', value: 33000, stage: 'Lost', nextAction: '—', followUp: '', proposal: '', notes: [{ at: d(-12), text: 'Went with incumbent vendor.' }] },
    { id: 19, contactId: 3, title: 'Cold-storage site #2', site: '310 Test Blvd, Sample City', needs: 'Mirror of site #1', value: 19000, stage: 'New lead', nextAction: 'Wait for site #1 outcome', followUp: d(9), proposal: '', notes: [] },
    { id: 20, contactId: 1, title: 'Office access-area cameras', site: '100 Example Rd, Sample City', needs: '4 indoor cameras at reception', value: 4200, stage: 'Contacted', nextAction: 'Send brochure', followUp: d(3), proposal: '', notes: [] },
  ];

  // Sample owners (prototype): who is responsible for each deal
  const OWNERS = { 11: 'Zoltan', 12: 'Zoltan', 15: 'Zoltan', 17: 'Zoltan', 13: 'Motasim', 14: 'Motasim', 20: 'Motasim', 16: 'Maham', 18: 'Maham', 19: 'Maham' };
  deals.forEach(x => x.owner = OWNERS[x.id] || TEAM[0]);
  deals.forEach(x => { if (x.stage === 'Won') x.wonAt = d(-6) + 'T12:00:00'; });
  const DEMO_AGE = { 11: 6, 12: 2, 13: 1, 14: 5, 15: 4, 16: 0, 19: 3, 20: 1 }; // sample: days since each deal last changed
  deals.forEach(x => { x.stageSince = x.updatedAt = new Date(Date.now() - (DEMO_AGE[x.id] ?? 1) * DAY).toISOString(); });
  const at = (n, h, m = 0) => { const t = new Date(today); t.setDate(t.getDate() + n); t.setHours(h, m, 0, 0); return t.toISOString(); };
  let acts = [
    { id: 1, dealId: 12, kind: 'meeting', title: 'Site visit: Lakeview Steel', startsAt: at(1, 10), endsAt: at(1, 11, 30), location: '', details: 'Walk the yard and loading docks with the plant manager.', assignees: ['Zoltan', 'Motasim'], inviteCustomer: true, customerEmail: '', remind: 60, logged: false, done: false, status: 'scheduled', createdBy: 'Zoltan', createdAt: at(-1, 9) },
    { id: 2, dealId: 11, kind: 'task', title: 'Send revised camera layout', startsAt: at(0, 15), endsAt: null, location: '', details: '', assignees: ['Zoltan'], inviteCustomer: false, customerEmail: '', remind: 60, logged: false, done: false, status: 'scheduled', createdBy: 'Zoltan', createdAt: at(-2, 9) },
    { id: 3, dealId: 13, kind: 'task', title: 'Call back about NVR storage', startsAt: at(-1, 11), endsAt: null, location: '', details: '', assignees: ['Motasim'], inviteCustomer: false, customerEmail: '', remind: 30, logged: false, done: false, status: 'scheduled', createdBy: 'Maham', createdAt: at(-3, 9) },
  ];
  acts[0].location = (deals.find(x => x.id === 12) || {}).site || '';
  // Invoices (sample): amounts only come from the deal value or what someone types.
  const INV_DEFAULTS = { businessName: 'ForceVision', address: '2390 Prospect St., Burlington, ON L7R 2A8', phone: '(289) 288-3954', hstNumber: '', paymentInstructions: '', daysToPay: 30, nextNumber: 1 };
  let invSettings = { ...INV_DEFAULTS, nextNumber: 2 };
  let invoices = [
    { id: 1, dealId: 17, contactId: 7, number: 'FV-0001', issueDate: d(-6), dueDate: d(24), status: 'Sent', items: [{ desc: 'Shop floor safety cameras', qty: 1, price: 14500 }], taxRate: 13, notes: '', sentAt: at(-6, 10), paidAt: null, createdAt: at(-6, 9), createdBy: 'Zoltan' },
  ];
  deals.find(x => x.id === 17).notes.push({ at: at(-6, 9), text: 'Invoice FV-0001 created, $16,385.00' }, { at: at(-6, 10), text: 'Invoice FV-0001 emailed to sophie@elmwoodfab.example' });
  // Service tickets (Dec 9, 2026): the five-stage pipeline on the client's
  // record. Every customer email is prepared by the system and parked in
  // ticketEmails as 'pending' — it sends only when Zoltan taps "OK go".
  const TICKET_STAGES = ['Ticket Created', 'Scheduled', 'Completed', 'Survey', 'Review Asked'];
  const TICKET_KIND_LABEL = { created: 'Email 1 · Ticket created', scheduled: 'Email 2 · Visit scheduled', completed: 'Email 3 · Ticket completed', survey: 'Email 4 · Service survey', review: 'Email 5 · Thank you + Google review' };
  const REVIEWER_EMAIL = 'zoltan@forcevision.ca'; // the only sign-in that can release a ticket email (the notify function enforces it too)
  let tickets = [], ticketEmails = [];
  // ---------- People (employees, subcontractors, associates) ----------
  // Separate from client Contacts on purpose: these are the people who do
  // the work, never sales leads. Demo rows are fictional, like the rest of
  // the demo data; live rows come from the `people` table (see migration).
  const PEOPLE_TYPES = ['Employee', 'Subcontractor', 'Associate'];
  const PEOPLE_AVAIL = ['Available', 'Busy', 'Unavailable'];
  let peopleTableReady = false, peopleTypeFilter = '', peopleAvailFilter = '';
  let people = [
    { id: 1, name: 'Sam Carter (sample)', type: 'Employee', phone: '(555) 010-4001', email: 'sam@forcevision.example', availability: 'Available', availabilityNote: 'Weekdays, days', skills: 'Camera installs, cabling', serviceArea: 'Burlington, Hamilton', log: [{ at: d(-6), text: 'Sample record. Demo only.' }] },
    { id: 2, name: 'Riley Chen (sample)', type: 'Subcontractor', phone: '(555) 010-4002', email: 'riley@chenworks.example', availability: 'Busy', availabilityNote: 'Booked until next Monday', skills: 'PTZ installs, lifts', serviceArea: 'GTA West', log: [] },
    { id: 3, name: 'Jordan Blake (sample)', type: 'Associate', phone: '(555) 010-4003', email: 'jordan@blake.example', availability: 'Unavailable', availabilityNote: 'Away until January', skills: 'Network setup', serviceArea: 'Oakville', log: [] },
  ];

  // ---------- Helpers ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '$' + Math.round(n || 0).toLocaleString('en-CA');
  const money2 = n => (n < 0 ? '-$' : '$') + Math.abs(n || 0).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const contactOf = deal => contacts.find(c => c.id === deal.contactId) || {};
const contactNo = id => { const n = Number(id); return Number.isInteger(n) && n > 0 ? 'C-' + String(n).padStart(3, '0') : ''; };
const contactNoTag = id => contactNo(id) ? ' <span class="muted" style="white-space:nowrap">' + contactNo(id) + '</span>' : '';
const contactNoQuery = q => { const s = String(q || '').trim().toLowerCase().replace('-', ''); return s.startsWith('c') && s.length > 1 && [...s.slice(1)].every(ch => ch >= '0' && ch <= '9') ? Number(s.slice(1)) : null; };
  const daysFrom = iso => iso ? Math.round((new Date(iso + 'T00:00:00') - today) / DAY) : null;
  const fmtDate = iso => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '—';
  // Date and time for notes and changes. Older notes saved with a date only still show just the date.
  const fmtWhen = iso => { if (!iso) return '—'; if (iso.length <= 10) return fmtDate(iso); const t = new Date(iso); return t.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', ...(t.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) }) + ', ' + t.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }); };
  const localDay = iso => { if (!iso || iso.length <= 10) return iso; const t = new Date(iso); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const stamp = () => new Date().toISOString();
  const delay = ms => new Promise(r => setTimeout(r, ms));
  function duePill(deal) {
    if (!OPEN.includes(deal.stage) || !deal.followUp) return '';
    const n = daysFrom(deal.followUp);
    if (n < 0) return `<span class="pill red">${-n}d overdue</span>`;
    if (n === 0) return `<span class="pill amber">Today</span>`;
    return `<span class="pill">${fmtDate(deal.followUp)}</span>`;
  }
  function stagePill(stage) {
    const cls = stage === 'Won' ? 'green' : stage === 'Lost' ? 'red' : stage === 'Proposal sent' || stage === 'Negotiation' ? 'blue' : '';
    return `<span class="pill ${cls}">${esc(stage)}</span>`;
  }
  // Days in the current stage and days with no update; a stage change resets both.
  function stageAge(x) {
    if (x._st !== undefined && x._st !== x.stage) x.stageSince = stamp();
    x._st = x.stage;
    const since = new Date(x.stageSince || x.updatedAt || x.createdAt || Date.now()).getTime();
    const last = Math.max(since, new Date(x.updatedAt || 0).getTime());
    return { inStage: Math.max(0, Math.floor((Date.now() - since) / DAY)), idle: Math.max(0, Math.floor((Date.now() - last) / DAY)), limit: STAGE_DAYS[x.stage] };
  }
  const needsNudge = x => { if (!STAGE_DAYS[x.stage]) return false; const a = stageAge(x); return a.idle >= a.limit; };
  // ---------- Team pilot: sign-in and saving (Supabase) ----------
  const SB_URL = 'https://hpwfkgoduruigsikqtre.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhwd2ZrZ29kdXJ1aWdzaWtxdHJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1NzQwNjcsImV4cCI6MjExMTE1MDA2N30._Is4TD8na5wFMqfnlF92nGA_pH45J313pPkXtcSGW-o'; // public anon key; data is protected by sign-in and row-level security
  const RESET_URL = 'https://forcevision.github.io/crm/'; // where the forgot-password email link opens
  let LIVE = false, sb = null, me = null, myEmail = '', teamNames = {};
  // Sign-in storage: write the session to every store the browser allows and read from
  // the first one that has it, so a refresh restores the sign-in instead of losing it.
  // (The old code used an in-memory-only store whenever the host was not github.io or a
  // one-time localStorage probe failed, which guaranteed a sign-out on every reload.)
  const mem = {};
  const memStore = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  const webStore = kind => { try { const s = window[kind]; s.setItem('__fv_probe', '1'); s.removeItem('__fv_probe'); return { getItem: k => { try { return s.getItem(k); } catch (e) { return null; } }, setItem: (k, v) => { try { s.setItem(k, v); } catch (e) { /* full or blocked */ } }, removeItem: k => { try { s.removeItem(k); } catch (e) { /* blocked */ } } }; } catch (e) { return null; } };
  const cookieGet = k => { const p = document.cookie.split('; ').find(r => r.startsWith(k + '=')); return p ? decodeURIComponent(p.slice(k.length + 1)) : null; };
  const cookieSet = (k, v) => { document.cookie = `${k}=${encodeURIComponent(v)}; max-age=2592000; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`; };
  const cookieDel = k => { document.cookie = `${k}=; max-age=0; path=/; SameSite=Lax`; };
  const cookieStore = { // fallback when web storage is blocked; long values are split across cookies
    getItem: k => { try { const key = 'fv_' + encodeURIComponent(k); const n = +(cookieGet(key + '#n') || 0); if (!n) return cookieGet(key); let out = ''; for (let i = 0; i < n; i++) { const part = cookieGet(`${key}#${i}`); if (part == null) return null; out += part; } return out; } catch (e) { return null; } },
    setItem: (k, v) => { try { const key = 'fv_' + encodeURIComponent(k); cookieStore.removeItem(k); const val = String(v); if (val.length <= 3000) { cookieSet(key, val); return; } const n = Math.ceil(val.length / 3000); for (let i = 0; i < n; i++) cookieSet(`${key}#${i}`, val.slice(i * 3000, (i + 1) * 3000)); cookieSet(key + '#n', String(n)); } catch (e) { /* blocked */ } },
    removeItem: k => { try { const key = 'fv_' + encodeURIComponent(k); const n = +(cookieGet(key + '#n') || 0); for (let i = 0; i < n; i++) cookieDel(`${key}#${i}`); cookieDel(key + '#n'); cookieDel(key); } catch (e) { /* blocked */ } }
  };
  const authStore = (() => {
    const backends = [webStore('localStorage'), webStore('sessionStorage'), cookieStore, memStore].filter(Boolean);
    return {
      getItem: k => { for (const b of backends) { const v = b.getItem(k); if (v != null) return v; } return null; },
      setItem: (k, v) => backends.forEach(b => b.setItem(k, v)),
      removeItem: k => backends.forEach(b => b.removeItem(k))
    };
  })();
  const dealFromDb = r => ({ id: r.id, contactId: r.contact_id, title: r.title, owner: r.owner, site: r.site || '', needs: r.needs || '', value: +r.value || 0, stage: r.stage, nextAction: r.next_action || '', followUp: r.follow_up || '', proposal: r.proposal || '', notes: r.notes || [], createdAt: r.created_at || '', draft: r.draft || undefined, trelloId: r.trello_id || undefined, archived: !!r.archived, wonAt: r.won_at || '', updatedBy: r.updated_by || '', updatedAt: r.updated_at || '', stageSince: r.stage_since || r.updated_at || '' });
  const dealToDb = x => ({ contact_id: x.contactId || null, title: x.title, owner: x.owner, site: x.site, needs: x.needs, value: x.value || 0, stage: x.stage, next_action: x.nextAction, follow_up: x.followUp || null, proposal: x.proposal, notes: x.notes, draft: x.draft || null, trello_id: x.trelloId || null, archived: !!x.archived, won_at: x.stage === 'Won' ? (x.wonAt = x.wonAt || new Date().toISOString()) : (x.wonAt = null), ...(companyId ? { company_id: companyId } : {}) });
  const contactToDb = c => ({ company: c.company, name: c.name, first_name: c.firstName || '', middle_name: c.middleName || '', last_name: c.lastName || '', title: c.title, email: c.email, phone: c.phone, phone_ext: c.phoneExt || '', mobile: c.mobile || '', address: c.address || '', city: c.city || '', province: c.province || '', postal_code: c.postalCode || '', notes: c.notes || '', log: c.log || [], trello_id: c.trelloId || null, is_decision_maker: !!c.decisionMaker, ...(companyId ? { company_id: companyId } : {}) });

  const personFromDb = r => ({ id: r.id, name: r.full_name || '', type: r.person_type || 'Employee', phone: r.phone || '', email: r.email || '', availability: r.availability_status || 'Available', availabilityNote: r.availability_note || '', skills: r.skills || '', serviceArea: r.service_area || '', log: r.log || [], createdAt: r.created_at || '', updatedBy: r.updated_by || '', updatedAt: r.updated_at || '' });
  const personToDb = p => ({ full_name: p.name, person_type: p.type, phone: p.phone || '', email: p.email || '', availability_status: p.availability, availability_note: p.availabilityNote || '', skills: p.skills || '', service_area: p.serviceArea || '', log: p.log || [], ...(companyId ? { company_id: companyId } : {}) });
  function savePerson(p) { if (!LIVE) return Promise.resolve(); p.updatedBy = myEmail; p.updatedAt = new Date().toISOString(); return sb.from('people').update(personToDb(p)).eq('id', p.id).then(({ error }) => error && failed(error)); }
  async function currentSession() { if (!sb) return null; try { const { data } = await sb.auth.getSession(); return data.session || null; } catch (e) { return null; } }
  async function refreshSessionQuiet() { if (!sb) return; try { await sb.auth.refreshSession(); } catch (e) { /* keep going; the caller retries */ } }
  async function loadAllOnce() {
    const [c, x] = await Promise.all([sb.from('contacts').select('*').eq('company_id', companyId).order('company'), sb.from('deals').select('*').eq('company_id', companyId).order('id')]);
    if (c.error || x.error) throw (c.error || x.error);
    const newContacts = c.data.map(r => ({ id: r.id, company: r.company, name: r.name || '', firstName: r.first_name || '', middleName: r.middle_name || '', lastName: r.last_name || '', title: r.title || '', email: r.email || '', phone: r.phone || '', phoneExt: r.phone_ext || '', mobile: r.mobile || '', address: r.address || '', city: r.city || '', province: r.province || '', postalCode: r.postal_code || '', notes: r.notes || '', log: r.log || [], decisionMaker: !!r.is_decision_maker, createdAt: r.created_at || '', updatedBy: r.updated_by || '', updatedAt: r.updated_at || '', trelloId: r.trello_id || undefined }));
    const newDeals = x.data.map(dealFromDb);
    const a = await sb.from('activities').select('*').eq('company_id', companyId).order('starts_at');
    if (a.error) throw a.error;
    const newActs = a.data.map(actFromDb);
    const [iv, st] = await Promise.all([sb.from('invoices').select('*').eq('company_id', companyId).order('id'), sb.from('invoice_settings').select('*').eq('company_id', companyId).maybeSingle()]);
    if (iv.error || st.error) throw (iv.error || st.error);
    // Service tickets ride along, but tolerantly: if the tickets migration
    // has not run yet the two queries error and the app simply shows none.
    const tk = await sb.from('service_tickets').select('*').eq('company_id', companyId).order('id');
    const te = tk.error ? { data: null, error: null } : await sb.from('ticket_emails').select('*').eq('company_id', companyId).order('id');
    // Assign only once every query has succeeded, so a failed load never leaves
    // half-new, half-old data on screen.
    contacts = newContacts; deals = newDeals; acts = newActs;
    invoices = iv.data.map(invFromDb);
    invSettings = st.data ? settingsFromDb(st.data) : { ...INV_DEFAULTS };
    tickets = tk.error ? [] : (tk.data || []).map(ticketFromDb);
    ticketEmails = te.error || !te.data ? [] : te.data.map(ticketEmailFromDb);
    // People ride along tolerantly, exactly like service tickets: if the
    // people migration has not run yet the query errors and the section
    // simply explains that, instead of breaking the whole CRM load.
    const pp = await sb.from('people').select('*').eq('company_id', companyId).order('full_name');
    peopleTableReady = !pp.error;
    people = pp.error ? [] : (pp.data || []).map(personFromDb);
  }
  const ticketFromDb = r => ({ id: r.id, contactId: r.contact_id, subject: r.subject || '', covers: r.covers || '', details: r.details || '', stage: r.stage, technician: r.technician || '', visitDay: r.visit_day || '', activityId: r.activity_id || null, completedAt: r.completed_at || '', surveyDueAt: r.survey_due_at || '', surveyPreparedAt: r.survey_prepared_at || '', ratingId: r.rating_id || null, surveyRating: r.survey_rating ?? null, createdAt: r.created_at || '', updatedAt: r.updated_at || '' });
  const ticketToDb = t => ({ contact_id: t.contactId || null, subject: t.subject, covers: t.covers, details: t.details, stage: t.stage, technician: t.technician || '', visit_day: t.visitDay || null, activity_id: t.activityId || null, completed_at: t.completedAt || null, survey_due_at: t.surveyDueAt || null, survey_prepared_at: t.surveyPreparedAt || null, rating_id: t.ratingId || null, survey_rating: t.surveyRating ?? null, ...(companyId ? { company_id: companyId } : {}) });
  const ticketEmailFromDb = r => ({ id: r.id, ticketId: r.ticket_id, kind: r.kind, toEmail: r.to_email || '', subject: r.subject || '', bodyText: r.body_text || '', bodyHtml: r.body_html || '', status: r.status, preparedAt: r.prepared_at || '', releasedBy: r.released_by || '', sentAt: r.sent_at || '' });
  function saveTicket(t) { if (!LIVE) { t.updatedAt = stamp(); return Promise.resolve(); } t.updatedAt = new Date().toISOString(); return sb.from('service_tickets').update(ticketToDb(t)).eq('id', t.id).then(({ error }) => error && failed(error)); }
  async function refreshTicketEmails() { if (!LIVE) return; const { data, error } = await sb.from('ticket_emails').select('*').eq('company_id', companyId).order('id'); if (!error && data) ticketEmails = data.map(ticketEmailFromDb); }
  let dataReady = false; // true once a full live load has succeeded for the current company
  async function loadAll() {
    // While the session is still restoring, data queries run without the user's
    // identity and row-level security answers with empty lists instead of an error.
    // Wait for / refresh the session rather than rendering that false empty state.
    if (LIVE && sb && !(await currentSession())) { await refreshSessionQuiet(); if (!(await currentSession())) throw new Error('Sign-in is still restoring. Try again in a moment.'); }
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const had = { contacts, deals, acts, invoices, invSettings, company: companyId };
      try {
        await loadAllOnce();
        // A live company that had contacts a moment ago does not drop to zero
        // mid-session: treat that as the same restoring-session race, restore the
        // good data, refresh the session and retry instead of latching onto zero.
        if (LIVE && had.company === companyId && had.contacts.length && !contacts.length && attempt < 2) { contacts = had.contacts; deals = had.deals; acts = had.acts; invoices = had.invoices; invSettings = had.invSettings; await refreshSessionQuiet(); await delay(400 * (attempt + 1)); continue; }
        dataReady = true; return;
      } catch (err) { lastErr = err; if (attempt < 2) { await refreshSessionQuiet(); await delay(400 * (attempt + 1)); } }
    }
    throw lastErr || new Error('Could not load the data.');
  }
  function failed(err) { console.error(err); toast('Not saved. Check your connection and try again.'); loadAll().then(render).catch(() => {}); }
  function saveDeal(x) { if (!LIVE) { x.updatedAt = stamp(); return Promise.resolve(); } x.updatedBy = myEmail; x.updatedAt = new Date().toISOString(); return sb.from('deals').update(dealToDb(x)).eq('id', x.id).then(({ error }) => error && failed(error)); }
  function saveContact(c) { if (!LIVE) return; c.updatedBy = myEmail; c.updatedAt = stamp(); sb.from('contacts').update(contactToDb(c)).eq('id', c.id).then(({ error }) => error && failed(error)); }
  async function insertRows(table, rows) { const { data, error } = await sb.from(table).insert(rows).select('id'); if (error) throw error; return data.map(r => r.id); }

  let toastTimer;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2200); }
  // In-app confirm, used instead of the native window.confirm() wherever a
  // save depends on the answer. The native dialog is not guaranteed to
  // appear: in embedded browsers and webviews without a JavaScript-dialog
  // handler it is suppressed and returns false without ever being shown,
  // which silently turned the contact form's phone "Save it anyway?"
  // override into a hard block (live check, Dec 6, 2026 — the hint stayed,
  // the drawer stayed open, no prompt appeared, in both the edit and the
  // new-contact form, which share this one save path). Rendering the choice
  // in the app's own UI means the prompt always shows. Resolves true on
  // "Save anyway"; false on "Keep editing", the backdrop, or Escape.
  function askConfirm(msg) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.setAttribute('style', 'position:fixed;inset:0;z-index:1000;background:rgba(15,28,43,.45);display:flex;align-items:center;justify-content:center;padding:16px');
      wrap.innerHTML = `<div style="background:#fff;border-radius:12px;max-width:420px;width:100%;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.25)"><p style="margin:0 0 14px;font-size:15px;line-height:1.45">${esc(msg)}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="secondary" data-ask="no">Keep editing</button><button type="button" class="primary" data-ask="yes">Save anyway</button></div></div>`;
      const done = val => { document.removeEventListener('keydown', onKey); wrap.remove(); resolve(val); };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      wrap.addEventListener('click', e => { if (e.target === wrap) done(false); });
      wrap.querySelector('[data-ask="yes"]').onclick = () => done(true);
      wrap.querySelector('[data-ask="no"]').onclick = () => done(false);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-ask="no"]').focus();
    });
  }

  const note = (x, text, at, list = 'notes') => x[list].push(me ? { at: at || stamp(), text, by: me } : { at: at || stamp(), text });
  const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 60000); if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`; const n = Math.round(h / 24); return `${n} day${n === 1 ? '' : 's'} ago`; };
  // "(905) 555-1234 ext. 204": the extension is split off; the phone dialer gets it after a pause (comma).
  const splitExt = ph => { const m = String(ph || '').match(/^(.*?)(?:[\s,;]*(?:ext\.?|extension|x|#)[\s.:\-]*(\d+))\s*$/i); return m ? [m[1], m[2]] : [String(ph || ''), '']; };
  const telHref = ph => { const [n, x] = splitExt(ph); return 'tel:' + n.replace(/[^\d+]/g, '') + (x ? ',' + x : ''); };
  const mailHref = (to, subject, body) => `mailto:${encodeURIComponent(to || '').replace(/%40/g, '@')}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;
  const contactNums = c => [['office', c.phone], ['mobile', c.mobile]].filter(n => n[1]);
  const reachButtons = c => {
    const nums = contactNums(c), two = nums.length > 1, word = k => two || k === 'mobile' ? ` ${k}` : '';
    const calls = nums.map(([k, n]) => phoneOn ? `<button class="secondary" data-call data-kind="${k}" data-num="${esc(n)}">Call${word(k)}</button>` : `<a class="secondary btn-link" data-call data-kind="${k}" href="${esc(telHref(n))}">Call${word(k)}</a>`).join('');
    const cells = phoneOn ? nums.map(([k, n]) => `<a class="secondary btn-link" data-cell data-kind="${k}" href="${esc(telHref(n))}" title="Call from your own phone">Cell${two ? ': ' + k : word(k)}</a>`).join('') : '';
    return calls + cells + (c.email ? `<button class="secondary" data-compose>Email</button>` : '');
  };

  // ---------- Phone (Telnyx, from the ForceVision 289 number, in the browser) ----------
  // Only signed-in people the notify function allows get this; everyone else keeps the plain tel: link.
  // The SIP login comes from the notify function (stored in Supabase Vault), never from this file.
  let phoneOn = false, phone = null, phoneInfo = null, curCall = null, callCtx = null, callStart = 0, callTick = null, muted = false;
  const e164 = n => { const dg = String(n || '').replace(/[^\d]/g, ''); return dg.length === 10 ? '+1' + dg : dg.length === 11 && dg[0] === '1' ? '+' + dg : dg ? '+' + dg : ''; };
  const prettyNum = n => { const dg = String(n || '').replace(/[^\d]/g, '').replace(/^1(?=\d{10}$)/, ''); return dg.length === 10 ? `(${dg.slice(0, 3)}) ${dg.slice(3, 6)}-${dg.slice(6)}` : n; };
  // Progressive North American format for a partly typed number: "9056" -> "(905) 6".
  // Returns null when the entry is not a plain 10-digit (or 1 + 10-digit) number, so
  // international or annotated entries are left exactly as typed.
  const fmtPhonePartial = main => {
    if (/[a-z]/i.test(String(main || ''))) return null;
    let dg = String(main || '').replace(/[^\d]/g, '');
    if (dg.length === 11 && dg[0] === '1') dg = dg.slice(1);
    if (dg.length > 10) return null;
    if (!dg) return '';
    let out = '(' + dg.slice(0, 3);
    if (dg.length === 3) out += ') ';
    if (dg.length > 3) out += ') ' + dg.slice(3, 6);
    if (dg.length === 6) out += '-';
    if (dg.length > 6) out += '-' + dg.slice(6);
    return out;
  };
  // Splits an extension marker off while it is still being typed ("... ext", "... ext. 2"):
  // the marker text is kept as typed, so live formatting never mangles an extension.
  const splitExtTyping = v => {
    const s = String(v || '');
    const m = s.match(/^(.*?)[\s,]*((?:ext\.?|extension|x|#)[\s.:\-]*\d*)\s*$/i);
    if (!m || m[1].replace(/[^\d]/g, '').length < 7) return [s, ''];
    return [m[1], m[2]];
  };
  // Canonical display form of a phone value: "(905) 634-7777", plus " ext. 204" when present.
  const fmtPhone = v => { const [m, x] = splitExt(v); const fm = fmtPhonePartial(m); return fm === null ? String(v || '') : (x ? `${fm} ext. ${x}` : fm); };
  // Live phone formatting: reformats on every keystroke and paste, keeps the caret after
  // the same digit it was after, and settles the value into canonical form on blur.
  function wirePhoneFormat(root) {
    (root || document).querySelectorAll('input[type="tel"], input[data-phone]').forEach(el => {
      if (el.dataset.fmtWired) return; el.dataset.fmtWired = '1';
      const tidy = keepCaret => {
        const raw = el.value, caret = el.selectionStart == null ? raw.length : el.selectionStart;
        const [main, extRaw] = splitExtTyping(raw);
        const fm = fmtPhonePartial(main);
        if (fm === null) return;
        const next = extRaw ? `${fm} ${extRaw.replace(/\s+/g, ' ')}` : fm;
        if (next === raw) return;
        const inExt = !!extRaw && caret > main.length;
        const digitsBefore = (main.slice(0, Math.min(caret, main.length)).match(/\d/g) || []).length;
        el.value = next;
        if (!keepCaret) return;
        let idx = next.length;
        if (!inExt) {
          idx = fm.length; let seen = 0;
          for (let i = 0; i < fm.length; i++) { if (/\d/.test(fm[i])) { seen++; if (seen >= digitsBefore) { idx = i + 1; break; } } }
          if (digitsBefore === 0) idx = fm ? 1 : 0;
        }
        try { el.setSelectionRange(idx, idx); } catch (err) {}
      };
      el.addEventListener('input', () => tidy(true));
      el.addEventListener('blur', () => { el.value = fmtPhone(el.value); });
    });
  }
  // The full postal address as one line: street, city, province, postal code (the parts that exist).
  const fullAddress = c => [c.address, c.city, c.province, c.postalCode].map(s => String(s || '').trim()).filter(Boolean).join(', ');
  // Associated contacts (Asad, Dec 6): an account is the company name on the
  // contact rows; every row sharing it is one of the account's people. Name
  // parts live in their own fields and `name` always holds the joined full
  // name, so everything that already reads c.name is untouched.
  const sameAccount = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  const splitName = c => {
    if (c.firstName || c.middleName || c.lastName) return [c.firstName || '', c.middleName || '', c.lastName || ''];
    const t = String(c.name || '').trim().split(/\s+/).filter(Boolean);
    if (!t.length) return ['', '', ''];
    if (t.length === 1) return [t[0], '', ''];
    return [t[0], t.slice(1, -1).join(' '), t[t.length - 1]];
  };
  const joinName = (f, m, l) => [f, m, l].map(s => String(s || '').trim()).filter(Boolean).join(' ');
  // Phone as shown in lists: formatted number, extension appended once even
  // when an older stored value still carries it inside the phone text.
  const dispPhone = c => {
    const main = c.phone || c.mobile || '';
    const f = fmtPhone(main);
    if (!f) return '';
    const ext = c.phoneExt || splitExt(main)[1];
    return ext && !/ext/i.test(f) ? `${f} ext. ${ext}` : f;
  };
  // Entry checks (Asad, Dec 6): phones and emails are format-checked as they
  // are typed, so a typo is caught at entry instead of at send time. These
  // are FORMAT checks only — they cannot prove a number or mailbox exists.
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
  const phoneDigits = v => { const [m] = splitExt(v); return m.replace(/[^\d]/g, '').replace(/^1(?=\d{10}$)/, ''); };
  const phoneOk = v => phoneDigits(v).length === 10;
  // Live existence verification (Asad, Dec 6): the format checks above only
  // prove an entry is well-formed; this asks the providers whether it is
  // REAL — Telnyx Number Lookup for phones, ZeroBounce for emails — through
  // the notify function's 'verify' action, so the provider keys stay in
  // Supabase Vault and never reach the browser. Verdicts are advisory: they
  // show beside the field and never block a save. Any failure (key not in
  // Vault yet, provider down, demo mode) returns null and the form behaves
  // exactly as it did with format checks alone. Results are cached per
  // value for the session, so repeat blurs never pay for the same lookup
  // twice. Returns { status: 'valid' | 'invalid' | 'risky', detail } | null.
  const liveVerdicts = new Map();
  const verifyContactLive = async (kind, value) => {
    const v = String(value || '').trim();
    if (!v || !LIVE || !sb) return null;
    const num = kind === 'phone' ? e164(splitExt(v)[0]) : '';
    if (kind === 'phone' && !num) return null;
    const cacheKey = kind + ':' + (kind === 'phone' ? num : v.toLowerCase());
    if (liveVerdicts.has(cacheKey)) return liveVerdicts.get(cacheKey);
    let out = null;
    try {
      const { data, error } = await sb.functions.invoke('notify', { body: { action: 'verify', kind, value: kind === 'phone' ? num : v } });
      if (!error && data && ['valid', 'invalid', 'risky'].includes(data.status)) out = { status: data.status, detail: String(data.detail || '') };
    } catch { out = null; }
    liveVerdicts.set(cacheKey, out);
    return out;
  };
  // The sentence shown under a field once the live verdict is in.
  const verdictText = (kind, r) => {
    if (kind === 'phone') {
      if (r.status === 'valid') return `Verified with the carrier${r.detail ? ': ' + r.detail : ''}.`;
      if (r.status === 'invalid') return 'Carrier lookup says this number is not valid — check it before relying on it.';
      return 'No carrier found for this number — double-check it.';
    }
    if (r.status === 'valid') return 'Verified: this mailbox exists.';
    if (r.status === 'invalid') return `Verification says this mailbox does not exist${r.detail ? ' (' + r.detail + ')' : ''} — check it before relying on it.`;
    return 'This domain accepts mail for any address, so this mailbox could not be confirmed.';
  };
  // Address autocomplete (Asad, Dec 6): Google-style suggestions on the
  // street field, filled in from the picked suggestion. This calls Places
  // API (New) directly from the browser — places.googleapis.com sends CORS
  // headers, and PLACES_KEY is a BROWSER key: in Google Cloud it must be
  // restricted to this app's web address (HTTP referrer forcevision.github.io/*)
  // and to Places API (New) only, which is what makes it safe to ship here.
  // The old google.maps.places.Autocomplete widget is NOT used: it has been
  // closed to new Google Cloud projects since March 2025. While PLACES_KEY
  // is empty no request is made and the street field is a plain input; the
  // key is pasted in as the last deploy step (see the go-live report).
  const PLACES_KEY = '';
  // The form values inside one picked place, split the way the contact form
  // stores them. Pure helper so it can be tested without Google.
  const placeParts = (components, formattedAddress) => {
    const comp = (type, short) => { const c = (components || []).find(x => (x.types || []).includes(type)); return c ? (short ? c.shortText : c.longText) : ''; };
    const pc = comp('postal_code'), pcs = comp('postal_code_suffix');
    return {
      address: [comp('street_number'), comp('route', true)].filter(Boolean).join(' ') || String(formattedAddress || '').split(',')[0] || '',
      city: comp('locality') || comp('postal_town') || comp('sublocality_level_1'),
      province: comp('administrative_area_level_1', true),
      postalCode: pc ? (pcs ? pc + ' ' + pcs : pc) : ''
    };
  };
  function attachPlaces(input) {
    if (!PLACES_KEY || !input) return;
    const form = input.closest('form') || document;
    const set = (id, val) => { const el = form.querySelector('#' + id); if (el && val) el.value = val; };
    let session = '', timer = null, box = null, reqSeq = 0;
    const newSession = () => { session = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random()); };
    newSession();
    const close = () => { if (box) { box.remove(); box = null; } };
    const pick = async s => {
      close();
      try {
        const r = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(s.placeId), { headers: { 'X-Goog-Api-Key': PLACES_KEY, 'X-Goog-FieldMask': 'addressComponents,formattedAddress' } });
        if (!r.ok) return;
        const p = await r.json();
        const parts = placeParts(p.addressComponents, p.formattedAddress);
        if (parts.address) input.value = parts.address;
        set('c-city', parts.city); set('c-province', parts.province); set('c-postal', parts.postalCode);
      } catch (e) { console.error('places', e); }
      newSession(); // a details call ends the billing session; the next search starts a new one
    };
    const open = list => {
      close(); if (!list.length) return;
      const field = input.closest('.field') || input.parentElement;
      if (getComputedStyle(field).position === 'static') field.style.position = 'relative';
      box = document.createElement('div');
      box.style.cssText = 'position:absolute;left:0;right:0;top:100%;z-index:60;background:#fff;border:1px solid #d6d6d6;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.15);overflow:hidden;margin-top:2px';
      list.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.cssText = 'display:block;width:100%;text-align:left;padding:9px 12px;background:#fff;border:0;border-bottom:1px solid #eee;font:inherit;cursor:pointer';
        b.textContent = s.text;
        b.onmousedown = e => { e.preventDefault(); pick(s); };
        box.appendChild(b);
      });
      field.appendChild(box);
    };
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 3) { close(); return; }
      timer = setTimeout(async () => {
        const req = ++reqSeq;
        try {
          const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': PLACES_KEY }, body: JSON.stringify({ input: q, sessionToken: session, includedRegionCodes: ['CA', 'US'], languageCode: 'en' }) });
          if (!r.ok || req !== reqSeq) return;
          const d = await r.json();
          const list = (d.suggestions || []).map(s => s.placePrediction).filter(Boolean).map(p => ({ placeId: p.placeId, text: (p.text && p.text.text) || '' })).filter(s => s.placeId && s.text);
          if (req === reqSeq) open(list);
        } catch { /* suggestions are a convenience; typing still works */ }
      }, 250);
    });
    input.addEventListener('blur', () => setTimeout(close, 150));
    input.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }
  const byPhone = n => { const k = e164(n); return k ? contacts.find(c => [c.phone, c.mobile].some(p => p && e164(splitExt(p)[0]) === k)) : null; };
  const mmss = ms => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const durText = ms => { const t = Math.max(0, Math.round(ms / 1000)); const m = Math.floor(t / 60), sec = t % 60; return m ? `${m} min ${sec} s` : `${sec} s`; };
  function loadScript(src) { return new Promise((ok, bad) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => bad(new Error('Could not load the phone')); document.head.appendChild(el); }); }
  async function startPhone() {
    try {
      const { data, error } = await sb.functions.invoke('notify', { body: { action: 'phone' } });
      if (error || !data || !data.login) return;
      // Some in-app browsers (for example inside other apps on iPhone) have no microphone access; keep the normal phone link there.
      if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      phoneInfo = data; phoneOn = true; render();
      const giveUp = () => { if (phoneInfo && !phoneInfo.ready && !callCtx) { phoneOn = false; render(); } };
      setTimeout(giveUp, 20000);
      if (!window.TelnyxWebRTC) await loadScript('https://cdn.jsdelivr.net/npm/@telnyx/webrtc@2.28.2/lib/bundle.js');
      phone = new window.TelnyxWebRTC.TelnyxRTC({ login: data.login, password: data.password });
      phone.remoteElement = 'callAudio';
      phone.on('telnyx.ready', () => { phoneInfo.ready = true; if (!phoneOn) { phoneOn = true; render(); } });
      phone.on('telnyx.error', err => { console.error('phone', err); giveUp(); });
      phone.on('telnyx.socket.close', () => { phoneInfo.ready = false; });
      phone.on('telnyx.notification', n => { if (n.type === 'callUpdate' && n.call) onCallUpdate(n.call); });
      phone.connect();
    } catch (err) { console.error('phone', err); }
  }
  function callBar(html) { let b = $('#callBar'); if (!b) { b = document.createElement('div'); b.id = 'callBar'; b.className = 'call-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Phone call'); document.body.appendChild(b); } b.innerHTML = html; b.hidden = !html; return b; }
  function showCall(state) {
    const numTxt = `<span class="num">${esc(prettyNum(callCtx.number))}${callCtx.ext ? ` ext. ${esc(callCtx.ext)}` : ''}</span>`;
    const who = callCtx.name ? `${esc(callCtx.name)} · ${numTxt}` : numTxt;
    const label = { new: 'Connecting…', trying: 'Connecting…', requesting: 'Connecting…', recovering: 'Reconnecting…', ringing: callCtx.dir === 'in' ? 'Incoming call' : 'Ringing…', early: 'Ringing…', active: 'Connected', held: 'On hold', hangup: 'Call ended', destroy: 'Call ended' }[state] || state;
    const incoming = callCtx.dir === 'in' && state === 'ringing';
    const live = !['hangup', 'destroy'].includes(state);
    const b = callBar(`<div class="call-main"><div class="call-who">${callCtx.dir === 'in' ? 'From ' : ''}${who}</div><div class="call-state"><span id="callStatus">${label}</span>${state === 'active' ? ` · <span id="callTime" class="num">${mmss(Date.now() - callStart)}</span>` : ''}${rec && state === 'active' ? ' · <span class="rec-dot">Recording</span>' : ''}</div>${rec && state === 'active' ? '<div class="call-from">Let the customer know the call is recorded</div>' : ''}<div class="call-from">${callCtx.dir === 'in' ? 'To' : 'From'} ForceVision <span class="num">${esc(prettyNum(phoneInfo ? phoneInfo.callerId : '+12897806344'))}</span></div></div>
      <div class="call-btns">${incoming ? '<button class="primary call-answer" id="callAnswer">Answer</button><button class="call-end" id="callEnd">Decline</button>' : live ? `<button class="secondary" id="callMute" aria-pressed="${muted}">${muted ? 'Unmute' : 'Mute'}</button><button class="secondary" id="callPadBtn" aria-expanded="false">Keypad</button><button class="call-end" id="callEnd">Hang up</button>` : '<button class="secondary" id="callClose">Close</button>'}</div>
      <div class="call-pad" id="callPad" hidden>${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(k => `<button class="secondary" data-dtmf="${k}">${k}</button>`).join('')}</div>`);
    const end = $('#callEnd'); if (end) end.onclick = () => { if (curCall && curCall.hangup) curCall.hangup(); else finishCall(); };
    const ans = $('#callAnswer'); if (ans) ans.onclick = () => { try { curCall.answer(); } catch (err) { console.error(err); toast('Could not answer. Allow the microphone and try again.'); } };
    const mu = $('#callMute'); if (mu) mu.onclick = () => { muted = !muted; if (curCall && curCall.toggleAudioMute) curCall.toggleAudioMute(); showCall(state); };
    const pb = $('#callPadBtn'); if (pb) pb.onclick = () => { const pad = $('#callPad'); pad.hidden = !pad.hidden; pb.setAttribute('aria-expanded', String(!pad.hidden)); };
    b.querySelectorAll('[data-dtmf]').forEach(k => k.onclick = () => { if (curCall && curCall.dtmf) curCall.dtmf(k.dataset.dtmf); });
    const cl = $('#callClose'); if (cl) cl.onclick = () => callBar('');
  }
  function onCallUpdate(call) {
    if (!curCall || curCall.id !== call.id) {
      if (curCall && !['hangup', 'destroy'].includes(curCall.state)) { if (call.state === 'ringing') call.hangup(); return; } // already on a call: decline the second one
      curCall = call; muted = false;
      if (call.direction === 'inbound') { const num = call.options && (call.options.remoteCallerNumber || call.options.callerNumber); const c = byPhone(num); callCtx = { dir: 'in', number: num || 'Unknown', name: c ? `${c.name || c.company}${c.name && c.company ? ', ' + c.company : ''}` : '', contactId: c ? c.id : null, dealId: null }; }
    }
    if (callCtx && ['ringing', 'early', 'active'].includes(call.state) && callCtx.dir === 'out') callCtx.rang = true;
    if (call.state === 'active' && !callStart) { startRec(call); callStart = Date.now(); clearInterval(callTick); callTick = setInterval(() => { const t = $('#callTime'); if (t) t.textContent = mmss(Date.now() - callStart); }, 1000); }
    if (call.state === 'hangup' || call.state === 'destroy') { if (callCtx) callCtx.why = [call.sipCode, call.sipReason || call.cause].filter(Boolean).join(' '); return finishCall(); }
    showCall(call.state);
  }
  // Call recording (pilot): both sides are mixed in the browser and saved to the private call-recordings folder of this company.
  let rec = null;
  function startRec(call) {
    if (rec || !LIVE || !companyId || !window.MediaRecorder || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      const loc = call.localStream, rem = call.remoteStream || ($('#callAudio') && $('#callAudio').srcObject);
      if (!loc && !rem) return;
      const ac = new (window.AudioContext || window.webkitAudioContext)(), dest = ac.createMediaStreamDestination();
      [loc, rem].forEach(st => { if (st && st.getAudioTracks().length) ac.createMediaStreamSource(st).connect(dest); });
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
      const mr = new MediaRecorder(dest.stream, type ? { mimeType: type } : undefined), parts = [];
      mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
      mr.start(1000);
      rec = { mr, ac, parts, type: (mr.mimeType || type || 'audio/webm').split(';')[0] };
    } catch (err) { console.error('recording', err); rec = null; }
  }
  function stopRec() {
    const r = rec; rec = null; if (!r) return Promise.resolve(null);
    return new Promise(ok => {
      r.mr.onstop = async () => {
        try { r.ac.close(); } catch (e) { /* already closed */ }
        const blob = new Blob(r.parts, { type: r.type });
        if (!blob.size) return ok(null);
        const path = `${companyId}/${new Date().toISOString().replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 8)}.${r.type === 'audio/mp4' ? 'm4a' : 'webm'}`;
        const { error } = await sb.storage.from('call-recordings').upload(path, blob, { contentType: r.type });
        if (error) { console.error('recording upload', error); toast('The call recording could not be saved'); return ok(null); }
        ok(path);
      };
      try { r.mr.stop(); } catch (e) { ok(null); }
    });
  }
  async function playRec(btn) {
    btn.disabled = true;
    const { data, error } = await sb.storage.from('call-recordings').createSignedUrl(btn.dataset.rec, 3600);
    if (error || !data) { btn.disabled = false; toast('Could not open the recording'); return; }
    const au = document.createElement('audio'); au.controls = true; au.src = data.signedUrl; au.className = 'rec-audio'; btn.replaceWith(au); au.play().catch(() => {});
  }
  document.addEventListener('click', e => { const b = e.target.closest('button[data-rec]'); if (b) playRec(b); });
  function finishCall() {
    if (!callCtx) return;
    clearInterval(callTick);
    const ctx = callCtx, talked = callStart ? Date.now() - callStart : 0;
    const failedOut = ctx.dir === 'out' && !talked && (!ctx.rang || (/^(4\d\d|5\d\d|6\d\d)\b/.test(ctx.why || '') && !/^(408|480|486|487|603)\b/.test(ctx.why || '')));
    callCtx = null; curCall = null; callStart = 0; muted = false;
    callBar(`<div class="call-main"><div class="call-who">${ctx.name ? esc(ctx.name) : `<span class="num">${esc(prettyNum(ctx.number))}</span>`}</div><div class="call-state">${talked ? `Call ended · ${durText(talked)}` : ctx.dir === 'in' ? 'Missed call' : failedOut ? `Did not go through${ctx.why ? ` (${esc(ctx.why)})` : ''}` : 'No answer'}</div></div><div class="call-btns"><button class="secondary" id="callClose">Close</button></div>`);
    $('#callClose').onclick = () => callBar('');
    const line = `${ctx.dir === 'in' ? 'Incoming call' : 'Call'}${ctx.name ? (ctx.dir === 'in' ? ' from ' : ' to ') + ctx.name : ''} ${ctx.dir === 'in' ? 'on' : 'at'} ${prettyNum(ctx.number)}${ctx.ext ? ` ext. ${ctx.ext}` : ''}${ctx.kind === 'mobile' ? ' (mobile)' : ''} · ${talked ? durText(talked) : ctx.dir === 'in' ? 'missed' : failedOut ? `did not go through${ctx.why ? ` (${ctx.why})` : ''}` : 'no answer'}`;
    const x = ctx.dealId ? deals.find(z => z.id === ctx.dealId) : null;
    const c = ctx.contactId ? contacts.find(k => k.id === ctx.contactId) : null;
    if (x) { note(x, line); saveDeal(x); }
    else if (c) { note(c, line, null, 'log'); saveContact(c); }
    const saved = x ? x.notes[x.notes.length - 1] : c ? c.log[c.log.length - 1] : null;
    stopRec().then(path => { if (!path || !saved) return; saved.rec = path; if (x) saveDeal(x); else saveContact(c); const body = $('#drawerBody'); if (body && !$('#drawer').hidden && (x ? +body.dataset.ctxDeal === x.id : +body.dataset.ctxContact === c.id) && !(x && $('#logCallBox') && !$('#logCallBox').hidden)) (x ? openDeal(x.id) : openContact(c.id)); });
    render();
    // Reopen the record with the call note box ready, so the outcome is written down while it is fresh.
    if (x && talked) { openDeal(x.id); const box = $('#logCallBox'); if (box) { box.hidden = false; $('#callNote').focus(); } }
    else if (c && !$('#drawer').hidden) openContact(c.id);
    if (failedOut) toast(`The call did not go through${ctx.why ? ` (${ctx.why})` : ''}. While the phone account is on trial it can only call your own cell.`);
    else toast(x || c ? 'Call saved to the notes' : 'Call ended');
  }
  async function dial(number, ctx) {
    if (callCtx) { toast('Finish the current call first'); return; }
    const [main, ext] = splitExt(number); const to = e164(main);
    if (!to || to.length < 12) { toast('This phone number does not look complete'); return; }
    callCtx = { dir: 'out', number: to, ext, kind: ctx.kind || '', name: ctx.name || '', dealId: ctx.dealId || null, contactId: ctx.contactId || null };
    if (!phone || !phoneInfo.ready) { callCtx = null; toast('The phone is still connecting. Try again in a few seconds, or use Cell.'); return; }
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(t => t.stop()); }
    catch (err) { callCtx = null; toast('The browser did not allow the microphone. Allow it for this site (Safari or Chrome), or use Cell.'); return; }
    showCall('new');
    try { curCall = phone.newCall({ destinationNumber: to, callerNumber: phoneInfo.callerId, callerName: phoneInfo.callerName || 'ForceVision', audio: true, video: false }); }
    catch (err) { console.error(err); callCtx = null; callBar(''); toast('Could not start the call. Allow the microphone and try again.'); }
  }
  // Calls from the phone's own dialer (Call link without the CRM phone, or Cell): note the call right away.
  document.addEventListener('click', e => {
    const a = e.target.closest('#drawerBody a[data-call], #drawerBody a[data-cell]'); if (!a) return;
    const ctxEl = $('#drawerBody'); const dealId = +ctxEl.dataset.ctxDeal || null, contactId = +ctxEl.dataset.ctxContact || null;
    const x = dealId ? deals.find(z => z.id === dealId) : null;
    const c = contacts.find(k => k.id === (x ? x.contactId : contactId));
    const mob = a.dataset.kind === 'mobile', [n0, x0] = splitExt(c ? (mob ? c.mobile : c.phone) : (a.getAttribute('href') || '').replace(/^tel:/, ''));
    const line = `Call${c && c.name ? ` to ${c.name}` : ''} at ${prettyNum(n0)}${x0 ? ` ext. ${x0}` : ''}${mob ? ' (mobile)' : ''} · from ${a.dataset.cell !== undefined ? 'cell' : 'phone'}`;
    if (x) { note(x, line); saveDeal(x); }
    else if (c) { note(c, line, null, 'log'); saveContact(c); setTimeout(() => { if (!$('#drawer').hidden && +$('#drawerBody').dataset.ctxContact === c.id) openContact(c.id); }, 300); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-call]'); if (!b) return;
    const ctxEl = $('#drawerBody'); const dealId = +(ctxEl && ctxEl.dataset.ctxDeal) || null, contactId = +(ctxEl && ctxEl.dataset.ctxContact) || null;
    const c = contacts.find(k => k.id === contactId) || {};
    dial(b.dataset.num, { kind: b.dataset.kind === 'mobile' ? 'mobile' : '', name: c.name ? `${c.name}${c.company ? ', ' + c.company : ''}` : c.company || '', dealId, contactId });
  });

  let view = 'today', query = '', who = 'all', showArchived = false;
  const ownerChip = x => x.owner ? `<span class="owner" title="Assigned to ${esc(x.owner)}">${esc(x.owner)}</span>` : '';
  const matches = deal => {
    if (deal.archived) return false;
    return matchesAny(deal);
  };
  const matchesAny = deal => {
    if (who !== 'all' && deal.owner !== who) return false;
    if (!query) return true;
    const c = contactOf(deal);
    const cno = contactNoQuery(query); if (cno !== null) return Number(c.id) === cno; return [deal.title, deal.site, deal.needs, c.company, c.name].join(' ').toLowerCase().includes(query);
  };

  // ---------- Views ----------
  function renderToday() {
    const open = deals.filter(x => OPEN.includes(x.stage) && matches(x));
    const overdue = open.filter(x => x.followUp && daysFrom(x.followUp) < 0).sort((a, b) => a.followUp.localeCompare(b.followUp));
    const due = open.filter(x => x.followUp && daysFrom(x.followUp) === 0);
    const upcoming = open.filter(x => x.followUp && daysFrom(x.followUp) > 0 && daysFrom(x.followUp) <= 7).sort((a, b) => a.followUp.localeCompare(b.followUp));
    const proposals = open.filter(x => x.stage === 'Proposal sent' || x.stage === 'Negotiation');
    const pipelineValue = open.reduce((s, x) => s + x.value, 0);
    const won = deals.filter(x => x.stage === 'Won' && !x.archived).reduce((s, x) => s + x.value, 0);

    const taskRow = x => {
      const c = contactOf(x);
      return `<li class="row" data-deal="${x.id}">
        <button class="check" data-done="${x.id}" aria-label="Mark follow-up done" title="Mark done"></button>
        <div class="row-main"><div class="row-title">${esc(x.nextAction)}</div><div class="row-sub">${esc(c.company)} · ${esc(c.name)}${contactNoTag(c.id)}${who === 'all' && x.owner ? ` · ${esc(x.owner)}` : ''}</div></div>
        <div class="row-meta">${duePill(x)}</div></li>`;
    };
    const group = (label, items) => items.length ? `<div class="section-label">${label} · ${items.length}</div>${items.map(taskRow).join('')}` : '';
    const soon = new Date(today.getTime() + 2 * DAY);
    const agenda = acts.filter(a => a.status !== 'cancelled' && !a.done && !a.logged && mineAct(a) && new Date(a.startsAt) < soon && !(deals.find(x => x.id === a.dealId) || {}).archived).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const nudges = open.filter(needsNudge).map(x => [x, stageAge(x)]).sort((a, b) => (b[1].idle - b[1].limit) - (a[1].idle - a[1].limit));
    const tasks = group('Overdue', overdue) + group('Due today', due) + group('Next 7 days', upcoming);

    // Records that make the pipeline and contact list harder to trust. Test records are left out.
    const isTest = c => /\btest\b/i.test(`${c.company || ''} ${c.name || ''}`);
    const fix = [];
    open.filter(x => !isTest(contactOf(x))).forEach(x => {
      const c = contactOf(x), name = esc(c.company || x.title);
      if (!x.value) fix.push(`<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${name}${contactNoTag(c.id)}</div><div class="row-sub">${esc(x.title)} · no deal value</div></div><div class="row-meta">${stagePill(x.stage)}</div></li>`);
      if (!x.followUp) fix.push(`<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${name}${contactNoTag(c.id)}</div><div class="row-sub">${esc(x.title)} · no follow-up date</div></div><div class="row-meta">${stagePill(x.stage)}</div></li>`);
    });
    const seen = {};
    contacts.filter(c => !isTest(c)).forEach(c => { const k = (c.name || '').trim().toLowerCase(); if (k) (seen[k] = seen[k] || []).push(c); });
    contacts.filter(c => !isTest(c)).forEach(c => {
      const probs = [];
      if (!(c.name || '').trim()) probs.push('no person name');
      if (!(c.email || '').trim() && !(c.phone || '').trim() && !(c.mobile || '').trim()) probs.push('no email or phone');
      const k = (c.name || '').trim().toLowerCase(); if (k && seen[k].length > 1) probs.push(`same name on ${seen[k].length} contacts`);
      if (probs.length) fix.push(`<li class="row" data-contact="${c.id}"><div class="row-main"><div class="row-title">${esc(c.company || c.name || 'Contact')}${contactNoTag(c.id)}</div><div class="row-sub">${esc(c.name || '')}${c.name ? ' · ' : ''}${probs.join(' · ')}</div></div><div class="row-meta"><span class="pill">Contact</span></div></li>`);
    });
    $('#view').innerHTML = `
      <div class="kpis">
        <div class="kpi ${overdue.length ? 'alert' : ''}"><div class="label">Overdue follow-ups</div><div class="value num">${overdue.length}</div></div>
        <div class="kpi"><div class="label">Due today</div><div class="value num">${due.length}</div></div>
        <div class="kpi"><div class="label">Open pipeline (CAD)</div><div class="value num">${money(pipelineValue)}</div></div>
        <div class="kpi"><div class="label">Won (CAD)</div><div class="value num">${money(won)}</div></div>
      </div>
      ${agenda.length ? `<div class="panel today-acts"><div class="panel-head"><h2>Tasks and meetings</h2><span class="count">${agenda.length}</span></div><ul class="list">${agenda.map(a => actRow(a, true)).join('')}</ul></div>` : ''}
      ${nudges.length ? `<div class="panel today-acts stage-nudges"><div class="panel-head"><h2>Stage reminders</h2><span class="count">${nudges.length}</span></div><ul class="list">${nudges.map(([x, a]) => { const c = contactOf(x); return `<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${esc(c.company || x.title)}</div><div class="row-sub">${esc(x.title)} · no update in ${a.idle} day${a.idle === 1 ? '' : 's'}${who === 'all' && x.owner ? ` · ${esc(x.owner)}` : ''}</div></div><div class="row-meta">${stagePill(x.stage)}</div></li>`; }).join('')}</ul></div>` : ''}
      ${(() => { const pend = ticketEmails.filter(e => e.status === 'pending'); if (!pend.length) return ''; const mine = String(myEmail || '').toLowerCase() === REVIEWER_EMAIL; return `<div class="panel today-acts ticket-review"><div class="panel-head"><h2>Ticket emails waiting for OK go</h2><span class="count">${pend.length}</span></div><ul class="list">${pend.map(e => { const t = tickets.find(k => k.id === e.ticketId) || {}; const c = contacts.find(k => k.id === t.contactId) || {}; return `<li class="row" data-ticket="${e.ticketId}"><div class="row-main"><div class="row-title">${esc(TICKET_KIND_LABEL[e.kind] || e.kind)} · ${esc(c.company || '')}</div><div class="row-sub">${esc(e.subject)} · to ${esc(e.toEmail)}</div></div><div class="row-meta">${mine ? `<button class="primary" data-okgo="${e.id}">OK go</button>` : '<span class="pill">Waiting for Zoltan</span>'}</div></li>`; }).join('')}</ul></div>`; })()}
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h2>Who needs attention</h2><span class="count">${overdue.length + due.length + upcoming.length} tasks</span></div>
          <ul class="list">${tasks || '<li class="empty">No follow-ups. You are caught up.</li>'}</ul></div>
        <div class="panel"><div class="panel-head"><h2>Open proposals</h2><span class="count">${proposals.length}</span></div>
          <ul class="list">${proposals.map(x => { const c = contactOf(x); return `<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${esc(c.company)}${contactNoTag(c.id)}</div><div class="row-sub">${esc(x.title)}</div></div><div class="row-meta"><div class="num"><b>${money(x.value)}</b></div>${stagePill(x.stage)}</div></li>`; }).join('') || '<li class="empty">No open proposals.</li>'}</ul></div>
      </div>
      ${fix.length ? `<details class="panel cleanup"><summary class="panel-head"><h2>Needs cleanup</h2><span class="count">${fix.length}</span></summary><p class="cleanup-note">Fill these in so totals, reminders and emails are right. Tap a row to open it.</p><ul class="list">${fix.join('')}</ul></details>` : ''}`;
  }

  function renderPipeline() {
    const archivedList = deals.filter(x => x.archived && matchesAny(x));
    const card = x => { const c = contactOf(x); return `<div class="card" draggable="true" data-deal="${x.id}"><div class="card-title">${esc(c.company)}${contactNoTag(c.id)}</div><div class="card-sub">${esc(x.title)}</div><div class="card-foot"><span class="card-value num">${money(x.value)}</span>${ownerChip(x)}${x.archived ? '' : duePill(x)}</div></div>`; };
    const archCol = showArchived ? `<div class="col col-archived"><div class="col-head"><h3>Archived <span>· ${archivedList.length}</span></h3></div>${archivedList.map(card).join('') || '<p class="import-note">Nothing archived.</p>'}</div>` : '';
    $('#view').innerHTML = `<div class="board-tools"><label class="arch-toggle"><input type="checkbox" id="showArch" ${showArchived ? 'checked' : ''}> Show archived (${archivedList.length})</label></div><div class="board">${STAGES.map(stage => {
      const items = deals.filter(x => x.stage === stage && matches(x));
      const total = items.reduce((s, x) => s + x.value, 0);
      return `<div class="col" data-stage="${stage}"><div class="col-head"><h3>${stage} <span>· ${items.length}</span></h3><span class="num">${money(total)}</span></div>
        ${items.map(card).join('')}
      </div>`;
    }).join('')}${archCol}</div>`;
    $('#showArch').onchange = e => { showArchived = e.target.checked; render(); };
    // drag and drop between stages (desktop); stage buttons in the deal panel work everywhere
    let dragId = null;
    document.querySelectorAll('.card').forEach(el => {
      el.addEventListener('dragstart', () => { dragId = +el.dataset.deal; el.classList.add('dragging'); });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
    });
    document.querySelectorAll('.col:not(.col-archived)').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', () => col.classList.remove('drop'));
      col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('drop'); const x = deals.find(z => z.id === dragId); if (x && x.stage !== col.dataset.stage) { x.stage = col.dataset.stage; saveDeal(x); toast(`Moved to ${x.stage}`); render(); } });
    });
  }

  // ---------- Contacts, grouped by company (view only) ----------
  // The data model is unchanged: contacts are individual rows and the company
  // is a text field on each one. The Contacts tab groups those rows by their
  // exact company text: a companies list first, then the people inside the
  // company you open. Blank company text groups under one "No company" entry,
  // listed last. Searching still finds people directly, across all companies.
  let contactsCompany = null; // null = companies list; otherwise the open group's key ('' = No company)
  const contactCompanyKey = c => { const v = c && c.company != null ? String(c.company) : ''; return v.trim() ? v : ''; };
  const companyLabel = key => key === '' ? 'No company' : key;
  function contactRow(c) {
    const open = deals.filter(x => x.contactId === c.id && OPEN.includes(x.stage) && !x.archived);
    return `<tr data-contact="${c.id}"><td><b>${esc(c.company)}</b></td><td>${esc(c.name)}${contactNoTag(c.id)}${c.decisionMaker ? ' <span class="pill">Decision maker</span>' : ''}</td><td class="hide-sm">${esc(c.title)}</td><td class="hide-sm num">${esc(dispPhone(c))}</td><td class="num">${open.length} · ${money(open.reduce((s, x) => s + x.value, 0))}</td></tr>`;
  }
  function contactsTable(list, emptyHtml) {
    return `<div class="table-wrap"><table class="contacts-table"><thead><tr><th>Company</th><th>Contact</th><th class="hide-sm">Title</th><th class="hide-sm">Phone</th><th>Open deals</th></tr></thead>
      <tbody>${list.map(contactRow).join('') || `<tr><td colspan="5" class="empty">${emptyHtml}</td></tr>`}</tbody></table></div>`;
  }
  function renderContacts() {
    // Never present "0 contacts" before the first full live load has landed:
    // during session restore the in-memory list is still the sample/empty one.
    if (LIVE && !dataReady) { $('#view').innerHTML = '<p class="empty">Loading contacts...</p>'; return; }
    // Searching finds people directly, across every company: the flat list,
    // exactly as before, with no need to open a company first.
    if (query) {
      const cno = contactNoQuery(query); const list = contacts.filter(c => cno !== null ? Number(c.id) === cno : [c.company, c.name, c.email, c.title, c.phone, c.mobile].join(' ').toLowerCase().includes(query));
      $('#view').innerHTML = `<div class="toolbar"><p>${list.length} of ${contacts.length} contacts</p><div class="toolbar-actions"><button class="secondary" id="importTrello2">Import from Trello</button><button class="secondary" id="newContact">+ New contact</button></div></div>
        ${contactsTable(list, contacts.length ? `No contacts match "${esc(query)}". <button class="secondary" id="clearContactSearch">Clear search</button>` : 'No contacts yet.')}`;
      $('#newContact').onclick = () => openContact(null);
      $('#importTrello2').onclick = openImport;
      const clr = $('#clearContactSearch'); if (clr) clr.onclick = () => { query = ''; const s = $('#search'); if (s) s.value = ''; render(); };
      return;
    }
    // If the open group no longer exists (its last contact was renamed or
    // removed), fall back to the companies list.
    if (contactsCompany !== null && !contacts.some(c => contactCompanyKey(c) === contactsCompany)) contactsCompany = null;
    if (contactsCompany === null) {
      const groups = new Map();
      contacts.forEach(c => { const k = contactCompanyKey(c); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); });
      const keys = [...groups.keys()].sort((a, b) => a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, undefined, { sensitivity: 'base' }));
      const openFor = list => { const ds = deals.filter(x => OPEN.includes(x.stage) && !x.archived && list.some(c => c.id === x.contactId)); return `${ds.length} · ${money(ds.reduce((s, x) => s + x.value, 0))}`; };
      $('#view').innerHTML = `<div class="toolbar"><p>${keys.length} ${keys.length === 1 ? 'company' : 'companies'} · ${contacts.length} contacts</p><div class="toolbar-actions"><button class="secondary" id="importTrello2">Import from Trello</button><button class="secondary" id="newContact">+ New contact</button></div></div>
        <div class="table-wrap"><table class="company-table"><thead><tr><th>Company</th><th>People</th><th>Open deals</th></tr></thead>
        <tbody>${keys.map(k => `<tr data-company="${esc(k)}"><td><b>${esc(companyLabel(k))}</b>${groups.get(k).length === 1 ? contactNoTag(groups.get(k)[0].id) : ''}</td><td class="num">${groups.get(k).length}</td><td class="num">${openFor(groups.get(k))}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">No contacts yet.</td></tr>'}</tbody></table></div>`;
      $('#newContact').onclick = () => openContact(null);
      $('#importTrello2').onclick = openImport;
      document.querySelectorAll('#view [data-company]').forEach(row => row.onclick = () => { contactsCompany = row.dataset.company; render(); });
      return;
    }
    const list = contacts.filter(c => contactCompanyKey(c) === contactsCompany);
    $('#view').innerHTML = `<div class="toolbar"><p><button class="secondary" id="backCompanies">← All companies</button> ${esc(companyLabel(contactsCompany))} · ${list.length} ${list.length === 1 ? 'contact' : 'contacts'}</p><div class="toolbar-actions"><button class="secondary" id="importTrello2">Import from Trello</button><button class="secondary" id="newContact">+ New contact</button></div></div>
      ${contactsTable(list, 'No contacts at this company yet.')}`;
    $('#backCompanies').onclick = () => { contactsCompany = null; render(); };
    $('#newContact').onclick = () => openContact(null, contactsCompany || undefined);
    $('#importTrello2').onclick = openImport;
  }


  // ---------- Sales Assistant (prototype: rule-based, no AI, never sends) ----------
  function score(x) {
    const n = x.followUp ? daysFrom(x.followUp) : 99;
    let pts = 0, why = [];
    if (n < 0) { pts += 50 + (-n) * 5; why.push(`follow-up ${-n} day${n === -1 ? '' : 's'} overdue`); }
    else if (n === 0) { pts += 40; why.push('follow-up due today'); }
    else if (n <= 2) { pts += 15; why.push(`follow-up in ${n} day${n === 1 ? '' : 's'}`); }
    if (x.stage === 'Negotiation') { pts += 25; why.push('in negotiation'); }
    if (x.stage === 'Proposal sent') {
      pts += 20;
      const sent = x.notes.filter(z => /proposal/i.test(z.text)).map(z => z.at).sort().pop();
      const age = sent ? -daysFrom(localDay(sent)) : null;
      why.push(age != null ? `proposal out ${age} days` : 'proposal waiting on reply');
    }
    pts += Math.min(x.value / 2000, 30);
    if (x.value >= 30000) why.push(`${money(x.value)} deal`);
    return { pts, why };
  }
  function suggestion(x) {
    return ({ 'New lead': `Call to introduce ${CO} and qualify the site`, 'Contacted': 'Book the site visit', 'Site visit': 'Confirm visit time and who will attend', 'Proposal sent': 'Check the proposal arrived and ask for questions', 'Negotiation': 'Answer the open point and propose a decision date' })[x.stage] || x.nextAction;
  }
  function draftFor(x) {
    const c = contactOf(x); const first = (c.name || '').split(' ')[0] || 'there';
    const lastNote = x.notes.length ? x.notes[x.notes.length - 1].text : '';
    const body = {
      'New lead': `Thanks for your interest in ${CO}. I'd like to learn a bit more about your site at ${x.site || 'your location'} and what you're looking to protect.\n\nWould you have 15 minutes this week for a quick call?`,
      'Contacted': `Following up on our conversation about ${x.title.toLowerCase()}. The best next step is a short site visit so we can see the layout and give you an accurate recommendation.\n\nWhat day works for you this week or next?`,
      'Site visit': `Just confirming our site visit at ${x.site || 'your site'}. Please let me know the best time and who should join us.`,
      'Proposal sent': `I wanted to make sure the proposal for ${x.title.toLowerCase()} reached you.${x.proposal ? `\n\nHere it is again: ${x.proposal}` : ''}\n\nHappy to walk through it or adjust anything. Do you have any questions so far?`,
      'Negotiation': `Thanks for the feedback on the proposal.${lastNote ? ` You mentioned: "${lastNote}"` : ''} I'm putting together an updated option and will have it to you shortly.\n\nWould a quick call help to finalize the details?`,
    }[x.stage] || `Following up on ${x.title.toLowerCase()}.`;
    if (x.draft) return { to: c.email, subject: x.draft.subject, text: x.draft.text, saved: true };
    return { to: c.email, subject: `${x.title} — ${CO}`, text: `Hi ${first},\n\n${body}\n\nBest regards,\n[Your name]\n${CO}` };
  }

  function renderAssistant() {
    const open = deals.filter(x => OPEN.includes(x.stage) && matches(x)).map(x => ({ x, ...score(x) })).sort((a, b) => b.pts - a.pts);
    const top = open.filter(o => o.pts >= 40).slice(0, 5);
    const stale = deals.filter(x => x.stage === 'Proposal sent' && matches(x));
    const atRisk = open.filter(o => o.x.followUp && daysFrom(o.x.followUp) < 0).reduce((s, o) => s + o.x.value, 0);
    $('#view').innerHTML = `
      <div class="assist-intro"><div class="assist-badge"><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/></svg></div>
        <div><h2>Sales Assistant · daily briefing</h2><p>${top.length} deal${top.length === 1 ? '' : 's'} need you today. ${money(atRisk)} sits behind overdue follow-ups. Drafts are for your review. Nothing is sent automatically.</p></div></div>
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h2>Do these first</h2><span class="count">ranked by urgency and value</span></div>
          <ul class="brief">${top.map((o, i) => { const c = contactOf(o.x); return `<li><span class="prio">${i + 1}</span>
            <div class="row-main" data-deal="${o.x.id}"><div class="row-title">${esc(c.company)}</div><div class="row-sub">${esc(suggestion(o.x))}</div><div class="why">Why: ${esc(o.why.join(' · '))}</div></div>
            <div class="row-meta"><button class="secondary" data-draft="${o.x.id}">Draft follow-up</button></div></li>`; }).join('') || '<li class="empty">Nothing urgent today.</li>'}</ul></div>
        <div>
          <div class="panel"><div class="panel-head"><h2>Proposals waiting on a reply</h2><span class="count">${stale.length}</span></div>
            <ul class="list">${stale.map(x => { const c = contactOf(x); return `<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${esc(c.company)}${contactNoTag(c.id)}</div><div class="row-sub">${esc(score(x).why.filter(w => /proposal/.test(w)).join('') || 'Waiting on reply')}</div></div><div class="row-meta num"><b>${money(x.value)}</b></div></li>`; }).join('') || '<li class="empty">None waiting.</li>'}</ul></div>
          <div class="panel" style="margin-top:20px"><div class="panel-head"><h2>Sales Assistant rules</h2></div>
            <div style="padding:12px 16px"><ul class="rules"><li>Reads your pipeline and drafts. Never sends email.</li><li>No price changes, deletions, or commitments to customers.</li><li>You approve every message before it goes out.</li><li>Prototype: drafts come from templates. AI writing comes in a later phase.</li></ul></div></div>
        </div>
      </div>`;
  }

  function openDraft(id) {
    const x = deals.find(z => z.id === id); const c = contactOf(x); const dr = draftFor(x);
    openDrawer(`Draft · ${c.company}`, `
      <p class="draft-meta">${dr.saved ? 'Saved Sales Assistant draft for this deal.' : 'Template draft.'} For review. Edit it, then press Send from CRM (it goes from your own address and is saved on the deal). Or open it in your email app and log it here once you send it.</p>
      ${connectBox()}
      <div class="fields">
        <div class="field full"><label>To</label><div class="static">${esc(c.name)} &lt;${esc(dr.to)}&gt;</div></div>
        <div class="field full"><label for="dr-subject">Subject</label><input id="dr-subject" value="${esc(dr.subject)}"></div>
        <div class="field full"><label for="dr-body">Message</label><textarea id="dr-body" style="min-height:340px">${esc(dr.text)}</textarea></div>
        ${attachBox('dr')}
      </div>
      <div class="actions"><button class="primary" id="sendDraft">Send from CRM</button><a class="secondary btn-link" id="mailDraft" href="${esc(mailHref(dr.to, dr.subject, dr.text))}">Open in email</a><button class="secondary" id="copyDraft">Copy draft</button><button class="secondary" id="logSent">I sent it — log it</button><button class="secondary" id="backDeal">Open deal</button></div>`);
    const syncMail = () => { $('#mailDraft').href = mailHref(dr.to, $('#dr-subject').value, $('#dr-body').value); };
    $('#dr-subject').oninput = syncMail; $('#dr-body').oninput = syncMail;
    $('#mailDraft').onclick = () => { syncMail(); toast('Opening your email app. Press Send there, then log it here.'); };
    $('#copyDraft').onclick = async () => {
      const t = `Subject: ${$('#dr-subject').value}\n\n${$('#dr-body').value}`;
      try { await navigator.clipboard.writeText(t); toast('Draft copied'); }
      catch { const el = $('#dr-body'); el.focus(); el.select(); toast('Selected. Press Ctrl/Cmd+C to copy'); }
    };
    $('#logSent').onclick = () => { note(x, `Follow-up email sent: "${$('#dr-subject').value}"`); x.followUp = d(3); x.nextAction = 'Check for reply'; delete x.draft; saveDeal(x); toast('Logged · reply check in 3 days'); closeDrawer(); render(); };
    $('#backDeal').onclick = () => openDeal(x.id);
    wireConnect(() => $('#sendDraft').click());
    wireAttach('dr');
    $('#sendDraft').onclick = async e => {
      const atts = await collectAttachments('dr'); if (atts === false) return;
      const n = await sendEmail(e.target, x, c, { to: dr.to, cc: '', subject: $('#dr-subject').value.trim(), text: $('#dr-body').value, ...(atts ? { attachments: atts } : {}) });
      if (!n) return;
      x.followUp = d(3); x.nextAction = 'Check for reply'; delete x.draft; saveDeal(x); closeDrawer(); render();
    };
  }


  // ---------- People ----------
  const availPill = a => `<span class="pill ${a === 'Available' ? 'green' : a === 'Busy' ? 'amber' : 'red'}">${esc(a)}</span>`;
  const personMatches = p => !query || [p.name, p.type, p.email, p.phone, p.skills, p.serviceArea, p.availability, p.availabilityNote].join(' ').toLowerCase().includes(query);
  function renderPeople() {
    if (LIVE && !dataReady) { $('#view').innerHTML = '<p class="empty">Loading people...</p>'; return; }
    const list = people.filter(p => personMatches(p) && (!peopleTypeFilter || p.type === peopleTypeFilter) && (!peopleAvailFilter || p.availability === peopleAvailFilter));
    const counts = t => people.filter(p => p.type === t).length;
    $('#view').innerHTML = `
      <div class="toolbar"><p>${list.length} of ${people.length} people · ${counts('Employee')} employee${counts('Employee') === 1 ? '' : 's'} · ${counts('Subcontractor')} subcontractor${counts('Subcontractor') === 1 ? '' : 's'} · ${counts('Associate')} associate${counts('Associate') === 1 ? '' : 's'}</p>
      <div class="toolbar-actions"><button class="secondary" id="newPerson" ${LIVE && !peopleTableReady ? 'disabled' : ''}>+ New person</button></div></div>
      ${LIVE && !peopleTableReady ? '<p class="import-note">The People table is not live yet. This section is ready, but names cannot be saved until the database step is done and proven.</p>' : ''}
      <div class="toolbar"><div class="toolbar-actions">
        <label>Type <select id="pTypeFilter"><option value="">All types</option>${PEOPLE_TYPES.map(t => `<option ${t === peopleTypeFilter ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Availability <select id="pAvailFilter"><option value="">Any availability</option>${PEOPLE_AVAIL.map(t => `<option ${t === peopleAvailFilter ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div></div>
      <div class="table-wrap"><table class="contacts-table"><thead><tr><th>Name</th><th>Type</th><th>Availability</th><th class="hide-sm">Phone</th><th class="hide-sm">Skills</th><th class="hide-sm">Service area</th></tr></thead>
      <tbody>${list.map(p => `<tr data-person="${p.id}"><td><b>${esc(p.name)}</b></td><td>${esc(p.type)}</td><td>${availPill(p.availability)}${p.availabilityNote ? `<div class="row-sub">${esc(p.availabilityNote)}</div>` : ''}</td><td class="hide-sm num">${esc(fmtPhone(p.phone || ''))}</td><td class="hide-sm">${esc(p.skills)}</td><td class="hide-sm">${esc(p.serviceArea)}</td></tr>`).join('') || `<tr><td colspan="6" class="empty">${people.length ? 'No people match. Clear the search or filters.' : 'No people yet. Add the first employee, subcontractor or associate.'}</td></tr>`}</tbody></table></div>
      <p class="import-note">People are the team who do the work. They are kept separate from client Contacts, and nothing here is a sales lead.</p>`;
    const nb = $('#newPerson'); if (nb) nb.onclick = () => openPerson(null);
    $('#pTypeFilter').onchange = e => { peopleTypeFilter = e.target.value; render(); };
    $('#pAvailFilter').onchange = e => { peopleAvailFilter = e.target.value; render(); };
    document.querySelectorAll('#view [data-person]').forEach(row => row.onclick = () => openPerson(+row.dataset.person));
  }

  function openPerson(id) {
    const isNew = id == null;
    const p = isNew ? { name: '', type: 'Employee', phone: '', email: '', availability: 'Available', availabilityNote: '', skills: '', serviceArea: '', log: [] } : people.find(k => k.id === id);
    if (!p) return;
    p.log = p.log || [];
    openDrawer(isNew ? 'New person' : p.name, `
      <form id="personForm" class="fields">
        <div class="field full"><label for="p-name">Full name</label><input id="p-name" name="name" required value="${esc(p.name)}"></div>
        <div class="field"><label for="p-type">Type</label><select id="p-type" name="type">${PEOPLE_TYPES.map(t => `<option ${t === p.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label for="p-avail">Availability</label><select id="p-avail" name="availability">${PEOPLE_AVAIL.map(t => `<option ${t === p.availability ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field full"><label for="p-availnote">Availability note</label><input id="p-availnote" name="availabilityNote" value="${esc(p.availabilityNote)}" placeholder="e.g. Weekdays, days only · Booked until Monday"></div>
        <div class="field"><label for="p-phone">Phone</label><input id="p-phone" name="phone" type="tel" value="${esc(fmtPhone(p.phone || ''))}"></div>
        <div class="field"><label for="p-email">Email</label><input id="p-email" name="email" type="email" value="${esc(p.email)}"></div>
        <div class="field full"><label for="p-skills">Skills</label><input id="p-skills" name="skills" value="${esc(p.skills)}" placeholder="e.g. Camera installs, cabling, PTZ, network setup"></div>
        <div class="field full"><label for="p-area">Service area</label><input id="p-area" name="serviceArea" value="${esc(p.serviceArea)}" placeholder="e.g. Burlington, Hamilton, GTA West"></div>
      </form>
      <div class="actions"><button class="primary" id="savePerson">${isNew ? 'Add person' : 'Save changes'}</button></div>
      ${isNew ? '' : `
      <h3>Email</h3>
      ${p.email ? `<div class="fields">
        <div class="field full"><label for="pm-subject">Subject</label><input id="pm-subject"></div>
        <div class="field full"><label for="pm-body">Message</label><textarea id="pm-body" style="min-height:160px">${esc(`Hi ${esc((p.name || '').split(' ')[0])},\n\n\n\nThank you,\n`)}</textarea></div>
        <div class="field full"><label class="inline-check"><input type="checkbox" id="pm-usesig" checked> Add my signature</label><div class="sig-preview">${sigHtml()}</div></div>
      </div>
      <div class="actions"><button class="primary" id="pmSend">Review and send email</button></div>
      <p class="draft-meta">Goes from your ForceVision mailbox through the CRM, with Zoltan copied, and is saved on this timeline. Nothing sends until the review step.</p>` : '<p class="draft-meta">No email address on this record yet.</p>'}
      <h3>Text</h3>
      ${p.phone ? `<div class="fields"><div class="field full"><label for="pt-body">Text message</label><textarea id="pt-body" style="min-height:90px"></textarea></div></div>
      <div class="actions"><button class="primary" id="ptSend">Review and send text</button></div>
      <p class="draft-meta">${LIVE ? 'Text sending is not connected in the CRM yet, so this will not send or log a text as sent. Email above is the tracked route today.' : 'Demo: the text is only added to this timeline, nothing is really sent.'}</p>` : '<p class="draft-meta">No phone number on this record yet.</p>'}
      <h3>Timeline</h3>${noteList(p.log)}
      <div class="note-add"><input id="pNoteText" placeholder="Add a note" aria-label="Add a note"><button class="secondary" id="pAddNote">Add</button></div>`}
    `);
    $('#personForm').addEventListener('submit', e => e.preventDefault());
    $('#savePerson').onclick = async e => {
      const f = new FormData($('#personForm'));
      const v = { name: String(f.get('name') || '').trim(), type: String(f.get('type') || 'Employee'), availability: String(f.get('availability') || 'Available'), availabilityNote: String(f.get('availabilityNote') || '').trim(), phone: fmtPhone(String(f.get('phone') || '')), email: String(f.get('email') || '').trim(), skills: String(f.get('skills') || '').trim(), serviceArea: String(f.get('serviceArea') || '').trim() };
      if (!v.name) { $('#p-name').focus(); toast('Add the person\u2019s name'); return; }
      if (v.email && !emailOk(v.email)) { $('#p-email').focus(); toast('That email does not look complete'); return; }
      if (v.phone && !phoneOk(v.phone) && !(await askConfirm('The phone number is not a complete 10-digit number. Save it anyway?'))) return;
      if (isNew) {
        const np = { ...v, log: [] }; note(np, 'Person added', null, 'log');
        if (LIVE) {
          if (!peopleTableReady) { toast('People is not live yet. Nothing was saved.'); return; }
          e.target.disabled = true;
          try { [np.id] = await insertRows('people', [personToDb(np)]); } catch (err) { e.target.disabled = false; return failed(err); }
        } else np.id = ++uid;
        people.push(np); toast('Person added');
      } else { Object.assign(p, v); await savePerson(p); toast('Saved'); }
      closeDrawer(); render();
    };
    if (isNew) return;
    const addP = () => { const t = $('#pNoteText').value.trim(); if (!t) return; note(p, t, null, 'log'); savePerson(p); openPerson(p.id); };
    $('#pAddNote').onclick = addP;
    $('#pNoteText').onkeydown = e => { if (e.key === 'Enter') addP(); };
    const sendBtn = $('#pmSend');
    if (sendBtn) sendBtn.onclick = async e => {
      const body = $('#pm-body').value.replace(/\s+$/, ''), sig = $('#pm-usesig').checked;
      const cc = (myEmail || '').toLowerCase() === 'zoltan@forcevision.ca' || p.email.toLowerCase() === 'zoltan@forcevision.ca' ? '' : 'zoltan@forcevision.ca';
      const n = await sendEmail(e.target, null, null, { to: p.email, cc, subject: $('#pm-subject').value.trim(), text: sig ? `${body}\n\n${sigText()}` : body, html: `${bodyHtml(body)}${sig ? `<br>${sigHtml()}` : ''}`, ...(LIVE ? { company_id: companyId } : {}) });
      if (!n) return;
      p.log.push(n); await savePerson(p); toast('Email saved on this timeline'); openPerson(p.id); render();
    };
    const textBtn = $('#ptSend');
    if (textBtn) textBtn.onclick = async e => {
      const text = $('#pt-body').value.trim();
      if (!text) { $('#pt-body').focus(); toast('Write the text first'); return; }
      if (LIVE) { toast('Text is not connected in the CRM yet. Nothing was sent.'); return; }
      if (!(await askConfirm(`Demo only: add this text to ${p.name}\u2019s timeline as if sent? Nothing is really sent.`))) return;
      const n = { at: stamp(), kind: 'text', text: `Text sent to ${p.phone}: \u201C${text}\u201D`, to: [p.phone], body: text, ...(me ? { by: me } : {}) };
      p.log.push(n); toast('Demo: added to the timeline, not really sent'); openPerson(p.id); render();
    };
  }

  function renderReports() {
    const live = deals.filter(x => !x.archived);
    const open = live.filter(x => OPEN.includes(x.stage));
    const won = live.filter(x => x.stage === 'Won');
    const ym = d(0).slice(0, 7);
    const wonMonth = won.filter(x => x.wonAt && x.wonAt.slice(0, 7) === ym);
    const sum = a => a.reduce((t, x) => t + (x.value || 0), 0);
    const overdue = x => x.followUp && daysFrom(x.followUp) < -3;
    const quiet = x => x.updatedAt && (Date.now() - new Date(x.updatedAt)) / DAY > 14;
    const stuck = open.filter(x => overdue(x) || quiet(x)).sort((a, b) => (a.followUp || '').localeCompare(b.followUp || ''));
    const people = [...new Set([...TEAM, ...live.map(x => x.owner).filter(Boolean)])];
    const max = Math.max(1, ...STAGES.map(st => live.filter(x => x.stage === st).length));
    const month = new Date(today).toLocaleString('en-CA', { month: 'long' });
    $('#view').innerHTML = `
      <div class="kpis">
        <div class="kpi"><div class="label">Won in ${month} (CAD)</div><div class="value num">${money(sum(wonMonth))}</div><div class="kpi-sub">${wonMonth.length} deal${wonMonth.length === 1 ? '' : 's'}</div></div>
        <div class="kpi"><div class="label">Won all time (CAD)</div><div class="value num">${money(sum(won))}</div><div class="kpi-sub">${won.length} deal${won.length === 1 ? '' : 's'}</div></div>
        <div class="kpi"><div class="label">Open pipeline (CAD)</div><div class="value num">${money(sum(open))}</div><div class="kpi-sub">${open.length} open deal${open.length === 1 ? '' : 's'}</div></div>
        <div class="kpi ${stuck.length ? 'alert' : ''}"><div class="label">Stuck deals</div><div class="value num">${stuck.length}</div><div class="kpi-sub">overdue 3+ days or quiet 14+ days</div></div>
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h2>By person</h2><span class="count">open · won</span></div>
          <table class="rep"><thead><tr><th>Assigned to</th><th>Open</th><th>Open value</th><th>Won value</th><th>Overdue</th></tr></thead><tbody>
          ${people.map(n => { const o = open.filter(x => x.owner === n), w = won.filter(x => x.owner === n); return `<tr><td>${esc(n)}</td><td class="num">${o.length}</td><td class="num">${money(sum(o))}</td><td class="num">${money(sum(w))}</td><td class="num">${o.filter(x => x.followUp && daysFrom(x.followUp) < 0).length}</td></tr>`; }).join('')}
          </tbody></table></div>
        <div class="panel"><div class="panel-head"><h2>By stage</h2><span class="count">${live.length} deals</span></div>
          <ul class="list">${STAGES.map(st => { const a = live.filter(x => x.stage === st); return `<li class="rep-bar"><span class="rep-label">${esc(st)}</span><span class="rep-track"><span style="width:${Math.round(a.length / max * 100)}%"></span></span><span class="num rep-n">${a.length} · ${money(sum(a))}</span></li>`; }).join('')}</ul></div>
      </div>
      <div class="panel" style="margin-top:16px"><div class="panel-head"><h2>Stuck deals</h2><span class="count">${stuck.length}</span></div>
        <ul class="list">${stuck.map(x => { const c = contactOf(x); return `<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${esc(c.company || x.title)}${contactNoTag(c.id)}</div><div class="row-sub">${esc(x.title)} · ${esc(x.owner || '')}${quiet(x) ? ` · no update in ${Math.floor((Date.now() - new Date(x.updatedAt)) / DAY)} days` : ''}</div></div><div class="row-meta">${duePill(x)}</div></li>`; }).join('') || '<li class="empty">Nothing stuck. Every open deal has a recent update and no follow-up is more than 3 days late.</li>'}</ul></div>`;
  }

  function render() {
    document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    { const mb = $('#navMore'); const main = document.querySelector(`.nav button[data-view="${view}"]`); if (mb) mb.classList.toggle('active', !!main && !main.hasAttribute('data-main')); }
    $('#viewTitle').textContent = { today: 'Today', pipeline: 'Pipeline', contacts: 'Contacts', people: 'People', applicants: 'Applicants', assistant: 'Sales Assistant', reports: 'Reports', calendar: 'Calendar', invoices: 'Invoices', alertforms: 'Alert Forms', startupforms: 'Start-Up Forms', mallforms: 'Mall Questionnaires', ratings: 'Ratings', daily: 'Daily Report' }[view];
    ({ today: renderToday, pipeline: renderPipeline, contacts: renderContacts, people: renderPeople, applicants: renderApplicants, assistant: renderAssistant, reports: renderReports, calendar: renderCalendar, invoices: renderInvoices, alertforms: renderAlertForms, startupforms: renderStartUpForms, mallforms: renderMallForms, ratings: renderRatings, daily: renderDaily })[view]();
  }

  // ---------- Alert setup forms ----------
  // Client answers from the public Alert Setup form land in alert_setup_submissions.
  // The team reads them here, matches each one to a contact, and moves its status
  // New -> In setup -> Live as that client's alert chain is configured from the answers.
  let alertForms = [], alertFormsLoaded = false;
  const AF_STATUS = { new: 'New', in_setup: 'In setup', live: 'Live' };
  async function loadAlertForms() {
    if (!LIVE) { alertForms = []; alertFormsLoaded = true; return; }
    const { data, error } = await sb.from('alert_setup_submissions').select('*').order('created_at', { ascending: false });
    if (error) { toast('Could not load alert forms'); return; }
    alertForms = data || []; alertFormsLoaded = true;
  }
  function renderAlertForms() {
    const v = $('#view');
    if (!alertFormsLoaded) { v.innerHTML = '<p class="empty">Loading alert forms...</p>'; loadAlertForms().then(() => { if (view === 'alertforms') renderAlertForms(); }); return; }
    const rows = alertForms.map(s => {
      const c = contacts.find(k => k.id === s.contact_id);
      return `<li class="row" data-af="${s.id}"><div class="row-main"><div class="row-title">${esc(s.property_name || 'Untitled property')}</div><div class="row-sub">${esc(s.contact_name || '')}${c ? ` · matched to ${esc(c.company)}` : ' · not matched yet'} · ${fmtWhen(s.created_at)}</div></div><div class="row-meta"><span class="pill">${AF_STATUS[s.status] || 'New'}</span></div></li>`;
    }).join('');
    v.innerHTML = `<div class="panel"><div class="panel-head"><h2>Alert setup forms</h2><span class="count">${alertForms.length}</span></div>
      <ul class="list">${rows || '<li class="empty">No forms yet. Send a client their alert form link from their contact page.</li>'}</ul></div>`;
    v.querySelectorAll('[data-af]').forEach(li => li.onclick = () => openAlertForm(li.dataset.af));
  }
  function openAlertForm(id) {
    const s = alertForms.find(z => z.id === id); if (!s) return;
    const sits = (s.situations || []).map(x => `<li>${esc(x.label)}${x.hours ? ` <span class="num">(${esc(x.hours)})</span>` : ''}</li>`).join('');
    openDrawer(s.property_name || 'Alert form', `
      <p class="draft-meta">Received ${fmtWhen(s.created_at)} · via ${s.source === 'paper' ? 'paper form' : 'online form'}</p>
      <h3>Property</h3>
      <div class="static">${esc(s.property_name || '')}<br>${esc(s.property_address || '')}</div>
      <h3>Contact</h3>
      <div class="static">${esc(s.contact_name || '')}${s.contact_title ? ` · ${esc(s.contact_title)}` : ''}<br>${[s.contact_phone ? `<span class="num">${esc(fmtPhone(s.contact_phone))}</span>` : '', esc(s.contact_email || '')].filter(Boolean).join(' · ')}</div>
      <h3>Situations to alert for</h3>
      <ul class="notes">${sits || '<li class="when">None ticked.</li>'}${s.other_situation ? `<li>Other: ${esc(s.other_situation)}</li>` : ''}</ul>
      <h3>Where it applies</h3>
      <div class="static">${s.areas_scope === 'listed' ? esc(s.areas_detail || 'Listed areas') : 'All cameras'}</div>
      <h3>Who receives the alerts</h3>
      <div class="static">First: ${esc(s.first_name || '')}${s.first_phone ? ` · <span class="num">${esc(fmtPhone(s.first_phone))}</span>` : ''}${s.first_email ? ` · ${esc(s.first_email)}` : ''}${s.second_name ? `<br>Second: ${esc(s.second_name)}${s.second_phone ? ` · <span class="num">${esc(fmtPhone(s.second_phone))}</span>` : ''}${s.second_email ? ` · ${esc(s.second_email)}` : ''}` : ''}${s.escalation_minutes ? `<br>If no response, escalate after ${s.escalation_minutes} minutes` : ''}<br>Send alerts by: ${esc(s.send_via || '')}</div>
      <h3>Morning report</h3>
      <div class="static">${s.morning_report ? `Yes${s.report_email ? `, to ${esc(s.report_email)}` : ''}` : 'No'}</div>
      ${s.anything_else ? `<h3>Anything else</h3><div class="static">${esc(s.anything_else)}</div>` : ''}
      <h3>Match to a contact</h3>
      <div class="field full"><select id="afContact"><option value="">Not matched</option>${contacts.map(k => `<option value="${k.id}" ${k.id === s.contact_id ? 'selected' : ''}>${esc(k.company)} — ${esc(k.name)}</option>`).join('')}</select></div>
      <h3>Status</h3>
      <div class="field full"><select id="afStatus">${Object.entries(AF_STATUS).map(([k, label]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="actions"><button class="primary" id="afSave">Save</button> <button class="secondary" id="afPdf">Download PDF</button></div>
    `);
    $('#afSave').onclick = async e => {
      const vals = { contact_id: $('#afContact').value ? +$('#afContact').value : null, status: $('#afStatus').value };
      if (LIVE) { e.target.disabled = true; const { error } = await sb.from('alert_setup_submissions').update(vals).eq('id', s.id); if (error) { e.target.disabled = false; return failed(error); } }
      Object.assign(s, vals); toast('Saved'); closeDrawer(); renderAlertForms();
    };
    $('#afPdf').onclick = () => printFormPdf('AI Monitoring Alert Setup', s, alertPdfHtml(s));
  }

  // ---------- Start-up forms ----------
  // Answers from the public Start-Up Form land in startup_form_submissions.
  // Same shape as the alert forms: an inbox list, a readable answers view,
  // match to a contact, and a status.
  let startUpForms = [], startUpFormsLoaded = false;
  async function loadStartUpForms() {
    if (!LIVE) { startUpForms = []; startUpFormsLoaded = true; return; }
    const { data, error } = await sb.from('startup_form_submissions').select('*').order('created_at', { ascending: false });
    if (error) { toast('Could not load start-up forms'); return; }
    startUpForms = data || []; startUpFormsLoaded = true;
  }
  function renderStartUpForms() {
    const v = $('#view');
    if (!startUpFormsLoaded) { v.innerHTML = '<p class="empty">Loading start-up forms...</p>'; loadStartUpForms().then(() => { if (view === 'startupforms') renderStartUpForms(); }); return; }
    const rows = startUpForms.map(s => {
      const c = contacts.find(k => k.id === s.contact_id);
      return `<li class="row" data-sf="${s.id}"><div class="row-main"><div class="row-title">${esc(s.property_name || 'Untitled property')}</div><div class="row-sub">${esc(s.contact_name || '')}${c ? ` · matched to ${esc(c.company)}` : ' · not matched yet'} · ${fmtWhen(s.created_at)}</div></div><div class="row-meta"><span class="pill">${AF_STATUS[s.status] || 'New'}</span></div></li>`;
    }).join('');
    v.innerHTML = `<div class="panel"><div class="panel-head"><h2>Start-up forms</h2><span class="count">${startUpForms.length}</span></div>
      <ul class="list">${rows || '<li class="empty">No forms yet. Send a client their start-up form link from their contact page.</li>'}</ul></div>`;
    v.querySelectorAll('[data-sf]').forEach(li => li.onclick = () => openStartUpForm(li.dataset.sf));
  }
  function startUpAnswersHtml(s) {
    const yn = x => x === 'yes' ? 'Yes' : x === 'no' ? 'No' : x === 'not_sure' ? 'Not sure' : (x || '');
    const guards = s.guards === '24_7' ? '24 hours a day' : s.guards === 'some_hours' ? 'Certain hours' : s.guards === 'none' ? 'None' : (s.guards || '');
    const row = (label, val) => val ? `<h3>${esc(label)}</h3><div class="static">${esc(val)}</div>` : '';
    return row('Property', [s.property_name, s.property_address].filter(Boolean).join(' · '))
      + row('Type of property', s.property_type)
      + row('Managed by', s.manager_company)
      + row('Contact', [s.contact_name, s.contact_title].filter(Boolean).join(' · ') + (s.contact_phone ? ` · ${fmtPhone(s.contact_phone)}` : '') + (s.contact_email ? ` · ${s.contact_email}` : ''))
      + row('Hours the property is open', s.open_hours)
      + row('How many cameras', s.camera_count)
      + row('Camera system or recorder', s.camera_system)
      + row('All cameras working', yn(s.cameras_all_working))
      + row('Areas with no coverage', s.coverage_gaps)
      + row('Footage ever missing, late, or unclear', yn(s.footage_missing))
      + row('Internet connection', s.internet_note)
      + row('Battery backup (UPS)', yn(s.ups))
      + row('On-site person for the install team', [s.site_contact_name, s.site_contact_phone ? fmtPhone(s.site_contact_phone) : ''].filter(Boolean).join(' · '))
      + row('Guards on site', guards + (s.guard_company ? ` · ${s.guard_company}` : ''))
      + row('Who responds at night today', s.night_response)
      + row('Incidents in a typical month', s.incidents_per_month)
      + row('Kinds of incidents', (s.incident_types || []).join(', '))
      + row('Areas that worry them most', s.worry_areas)
      + row('What they want different', s.want_different)
      + row('Anything else', s.anything_else);
  }
  function openStartUpForm(id) {
    const s = startUpForms.find(z => z.id === id); if (!s) return;
    openDrawer(s.property_name || 'Start-up form', `
      <p class="draft-meta">Received ${fmtWhen(s.created_at)} · via ${s.source === 'paper' ? 'paper form' : 'online form'}</p>
      ${startUpAnswersHtml(s)}
      <h3>Match to a contact</h3>
      <div class="field full"><select id="sfContact"><option value="">Not matched</option>${contacts.map(k => `<option value="${k.id}" ${k.id === s.contact_id ? 'selected' : ''}>${esc(k.company)} — ${esc(k.name)}</option>`).join('')}</select></div>
      <h3>Status</h3>
      <div class="field full"><select id="sfStatus">${Object.entries(AF_STATUS).map(([k, label]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="actions"><button class="primary" id="sfSave">Save</button> <button class="secondary" id="sfPdf">Download PDF</button></div>
    `);
    $('#sfSave').onclick = async e => {
      const vals = { contact_id: $('#sfContact').value ? +$('#sfContact').value : null, status: $('#sfStatus').value };
      if (LIVE) { e.target.disabled = true; const { error } = await sb.from('startup_form_submissions').update(vals).eq('id', s.id); if (error) { e.target.disabled = false; return failed(error); } }
      Object.assign(s, vals); toast('Saved'); closeDrawer(); renderStartUpForms();
    };
    $('#sfPdf').onclick = () => printFormPdf('AI Monitoring Start-Up Form', s, startUpPdfHtml(s));
  }


  // ---------- Mall Site Questionnaire ----------
  // Answers from the public mall questionnaire land in
  // mall_site_questionnaire_submissions, tied to the client package
  // (mall_pilot_packages) whose private link the client used. The answers
  // view is driven by the same definition file the public page is built
  // from, so what the team reads is exactly what the client was asked.
  const MALL_DEF = {"form": "mall_site_questionnaire", "version": 3, "title": "Woodbine Centre: Mall Site Questionnaire", "intro": "Thank you for filling this in. Tap your answers where you can; type only where it asks for a name, a phone number, or something only you know. Leave anything blank that you are not sure about. When you are done, tap Finish and send at the bottom. Your answers go straight to ForceVision.", "sections": [{"key": "who", "title": "Who is filling this in", "help": "So we know whose answers these are. Jeff, you can also forward this link to your security team and they can fill it in the same way.", "fields": [{"key": "filled_by_name", "type": "short_text", "label": "Your name", "required": true}, {"key": "filled_by_role", "type": "single", "label": "Your role", "options": ["Manager", "Security supervisor", "Security guard", "Other"]}]}, {"key": "property", "title": "About the property", "fields": [{"key": "property_name", "type": "short_text", "label": "Property name"}, {"key": "property_address", "type": "short_text", "label": "Property address"}, {"key": "filled_for", "type": "short_text", "label": "Who are you filling this in for, if not yourself (name and company)"}, {"key": "property_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "hours", "title": "Mall hours", "help": "Four quick picks. Tap the time that fits, or type your own.", "fields": [{"key": "hours_open", "type": "short_text", "label": "What time does the mall open?", "presets": ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM"]}, {"key": "hours_close", "type": "short_text", "label": "What time does the mall close?", "presets": ["5:00 PM", "6:00 PM", "9:00 PM", "10:00 PM", "11:00 PM"]}, {"key": "saturday_hours", "type": "single", "label": "Saturday hours", "options": ["Same as the other days", "Shorter hours", "Closed"]}, {"key": "sunday_hours", "type": "single", "label": "Sunday hours", "options": ["Same as the other days", "Shorter hours", "Closed"]}, {"key": "holiday_hours", "type": "single", "label": "Holiday hours", "options": ["Same as Sunday", "Shorter hours", "Closed"]}, {"key": "hours_detail", "type": "short_text", "label": "If one day is different from the rest, which day, and what are its hours? (optional)"}, {"key": "after_hours", "type": "short_text", "label": "After the mall closes, when is the property fully empty?", "presets": ["About 1 hour after closing", "About 2 hours after closing", "About 3 hours after closing", "People are here all night"]}, {"key": "hours_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "trouble", "title": "Trouble spots", "help": "Tap up to five, in the order they matter most. First tap is number 1.", "fields": [{"key": "trouble_spots", "type": "ranked_multi", "label": "Where do problems happen most?", "max": 5, "options": ["Parking lots", "Main entrance", "Other entrances", "Loading dock and service doors", "Food court", "Washrooms and hallways", "Stairwells", "Back corridors", "Roof access", "Garbage and compactor area", "Bus stop and taxi area"]}, {"key": "trouble_detail", "type": "textarea", "label": "Anything we should know about those places? (optional)"}, {"key": "trouble_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "restricted", "title": "Places nobody should be", "fields": [{"key": "restricted_places", "type": "multi", "label": "Tap every place where nobody should ever be without permission", "options": ["Roof and roof access", "Electrical rooms", "Mechanical rooms", "Loading dock after hours", "Service corridors", "Office areas", "Fenced compound", "Any place after closing"]}, {"key": "restricted_other", "type": "short_text", "label": "Any other place like that? (optional)"}, {"key": "restricted_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "activity", "title": "Normal activity", "help": "Tap what happens at the mall. Each one opens two quick questions: who does it, and when does it usually happen. Tap Not sure if you do not know; that is a fine answer.", "fields": [{"key": "normal_activity", "type": "activity_details", "label": "What normally happens here?", "items": [{"key": "cleaners", "label": "Cleaners"}, {"key": "deliveries", "label": "Deliveries"}, {"key": "guard_patrols", "label": "Guard patrols"}, {"key": "waste", "label": "Waste and recycling pickup"}, {"key": "snow", "label": "Snow clearing and lot maintenance"}, {"key": "early_late_staff", "label": "Staff who arrive early or stay late"}], "when_options": ["Overnight", "Early morning", "While the mall is open", "After closing", "It changes", "Not sure"]}, {"key": "activity_other", "type": "short_text", "label": "Any other regular activity? (optional)"}, {"key": "activity_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "alerts", "title": "Who gets the alerts", "help": "Names and phone numbers have to be typed. Everything else, just tap.", "fields": [{"key": "guard_name", "type": "short_text", "label": "Guard on site: name"}, {"key": "guard_mobile", "type": "short_text", "label": "Guard on site: mobile number for alerts"}, {"key": "guard_hours", "type": "short_text", "label": "Guard hours", "presets": ["24 hours a day, 7 days a week", "Nights only", "Mall hours only"]}, {"key": "supervisor_name", "type": "short_text", "label": "Supervisor or manager: name"}, {"key": "supervisor_mobile", "type": "short_text", "label": "Supervisor or manager: mobile number"}, {"key": "supervisor_when", "type": "single", "label": "When should the supervisor also get the alert?", "options": ["Right away, with the guard", "Only if the guard does not answer", "Only for serious situations"]}, {"key": "third_name", "type": "short_text", "label": "Third person (optional): name"}, {"key": "third_mobile", "type": "short_text", "label": "Third person (optional): mobile number"}, {"key": "third_when", "type": "single", "label": "When should the third person get the alert?", "options": ["Right away, with the guard", "Only if the guard does not answer", "Only for serious situations"]}, {"key": "training_leads", "type": "textarea", "label": "For the first training days, who should we work with on site? Names and roles."}, {"key": "privacy_contact", "type": "short_text", "label": "Who is the contact for privacy questions? Name, and email or phone."}, {"key": "alerts_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "report", "title": "The morning report", "fields": [{"key": "report_to_1", "type": "short_text", "label": "Report goes to: name and email 1"}, {"key": "report_to_2", "type": "short_text", "label": "Report goes to: name and email 2 (optional)"}, {"key": "report_to_3", "type": "short_text", "label": "Report goes to: name and email 3 (optional)"}, {"key": "report_time", "type": "single", "label": "What time should the report arrive?", "options": ["6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM"]}, {"key": "portal_login", "type": "short_text", "label": "Who gets the login to watch the clips? Name and email."}, {"key": "report_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "times", "title": "Agreed times and sizes", "help": "Tap the answer that fits. These can change later.", "fields": [{"key": "loitering_minutes", "type": "stepper", "label": "A person stays in one place too long after closing: how many minutes before it counts?", "min": 5, "max": 60, "step": 5, "unit": "minutes", "default": 15}, {"key": "vehicle_minutes", "type": "stepper", "label": "A vehicle stays parked in a no-stay area: how many minutes before it counts?", "min": 5, "max": 120, "step": 5, "unit": "minutes", "default": 30}, {"key": "crowd_count", "type": "stepper", "label": "A crowd: how many people together counts as a crowd?", "min": 3, "max": 30, "step": 1, "unit": "people", "default": 8}, {"key": "crowd_places", "type": "multi", "label": "Where do crowds matter most?", "options": ["Entrances", "Food court", "Parking lots", "Bus stop and taxi area", "Event spaces"]}, {"key": "times_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "cameras", "title": "Your 8 cameras", "help": "We gave each camera a working name. Tap whether the name is right; if not, type the name you use.", "fields": [{"key": "cameras", "type": "cameras", "label": "The 8 cameras", "cameras": ["East Lot, North End", "East Lot, North Middle", "East Lot, South Middle", "East Lot, South End", "Service Doors, West Side", "South Entrance", "Concourse Entrance (door to be named with you)", "Main Entrance"]}, {"key": "box_place", "type": "short_text", "label": "Where can the equipment box go? A locked room with power and internet is best.", "presets": ["Security office", "Electrical room", "IT room", "Management office"]}, {"key": "cameras_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "later", "title": "Two things for later", "help": "Interest only. These are not part of the pilot.", "fields": [{"key": "plate_interest", "type": "single", "label": "Licence plate reading later on?", "options": ["Yes, interested", "No", "Not sure"]}, {"key": "counting_interest", "type": "single", "label": "Counting people as they come and go, later on?", "options": ["Yes, interested", "No", "Not sure"]}, {"key": "later_more", "type": "textarea", "label": "Anything else about this? Write it here (optional)"}]}, {"key": "feedback", "title": "Tell us how this form was", "help": "Your answers here go into our shared feedback pool, with feedback from every company that fills this in, so the form keeps getting better.", "fields": [{"key": "feedback_easy", "type": "single", "label": "How easy was this form to fill in?", "options": ["Very easy", "Easy", "Okay", "Hard"]}, {"key": "feedback_hard", "type": "textarea", "label": "What was hard, or confusing? (optional)"}, {"key": "feedback_change", "type": "textarea", "label": "What should we change? (optional)"}]}]};
  let mallForms = [], mallFormsLoaded = false, mallPackages = [];
  async function loadMallForms() {
    if (!LIVE) { mallForms = []; mallFormsLoaded = true; return; }
    const r1 = await sb.from('mall_site_questionnaire_submissions').select('*').order('created_at', { ascending: false });
    if (r1.error) { toast('Could not load mall questionnaires'); return; }
    mallForms = r1.data || [];
    const r2 = await sb.from('mall_pilot_packages').select('*');
    mallPackages = r2.error ? [] : (r2.data || []);
    mallFormsLoaded = true;
  }
  function mallVal(f, a) {
    const v = a[f.key];
    if (f.type === 'hours') {
      const rows = f.days.map(d => { const x = a[f.key + '_' + d.toLowerCase()]; return x ? d + ': ' + x : ''; }).filter(Boolean);
      return rows.join('\n');
    }
    if (v == null || v === '') return '';
    if (Array.isArray(v)) return f.type === 'ranked_multi' ? v.map((x, i) => (i + 1) + '. ' + x).join('\n') : v.join(', ');
    if (f.type === 'stepper') return String(v) + ' ' + f.unit;
    if (f.type === 'activity_details') {
      return f.items.map(it => { const d = v[it.key] || {}; if (!d.happens) return '';
        return it.label + (d.who ? ' — who: ' + d.who : '') + (d.when ? ' — when: ' + d.when : ''); }).filter(Boolean).join('\n');
    }
    if (f.type === 'cameras') {
      return f.cameras.map(n => { const d = v[n] || {}; return d.name_is_right ? n + ' — name is right' : n + ' — they call it: ' + (d.their_name || '(not typed)'); }).join('\n');
    }
    return String(v);
  }
  function mallAnswersHtml(s) {
    const a = s.answers || {};
    let out = `<h3>Filled in by</h3><div class="static">${esc(s.filled_by_name || '')}${s.filled_by_role ? ' · ' + esc(s.filled_by_role) : ''} · Form version ${esc(String(s.form_version || ''))}</div>`;
    MALL_DEF.sections.forEach(sec => {
      const rows = sec.fields.map(f => { const v = mallVal(f, a); return v ? `<h3>${esc(f.label)}</h3><div class="static">${esc(v)}</div>` : ''; }).join('');
      if (rows) out += `<h2 style="margin-top:18px">${esc(sec.title)}</h2>` + rows;
    });
    return out;
  }
  function renderMallForms() {
    const v = $('#view');
    if (!mallFormsLoaded) { v.innerHTML = '<p class="empty">Loading mall questionnaires...</p>'; loadMallForms().then(() => { if (view === 'mallforms') renderMallForms(); }); return; }
    const rows = mallForms.map(s => {
      const c = contacts.find(k => k.id === s.contact_id);
      return `<li class="row" data-mf="${s.id}"><div class="row-main"><div class="row-title">${esc(c ? c.company : (s.answers && s.answers.property_name) || 'Mall questionnaire')}</div><div class="row-sub">filled in by ${esc(s.filled_by_name || '')}${s.filled_by_role ? ' · ' + esc(s.filled_by_role) : ''} · ${fmtWhen(s.created_at)}</div></div><div class="row-meta"><span class="pill">${AF_STATUS[s.status] || 'New'}</span></div></li>`;
    }).join('');
    v.innerHTML = `<div class="panel"><div class="panel-head"><h2>Mall questionnaires</h2><span class="count">${mallForms.length}</span></div>
      <ul class="list">${rows || '<li class="empty">No questionnaires yet. Send a client their questionnaire link from their contact page.</li>'}</ul></div>`;
    v.querySelectorAll('[data-mf]').forEach(li => li.onclick = () => openMallForm(li.dataset.mf));
  }
  function openMallForm(id) {
    const s = mallForms.find(z => z.id === id); if (!s) return;
    const c = contacts.find(k => k.id === s.contact_id);
    openDrawer(c ? c.company : 'Mall questionnaire', `
      <p class="draft-meta">Received ${fmtWhen(s.created_at)} · Mall Site Questionnaire</p>
      ${mallAnswersHtml(s)}
      <h3>Status</h3>
      <div class="field full"><select id="mfStatus">${Object.entries(AF_STATUS).map(([k, label]) => `<option value="${k}" ${k === s.status ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="actions"><button class="primary" id="mfSave">Save</button> <button class="secondary" id="mfPdf">Download PDF</button></div>
    `);
    $('#mfSave').onclick = async e => {
      const vals = { status: $('#mfStatus').value };
      if (LIVE) { e.target.disabled = true; const { error } = await sb.from('mall_site_questionnaire_submissions').update(vals).eq('id', s.id); if (error) { e.target.disabled = false; return failed(error); } }
      Object.assign(s, vals); toast('Saved'); closeDrawer(); if (view === 'mallforms') renderMallForms();
    };
    $('#mfPdf').onclick = () => printFormPdf('Mall Site Questionnaire', { property_name: (s.answers || {}).property_name || (c ? c.company : ''), property_address: (s.answers || {}).property_address || '', created_at: s.created_at, status: s.status }, mallAnswersHtml(s));
  }

  // ---------- Conversation ratings ----------
  // Clients rate a conversation on the public rating page (five faces,
  // Terrible to Amazing, with an optional comment). Ratings land in
  // conversation_ratings; the team reads them here and on the contact page.
  let ratings = [], ratingsLoaded = false;
  const RATING_FACES = { 1: '😡', 2: '🙁', 3: '😐', 4: '😀', 5: '🤩' };
  const RATING_LABELS = { 1: 'Terrible', 2: 'Bad', 3: 'OK', 4: 'Great', 5: 'Amazing' };
  // ---------- Rating question templates ----------
  // The question a client is asked is picked from a shared template list,
  // never typed free-hand (a reused wrong question is how a client who had
  // no meeting got asked about "your conversation yesterday"). Templates
  // live in public.rating_templates (rating-templates-migration.sql), one
  // set per workspace, and are EDITABLE there — wording, order, new
  // templates — with no code change: this list is only the built-in copy
  // of the seed, used until the table answers and whenever it is missing
  // or empty, so the picker works in demo mode and can never break the
  // contact page. Keep it word-for-word in step with the migration seed
  // and rating-templates-seed.json (rating-templates-harness.js checks).
  // A question may carry {name}: at send time it becomes the rated
  // person's first name (the w link parameter, as today). A question with
  // no {name} is asked exactly as written — no name, no "yesterday".
  const RATING_TEMPLATES_FALLBACK = [
    { label: 'Site visit', topic: 'site visit', question: 'How was your site visit with {name} yesterday?', sort_order: 1 },
    { label: 'Proposal', topic: 'proposal', question: 'We sent you a proposal yesterday, how would you rate ForceVision so far?', sort_order: 2 },
    { label: 'Conversation', topic: 'conversation', question: 'How was your conversation with {name} yesterday?', sort_order: 3 },
    { label: 'ForceVision so far', topic: 'ForceVision so far', question: "How's ForceVision so far for you?", sort_order: 4 },
    { label: 'Installation', topic: 'installation', question: 'How was your installation with {name} yesterday?', sort_order: 5 }
  ];
  let ratingTemplates = null, ratingTemplatesFor = null;
  const normalizeRatingTemplates = rows => (rows || []).filter(t => t && t.label && t.question).map(t => ({ label: String(t.label), topic: String(t.topic || ''), question: String(t.question), sort_order: +t.sort_order || 0 })).sort((a, b) => a.sort_order - b.sort_order);
  async function loadRatingTemplates() {
    if (ratingTemplates && ratingTemplatesFor === companyId) return ratingTemplates;
    let list = null;
    if (LIVE && companyId) {
      try {
        const { data, error } = await sb.from('rating_templates').select('label,topic,question,sort_order').eq('company_id', companyId).eq('active', true).order('sort_order');
        if (!error && data && data.length) list = normalizeRatingTemplates(data);
      } catch { list = null; }
    }
    ratingTemplates = list && list.length ? list : normalizeRatingTemplates(RATING_TEMPLATES_FALLBACK);
    ratingTemplatesFor = companyId;
    return ratingTemplates;
  }
  // ---------- Rating question editor ----------
  // Zoltan's ask (Dec 9, 2026): the team changes the words themselves,
  // in the app, not in the database. This editor lists every template
  // in the workspace (active and retired), each with label, topic,
  // question and order fields and an "In the list" toggle, and saves
  // through the same Supabase client (the rating_templates policies
  // already permit member insert/update; there is no delete, retiring
  // is active = false). Saving refreshes the picker on the open record.
  let ratingEditorOpen = false;
  async function loadAllRatingTemplates() {
    if (!LIVE || !companyId) return normalizeRatingTemplates(RATING_TEMPLATES_FALLBACK).map(t => ({ ...t, id: null, active: true }));
    const { data, error } = await sb.from('rating_templates').select('id,label,topic,question,sort_order,active').eq('company_id', companyId).order('sort_order');
    if (error) throw error;
    return (data || []).map(t => ({ id: t.id, label: String(t.label || ''), topic: String(t.topic || ''), question: String(t.question || ''), sort_order: +t.sort_order || 0, active: t.active !== false }));
  }
  function openRatingTemplateEditor(onSaved) {
    if (ratingEditorOpen) return;
    ratingEditorOpen = true;
    const wrap = document.createElement('div');
    wrap.setAttribute('style', 'position:fixed;inset:0;z-index:1000;background:rgba(15,28,43,.45);display:flex;align-items:center;justify-content:center;padding:16px');
    wrap.innerHTML = `<div style="background:#fff;border-radius:12px;max-width:680px;width:100%;max-height:88vh;overflow:auto;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.25)"><p style="margin:0 0 6px;font-size:15px;font-weight:600">Rating questions</p><p style="margin:0 0 12px;font-size:13px;color:#555;line-height:1.45">These are the questions in the picker on every client record. Change the words and press Save on that row. The client is asked the question exactly as written. Type {name} where the first name of the person they dealt with should go. Untick “In the list” to retire a question without deleting it.${LIVE ? '' : ' Demo only: changes are not saved.'}</p><div data-ed="rows"><p style="font-size:13px;color:#555">Loading…</p></div><div style="border-top:1px solid #e3e6e8;margin-top:14px;padding-top:12px"><p style="margin:0 0 8px;font-size:14px;font-weight:600">Add a question</p><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">Name in the list</label><input data-ed="newlabel" type="text" style="width:100%;margin-bottom:8px" placeholder="For example: Delivery"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">The question, word for word</label><input data-ed="newquestion" type="text" style="width:100%;margin-bottom:8px" placeholder="How was your delivery with {name} yesterday?"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">Topic (the short name saved on the rating)</label><input data-ed="newtopic" type="text" style="width:100%;margin-bottom:8px" placeholder="delivery"><div style="display:flex;gap:8px;align-items:center"><button type="button" class="primary" data-ed="add">Add this question</button><span data-ed="addmsg" style="font-size:13px;color:#555"></span></div></div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button type="button" class="secondary" data-ed="close">Close</button></div></div>`;
    const done = () => { ratingEditorOpen = false; document.removeEventListener('keydown', onKey); wrap.remove(); };
    const onKey = e => { if (e.key === 'Escape') done(); };
    wrap.addEventListener('click', e => { if (e.target === wrap) done(); });
    wrap.querySelector('[data-ed="close"]').onclick = done;
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    const rowsBox = wrap.querySelector('[data-ed="rows"]');
    const rowHtml = t => `<div data-row style="border:1px solid #dfe3e6;border-radius:8px;padding:10px;margin-bottom:10px"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">Name in the list</label><input data-f="label" type="text" style="width:100%;margin-bottom:6px" value="${esc(t.label)}"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">The question, word for word</label><input data-f="question" type="text" style="width:100%;margin-bottom:6px" value="${esc(t.question)}"><div style="display:flex;gap:8px;flex-wrap:wrap"><span style="flex:2;min-width:140px"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">Topic</label><input data-f="topic" type="text" style="width:100%" value="${esc(t.topic)}"></span><span style="flex:0 0 70px"><label style="display:block;font-size:12px;color:#555;margin-bottom:2px">Order</label><input data-f="sort" type="number" style="width:100%" value="${t.sort_order}"></span><label style="display:flex;gap:6px;align-items:center;font-size:13px;padding-top:16px"><input data-f="active" type="checkbox" ${t.active ? 'checked' : ''}> In the list</label></div><div style="display:flex;gap:8px;align-items:center;margin-top:8px"><button type="button" class="primary" data-f="save">Save</button><span data-f="msg" style="font-size:13px;color:#555"></span></div></div>`;
    const afterSave = () => { ratingTemplates = null; ratingTemplatesFor = null; if (onSaved) onSaved(); };
    const wireRow = (box, t) => {
      const saveBtn = box.querySelector('[data-f="save"]');
      saveBtn.onclick = async () => {
        const label = box.querySelector('[data-f="label"]').value.trim();
        const question = box.querySelector('[data-f="question"]').value.trim();
        const topic = box.querySelector('[data-f="topic"]').value.trim();
        const sort = parseInt(box.querySelector('[data-f="sort"]').value, 10) || 0;
        const active = box.querySelector('[data-f="active"]').checked;
        const msg = box.querySelector('[data-f="msg"]');
        if (!label) { msg.textContent = 'Give it a name first.'; return; }
        if (!question) { msg.textContent = 'The question is empty.'; return; }
        saveBtn.disabled = true; msg.textContent = 'Saving…';
        try {
          if (LIVE && t.id != null) {
            const { error } = await sb.from('rating_templates').update({ label, topic, question, sort_order: sort, active, updated_at: new Date().toISOString() }).eq('id', t.id);
            if (error) throw error;
          } else if (LIVE) {
            const { data, error } = await sb.from('rating_templates').insert({ company_id: companyId, label, topic, question, sort_order: sort, active }).select('id').single();
            if (error) throw error;
            t.id = data.id;
          }
          Object.assign(t, { label, topic, question, sort_order: sort, active });
          msg.textContent = 'Saved.';
          afterSave();
        } catch (e) { msg.textContent = 'Could not save: ' + (e.message || e); }
        saveBtn.disabled = false;
      };
    };
    let rows = [];
    const draw = () => { rowsBox.innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p style="font-size:13px;color:#555">No questions yet. Add the first one below.</p>'; [...rowsBox.querySelectorAll('[data-row]')].forEach((box, i) => wireRow(box, rows[i])); };
    loadAllRatingTemplates().then(list => { rows = list; draw(); }).catch(e => { rowsBox.innerHTML = `<p style="font-size:13px;color:#a33">Could not load the questions: ${esc(e.message || e)}</p>`; });
    wrap.querySelector('[data-ed="add"]').onclick = async () => {
      const label = wrap.querySelector('[data-ed="newlabel"]').value.trim();
      const question = wrap.querySelector('[data-ed="newquestion"]').value.trim();
      const topic = wrap.querySelector('[data-ed="newtopic"]').value.trim();
      const msg = wrap.querySelector('[data-ed="addmsg"]');
      if (!label) { msg.textContent = 'Give it a name first.'; return; }
      if (!question) { msg.textContent = 'Write the question first.'; return; }
      const t = { id: null, label, topic, question, sort_order: (rows.reduce((m, r) => Math.max(m, r.sort_order), 0) || 0) + 1, active: true };
      msg.textContent = 'Adding…';
      try {
        if (LIVE) {
          const { data, error } = await sb.from('rating_templates').insert({ company_id: companyId, label, topic, question, sort_order: t.sort_order, active: true }).select('id').single();
          if (error) throw error;
          t.id = data.id;
        }
        rows.push(t); rows.sort((a, b) => a.sort_order - b.sort_order); draw();
        wrap.querySelector('[data-ed="newlabel"]').value = ''; wrap.querySelector('[data-ed="newquestion"]').value = ''; wrap.querySelector('[data-ed="newtopic"]').value = '';
        msg.textContent = 'Added. It is in the picker now.';
        afterSave();
      } catch (e) { msg.textContent = 'Could not add: ' + (e.message || e); }
    };
  }
  const resolveTemplateQuestion = (question, firstName) => {
    const q = String(question || '');
    if (!q.includes('{name}')) return q;
    if (firstName) return q.split('{name}').join(firstName);
    return q.replace(/\s+with\s+\{name\}/g, '').split('{name}').join('').replace(/\s{2,}/g, ' ').trim();
  };
  const ratingQuestionFor = (topic, fn) => fn ? `How was your ${topic} with ${fn} yesterday?` : `How was your ${topic}?`;
  // The one place a rating send is resolved: a picked template supplies
  // the topic (recorded on the rating, as today) and the exact question
  // (email subject, email body and page headline, word for word); Custom
  // (tpl null) keeps today's free-text derivation untouched. withQ marks
  // that the links must carry the question itself (q parameter) so the
  // page headline matches the email exactly; w is set only when the
  // question actually names the rated person.
  const ratingPickFrom = (tpl, customTopic, fn) => {
    if (!tpl) { const topic = String(customTopic || '').trim() || 'conversation'; return { topic, question: ratingQuestionFor(topic, fn), withQ: false, withW: !!fn }; }
    const usesName = tpl.question.includes('{name}') && !!fn;
    return { topic: tpl.topic || 'conversation', question: resolveTemplateQuestion(tpl.question, fn), withQ: true, withW: usesName };
  };
  const ratingParams = (c, pick, fn) => {
    const q = new URLSearchParams({ c: c.id, name: c.name || '', client: c.company || '', t: pick.topic });
    if (pick.withW && fn) q.set('w', fn);
    if (pick.withQ) q.set('q', pick.question);
    return q;
  };
  async function loadRatings() {
    if (!LIVE) { ratings = []; ratingsLoaded = true; return; }
    const { data, error } = await sb.from('conversation_ratings').select('*').order('created_at', { ascending: false });
    if (error) { toast('Could not load ratings'); return; }
    ratings = data || []; ratingsLoaded = true;
  }
  function renderRatings() {
    const v = $('#view');
    if (!ratingsLoaded) { v.innerHTML = '<p class="empty">Loading ratings...</p>'; loadRatings().then(() => { if (view === 'ratings') renderRatings(); }); return; }
    const avg = ratings.length ? (ratings.reduce((a, s) => a + (+s.rating || 0), 0) / ratings.length).toFixed(1) : '–';
    const rows = ratings.map(s => {
      const c = contacts.find(k => k.id === s.contact_id);
      const who = c ? esc(c.company) : (esc(s.company || '') || 'Unknown client');
      const name = c ? esc(c.name) : esc(s.contact_name || '');
      return `<li class="row" data-rt="${s.id}"><div class="row-main"><div class="row-title">${RATING_FACES[s.rating] || ''} ${esc(RATING_LABELS[s.rating] || s.rating_label || '')} · ${who}</div><div class="row-sub">${s.topic ? `${esc(s.topic)} · ` : ''}${name}${s.comment ? ` · “${esc(s.comment)}”` : ''} · ${fmtWhen(s.created_at)}</div></div><div class="row-meta"><span class="pill">${s.rating}/5</span></div></li>`;
    }).join('');
    v.innerHTML = `<div class="panel"><div class="panel-head"><h2>Conversation ratings</h2><span class="count">${ratings.length}</span></div>
      <p class="draft-meta">Average ${avg} out of 5 across ${ratings.length} rating${ratings.length === 1 ? '' : 's'}. Send a client their rating link from their contact page.</p>
      <ul class="list">${rows || '<li class="empty">No ratings yet. Send a client their rating link from their contact page.</li>'}</ul></div>`;
    v.querySelectorAll('[data-rt]').forEach(li => li.onclick = () => openRating(li.dataset.rt));
  }
  function openRating(id) {
    const s = ratings.find(z => String(z.id) === String(id)); if (!s) return;
    const c = contacts.find(k => k.id === s.contact_id);
    openDrawer('Conversation rating', `
      <p class="draft-meta">Received ${fmtWhen(s.created_at)}${s.channel ? ` · channel: ${esc(s.channel)}` : ''}${s.topic ? ` · rating their ${esc(s.topic)}` : ''}</p>
      <div class="static" style="font-size:44px">${RATING_FACES[s.rating] || ''}</div>
      <h3>Rating</h3>
      <div class="static">${esc(RATING_LABELS[s.rating] || s.rating_label || '')} (${s.rating} of 5)</div>
      ${s.comment ? `<h3>What they said</h3><div class="static">${esc(s.comment)}</div>` : ''}
      <h3>Client</h3>
      <div class="static">${c ? `${esc(c.company)} · ${esc(c.name)}` : `${esc(s.company || '')}${s.contact_name ? ` · ${esc(s.contact_name)}` : ''}`}</div>
      <h3>Match to a contact</h3>
      <div class="field full"><select id="rtContact"><option value="">Not matched</option>${contacts.map(k => `<option value="${k.id}" ${k.id === s.contact_id ? 'selected' : ''}>${esc(k.company)} — ${esc(k.name)}</option>`).join('')}</select></div>
      <div class="actions"><button class="primary" id="rtSave">Save</button></div>
    `);
    $('#rtSave').onclick = async e => {
      const vals = { contact_id: $('#rtContact').value ? +$('#rtContact').value : null };
      if (LIVE) { e.target.disabled = true; const { error } = await sb.from('conversation_ratings').update(vals).eq('id', s.id); if (error) { e.target.disabled = false; return failed(error); } }
      Object.assign(s, vals); toast('Saved'); closeDrawer(); renderRatings();
    };
  }
  async function fillContactRatings(c) {
    const box = $('#cRatingsList'); if (!box) return;
    if (!LIVE) { box.innerHTML = '<p class="empty">Ratings appear here once you are signed in.</p>'; return; }
    if (!ratingsLoaded) await loadRatings();
    if (!$('#cRatingsList')) return;
    const mine = ratings.filter(s => s.contact_id === c.id);
    box.innerHTML = mine.length ? `<ul class="list">${mine.map(s => `<li class="row" data-cr="${s.id}"><div class="row-main"><div class="row-title">${RATING_FACES[s.rating] || ''} ${esc(RATING_LABELS[s.rating] || s.rating_label || '')}</div><div class="row-sub">${s.topic ? `${esc(s.topic)} · ` : ''}${s.comment ? `“${esc(s.comment)}” · ` : ''}${fmtWhen(s.created_at)}</div></div><div class="row-meta"><span class="pill">${s.rating}/5</span></div></li>`).join('')}</ul>` : '<p class="empty">No ratings yet. Send this client their rating link below.</p>';
    box.querySelectorAll('[data-cr]').forEach(li => li.onclick = () => openRating(li.dataset.cr));
  }

  // ---------- Daily Report ----------
  // The team's daily report (owner's decision, Dec 8, 2026): each team member
  // files one report per day in five fields — yesterday's plan closed item by
  // item, done today (each line a finished result WITH its number and its
  // proof beside it), blocked, and tomorrow's top three. Reports are judged
  // every morning by the workspace owner only: a report is visible to its
  // author and to the owner, never to other team members. Enforced twice —
  // the app only asks Supabase for rows the signed-in person may see, and
  // daily_reports row-level security (daily-report-migration.sql) refuses
  // the rest server-side. The three honesty rules from the guide are built
  // into the form: done needs a number (hard stop) and proof (asked once),
  // a plan item marked not done needs its reason, and yesterday's top three
  // are pulled forward automatically so nothing quietly disappears.
  let dailyReports = [], dailyReportsLoaded = false, dailyReportsCompany = null, drMorningDate = d(0);
  const drFromDb = r => ({ id: r.id, companyId: r.company_id, authorEmail: (r.author_email || '').toLowerCase(), authorName: r.author_name || '', date: r.report_date, planClosed: r.plan_closed || [], doneItems: r.done_items || [], blocked: r.blocked || [], tomorrow: r.tomorrow || [], createdAt: r.created_at || '', updatedAt: r.updated_at || '' });
  const drToDb = x => ({ company_id: companyId, author_email: myEmail, author_name: me || '', report_date: x.date, plan_closed: x.planClosed, done_items: x.doneItems, blocked: x.blocked, tomorrow: x.tomorrow, updated_at: new Date().toISOString() });
  const myMemberRow = () => members.find(r => r.company_id === companyId && r.email.toLowerCase() === myEmail);
  // The workspace owner for this feature is the member whose row carries
  // is_report_owner (the migration sets it on Zoltan's row only). is_owner
  // cannot be used: in this CRM it marks every core team member (it builds
  // the deal-owner list). In demo mode the viewer is the owner trying the
  // feature, so the morning view shows there too.
  const isReportOwner = () => !LIVE || !!(myMemberRow() && myMemberRow().is_report_owner);
  const myReports = () => dailyReports.filter(r => LIVE ? r.authorEmail === myEmail : r.authorName === 'Zoltan');
  function demoDailyReports() {
    // Sample data only, in the shape of the guide's worked example: results
    // with numbers and proof, one missed plan item with its reason.
    return [
      { id: 901, companyId: 0, authorEmail: '', authorName: 'Zoltan', date: d(-1), planClosed: [], doneItems: [{ result: 'Vendor portal registrations reviewed', number: '10 submitted', proof: 'Supplier portal list' }, { result: 'Woodbine pilot direction settled', number: '1 decision', proof: 'Visit script saved' }], blocked: [], tomorrow: ['Read the morning reports', 'Decide the daily report format', 'Visit the mall'], createdAt: at(-1, 17), updatedAt: at(-1, 17) },
      { id: 902, companyId: 0, authorEmail: '', authorName: 'Maham', date: d(-1), planClosed: [{ item: 'Send the daycare deep-cleaning prices', done: true, reason: '' }, { item: 'Verify the VendorCafe EFT setup', done: false, reason: 'Confirmation not received yet' }, { item: 'Update Shalini billing contact in QuickBooks', done: true, reason: '' }], doneItems: [{ result: 'Daycare quotes prepared', number: '4 locations', proof: 'Quote drafts in QuickBooks' }, { result: 'Inbound company calls answered', number: '4 answered, 2 missed (phone offline)', proof: 'RingCentral call log' }, { result: 'Posts published', number: '1 blog, 2 LinkedIn, 2 Twitter', proof: 'Links on the content card' }], blocked: [{ item: 'VendorCafe EFT verification', waitingOn: 'The penny-test confirmation' }], tomorrow: ['Send the four daycare quotes', 'Confirm key pickup with the client', 'Upload the contact list to LeadCare'], createdAt: at(-1, 17), updatedAt: at(-1, 17) },
      { id: 903, companyId: 0, authorEmail: '', authorName: 'Motasim', date: d(-1), planClosed: [{ item: 'Schedule this week email campaigns', done: true, reason: '' }, { item: 'Scrub the old branding from the website', done: true, reason: '' }], doneItems: [{ result: 'Email campaigns scheduled', number: '6 campaigns', proof: 'Campaign calendar' }, { result: 'Vendor portal registrations submitted', number: '10 portals', proof: 'Confirmation emails in support@' }], blocked: [{ item: 'Hydro One questionnaire', waitingOn: 'Certificate of Incorporation and WSIB number' }], tomorrow: ['Correct the supplier employee-count field', 'Finish the Hydro One document list', 'Test the CRM email check'], createdAt: at(-1, 18), updatedAt: at(-1, 18) },
      { id: 904, companyId: 0, authorEmail: '', authorName: 'Maham', date: d(0), planClosed: [{ item: 'Send the four daycare quotes', done: true, reason: '' }, { item: 'Confirm key pickup with the client', done: true, reason: '' }, { item: 'Upload the contact list to LeadCare', done: false, reason: 'List arrived after 4 PM' }], doneItems: [{ result: 'Daycare quotes sent', number: '4 quotes, $6,240 total', proof: 'Sent folder, this morning' }, { result: 'Invoices reviewed', number: '5 reviewed, 2 overdue', proof: 'QuickBooks invoice list' }], blocked: [{ item: 'LeadCare upload', waitingOn: 'The corrected contact list from Motasim' }], tomorrow: ['Upload the list to LeadCare', 'Follow up the 2 overdue invoices', 'Prepare tomorrow floor-cleaning handover'], createdAt: at(0, 9), updatedAt: at(0, 9) },
    ];
  }
  async function loadDailyReports() {
    if (!LIVE) { dailyReports = demoDailyReports(); dailyReportsLoaded = true; dailyReportsCompany = companyId; return; }
    let q = sb.from('daily_reports').select('*').eq('company_id', companyId).order('report_date', { ascending: false }).order('author_name');
    if (!isReportOwner()) q = q.eq('author_email', myEmail); // defence in depth: RLS already refuses the rest
    const { data, error } = await q;
    if (error) { toast('Could not load daily reports'); return; }
    dailyReports = (data || []).map(drFromDb); dailyReportsLoaded = true; dailyReportsCompany = companyId;
  }
  function drDetailHtml(r) {
    const plan = r.planClosed.length ? `<h3>Yesterday's plan, closed</h3>${r.planClosed.map(p => `<div class="static">${p.done ? '✓ Done' : '✗ Not done'} — ${esc(p.item)}${!p.done && p.reason ? ` · ${esc(p.reason)}` : ''}</div>`).join('')}` : '';
    const done = r.doneItems.length ? `<h3>Done today</h3>${r.doneItems.map(x => `<div class="static">${esc(x.result)} — <b>${esc(x.number || '')}</b>${x.proof ? ` · proof: ${esc(x.proof)}` : ''}</div>`).join('')}` : '';
    const blocked = r.blocked.length ? `<h3>Blocked</h3>${r.blocked.map(b => `<div class="static">${esc(b.item)}${b.waitingOn ? ` — waiting on ${esc(b.waitingOn)}` : ''}</div>`).join('')}` : '';
    const tomorrow = r.tomorrow.length ? `<h3>Tomorrow's top three</h3>${r.tomorrow.map((t, i) => `<div class="static">${i + 1}. ${esc(t)}</div>`).join('')}` : '';
    return `<p class="draft-meta">${esc(r.authorName)} · ${fmtDate(r.date)}${r.updatedAt ? ` · saved ${fmtWhen(r.updatedAt)}` : ''}</p>${plan}${done}${blocked}${tomorrow}`;
  }
  function openDailyReport(id) {
    const r = dailyReports.find(z => String(z.id) === String(id)); if (!r) return;
    openDrawer('Daily report', drDetailHtml(r));
  }
  // ----- Owner morning view: exceptions first, built for a two-minute read.
  function drMorningHtml() {
    const date = drMorningDate;
    const reps = dailyReports.filter(r => r.date === date);
    const missed = reps.flatMap(r => r.planClosed.filter(p => !p.done).map(p => ({ who: r.authorName, item: p.item, reason: p.reason })));
    const blockedAll = reps.flatMap(r => r.blocked.map(b => ({ who: r.authorName, item: b.item, waitingOn: b.waitingOn })));
    const results = reps.reduce((n, r) => n + r.doneItems.length, 0);
    const people = LIVE ? members.filter(m => m.company_id === companyId && m.email.toLowerCase() !== 'backup@forcevision.ca') : TEAM.map(n => ({ name: n, email: '' }));
    const filedNames = new Set(reps.map(r => r.authorName));
    const notFiled = people.filter(p => !filedNames.has(p.name));
    return `<div class="panel" style="margin-bottom:16px"><div class="panel-head"><h2>Morning read — daily reports</h2><span class="count">owner only</span></div>
      <div class="field" style="max-width:240px;margin-bottom:12px"><label for="drMorningDate">Reports for</label><input type="date" id="drMorningDate" value="${esc(date)}"></div>
      <div class="kpis">
        <div class="kpi"><div class="label">Filed</div><div class="value num">${reps.length} of ${people.length}</div><div class="kpi-sub">${esc(fmtDate(date))}</div></div>
        <div class="kpi ${missed.length ? 'alert' : ''}"><div class="label">Plan items missed</div><div class="value num">${missed.length}</div></div>
        <div class="kpi ${blockedAll.length ? 'alert' : ''}"><div class="label">Blocked items</div><div class="value num">${blockedAll.length}</div></div>
        <div class="kpi"><div class="label">Results reported</div><div class="value num">${results}</div></div>
      </div>
      ${notFiled.length ? `<p class="draft-meta">Not filed yet: ${notFiled.map(p => esc(p.name)).join(', ')}.</p>` : ''}
      <div class="grid-2">
        <div><div class="section-label">Exceptions — missed plan</div>
          <ul class="list">${missed.map(m => `<li class="row"><div class="row-main"><div class="row-title">${esc(m.item)}</div><div class="row-sub">${esc(m.who)}${m.reason ? ` · ${esc(m.reason)}` : ''}</div></div></li>`).join('') || '<li class="empty">No missed plan items.</li>'}</ul>
          <div class="section-label">Exceptions — blocked</div>
          <ul class="list">${blockedAll.map(b => `<li class="row"><div class="row-main"><div class="row-title">${esc(b.item)}</div><div class="row-sub">${esc(b.who)}${b.waitingOn ? ` · waiting on ${esc(b.waitingOn)}` : ''}</div></div></li>`).join('') || '<li class="empty">Nothing blocked.</li>'}</ul></div>
        <div><div class="section-label">Headline numbers</div>
          <ul class="list">${reps.map(r => `<li class="row" data-dr="${r.id}"><div class="row-main"><div class="row-title">${esc(r.authorName)}</div><div class="row-sub">${r.doneItems.map(x => `${esc(x.result)} — ${esc(x.number || '')}`).join('<br>') || 'No results listed'}</div></div><div class="row-meta"><span class="pill">${r.doneItems.length} done</span></div></li>`).join('') || '<li class="empty">No reports filed for this date yet.</li>'}</ul></div>
      </div></div>`;
  }
  // ----- The author's own form for today.
  const drPlanRow = p => `<div class="dr-plan-row" style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
      <div class="static dr-plan-item" style="flex:2">${esc(p.item)}</div>
      <select class="dr-plan-done" aria-label="Done or not done" style="flex:0 0 120px"><option value="1" ${p.done ? 'selected' : ''}>Done</option><option value="0" ${!p.done ? 'selected' : ''}>Not done</option></select>
      <input class="dr-plan-reason" placeholder="Reason if not done" value="${esc(p.reason || '')}" style="flex:1"></div>`;
  const drDoneRow = x => `<div class="dr-done-row" style="display:flex;gap:8px;margin-bottom:8px">
      <input class="dr-done-result" placeholder="Finished result" value="${esc(x.result || '')}" style="flex:2">
      <input class="dr-done-number" placeholder="Number or value" value="${esc(x.number || '')}" style="flex:1">
      <input class="dr-done-proof" placeholder="Proof: link or name" value="${esc(x.proof || '')}" style="flex:1">
      <button type="button" class="secondary dr-row-del" aria-label="Remove this line">✕</button></div>`;
  const drBlockedRow = b => `<div class="dr-blocked-row" style="display:flex;gap:8px;margin-bottom:8px">
      <input class="dr-blocked-item" placeholder="What is open" value="${esc(b.item || '')}" style="flex:2">
      <input class="dr-blocked-waiting" placeholder="Waiting on" value="${esc(b.waitingOn || '')}" style="flex:1">
      <button type="button" class="secondary dr-row-del" aria-label="Remove this line">✕</button></div>`;
  function drFormHtml() {
    const mine = myReports();
    const todayRep = mine.find(r => r.date === d(0));
    const prev = mine.filter(r => r.date < d(0)).sort((a, b) => b.date.localeCompare(a.date))[0];
    const plan = todayRep ? todayRep.planClosed : (prev ? prev.tomorrow.filter(Boolean).map(t => ({ item: t, done: true, reason: '' })) : []);
    const doneRows = todayRep && todayRep.doneItems.length ? todayRep.doneItems : [{ result: '', number: '', proof: '' }];
    const blockedRows = todayRep && todayRep.blocked.length ? todayRep.blocked : [{ item: '', waitingOn: '' }];
    const tomorrow = todayRep ? [...todayRep.tomorrow, '', '', ''].slice(0, 3) : ['', '', ''];
    return `<div class="panel"><div class="panel-head"><h2>Your daily report — ${esc(fmtDate(d(0)))}</h2><span class="count">${todayRep ? 'saved today — you can still update it' : 'not filed yet'}</span></div>
      <p class="draft-meta">Five fields, five minutes. Rule 1: done needs its number, and proof beside it. Rule 2: no reviewed, coordinated or followed-up lines — a finished result and its number. Rule 3: yesterday's plan closes item by item, so nothing quietly disappears. Only you and Zoltan can see your report.</p>
      <div class="section-label">1 · Yesterday's plan, closed</div>
      <div id="drPlanRows">${plan.length ? plan.map(drPlanRow).join('') : '<p class="empty">No plan on record from your last report — nothing to close today.</p>'}</div>
      <div class="section-label">2 · Done today — a result and its number, proof beside each one</div>
      <div id="drDoneRows">${doneRows.map(drDoneRow).join('')}</div>
      <button type="button" class="secondary" id="drAddDone">+ Add a result</button>
      <div class="section-label">3 · Blocked — what is open, and what it is waiting on</div>
      <div id="drBlockedRows">${blockedRows.map(drBlockedRow).join('')}</div>
      <button type="button" class="secondary" id="drAddBlocked">+ Add a blocked item</button>
      <div class="section-label">4 · Tomorrow's top three — three only, so the day has a spine</div>
      ${tomorrow.map((t, i) => `<div class="field full" style="margin-bottom:8px"><input class="dr-tomorrow" data-i="${i}" placeholder="Top ${i + 1}" value="${esc(t)}"></div>`).join('')}
      <div class="actions"><button class="primary" id="drSave">${todayRep ? 'Update my report' : 'File my report'}</button></div></div>`;
  }
  function drHistoryHtml() {
    const mine = myReports().filter(r => r.date !== d(0)).sort((a, b) => b.date.localeCompare(a.date));
    if (!mine.length) return '';
    return `<div class="panel" style="margin-top:16px"><div class="panel-head"><h2>Your past reports</h2><span class="count">${mine.length}</span></div>
      <ul class="list">${mine.map(r => { const missed = r.planClosed.filter(p => !p.done).length; return `<li class="row" data-dr="${r.id}"><div class="row-main"><div class="row-title">${esc(fmtDate(r.date))}</div><div class="row-sub">${r.doneItems.length} result${r.doneItems.length === 1 ? '' : 's'}${missed ? ` · ${missed} plan item${missed === 1 ? '' : 's'} missed` : ''}${r.blocked.length ? ` · ${r.blocked.length} blocked` : ''}</div></div></li>`; }).join('')}</ul></div>`;
  }
  function renderDaily() {
    const v = $('#view');
    if (!dailyReportsLoaded || dailyReportsCompany !== companyId) { v.innerHTML = '<p class="empty">Loading daily reports...</p>'; loadDailyReports().then(() => { if (view === 'daily') renderDaily(); }); return; }
    v.innerHTML = `${isReportOwner() ? drMorningHtml() : ''}${drFormHtml()}${drHistoryHtml()}`;
    const md = $('#drMorningDate');
    if (md) md.onchange = e => { drMorningDate = e.target.value || d(0); renderDaily(); };
    v.querySelectorAll('[data-dr]').forEach(li => li.onclick = () => openDailyReport(li.dataset.dr));
    const wireDel = scope => scope.querySelectorAll('.dr-row-del').forEach(b => b.onclick = () => b.closest('div').remove());
    const doneBox = $('#drDoneRows'), blockedBox = $('#drBlockedRows');
    wireDel(doneBox); wireDel(blockedBox);
    $('#drAddDone').onclick = () => { doneBox.insertAdjacentHTML('beforeend', drDoneRow({})); wireDel(doneBox); };
    $('#drAddBlocked').onclick = () => { blockedBox.insertAdjacentHTML('beforeend', drBlockedRow({})); wireDel(blockedBox); };
    $('#drSave').onclick = async e => {
      const planClosed = [...v.querySelectorAll('.dr-plan-row')].map(row => ({ item: row.querySelector('.dr-plan-item').textContent, done: row.querySelector('.dr-plan-done').value === '1', reason: row.querySelector('.dr-plan-reason').value.trim() }));
      if (planClosed.some(p => !p.done && !p.reason)) { toast('Add the reason for each plan item that is not done.'); return; }
      const doneItems = [...v.querySelectorAll('.dr-done-row')].map(row => ({ result: row.querySelector('.dr-done-result').value.trim(), number: row.querySelector('.dr-done-number').value.trim(), proof: row.querySelector('.dr-done-proof').value.trim() })).filter(x => x.result || x.number || x.proof);
      if (doneItems.some(x => !x.result)) { toast('Each result line needs the result itself.'); return; }
      if (doneItems.some(x => !x.number)) { toast('Rule 1: every finished result needs its number or value.'); return; }
      const blocked = [...v.querySelectorAll('.dr-blocked-row')].map(row => ({ item: row.querySelector('.dr-blocked-item').value.trim(), waitingOn: row.querySelector('.dr-blocked-waiting').value.trim() })).filter(x => x.item || x.waitingOn);
      if (!doneItems.length && !blocked.length) { toast('Add at least one finished result — or a blocked item saying why the day produced none.'); return; }
      const tomorrow = [...v.querySelectorAll('.dr-tomorrow')].map(i => i.value.trim());
      if (tomorrow.some(t => !t)) { toast('Tomorrow needs exactly three items.'); return; }
      if (doneItems.some(x => !x.proof) && !(await askConfirm('One or more results have no proof beside them. Rule 1: done needs proof — a sent quote, a confirmation, a name. Save anyway?'))) return;
      const rep = { date: d(0), planClosed, doneItems, blocked, tomorrow };
      const existing = myReports().find(r => r.date === rep.date);
      if (LIVE) {
        e.target.disabled = true;
        if (existing) { const { error } = await sb.from('daily_reports').update(drToDb(rep)).eq('id', existing.id); if (error) { e.target.disabled = false; return failed(error); } Object.assign(existing, rep, { updatedAt: stamp() }); }
        else { try { const [newId] = await insertRows('daily_reports', [drToDb(rep)]); dailyReports.unshift({ id: newId, companyId, authorEmail: myEmail, authorName: me || '', ...rep, createdAt: stamp(), updatedAt: stamp() }); } catch (err) { e.target.disabled = false; return failed(err); } }
      } else if (existing) Object.assign(existing, rep, { updatedAt: stamp() });
      else dailyReports.unshift({ id: ++uid, companyId: 0, authorEmail: '', authorName: 'Zoltan', ...rep, createdAt: stamp(), updatedAt: stamp() });
      toast('Daily report saved'); renderDaily();
    };
  }

  // ---------- Applicants ----------
  // People who applied for a job. Hiring lives in the CRM (not a separate
  // system): the team tracks each applicant's stage here and sends the
  // decision email from the applicant's record, from their own mailbox,
  // through the same notify path as every other CRM email.
  const APPLICANT_STAGES = ['Applied', 'Interview', 'References', 'Decision sent', 'Hired', 'Not moving forward'];
  let applicants = [], applicantsLoaded = false, apQuery = '';
  async function loadApplicants() {
    if (!LIVE) {
      applicants = [
        { id: 1, name: 'Jordan Ellis (sample)', email: 'jordan@example.com', phone: '(555) 010-4001', role: 'Sales Trainee', stage: 'Interview', notes: 'Met at a job fair.', decision_emailed_at: null, created_at: stamp() },
        { id: 2, name: 'Casey Nguyen (sample)', email: '', phone: '(555) 010-4002', role: 'Installer', stage: 'Applied', notes: '', decision_emailed_at: null, created_at: stamp() },
      ];
      applicantsLoaded = true; return;
    }
    const { data, error } = await sb.from('applicants').select('*').order('created_at', { ascending: false });
    if (error) { toast('Could not load applicants'); return; }
    applicants = data || []; applicantsLoaded = true;
  }
  function applicantRowsHtml() {
    const q = apQuery.trim().toLowerCase();
    const list = applicants.filter(a => !q || [a.name, a.email, a.phone, a.role, a.stage].join(' ').toLowerCase().includes(q));
    return list.map(a => `<li class="row" data-ap="${a.id}"><div class="row-main"><div class="row-title">${esc(a.name || 'Unnamed applicant')}</div><div class="row-sub">${esc(a.role || '')}${a.email ? ` · ${esc(a.email)}` : ''}${a.decision_emailed_at ? ` · decision emailed ${fmtWhen(a.decision_emailed_at)}` : ''}</div></div><div class="row-meta"><span class="pill">${esc(a.stage || 'Applied')}</span></div></li>`).join('') || `<li class="empty">${q ? 'No applicants match your search.' : 'No applicants yet. Add the first one with the button above.'}</li>`;
  }
  function wireApplicantRows() { document.querySelectorAll('#apList [data-ap]').forEach(li => li.onclick = () => openApplicant(+li.dataset.ap)); }
  function renderApplicants() {
    const v = $('#view');
    if (!applicantsLoaded) { v.innerHTML = '<p class="empty">Loading applicants...</p>'; loadApplicants().then(() => { if (view === 'applicants') renderApplicants(); }); return; }
    v.innerHTML = `<div class="toolbar"><p>${applicants.length} applicant${applicants.length === 1 ? '' : 's'}</p><div class="toolbar-actions"><button class="secondary" id="newApplicant">+ New applicant</button></div></div>
      <div class="field full" style="margin-bottom:12px"><label for="apSearch">Search applicants</label><input id="apSearch" type="search" placeholder="Name, email, role or stage" value="${esc(apQuery)}"></div>
      <div class="panel"><ul class="list" id="apList">${applicantRowsHtml()}</ul></div>`;
    $('#newApplicant').onclick = () => openApplicant(null);
    $('#apSearch').oninput = e => { apQuery = e.target.value; $('#apList').innerHTML = applicantRowsHtml(); wireApplicantRows(); };
    wireApplicantRows();
  }
  function openApplicant(id) {
    const isNew = id == null;
    const a = isNew ? { name: '', email: '', phone: '', role: '', stage: 'Applied', notes: '', decision_emailed_at: null } : applicants.find(z => z.id === id);
    if (!a) return;
    openDrawer(isNew ? 'New applicant' : (a.name || 'Applicant'), `
      ${connectBox()}
      <form id="applicantForm" class="fields">
        <div class="field"><label for="ap-name">Name</label><input id="ap-name" name="name" value="${esc(a.name)}"></div>
        <div class="field"><label for="ap-role">Role applied for</label><input id="ap-role" name="role" value="${esc(a.role)}" placeholder="Sales Trainee"></div>
        <div class="field"><label for="ap-email">Email</label><input id="ap-email" name="email" type="email" value="${esc(a.email)}"></div>
        <div class="field"><label for="ap-phone">Phone</label><input id="ap-phone" name="phone" type="tel" value="${esc(a.phone)}"></div>
        <div class="field full"><label for="ap-stage">Stage</label><select id="ap-stage" name="stage">${APPLICANT_STAGES.map(s => `<option value="${esc(s)}" ${s === a.stage ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
        <div class="field full"><label for="ap-notes">Notes</label><textarea id="ap-notes" name="notes">${esc(a.notes)}</textarea></div>
      </form>
      ${a.decision_emailed_at ? `<p class="draft-meta">Decision email sent ${fmtWhen(a.decision_emailed_at)}.</p>` : ''}
      ${!isNew && a.email ? attachBox('ap') : ''}
      <div class="actions"><button class="primary" id="apSave">${isNew ? 'Add applicant' : 'Save changes'}</button>${!isNew && a.email ? '<button class="secondary" id="apSendDecision">Send decision email</button>' : ''}</div>
      ${!isNew && !a.email ? '<p class="draft-meta">Add an email address to send the decision email.</p>' : ''}
    `);
    $('#applicantForm').addEventListener('submit', e => e.preventDefault());
    $('#apSave').onclick = async e => {
      const f = new FormData($('#applicantForm'));
      const v = { name: String(f.get('name')).trim(), email: String(f.get('email')).trim(), phone: String(f.get('phone')).trim(), role: String(f.get('role')).trim(), stage: String(f.get('stage')), notes: String(f.get('notes')).trim() };
      if (!v.name) { $('#ap-name').focus(); toast('Add the applicant\u2019s name'); return; }
      if (LIVE) {
        e.target.disabled = true;
        if (isNew) { try { const [newId] = await insertRows('applicants', [v]); a.id = newId; } catch (err) { e.target.disabled = false; return failed(err); } }
        else { const { error } = await sb.from('applicants').update(v).eq('id', a.id); if (error) { e.target.disabled = false; return failed(error); } }
      } else if (isNew) a.id = ++uid;
      Object.assign(a, v);
      if (isNew) applicants.unshift(a);
      toast(isNew ? 'Applicant added' : 'Saved'); closeDrawer(); renderApplicants();
    };
    const sendBtn = $('#apSendDecision');
    if (sendBtn) {
      wireConnect(() => sendBtn.click());
      wireAttach('ap');
      sendBtn.onclick = async () => {
        const atts = await collectAttachments('ap'); if (atts === false) return;
        const first = firstName(a) || 'there';
        const role = (a.role || '').trim() || 'sales';
        const body = `Hello ${first},\nThank you for applying for the ${role} position and for the time you took to speak with us.\nWe have decided to move forward in another direction for this role. This was not an easy decision, and we will keep your information on file should a suitable opening come up.\nWe wish you every success in your search.\nBest regards`;
        const n = await sendEmail(sendBtn, null, null, { company_id: companyId, to: a.email, cc: '', subject: 'Thank you for applying', text: `${body}\n\n${sigText()}`, html: `${bodyHtml(body)}<br>${sigHtml()}`, ...(atts ? { attachments: atts } : {}) });
        if (!n) return;
        a.stage = 'Decision sent'; a.decision_emailed_at = stamp();
        if (LIVE) { const { error } = await sb.from('applicants').update({ stage: a.stage, decision_emailed_at: a.decision_emailed_at }).eq('id', a.id); if (error) failed(error); }
        toast(`Decision email sent to ${a.name || a.email}`); closeDrawer(); renderApplicants();
      };
    }
  }

  // ---------- Form PDFs ----------
  // A branded, printable copy of one submission: the team member's browser
  // print dialog saves it as a PDF for printing, emailing, or filing.
  const qa = (q, a) => a ? `<div class="qa"><div class="q">${esc(q)}</div><div>${esc(a)}</div></div>` : '';
  const qaList = (q, items) => items && items.length ? `<div class="qa"><div class="q">${esc(q)}</div><div>${items.map(x => esc(x)).join('<br>')}</div></div>` : '';
  function alertPdfHtml(s) {
    const sits = (s.situations || []).map(x => x.label + (x.hours ? ` (${x.hours})` : ''));
    if (s.other_situation) sits.push('Other: ' + s.other_situation);
    const chain = [`First: ${s.first_name || ''}${s.first_phone ? ' · ' + fmtPhone(s.first_phone) : ''}${s.first_email ? ' · ' + s.first_email : ''}`];
    if (s.second_name) chain.push(`Second: ${s.second_name}${s.second_phone ? ' · ' + fmtPhone(s.second_phone) : ''}${s.second_email ? ' · ' + s.second_email : ''}`);
    if (s.escalation_minutes) chain.push(`If no response, escalate after ${s.escalation_minutes} minutes`);
    chain.push('Send alerts by: ' + (s.send_via || ''));
    return `<h2>Property</h2>` + qa('Property', s.property_name) + qa('Address', s.property_address)
      + `<h2>Contact</h2>` + qa('Name', (s.contact_name || '') + (s.contact_title ? ' · ' + s.contact_title : '')) + qa('Phone', s.contact_phone ? fmtPhone(s.contact_phone) : '') + qa('Email', s.contact_email)
      + `<h2>Situations to alert for</h2>` + qaList('Situations', sits)
      + `<h2>Where it applies</h2>` + qa('Applies to', s.areas_scope === 'listed' ? (s.areas_detail || 'Listed areas') : 'All cameras')
      + `<h2>Who receives the alerts</h2>` + qaList('Alert chain', chain)
      + `<h2>Morning report</h2>` + qa('Morning report', s.morning_report ? 'Yes' + (s.report_email ? ', to ' + s.report_email : '') : 'No')
      + (s.anything_else ? `<h2>Anything else</h2>` + qa('Note', s.anything_else) : '');
  }
  function startUpPdfHtml(s) {
    const yn = x => x === 'yes' ? 'Yes' : x === 'no' ? 'No' : x === 'not_sure' ? 'Not sure' : (x || '');
    const guards = s.guards === '24_7' ? '24 hours a day' : s.guards === 'some_hours' ? 'Certain hours' : s.guards === 'none' ? 'None' : (s.guards || '');
    return `<h2>1. Your property</h2>`
      + qa('Property', s.property_name) + qa('Address', s.property_address) + qa('Type of property', s.property_type) + qa('Managed by', s.manager_company)
      + qa('Contact', (s.contact_name || '') + (s.contact_title ? ' · ' + s.contact_title : '')) + qa('Phone', s.contact_phone ? fmtPhone(s.contact_phone) : '') + qa('Email', s.contact_email) + qa('Hours the property is open', s.open_hours)
      + `<h2>2. Your cameras today</h2>`
      + qa('How many cameras', s.camera_count) + qa('Camera system or recorder', s.camera_system) + qa('All cameras working', yn(s.cameras_all_working)) + qa('Areas with no coverage', s.coverage_gaps) + qa('Footage ever missing, late, or unclear', yn(s.footage_missing))
      + `<h2>3. The site itself</h2>`
      + qa('Internet connection', s.internet_note) + qa('Battery backup (UPS)', yn(s.ups)) + qa('On-site person for the install team', (s.site_contact_name || '') + (s.site_contact_phone ? ' · ' + fmtPhone(s.site_contact_phone) : ''))
      + `<h2>4. Security today</h2>`
      + qa('Guards on site', guards) + qa('Guard company', s.guard_company) + qa('Who responds at night today', s.night_response) + qa('Incidents in a typical month', s.incidents_per_month) + qaList('Kinds of incidents', s.incident_types || []) + qa('Areas that worry them most', s.worry_areas)
      + `<h2>5. What they would like</h2>`
      + qa('What they want different', s.want_different) + qa('Anything else', s.anything_else);
  }
  function printFormPdf(formTitle, s, sectionsHtml) {
    const w = window.open('', '_blank');
    if (!w) { toast('Allow pop-ups to download the PDF'); return; }
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(formTitle) + ' - ' + esc(s.property_name || '') + '</title><style>'
      + 'body { font-family: Helvetica, Arial, sans-serif; color:#2D2D2D; margin:36px; }'
      + 'header { text-align:center; } header img { width:300px; max-width:85%; } .tagline { color:#E88828; font-size:11px; font-weight:700; letter-spacing:2.5px; text-transform:uppercase; margin-top:8px; }'
      + '.rule { border:none; border-top:4px solid #E88828; margin:14px 0 18px; }'
      + 'h1 { font-size:22px; margin:4px 0 2px; } .meta { color:#6E6E6E; font-size:13px; margin:0 0 10px; line-height:1.5; }'
      + 'h2 { color:#E88828; font-size:16px; margin:22px 0 6px; }'
      + '.qa { margin:0 0 9px; font-size:14px; line-height:1.5; } .qa .q { color:#6E6E6E; font-size:11px; text-transform:uppercase; letter-spacing:.4px; }'
      + 'footer { background:#2D2D2D; color:#fff; margin-top:30px; padding:16px 12px 18px; font-size:11.5px; text-align:center; line-height:1.7; } footer .fname { font-size:13px; font-weight:700; } footer .ftag { color:#E88828; font-size:10px; font-weight:700; letter-spacing:2.5px; text-transform:uppercase; margin-top:4px; }'
      + '</style></head><body>'
      + '<header><img src="logo-master-web.png" alt="ForceVision"><div class="tagline">Constant Vigilance. Asset Protection.</div></header>'
      + '<hr class="rule"><h1>' + esc(formTitle) + '</h1>'
      + '<p class="meta">' + esc(s.property_name || '') + (s.property_address ? ' · ' + esc(s.property_address) : '') + '<br>Received ' + esc(fmtWhen(s.created_at)) + ' · Status: ' + esc(AF_STATUS[s.status] || 'New') + '</p>'
      + sectionsHtml
      + '<footer><div class="fname">ForceVision</div>2390 Prospect St, Burlington, ON L7R 2A8<br>289-288-3954 &nbsp;·&nbsp; support@forcevision.ca &nbsp;·&nbsp; forcevision.ca<div class="ftag">Constant Vigilance. Asset Protection.</div></footer>'
      + '<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 400); };</' + 'script></body></html>');
    w.document.close();
  }

  // The contact page lists every form this client has filled in, from both tables.
  async function fillContactForms(c) {
    const box = $('#cFormsList'); if (!box) return;
    if (!LIVE) { box.innerHTML = '<p class="empty">Forms appear here once you are signed in.</p>'; return; }
    if (!alertFormsLoaded) await loadAlertForms();
    if (!startUpFormsLoaded) await loadStartUpForms();
    if (!mallFormsLoaded) await loadMallForms();
    if (!$('#cFormsList')) return;
    const mine = [
      ...alertForms.filter(s => s.contact_id === c.id).map(s => ({ kind: 'Alert Setup Form', at: s.created_at, status: s.status, open: () => openAlertForm(s.id) })),
      ...startUpForms.filter(s => s.contact_id === c.id).map(s => ({ kind: 'Start-Up Form', at: s.created_at, status: s.status, open: () => openStartUpForm(s.id) })),
      ...mallForms.filter(s => s.contact_id === c.id).map(s => ({ kind: 'Mall Site Questionnaire', sub: `filled in by ${s.filled_by_name || ''}${s.filled_by_role ? ` (${s.filled_by_role})` : ''}`, at: s.created_at, status: s.status, open: () => openMallForm(s.id) }))
    ].sort((a, b) => String(b.at).localeCompare(String(a.at)));
    box.innerHTML = mine.length ? `<ul class="list">${mine.map((m, i) => `<li class="row" data-cf="${i}"><div class="row-main"><div class="row-title">${esc(m.kind)}</div><div class="row-sub">${m.sub ? esc(m.sub) + " · " : ""}${fmtWhen(m.at)}</div></div><div class="row-meta"><span class="pill">${AF_STATUS[m.status] || 'New'}</span></div></li>`).join('')}</ul>` : '<p class="empty">No forms filled in yet. Send this client a form link below.</p>';
    box.querySelectorAll('[data-cf]').forEach(li => li.onclick = () => mine[+li.dataset.cf].open());
    const ml = $('#cMallLink');
    if (ml) { const pkg = mallPackages.find(p => p.contact_id === c.id);
      if (pkg && pkg.link) { ml.innerHTML = `<h3>Mall Site Questionnaire</h3><p class="draft-meta">This client's private questionnaire link. Send it to the client; they can forward it to their security team. Answers land back on this record.</p><div class="field full"><input readonly value="${esc(pkg.link)}" id="cMallLinkText"></div><div class="actions"><button type="button" class="secondary" id="cMallCopy">Copy the questionnaire link</button></div>`;
        const cb = $('#cMallCopy'); if (cb) cb.onclick = () => { const t = $('#cMallLinkText'); t.select(); navigator.clipboard && navigator.clipboard.writeText(t.value); toast('Questionnaire link copied'); }; }
      else ml.innerHTML = ''; }
  }

  const nameOf = email => teamNames[(email || '').toLowerCase()] || email;
  const stampLine = r => (r.createdAt || r.updatedBy) ? `<p class="draft-meta">${r.createdAt ? `Created ${fmtWhen(r.createdAt)}` : ''}${r.createdAt && r.updatedBy ? ' · ' : ''}${r.updatedBy ? `Last updated by ${esc(nameOf(r.updatedBy))}, ${fmtWhen(r.updatedAt)} (${ago(r.updatedAt)})` : ''}</p>` : '';
  const emailNote = n => `<details><summary>${esc(n.text)}</summary><div class="email-meta">From ${esc(n.from || '')} · To ${esc((n.to || []).join(', '))}${n.cc && n.cc.length ? ` · Cc ${esc(n.cc.join(', '))}` : ''}${n.bcc && n.bcc.length ? ` · Bcc ${esc(n.bcc.join(', '))}` : ''}${typeof n.saved_to_sent === 'boolean' ? ` · Sent folder: ${n.saved_to_sent ? 'saved' : 'not saved'}` : ''}</div><div class="email-body">${esc(n.body || '')}</div></details>`;
  const noteList = list => `<ul class="notes">${list.map((n, i) => ({ ...n, i })).sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.i - a.i).map(n => `<li${n.kind === 'email' ? ' class="note-email"' : ''}><div class="when">${fmtWhen(n.at)}${n.by ? ` · ${esc(n.by)}` : ''}</div>${n.kind === 'email' ? emailNote(n) : esc(n.text)}${n.rec && LIVE ? ` <button class="secondary rec-play" data-rec="${esc(n.rec)}">Play recording</button>` : ''}</li>`).join('') || '<li class="when">No notes yet.</li>'}</ul>`;
  // Every change to these fields is written to the activity notes with the time and who made it.
  function logChanges(x, v) {
    const money0 = n => money(+n || 0);
    if (v.stage !== x.stage) note(x, `Stage: ${x.stage} → ${v.stage}`);
    if (v.owner !== x.owner) note(x, `Assigned to ${v.owner}${x.owner ? ` (was ${x.owner})` : ''}`);
    if ((v.followUp || '') !== (x.followUp || '')) note(x, `Follow-up date: ${v.followUp ? fmtDate(v.followUp) : 'none'}${x.followUp ? ` (was ${fmtDate(x.followUp)})` : ''}`);
    if ((+v.value || 0) !== (+x.value || 0)) note(x, `Value: ${money0(v.value)} (was ${money0(x.value)})`);
    if ((v.nextAction || '') !== (x.nextAction || '')) note(x, `Next action: ${v.nextAction || 'none'}`);
  }
  // ---------- Drawer: deal ----------
  function openDrawer(title, html, ctx = {}) { $('#drawerTitle').textContent = title; const b = $('#drawerBody'); b.innerHTML = html; b.dataset.ctxDeal = ctx.deal || ''; b.dataset.ctxContact = ctx.contact || ''; $('#drawer').hidden = false; }
  function closeDrawer() { $('#drawer').hidden = true; }

  function openDeal(id) {
    const isNew = id == null;
    const x = isNew ? { id: null, owner: who !== 'all' ? who : TEAM[0], contactId: contacts[0] ? contacts[0].id : null, title: '', site: '', needs: '', value: 0, stage: 'New lead', nextAction: '', followUp: d(1), proposal: '', notes: [] } : deals.find(z => z.id === id);
    const c = contactOf(x);
    const idx = STAGES.indexOf(x.stage);
    openDrawer(isNew ? 'New deal' : c.company, `
      ${!isNew && x.archived ? '<p class="arch-note">This deal is archived. It is hidden from Today, Pipeline and the Sales Assistant.</p>' : ''}
      ${isNew ? '' : (() => { if (!STAGE_DAYS[x.stage] || x.archived) return ''; const a = stageAge(x); const late = a.idle >= a.limit; return `<p class="stage-age${late ? ' late' : ''}">In ${esc(x.stage)} for ${a.inStage} day${a.inStage === 1 ? '' : 's'} · ${late ? `no update in ${a.idle} day${a.idle === 1 ? '' : 's'}, ${esc(x.owner || 'the owner')} gets an email reminder` : `reminder after ${a.limit} days with no update`}</p>`; })()}
      ${isNew ? '' : `<div class="stage-bar">${STAGES.map((s, i) => `<button data-stage="${s}" class="${s === x.stage ? 'current' : i < idx && idx < 5 ? 'done' : ''} ${s === 'Won' ? 'won' : s === 'Lost' ? 'lost' : ''}">${s}</button>`).join('')}</div>`}
      ${isNew ? '' : stampLine(x)}${contactNo(c.id) ? '<p class="muted">Contact no. ' + contactNo(c.id) + (c.name ? ' · ' + esc(c.name) : '') + '</p>' : ''}
      <form id="dealForm" class="fields">
        <div class="field full"><label for="f-title">Deal name</label><input id="f-title" name="title" required value="${esc(x.title)}"></div>
        <div class="field full"><label for="f-contact">Customer</label><select id="f-contact" name="contactId">${contacts.map(k => `<option value="${k.id}" ${k.id === x.contactId ? 'selected' : ''}>${esc(k.company)} — ${esc(k.name)}</option>`).join('')}</select></div>
        <div class="field full"><label for="f-site">Site address</label><input id="f-site" name="site" value="${esc(x.site)}"></div>
        <div class="field full"><label for="f-needs">Security requirements</label><textarea id="f-needs" name="needs">${esc(x.needs)}</textarea></div>
        <div class="field"><label for="f-owner">Assigned to</label><select id="f-owner" name="owner">${TEAM.map(t => `<option ${t === x.owner ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label for="f-value">Estimated value (CAD)</label><input id="f-value" name="value" type="number" min="0" step="100" value="${x.value}"></div>
        <div class="field"><label for="f-stage">Stage</label><select id="f-stage" name="stage">${STAGES.map(s => `<option ${s === x.stage ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        <div class="field"><label for="f-next">Next action</label><input id="f-next" name="nextAction" value="${esc(x.nextAction)}"></div>
        <div class="field"><label for="f-follow">Follow-up date</label><input id="f-follow" name="followUp" type="date" value="${esc(x.followUp)}"></div>
        <div class="field full"><label for="f-proposal">Proposal link</label><input id="f-proposal" name="proposal" type="url" placeholder="https://" value="${esc(x.proposal)}"></div>
      </form>
      <div class="actions"><button class="primary" id="saveDeal">${isNew ? 'Create deal' : 'Save changes'}</button>${isNew ? '' : '<button class="secondary" id="doneDeal">Follow-up done</button>' + (OPEN.includes(x.stage) ? `<button class="secondary" data-draft="${x.id}">Draft follow-up</button>` : '') + `<button class="secondary" id="archDeal">${x.archived ? 'Restore' : 'Archive'}</button>`}</div>
      ${isNew || x.stage !== 'Won' ? '' : invoiceSection(x, true)}
      ${isNew ? '' : `
        <h3>Contact</h3>
        <div class="static">${esc(c.name)} · ${esc(c.title)}<br>${[c.phone ? `<span class="num">${esc(fmtPhone(c.phone))}</span>` : '', c.mobile ? `<span class="num">${esc(fmtPhone(c.mobile))}</span> (mobile)` : '', esc(c.email)].filter(Boolean).join(' · ')}</div>
        <div class="actions reach">${reachButtons(c)}<button class="secondary" id="logCallBtn">Log call</button><button class="secondary" id="logEmailBtn">Log email</button></div>
        <div id="logCallBox" class="log-call" hidden>
          <div class="field full"><label for="callNote">How did the call go?</label><textarea id="callNote" placeholder="e.g. Spoke with Jeff, install booked for Friday"></textarea></div>
          <div class="field"><label for="callFollow">Next follow-up</label><input id="callFollow" type="date" value="${d(3)}"></div>
          <label class="inline-check"><input type="checkbox" id="callTask"> Also make it a task for ${esc(x.owner || 'the assigned person')} (9:00 AM, with an email reminder)</label>
          <div class="actions"><button class="primary" id="saveCall">Save call note</button></div>
        </div>
        ${logEmailBox('d')}
        ${composeBox(c)}
        <h3>Tasks and meetings</h3>
        <ul class="list act-list">${actsOf(x.id).map(a => actRow(a, false)).join('') || '<li class="empty">No tasks or meetings yet.</li>'}</ul>
        <div class="actions"><button class="secondary" id="addTask">+ Task</button><button class="secondary" id="addMeeting">+ Meeting</button><button class="secondary" id="logMeeting">Log past meeting</button></div>
        ${x.stage === 'Won' ? '' : invoiceSection(x, false)}
        <h3>Activity notes</h3>
        ${noteList(x.notes)}
        <div class="note-add"><input id="noteText" placeholder="Add a note" aria-label="Add a note"><button class="secondary" id="addNote">Add</button></div>`}
    `, isNew ? {} : { deal: x.id, contact: x.contactId });
    const read = () => { const f = new FormData($('#dealForm')); return { title: f.get('title').trim(), owner: f.get('owner'), contactId: +f.get('contactId') || null, site: f.get('site'), needs: f.get('needs'), value: +f.get('value') || 0, stage: f.get('stage'), nextAction: f.get('nextAction'), followUp: f.get('followUp'), proposal: f.get('proposal') }; };
    $('#saveDeal').onclick = async e => {
      const v = read();
      if (!v.title) { $('#f-title').focus(); toast('Add a deal name'); return; }
      if (isNew) {
        const nd = { notes: [], ...v, createdAt: stamp() }; note(nd, `Deal created, assigned to ${v.owner}`);
        if (LIVE) { e.target.disabled = true; try { [nd.id] = await insertRows('deals', [dealToDb(nd)]); } catch (err) { e.target.disabled = false; return failed(err); } } else nd.id = ++uid;
        deals.push(nd); toast('Deal created');
        if (LIVE && nd.owner !== me) notify({ action: 'assigned', deal_id: nd.id }).then(r => r && r.sent && toast(`Deal created · ${nd.owner} was emailed`));
      } else {
        const reassigned = v.owner !== x.owner;
        logChanges(x, v); Object.assign(x, v); toast('Saved');
        saveDeal(x).then(() => { if (LIVE && reassigned && x.owner !== me) notify({ action: 'assigned', deal_id: x.id }).then(r => r && r.sent && toast(`Saved · ${x.owner} was emailed`)); });
      }
      closeDrawer(); render();
    };
    if (!isNew) {
      document.querySelectorAll('.stage-bar button').forEach(b => b.onclick = () => { if (b.dataset.stage === x.stage) return; note(x, `Stage: ${x.stage} → ${b.dataset.stage}`); x.stage = b.dataset.stage; saveDeal(x); toast(`Moved to ${x.stage}`); render(); openDeal(x.id); });
      $('#doneDeal').onclick = () => completeFollowUp(x, true);
      const add = () => { const t = $('#noteText').value.trim(); if (!t) return; note(x, t); saveDeal(x); openDeal(x.id); };
      const showLog = () => { $('#logCallBox').hidden = false; $('#callNote').focus(); };
      $('#logCallBtn').onclick = showLog;
      document.querySelectorAll('#drawerBody a[data-call], #drawerBody a[data-cell]').forEach(l => l.addEventListener('click', () => setTimeout(showLog, 300)));
      $('#saveCall').onclick = async () => { const t = $('#callNote').value.trim(); note(x, `Call${c.name ? ` with ${c.name}` : ''}${t ? `: ${t}` : ''}`); if ($('#callFollow').value && $('#callFollow').value !== x.followUp) { note(x, `Follow-up date: ${fmtDate($('#callFollow').value)}`); x.followUp = $('#callFollow').value; } saveDeal(x);
        if ($('#callTask').checked && $('#callFollow').value) {
          const tk = { id: null, dealId: x.id, kind: 'task', title: x.nextAction && x.nextAction !== 'Set next step' ? x.nextAction : `Follow up with ${c.name || c.company || 'customer'}`, startsAt: new Date(`${$('#callFollow').value}T09:00`).toISOString(), endsAt: null, location: '', details: t, assignees: [x.owner || TEAM[0]], inviteCustomer: false, customerEmail: '', remind: 0, logged: false, done: false, status: 'scheduled', createdBy: me || '', createdAt: stamp() };
          if (LIVE) { try { [tk.id] = await insertRows('activities', [{ ...actToDb(tk), created_by: me || '' }]); } catch (err) { return failed(err); } } else tk.id = ++uid;
          acts.push(tk); note(x, `Task: ${tk.title}, due ${fmtWhen(tk.startsAt)}, assigned to ${tk.assignees[0]}`); saveDeal(x); notify({ action: 'invite', id: tk.id });
        }
        toast('Call logged'); render(); openDeal(x.id); };
      $('#logEmailBtn').onclick = () => { $('#dLogEmailBox').hidden = false; $('#d-emsubject').focus(); };
      $('#dSaveEmail').onclick = () => { const subject = $('#d-emsubject').value.trim(); if (!subject) { $('#d-emsubject').focus(); toast('Add the subject'); return; } const n = manualEmailNote($('#d-emdir').value, c, subject, $('#d-embody').value.trim()); x.notes.push(n); if (c && c.id) { c.log = c.log || []; c.log.push(n); saveContact(c); } saveDeal(x); toast('Email logged'); render(); openDeal(x.id); };
      $('#archDeal').onclick = () => { x.archived = !x.archived; note(x, x.archived ? 'Archived' : 'Restored from archive'); saveDeal(x); toast(x.archived ? 'Archived. Pipeline › Show archived to restore it.' : 'Restored'); closeDrawer(); render(); };
      $('#addNote').onclick = add;
      wireCompose(x, c, () => openDeal(x.id));
      $('#addTask').onclick = () => openActivity(x.id, 'task');
      $('#addMeeting').onclick = () => openActivity(x.id, 'meeting');
      $('#logMeeting').onclick = () => openActivity(x.id, 'meeting', null, true);
      $('#addInvoice').onclick = () => openInvoice(null, x.id);
      $('#noteText').onkeydown = e => { if (e.key === 'Enter') add(); };
    }
  }

  function completeFollowUp(x, fromDrawer) {
    note(x, `Done: ${x.nextAction}`);
    x.nextAction = 'Set next step';
    x.followUp = d(3);
    saveDeal(x);
    toast('Marked done · next check in 3 days');
    render();
    if (fromDrawer) openDeal(x.id);
  }

  // ---------- Tasks and meetings (activities) ----------
  // A task has a due time and a person; a meeting has a time, place and team attendees and sends calendar invites.
  // Emails (invites, reminders, assignment) are sent by the Supabase function "notify" from crm@forcevision.ca; the demo sends nothing.
  const REMIND = [[null, 'No reminder'], [0, 'At the start time'], [30, '30 minutes before'], [60, '1 hour before'], [1440, '1 day before']];
  const DURS = [[30, '30 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours'], [180, '3 hours'], [240, 'Half day']];
  const actFromDb = r => ({ id: r.id, dealId: r.deal_id, kind: r.kind, title: r.title, startsAt: r.starts_at, endsAt: r.ends_at, location: r.location || '', details: r.details || '', assignees: r.assignees || [], inviteCustomer: !!r.invite_customer, customerEmail: r.customer_email || '', remind: r.remind_minutes, logged: !!r.logged, done: !!r.done, status: r.status, createdBy: r.created_by || '', createdAt: r.created_at, inviteSentAt: r.invite_sent_at });
  const actToDb = a => ({ deal_id: a.dealId, kind: a.kind, title: a.title, starts_at: a.startsAt, ends_at: a.endsAt, location: a.location, details: a.details, assignees: a.assignees, invite_customer: a.inviteCustomer, customer_email: a.customerEmail, remind_minutes: a.remind, logged: a.logged, done: a.done, status: a.status, ...(companyId ? { company_id: companyId } : {}) });
  async function notify(body) {
    if (!LIVE) return null;
    try { const { data, error } = await sb.functions.invoke('notify', { body }); if (error) throw error; return data; }
    catch (err) { console.error(err); toast('Saved, but the email did not go out. Try again later.'); return null; }
  }

  // ---------- Email from the CRM ----------
  // Sent by the notify function from the signed-in person's own forcevision.ca mailbox (a copy goes to their Sent folder),
  // then saved in the deal notes and the contact's notes so the whole team sees it. The demo sends nothing.
  let mailboxOk = null, mySig = '', mySigHtml = '';
  const sigText = () => mySig || `${me || ''}\nForceVision`;
  const sigHtml = () => mySigHtml || esc(sigText()).replace(/\n/g, '<br>');
  // Signatures pasted from Outlook or webmail keep their logo, colours and links; anything that could run code is removed.
  const SAFE_TAGS = new Set('A B BR DIV FONT HR I IMG LI OL P SPAN STRONG EM U UL TABLE TBODY THEAD TR TD TH CENTER SMALL SUB SUP H1 H2 H3 H4'.split(' '));
  const SAFE_ATTR = new Set(['href', 'src', 'alt', 'width', 'height', 'style', 'color', 'size', 'face', 'align', 'valign', 'border', 'cellpadding', 'cellspacing', 'bgcolor', 'title', 'target']);
  // A logo pasted from Outlook is often embedded in the email, not linked, and is lost on paste. Use the hosted ForceVision signature logo instead.
  const SIG_LOGO = 'https://forcevision.ca/signature/logo-email-e88828.png?v=1';
  function cleanHtml(html) {
    const root = new DOMParser().parseFromString(`<div>${String(html).replace(/<!--[\s\S]*?-->/g, '')}</div>`, 'text/html').body.firstChild;
    const walk = el => [...el.children].forEach(ch => {
      if (/^(SCRIPT|STYLE|META|LINK|TITLE|HEAD|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|SVG)$/i.test(ch.tagName)) { ch.remove(); return; }
      walk(ch);
      if (!SAFE_TAGS.has(ch.tagName)) { ch.replaceWith(...ch.childNodes); return; }
      [...ch.attributes].forEach(a => { const n = a.name.toLowerCase(), v = a.value.trim();
        if (!SAFE_ATTR.has(n) || ((n === 'href' || n === 'src') && !/^(https?:|mailto:|tel:)/i.test(v)) || (n === 'style' && /expression|url\(|javascript/i.test(v))) ch.removeAttribute(a.name); });
    });
    walk(root);
    root.querySelectorAll('img').forEach(i => { if (!/^https?:/i.test(i.getAttribute('src') || '')) { i.setAttribute('src', SIG_LOGO); if (!i.getAttribute('alt')) i.setAttribute('alt', 'ForceVision'); if (!/max-width|width/i.test(i.getAttribute('style') || '') && !i.getAttribute('width')) i.setAttribute('width', '160'); } });
    return root.innerHTML.trim();
  }
  const bodyHtml = t => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.45">${esc(t).replace(/\n/g, '<br>')}</div>`;
  async function callFn(body) {
    const { data, error } = await sb.functions.invoke('notify', { body });
    if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch { /* keep message */ } throw new Error(m); }
    return data;
  }
  const connectBox = () => `<div id="mailConnect" class="log-call" hidden>
      <p class="import-note">One-time setup: enter the password for <b>${esc(myEmail)}</b>, the same one you use for webmail. It is stored encrypted and only used to send your emails from the CRM.</p>
      <div class="field full"><label for="mb-pass">Mailbox password</label><input id="mb-pass" type="password" autocomplete="current-password"></div>
      <div class="actions"><button class="primary" id="mbConnect">Connect my mailbox</button></div>
    </div>`;
  const firstName = c => String(c.name || '').trim().split(/\s+/)[0];
  // ---------- Email attachments ----------
  // Every email composer gets the same "Attach files" control. Files are read
  // in the browser and sent inline (base64) with the notify 'email' action;
  // the function turns them into real MIME attachments. State is keyed by the
  // control's prefix (m = compose box, dr = deal draft, ap = applicant), and
  // wiring a composer resets its list, so a reopened composer starts empty.
  const ATT_MAX_TOTAL = 10 * 1024 * 1024; // 10 MB across all attached files
  const attState = {};
  const attHuman = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
  const attachBox = p => `<div class="field full"><label for="${p}-attach">Attach files (optional, 10 MB total)</label><input type="file" id="${p}-attach" multiple><div id="${p}-attachList"></div></div>`;
  function wireAttach(p) {
    const inp = document.getElementById(`${p}-attach`); if (!inp) return;
    attState[p] = [];
    const draw = () => {
      const list = document.getElementById(`${p}-attachList`); if (!list) return;
      list.innerHTML = attState[p].map((f, i) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0"><span>${esc(f.name)} · ${attHuman(f.size)}</span><button type="button" class="secondary" data-att-rm="${i}">Remove</button></div>`).join('');
      list.querySelectorAll('[data-att-rm]').forEach(b => b.onclick = () => { attState[p].splice(+b.dataset.attRm, 1); draw(); });
    };
    inp.onchange = () => { attState[p] = attState[p].concat([...inp.files]); inp.value = ''; draw(); };
    draw();
  }
  const fileToB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('read failed')); r.readAsDataURL(f); });
  // Null when nothing is attached (the send payload stays exactly as before),
  // false after a toast when the files cannot go (the caller must not send),
  // else the attachments array for the notify 'email' action.
  async function collectAttachments(p) {
    const files = attState[p] || [];
    if (!files.length) return null;
    const total = files.reduce((s, f) => s + f.size, 0);
    if (total > ATT_MAX_TOTAL) { toast(`Those files add up to ${attHuman(total)}. The limit is 10 MB in total. Remove one and try again.`); return false; }
    const out = [];
    for (const f of files) {
      try { out.push({ filename: f.name, content_type: f.type || 'application/octet-stream', content_base64: await fileToB64(f) }); }
      catch { toast(`Could not read "${f.name}". Remove it and try again.`); return false; }
    }
    return out;
  }
  const composeBox = c => !c.email ? '' : `<div id="mailBox" class="log-call" hidden>
      ${connectBox()}
      <div id="mailForm" class="mail-form">
        <p class="draft-meta">${LIVE ? 'Pick who it sends from. The signature follows the sender. It is saved in the notes so the team can see it.' : 'Demo: nothing is really sent. The email is only added to the notes.'}</p>
        <div class="field full"><label for="m-from">From</label><select id="m-from">${[{ name: me || 'Me', email: myEmail || '' }, { name: 'Ethan Blake', email: 'ethan.blake@forcevision.ca' }, { name: 'Support', email: 'support@forcevision.ca' }].filter((o, i, a) => o.email && a.findIndex(t => t.email.toLowerCase() === o.email.toLowerCase()) === i).map(o => `<option value="${esc(o.email)}">${esc(o.name)} &lt;${esc(o.email)}&gt;</option>`).join('')}</select></div>
        <div class="field full"><label for="m-to">To</label><input id="m-to" value="${esc(c.email)}"></div>
        <div class="field full"><label for="m-cc">Cc (optional)</label><input id="m-cc" placeholder="Separate addresses with commas"></div>
        <div class="field full"><label for="m-subject">Subject</label><input id="m-subject"></div>
        <div class="field full"><label for="m-body">Message</label><textarea id="m-body" style="min-height:200px">${esc(`${firstName(c) ? `Hi ${firstName(c)},` : 'Hello,'}\n\n`)}</textarea></div>
        <div class="field full"><label class="inline-check"><input type="checkbox" id="m-usesig" checked> Add the sender's signature</label><div class="sig-preview" id="sigPreview">${sigHtml()}</div></div>
        <div class="field full"><label class="inline-check"><input type="checkbox" id="m-track"> Track opens</label></div>
        ${attachBox('m')}
        <div class="actions"><button class="primary" id="mSend">Send email</button><a class="secondary btn-link" id="mApp" href="#">Use my email app instead (not tracked)</a><button class="secondary" id="mSigBtn">My signature</button></div>
        <div id="sigBox" class="log-call" hidden>
          <div class="field full"><label id="sig-label">My signature</label><div id="sig-rich" class="sig-edit" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="sig-label">${sigHtml()}</div></div>
          <p class="import-note">To keep your logo and colours, copy your signature from an email in Outlook or webmail and paste it here. It is added to the end of every email you send from the CRM. Only you can change yours.</p>
          <div class="actions"><button class="primary" id="sigSave">Save signature</button></div>
        </div>
      </div>
    </div>`;
  function wireConnect(after) {
    const btn = $('#mbConnect'); if (!btn) return;
    btn.onclick = async () => {
      const pw = $('#mb-pass').value; if (!pw) { $('#mb-pass').focus(); return; }
      btn.disabled = true; btn.textContent = 'Checking…';
      try { const r = await callFn({ action: 'mailbox', password: pw }); if (!r.connected) { toast(r.error || 'That password did not work'); return; }
        mailboxOk = true; $('#mb-pass').value = ''; $('#mailConnect').hidden = true; toast('Mailbox connected'); after && after(); }
      catch (err) { toast(err.message); }
      finally { btn.disabled = false; btn.textContent = 'Connect my mailbox'; }
    };
    $('#mb-pass').onkeydown = e => { if (e.key === 'Enter') btn.click(); };
  }
  // ---------- Review before send (Dec 9, 2026) ----------
  // Zoltan's rule: nothing in the CRM sends with one press. Every email
  // that goes out through sendEmail first opens this review: who it goes
  // to, who it goes from, the subject, any attachment names, and the body
  // rendered as the recipient will see it. Only "Send it" sends. "Back",
  // a click on the backdrop, and Escape all count as Back: nothing is
  // sent and nothing is logged. While a review is open, further send
  // presses are ignored, so nothing can stack up or send twice.
  let reviewOpen = false;
  // The From picker (Zoltan, Dec 9, 2026): in the review window the sender
  // can pick which mailbox the email leaves from, Outlook-style, and can
  // add people to To and Cc and fix the subject. The server enforces who
  // may send as whom (yourself or support@ for anyone; another person
  // only for Zoltan) and refuses a mailbox whose key is not stored.
  const FROM_CHOICES = [
    { name: 'Ethan Blake', email: 'ethan.blake@forcevision.ca' },
    { name: 'Support', email: 'support@forcevision.ca' },
    { name: 'Asad Kamal', email: 'asad.kamal@forcevision.ca' },
    { name: 'Zoltan Vitai', email: 'zoltan@forcevision.ca' }
  ];
  const ZOLTAN_EMAIL = 'zoltan@forcevision.ca'; const ETHAN_EMAIL = 'ethan.blake@forcevision.ca'; const SUPPORT_EMAIL = 'support@forcevision.ca';
  // Ethan's canonical signature (same words as the proposal send uses), so a
  // client email sent as Ethan carries Ethan's signature, never the signed-in
  // user's. swapSigForSender trades the signatures in the body to match the
  // chosen From before the review and again after it.
  const FV_ETHAN_SIG_TEXT = 'Ethan Blake\nExecutive Assistant to the Owner | ForceVision\n2390 Prospect St, Burlington, ON L7R 2A8\nT: (289) 288-3954 | E: ethan.blake@forcevision.ca\nwww.forcevision.ca\nConstant Vigilance. Asset Protection.';
  const FV_ETHAN_SIG_HTML = `<div style="font-family: 'Times New Roman', Times, serif; font-size: 10pt; color: #000000; line-height: 1.2"><img style="max-width: 160px; height: auto; display: block; margin: 2px 0" src="https://forcevision-box-2.tail5f6771.ts.net:8443/fv-open/logo-email-e88828.png" alt="ForceVision" />
<div style="border-top: 2px solid #E88828; margin: 3px 0 0; font-size: 2px; line-height: 2px;">&nbsp;</div>
<strong style="font-size: 12pt">Ethan Blake</strong><br /><span style="color: #E88828"><strong>EXECUTIVE ASSISTANT TO THE OWNER | FORCEVISION</strong></span>
<div style="margin-top: 2px"><span style="color: #E88828">•</span> 2390 Prospect St. Burlington On. L7R 2A8<br /><span style="color: #E88828">•</span> T: (289) 288-3954 | E: ethan.blake@forcevision.ca<br /><span style="color: #E88828">•</span> <span style="color: #E88828">www.forcevision.ca</span></div>
<div style="color: #808080; margin-top: 2px"><em>Constant Vigilance. Asset Protection.</em></div>
<div style="margin-top: 2px"><a href="https://forcevision.ca" style="text-decoration: none"><strong style="color: #C00000">24/7 AI Monitoring</strong> <span style="color: #333333; font-size: 9pt">by ForceVision</span></a></div>
<div style="border-top: 1px dashed #808080; margin: 4px 0; font-size: 0; line-height: 0"></div>
<span style="font-size: 8pt; color: #808080"><strong>CONFIDENTIALITY &amp; SECURITY NOTICE:</strong> This email and any attachments are intended solely for the named recipient(s) and may contain confidential, proprietary, personal, or security-sensitive information. Unauthorized access, use, copying, or disclosure is prohibited. If you received this email in error, please notify the sender immediately and delete the message and attachments without retaining or distributing copies.</span></div>`;
  const swapSigForSender = (m, fromEmail) => {
    const fe = String(fromEmail || '').toLowerCase();
    let text = m.text, html = m.html;
    if (fe === ETHAN_EMAIL) {
      if (text && sigText() && text.includes(sigText())) text = text.replace(sigText(), FV_ETHAN_SIG_TEXT);
      if (html && sigHtml() && html.includes(sigHtml())) html = html.replace(sigHtml(), FV_ETHAN_SIG_HTML);
    } else if (fe && fe === (myEmail || '').toLowerCase()) {
      if (text && text.includes(FV_ETHAN_SIG_TEXT)) text = text.replace(FV_ETHAN_SIG_TEXT, sigText());
      if (html && html.includes(FV_ETHAN_SIG_HTML)) html = html.replace(FV_ETHAN_SIG_HTML, sigHtml());
    }
    return { ...m, text, html };
  }; const uniqEmails = list => [...new Set(list.map(e => e.trim().toLowerCase()).filter(Boolean))]; function clientRecipients(from, toIn, ccIn = []) { const sender = from.toLowerCase(); const to = uniqEmails(toIn); const required = [ETHAN_EMAIL, SUPPORT_EMAIL, ...(sender === ETHAN_EMAIL ? [ZOLTAN_EMAIL] : [])]; const cc = uniqEmails([...ccIn, ...required]).filter(e => e !== sender && !to.includes(e)); const bcc = sender === ZOLTAN_EMAIL && !to.includes(sender) && !cc.includes(sender) ? [sender] : []; return { to, cc, bcc }; } function reviewEmail(m, c) {
    if (reviewOpen) return Promise.resolve(false);
    reviewOpen = true;
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.setAttribute('style', 'position:fixed;inset:0;z-index:1000;background:rgba(15,28,43,.45);display:flex;align-items:center;justify-content:center;padding:16px');
      const editable = (m.action || 'email') === 'email';
      const toLine = c && c.name ? `${esc(c.name)} &lt;${esc(m.to)}&gt;` : esc(m.to);
      const fromLine = LIVE ? esc(m.fromLabel || myEmail || 'your ForceVision mailbox') : 'Demo only: nothing is really sent';
      const ccLine = m.cc && String(m.cc).trim() ? `<p style="margin:0 0 6px;font-size:14px"><b>Cc:</b> ${esc(m.cc)}</p>` : '';
      const atts = (m.attachments || []).filter(a => a && a.filename);
      const attLine = atts.length ? `<p style="margin:0 0 6px;font-size:14px"><b>Attached:</b> ${atts.map(a => esc(a.filename)).join(', ')}</p>` : '';
      const body = m.displayHtml ? m.displayHtml : (m.html ? m.html : bodyHtml(m.displayText || m.text || ''));
      const myOpt = { name: me || 'You', email: myEmail || '' };
      const choices = [myOpt, ...FROM_CHOICES.filter(f => f.email.toLowerCase() !== (myEmail || '').toLowerCase())];
      const fromField = editable ? `<p style="margin:0 0 6px;font-size:14px"><b>From:</b> <select data-rv="from" style="font-size:14px;max-width:100%">${choices.map(f => `<option value="${esc(f.email)}" ${f.email.toLowerCase() === String(m.from_email || myOpt.email).toLowerCase() ? 'selected' : ''}>${esc(f.name)} &lt;${esc(f.email)}&gt;</option>`).join('')}</select></p><p style="margin:0 0 8px;font-size:12.5px;color:#666;line-height:1.4">Anyone on the team can send as themselves or as support@. Sending as another person is Zoltan's call. The body and signature stay as written below, so check they match the From you pick.</p>` : `<p style="margin:0 0 6px;font-size:14px"><b>From:</b> ${fromLine}</p>`;
      const toField = editable ? `<p style="margin:0 0 6px;font-size:14px"><b>To:</b> <input data-rv="to" type="text" style="font-size:14px;width:72%" value="${esc(m.to)}"></p>` : `<p style="margin:0 0 6px;font-size:14px"><b>To:</b> ${toLine}</p>`;
      const ccField = editable ? `<p style="margin:0 0 6px;font-size:14px"><b>Cc:</b> <input data-rv="cc" type="text" style="font-size:14px;width:72%" value="${esc(m.cc || '')}"></p>` : ccLine;
      const subjField = editable ? `<p style="margin:0 0 6px;font-size:14px"><b>Subject:</b> <input data-rv="subject" type="text" style="font-size:14px;width:72%" value="${esc(m.subject || '')}"></p>` : `<p style="margin:0 0 6px;font-size:14px"><b>Subject:</b> ${esc(m.subject || '')}</p>`;
      wrap.innerHTML = `<div style="background:#fff;border-radius:12px;max-width:640px;width:100%;max-height:88vh;overflow:auto;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.25)"><p style="margin:0 0 12px;font-size:15px;font-weight:600;line-height:1.45">Review before it goes. Nothing is sent until you press Send it.</p>${toField}${fromField}${subjField}${ccField}${m.clientEmail ? '<p style="margin:0 0 6px;font-size:14px"><b>Bcc:</b> <input data-rv="bcc" type="text" value="' + esc(m.bcc || '') + '" readonly style="width:calc(100% - 80px);padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:14px;background:#f8fafc"></p>' : ''}${attLine}<div data-rv="bodybox" style="border:1px solid #dfe3e6;border-radius:8px;padding:12px;margin:10px 0 14px;overflow:auto">${body}</div><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="secondary" data-rv="back">Back</button><button type="button" class="primary" data-rv="send">Send it</button></div></div>`;
      const done = val => { reviewOpen = false; document.removeEventListener('keydown', onKey); wrap.remove(); resolve(val); };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      wrap.addEventListener('click', e => { if (e.target === wrap) done(false); });
      const fromSel = wrap.querySelector('[data-rv="from"]');
      if (fromSel) {
        const box = wrap.querySelector('[data-rv="bodybox"]');
        fromSel.onchange = () => { if (m.clientEmail) { const ccEl = wrap.querySelector('[data-rv="cc"]'); const toEl = wrap.querySelector('[data-rv="to"]'); const bccEl = wrap.querySelector('[data-rv="bcc"]'); const extras = String(ccEl ? ccEl.value : (m.cc || '')).split(',').map(s => s.trim()).filter(a => a && ![ETHAN_EMAIL, SUPPORT_EMAIL, ZOLTAN_EMAIL].includes(a.toLowerCase())); const recip = clientRecipients(fromSel.value, String(toEl ? toEl.value : m.to).split(','), extras); if (ccEl) ccEl.value = recip.cc.join(', '); if (bccEl) bccEl.value = recip.bcc.join(', '); } if (m.ratingSend && m.htmlNoSig) box.innerHTML = fromSel.value.toLowerCase() === 'ethan.blake@forcevision.ca' ? m.htmlNoSig + '<p style="font-size:12.5px;color:#666;margin:10px 0 0">Ethan\'s signature is added when it sends.</p>' : body; else if (m.clientEmail) { const fe2 = fromSel.value.toLowerCase(); const baseHtml = body.includes(FV_ETHAN_SIG_HTML) ? body.replace(FV_ETHAN_SIG_HTML, sigHtml()) : body; box.innerHTML = fe2 === ETHAN_EMAIL ? baseHtml.replace(sigHtml(), FV_ETHAN_SIG_HTML) : baseHtml; } };
      }
      wrap.querySelector('[data-rv="send"]').onclick = () => {
        if (!editable) return done(true);
        const g = sel => { const el = wrap.querySelector(sel); return el ? el.value : null; };
        done({ to: g('[data-rv="to"]') ?? m.to, cc: g('[data-rv="cc"]') ?? (m.cc || ''), subject: g('[data-rv="subject"]') ?? (m.subject || ''), fromEmail: fromSel ? fromSel.value : '' });
      };
      wrap.querySelector('[data-rv="back"]').onclick = () => done(false);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-rv="back"]').focus();
    });
  }
  // Sends one email and adds the saved note locally. Returns the note, or null if it was not sent.
  // Every send passes the review above first; Back there returns null here, so nothing is sent or logged.
  async function sendEmail(btn, x, c, m) {
    if (!m.to.trim()) { toast('Add who it goes to'); return null; }
    if (!m.subject) { toast('Add a subject'); return null; }
    // Client email (deal/contact): required Cc/Bcc for the sender are
    // added here, before the review, so the review shows Cc and Bcc.
    // Company-only applicant mail keeps its Cc as typed, with no Bcc.
    // Company-only applicant mail keeps its Cc as typed, with no Bcc.
    // Never duplicated, and never added when already in To.
    m = { ...m, clientEmail: !!(x || (c && c.id) || m.deal_id || m.contact_id) };
    if (m.clientEmail) { const recip = clientRecipients(m.from_email || myEmail || FROM_CHOICES[0].email, String(m.to).split(','), String(m.cc || '').split(',')); m = { ...m, cc: recip.cc.join(', '), bcc: recip.bcc.join(', ') }; } else {
      m = { ...m, bcc: '' }; // company-only applicant mail: Cc as typed, no Bcc
      // The server applies the same recipient rule again; browser Bcc is display only.
    }
    if (m.clientEmail) m = swapSigForSender(m, m.from_email || myEmail || '');
    const rv = await reviewEmail(m, c);
    if (!rv) return null;
    let action = m.action || 'email';
    if (rv && typeof rv === 'object') {
      // The review window's fields are the final word: who it goes to,
      // who is copied, the subject, and (From picker) which mailbox it
      // leaves from. A rating send whose From is switched to Ethan goes
      // through the rating-email action instead, which adds Ethan's own
      // signature on the server, so the no-signature body rides along.
      m = { ...m, to: rv.to, cc: rv.cc, subject: rv.subject };
      if (!m.to.trim()) { toast('Add who it goes to'); return null; }
      if (!m.subject) { toast('Add a subject'); return null; }
      const fromEmail = String(rv.fromEmail || '').toLowerCase();
      if (fromEmail && fromEmail !== (myEmail || '').toLowerCase()) {
        if (m.ratingSend && fromEmail === 'ethan.blake@forcevision.ca') {
          action = 'rating-email';
          if (m.textNoSig != null) m = { ...m, text: m.textNoSig };
          if (m.htmlNoSig != null) m = { ...m, html: m.htmlNoSig };
          m = { ...m, fromLabel: 'Ethan Blake <ethan.blake@forcevision.ca>' };
        } else {
          m = { ...m, from_email: fromEmail };
        }
      }
    }
    if (m.clientEmail && rv && typeof rv === 'object' && rv.fromEmail) m = swapSigForSender(m, rv.fromEmail);
    if (m.track_opens && m.clientEmail) {
      const tid = `crm-c${c && c.id ? c.id : 0}-d${x ? x.id : 0}-${new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)}`;
      m = { ...m, tracking_id: tid, html: `${m.html || bodyHtml(m.text || '')}<img src="https://forcevision-box-2.tail5f6771.ts.net:8443/fv-open/t/${tid}.gif" width="1" height="1" alt="" style="display:none">` };
    }
    let n;
    if (LIVE) {
      if (action === 'email' && !m.from_email && mailboxOk === false) { $('#mailConnect').hidden = false; $('#mb-pass').focus(); toast('Connect your mailbox first'); return null; }
      const label = btn.textContent; btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const { action: _act, fromLabel: _fromLabel, displayText: _displayText, displayHtml: _displayHtml, ratingSend: _ratingSend, textNoSig: _textNoSig, htmlNoSig: _htmlNoSig, clientEmail: _clientEmail, bcc: _bcc, track_opens: _trackOpens, ...payload } = m;
        const r = await callFn({ action, deal_id: x ? x.id : null, contact_id: c && c.id ? c.id : null, ...payload });
        if (r.error === 'connect') { mailboxOk = false; $('#mailConnect').hidden = false; $('#mb-pass').focus(); toast(r.message); return null; }
        mailboxOk = true; n = r.note;
      } catch (err) { toast(`Not sent: ${err.message}`); return null; }
      finally { btn.disabled = false; btn.textContent = label; }
    } else {
      const to = m.to.split(/[,;\s]+/).filter(Boolean), cc = m.cc.split(/[,;\s]+/).filter(Boolean);
      n = { at: stamp(), kind: 'email', text: `Email sent to ${[...to, ...cc].join(', ')}: "${m.subject}"`, from: 'you (demo)', to, cc, subject: m.subject, body: m.text, ...(me ? { by: me } : {}) };
    }
    if (x) x.notes.push(n);
    if (c && c.id) { c.log = c.log || []; c.log.push(n); }
    toast(LIVE ? `Sent from ${m.fromLabel || m.from_email || myEmail} · saved in the notes` : 'Demo: added to the notes, not really sent');
    return n;
  }
  // Logging an email by hand (Asad, Dec 6): an email sent or received
  // outside the CRM (Outlook, phone) is recorded with exactly the note
  // shape an email sent through the CRM gets, so both sit in the deal's
  // activity notes and the contact's log and open the same way.
  const manualEmailNote = (dir, c, subject, body) => {
    const who = c && (c.email || c.name) ? (c.email || c.name) : 'the customer';
    const mine = LIVE ? (myEmail || 'me') : 'you (demo)';
    return dir === 'received'
      ? { at: stamp(), kind: 'email', text: `Email received from ${who}: "${subject}"`, from: c && c.email ? c.email : who, to: [mine], cc: [], subject, body, ...(me ? { by: me } : {}) }
      : { at: stamp(), kind: 'email', text: `Email sent to ${who}: "${subject}"`, from: mine, to: c && c.email ? [c.email] : [], cc: [], subject, body, ...(me ? { by: me } : {}) };
  };
  const logCallBox = p => `<div id="${p}LogCallBox" class="log-call" hidden>
      <div class="field full"><label for="${p}-callNote">How did the call go?</label><textarea id="${p}-callNote" placeholder="e.g. Spoke with Mona, she will send the scope this week"></textarea></div>
      <div class="field"><label for="${p}-callFollow">Next follow-up</label><input id="${p}-callFollow" type="date"></div>
      <div class="actions"><button class="primary" id="${p}SaveCall">Save call note</button></div>
    </div>`;
  const logEmailBox = p => `<div id="${p}LogEmailBox" class="log-call" hidden>
      <div class="field"><label for="${p}-emdir">Direction</label><select id="${p}-emdir"><option value="sent">I sent it</option><option value="received">I received it</option></select></div>
      <div class="field full"><label for="${p}-emsubject">Subject</label><input id="${p}-emsubject"></div>
      <div class="field full"><label for="${p}-embody">What did it say?</label><textarea id="${p}-embody" placeholder="Paste the email, or sum it up"></textarea></div>
      <div class="actions"><button class="primary" id="${p}SaveEmail">Save email to the log</button></div>
    </div>`;
  function wireCompose(x, c, after) {
    const box = $('#mailBox'); if (!box) return;
    const focus = () => ($('#mailConnect').hidden ? $('#m-subject') : $('#mb-pass')).focus();
    document.querySelectorAll('#drawerBody [data-compose]').forEach(b => b.onclick = async () => {
      box.hidden = false;
      if (LIVE && mailboxOk === null) { try { mailboxOk = !!(await callFn({ action: 'mailbox' })).connected; } catch { mailboxOk = null; } }
      $('#mailConnect').hidden = !(LIVE && mailboxOk === false);
      box.scrollIntoView({ block: 'nearest' }); focus();
    });
    wireConnect(() => $('#m-subject').focus());
    wireAttach('m');
    const mFromSel = $('#m-from');
    if (mFromSel) mFromSel.onchange = () => { const sp = $('#sigPreview'); if (sp) sp.innerHTML = mFromSel.value.toLowerCase() === ETHAN_EMAIL ? FV_ETHAN_SIG_HTML : sigHtml(); };
    $('#sig-rich').addEventListener('paste', e => { const h = e.clipboardData && e.clipboardData.getData('text/html'); if (!h) return; e.preventDefault(); document.execCommand('insertHTML', false, cleanHtml(h)); });
    $('#mSigBtn').onclick = () => { $('#sigBox').hidden = !$('#sigBox').hidden; if (!$('#sigBox').hidden) $('#sig-rich').focus(); };
    $('#sigSave').onclick = async e => {
      const ed = $('#sig-rich'), html = cleanHtml(ed.innerHTML), sig = ed.innerText.replace(/\n{3,}/g, '\n\n').trim();
      if (LIVE) { e.target.disabled = true; const { error } = await sb.rpc('crm_set_signature', { sig, sig_html: sig ? html : '' }); e.target.disabled = false; if (error) { toast('Signature not saved. Try again.'); return; } }
      mySig = sig; mySigHtml = sig ? html : '';
      $('#sigPreview').innerHTML = sigHtml(); $('#sigBox').hidden = true;
      toast('Signature saved');
    };
    $('#mApp').onclick = e => { e.currentTarget.href = mailHref($('#m-to').value, $('#m-subject').value, $('#m-body').value); };
    $('#m-usesig').onchange = e => { $('#sigPreview').hidden = !e.target.checked; };
    $('#mSend').onclick = async e => {
      const body = $('#m-body').value.replace(/\s+$/, ''), sig = $('#m-usesig').checked;
      const atts = await collectAttachments('m'); if (atts === false) return;
      const mFrom = $('#m-from') ? $('#m-from').value : '';
      const n = await sendEmail(e.target, x, c, { to: $('#m-to').value, cc: $('#m-cc').value, subject: $('#m-subject').value.trim(), text: sig ? `${body}\n\n${sigText()}` : body, html: `${bodyHtml(body)}${sig ? `<br>${sigHtml()}` : ''}`, ...(atts ? { attachments: atts } : {}), ...(mFrom ? { from_email: mFrom } : {}), ...($('#m-track') && $('#m-track').checked ? { track_opens: true } : {}) });
      if (n) { render(); after(); }
    };
  }
  const isoLocal = iso => { const t = new Date(iso); return { date: localDay(iso), time: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` }; };
  const timeOnly = iso => new Date(iso).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
  const actsOf = dealId => acts.filter(a => a.dealId === dealId && a.status !== 'cancelled').sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const mineAct = a => who === 'all' || a.assignees.includes(who);
  const actLate = a => a.kind === 'task' && !a.done && new Date(a.startsAt) < new Date();
  const actLabel = a => a.kind === 'task' ? 'Task' : a.logged ? 'Meeting (logged)' : 'Meeting';
  const actRow = (a, showDeal, timeOnlyPill) => {
    const deal = deals.find(x => x.id === a.dealId); const c = deal ? contactOf(deal) : {};
    const sub = [showDeal && deal ? (c.company || deal.title) : '', a.kind === 'meeting' && a.location ? a.location : '', a.assignees.join(', ')].filter(Boolean).join(' · ');
    return `<li class="row act-row${a.done ? ' is-done' : ''}" data-act="${a.id}">
      ${a.kind === 'task' ? `<button class="check${a.done ? ' checked' : ''}" data-actdone="${a.id}" aria-label="${a.done ? 'Mark task not done' : 'Mark task done'}" title="${a.done ? 'Done' : 'Mark done'}">${a.done ? '✓' : ''}</button>` : `<span class="act-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v15H4zM4 9h16M9 3v4M15 3v4"/></svg></span>`}
      <div class="row-main"><div class="row-title">${esc(a.title)}</div><div class="row-sub">${esc(actLabel(a))}${sub ? ' · ' + esc(sub) : ''}</div></div>
      <div class="row-meta"><span class="pill ${actLate(a) ? 'red' : a.kind === 'meeting' && !a.logged ? 'blue' : ''}">${esc(timeOnlyPill && !actLate(a) ? timeOnly(a.startsAt) : fmtWhen(a.startsAt))}</span></div></li>`;
  };

  function openActivity(dealId, kind, id, logged) {
    const deal = deals.find(x => x.id === dealId); const c = deal ? contactOf(deal) : {};
    const old = id ? acts.find(a => a.id === id) : null;
    const isNew = !old;
    const start = new Date(); start.setDate(start.getDate() + 1); start.setHours(10, 0, 0, 0);
    if (logged) { start.setTime(Date.now()); start.setMinutes(0, 0, 0); }
    const a = old ? { ...old, assignees: [...old.assignees] } : { id: null, dealId, kind, logged: !!logged, done: !!logged, status: 'scheduled', startsAt: start.toISOString(), endsAt: kind === 'meeting' ? new Date(start.getTime() + 3600000).toISOString() : null, title: kind === 'task' ? `Follow up with ${c.name || c.company || 'customer'}` : `Site visit: ${c.company || deal.title}`, location: deal.site || fullAddress(c) || '', details: '', assignees: [...new Set([deal.owner, me].filter(n => n && TEAM.includes(n)))], inviteCustomer: false, customerEmail: c.email || '', remind: logged ? null : 60 };
    if (!a.assignees.length) a.assignees = [deal.owner || TEAM[0]];
    const { date, time } = isoLocal(a.startsAt);
    const dur = a.endsAt ? Math.round((new Date(a.endsAt) - new Date(a.startsAt)) / 60000) : 60;
    const meeting = a.kind === 'meeting', planned = !a.logged;
    const heading = isNew ? (meeting ? (planned ? 'Schedule meeting' : 'Log a past meeting') : 'New task') : `Edit ${actLabel(a).toLowerCase()}`;
    openDrawer(heading, `
      <p class="draft-meta">${esc(c.company || '')}${deal ? ' · ' + esc(deal.title) : ''}${old && old.createdBy ? ` · created by ${esc(old.createdBy)}, ${esc(fmtWhen(old.createdAt))}` : ''}</p>
      <form id="actForm" class="fields">
        <div class="field full"><label for="a-title">${meeting ? 'Meeting title' : 'Task'}</label><input id="a-title" required value="${esc(a.title)}"></div>
        <div class="field"><label for="a-date">${meeting ? 'Date' : 'Due date'}</label><input id="a-date" type="date" value="${esc(date)}"></div>
        <div class="field"><label for="a-time">${meeting ? 'Start time' : 'Due time'}</label><input id="a-time" type="time" step="900" value="${esc(time)}"></div>
        ${meeting ? `<div class="field"><label for="a-dur">Length</label><select id="a-dur">${DURS.map(([m, l]) => `<option value="${m}" ${m === dur ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="a-loc">Where</label><input id="a-loc" value="${esc(a.location)}" placeholder="Site address, office or phone"></div>` : ''}
        <fieldset class="field full team-pick"><legend>${meeting ? 'Team attending' : 'Assigned to'}</legend>${TEAM.map(t => `<label><input type="checkbox" name="who" value="${esc(t)}" ${a.assignees.includes(t) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</fieldset>
        ${planned ? `<div class="field"><label for="a-remind">Email reminder</label><select id="a-remind">${REMIND.map(([m, l]) => `<option value="${m ?? ''}" ${m === a.remind ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
        ${meeting && planned ? `<div class="field full"><label class="inline-check"><input type="checkbox" id="a-cust" ${a.inviteCustomer ? 'checked' : ''} ${c.email ? '' : 'disabled'}> Send invite to customer${c.email ? ` (${esc(c.email)})` : ' (no email on this contact)'}</label></div>` : ''}
        <div class="field full"><label for="a-details">${meeting && planned ? 'Description (goes in the invite)' : 'Notes'}</label><textarea id="a-details">${esc(a.details)}</textarea></div>
      </form>
      <p class="import-note">${meeting && planned ? 'The team attending gets a calendar invite by email (works with Outlook, Google and iPhone calendars). The customer gets one only if you tick the box, and sees the title, time, place and description.' : planned ? 'The person assigned gets an email when you give them the task, and a reminder if you pick one.' : 'Logged meetings are saved to the lead. No emails are sent.'}${LIVE ? '' : ' Demo: no emails are sent.'}</p>
      <div class="actions"><button class="primary" id="saveAct">${isNew ? (meeting ? (planned ? 'Schedule and send invites' : 'Log meeting') : 'Create task') : (meeting && planned ? 'Save and send update' : 'Save')}</button>
        <button class="secondary" id="backAct">Back to lead</button>
        ${!isNew && a.kind === 'task' ? `<button class="secondary" id="doneAct">${a.done ? 'Mark not done' : 'Mark done'}</button>` : ''}
        ${!isNew && meeting && planned && a.status !== 'cancelled' ? '<button class="secondary danger" id="cancelAct">Cancel meeting</button>' : ''}</div>`);
    $('#backAct').onclick = () => deal ? openDeal(deal.id) : closeDrawer();
    $('#saveAct').onclick = async e => {
      const title = $('#a-title').value.trim();
      if (!title) { $('#a-title').focus(); return toast('Add a title'); }
      if (!$('#a-date').value || !$('#a-time').value) return toast('Pick a date and time');
      const people = [...document.querySelectorAll('[name=who]:checked')].map(i => i.value);
      if (!people.length) return toast(meeting ? 'Pick who is attending' : 'Pick who the task is for');
      const s = new Date(`${$('#a-date').value}T${$('#a-time').value}`);
      const v = { title, startsAt: s.toISOString(), assignees: people, details: $('#a-details').value.trim() };
      if (meeting) { v.endsAt = new Date(s.getTime() + +$('#a-dur').value * 60000).toISOString(); v.location = $('#a-loc').value.trim(); }
      if (planned) v.remind = $('#a-remind').value === '' ? null : +$('#a-remind').value;
      if (meeting && planned) { v.inviteCustomer = !!$('#a-cust').checked && !!c.email; v.customerEmail = c.email || ''; }
      const moved = old && v.startsAt !== old.startsAt;
      const peopleAdded = old && people.some(p => !old.assignees.includes(p));
      Object.assign(a, v);
      e.target.disabled = true;
      if (LIVE) {
        try {
          if (isNew) { const [nid] = await insertRows('activities', [{ ...actToDb(a), created_by: me || '' }]); a.id = nid; a.createdBy = me || ''; a.createdAt = stamp(); }
          else { const { error } = await sb.from('activities').update({ ...actToDb(a), ...(moved ? { reminded_at: null } : {}) }).eq('id', a.id); if (error) throw error; }
        } catch (err) { e.target.disabled = false; return failed(err); }
      } else if (isNew) { a.id = ++uid; a.createdBy = me || ''; a.createdAt = stamp(); }
      if (isNew) acts.push(a); else Object.assign(old, a);
      if (deal) {
        const whenTxt = fmtWhen(a.startsAt);
        note(deal, isNew ? (meeting ? (planned ? `Meeting scheduled: ${a.title}, ${whenTxt}${a.location ? ' at ' + a.location : ''} (team: ${people.join(', ')}${a.inviteCustomer ? ', customer invited' : ''})` : `Meeting logged: ${a.title}, ${whenTxt}${a.details ? ' · ' + a.details : ''}`) : `Task: ${a.title}, due ${whenTxt}, assigned to ${people.join(', ')}`)
          : `${meeting ? 'Meeting' : 'Task'} updated: ${a.title}, ${whenTxt}`);
        saveDeal(deal);
      }
      let msg = isNew ? (meeting ? (planned ? 'Meeting scheduled' : 'Meeting logged') : 'Task created') : 'Saved';
      if (planned && (isNew || meeting || peopleAdded)) { const r = await notify({ action: 'invite', id: a.id }); if (r && r.sent) msg += ` · ${r.sent} email${r.sent === 1 ? '' : 's'} sent`; }
      toast(msg); render(); deal ? openDeal(deal.id) : closeDrawer();
    };
    if ($('#doneAct')) $('#doneAct').onclick = () => toggleActDone(old, true);
    if ($('#cancelAct')) $('#cancelAct').onclick = async e => {
      e.target.disabled = true;
      old.status = 'cancelled';
      if (LIVE) { const { error } = await sb.from('activities').update({ status: 'cancelled' }).eq('id', old.id); if (error) { old.status = 'scheduled'; e.target.disabled = false; return failed(error); } }
      if (deal) { note(deal, `Meeting cancelled: ${old.title}, ${fmtWhen(old.startsAt)}`); saveDeal(deal); }
      const r = await notify({ action: 'cancel', id: old.id });
      toast(`Meeting cancelled${r && r.sent ? ` · ${r.sent} email${r.sent === 1 ? '' : 's'} sent` : ''}`); render(); deal ? openDeal(deal.id) : closeDrawer();
    };
  }
  function toggleActDone(a, reopen) {
    a.done = !a.done;
    if (LIVE) sb.from('activities').update({ done: a.done }).eq('id', a.id).then(({ error }) => error && failed(error));
    const deal = deals.find(x => x.id === a.dealId);
    if (deal) { note(deal, `${a.done ? 'Task done' : 'Task reopened'}: ${a.title}`); saveDeal(deal); }
    toast(a.done ? 'Task done' : 'Task reopened'); render();
    if (deal && (reopen || !$('#drawer').hidden)) openDeal(deal.id);
  }

  // ---------- Calendar ----------
  let calStart = null; // Monday of the week shown
  let calMode = 'month'; // 'month' = grid (the default, what Motasim asked for), 'week' = the original 7-day list
  let calMonth = null; // first of the month shown in the grid
  let calSel = null; // ymd of the day whose items are listed under the grid
  const calYmd = t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const fuRow = x => { const c = contactOf(x); const who = c.company || x.title || c.name || ''; return `<li class="row" data-deal="${x.id}"><span class="act-icon fu" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8"/></svg></span><div class="row-main"><div class="row-title">${esc(x.nextAction || 'Follow up')}</div><div class="row-sub">Follow-up · ${esc(who)}${x.owner ? ' · ' + esc(x.owner) : ''}</div></div><div class="row-meta">${duePill(x)}</div></li>`; };
  const calInvRow = v => { const c = invContact(v); const x = invDeal(v); return `<li class="row" data-inv="${v.id}"><span class="act-icon inv" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21z"/><path d="M9 8h6M9 12h6"/></svg></span><div class="row-main"><div class="row-title">Invoice ${esc(v.number)}</div><div class="row-sub">Due date · ${esc(c.company || (x && x.title) || '')}${x && x.owner ? ' · ' + esc(x.owner) : ''}</div></div><div class="row-meta">${invPill(v)}</div></li>`; };
  const calToggle = () => `<span class="cal-viewtoggle"><button class="secondary${calMode === 'month' ? ' on' : ''}" id="calViewMonth">Month</button><button class="secondary${calMode === 'week' ? ' on' : ''}" id="calViewWeek">Week</button></span>`;
  const wireCalToggle = () => { $('#calViewMonth').onclick = () => { calMode = 'month'; render(); }; $('#calViewWeek').onclick = () => { calMode = 'week'; render(); }; };
  function renderCalendar() {
    const follow = deals.filter(x => OPEN.includes(x.stage) && matches(x) && x.followUp);
    // Invoice due dates: invoices is loaded at boot (company-filtered, same list the
    // Invoices view reads). Unpaid only: Paid is settled and Void is dead. The who
    // filter mirrors renderInvoices (the invoice's deal owner); the search box
    // matches number / company / name / deal title, also as in renderInvoices.
    const invDue = (Array.isArray(invoices) ? invoices : []).filter(v => {
      if (!v.dueDate || v.status === 'Paid' || v.status === 'Void') return false;
      const x = invDeal(v);
      if (who !== 'all' && x && x.owner !== who) return false;
      if (query) { const c = invContact(v); if (![v.number, c.company, c.name, x && x.title].join(' ').toLowerCase().includes(query)) return false; }
      return true;
    });
    if (calMode === 'month') return renderCalMonth(follow, invDue);
    if (!calStart) { calStart = new Date(today); calStart.setDate(calStart.getDate() - ((calStart.getDay() + 6) % 7)); }
    const end = new Date(calStart); end.setDate(end.getDate() + 7);
    const items = acts.filter(a => a.status !== 'cancelled' && mineAct(a) && new Date(a.startsAt) >= calStart && new Date(a.startsAt) < end && (deals.find(x => x.id === a.dealId) || {}).archived !== true);
    const late = acts.filter(a => a.status !== 'cancelled' && mineAct(a) && actLate(a) && new Date(a.startsAt) < calStart);
    const days = [...Array(7)].map((_, i) => { const t = new Date(calStart); t.setDate(t.getDate() + i); return t; });
    const ymd = t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const label = `${calStart.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })} – ${new Date(end - DAY).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    const body = days.map(t => {
      const k = ymd(t);
      const list = items.filter(a => localDay(a.startsAt) === k).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      const fus = follow.filter(x => x.followUp === k);
      const isToday = k === ymd(today);
      return `<div class="section-label${isToday ? ' cal-today' : ''}">${t.toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' })}${isToday ? ' · Today' : ''}</div>${list.map(a => actRow(a, true, true)).join('')}${fus.map(fuRow).join('')}${!list.length && !fus.length ? '<li class="empty cal-empty">Nothing planned.</li>' : ''}`;
    }).join('');
    $('#view').innerHTML = `<div class="cal-tools"><button class="secondary" id="calPrev" aria-label="Previous week">‹</button><button class="secondary" id="calNow">This week</button><button class="secondary" id="calNext" aria-label="Next week">›</button><b class="cal-label">${label}</b>${calToggle()}</div>
      ${late.length ? `<div class="panel cal-late"><div class="panel-head"><h2>Overdue tasks</h2><span class="count">${late.length}</span></div><ul class="list">${late.map(a => actRow(a, true)).join('')}</ul></div>` : ''}
      <div class="panel"><ul class="list">${body}</ul></div>
      <p class="import-note">Meetings, tasks and follow-up dates${who === 'all' ? ' for the whole team' : ` for ${esc(who)}`}. Add a task or meeting from a lead (open it in Pipeline).</p>`;
    $('#calPrev').onclick = () => { calStart.setDate(calStart.getDate() - 7); render(); };
    $('#calNext').onclick = () => { calStart.setDate(calStart.getDate() + 7); render(); };
    $('#calNow').onclick = () => { calStart = null; render(); };
    wireCalToggle();
  }
  function renderCalMonth(follow, invDue) {
    if (!calMonth) calMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const first = new Date(y, m, 1);
    const lead = (first.getDay() + 6) % 7; // days before the 1st to reach Monday
    const gridStart = new Date(y, m, 1 - lead);
    const weeks = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7);
    const gridEnd = new Date(gridStart); gridEnd.setDate(gridEnd.getDate() + weeks * 7);
    const cells = [...Array(weeks * 7)].map((_, i) => { const t = new Date(gridStart); t.setDate(t.getDate() + i); return t; });
    const items = acts.filter(a => a.status !== 'cancelled' && mineAct(a) && new Date(a.startsAt) >= gridStart && new Date(a.startsAt) < gridEnd && (deals.find(x => x.id === a.dealId) || {}).archived !== true);
    const late = acts.filter(a => a.status !== 'cancelled' && mineAct(a) && actLate(a) && new Date(a.startsAt) < gridStart);
    const todayK = calYmd(today);
    if (!calSel || !cells.some(t => calYmd(t) === calSel)) calSel = cells.some(t => calYmd(t) === todayK) ? todayK : calYmd(first);
    const dayItems = k => ({
      list: items.filter(a => localDay(a.startsAt) === k).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      fus: follow.filter(x => x.followUp === k),
      invs: invDue.filter(v => v.dueDate === k),
    });
    // Chip labels carry the company (deal title, then contact name, as fallbacks) after
    // the action text, so two same-text items on one day are distinguishable. Clickable
    // chips carry the same data-act / data-deal / data-inv attributes the day-list rows
    // use and are wired under the grid below; an activity whose deal no longer resolves
    // stays a plain chip.
    const chipWho = (c, x) => c.company || (x && x.title) || c.name || '';
    const fuChipLabel = x => { const t = x.nextAction || 'Follow up'; const w = chipWho(contactOf(x), x); return w ? `${t} · ${w}` : t; };
    const actChipLabel = a => { const x = deals.find(z => z.id === a.dealId); if (!x) return a.title; const w = chipWho(contactOf(x), x); return w && !a.title.includes(w) ? `${a.title} · ${w}` : a.title; };
    const invChipLabel = v => { const w = chipWho(invContact(v), invDeal(v)); return w ? `Invoice ${v.number} · ${w}` : `Invoice ${v.number}`; };
    const chip = (cls, title, isLate, attr) => `<span class="cal-chip ${cls}${isLate ? ' late' : ''}"${attr || ''} title="${esc(title)}">${esc(title)}</span>`;
    const grid = cells.map(t => {
      const k = calYmd(t);
      const di = dayItems(k);
      const all = [
        ...di.list.map(a => chip(a.kind === 'task' ? 'act task' : 'act meet', actChipLabel(a), actLate(a), deals.some(z => z.id === a.dealId) ? ` data-act="${a.id}"` : '')),
        ...di.fus.map(x => chip('fu', fuChipLabel(x), daysFrom(x.followUp) < 0, ` data-deal="${x.id}"`)),
        ...di.invs.map(v => chip('inv', invChipLabel(v), invOverdue(v), ` data-inv="${v.id}"`)),
      ];
      return `<div class="cal-cell${t.getMonth() !== m ? ' other' : ''}${k === todayK ? ' today' : ''}${k === calSel ? ' sel' : ''}" data-day="${k}" role="button" tabindex="0" aria-label="${t.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}"><span class="cal-dnum">${t.getDate()}</span>${all.slice(0, 3).join('')}${all.length > 3 ? `<span class="cal-more">+${all.length - 3} more</span>` : ''}</div>`;
    }).join('');
    const sel = dayItems(calSel);
    const selDate = new Date(calSel + 'T00:00:00');
    const label = first.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
    $('#view').innerHTML = `<div class="cal-tools"><button class="secondary" id="calPrev" aria-label="Previous month">‹</button><button class="secondary" id="calNow">This month</button><button class="secondary" id="calNext" aria-label="Next month">›</button><b class="cal-label">${label}</b>${calToggle()}</div>
      ${late.length ? `<div class="panel cal-late"><div class="panel-head"><h2>Overdue tasks</h2><span class="count">${late.length}</span></div><ul class="list">${late.map(a => actRow(a, true)).join('')}</ul></div>` : ''}
      <div class="cal-grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(dw => `<div class="cal-dow">${dw}</div>`).join('')}${grid}</div>
      <div class="panel"><ul class="list"><div class="section-label${calSel === todayK ? ' cal-today' : ''}">${selDate.toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' })}${calSel === todayK ? ' · Today' : ''}</div>${sel.list.map(a => actRow(a, true, true)).join('')}${sel.fus.map(fuRow).join('')}${sel.invs.map(calInvRow).join('')}${!sel.list.length && !sel.fus.length && !sel.invs.length ? '<li class="empty cal-empty">Nothing planned.</li>' : ''}</ul></div>
      <p class="import-note">Meetings, tasks, follow-up dates and invoice due dates${who === 'all' ? ' for the whole team' : ` for ${esc(who)}`}. Tap a day to see everything on it. Add a task or meeting from a lead (open it in Pipeline).</p>`;
    $('#calPrev').onclick = () => { calMonth = new Date(y, m - 1, 1); calSel = null; render(); };
    $('#calNext').onclick = () => { calMonth = new Date(y, m + 1, 1); calSel = null; render(); };
    $('#calNow').onclick = () => { calMonth = null; calSel = null; render(); };
    wireCalToggle();
    document.querySelectorAll('#view .cal-cell').forEach(c => {
      c.onclick = () => { calSel = c.dataset.day; render(); };
      c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); calSel = c.dataset.day; render(); } };
    });
    // Chip clicks open the item itself, through the same functions the global click
    // delegation calls for rows (openActivity / openInvoice / openDeal). The handler
    // sits on the chip and stops propagation, so a chip click never also fires the
    // cell's select-the-day handler; a plain cell click still only selects the day.
    document.querySelectorAll('#view .cal-chip').forEach(ch => {
      const go = ch.dataset.act ? () => { const a = acts.find(z => z.id === +ch.dataset.act); if (a) openActivity(a.dealId, a.kind, a.id); }
        : ch.dataset.inv ? () => openInvoice(+ch.dataset.inv)
        : ch.dataset.deal ? () => openDeal(+ch.dataset.deal) : null;
      if (go) ch.onclick = e => { e.stopPropagation(); go(); };
    });
  }

  // ---------- Drawer: contact ----------
  function openContact(id, presetCompany) {
    const isNew = id == null;
    const c = isNew ? { company: presetCompany || '', name: '', firstName: '', middleName: '', lastName: '', title: '', email: '', phone: '', phoneExt: '', mobile: '', address: '', city: '', province: '', postalCode: '', notes: '', log: [], decisionMaker: false } : contacts.find(k => k.id === id);
    c.log = c.log || [];
    const related = isNew ? [] : deals.filter(x => x.contactId === c.id);
    const [nf, nm, nl] = splitName(c);
    const [phMain, phExt] = splitExt(c.phone);
    const assoc = isNew ? [] : contacts.filter(k => k.id !== c.id && sameAccount(k.company, c.company));
    const assocHtml = isNew ? '' : `<h3>Contacts at this company</h3><ul class="list">${assoc.map(k => `<li class="row" data-acontact="${k.id}"><div class="row-main"><div class="row-title">${esc(k.name || 'Unnamed contact')}${contactNoTag(k.id)}</div><div class="row-sub">${esc([k.title, dispPhone(k)].filter(Boolean).join(' · '))}</div></div><div class="row-meta">${k.decisionMaker ? '<span class="pill">Decision maker</span>' : ''}</div></li>`).join('') || '<li class="empty">No other contacts at this company yet.</li>'}</ul><div class="actions"><button type="button" class="secondary" id="cAddAssoc">+ Add another contact at this company</button></div>`;
    // One clear action beside each field (existing contacts, stored value only): Call beside
    // a number, Email beside the email. They use the same data-call / data-compose hooks the
    // old button row used, so dialling, the tel: fallback and call-note logging are unchanged.
    const callBtn = (kind, num) => isNew || !num ? '' : phoneOn ? `<button type="button" class="secondary" data-call data-kind="${kind}" data-num="${esc(num)}">Call</button>` : `<a class="secondary btn-link" data-call data-kind="${kind}" href="${esc(telHref(num))}">Call</a>`;
    const beside = (btn, input) => btn ? `<div class="with-btn">${input}${btn}</div>` : input;
    openDrawer(isNew ? 'New contact' : c.company, `
      ${isNew ? '<p class="muted">Contact number assigned on save.</p>' : '<p class="muted">Contact no. ' + contactNo(c.id) + '</p>' + stampLine(c)}
      <form id="contactForm" class="fields">
        <div class="field full"><label for="c-company">Company</label><input id="c-company" name="company" required value="${esc(c.company)}"></div>
        <div class="field"><label for="c-firstname">First name</label><input id="c-firstname" name="firstName" value="${esc(nf)}"></div>
        <div class="field"><label for="c-middlename">Middle name</label><input id="c-middlename" name="middleName" value="${esc(nm)}"></div>
        <div class="field"><label for="c-lastname">Last name</label><input id="c-lastname" name="lastName" value="${esc(nl)}"></div>
        <div class="field"><label for="c-title">Title</label><input id="c-title" name="title" value="${esc(c.title)}"></div>
        <div class="field full"><label class="inline-check"><input type="checkbox" id="c-dm" name="decisionMaker" ${c.decisionMaker ? 'checked' : ''}> Decision maker for this company</label></div>
        <div class="field"><label for="c-email">Email</label>${beside(!isNew && c.email ? '<button type="button" class="secondary" data-compose>Email</button>' : '', `<input id="c-email" name="email" type="email" value="${esc(c.email)}">`)}<div class="draft-meta" data-vh="email"></div></div>
        <div class="field"><label for="c-phone">Work phone</label>${beside(callBtn('office', c.phone), `<input id="c-phone" name="phone" type="tel" value="${esc(fmtPhone(phMain))}" placeholder="(905) 555-0100">`)}<div class="draft-meta" data-vh="phone"></div></div>
        <div class="field"><label for="c-ext">Extension</label><input id="c-ext" name="phoneExt" type="tel" value="${esc(c.phoneExt || phExt)}"></div>
        <div class="field"><label for="c-mobile">Mobile</label>${beside(callBtn('mobile', c.mobile), `<input id="c-mobile" name="mobile" type="tel" value="${esc(fmtPhone(c.mobile || ''))}">`)}<div class="draft-meta" data-vh="mobile"></div></div>
        <div class="field full"><label for="c-address">Street address</label><input id="c-address" name="address" data-address-autocomplete value="${esc(c.address)}"></div>
        <div class="field"><label for="c-city">City</label><input id="c-city" name="city" value="${esc(c.city || '')}"></div>
        <div class="field"><label for="c-province">Province</label><input id="c-province" name="province" value="${esc(c.province || '')}"></div>
        <div class="field"><label for="c-postal">Postal code</label><input id="c-postal" name="postalCode" value="${esc(c.postalCode || '')}"></div>
        ${isNew ? '<div class="field full"><label for="c-first">First note (optional)</label><textarea id="c-first" name="first"></textarea></div>' : ''}
      </form>
      <div class="actions"><button class="primary" id="saveContact">${isNew ? 'Create contact' : 'Save changes'}</button></div>
      ${isNew ? '' : `${assocHtml}${composeBox(c)}<h3>Notes</h3>${noteList(c.log)}<div class="actions"><button type="button" class="secondary" id="cLogCallBtn">Log call</button><button type="button" class="secondary" id="cLogEmailBtn">Log email</button></div>${logCallBox('c')}${logEmailBox('c')}<div class="note-add"><input id="cNoteText" placeholder="Add a note" aria-label="Add a note"><button class="secondary" id="cAddNote">Add</button></div><h3>Attachments</h3><div id="cAttachList"><p class="empty">Loading files...</p></div><div class="note-add"><input type="file" id="cAttachFile" aria-label="Choose a file to attach"><button class="secondary" id="cAttachAdd">Attach file</button></div><h3>Forms this client has filled in</h3><div id="cFormsList"><p class="empty">Loading forms...</p></div><h3>Forms and links for this client</h3><div class="ctools"><div class="ctool"><h3>Ask for a rating</h3><div class="field full"><label for="cRatingTemplate">Rating question</label><select id="cRatingTemplate">${(ratingTemplates || normalizeRatingTemplates(RATING_TEMPLATES_FALLBACK)).map(t => `<option value="${esc(t.label)}" ${t.topic === 'conversation' ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}<option value="__custom">Custom…</option></select></div><div class="actions" style="margin:4px 0 2px"><button type="button" class="secondary" id="cRatingEdit" title="Change the words of these questions, add a new one, or retire one. The whole team works from the same list.">Edit the rating questions</button></div><div class="field full" id="cRatingTopicWrap" hidden><label for="cRatingTopic">What are they rating?</label><input id="cRatingTopic" list="ratingTopicList" value="conversation"><datalist id="ratingTopicList"><option value="conversation"></option><option value="phone call"></option><option value="site visit"></option><option value="installation"></option><option value="monitoring service"></option></datalist></div><p class="draft-meta" id="cRatingPreview"></p><p class="draft-meta">Blue buttons send an email right away. Grey buttons only copy a link and send nothing, so you can paste the link into a text message yourself. Hold your mouse over any button to read exactly what it does.</p><div class="actions">${c.email ? '<button type="button" class="primary" id="cRatingSend" title="Sends the rating email to this client now. The five faces are right inside the email. The client taps one face, the rating page opens with that face already picked, and they can add a comment.">Send the rating email</button> ' : ''}<button type="button" class="secondary" id="cRatingLink" title="Copies this client's rating link to your clipboard. Nothing is sent. Use it when you want to paste the link into your own text message or email instead of sending the rating email.">Copy the client's rating link</button></div>${c.email ? '' : '<p class="draft-meta">No email address on this record, so there is no email button. Copy the link and send it another way.</p>'}</div><div class="ctool"><h3>Start-up form</h3><p class="draft-meta">The form a new client fills in before their pilot starts. Their answers land back on this record.</p><div class="actions">${c.email ? '<button type="button" class="primary" id="cStartUpSend" title="Emails this client their start-up form now. The form asks about their property, their cameras today, and what they want the monitoring to do.">Send the start-up form by email</button> ' : ''}<button type="button" class="secondary" id="cStartUpLink" title="Copies this client's start-up form link to your clipboard. Nothing is sent.">Copy the start-up form link</button></div></div><div class="ctool"><h3>Alert form</h3><p class="draft-meta">The form where the client tells us who should get alerts. There is no email button for this one, copy the link and send it to them yourself.</p><div class="actions"><button type="button" class="secondary" id="cAlertLink" title="Copies this client's alert form link to your clipboard. Nothing is sent. The client uses it to tell us who gets alerts and when.">Copy the alert form link</button></div></div><div class="ctool"><div id="cMallLink"></div></div>${c.email ? '<div class="ctool"><h3>Pilot disclaimer</h3><p class="draft-meta">Only for pilot clients. Sends the one-page disclaimer email, exactly as approved, with the PDF attached. It asks you to confirm before it sends.</p><div class="actions"><button type="button" class="primary" id="cDisclaimerSend" title="Sends the pilot disclaimer email to this client, with the one-page disclaimer PDF attached and read tracking on, so the read stamp lands on this record. It asks you to confirm first.">Send the pilot disclaimer by email</button></div></div>' : ''}</div>
<div id="cProposalSection"></div><h3>Conversation ratings</h3><div id="cRatingsList"><p class="empty">Loading ratings...</p></div><h3>Service tickets</h3><div id="cTicketsList"><p class="empty">Loading tickets...</p></div><div class="actions"><button type="button" class="secondary" id="tkNewBtn">Open a ticket</button></div><div id="tkNewForm" hidden><div class="field full"><label for="tk-subject">The problem, in plain words</label><input id="tk-subject" placeholder="Main entrance cameras not working, and a few cameras not recording"></div><div class="field full"><label for="tk-covers">What it covers (the phrase the client emails use)</label><input id="tk-covers" placeholder="the main entrance cameras and the cameras that are not recording"></div><div class="field full"><label for="tk-faults">Faults, one per line, exactly as reported</label><textarea id="tk-faults" rows="3"></textarea></div><div class="actions"><button type="button" class="primary" id="tkCreate">Create ticket</button></div><p class="import-note">Creating the ticket prepares Email 1, “Your service ticket is created”, and parks it for Zoltan's OK go. Nothing is sent yet.</p></div><h3>Deals</h3><ul class="list">${related.map(x => `<li class="row" data-deal="${x.id}"><div class="row-main"><div class="row-title">${esc(x.title)}</div><div class="row-sub num">${money(x.value)}</div></div><div class="row-meta">${x.archived ? '<span class="pill">Archived</span>' : stagePill(x.stage)}</div></li>`).join('') || '<li class="empty">No deals yet.</li>'}</ul>`}
    `, isNew ? {} : { contact: c.id });
    wirePhoneFormat($('#drawerBody'));
    attachPlaces($('#c-address'));
    // Format hints under the email and phone fields, refreshed on blur: a
    // malformed entry is flagged where it was typed, not at send time.
    const hint = (name, input, test, okMsg, badMsg) => { const el = document.querySelector(`[data-vh="${name}"]`); if (!el || !input) return; const run = () => { const val = input.value.trim(); el.textContent = !val ? '' : test(val) ? okMsg : badMsg; }; input.addEventListener('blur', run); run(); };
    hint('email', $('#c-email'), emailOk, 'Format looks right.', 'This email does not look complete — check it before saving.');
    hint('phone', $('#c-phone'), phoneOk, 'Format looks right.', 'This number is not 10 digits — check it before saving.');
    hint('mobile', $('#c-mobile'), phoneOk, 'Format looks right.', 'This number is not 10 digits — check it before saving.');
    // Live verdicts (Asad, Dec 6): once a value passes its format check, ask
    // the provider whether it is real and swap the hint for the verdict.
    // Advisory only — the save path never reads these, and when no verdict
    // comes back the format hint simply stays.
    const liveHint = (name, input, kind, formatTest) => {
      const el = document.querySelector(`[data-vh="${name}"]`); if (!el || !input) return;
      input.addEventListener('blur', async () => {
        const val = input.value.trim();
        if (!val || !formatTest(val)) return;
        el.textContent = 'Checking…';
        const r = await verifyContactLive(kind, val);
        if (input.value.trim() !== val) return; // the value moved on while checking
        el.textContent = r ? verdictText(kind, r) : 'Format looks right.';
      });
    };
    liveHint('email', $('#c-email'), 'email', emailOk);
    liveHint('phone', $('#c-phone'), 'phone', phoneOk);
    liveHint('mobile', $('#c-mobile'), 'phone', phoneOk);
    // The Call and Email buttons sit inside this form; never let a click submit it (a submit reloads the page and looks like a crash).
    $('#contactForm').addEventListener('submit', e => e.preventDefault());
    $('#saveContact').onclick = async e => {
      const f = new FormData($('#contactForm'));
      const v = Object.fromEntries(['company', 'firstName', 'middleName', 'lastName', 'title', 'email', 'phone', 'phoneExt', 'mobile', 'address', 'city', 'province', 'postalCode'].map(k => [k, String(f.get(k) || '').trim()]));
      v.name = joinName(v.firstName, v.middleName, v.lastName);
      v.decisionMaker = !!($('#c-dm') && $('#c-dm').checked);
      // An extension typed into the work phone itself moves to its own field.
      const [pm, px] = splitExt(v.phone); if (px && !v.phoneExt) v.phoneExt = px; v.phone = fmtPhone(pm);
      v.mobile = fmtPhone(v.mobile);
      if (!v.company) { $('#c-company').focus(); toast('Add a company name'); return; }
      if (v.email && !emailOk(v.email)) { $('#c-email').focus(); toast('That email does not look complete — check it before saving'); return; }
      if (v.phone && !phoneOk(v.phone) && !(await askConfirm('The work phone is not a complete 10-digit number. Save it anyway?'))) return;
      if (v.mobile && !phoneOk(v.mobile) && !(await askConfirm('The mobile number is not a complete 10-digit number. Save it anyway?'))) return;
      // One decision maker per account: marking this person clears the flag
      // on everyone else at the same company FIRST (awaited, so the
      // database's one-per-account index never sees two), then this save runs.
      if (v.decisionMaker) {
        const others = contacts.filter(k => (isNew || k.id !== c.id) && k.decisionMaker && sameAccount(k.company, v.company));
        for (const k of others) { k.decisionMaker = false; if (LIVE) { const { error } = await sb.from('contacts').update(contactToDb(k)).eq('id', k.id); if (error) return failed(error); } }
      }
      if (isNew) {
        const nc = { ...v, notes: '', log: [], createdAt: stamp() }; note(nc, 'Contact created', null, 'log');
        const first = String(f.get('first') || '').trim(); if (first) note(nc, first, null, 'log');
        if (LIVE) { e.target.disabled = true; try { [nc.id] = await insertRows('contacts', [contactToDb(nc)]); } catch (err) { e.target.disabled = false; return failed(err); } } else nc.id = ++uid;
        contacts.push(nc); contactsCompany = contactCompanyKey(nc); toast('Contact created');
      } else { Object.assign(c, v); saveContact(c); toast('Saved'); }
      closeDrawer(); render();
    };
    if (!isNew) {
      document.querySelectorAll('[data-acontact]').forEach(li => li.onclick = () => openContact(+li.dataset.acontact));
      const aaBtn = $('#cAddAssoc'); if (aaBtn) aaBtn.onclick = () => openContact(null, c.company);
      const leBtn = $('#cLogEmailBtn'); if (leBtn) leBtn.onclick = () => { $('#cLogEmailBox').hidden = false; $('#c-emsubject').focus(); };
      const lcBtn = $('#cLogCallBtn'); if (lcBtn) lcBtn.onclick = () => { $('#cLogCallBox').hidden = false; $('#c-callNote').focus(); };
      const scBtn = $('#cSaveCall'); if (scBtn) scBtn.onclick = () => { const t = $('#c-callNote').value.trim(); if (!t) { $('#c-callNote').focus(); toast('Say how the call went'); return; } let text = `Call with ${c.name || c.company || 'the customer'}: ${t}`; const f = $('#c-callFollow').value; if (f) text += ` Follow-up: ${fmtDate(f)}.`; note(c, text, null, 'log'); saveContact(c); toast('Call logged'); openContact(c.id); };
      const seBtn = $('#cSaveEmail'); if (seBtn) seBtn.onclick = () => { const subject = $('#c-emsubject').value.trim(); if (!subject) { $('#c-emsubject').focus(); toast('Add the subject'); return; } const n = manualEmailNote($('#c-emdir').value, c, subject, $('#c-embody').value.trim()); c.log.push(n); saveContact(c); toast('Email logged'); openContact(c.id); };
      const addC = () => { const t = $('#cNoteText').value.trim(); if (!t) return; note(c, t, null, 'log'); saveContact(c); openContact(c.id); };
      if (c.email) wireCompose(null, c, () => openContact(c.id));
      $('#cAddNote').onclick = addC;
      $('#cNoteText').onkeydown = e => { if (e.key === 'Enter') addC(); };
      wireAttachments(c);
      const linkBtn = $('#cAlertLink');
      if (linkBtn) linkBtn.onclick = async () => {
        const q = new URLSearchParams({ c: c.id, property: c.company || '', address: fullAddress(c), name: c.name || '', title: c.title || '', phone: c.mobile || c.phone || '', email: c.email || '' });
        const url = `https://forcevision.github.io/crm/alert-setup.html?${q.toString()}`;
        try { await navigator.clipboard.writeText(url); toast('Alert form link copied'); }
        catch { window.prompt('Copy the alert form link:', url); }
      };
      const suBtn = $('#cStartUpLink');
      if (suBtn) suBtn.onclick = async () => {
        const q = new URLSearchParams({ c: c.id, property: c.company || '', address: fullAddress(c), name: c.name || '', title: c.title || '', phone: c.mobile || c.phone || '', email: c.email || '' });
        const url = `https://forcevision.github.io/crm/startup-form.html?${q.toString()}`;
        try { await navigator.clipboard.writeText(url); toast('Start-up form link copied'); }
        catch { window.prompt('Copy the start-up form link:', url); }
      };
      const topicOf = () => { const el = $('#cRatingTopic'); const v = el ? el.value.trim() : ''; return v || 'conversation'; };
      const myFirstName = () => String(me || '').trim().split(/\s+/)[0] || '';
      const ratingQuestion = topic => ratingQuestionFor(topic, myFirstName());
      // The rating question picker: a shared template, or Custom (the
      // free-text field below it, today's behaviour). The preview line
      // shows the sender the exact question the client will see — in the
      // email subject, the email body and on the rating page — before
      // anything is sent.
      const tplSel = $('#cRatingTemplate');
      const pickOf = () => {
        const v = tplSel ? tplSel.value : '';
        const tpl = v && v !== '__custom' ? (ratingTemplates || []).find(t => t.label === v) || null : null;
        return ratingPickFrom(tpl, topicOf(), myFirstName());
      };
      const drawRatingPreview = () => { const p = $('#cRatingPreview'); if (p) p.textContent = `The client will be asked: “${pickOf().question}”`; const w = $('#cRatingTopicWrap'); if (w && tplSel) w.hidden = tplSel.value !== '__custom'; };
      const fillRatingTemplates = async () => {
        await loadRatingTemplates();
        if (!tplSel || !document.body.contains(tplSel)) return;
        const cur = tplSel.value;
        tplSel.innerHTML = ratingTemplates.map(t => `<option value="${esc(t.label)}">${esc(t.label)}</option>`).join('') + '<option value="__custom">Custom…</option>';
        tplSel.value = [...tplSel.options].some(o => o.value === cur) ? cur : (ratingTemplates.find(t => t.topic === 'conversation') || ratingTemplates[0] || {}).label || '__custom';
        drawRatingPreview();
      };
      if (tplSel) { tplSel.onchange = drawRatingPreview; const ti = $('#cRatingTopic'); if (ti) ti.oninput = drawRatingPreview; drawRatingPreview(); fillRatingTemplates(); }
      const reBtn = $('#cRatingEdit');
      if (reBtn) reBtn.onclick = () => openRatingTemplateEditor(() => { fillRatingTemplates(); });
      const rtBtn = $('#cRatingLink');
      if (rtBtn) rtBtn.onclick = async () => {
        const q = ratingParams(c, pickOf(), myFirstName());
        const url = `https://forcevision.github.io/crm/rate.html?${q.toString()}`;
        try { await navigator.clipboard.writeText(url); toast('Rating link copied'); }
        catch { window.prompt('Copy the rating link:', url); }
      };
      const rsBtn = $('#cRatingSend');
      if (rsBtn) rsBtn.onclick = async () => {
        const pick = pickOf();
        const topic = pick.topic;
        const fn = myFirstName();
        const question = pick.question;
        const q = ratingParams(c, pick, fn);
        const url = `https://forcevision.github.io/crm/rate.html?${q.toString()}`;
        const greet = firstName(c) ? `Hi ${firstName(c)},` : 'Hello,';
        const text = `${greet}\n\nThank you for your time. We would love to know how we did.\n\n${question} ${url}\n\nIt takes a few seconds. Tap a face, and you are done.\n\n${sigText()}`;
        const faceUrl = n => { const qq = ratingParams(c, pick, fn); qq.set('r', n); return `https://forcevision.github.io/crm/rate.html?${qq.toString()}`; };
        const facesHtml = [[1, '😡', 'Terrible'], [2, '🙁', 'Bad'], [3, '😐', 'OK'], [4, '😀', 'Great'], [5, '🤩', 'Amazing']].map(([n, e, l]) => `<td align="center" style="padding:0 7px"><a href="${faceUrl(n)}" style="text-decoration:none"><span style="font-size:44px;line-height:1.25">${e}</span><br><span style="font-size:12.5px;color:#78909C">${l}</span></a></td>`).join('');
        const html = `<div style="margin:0;padding:0;background:#ffffff"><table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center"><table role="presentation" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%"><tr><td align="center" style="padding:18px 10px 0"><img src="https://forcevision.github.io/crm/logo-master-web.png" alt="ForceVision" width="320" style="width:320px;max-width:85%;height:auto;display:block"><div style="color:#E88828;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;padding-top:10px">Constant Vigilance. Asset Protection.</div></td></tr><tr><td style="padding:14px 10px 0"><div style="border-top:4px solid #E88828;font-size:0;line-height:0">&nbsp;</div></td></tr><tr><td style="padding:18px 10px 0"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #E3E6E8;border-radius:14px"><tr><td align="center" style="padding:30px 18px 26px;font-family:Arial,Helvetica,sans-serif"><div style="font-size:15px;color:#2D2D2D;text-align:left">${esc(greet)}</div><div style="font-size:27px;font-weight:600;color:#37474F;padding-top:14px">${esc(question)}</div><div style="font-size:15px;color:#6E6E6E;padding-top:6px">We would love to know how we did. Tap a face.</div><table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin-top:20px"><tr>${facesHtml}</tr></table><div style="font-size:13.5px;color:#6E6E6E;padding-top:16px">Tap a face to rate. You can add a comment on the page that opens.</div></td></tr></table></td></tr></table></td></tr></table><br>${sigHtml()}</div>`;
        const textNoSig = text.slice(0, text.length - sigText().length).replace(/\s+$/, '');
        const htmlNoSig = html.replace(`<br>${sigHtml()}</div>`, '</div>');
        const n = await sendEmail(rsBtn, null, c, { to: c.email, cc: '', subject: question, text, html, ratingSend: true, textNoSig, htmlNoSig });
        if (n) openContact(c.id);
      };
      // The pilot disclaimer (Dec 8, 2026): one click sends the exact email
      // Zoltan approved, with the clean one-page disclaimer PDF attached
      // (served from this site as disclaimer-pilot.pdf, so the send always
      // carries the current approved page) and the fv-open tracker pixel
      // for this send embedded in the HTML. The pixel id carries the
      // contact id (crm-c<id>-disclaimer-...); when the tracker logs the
      // open, the stamp sync writes the read stamp onto this record next
      // to the logged send. The send is the ordinary CRM email flow, so it
      // goes from the signed-in person's own mailbox and is logged here.
      const dsBtn = $('#cDisclaimerSend');
      if (dsBtn) dsBtn.onclick = async () => {
        const subject = 'Woodbine Mall pilot, the disclaimer';
        if (!(await askConfirm(`Send the pilot disclaimer to ${c.name || c.email} at ${c.email}? It goes with the one-page disclaimer PDF attached, exactly as approved, with open tracking on so the read stamp lands on this record.`))) return;
        let pdfB64 = '';
        try {
          const r = await fetch('disclaimer-pilot.pdf');
          if (!r.ok) throw new Error('fetch failed');
          const blob = await r.blob();
          pdfB64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(new Error('read failed')); fr.readAsDataURL(blob); });
          if (!pdfB64) throw new Error('read failed');
        } catch { toast('The disclaimer PDF could not be loaded, so nothing was sent.'); return; }
        const trackId = `crm-c${c.id}-disclaimer-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8)}`;
        const greet = firstName(c) ? `Hi ${firstName(c)},` : 'Hello,';
        const sender = myFirstName() || 'Zoltan';
        const text = `${greet}\n\nAs promised, here is the one page for the pilot, our disclaimer. It simply says the pilot is a free 30-day trial of our AI monitoring, that the system is an aid and not a guard service, and that your footage belongs to you. There is no contract and nothing to sign.\n\nThe disclaimer is attached. Please keep it for your files, and thank you.\n\n${sender}`;
        const html = `${bodyHtml(text)}<img src="https://forcevision-box-2.tail5f6771.ts.net:8443/fv-open/t/${trackId}.gif" width="1" height="1" alt="" style="display:none">`;
        const n = await sendEmail(dsBtn, null, c, { to: c.email, cc: '', subject, text, html, attachments: [{ filename: 'ForceVision-Pilot-Disclaimer.pdf', content_type: 'application/pdf', content_base64: pdfB64 }] });
        if (n) openContact(c.id);
      };
      // The start-up form by email (Dec 8, 2026): the same personal link
      // the copy button makes, sent in one click and logged on the record.
      // Answers land back on this record through the form's contact id.
      const sfBtn = $('#cStartUpSend');
      if (sfBtn) sfBtn.onclick = async () => {
        const q = new URLSearchParams({ c: c.id, property: c.company || '', address: fullAddress(c), name: c.name || '', title: c.title || '', phone: c.mobile || c.phone || '', email: c.email || '' });
        const url = `https://forcevision.github.io/crm/startup-form.html?${q.toString()}`;
        const greet = firstName(c) ? `Hi ${firstName(c)},` : 'Hello,';
        const sender = myFirstName() || 'The ForceVision team';
        const subject = 'Your ForceVision AI Monitoring Start-Up Form';
        const text = `${greet}\n\nBefore we set up AI monitoring at your property, we have a short questionnaire about the property, your cameras today, and what you want the monitoring to do.\n\nIt takes a few minutes, and your answers come straight to us:\n\n${url}\n\nThank you,\n${sender}\n\n${sigText()}`;
        const html = `${bodyHtml(`${greet}\n\nBefore we set up AI monitoring at your property, we have a short questionnaire about the property, your cameras today, and what you want the monitoring to do.\n\nIt takes a few minutes, and your answers come straight to us:`)}<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.45"><br><a href="${url}">Open the Start-Up Form</a><br><br>Thank you,<br>${esc(sender)}</div><br>${sigHtml()}`;
        const n = await sendEmail(sfBtn, null, c, { to: c.email, cc: '', subject, text, html });
        if (n) openContact(c.id);
      };
      fillContactForms(c);
      fillContactRatings(c);
      wireTickets(c);
    }
  }

  // ---------- Service tickets ----------
  // The pipeline on the client's record (Service-Ticket-Process.md, Dec 9,
  // 2026). Stage moves happen here; each move asks the notify function to
  // PREPARE that stage's email, which parks in ticketEmails as 'pending'.
  // Nothing sends from this screen except Zoltan's "OK go" (release), and
  // the function refuses a release from any other sign-in.
  const isReviewer = () => String(myEmail || '').toLowerCase() === REVIEWER_EMAIL;
  async function prepareTicketEmail(t, kind) {
    if (!LIVE) { toast('Demo: ticket emails are prepared only in the live CRM.'); return false; }
    try { const r = await callFn({ action: 'ticket-prepare', ticket_id: t.id, kind }); await refreshTicketEmails(); return !!(r && (r.prepared || r.email)); }
    catch (e) { toast('The email could not be prepared: ' + e.message); return false; }
  }
  async function releaseTicketEmail(emailId, btn) {
    const row = ticketEmails.find(e => e.id === emailId); if (!row) return;
    if (btn) btn.disabled = true;
    try {
      const r = await callFn({ action: 'ticket-release', ticket_email_id: emailId });
      if (r && r.sent) { row.status = 'sent'; row.sentAt = new Date().toISOString(); toast(`Sent to ${row.toEmail}`); loadAll().then(render).catch(() => {}); if (document.getElementById('tkBody')) openTicket(row.ticketId); }
      else { toast('Nothing was sent.'); if (btn) btn.disabled = false; }
    } catch (e) { toast(e.message); if (btn) btn.disabled = false; }
  }
  function wireTickets(c) {
    const el = $('#cTicketsList'); if (!el) return;
    const mine = tickets.filter(t => t.contactId === c.id);
    el.innerHTML = `<ul class="list">${mine.map(t => `<li class="row" data-ticket="${t.id}"><div class="row-main"><div class="row-title">${esc(t.subject)}</div><div class="row-sub">Ticket #${t.id} · ${esc(fmtWhen(t.createdAt))}${t.surveyRating ? ` · rated ${t.surveyRating}/5` : ''}</div></div><div class="row-meta"><span class="pill">${esc(t.stage)}</span></div></li>`).join('') || '<li class="empty">No service tickets yet.</li>'}</ul>`;
    $('#tkNewBtn').onclick = () => { $('#tkNewForm').hidden = false; $('#tk-subject').focus(); };
    $('#tkCreate').onclick = async e => {
      const subject = $('#tk-subject').value.trim();
      if (!subject) { $('#tk-subject').focus(); return toast('Write the problem in plain words first'); }
      const covers = $('#tk-covers').value.trim();
      const faults = $('#tk-faults').value.split('\n').map(s => s.trim()).filter(Boolean);
      const details = faults.map((f, i) => `${i + 1}. ${f.replace(/^\d+[.)]\s*/, '')}`).join('\n');
      const t = { contactId: c.id, subject, covers, details, stage: 'Ticket Created', technician: '', visitDay: '', activityId: null, completedAt: '', surveyDueAt: '', surveyPreparedAt: '', ratingId: null, surveyRating: null, createdAt: stamp() };
      e.target.disabled = true;
      if (LIVE) { try { [t.id] = await insertRows('service_tickets', [ticketToDb(t)]); } catch (err) { e.target.disabled = false; return failed(err); } }
      else t.id = ++uid;
      tickets.push(t);
      note(c, `Service ticket #${t.id} created: ${subject}`, null, 'log'); saveContact(c);
      const ok = await prepareTicketEmail(t, 'created');
      toast(ok ? 'Ticket created. Email 1 is prepared and waiting for Zoltan’s OK go.' : 'Ticket created.');
      openTicket(t.id);
    };
  }
  function openTicket(id) {
    const t = tickets.find(k => k.id === id); if (!t) return;
    const c = contacts.find(k => k.id === t.contactId) || {};
    const idx = TICKET_STAGES.indexOf(t.stage);
    const emails = ticketEmails.filter(e => e.ticketId === t.id).sort((a, b) => a.id - b.id);
    const emailBlock = e => `<div class="panel" style="margin-top:12px"><div class="panel-head"><h2>${esc(TICKET_KIND_LABEL[e.kind] || e.kind)}</h2>${e.status === 'sent' ? `<span class="pill">Sent ${esc(fmtWhen(e.sentAt))}</span>` : '<span class="pill">Waiting for OK go</span>'}</div>
      <p class="draft-meta">To: ${esc(e.toEmail)} · Subject: ${esc(e.subject)}${e.status === 'pending' ? ` · prepared ${esc(fmtWhen(e.preparedAt))}` : ''}</p>
      <div style="white-space:pre-wrap;font-family:'Times New Roman',Times,serif;font-size:15px;line-height:1.45;border:1px solid #E3E6E8;border-radius:10px;padding:14px">${esc(e.bodyText)}</div>
      ${e.status === 'pending' ? `<div class="actions">${isReviewer() ? `<button type="button" class="primary" data-okgo="${e.id}">OK go</button>` : '<span class="import-note">Only Zoltan can release this email.</span>'}</div>` : ''}</div>`;
    const stageAction = t.stage === 'Ticket Created' ? `
      <h3>Schedule the visit</h3>
      <div class="fields">
        <div class="field"><label for="tk-tech">Technician</label><input id="tk-tech" list="tkTeamList" value="${esc(t.technician)}" placeholder="Who is going"><datalist id="tkTeamList">${TEAM.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
        <div class="field"><label for="tk-day">Day of the visit</label><input id="tk-day" type="date" value="${esc(t.visitDay || d(1))}"></div>
      </div>
      <div class="actions"><button type="button" class="primary" id="tkSchedule">Schedule visit</button></div>
      <p class="import-note">Scheduling puts the visit on the calendar for that day and prepares Email 2, which names the day only, never a time. It parks for Zoltan's OK go.</p>`
      : t.stage === 'Scheduled' ? `
      <h3>Visit</h3><p>${esc(t.technician || 'Technician to be assigned')} · ${esc(t.visitDay ? fmtDate(t.visitDay) : '')}</p>
      <div class="actions"><button type="button" class="primary" id="tkComplete">Mark completed</button></div>
      <p class="import-note">Marking completed stamps today's date, prepares Email 3, and starts the 2-day count to the survey email.</p>`
      : t.stage === 'Completed' ? `<h3>Survey</h3><p>Completed ${esc(fmtWhen(t.completedAt))}. Email 4 (the survey) is prepared on ${esc(t.surveyDueAt ? fmtWhen(t.surveyDueAt) : '')} and parks here for Zoltan's OK go.</p>`
      : t.stage === 'Survey' ? `<h3>Survey</h3><p>${t.surveyRating ? `Rated ${t.surveyRating} out of 5.` : 'The survey email is waiting for OK go below, or has gone out and the rating has not come back yet.'}</p>`
      : `<h3>Review Asked</h3><p>The client rated the service 5 out of 5. Email 5 (thank you + Google review) is ${emails.some(e => e.kind === 'review' && e.status === 'sent') ? 'sent' : 'prepared below, waiting for OK go'}.</p>`;
    openDrawer(`Ticket #${t.id} · ${c.company || ''}`, `
    <div id="tkBody">
      <p class="draft-meta">${esc(c.company || '')}${c.name ? ' · ' + esc(c.name) : ''} · opened ${esc(fmtWhen(t.createdAt))}</p>
      <div class="stage-bar">${TICKET_STAGES.map((s, i) => `<button disabled class="${s === t.stage ? 'current' : i < idx ? 'done' : ''}">${s}</button>`).join('')}</div>
      <h3>The problem</h3>
      <p><b>${esc(t.subject)}</b></p>
      <p style="white-space:pre-wrap">${esc(t.details)}</p>
      <div class="note-add"><input id="tkFaultText" placeholder="Add another fault to this ticket" aria-label="Add another fault"><button class="secondary" id="tkAddFault">Add</button></div>
      ${stageAction}
      ${emails.map(emailBlock).join('')}
      <div class="actions"><button type="button" class="secondary" id="tkBack">Back to ${esc(c.name || 'the client')}</button></div>
    </div>`, c.id ? { contact: c.id } : {});
    $('#tkBack').onclick = () => c.id ? openContact(c.id) : closeDrawer();
    const addFault = async () => {
      const inp = $('#tkFaultText'); const text = inp.value.trim(); if (!text) return;
      const n = (String(t.details).match(/^\d+\./gm) || []).length + 1;
      t.details = (t.details ? t.details + '\n' : '') + `${n}. ${text}`;
      await saveTicket(t);
      if (c.id) { note(c, `Fault added to ticket #${t.id}: ${text}`, null, 'log'); saveContact(c); }
      toast('Fault added to the ticket'); openTicket(t.id);
    };
    $('#tkAddFault').onclick = addFault;
    $('#tkFaultText').onkeydown = e => { if (e.key === 'Enter') addFault(); };
    const schBtn = $('#tkSchedule');
    if (schBtn) schBtn.onclick = async e => {
      const tech = $('#tk-tech').value.trim(), day = $('#tk-day').value;
      if (!tech) { $('#tk-tech').focus(); return toast('Assign the technician first'); }
      if (!day) { $('#tk-day').focus(); return toast('Pick the day of the visit'); }
      e.target.disabled = true;
      const start = new Date(`${day}T09:00`);
      const a = { id: null, dealId: null, kind: 'meeting', title: `Service visit: ${c.company || ''}`, startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 3600000).toISOString(), location: fullAddress(c) || '', details: `Service ticket #${t.id}: ${t.subject}\nTechnician: ${tech}`, assignees: TEAM.includes(tech) ? [tech] : [], inviteCustomer: false, customerEmail: '', remind: null, logged: false, done: false, status: 'scheduled', createdBy: me || '', createdAt: stamp() };
      if (LIVE) { try { [a.id] = await insertRows('activities', [{ ...actToDb(a), created_by: me || '' }]); } catch (err) { e.target.disabled = false; return failed(err); } }
      else a.id = ++uid;
      acts.push(a);
      t.technician = tech; t.visitDay = day; t.activityId = a.id; t.stage = 'Scheduled';
      await saveTicket(t);
      if (c.id) { note(c, `Ticket #${t.id} scheduled: ${tech} on ${day}`, null, 'log'); saveContact(c); }
      const ok = await prepareTicketEmail(t, 'scheduled');
      toast(ok ? 'Visit scheduled. Email 2 is prepared and waiting for Zoltan’s OK go.' : 'Visit scheduled.');
      render(); openTicket(t.id);
    };
    const cmpBtn = $('#tkComplete');
    if (cmpBtn) cmpBtn.onclick = async e => {
      e.target.disabled = true;
      t.stage = 'Completed'; t.completedAt = new Date().toISOString(); t.surveyDueAt = new Date(Date.now() + 2 * DAY).toISOString();
      await saveTicket(t);
      if (c.id) { note(c, `Ticket #${t.id} completed`, null, 'log'); saveContact(c); }
      const ok = await prepareTicketEmail(t, 'completed');
      toast(ok ? 'Ticket completed. Email 3 is prepared and waiting for Zoltan’s OK go.' : 'Ticket completed.');
      render(); openTicket(t.id);
    };
  }

  // ---------- Contact attachments ----------
  // Files live in the private attachments bucket under <companyId>/contact-<id>/; rows in public.attachments say what belongs to whom.
  function wireAttachments(c) {
    const list = $('#cAttachList'); if (!list) return;
    const human = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
    // ---------- Which file is the proposal (Dec 10, 2026) ----------
    // Zoltan's rule: no filename guessing. Any attached file gets a "Use as
    // proposal" tap; the tap writes a marker note on the record ("Proposal
    // file: [id] name", newest wins) and that file is the proposal from then
    // on, whatever its name. The old filename match stays only as a fallback
    // for records marked before this existed.
    const proposalMarkId = () => { const m = (c.log || []).filter(n => String(n.text || '').startsWith('Proposal file:')).sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).pop(); if (!m) return null; const mm = String(m.text).match(/\[(\d+)\]/); return mm ? +mm[1] : null; };
    const proposalFileFor = rows => { const id = proposalMarkId(); if (id != null) { const f = rows.find(r => r.id === id); if (f) return f; } return [...rows].reverse().find(r => String(r.name || '').includes('Proposal')) || null; };
    const draw = rows => {
      const markedId = proposalMarkId(); const isProposalDoc = r => /proposal/i.test(String(r.name || '')) || /QT-\d{3,}/i.test(String(r.name || ''));
      list.innerHTML = rows.length ? `<ul class="list">${rows.map(r => `<li class="row"><div class="row-main"><div class="row-title">${esc(r.name)}</div><div class="row-sub num">${human(r.size || 0)}</div></div><div class="row-meta">${r.id === markedId ? '<span class="pill blue">Proposal</span>' : isProposalDoc(r) ? `<button class="secondary" data-att-proposal="${r.id}" title="Make this file the proposal for this record. The Proposal section below then works from this file, whatever its name is.">Use as proposal</button>` : ''} <button class="secondary" data-att-open="${r.id}">Open</button> <button class="secondary" data-att-del="${r.id}">Remove</button></div></li>`).join('')}</ul>` : '<p class="empty">No files attached yet.</p>';
      list.querySelectorAll('[data-att-open]').forEach(b => b.onclick = async () => { const r = rows.find(k => k.id === +b.dataset.attOpen); const { data, error } = await sb.storage.from('attachments').createSignedUrl(r.path, 3600); if (error) return failed(error); window.open(data.signedUrl, '_blank'); });
      list.querySelectorAll('[data-att-del]').forEach(b => b.onclick = async () => { const r = rows.find(k => k.id === +b.dataset.attDel); if (!confirm('Remove ' + r.name + '?')) return; const { error } = await sb.storage.from('attachments').remove([r.path]); if (error) return failed(error); const d = await sb.from('attachments').delete().eq('id', r.id); if (d.error) return failed(d.error); toast('File removed'); load(); });
      list.querySelectorAll('[data-att-proposal]').forEach(b => b.onclick = () => { const r = rows.find(k => k.id === +b.dataset.attProposal); if (!r) return; note(c, `Proposal file: [${r.id}] ${r.name}`, null, 'log'); saveContact(c); toast('Set as the proposal'); draw(rows); });
      drawProposal(rows);
    };
    // ---------- Proposal send (Dec 9, 2026; marking Dec 10, 2026) ----------
    // The Proposal group appears when this record has a proposal file: the
    // file marked with "Use as proposal" (a "Proposal file:" note, newest
    // wins), or, for older records, the newest file whose name contains
    // "Proposal". The email send also needs a note starting "Proposal cover
    // note:"; the note is the whole email (see parseCoverNote below for how
    // subject and body are taken from it). The group also carries the "Put
    // in pipeline" tap, which needs no cover note.
    // Nothing about any client is written in the code; it all comes from
    // the record. The send goes through sendEmail with the PDF attached,
    // so it passes the same review as every other CRM email.
    // The cover note is the whole email. Canonical format (the note box is
    // a single-line field, so line breaks do not survive storage): the
    // note is one line of segments split by "¶" markers: the first
    // segment is the subject, the rest are the body paragraphs, in order,
    // word for word as written. The body is rejoined with a blank line
    // between paragraphs. If a cover note has no markers (an earlier
    // collapsed copy), the fallback splits it at the body's greeting
    // ("Hello ..."): the subject runs from the prefix to the greeting and
    // the body is the rest, as one paragraph.
    // Ethan's signature, display copy (Dec 9, 2026): the proposal email is
    // sent by the server from Ethan's mailbox (function action
    // 'proposal-email'), which appends Ethan's signature itself. These two
    // constants mirror the function's ETHAN_SIG_TEXT / ETHAN_SIG_HTML word
    // for word, and are used ONLY to render the review window, so what
    // Zoltan reviews is exactly what the client receives. The payload sent
    // to the server carries NO signature, so it is never doubled.
    const ETHAN_SIG_TEXT = 'Ethan Blake\nExecutive Assistant to the Owner | ForceVision\n2390 Prospect St, Burlington, ON L7R 2A8\nT: (289) 288-3954 | E: ethan.blake@forcevision.ca\nwww.forcevision.ca\nConstant Vigilance. Asset Protection.';
    const ETHAN_SIG_HTML = `<div style="font-family: 'Times New Roman', Times, serif; font-size: 10pt; color: #000000; line-height: 1.2"><img style="max-width: 160px; height: auto; display: block; margin: 2px 0" src="https://forcevision-box-2.tail5f6771.ts.net:8443/fv-open/logo-email-e88828.png" alt="ForceVision" />
<div style="border-top: 2px solid #E88828; margin: 3px 0 0; font-size: 2px; line-height: 2px;">&nbsp;</div>
<strong style="font-size: 12pt">Ethan Blake</strong><br /><span style="color: #E88828"><strong>EXECUTIVE ASSISTANT TO THE OWNER | FORCEVISION</strong></span>
<div style="margin-top: 2px"><span style="color: #E88828">•</span> 2390 Prospect St. Burlington On. L7R 2A8<br /><span style="color: #E88828">•</span> T: (289) 288-3954 | E: ethan.blake@forcevision.ca<br /><span style="color: #E88828">•</span> <span style="color: #E88828">www.forcevision.ca</span></div>
<div style="color: #808080; margin-top: 2px"><em>Constant Vigilance. Asset Protection.</em></div>
<div style="margin-top: 2px"><a href="https://forcevision.ca" style="text-decoration: none"><strong style="color: #C00000">24/7 AI Monitoring</strong> <span style="color: #333333; font-size: 9pt">by ForceVision</span></a></div>
<div style="border-top: 1px dashed #808080; margin: 4px 0; font-size: 0; line-height: 0"></div>
<span style="font-size: 8pt; color: #808080"><strong>CONFIDENTIALITY &amp; SECURITY NOTICE:</strong> This email and any attachments are intended solely for the named recipient(s) and may contain confidential, proprietary, personal, or security-sensitive information. Unauthorized access, use, copying, or disclosure is prohibited. If you received this email in error, please notify the sender immediately and delete the message and attachments without retaining or distributing copies.</span></div>`;
    const parseCoverNote = noteText => {
      const raw = String(noteText || '').slice('Proposal cover note:'.length);
      if (raw.includes('¶')) {
        const segs = raw.split('¶').map(s => s.trim()).filter(Boolean);
        return { subject: segs[0] || '', text: segs.slice(1).join('\n\n') };
      }
      const flat = raw.replace(/^\s+/, '');
      const gi = flat.indexOf('Hello ');
      if (gi > 0) return { subject: flat.slice(0, gi).replace(/\s+/g, ' ').trim(), text: flat.slice(gi).replace(/\s+$/, '') };
      const cut = flat.indexOf('\n');
      return { subject: (cut < 0 ? flat : flat.slice(0, cut)).trim(), text: (cut < 0 ? '' : flat.slice(cut + 1)).replace(/^\s+/, '').replace(/\s+$/, '') };
    };
    const drawProposal = rows => {
      const sec = $('#cProposalSection'); if (!sec) return;
      const cover = (c.log || []).filter(n => String(n.text || '').startsWith('Proposal cover note:')).sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).pop();
      const file = proposalFileFor(rows);
      if (!file) { sec.innerHTML = ''; return; }
      // Put in pipeline (Dec 10, 2026): one tap, pick the stage, the deal is
      // created in the background. No form. If this contact already has an
      // open deal, the section says so instead of making a duplicate.
      const openDeal = deals.filter(x => x.contactId === c.id && !x.archived && OPEN.includes(x.stage)).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0];
      const pipelineHtml = openDeal
        ? `<p class="draft-meta">In the pipeline: ${esc(openDeal.title)} (${esc(openDeal.stage)}).</p>`
        : `<div class="actions"><button type="button" class="secondary" id="cPipelineBtn" title="Creates a deal for this contact in the pipeline, at the stage you pick next. No form to fill in. The deal value starts at $0 and can be set on the deal itself.">Put in pipeline</button></div><div id="cPipelineStages" hidden><p class="draft-meta">Pick the stage:</p><div class="actions">${STAGES.map(s => `<button type="button" class="secondary" data-pipeline-stage="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
      const sendHtml = cover
        ? (c.email ? '<div class="actions"><button type="button" class="primary" id="cProposalSend" title="Opens a review of the proposal email first: who it goes to, that it comes from Ethan Blake, the subject, the whole cover note, and the proposal PDF named as the attachment. Nothing sends until you press Send it in the review.">Send the proposal by email</button></div>' : '<p class="draft-meta">No email address on this record, so there is no email button.</p>')
        : '<p class="draft-meta">To email this proposal, add a note that starts with "Proposal cover note:" and holds the email wording.</p>';
      sec.innerHTML = `<h3>Proposal</h3><p class="draft-meta">Blue buttons send an email, after you review it. This one goes out from Ethan Blake, with Zoltan and support copied.</p><p class="draft-meta">File: ${esc(file.name)}</p>${sendHtml}${pipelineHtml}`;
      const pipeBtn = sec.querySelector('#cPipelineBtn');
      if (pipeBtn) pipeBtn.onclick = () => { const box = sec.querySelector('#cPipelineStages'); if (box) { box.hidden = false; pipeBtn.disabled = true; } };
      sec.querySelectorAll('[data-pipeline-stage]').forEach(b => b.onclick = async () => {
        const stage = b.dataset.pipelineStage;
        const base = (c.company || c.name || '').trim();
        const title = base ? `${base} - Proposal` : 'Proposal';
        const nd = { id: null, contactId: c.id, owner: TEAM[0], title, site: [c.address, c.city].filter(Boolean).join(', '), needs: '', value: 0, stage, nextAction: stage === 'Proposal sent' ? 'Follow up on proposal' : '', followUp: '', proposal: '', notes: [] };
        if (LIVE) { sec.querySelectorAll('[data-pipeline-stage]').forEach(x => x.disabled = true); try { [nd.id] = await insertRows('deals', [dealToDb(nd)]); } catch (err) { sec.querySelectorAll('[data-pipeline-stage]').forEach(x => x.disabled = false); return failed(err); } } else nd.id = ++uid;
        deals.push(nd);
        note(c, `Put in the pipeline: "${title}" created at stage ${stage}, from the proposal file ${file.name}.`, null, 'log'); saveContact(c);
        toast('In the pipeline'); openContact(c.id);
      });
      const btn = sec.querySelector('#cProposalSend'); if (!btn) return;
      btn.onclick = async () => {
        const { subject, text } = parseCoverNote(cover.text);
        if (!subject || !text) { toast('The cover note needs a subject and a body that starts with the greeting'); return; }
        let pdfB64 = '';
        try {
          const { data, error } = await sb.storage.from('attachments').download(file.path);
          if (error || !data) throw new Error('download failed');
          pdfB64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(new Error('read failed')); fr.readAsDataURL(data); });
          if (!pdfB64) throw new Error('read failed');
        } catch { toast('The proposal file could not be loaded, so nothing was sent.'); return; }
        // The proposal goes out from Ethan's mailbox (Zoltan's plan, Dec 9,
        // 2026): the payload carries the cover note with NO signature and
        // routes to the function's 'proposal-email' action, which appends
        // Ethan's signature and sends from ethan.blake@forcevision.ca with
        // Zoltan and support copied. The review shows Ethan as the sender
        // and renders the display copy (cover note + Ethan's signature), so
        // what is reviewed is exactly what the client receives.
        const n = await sendEmail(btn, null, c, { to: c.email, cc: 'zoltan@forcevision.ca, support@forcevision.ca', subject, text, html: bodyHtml(text), attachments: [{ filename: file.name, content_type: file.mime || 'application/pdf', content_base64: pdfB64 }], action: 'proposal-email', fromLabel: 'Ethan Blake <ethan.blake@forcevision.ca>', displayText: `${text}\n\n${ETHAN_SIG_TEXT}`, displayHtml: `${bodyHtml(text)}<br>${ETHAN_SIG_HTML}` });
        if (!n) return;
        note(c, `Proposal emailed to ${c.email}: "${subject}" with ${file.name} attached`, null, 'log'); saveContact(c); openContact(c.id);
      };
    };
    const load = async () => { if (!LIVE) { draw([]); return; } const { data, error } = await sb.from('attachments').select('*').eq('contact_id', c.id).order('created_at'); if (error) { list.innerHTML = '<p class="empty">Files could not be loaded.</p>'; return; } draw(data || []); };
    load();
    const btn = $('#cAttachAdd'); if (btn) btn.onclick = async () => {
      const f = $('#cAttachFile').files[0]; if (!f) { toast('Choose a file first'); return; }
      if (!LIVE || !companyId) { toast('Not connected'); return; }
      btn.disabled = true;
      const safe = f.name.replace(/[^\w.\-]+/g, '_');
      const path = `${companyId}/contact-${c.id}/${Date.now()}-${safe}`;
      const up = await sb.storage.from('attachments').upload(path, f, { contentType: f.type || 'application/octet-stream' });
      if (up.error) { btn.disabled = false; return failed(up.error); }
      const ins = await sb.from('attachments').insert({ company_id: companyId, contact_id: c.id, path, name: f.name, size: f.size, mime: f.type || '', created_by: myEmail });
      btn.disabled = false;
      if (ins.error) return failed(ins.error);
      toast('File attached'); load();
    };
  }

  // ---------- Invoices ----------
  // Built into the CRM, no paid service. Numbers (FV-0001, ...) come from the database so two people never get the same one.
  // Amounts only come from the deal value or what someone types. Nothing is deleted: an invoice is voided instead.
  let invFilter = 'all';
  const round2 = n => Math.round((+n || 0) * 100) / 100;
  const invFromDb = r => ({ id: r.id, dealId: r.deal_id, contactId: r.contact_id, number: r.number, issueDate: r.issue_date || '', dueDate: r.due_date || '', status: r.status, items: r.items || [], taxRate: r.tax_rate == null ? 13 : +r.tax_rate, notes: r.notes || '', sentAt: r.sent_at, paidAt: r.paid_at, createdAt: r.created_at, createdBy: r.created_by || '', updatedBy: r.updated_by || '', updatedAt: r.updated_at || '' });
  const invToDb = v => ({ deal_id: v.dealId || null, contact_id: v.contactId || null, number: v.number, issue_date: v.issueDate || d(0), due_date: v.dueDate || null, status: v.status, items: v.items, tax_rate: v.taxRate, notes: v.notes, sent_at: v.sentAt || null, paid_at: v.paidAt || null, ...(companyId ? { company_id: companyId } : {}) });
  const settingsFromDb = r => ({ businessName: r.business_name, address: r.address, phone: r.phone, hstNumber: r.hst_number || '', paymentInstructions: r.payment_instructions || '', daysToPay: r.days_to_pay ?? 30, nextNumber: r.next_number || 1 });
  const settingsToDb = s => ({ business_name: s.businessName, address: s.address, phone: s.phone, hst_number: s.hstNumber, payment_instructions: s.paymentInstructions, days_to_pay: s.daysToPay });
  function invCalc(v) {
    const lines = v.items.map(i => round2((+i.qty || 0) * (+i.price || 0)));
    const sub = round2(lines.reduce((a, b) => a + b, 0)), tax = round2(sub * (+v.taxRate || 0) / 100);
    return { lines, sub, tax, total: round2(sub + tax) };
  }
  const invOverdue = v => v.status === 'Sent' && v.dueDate && daysFrom(v.dueDate) < 0;
  const invPill = v => invOverdue(v) ? `<span class="pill red">Overdue ${-daysFrom(v.dueDate)}d</span>` : `<span class="pill ${{ Sent: 'blue', Paid: 'green' }[v.status] || ''}">${esc(v.status)}</span>`;
  const invDeal = v => deals.find(x => x.id === v.dealId);
  const invContact = v => contacts.find(k => k.id === v.contactId) || (invDeal(v) ? contactOf(invDeal(v)) : {});
  const longDate = iso => iso ? new Date(localDay(iso) + 'T00:00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  const invRow = v => `<li class="row" data-inv="${v.id}"><div class="row-main"><div class="row-title">${esc(v.number)}</div><div class="row-sub">Issued ${fmtDate(v.issueDate)}${v.dueDate ? ` · due ${fmtDate(v.dueDate)}` : ''}</div></div><div class="row-meta"><b class="num">${money2(invCalc(v).total)}</b> ${invPill(v)}</div></li>`;
  function invoiceSection(x, won) {
    const list = invoices.filter(v => v.dealId === x.id).sort((a, b) => b.id - a.id);
    return `<h3>Invoices</h3>
      ${won && !list.length ? '<p class="draft-meta">This deal is won. Invoice the customer from here.</p>' : ''}
      <ul class="list act-list">${list.map(invRow).join('') || '<li class="empty">No invoices yet.</li>'}</ul>
      <div class="actions"><button class="${won ? 'primary' : 'secondary'}" id="addInvoice">+ Invoice</button></div>`;
  }
  const br = s => esc(s).replace(/\n/g, '<br>');
  // One layout for the printed invoice and the emailed one (inline styles so email apps keep them).
  function invoiceDoc(v) {
    const s = invSettings, c = invContact(v), x = invDeal(v), t = invCalc(v);
    const cell = 'padding:8px 10px;border-bottom:1px solid #e2e6ea;', head = 'font-size:12px;color:#5d6b78;font-weight:700;';
    return `<div class="inv-doc" style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.45;color:#16202a;max-width:720px">
      <table role="presentation" style="width:100%;border-collapse:collapse"><tr>
        <td style="vertical-align:top;padding:0"><div style="font-size:20px;font-weight:700">${esc(s.businessName)}</div><div style="color:#5d6b78">${br(s.address)}${s.phone ? `<br>${esc(s.phone)}` : ''}${s.hstNumber ? `<br>HST # ${esc(s.hstNumber)}` : ''}</div></td>
        <td style="vertical-align:top;text-align:right;padding:0"><div style="font-size:22px;font-weight:700;letter-spacing:.04em">${v.status === 'Void' ? 'VOID INVOICE' : 'INVOICE'}</div><div><b>${esc(v.number)}</b></div><div style="color:#5d6b78">Date: <span style="white-space:nowrap">${esc(longDate(v.issueDate))}</span>${v.dueDate ? `<br>Due: <span style="white-space:nowrap">${esc(longDate(v.dueDate))}</span>` : ''}</div></td>
      </tr></table>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin-top:22px"><tr>
        <td style="vertical-align:top;padding:0"><div style="font-size:12px;font-weight:700;color:#5d6b78;text-transform:uppercase;letter-spacing:.05em">Bill to</div><div>${[c.company && `<b>${esc(c.company)}</b>`, esc(c.name), br(fullAddress(c)), esc(c.email)].filter(Boolean).join('<br>')}</div></td>
        ${x && x.site ? `<td style="vertical-align:top;padding:0;text-align:right"><div style="font-size:12px;font-weight:700;color:#5d6b78;text-transform:uppercase;letter-spacing:.05em">Job site</div><div>${br(x.site)}</div></td>` : ''}
      </tr></table>
      <table style="width:100%;border-collapse:collapse;margin-top:22px">
        <thead><tr style="background:#f3f5f7"><th style="${cell}${head}text-align:left">Description</th><th style="${cell}${head}text-align:right">Qty</th><th style="${cell}${head}text-align:right">Unit price</th><th style="${cell}${head}text-align:right">Amount</th></tr></thead>
        <tbody>${v.items.map((i, k) => `<tr><td style="${cell}">${br(i.desc)}</td><td style="${cell}text-align:right">${esc(+i.qty || 0)}</td><td style="${cell}text-align:right;white-space:nowrap">${money2(+i.price || 0)}</td><td style="${cell}text-align:right;white-space:nowrap">${money2(t.lines[k])}</td></tr>`).join('')}</tbody>
      </table>
      <table role="presentation" style="width:auto;margin:12px 0 0 auto;border-collapse:collapse;min-width:260px">
        <tr><td style="padding:4px 10px">Subtotal</td><td style="padding:4px 10px;text-align:right;white-space:nowrap">${money2(t.sub)}</td></tr>
        <tr><td style="padding:4px 10px">HST (${esc(+v.taxRate || 0)}%)</td><td style="padding:4px 10px;text-align:right;white-space:nowrap">${money2(t.tax)}</td></tr>
        <tr><td style="padding:8px 10px;font-weight:700;border-top:2px solid #16202a">Total (CAD)</td><td style="padding:8px 10px;text-align:right;font-weight:700;border-top:2px solid #16202a;white-space:nowrap">${money2(t.total)}</td></tr>
        ${v.status === 'Paid' ? `<tr><td colspan="2" style="padding:6px 10px;text-align:right;color:#1d7a46;font-weight:700">Paid${v.paidAt ? ` on ${esc(longDate(v.paidAt))}` : ''}</td></tr>` : ''}
      </table>
      ${s.paymentInstructions && v.status !== 'Paid' && v.status !== 'Void' ? `<div style="margin-top:22px"><div style="font-size:12px;font-weight:700;color:#5d6b78;text-transform:uppercase;letter-spacing:.05em">How to pay</div><div>${br(s.paymentInstructions)}</div></div>` : ''}
      ${v.notes ? `<div style="margin-top:16px"><div style="font-size:12px;font-weight:700;color:#5d6b78;text-transform:uppercase;letter-spacing:.05em">Notes</div><div>${br(v.notes)}</div></div>` : ''}
      <p style="margin-top:28px;color:#5d6b78;font-size:13px">Thank you for your business.</p>
    </div>`;
  }
  function invoiceText(v) {
    const s = invSettings, c = invContact(v), t = invCalc(v);
    return [`${s.businessName}`, s.address, s.phone, s.hstNumber ? `HST # ${s.hstNumber}` : '', '',
      `INVOICE ${v.number}`, `Date: ${longDate(v.issueDate)}`, v.dueDate ? `Due: ${longDate(v.dueDate)}` : '', '',
      'Bill to:', c.company, c.name, fullAddress(c), '',
      ...v.items.map((i, k) => `${i.desc}: ${+i.qty || 0} x ${money2(+i.price || 0)} = ${money2(t.lines[k])}`), '',
      `Subtotal: ${money2(t.sub)}`, `HST (${+v.taxRate || 0}%): ${money2(t.tax)}`, `Total (CAD): ${money2(t.total)}`,
      s.paymentInstructions ? `\nHow to pay:\n${s.paymentInstructions}` : '', v.notes ? `\nNotes:\n${v.notes}` : ''].filter(l => l !== undefined && l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  // Printable view: a full-page invoice on screen with Print / Save as PDF; only the invoice prints (no popup window needed).
  function openPrint(v) {
    const el = $('#printArea');
    el.innerHTML = `<div class="print-tools"><button class="primary" id="printNow">Print / Save as PDF</button><button class="secondary" id="printClose">Close</button><span class="print-hint">In the print box, choose "Save as PDF" to keep a copy.</span></div><div class="print-page">${invoiceDoc(v)}</div>`;
    el.hidden = false; document.body.classList.add('printing');
    $('#printClose').onclick = closePrint;
    $('#printNow').onclick = () => { try { window.print(); } catch { toast('Use your browser menu to print'); } };
    setTimeout(() => { try { window.print(); } catch { /* the page stays open to print from the menu */ } }, 60);
  }
  function closePrint() { $('#printArea').hidden = true; $('#printArea').innerHTML = ''; document.body.classList.remove('printing'); }

  function openInvoice(id, dealId) {
    const rec = id ? invoices.find(v => v.id === id) : null;
    const deal = deals.find(x => x.id === (rec ? rec.dealId : dealId));
    if (!rec && !deal) return;
    const v = rec ? { ...rec, items: rec.items.map(i => ({ ...i })) } : { id: null, dealId: deal.id, contactId: deal.contactId, number: '', issueDate: d(0), dueDate: d(+invSettings.daysToPay || 0), status: 'Draft', items: [{ desc: deal.title, qty: 1, price: +deal.value || 0 }], taxRate: 13, notes: '', sentAt: null, paidAt: null };
    const c = invContact(v);
    const locked = v.status === 'Paid' || v.status === 'Void', dis = locked ? 'disabled' : '';
    const itemRow = i => `<div class="inv-item"><input class="it-desc" aria-label="Description" placeholder="Description" value="${esc(i.desc)}" ${dis}><input class="it-qty" aria-label="Quantity" placeholder="Qty" type="number" min="0" step="any" value="${esc(i.qty)}" ${dis}><input class="it-price" aria-label="Unit price" placeholder="Unit price" type="number" min="0" step="0.01" value="${esc(i.price)}" ${dis}><span class="it-total num"></span>${locked ? '<span></span>' : '<button type="button" class="icon it-del" aria-label="Remove line" title="Remove line">✕</button>'}</div>`;
    openDrawer(rec ? `Invoice ${rec.number}` : 'New invoice', `
      <p class="draft-meta">${deal ? esc(deal.title) + ' · ' : ''}${rec ? `${invPill(rec)}${rec.createdAt ? ` · created ${fmtWhen(rec.createdAt)}${rec.createdBy ? ` by ${esc(nameOf(rec.createdBy))}` : ''}` : ''}${rec.sentAt ? ` · sent ${fmtWhen(rec.sentAt)}` : ''}${rec.paidAt ? ` · paid ${fmtWhen(rec.paidAt)}` : ''}` : 'The invoice number is given when you save.'}</p>
      ${invSettings.hstNumber ? '' : '<p class="arch-note">No HST registration number in Invoice settings, so it is left off the invoice.</p>'}
      ${v.status === 'Void' ? '<p class="arch-note">This invoice is void. It is kept for the record.</p>' : ''}
      ${connectBox()}
      <h3>Bill to</h3>
      <div class="static">${[c.company && `<b>${esc(c.company)}</b>`, esc(c.name), br(fullAddress(c)), esc(c.email)].filter(Boolean).join('<br>') || 'No customer on this deal.'}</div>
      ${c.email ? '' : '<p class="import-note">Add an email to this contact to email the invoice.</p>'}
      <form id="invForm" class="fields" style="margin-top:14px">
        <div class="field"><label for="i-issue">Invoice date</label><input id="i-issue" type="date" value="${esc(v.issueDate)}" ${dis}></div>
        <div class="field"><label for="i-due">Due date</label><input id="i-due" type="date" value="${esc(v.dueDate)}" ${dis}></div>
        <div class="field full"><label>Line items</label>
          <div class="inv-item inv-head" aria-hidden="true"><span>Description</span><span>Qty</span><span>Unit price</span><span>Amount</span><span></span></div>
          <div id="invItems">${v.items.map(itemRow).join('')}</div>
          ${locked ? '' : '<div><button type="button" class="secondary" id="addItem">+ Line</button></div>'}</div>
        <div class="field"><label for="i-tax">HST %</label><input id="i-tax" type="number" min="0" max="100" step="0.01" value="${esc(v.taxRate)}" ${dis}></div>
        <div class="field full"><div class="inv-totals num" id="invTotals"></div></div>
        <div class="field full"><label for="i-notes">Notes on the invoice (optional)</label><textarea id="i-notes" ${dis}>${esc(v.notes)}</textarea></div>
      </form>
      <div class="actions">
        ${locked ? '' : `<button class="primary" id="invSave">${v.status === 'Draft' ? 'Save draft' : 'Save changes'}</button>`}
        <button class="secondary" id="invPrint">Print / Save as PDF</button>
        ${v.status === 'Void' || !c.email ? '' : `<button class="secondary" id="invEmail">${v.status === 'Draft' ? 'Email invoice' : 'Email again'}</button>`}
        ${rec && (v.status === 'Draft' || v.status === 'Sent') ? '<button class="secondary" id="invPaid">Mark paid</button>' : ''}
        ${rec && v.status === 'Paid' ? '<button class="secondary" id="invUnpaid">Mark unpaid</button>' : ''}
        ${rec && v.status !== 'Void' && v.status !== 'Paid' ? '<button class="secondary danger" id="invVoid">Void</button>' : ''}
        ${deal ? '<button class="secondary" id="invDeal">Open deal</button>' : ''}
      </div>`);
    const readItems = () => [...document.querySelectorAll('#invItems .inv-item')].map(r => ({ desc: r.querySelector('.it-desc').value.trim(), qty: r.querySelector('.it-qty').value === '' ? 0 : +r.querySelector('.it-qty').value, price: r.querySelector('.it-price').value === '' ? 0 : round2(r.querySelector('.it-price').value) }));
    const read = () => { if (locked) return; v.items = readItems(); v.issueDate = $('#i-issue').value || d(0); v.dueDate = $('#i-due').value; v.taxRate = $('#i-tax').value === '' ? 0 : +$('#i-tax').value; v.notes = $('#i-notes').value.trim(); };
    const recalc = () => {
      const items = locked ? v.items : readItems(), t = invCalc({ items, taxRate: locked ? v.taxRate : +$('#i-tax').value || 0 });
      document.querySelectorAll('#invItems .it-total').forEach((el, k) => { el.textContent = money2(t.lines[k] || 0); });
      $('#invTotals').innerHTML = `<div><span>Subtotal</span><span>${money2(t.sub)}</span></div><div><span>HST (${esc(locked ? v.taxRate : +$('#i-tax').value || 0)}%)</span><span>${money2(t.tax)}</span></div><div class="inv-grand"><span>Total (CAD)</span><span>${money2(t.total)}</span></div>`;
    };
    recalc();
    const wireItems = () => document.querySelectorAll('#invItems .it-del').forEach(b => b.onclick = () => { if (document.querySelectorAll('#invItems .inv-item').length < 2) { toast('An invoice needs at least one line'); return; } b.closest('.inv-item').remove(); recalc(); });
    wireItems();
    if (!locked) {
      $('#invForm').oninput = recalc;
      $('#addItem').onclick = () => { $('#invItems').insertAdjacentHTML('beforeend', itemRow({ desc: '', qty: 1, price: '' })); wireItems(); recalc(); $('#invItems .inv-item:last-child .it-desc').focus(); };
    }
    const logDeal = text => { if (!deal) return; note(deal, text); saveDeal(deal); };
    const saveRec = async r => { if (!LIVE) return true; const { error } = await sb.from('invoices').update(invToDb(r)).eq('id', r.id); if (error) { failed(error); return false; } r.updatedBy = myEmail; r.updatedAt = stamp(); return true; };
    // Saves the form. A new invoice gets its number here. Returns the saved invoice, or null.
    let cur = rec;
    async function persist(btn) {
      if (locked) return cur;
      read();
      if (!v.items.length || v.items.some(i => !i.desc)) { toast('Each line needs a description'); return null; }
      if (v.items.some(i => i.qty < 0 || i.price < 0) || v.taxRate < 0) { toast('Amounts cannot be negative'); return null; }
      if (v.dueDate && v.dueDate < v.issueDate) { toast('The due date is before the invoice date'); return null; }
      if (!cur) {
        if (btn) btn.disabled = true;
        try {
          if (LIVE) {
            const { data, error } = await sb.rpc('crm_next_invoice_number', { company: companyId }); if (error) throw error;
            v.number = data; v.createdBy = myEmail;
            [v.id] = await insertRows('invoices', [invToDb(v)]);
          } else { v.number = `FV-${String(invSettings.nextNumber++).padStart(4, '0')}`; v.id = ++uid; v.createdBy = me || ''; }
        } catch (err) { if (btn) btn.disabled = false; failed(err); return null; }
        if (btn) btn.disabled = false;
        v.createdAt = stamp(); invoices.push(v); cur = v;
        logDeal(`Invoice ${v.number} created, ${money2(invCalc(v).total)}`);
        return cur;
      }
      Object.assign(cur, v, { id: cur.id, number: cur.number });
      return (await saveRec(cur)) ? cur : null;
    }
    const reopen = r => { render(); openInvoice(r.id); };
    if (!locked) $('#invSave').onclick = async e => { const r = await persist(e.target); if (r) { toast(`Invoice ${r.number} saved`); reopen(r); } };
    $('#invPrint').onclick = async e => { const r = await persist(e.target); if (!r) return; if (!rec) reopen(r); openPrint(r); };
    if ($('#invEmail')) {
      wireConnect(() => $('#invEmail').click());
      $('#invEmail').onclick = async e => {
        const r = await persist(e.target); if (!r) return;
        if (!rec) reopen(r); // keeps the number on screen if sending stops (for example to connect the mailbox)
        const t = invCalc(r), first = firstName(c);
        const intro = `${first ? `Hi ${first},` : 'Hello,'}\n\nPlease find invoice ${r.number} for ${money2(t.total)} below${r.dueDate && r.status !== 'Paid' ? `, due ${longDate(r.dueDate)}` : ''}.${r.status === 'Paid' ? ' It is paid in full. Thank you.' : ''}\n\nThank you for choosing ${invSettings.businessName}.`;
        const btn = $('#invEmail');
        const n = await sendEmail(btn, deal, c, { to: c.email, cc: '', subject: `Invoice ${r.number} from ${CO}`, text: `${intro}\n\n${invoiceText(r)}\n\n${sigText()}`, html: `${bodyHtml(intro)}<br>${invoiceDoc(r)}<br>${sigHtml()}` });
        if (!n) return;
        if (r.status === 'Draft') r.status = 'Sent';
        r.sentAt = stamp(); await saveRec(r);
        logDeal(`Invoice ${r.number} emailed to ${c.email}`);
        reopen(r);
      };
    }
    if ($('#invPaid')) $('#invPaid').onclick = async e => { const r = await persist(e.target); if (!r) return; r.status = 'Paid'; r.paidAt = stamp(); if (!(await saveRec(r))) return; logDeal(`Invoice ${r.number} marked paid, ${money2(invCalc(r).total)}`); toast(`Invoice ${r.number} marked paid`); reopen(r); };
    if ($('#invUnpaid')) $('#invUnpaid').onclick = async () => { const r = cur; r.status = r.sentAt ? 'Sent' : 'Draft'; r.paidAt = null; if (!(await saveRec(r))) return; logDeal(`Invoice ${r.number} marked unpaid`); toast('Marked unpaid'); reopen(r); };
    if ($('#invVoid')) $('#invVoid').onclick = async e => {
      if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Click again to void'; return; }
      const r = cur; r.status = 'Void'; if (!(await saveRec(r))) return; logDeal(`Invoice ${r.number} voided`); toast(`Invoice ${r.number} voided`); reopen(r);
    };
    if ($('#invDeal')) $('#invDeal').onclick = () => openDeal(deal.id);
  }

  function renderInvoices() {
    const mine = invoices.filter(v => { const x = invDeal(v); if (who !== 'all' && x && x.owner !== who) return false; if (!query) return true; const c = invContact(v); return [v.number, c.company, c.name, x && x.title].join(' ').toLowerCase().includes(query); });
    const sum = a => a.reduce((t, v) => t + invCalc(v).total, 0);
    const sent = mine.filter(v => v.status === 'Sent'), late = sent.filter(invOverdue), ym = d(0).slice(0, 7);
    const paidMonth = mine.filter(v => v.status === 'Paid' && v.paidAt && localDay(v.paidAt).slice(0, 7) === ym), drafts = mine.filter(v => v.status === 'Draft');
    const list = mine.filter(v => invFilter === 'all' || (invFilter === 'Overdue' ? invOverdue(v) : v.status === invFilter)).sort((a, b) => b.id - a.id);
    const month = new Date(today).toLocaleString('en-CA', { month: 'long' });
    const s = invSettings, n = k => `${k} invoice${k === 1 ? '' : 's'}`;
    $('#view').innerHTML = `
      <div class="kpis">
        <div class="kpi"><div class="label">Outstanding (CAD)</div><div class="value num">${money2(sum(sent))}</div><div class="kpi-sub">${n(sent.length)} sent, not paid</div></div>
        <div class="kpi ${late.length ? 'alert' : ''}"><div class="label">Overdue (CAD)</div><div class="value num">${money2(sum(late))}</div><div class="kpi-sub">${n(late.length)} past the due date</div></div>
        <div class="kpi"><div class="label">Paid in ${month} (CAD)</div><div class="value num">${money2(sum(paidMonth))}</div><div class="kpi-sub">${n(paidMonth.length)}</div></div>
        <div class="kpi"><div class="label">Drafts</div><div class="value num">${drafts.length}</div><div class="kpi-sub">not sent yet</div></div>
      </div>
      <div class="toolbar"><p>${n(list.length)} · open a deal and press + Invoice to add one</p><div class="toolbar-actions"><label class="who"><span>Show</span><select id="invFilter" aria-label="Show invoices">${['all', 'Draft', 'Sent', 'Overdue', 'Paid', 'Void'].map(f => `<option value="${f}" ${f === invFilter ? 'selected' : ''}>${f === 'all' ? 'All' : f}</option>`).join('')}</select></label></div></div>
      <div class="table-wrap"><table class="inv-table"><thead><tr><th>Invoice</th><th>Customer</th><th class="hide-sm">Deal</th><th class="hide-sm">Due</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${list.map(v => { const c = invContact(v), x = invDeal(v); return `<tr data-inv="${v.id}"><td><b>${esc(v.number)}</b></td><td class="inv-cust">${esc(c.company || '—')}</td><td class="hide-sm">${esc(x ? x.title : '—')}</td><td class="hide-sm num">${fmtDate(v.dueDate)}</td><td class="num">${money2(invCalc(v).total)}</td><td>${invPill(v)}</td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">${invoices.length ? 'No invoices match.' : 'No invoices yet. Open a deal and press + Invoice.'}</td></tr>`}</tbody></table></div>
      <div class="panel" style="margin-top:16px"><div class="panel-head"><h2>Invoice settings</h2><span class="count">next number FV-${String(s.nextNumber).padStart(4, '0')}</span></div>
        <form id="invSettings" class="fields inv-settings">
          <div class="field"><label for="s-name">Business name</label><input id="s-name" value="${esc(s.businessName)}"></div>
          <div class="field"><label for="s-phone">Phone</label><input id="s-phone" type="tel" value="${esc(fmtPhone(s.phone))}"></div>
          <div class="field full"><label for="s-addr">Address</label><textarea id="s-addr">${esc(s.address)}</textarea></div>
          <div class="field"><label for="s-hst">HST registration number</label><input id="s-hst" value="${esc(s.hstNumber)}" placeholder="e.g. 123456789 RT0001"></div>
          <div class="field"><label for="s-days">Days to pay (due date)</label><input id="s-days" type="number" min="0" max="365" value="${esc(s.daysToPay)}"></div>
          <div class="field full"><label for="s-pay">Payment instructions (shown on the invoice)</label><textarea id="s-pay" placeholder="e.g. e-Transfer to … or cheque payable to …">${esc(s.paymentInstructions)}</textarea></div>
          <div class="field full"><div class="actions" style="margin-top:0"><button type="button" class="primary" id="saveInvSettings">Save settings</button></div></div>
        </form></div>`;
    wirePhoneFormat(document);
    $('#invFilter').onchange = e => { invFilter = e.target.value; render(); };
    $('#saveInvSettings').onclick = async e => {
      const days = Math.round(+$('#s-days').value);
      const v = { businessName: $('#s-name').value.trim(), phone: fmtPhone($('#s-phone').value.trim()), address: $('#s-addr').value.trim(), hstNumber: $('#s-hst').value.trim(), paymentInstructions: $('#s-pay').value.trim(), daysToPay: days };
      if (!v.businessName) { $('#s-name').focus(); toast('Add the business name'); return; }
      if (!(days >= 0 && days <= 365)) { $('#s-days').focus(); toast('Days to pay is 0 to 365'); return; }
      if (LIVE) {
        e.target.disabled = true;
        let { data, error } = await sb.from('invoice_settings').update(settingsToDb(v)).eq('company_id', companyId).select('company_id');
        if (!error && !data.length) ({ error } = await sb.from('invoice_settings').insert({ company_id: companyId, ...settingsToDb(v) }));
        e.target.disabled = false;
        if (error) return failed(error);
      }
      Object.assign(invSettings, v); toast('Invoice settings saved'); render();
    };
  }

  // ---------- CSV export ----------
  function csv(rows) { return rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n'); }
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast(`Exported ${name}`);
  }
  $('#exportOpps').onclick = () => download(`forcevision-deals${LIVE ? '' : '-sample'}.csv`, csv([['Deal', 'Assigned to', 'Company', 'Contact', 'Contact no.', 'Stage', 'Value CAD', 'Next action', 'Follow-up', 'Site', 'Requirements', 'Proposal'], ...deals.map(x => { const c = contactOf(x); return [x.title, x.owner, c.company, c.name, contactNo(c.id), x.stage, x.value, x.nextAction, x.followUp, x.site, x.needs, x.proposal]; })]));
  $('#exportContacts').onclick = () => download(`forcevision-contacts${LIVE ? '' : '-sample'}.csv`, csv([['Contact no.', 'Company', 'Name', 'First name', 'Middle name', 'Last name', 'Title', 'Email', 'Office phone', 'Mobile', 'Decision maker', 'Address', 'Notes'], ...contacts.map(c => { const [cf, cm, cl] = splitName(c); return [contactNo(c.id), c.company, c.name, cf, cm, cl, c.title, c.email, dispPhone(c), fmtPhone(c.mobile || ''), c.decisionMaker ? 'Yes' : '', fullAddress(c), (c.log && c.log.length ? c.log.map(n => `${fmtWhen(n.at)}${n.by ? ` ${n.by}` : ''}: ${n.text}`).join(' | ') : c.notes)]; })]));

  // ---------- Trello import (prototype: board JSON export, in memory, preview before saving) ----------
  const guessStage = name => {
    const n = name.toLowerCase();
    if (/lost|dead|declin|no go|cancel/.test(n)) return 'Lost';
    if (/won|closed|sign|complete|done|install/.test(n)) return 'Won';
    if (/negot/.test(n)) return 'Negotiation';
    if (/propos|quote|estimate/.test(n)) return 'Proposal sent';
    if (/site|visit|meeting|survey|walk/.test(n)) return 'Site visit';
    if (/contact|follow|call|reach/.test(n)) return 'Contacted';
    return 'New lead';
  };
  function openImport() {
    openDrawer('Import from Trello', `
      <ol class="import-steps"><li>In Trello, open the board menu (…) → Print, export, and share → Export as JSON.</li><li>Save the page as a .json file, then choose it below.</li><li>Check the stage for each Trello list, then import. Nothing is added until you click Import.</li></ol>
      <div class="field full"><label for="trelloFile">Trello board file (.json)</label><input id="trelloFile" type="file" accept=".json,application/json"></div>
      <div id="importArea"></div>`);
    $('#trelloFile').onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      const r = new FileReader();
      r.onload = () => { try { previewImport(JSON.parse(r.result)); } catch { $('#importArea').innerHTML = '<p class="import-error">That file is not a Trello JSON export. Export the board as JSON and try again.</p>'; } };
      r.readAsText(file);
    };
  }
  function previewImport(board) {
    if (!board || !Array.isArray(board.cards) || !Array.isArray(board.lists)) { $('#importArea').innerHTML = '<p class="import-error">That file is not a Trello JSON export. Export the board as JSON and try again.</p>'; return; }
    const lists = board.lists.filter(l => !l.closed);
    const cards = board.cards.filter(c => !c.closed && lists.some(l => l.id === c.idList));
    const comments = (board.actions || []).filter(a => a.type === 'commentCard' && a.data && a.data.card);
    const known = new Set(deals.map(x => x.trelloId).filter(Boolean));
    const members = (board.members || []).filter(m => (cards.some(c => (c.idMembers || []).includes(m.id))));
    const guessOwner = m => { const n = `${m.fullName || ''} ${m.username || ''}`.toLowerCase(); return n.includes('zol') ? 'Zoltan' : /mo?u?t+a?s+i?m|motas|mutas/.test(n) ? 'Motasim' : /maham|mahum/.test(n) ? 'Maham' : ''; };
    const fresh = cards.filter(c => !known.has(c.id));
    $('#importArea').innerHTML = `
      <h3>${esc(board.name || 'Trello board')}</h3>
      <p class="import-note">${fresh.length} card${fresh.length === 1 ? '' : 's'} to import${cards.length - fresh.length ? ` · ${cards.length - fresh.length} already imported, skipped` : ''}. Archived cards are skipped.</p>
      ${lists.map(l => { const n = fresh.filter(c => c.idList === l.id).length; return `<div class="map-row"><span><b>${esc(l.name)}</b> · ${n} card${n === 1 ? '' : 's'}</span><select data-list="${l.id}" aria-label="Stage for ${esc(l.name)}">${STAGES.map(s => `<option ${s === guessStage(l.name) ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`; }).join('')}
      ${members.length ? `<h3>Trello members</h3><p class="import-note">Cards assigned to a member go to the matching owner.</p>${members.map(m => `<div class="map-row"><span><b>${esc(m.fullName || m.username)}</b></span><select data-member="${m.id}" aria-label="Owner for ${esc(m.fullName || m.username)}"><option value="">Use default owner</option>${TEAM.map(t => `<option ${t === guessOwner(m) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}` : ''}
      <div class="fields" style="margin-top:12px">
        <div class="field"><label for="imp-owner">${members.length ? 'Default owner (cards with no matched member)' : 'Owner for imported deals'}</label><select id="imp-owner">${TEAM.map(t => `<option ${t === (who !== 'all' ? who : TEAM[0]) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      </div>
      <p class="import-note">Each card becomes a deal and a contact (company = card name). Description, labels, checklists, attachment links and comments go into the deal notes. Values start at $0, so add them yourself. Cards with no due date get a follow-up for today so you can review them.</p>
      <div class="actions"><button class="primary" id="doImport" ${fresh.length ? '' : 'disabled'}>Import ${fresh.length} deal${fresh.length === 1 ? '' : 's'}</button></div>`;
    $('#doImport').onclick = async e => {
      const stageOf = {}; document.querySelectorAll('[data-list]').forEach(s => stageOf[s.dataset.list] = s.value);
      const owner = $('#imp-owner').value;
      const ownerOf = {}; document.querySelectorAll('[data-member]').forEach(s => { if (s.value) ownerOf[s.dataset.member] = s.value; });
      const checklists = board.checklists || [];
      const newContacts = [], newDeals = [];
      fresh.forEach(card => {
        const contact = { id: ++uid, trelloId: card.id, company: card.name, name: '', title: '', email: '', phone: '', mobile: '', notes: '', log: [{ at: stamp(), text: 'Imported from Trello' }] };
        newContacts.push(contact);
        const notes = [];
        const at = card.dateLastActivity || stamp();
        if (card.desc) notes.push({ at, text: `From Trello: ${card.desc}` });
        if (card.labels && card.labels.length) notes.push({ at, text: `Trello labels: ${card.labels.map(l => l.name || l.color).join(', ')}` });
        comments.filter(a => a.data.card.id === card.id).reverse().forEach(a => notes.push({ at: a.date || at, text: `Trello comment${a.memberCreator ? ` (${a.memberCreator.fullName})` : ''}: ${a.data.text}` }));
        checklists.filter(k => k.idCard === card.id).forEach(k => notes.push({ at, text: `Trello checklist "${k.name}": ${(k.checkItems || []).map(i => `${i.state === 'complete' ? '[done]' : '[ ]'} ${i.name}`).join('; ')}` }));
        const files = (card.attachments || []).filter(a => a.url);
        if (files.length) notes.push({ at, text: `Trello attachments: ${files.map(a => `${a.name || 'file'} (${a.url})`).join(', ')}` });
        notes.push({ at: stamp(), text: `Imported from Trello list "${(lists.find(l => l.id === card.idList) || {}).name}"` });
        const cardOwner = (card.idMembers || []).map(id => ownerOf[id]).find(Boolean) || owner;
        newDeals.push({ id: ++uid, trelloId: card.id, owner: cardOwner, contactId: contact.id, title: card.name, site: '', needs: '', value: 0, stage: stageOf[card.idList] || 'New lead', nextAction: card.due ? 'Follow up (Trello due date)' : 'Review imported lead and set next step', followUp: card.due ? card.due.slice(0, 10) : d(0), proposal: '', notes });
      });
      if (LIVE) {
        e.target.disabled = true; e.target.textContent = 'Importing…';
        try {
          const cids = await insertRows('contacts', newContacts.map(contactToDb));
          newContacts.forEach((c, i) => { newDeals[i].contactId = cids[i]; c.id = cids[i]; });
          const dids = await insertRows('deals', newDeals.map(dealToDb));
          newDeals.forEach((x, i) => x.id = dids[i]);
        } catch (err) { e.target.disabled = false; e.target.textContent = 'Import'; return failed(err); }
      }
      contacts.push(...newContacts); deals.push(...newDeals);
      toast(`Imported ${fresh.length} deal${fresh.length === 1 ? '' : 's'} from Trello`);
      closeDrawer(); view = 'pipeline'; render();
    };
  }

  // ---------- Events ----------
  document.querySelectorAll('.nav button').forEach(b => b.onclick = () => { // the search box is global state: a search typed on another view must not silently hide every contact
    if (b.dataset.view === 'contacts' && view !== 'contacts') { query = ''; contactsCompany = null; const s = $('#search'); if (s) s.value = ''; }
    view = b.dataset.view; render();
  });
  { // phones: 4 main buttons plus More, which opens the rest of the menu grouped
    const side = $('.sidebar'), mb = $('#navMore');
    if (side && mb) {
    const setMore = open => { side.classList.toggle('more-open', open); mb.setAttribute('aria-expanded', String(open)); mb.querySelector('span').textContent = open ? 'Close' : 'More'; };
    mb.onclick = e => { e.stopPropagation(); setMore(!side.classList.contains('more-open')); };
    document.querySelectorAll('.nav button').forEach(b => b.addEventListener('click', () => setMore(false)));
    document.addEventListener('click', e => { if (side.classList.contains('more-open') && !side.contains(e.target)) setMore(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('more-open')) setMore(false); });
    }
  }
  $('#search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); render(); });
  $('#newDeal').onclick = () => openDeal(null);
  $('#importTrello').onclick = openImport;
  const fillWho = () => { $('#who').innerHTML = `<option value="all">Everyone</option>${me && TEAM.includes(me) ? `<option value="${esc(me)}">My leads (${esc(me)})</option>` : ''}${TEAM.filter(t => t !== me).map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}`; $('#who').value = who; };
  fillWho();
  $('#who').onchange = e => { who = e.target.value; render(); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return closeDrawer();
    const dr = e.target.closest('[data-draft]');
    if (dr) { e.stopPropagation(); return openDraft(+dr.dataset.draft); }
    const ad = e.target.closest('[data-actdone]');
    if (ad) { e.stopPropagation(); const a = acts.find(z => z.id === +ad.dataset.actdone); return a && toggleActDone(a); }
    const ar = e.target.closest('[data-act]');
    if (ar) { const a = acts.find(z => z.id === +ar.dataset.act); return a && openActivity(a.dealId, a.kind, a.id); }
    const iv = e.target.closest('[data-inv]');
    if (iv) return openInvoice(+iv.dataset.inv);
    const done = e.target.closest('[data-done]');
    if (done) { e.stopPropagation(); return completeFollowUp(deals.find(x => x.id === +done.dataset.done)); }
    const okgo = e.target.closest('[data-okgo]');
    if (okgo) { e.stopPropagation(); return releaseTicketEmail(+okgo.dataset.okgo, okgo); }
    const tkRow = e.target.closest('[data-ticket]');
    if (tkRow) return openTicket(+tkRow.dataset.ticket);
    const deal = e.target.closest('[data-deal]');
    if (deal && !e.target.closest('.drawer-panel') || deal && e.target.closest('.list')) return openDeal(+deal.dataset.deal);
    const contact = e.target.closest('[data-contact]');
    if (contact) return openContact(+contact.dataset.contact);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#printArea').hidden) return closePrint(); if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer(); });

  // ---------- Sign-in screen, account links, refresh ----------
  const gateMsg = (m, ok) => { const el = $('#gateMsg'); el.textContent = m; el.hidden = !m; el.className = ok ? 'gate-ok' : 'import-error'; };
  async function startLive(session) {
    const email = (session.user.email || '').toLowerCase();
    // Retry with a session refresh between attempts: while the session is still
    // restoring, these reads can come back empty (row-level security) or error,
    // and acting on that first empty answer used to sign the user out for real.
    let m = null, co = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      [m, co] = await Promise.all([sb.from('members').select('company_id,email,name,is_owner,is_report_owner,signature,signature_html'), sb.from('companies').select('id,name').order('id')]);
      if (!m.error && !co.error && m.data.some(r => r.email.toLowerCase() === email)) break;
      if (attempt < 2) { await refreshSessionQuiet(); await delay(500 * (attempt + 1)); }
    }
    if (m.error || co.error) { $('#gate').hidden = false; gateMsg('Signed in, but your team list could not be loaded. Check your connection and reload to try again.'); return; }
    const mine = m.data.filter(r => r.email.toLowerCase() === email);
    if (!mine.length) { $('#gate').hidden = false; gateMsg('This email is not on any company team list. Ask Zoltan to add you.'); return; } // keep the session: an empty read is not proof the user is not a member
    members = m.data; myEmail = email; mySig = mine[0].signature || ''; mySigHtml = mine[0].signature_html ? cleanHtml(mine[0].signature_html) : '';
    myCompanies = co.data.filter(c => mine.some(r => r.company_id === c.id));
    members.forEach(t => { teamNames[t.email.toLowerCase()] = t.name; });
    await setCompany(myCompanies[0].id);
    LIVE = true;
    $('.banner').classList.add('live');
    $('#bannerLinks').innerHTML = '<button class="banner-link" id="changePw">Change password</button><button class="banner-link" id="signOut">Sign out</button>';
    $('#changePw').onclick = openPassword;
    $('#signOut').onclick = async () => { await sb.auth.signOut(); location.reload(); };
    $('#co').innerHTML = myCompanies.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
    $('#coWrap').hidden = myCompanies.length < 2;
    $('#co').onchange = async e => { try { await setCompany(+e.target.value); } catch (err) { failed(err); } };
    $('#gate').hidden = true;
    render();
    startPhone();
  }
  async function setCompany(id) {
    const prev = companyId, wasReady = dataReady; companyId = id; dataReady = false;
    try { await loadAll(); } catch (err) { companyId = prev; dataReady = wasReady; if (prev) $('#co').value = prev; throw err; }
    const team = members.filter(r => r.company_id === id);
    CO = myCompanies.find(c => c.id === id).name;
    me = team.find(r => r.email.toLowerCase() === myEmail).name;
    TEAM = team.filter(r => r.is_owner).map(r => r.name);
    who = 'all'; fillWho(); closeDrawer();
    $('#bannerText').textContent = `Team pilot · signed in as ${me}${myCompanies.length > 1 ? ` · ${CO}` : ''} · changes are saved for the team`;
    render();
  }
  function openPassword(title) {
    openDrawer(typeof title === 'string' ? title : 'Change password', `<form id="pwForm" class="fields">
      <div class="field full"><label for="pw1">New password (at least 8 characters)</label><input id="pw1" type="password" autocomplete="new-password" minlength="8"></div>
      <div class="field full"><label for="pw2">Type it again</label><input id="pw2" type="password" autocomplete="new-password"></div></form>
      <p id="pwMsg" class="import-error" hidden></p>
      <div class="actions"><button class="primary" id="savePw">Save new password</button></div>`);
    $('#savePw').onclick = async e => {
      const a = $('#pw1').value, b = $('#pw2').value, msg = $('#pwMsg');
      const show = m => { msg.textContent = m; msg.hidden = false; };
      if (a.length < 8) return show('Use at least 8 characters.');
      if (a !== b) return show('The two passwords do not match.');
      e.target.disabled = true;
      const { error } = await sb.auth.updateUser({ password: a });
      if (error) { e.target.disabled = false; return show(error.message); }
      closeDrawer(); toast('Password changed');
    };
  }
  $('#gateForm').onsubmit = async e => {
    e.preventDefault(); gateMsg('');
    if (!sb) return gateMsg('Sign-in is not available right now. Check your internet connection and reload.');
    const btn = $('#gateSignIn'); btn.disabled = true; btn.textContent = 'Signing in…';
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#g-email').value.trim(), password: $('#g-pass').value.trim() });
    btn.disabled = false; btn.textContent = 'Sign in';
    if (error) return gateMsg(/invalid/i.test(error.message) ? 'Wrong email or password.' : error.message);
    try { await ensureLive(data.session); if (!LIVE) gateMsg('Signed in, but the data did not load. Reload and try again.'); } catch (err) { console.error(err); gateMsg('Signed in, but the data did not load. Reload and try again.'); }
  };
  // Forgot password: Supabase emails a reset link that opens the team link, which then asks for a new password.
  $('#gateForgot').onclick = async () => {
    const email = $('#g-email').value.trim();
    if (!email) { gateMsg('Type your email above, then click Forgot password again.'); return $('#g-email').focus(); }
    if (!sb) return gateMsg('Sign-in is not available right now. Check your internet connection and reload.');
    const btn = $('#gateForgot'); btn.disabled = true;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: RESET_URL });
    btn.disabled = false;
    if (error) return gateMsg(/rate|seconds/i.test(error.message) ? 'A reset email was just sent. Wait a minute and try again.' : error.message);
    gateMsg(`If ${email} is on the team, a reset link is on its way. Check your inbox and junk folder, open the link, then choose a new password. Nothing after 5 minutes? Ask Zoltan for a new one.`, true);
  };
  let demoChosen = false;
  $('#gateDemo').onclick = () => { demoChosen = true; $('#gate').hidden = true; render(); };
  const refresh = () => { if (LIVE && $('#drawer').hidden && document.visibilityState === 'visible') loadAll().then(render).catch(() => {}); };
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 60000);

  // ---------- Live bootstrap guard ----------
  // startLive runs at most once per signed-in user; auth events that arrive
  // while the session is still restoring (or after a token refresh) reuse it.
  let liveUserId = null, liveBoot = null;
  function ensureLive(session) {
    if (!session || !session.user) return Promise.resolve(false);
    if (liveBoot && liveUserId === session.user.id) return liveBoot;
    liveUserId = session.user.id;
    liveBoot = (async () => { try { await startLive(session); } catch (err) { console.error(err); } if (!LIVE) { liveUserId = null; liveBoot = null; } return LIVE; })();
    return liveBoot;
  }

  // ---------- Self-update ----------
  // A copy of this page served from the browser cache keeps running old code
  // (that is why a ?fresh=1 link "fixed" it: the new URL bypassed the cache).
  // Fetch index.html with no-store, compare the app.js version it names with
  // APP_VERSION, and reload once to the new version's URL when they differ.
  // Loop-safe: the attempt is remembered per target version, in sessionStorage
  // and in the fvupd URL parameter, and a copy already on the target stops.
  let lastUpdateCheck = 0;
  async function checkForUpdate(force) {
    if (!/^https?:$/.test(location.protocol)) return;
    const now = Date.now(); if (!force && now - lastUpdateCheck < 300000) return; lastUpdateCheck = now;
    try {
      const u = new URL('index.html', location.href); u.search = ''; u.hash = ''; u.searchParams.set('fvcheck', String(now));
      const res = await fetch(u.toString(), { cache: 'no-store' }); if (!res.ok) return;
      const m = (await res.text()).match(/app\.js\?v=([A-Za-z0-9]+)/); if (!m || m[1] === APP_VERSION) return;
      const target = m[1];
      let attempted = ''; try { attempted = sessionStorage.getItem('fv-update-attempt') || ''; } catch (e) { /* blocked */ }
      if (attempted === target || new URLSearchParams(location.search).get('fvupd') === target) return;
      try { sessionStorage.setItem('fv-update-attempt', target); } catch (e) { /* blocked */ }
      const dest = new URL(location.href); dest.searchParams.set('fvupd', target); location.replace(dest.toString());
    } catch (e) { /* offline or blocked: checked again later */ }
  }

  (async () => {
    try { const u = new URL(location.href); if (u.searchParams.get('fvupd') === APP_VERSION) { u.searchParams.delete('fvupd'); history.replaceState(null, '', u.toString()); } } catch (e) { /* ignore */ }
    setTimeout(() => checkForUpdate(true), 3000);
    setInterval(() => checkForUpdate(false), 300000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(false); });
    try {
      if (window.supabase) {
        const recovery = /type=recovery/.test(location.hash);
        sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storage: authStore, persistSession: true, autoRefreshToken: true, detectSessionInUrl: recovery } });
        // A session that finishes restoring after the first getSession() check
        // still signs the user in: the old code asked once, got null while the
        // stored session was still being refreshed, and showed the sign-in gate.
        sb.auth.onAuthStateChange((event, session) => {
          if (session && ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'PASSWORD_RECOVERY'].includes(event)) ensureLive(session);
          else if (event === 'SIGNED_OUT' && LIVE) { LIVE = false; liveUserId = null; liveBoot = null; $('#gate').hidden = false; }
        });
        let session = null;
        for (let i = 0; i < 6 && !session; i++) { const { data } = await sb.auth.getSession(); session = data.session; if (!session && i < 5) await delay(500); }
        if (recovery) history.replaceState(null, '', location.pathname + location.search);
        if (session) { await ensureLive(session); if (LIVE) { if (recovery) openPassword('Choose a new password'); return; } }
        if (recovery) gateMsg('That reset link has expired or was already used. Click Forgot password to get a new one.');
      }
    } catch (err) { console.error(err); }
    if (!demoChosen && !LIVE) $('#gate').hidden = false;
  })();
if(['holiday2026','tracked2026'].some(k=>new URLSearchParams(location.search).get(k)==='1')){window.__fvHolidayCtx=()=>({LIVE,contacts,myEmail,callFn,esc});window.__fvOperatorCtx=window.__fvHolidayCtx;}
})();
