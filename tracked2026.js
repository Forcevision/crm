(() => {
  if (new URLSearchParams(location.search).get('tracked2026') !== '1') return;
  const GATE = Date.parse('2026-12-17T20:00:00.000Z'); // 3:00 PM America/Toronto, Dec 17 2026
  const start = () => {
    const ctx = window.__fvOperatorCtx && window.__fvOperatorCtx();
    if (!ctx || !ctx.LIVE) return setTimeout(start, 500);
    const esc = ctx.esc;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(15,28,43,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    wrap.innerHTML = `<div style="background:#fff;border-radius:12px;max-width:760px;width:100%;max-height:92vh;overflow:auto;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:Arial,Helvetica,sans-serif">
      <h2 style="margin:0 0 8px">Approved tracked email</h2>
      <p style="margin:0 0 12px;line-height:1.45">Exact approved PDF is loaded privately from the CRM record. Dry run first. Nothing sends from dry run. Send stays locked until 3:00 PM America/Toronto on December 17, 2026.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button id="trDry" type="button">Dry run and review</button><button id="trSend" type="button" disabled>Send exactly once</button><button id="trClose" type="button">Close</button></div>
      <div id="trConfirm" style="display:none;border:1px solid #C00000;border-radius:8px;padding:12px;margin:10px 0"><p style="margin:0 0 10px;line-height:1.45">Send this exact approved email exactly once now?</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="trYes" type="button">Yes, send once</button><button id="trNo" type="button">Cancel</button></div></div>
      <div id="trStatus" style="font-weight:700;margin:10px 0">Ready for dry run.</div>
      <pre id="trReview" style="white-space:pre-wrap;border:1px solid #dfe3e6;border-radius:8px;padding:12px;line-height:1.45"></pre></div>`;
    document.body.appendChild(wrap);
    const $ = id => wrap.querySelector(id);
    let dryOk = false, sending = false, confirming = false, waitingUnlock = false;
    const status = s => { $('#trStatus').textContent = s; };
    const dryStatus = () => Date.now() >= GATE
      ? 'Dry run clean. Review exact email. Send is unlocked.'
      : 'Dry run clean. Review exact email. Send unlocks at 3:00 PM Toronto.';
    const unlock = () => {
      $('#trSend').disabled = !(dryOk && !sending && !confirming && Date.now() >= GATE);
      if (waitingUnlock && Date.now() >= GATE) { waitingUnlock = false; status(dryStatus()); }
    };
    setInterval(unlock, 1000);
    $('#trClose').onclick = () => wrap.remove();
    const call = dry => ctx.callFn({ action: 'woodbine-demo-dec17', contact_id: 1, dry_run: dry });
    $('#trDry').onclick = async () => {
      try {
        const r = await call(true);
        if (!r.dry_run) throw new Error(r.reason || r.error || 'Dry run did not pass');
        dryOk = true;
        waitingUnlock = Date.now() < GATE;
        $('#trReview').textContent = `From: Ethan Blake <${r.from}>\nTo: ${r.name} <${r.to.join(', ')}>\nCc: ${r.cc.join(', ')}\nSubject: ${r.subject}\nAttached: ${r.attachment}\nPDF SHA-256: ${r.attachment_sha256}\nTracker: ${r.tracker_id}\nTracker URL: ${r.tracker_url}\n\n${r.body}\n\n[New Ethan signature added by server]`;
        status(dryStatus());
      } catch (err) { dryOk = false; waitingUnlock = false; status('Dry run stopped: ' + err.message); }
      unlock();
    };
    $('#trSend').onclick = () => {
      if (!dryOk || sending || confirming || Date.now() < GATE) return;
      // In-page confirmation only. The native window.confirm() dialog is
      // suppressed (returns false, never shown) in browsers/webviews without
      // a JavaScript-dialog handler, which silently blocked this send on
      // Dec 17, 2026; the CRM's own askConfirm exists for the same reason.
      confirming = true; unlock();
      $('#trConfirm').style.display = 'block';
      status('Please confirm the one-time send below.');
    };
    $('#trNo').onclick = () => {
      confirming = false;
      $('#trConfirm').style.display = 'none';
      status(dryStatus());
      unlock();
    };
    $('#trYes').onclick = async () => {
      if (!dryOk || sending || !confirming || Date.now() < GATE) return;
      confirming = false;
      $('#trConfirm').style.display = 'none';
      sending = true; unlock(); status('Sending once. Do not press again.');
      try {
        const r = await call(false);
        const log = { at: new Date().toISOString(), result: r };
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
        a.download = 'woodbine-demo-send-log-dec17.json'; a.click();
        status(r.sent ? 'Sent. Saved to Sent: ' + r.saved + '. Log downloaded.' : 'Stopped: ' + (r.reason || r.error || 'unknown'));
        dryOk = false;
      } catch (err) { status('Uncertain or stopped: ' + err.message + ' Do not retry.'); dryOk = false; }
      sending = false; unlock();
    };
  };
  start();
})();
