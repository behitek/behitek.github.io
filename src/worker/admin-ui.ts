// Self-contained Private Analytics & Activity Dashboard served at /admin (noindex, passwordless email & CF Access auth).

export interface AdminUiOpts {
  needsLogin: boolean;
  devNoSecret: boolean;
  maskedEmail: string;
  hasEmailLogin: boolean;
  hasTelegram: boolean;
}

export function renderAdminHtml(opts: AdminUiOpts): string {
  const { needsLogin, devNoSecret, maskedEmail, hasEmailLogin, hasTelegram } = opts;
  const deliveryHint = [
    hasEmailLogin ? `email (${maskedEmail || 'configured address'})` : '',
    hasTelegram ? 'Telegram' : '',
  ]
    .filter(Boolean)
    .join(' & ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Analytics Console | behitek.com</title>
  <style>
    :root {
      --bg: #0a0d13; --card: #111622; --card2: #171e2f; --ink: #ecf1f8; --ink2: #94a3b8;
      --line: rgba(148,163,184,0.18); --accent: #2dd4bf; --accent2: #38bdf8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, sans-serif; font-size: 14px; line-height: 1.55; padding: 24px; }
    .wrap { max-width: 1220px; margin: 0 auto; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; padding-bottom: 18px; border-bottom: 1px solid var(--line); margin-bottom: 22px; }
    h1 { font-size: 22px; letter-spacing: -0.02em; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; border: 1px solid var(--accent); color: var(--accent); background: rgba(45,212,191,0.1); }
    .warn { margin-bottom: 18px; padding: 11px 14px; border-radius: 8px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.4); color: #fcd34d; font-size: 13px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 20px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px; }
    .kpi-label { font-size: 11.5px; color: var(--ink2); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .kpi-val { font-size: 28px; font-weight: 700; line-height: 1.1; }
    .kpi-sub { font-size: 12px; color: var(--ink2); margin-top: 5px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
    .sec-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .sec-head h2 { font-size: 15px; }
    .tabs { display: flex; gap: 6px; }
    .btn { padding: 6px 12px; border-radius: 7px; border: 1px solid var(--line); background: var(--card2); color: var(--ink); cursor: pointer; font: inherit; font-size: 12.5px; }
    .btn.active, .btn.primary { background: var(--accent); color: #051314; border-color: var(--accent); font-weight: 600; }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .chart { display: flex; align-items: flex-end; gap: 6px; height: 180px; padding-top: 16px; overflow-x: auto; }
    .bar-col { flex: 1; min-width: 24px; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
    .bar-pair { display: flex; align-items: flex-end; gap: 2px; width: 100%; justify-content: center; height: 135px; }
    .bar { width: 10px; border-radius: 3px 3px 0 0; min-height: 2px; transition: height .2s; }
    .bar.pv { background: var(--accent2); }
    .bar.uv { background: var(--accent); }
    .bar-lbl { font-size: 10px; color: var(--ink2); white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 6px; border-top: 1px solid var(--line); }
    th { color: var(--ink2); font-size: 11px; text-transform: uppercase; border-top: none; }
    tr.clickable { cursor: pointer; }
    tr.clickable:hover { background: rgba(45,212,191,0.08); }
    .timeline-item { padding: 9px 10px; border-left: 2px solid var(--accent); background: var(--card2); border-radius: 0 8px 8px 0; margin-bottom: 8px; }
    .timeline-item.click { border-left-color: var(--accent2); }
    .login-box { max-width: 410px; margin: 12vh auto; }
    input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; margin: 10px 0 12px; }
    .code-input { letter-spacing: 0.35em; text-align: center; font-size: 20px; font-weight: 700; }
    .status-msg { margin-top: 12px; font-size: 13px; color: var(--accent); min-height: 20px; }
    .status-msg.err { color: #f87171; }
    @media (max-width: 880px) { .kpi-grid, .grid-2 { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    ${
      needsLogin
        ? `<div class="card login-box">
            <span class="badge mono" style="margin-bottom:10px;">PASSWORDLESS LOGIN</span>
            <h1 style="margin-bottom:6px;">behitek.com Analytics</h1>
            <p style="color:var(--ink2);font-size:13.5px;margin-bottom:16px;">
              No password needed. We will send a one-time magic link and 6-digit code to your ${deliveryHint || 'owner email'}.
            </p>
            <button type="button" id="sendCodeBtn" class="btn primary" style="width:100%;padding:11px;" onclick="requestCode()">
              Send login link &amp; code to my email
            </button>
            <div class="status-msg" id="loginStatus"></div>

            <form id="codeForm" style="display:none;margin-top:14px;padding-top:14px;border-top:1px solid var(--line);" onsubmit="verifyCode(event)">
              <label for="otpInput" style="font-size:12.5px;color:var(--ink2);">Or enter the 6-digit code from your email:</label>
              <input id="otpInput" class="code-input mono" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" required />
              <button type="submit" class="btn primary" style="width:100%;padding:10px;">Sign in (stays logged in 30 days)</button>
            </form>

            <p style="margin-top:16px;font-size:12px;color:var(--ink2);">
              Tip: You can also put <code>behitek.com/admin</code> behind Cloudflare Zero Trust Access for instant single-click email login.
            </p>
          </div>
          <script>
            async function requestCode() {
              const btn = document.getElementById('sendCodeBtn');
              const st = document.getElementById('loginStatus');
              btn.disabled = true;
              st.className = 'status-msg';
              st.textContent = 'Sending login link & code...';
              try {
                const r = await fetch('/api/admin/request-code', { method: 'POST' });
                const d = await r.json().catch(() => ({}));
                if (!r.ok) {
                  st.className = 'status-msg err';
                  st.textContent = d.error || 'Could not send login email. Try again in 30 seconds.';
                  btn.disabled = false;
                  return;
                }
                st.textContent = 'Sent! Click the magic link in your email, or enter the 6-digit code below.';
                document.getElementById('codeForm').style.display = 'block';
                document.getElementById('otpInput').focus();
                setTimeout(() => { btn.disabled = false; }, 30000);
              } catch {
                st.className = 'status-msg err';
                st.textContent = 'Network error. Please try again.';
                btn.disabled = false;
              }
            }
            async function verifyCode(e) {
              e.preventDefault();
              const st = document.getElementById('loginStatus');
              const code = document.getElementById('otpInput').value.trim();
              const r = await fetch('/api/admin/verify-code', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ code })
              });
              if (r.ok) {
                location.reload();
              } else {
                st.className = 'status-msg err';
                st.textContent = 'Invalid or expired code. Request a fresh one above.';
              }
            }
          </script>`
        : `<header>
            <div>
              <span class="badge mono">PRIVATE CONSOLE</span>
              <h1 style="margin-top:6px;">behitek.com | Visitor &amp; Click Activity</h1>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button class="btn" onclick="loadStats()">↻ Refresh</button>
              <a class="btn" href="/" style="text-decoration:none;">← Back to site</a>
              <form method="POST" action="/api/admin/logout" style="display:inline;"><button type="submit" class="btn">Sign out</button></form>
            </div>
          </header>
          ${devNoSecret ? `<div class="warn"><strong>Local Dev Mode:</strong> No auth secrets set locally. In production, login uses Passwordless Email or Cloudflare Access.</div>` : ''}

          <section class="kpi-grid" id="kpis"></section>

          <section class="card" style="margin-bottom:18px;">
            <div class="sec-head">
              <h2>Traffic Trend (<span style="color:var(--accent2)">■ Pageviews</span> · <span style="color:var(--accent)">■ Unique Visitors</span>)</h2>
              <div class="tabs">
                <button class="btn active" id="tabDaily" onclick="setMode('daily')">Daily (30d)</button>
                <button class="btn" id="tabMonthly" onclick="setMode('monthly')">Monthly (12m)</button>
              </div>
            </div>
            <div class="chart" id="chart"></div>
          </section>

          <div class="grid-2">
            <section class="card">
              <div class="sec-head"><h2>Top Pages (30d)</h2></div>
              <table id="topPages"></table>
            </section>
            <section class="card">
              <div class="sec-head"><h2>Top Clicks &amp; Interactions (30d)</h2></div>
              <table id="topClicks"></table>
            </section>
          </div>

          <div class="grid-2">
            <section class="card">
              <div class="sec-head"><h2>Recent Visitors (click row to inspect full activity)</h2></div>
              <table id="visitorsTable"></table>
            </section>
            <section class="card">
              <div class="sec-head">
                <h2>Visitor Activity Trail</h2>
                <span class="mono" id="selectedVid" style="font-size:11px;color:var(--accent);">Select a visitor</span>
              </div>
              <div id="visitorTrail" style="max-height:420px;overflow-y:auto;color:var(--ink2);">Click any visitor on the left to inspect every page viewed, scroll milestone, and click in chronological order.</div>
            </section>
          </div>

          <div class="grid-2">
            <section class="card"><div class="sec-head"><h2>Top Referrers (30d)</h2></div><table id="refTable"></table></section>
            <section class="card"><div class="sec-head"><h2>Countries &amp; Devices (30d)</h2></div><table id="geoTable"></table></section>
          </div>

          <script>
            let statsData = null;
            let mode = 'daily';

            const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

            function renderChart() {
              const rows = mode === 'daily' ? statsData.daily : statsData.monthly;
              const el = document.getElementById('chart');
              if (!rows.length) { el.innerHTML = '<div style="color:var(--ink2)">No events yet. Browse the site to see live tracking!</div>'; return; }
              const maxVal = Math.max(1, ...rows.map(r => Math.max(r.pageviews || 0, r.visitors || 0)));
              el.innerHTML = rows.map(r => {
                const label = mode === 'daily' ? r.day.slice(5) : r.month;
                const pvH = Math.max(3, Math.round(((r.pageviews || 0) / maxVal) * 130));
                const uvH = Math.max(3, Math.round(((r.visitors || 0) / maxVal) * 130));
                return '<div class="bar-col" title="' + esc(label) + ': ' + (r.pageviews||0) + ' views, ' + (r.visitors||0) + ' users, ' + (r.clicks||0) + ' clicks">' +
                  '<div class="bar-pair"><div class="bar pv" style="height:' + pvH + 'px"></div><div class="bar uv" style="height:' + uvH + 'px"></div></div>' +
                  '<div class="bar-lbl mono">' + esc(label) + '</div></div>';
              }).join('');
            }

            function setMode(m) {
              mode = m;
              document.getElementById('tabDaily').classList.toggle('active', m === 'daily');
              document.getElementById('tabMonthly').classList.toggle('active', m === 'monthly');
              renderChart();
            }

            async function inspectVisitor(vid) {
              document.getElementById('selectedVid').textContent = vid;
              const trailEl = document.getElementById('visitorTrail');
              trailEl.textContent = 'Loading...';
              const res = await fetch('/api/admin/visitor?vid=' + encodeURIComponent(vid));
              const data = await res.json();
              if (!data.events?.length) { trailEl.textContent = 'No events recorded.'; return; }
              trailEl.innerHTML = data.events.map(ev => {
                const t = new Date(ev.ts).toLocaleString();
                return '<div class="timeline-item ' + esc(ev.type) + '">' +
                  '<div class="mono" style="font-size:11px;color:var(--ink2);">' + esc(t) + ' · <strong style="color:var(--accent)">' + esc(ev.type.toUpperCase()) + '</strong> · ' + esc(ev.path) + '</div>' +
                  '<div style="margin-top:2px;">' + esc(ev.label || ev.href || '-') + (ev.href ? ' <span class="mono" style="font-size:11px;color:var(--accent2)">(' + esc(ev.href) + ')</span>' : '') + '</div>' +
                '</div>';
              }).join('');
            }

            async function loadStats() {
              const res = await fetch('/api/admin/stats');
              if (!res.ok) { location.reload(); return; }
              statsData = await res.json();
              const k = statsData.kpis;
              const kpiCard = (title, obj) => '<div class="card"><div class="kpi-label mono">' + title + '</div><div class="kpi-val">' + (obj.pageviews||0) + ' <span style="font-size:13px;color:var(--ink2);font-weight:400;">views</span></div><div class="kpi-sub mono">' + (obj.visitors||0) + ' users · ' + (obj.clicks||0) + ' clicks</div></div>';
              document.getElementById('kpis').innerHTML =
                kpiCard('Today', k.today) +
                kpiCard('Last 7 Days', k.last7d) +
                kpiCard('This Month', k.thisMonth) +
                kpiCard('All Time', k.allTime);

              renderChart();

              document.getElementById('topPages').innerHTML = '<tr><th>Path</th><th>Views</th><th>Users</th></tr>' +
                (statsData.topPages.map(p => '<tr><td class="mono">' + esc(p.path) + '</td><td>' + p.views + '</td><td>' + p.visitors + '</td></tr>').join('') || '<tr><td colspan="3">No data yet</td></tr>');

              document.getElementById('topClicks').innerHTML = '<tr><th>Element / Action</th><th>Page</th><th>Clicks</th></tr>' +
                (statsData.topClicks.map(c => '<tr><td><strong>' + esc(c.label) + '</strong>' + (c.href ? '<div class="mono" style="font-size:11px;color:var(--ink2)">' + esc(c.href) + '</div>' : '') + '</td><td class="mono">' + esc(c.path) + '</td><td>' + c.clicks + '</td></tr>').join('') || '<tr><td colspan="3">No clicks yet</td></tr>');

              document.getElementById('visitorsTable').innerHTML = '<tr><th>Visitor</th><th>Last Page</th><th>Views / Clicks</th><th>Last Seen</th></tr>' +
                (statsData.recentVisitors.map(v => '<tr class="clickable" onclick="inspectVisitor(\'' + esc(v.vid) + '\')"><td class="mono" style="color:var(--accent)">' + esc(v.vid.slice(0,12)) + '<div style="font-size:10.5px;color:var(--ink2)">' + esc(v.country||'LOCAL') + ' · ' + esc(v.device) + '</div></td><td class="mono">' + esc(v.last_path) + '</td><td class="mono">' + (v.pageviews||0) + ' / ' + (v.clicks||0) + '</td><td class="mono" style="font-size:11px">' + esc(new Date(v.last_ts).toLocaleTimeString()) + '</td></tr>').join('') || '<tr><td colspan="4">No visitors yet</td></tr>');

              document.getElementById('refTable').innerHTML = '<tr><th>Referrer</th><th>Visits</th></tr>' +
                (statsData.referrers.map(r => '<tr><td class="mono">' + esc(r.ref) + '</td><td>' + r.visits + '</td></tr>').join('') || '<tr><td colspan="2">No data</td></tr>');

              document.getElementById('geoTable').innerHTML = '<tr><th>Country / Device</th><th>Users</th></tr>' +
                statsData.countries.map(c => '<tr><td class="mono">🌍 ' + esc(c.country) + '</td><td>' + c.visitors + '</td></tr>').join('') +
                statsData.devices.map(d => '<tr><td class="mono">💻 ' + esc(d.device) + '</td><td>' + d.visitors + '</td></tr>').join('');
            }
            loadStats();
          </script>`
    }
  </div>
</body>
</html>`;
}
