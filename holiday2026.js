  (() => {
    if (new URLSearchParams(location.search).get('holiday2026') !== '1') return;
    const wait = setInterval(() => {
      const ctx = window.__fvHolidayCtx && window.__fvHolidayCtx();
      if (!ctx || !ctx.LIVE || !ctx.contacts.length || document.getElementById('fvHoliday')) return;
      clearInterval(wait);
      const { contacts, myEmail, callFn, esc } = ctx;
      const box = document.createElement('div'); box.id = 'fvHoliday';
      box.style.cssText = 'position:fixed;inset:16px;z-index:99999;background:#fff;color:#111;border:2px solid #E88828;border-radius:12px;padding:16px;overflow:auto;font-family:Arial,sans-serif;font-size:14px';
      box.innerHTML = `<h2>Holiday card inline, from Ethan</h2>
        <p>Signed in: <b>${esc(myEmail)}</b>. Card goes inside the email. No attachment to open, no link. One person at a time; stops on any error or uncertain send.</p>
        <p><label>Approved list JSON <input type="file" id="fhList" accept=".json"></label></p>
        <p><label>Inline card JPG <input type="file" id="fhCard" accept=".jpg,.jpeg"></label></p>
        <p><button id="fhPre">1. Preflight all (sends nothing)</button>
           <button id="fhOne" disabled>2. Send first only</button>
           <button id="fhRest" disabled>3. Send the rest</button>
           <button id="fhLog">Download log</button>
           <button id="fhClose">Close</button></p>
        <pre id="fhOut" style="white-space:pre-wrap"></pre>`;
      document.body.appendChild(box);
      const out = box.querySelector('#fhOut'), log = [];
      let plan = [], cardB64 = '', preOk = false, firstDone = false;
      const say = s => { out.textContent += s + '\n'; };
      const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const read = (f, how) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; how === 'b64' ? r.readAsDataURL(f) : r.readAsText(f); });
      const payload = (p, dry) => ({ action: 'holiday-card-inline', contact_id: p.contactId, expected_name: p.name,
        expected_email: p.email, extra_to: p.extra_to || [], fill_blank_email: !!p.fill_blank_email,
        card_base64: cardB64, dry_run: !!dry });
      box.querySelector('#fhClose').onclick = () => box.remove();
      box.querySelector('#fhLog').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify({ campaign: 'holiday-2026-inline-v1', log }, null, 2)], { type: 'application/json' }));
        a.download = 'holiday-inline-log-dec17.json'; a.click();
      };
      box.querySelector('#fhPre').onclick = async e => {
        e.target.disabled = true; out.textContent = ''; plan = []; preOk = false;
        try {
          const lf = box.querySelector('#fhList').files[0], cf = box.querySelector('#fhCard').files[0];
          if (!lf || !cf) throw new Error('Pick both files first.');
          const data = JSON.parse(await read(lf));
          cardB64 = String(await read(cf, 'b64')).split(',')[1] || '';
          if (!Array.isArray(data.approved) || !data.approved.length || data.approved.length > 60) throw new Error('Approved list is empty or too large. Stop.');
          for (const p of data.approved) {
            const cands = contacts.filter(c => norm(c.name) === norm(p.name));
            const exact = cands.filter(c => norm(c.email) === norm(p.email));
            const c = p.contact_id ? contacts.find(x => x.id === p.contact_id) : exact.length === 1 ? exact[0] : cands.length === 1 ? cands[0] : null;
            if (!c) throw new Error(`${p.name}: ${cands.length} CRM matches, ${exact.length} exact-email. Stop, do not guess.`);
            plan.push({ ...p, contactId: c.id });
          }
          if (new Set(plan.map(p => p.contactId)).size !== plan.length) throw new Error('Duplicate CRM contact in plan. Stop.');
          for (const p of plan) {
            const r = await callFn(payload(p, true));
            if (r.skipped) { p.skip = r.campaign_state; say(`SKIP already ${r.campaign_state}: ${p.name} C-${p.contactId}`); }
            else say(`OK ${p.name} C-${p.contactId} to ${r.to.join(', ')} cc ${r.cc.join(', ')}${r.blank_fill ? ' [blank email will be filled]' : ''}`);
            log.push({ at: new Date().toISOString(), stage: 'preflight', name: p.name, contact_id: p.contactId, result: r.skipped ? 'skipped-' + r.campaign_state : 'ok' });
          }
          preOk = true; box.querySelector('#fhOne').disabled = false;
          say(`\nPreflight clean: ${plan.filter(p => !p.skip).length} to send, ${plan.filter(p => p.skip).length} already claimed/sent. Nothing sent yet.`);
        } catch (err) { say('STOP: ' + err.message); }
        e.target.disabled = false;
      };
      const sendOne = async p => {
        const r = await callFn(payload(p, false)); // throws on error/uncertain: caller stops, never retries
        const state = r.sent ? 'sent' : r.skipped ? 'skipped-' + r.campaign_state : 'uncertain';
        log.push({ at: new Date().toISOString(), stage: 'send', name: p.name, contact_id: p.contactId, result: state, saved_to_sent: r.saved ?? null });
        say(`${state.toUpperCase()} ${p.name} C-${p.contactId}${r.sent ? ' Sent folder: ' + (r.saved ? 'saved' : 'NOT saved') : ''}`);
        if (state === 'uncertain') throw new Error('Uncertain result for ' + p.name);
        p.done = true; return r;
      };
      box.querySelector('#fhOne').onclick = async e => {
        if (!preOk) return; e.target.disabled = true;
        try {
          const p = plan.find(x => !x.skip && !x.done);
          if (!p) { say('Nobody left.'); return; }
          await sendOne(p); firstDone = true; box.querySelector('#fhRest').disabled = false;
          say('\nSTOP HERE. Check the Cc copy in Zoltan inbox and the CRM note: card visible in the body, no attachment to open, Ethan signature new. Only then press Send the rest.');
        } catch (err) { log.push({ at: new Date().toISOString(), stage: 'send', result: 'uncertain-or-error', error: err.message }); say('STOP, do not retry: ' + err.message); }
      };
      box.querySelector('#fhRest').onclick = async e => {
        if (!firstDone) return; e.target.disabled = true;
        try {
          for (const p of plan.filter(x => !x.skip && !x.done)) {
            await sendOne(p);
            await new Promise(r => setTimeout(r, 1200)); // gentle on SMTP
          }
          say('\nDONE. Download the log and verify CRM notes.');
        } catch (err) { log.push({ at: new Date().toISOString(), stage: 'send', result: 'uncertain-or-error', error: err.message }); say('STOPPED, do not retry the failed person. Reconcile CRM claim, Cc inbox, Ethan Sent: ' + err.message); }
      };
    }, 500);
  })();
