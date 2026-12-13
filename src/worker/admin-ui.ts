// Self-contained Private Admin Console (Visitor Analytics) served at /admin.

import { SITE } from '../lib/site';

export interface AdminUiOpts {
  needsLogin: boolean;
  devNoSecret: boolean;
}

export function renderAdminHtml(opts: AdminUiOpts): string {
  const { needsLogin, devNoSecret } = opts;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Admin Console | behitek.com</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Be+Vietnam+Pro:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
    rel="stylesheet"
  />
  <style>
    :root {
      --bg: #0a0d13; --card: #111622; --card2: #171e2f; --ink: #ecf1f8; --ink2: #94a3b8;
      --line: rgba(148,163,184,0.18); --line-strong: rgba(148,163,184,0.3);
      --accent: #2dd4bf; --accent2: #38bdf8; --ai: #a78bfa; --danger: #f87171; --warn: #fbbf24;
      --accent-ink: #041517; --grid-dot: rgba(148,163,184,0.13);
      --display: 'Space Grotesk', system-ui, -apple-system, sans-serif;
      --sans: 'Be Vietnam Pro', system-ui, -apple-system, sans-serif;
      --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); background-image: radial-gradient(var(--grid-dot) 1px, transparent 1px); background-size: 24px 24px; color: var(--ink); font-family: var(--sans); font-size: 14px; line-height: 1.55; padding: 20px; -webkit-font-smoothing: antialiased; }
    .wrap { max-width: 1260px; margin: 0 auto; }
    .mono { font-family: var(--mono); }
    header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: 18px; }
    h1 { font-family: var(--display); font-size: 21px; letter-spacing: -0.02em; }
    .badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; border: 1px solid var(--accent); color: var(--accent); background: rgba(45,212,191,0.1); }
    .badge.warn { border-color: var(--warn); color: var(--warn); background: rgba(251,191,36,0.12); }
    .badge.muted { border-color: var(--line); color: var(--ink2); background: var(--card2); }
    .warn-box { margin-bottom: 16px; padding: 11px 14px; border-radius: 8px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.4); color: #fcd34d; font-size: 13px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 20px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px; }
    .kpi-label { font-size: 11.5px; color: var(--ink2); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .kpi-val { font-size: 28px; font-weight: 700; line-height: 1.1; }
    .kpi-sub { font-size: 12px; color: var(--ink2); margin-top: 5px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
    .sec-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }
    .sec-head h2 { font-size: 15px; }
    .tabs { display: flex; gap: 6px; flex-wrap: wrap; }
    .btn { padding: 6px 12px; border-radius: 7px; border: 1px solid var(--line); background: var(--card2); color: var(--ink); cursor: pointer; font: inherit; font-size: 12.5px; transition: border-color .15s, background .15s; }
    .btn:hover:not(:disabled) { border-color: var(--accent); }
    .btn.active, .btn.primary { background: var(--accent); color: #051314; border-color: var(--accent); font-weight: 600; }
    .btn.danger { border-color: rgba(248,113,113,0.45); color: var(--danger); }
    .btn.danger:hover:not(:disabled) { background: rgba(248,113,113,0.14); border-color: var(--danger); }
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
    /* Passwordless login: behitek.com site design language */
    .login-shell { min-height: calc(100vh - 40px); display: grid; place-items: center; }
    .login-card { width: min(440px, 100%); background: var(--card); border: 1px solid var(--line-strong); border-radius: 16px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.4); position: relative; overflow: hidden; }
    .login-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, var(--accent), var(--accent2)); }
    .login-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 22px; }
    .login-brand-name { font-family: var(--display); font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
    .login-chip { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; padding: 5px 12px; border-radius: 999px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.08em; border: 1px solid rgba(45,212,191,0.4); background: rgba(45,212,191,0.1); color: var(--accent); }
    .pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 10px var(--accent); animation: bhPulse 2s ease-in-out infinite; }
    @keyframes bhPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    .login-kicker { font-family: var(--mono); font-size: 10.5px; color: var(--ink2); text-transform: uppercase; letter-spacing: 0.16em; margin-bottom: 8px; }
    .login-title { font-family: var(--display); font-size: 24px; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 18px; }
    .login-ts { display: flex; justify-content: center; margin-bottom: 14px; }
    .login-ts:empty { display: none; margin-bottom: 0; }
    .btn-primary-lg { display: flex; width: 100%; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: 9px; background: var(--accent); color: var(--accent-ink); font-family: var(--sans); font-weight: 600; font-size: 14px; border: none; cursor: pointer; transition: transform 0.15s, filter 0.15s; }
    .btn-primary-lg:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
    .btn-primary-lg:disabled { opacity: 0.55; cursor: not-allowed; }
    input, textarea { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; }
    input:focus, textarea:focus { outline: none; border-color: var(--accent); }
    .code-input { letter-spacing: 0.35em; text-align: center; font-size: 20px; font-weight: 700; margin: 10px 0 12px; }
    .status-msg { margin-top: 12px; font-size: 13px; color: var(--accent); min-height: 20px; }
    .status-msg.err { color: var(--danger); }

    .empty-state { flex: 1; display: grid; place-items: center; padding: 36px; text-align: center; color: var(--ink2); }

    @media (max-width: 900px) {
      .kpi-grid, .grid-2 { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    ${
      needsLogin
        ? `<div class="login-shell">
            <div class="login-card">
              <div class="login-brand">
                <svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <rect x="2" y="2" width="60" height="60" rx="15" fill="#0b111c" stroke="var(--accent)" stroke-width="4" />
                  <path d="M16 21L30 32L16 43" stroke="var(--accent)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M34 43H48" stroke="var(--accent2)" stroke-width="5.5" stroke-linecap="round" />
                </svg>
                <span class="login-brand-name">behitek.com</span>
                <span class="login-chip"><span class="pulse-dot"></span>PRIVATE CONSOLE</span>
              </div>
              <div class="login-kicker">ACCESS // RESTRICTED</div>
              <h1 class="login-title">Sign in to your console</h1>
              <div class="login-ts" id="loginTurnstile"></div>
              <button type="button" id="sendCodeBtn" class="btn-primary-lg" onclick="requestCode()">
                Send login link &amp; code
              </button>
              <div class="status-msg" id="loginStatus"></div>

              <form id="codeForm" style="display:none;margin-top:14px;padding-top:16px;border-top:1px solid var(--line);" onsubmit="verifyCode(event)">
                <label for="otpInput" style="display:block;font-size:12.5px;color:var(--ink2);margin-bottom:2px;">Or enter the 6-digit code from your email:</label>
                <input id="otpInput" class="code-input mono" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" required />
                <button type="submit" class="btn-primary-lg">Sign in (stays logged in 30 days)</button>
              </form>
            </div>
          </div>
          <script>
            // Turnstile gate for the public request-code endpoint
            let tsToken = '';
            let tsWidgetId = null;
            (function loadTurnstile() {
              const s = document.createElement('script');
              s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
              s.async = true;
              s.onload = () => {
                const mount = document.getElementById('loginTurnstile');
                if (!window.turnstile || !mount) return;
                try {
                  tsWidgetId = window.turnstile.render(mount, {
                    sitekey: '${SITE.turnstileSiteKey}',
                    theme: 'dark',
                    callback: (t) => { tsToken = t; },
                    'expired-callback': () => { tsToken = ''; },
                    'error-callback': () => { tsToken = ''; },
                  });
                } catch {}
              };
              document.head.appendChild(s);
            })();

            async function requestCode() {
              const btn = document.getElementById('sendCodeBtn');
              const st = document.getElementById('loginStatus');
              // Widget rendered but the check not completed yet: ask before hitting the API.
              if (tsWidgetId && !tsToken) {
                st.className = 'status-msg err';
                st.textContent = 'Please complete the human check first.';
                return;
              }
              btn.disabled = true;
              st.className = 'status-msg';
              st.textContent = 'Sending login link & code...';
              try {
                const r = await fetch('/api/admin/request-code', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ token: tsToken }),
                });
                const d = await r.json().catch(() => ({}));
                if (!r.ok) {
                  st.className = 'status-msg err';
                  st.textContent = d.error || 'Could not send login email. Try again in 30 seconds.';
                  if (r.status === 403 && tsWidgetId && window.turnstile) {
                    try { window.turnstile.reset(tsWidgetId); } catch {}
                    tsToken = '';
                  }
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
              <h1 style="margin-top:6px;">behitek.com | Visitor &amp; Click Analytics</h1>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button class="btn" onclick="loadStats()">↻ Refresh</button>
              <a class="btn" href="/" style="text-decoration:none;">← Back to site</a>
              <form method="POST" action="/api/admin/logout" style="display:inline;"><button type="submit" class="btn">Sign out</button></form>
            </div>
          </header>
          ${devNoSecret ? `<div class="warn-box"><strong>Local Dev Mode:</strong> No auth secrets set locally. In production, login uses Passwordless Email or Cloudflare Access.</div>` : ''}

          <div id="viewAnalytics">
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
          </div>

          <script>
            let statsData = null;
            let mode = 'daily';

            const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

            // Safe API fetch: 10s timeout + never throws on bad JSON, so the UI can
            // always show an error state instead of hanging on "Loading..." forever.
            async function apiFetch(url, opts = {}) {
              const ctrl = new AbortController();
              const timer = setTimeout(() => ctrl.abort(), 10000);
              try {
                const res = await fetch(url, { ...opts, signal: ctrl.signal });
                const data = await res.json().catch(() => null);
                return { ok: res.ok, status: res.status, data };
              } catch (err) {
                return { ok: false, status: 0, data: null, error: err && err.name === 'AbortError' ? 'Request timed out' : 'Network error' };
              } finally {
                clearTimeout(timer);
              }
            }

            /* Analytics Functions */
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
              const { ok, data, error } = await apiFetch('/api/admin/visitor?vid=' + encodeURIComponent(vid));
              if (!ok || !data) {
                trailEl.textContent = 'Failed to load activity trail (' + (error || 'request failed') + ').';
                return;
              }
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
              const { ok, status, data, error } = await apiFetch('/api/admin/stats');
              if (!ok) {
                if (!statsData) {
                  document.getElementById('kpis').innerHTML =
                    '<div class="card" style="grid-column:1/-1;color:var(--ink2);">Could not load analytics (' + esc(error || ('HTTP ' + status)) + ').' +
                    '<br><button type="button" class="btn" style="margin-top:10px;" onclick="loadStats()">↻ Retry</button></div>';
                }
                return;
              }
              statsData = data;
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
                (statsData.recentVisitors.map(v => '<tr class="clickable" data-vid="' + esc(v.vid) + '"><td class="mono" style="color:var(--accent)">' + esc(v.vid.slice(0,12)) + '<div style="font-size:10.5px;color:var(--ink2)">' + esc(v.country||'LOCAL') + ' · ' + esc(v.device) + '</div></td><td class="mono">' + esc(v.last_path) + '</td><td class="mono">' + (v.pageviews||0) + ' / ' + (v.clicks||0) + '</td><td class="mono" style="font-size:11px">' + esc(new Date(v.last_ts).toLocaleTimeString()) + '</td></tr>').join('') || '<tr><td colspan="4">No visitors yet</td></tr>');

              document.getElementById('refTable').innerHTML = '<tr><th>Referrer</th><th>Visits</th></tr>' +
                (statsData.referrers.map(r => '<tr><td class="mono">' + esc(r.ref) + '</td><td>' + r.visits + '</td></tr>').join('') || '<tr><td colspan="2">No data</td></tr>');

              document.getElementById('geoTable').innerHTML = '<tr><th>Country / Device</th><th>Users</th></tr>' +
                statsData.countries.map(c => '<tr><td class="mono">🌍 ' + esc(c.country) + '</td><td>' + c.visitors + '</td></tr>').join('') +
                statsData.devices.map(d => '<tr><td class="mono">💻 ' + esc(d.device) + '</td><td>' + d.visitors + '</td></tr>').join('');
            }

            document.getElementById('visitorsTable').addEventListener('click', (e) => {
              const tr = e.target.closest('tr[data-vid]');
              if (tr && tr.dataset.vid) inspectVisitor(tr.dataset.vid);
            });

            loadStats();
          </script>`
    }
  </div>
</body>
</html>`;
}
