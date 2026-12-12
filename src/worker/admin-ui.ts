// Self-contained Private Admin Console (Live Chat Inbox + Visitor Analytics) served at /admin.

export interface AdminUiOpts {
  needsLogin: boolean;
  devNoSecret: boolean;
  maskedEmail: string;
  hasEmailLogin: boolean;
  hasTelegram: boolean;
}

export function renderAdminHtml(opts: AdminUiOpts): string {
  const { needsLogin, devNoSecret, maskedEmail, hasEmailLogin, hasTelegram } = opts;
  const escAttr = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const emailChip = maskedEmail ? `<span class="email-chip">${escAttr(maskedEmail)}</span>` : '';
  const deliveryHint =
    [
      hasEmailLogin && emailChip ? emailChip : hasEmailLogin ? 'your owner email' : '',
      hasTelegram ? 'Telegram' : '',
    ]
      .filter(Boolean)
      .join(' & ') || 'your owner email';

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
    .badge.ai { border-color: var(--ai); color: var(--ai); background: rgba(167,139,250,0.12); }
    .badge.warn { border-color: var(--warn); color: var(--warn); background: rgba(251,191,36,0.12); }
    .badge.muted { border-color: var(--line); color: var(--ink2); background: var(--card2); }
    .warn-box { margin-bottom: 16px; padding: 11px 14px; border-radius: 8px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.4); color: #fcd34d; font-size: 13px; }
    .nav-tabs { display: flex; gap: 8px; margin-bottom: 18px; flex-wrap: wrap; align-items: center; }
    .nav-tab { padding: 8px 15px; border-radius: 9px; border: 1px solid var(--line); background: var(--card); color: var(--ink2); cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; }
    .nav-tab.active { background: var(--accent); color: #051314; border-color: var(--accent); }
    .pill-count { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: #ef4444; color: #fff; font-size: 11px; font-weight: 700; display: inline-grid; place-items: center; }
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
    /* Passwordless login — behitek.com site design language */
    .login-shell { min-height: calc(100vh - 40px); display: grid; place-items: center; }
    .login-card { width: min(440px, 100%); background: var(--card); border: 1px solid var(--line-strong); border-radius: 16px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.4); position: relative; overflow: hidden; }
    .login-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, var(--accent), var(--accent2)); }
    .login-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 22px; }
    .login-brand-name { font-family: var(--display); font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
    .login-chip { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; padding: 5px 12px; border-radius: 999px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.08em; border: 1px solid rgba(45,212,191,0.4); background: rgba(45,212,191,0.1); color: var(--accent); }
    .pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 10px var(--accent); animation: bhPulse 2s ease-in-out infinite; }
    @keyframes bhPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    .login-kicker { font-family: var(--mono); font-size: 10.5px; color: var(--ink2); text-transform: uppercase; letter-spacing: 0.16em; margin-bottom: 8px; }
    .login-title { font-family: var(--display); font-size: 24px; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 8px; }
    .login-sub { color: var(--ink2); font-size: 13.5px; margin-bottom: 18px; }
    .email-chip { font-family: var(--mono); font-size: 12px; color: var(--accent); background: rgba(45,212,191,0.08); border: 1px solid rgba(45,212,191,0.25); padding: 1px 7px; border-radius: 6px; white-space: nowrap; }
    .btn-primary-lg { display: flex; width: 100%; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: 9px; background: var(--accent); color: var(--accent-ink); font-family: var(--sans); font-weight: 600; font-size: 14px; border: none; cursor: pointer; transition: transform 0.15s, filter 0.15s; }
    .btn-primary-lg:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
    .btn-primary-lg:disabled { opacity: 0.55; cursor: not-allowed; }
    .login-tip { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--line); font-size: 12px; color: var(--ink2); }
    .login-tip code { font-family: var(--mono); font-size: 11.5px; color: var(--ink); background: var(--card2); padding: 1px 5px; border-radius: 5px; }
    input, textarea { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; }
    input:focus, textarea:focus { outline: none; border-color: var(--accent); }
    .code-input { letter-spacing: 0.35em; text-align: center; font-size: 20px; font-weight: 700; margin: 10px 0 12px; }
    .status-msg { margin-top: 12px; font-size: 13px; color: var(--accent); min-height: 20px; }
    .status-msg.err { color: var(--danger); }

    /* Live Chat Inbox Layout */
    .llm-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; margin-bottom: 14px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; font-size: 13px; }
    .chat-shell { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 14px; min-height: 580px; }
    .chat-list-pane { background: var(--card); border: 1px solid var(--line); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; max-height: 700px; }
    .chat-list-head { padding: 12px 14px; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .chat-list-body { flex: 1; overflow-y: auto; }
    .thread-row { padding: 12px 14px; border-bottom: 1px solid var(--line); cursor: pointer; transition: background .12s; display: flex; flex-direction: column; gap: 4px; }
    .thread-row:hover { background: rgba(45,212,191,0.06); }
    .thread-row.active { background: rgba(45,212,191,0.12); border-left: 3px solid var(--accent); padding-left: 11px; }
    .thread-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .thread-name { font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .thread-time { font-size: 11px; color: var(--ink2); flex-shrink: 0; }
    .thread-preview { font-size: 12.5px; color: var(--ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .thread-tags { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; margin-top: 2px; }
    .mini-tag { font-size: 10.5px; padding: 1px 6px; border-radius: 5px; background: var(--card2); border: 1px solid var(--line); color: var(--ink2); }
    .mini-tag.unread { background: rgba(239,68,68,0.18); border-color: rgba(239,68,68,0.45); color: #fca5a5; font-weight: 700; }
    .mini-tag.route { border-color: rgba(56,189,248,0.4); color: var(--accent2); }
    .mini-tag.resolved { color: #86efac; border-color: rgba(134,239,172,0.3); }

    .chat-detail-pane { background: var(--card); border: 1px solid var(--line); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; max-height: 700px; }
    .chat-detail-head { padding: 13px 16px; border-bottom: 1px solid var(--line); background: var(--card2); display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .chat-meta-line { font-size: 12px; color: var(--ink2); margin-top: 3px; display: flex; gap: 10px; flex-wrap: wrap; }
    .online-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(34,197,94,0.14); color: #86efac; border: 1px solid rgba(34,197,94,0.35); }
    .offline-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--card); color: var(--ink2); border: 1px solid var(--line); }
    .chat-msgs { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; background: var(--bg); }
    .cmsg { max-width: 82%; display: flex; flex-direction: column; gap: 3px; }
    .cmsg.v { align-self: flex-start; }
    .cmsg.a, .cmsg.b { align-self: flex-end; align-items: flex-end; }
    .cmsg-bub { padding: 10px 13px; border-radius: 14px; white-space: pre-wrap; word-break: break-word; font-size: 13.5px; line-height: 1.5; }
    .cmsg.v .cmsg-bub { background: var(--card2); border: 1px solid var(--line); border-bottom-left-radius: 4px; }
    .cmsg.a .cmsg-bub { background: linear-gradient(135deg, #0284c7, #0d9488); color: #fff; border-bottom-right-radius: 4px; }
    .cmsg.b .cmsg-bub { background: rgba(167,139,250,0.14); border: 1px solid rgba(167,139,250,0.4); color: var(--ink); border-bottom-right-radius: 4px; }
    .cmsg-meta { font-size: 10.5px; color: var(--ink2); padding: 0 4px; }
    .chat-reply-box { padding: 12px 14px; border-top: 1px solid var(--line); background: var(--card); display: flex; gap: 10px; align-items: flex-end; }
    .chat-reply-box textarea { resize: vertical; min-height: 44px; max-height: 130px; font-size: 13.5px; }
    .empty-state { flex: 1; display: grid; place-items: center; padding: 36px; text-align: center; color: var(--ink2); }

    @media (max-width: 900px) {
      .kpi-grid, .grid-2, .chat-shell { grid-template-columns: 1fr; }
      .chat-list-pane { max-height: 300px; }
      .chat-detail-pane { min-height: 480px; }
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
              <div class="login-kicker">ACCESS // PASSWORDLESS_LOGIN</div>
              <h1 class="login-title">Sign in to your console</h1>
              <p class="login-sub">
                No password needed. A one-time magic link &amp; 6-digit code will be sent to ${deliveryHint}.
              </p>
              <button type="button" id="sendCodeBtn" class="btn-primary-lg" onclick="requestCode()">
                Send login link &amp; code
              </button>
              <div class="status-msg" id="loginStatus"></div>

              <form id="codeForm" style="display:none;margin-top:14px;padding-top:16px;border-top:1px solid var(--line);" onsubmit="verifyCode(event)">
                <label for="otpInput" style="display:block;font-size:12.5px;color:var(--ink2);margin-bottom:2px;">Or enter the 6-digit code from your email:</label>
                <input id="otpInput" class="code-input mono" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code" required />
                <button type="submit" class="btn-primary-lg">Sign in (stays logged in 30 days)</button>
              </form>

              <p class="login-tip">
                Tip: you can also put <code>behitek.com/admin</code> behind Cloudflare Zero Trust Access for instant single-click email login.
              </p>
            </div>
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
              <h1 style="margin-top:6px;">behitek.com | Live Chat &amp; Analytics</h1>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button class="btn" onclick="refreshCurrent()">↻ Refresh</button>
              <a class="btn" href="/" style="text-decoration:none;">← Back to site</a>
              <form method="POST" action="/api/admin/logout" style="display:inline;"><button type="submit" class="btn">Sign out</button></form>
            </div>
          </header>
          ${devNoSecret ? `<div class="warn-box"><strong>Local Dev Mode:</strong> No auth secrets set locally. In production, login uses Passwordless Email or Cloudflare Access.</div>` : ''}

          <nav class="nav-tabs">
            <button type="button" class="nav-tab active" id="navChats" onclick="switchView('chats')">
              💬 Live Chats <span class="pill-count" id="unreadTotalPill" style="display:none;">0</span>
            </button>
            <button type="button" class="nav-tab" id="navAnalytics" onclick="switchView('analytics')">
              📊 Analytics &amp; Activity
            </button>
          </nav>

          <!-- VIEW 1: LIVE CHAT MANAGEMENT -->
          <div id="viewChats">
            <div class="llm-bar" id="llmBar">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <span class="badge ai mono">LOCAL LLM</span>
                <span id="llmStatusText" style="color:var(--ink2);">Checking optional local LLM config...</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <button type="button" class="btn" id="llmToggleBtn" onclick="toggleGlobalLlm()" style="display:none;">Pause AI</button>
                <button type="button" class="btn" id="llmTestBtn" onclick="testLlm()" style="display:none;">Test LLM</button>
              </div>
            </div>

            <div class="chat-shell">
              <aside class="chat-list-pane">
                <div class="chat-list-head">
                  <strong style="font-size:13.5px;">Conversations</strong>
                  <div class="tabs">
                    <button type="button" class="btn active" id="fltAll" onclick="setChatFilter('all')">All</button>
                    <button type="button" class="btn" id="fltUnread" onclick="setChatFilter('unread')">Unread</button>
                    <button type="button" class="btn" id="fltOpen" onclick="setChatFilter('open')">Open</button>
                  </div>
                </div>
                <div class="chat-list-body" id="chatThreadList">
                  <div class="empty-state">Loading conversations...</div>
                </div>
              </aside>

              <section class="chat-detail-pane" id="chatDetailPane">
                <div class="empty-state">
                  <div>
                    <div style="font-size:28px;margin-bottom:8px;">💬</div>
                    <strong>Select a conversation on the left</strong>
                    <div style="font-size:12.5px;margin-top:4px;">View visitor details, read messages, and reply live via WebSocket.</div>
                  </div>
                </div>
              </section>
            </div>
          </div>

          <!-- VIEW 2: ANALYTICS & ACTIVITY -->
          <div id="viewAnalytics" style="display:none;">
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
            let activeView = 'chats';
            let statsData = null;
            let mode = 'daily';
            let chatListData = null;
            let chatFilter = 'all';
            let selectedCid = '';
            let selectedChatState = null;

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

            const relTime = (ts) => {
              if (!ts) return '';
              const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
              if (diff < 60) return 'just now';
              if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
              if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
              return new Date(ts).toLocaleDateString();
            };

            function switchView(v) {
              activeView = v;
              document.getElementById('viewChats').style.display = v === 'chats' ? 'block' : 'none';
              document.getElementById('viewAnalytics').style.display = v === 'analytics' ? 'block' : 'none';
              document.getElementById('navChats').classList.toggle('active', v === 'chats');
              document.getElementById('navAnalytics').classList.toggle('active', v === 'analytics');
              if (v === 'analytics' && !statsData) loadStats();
              if (v === 'chats') loadChats();
            }

            function refreshCurrent() {
              if (activeView === 'chats') {
                loadChats();
                if (selectedCid) openChatThread(selectedCid, true);
              } else {
                loadStats();
              }
            }

            function setChatFilter(f) {
              chatFilter = f;
              document.getElementById('fltAll').classList.toggle('active', f === 'all');
              document.getElementById('fltUnread').classList.toggle('active', f === 'unread');
              document.getElementById('fltOpen').classList.toggle('active', f === 'open');
              renderThreadList();
            }

            function renderLlmBar() {
              if (!chatListData?.llm) return;
              const l = chatListData.llm;
              const st = document.getElementById('llmStatusText');
              const tog = document.getElementById('llmToggleBtn');
              const tst = document.getElementById('llmTestBtn');
              if (!l.configured) {
                st.innerHTML = 'Not configured (optional). Set <code>LLM_BASE_URL</code> &amp; <code>LLM_API_KEY</code> secrets to enable local llama replies.';
                tog.style.display = 'none';
                tst.style.display = 'none';
                return;
              }
              const cooldownNote = l.cooldownUntil > Date.now() ? ' · <span style="color:var(--warn)">cooling down (offline)</span>' : '';
              st.innerHTML = (l.enabled ? '<strong style="color:var(--accent)">Enabled</strong>' : '<strong style="color:var(--warn)">Paused</strong>') +
                ' · Model: <code class="mono">' + esc(l.model) + '</code> · Today: <strong class="mono">' + l.usedToday + ' / ' + l.dailyLimit + '</strong>' + cooldownNote;
              tog.style.display = 'inline-block';
              tog.textContent = l.enabled ? 'Pause AI Globally' : 'Enable AI Globally';
              tst.style.display = 'inline-block';
            }

            async function toggleGlobalLlm() {
              if (!chatListData?.llm) return;
              const next = !chatListData.llm.enabled;
              await fetch('/api/admin/llm-config', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ enabled: next }),
              });
              loadChats();
            }

            async function testLlm() {
              const btn = document.getElementById('llmTestBtn');
              const st = document.getElementById('llmStatusText');
              btn.disabled = true;
              btn.textContent = 'Testing...';
              try {
                const r = await fetch('/api/admin/llm-test', { method: 'POST' });
                const d = await r.json();
                if (d.ok) {
                  st.innerHTML = '<strong style="color:var(--accent)">✓ Online (' + d.latencyMs + 'ms)</strong> · Sample: ' + esc(d.sample || 'OK');
                } else {
                  st.innerHTML = '<strong style="color:var(--danger)">✗ Unreachable (' + d.latencyMs + 'ms)</strong> · ' + esc(d.error || 'Error');
                }
              } catch {
                st.innerHTML = '<strong style="color:var(--danger)">✗ Network error</strong>';
              } finally {
                btn.disabled = false;
                btn.textContent = 'Test LLM';
              }
            }

            function renderThreadList() {
              const el = document.getElementById('chatThreadList');
              if (!chatListData) return;
              let items = chatListData.threads || [];
              if (chatFilter === 'unread') items = items.filter((t) => (t.unread || 0) > 0);
              if (chatFilter === 'open') items = items.filter((t) => t.status !== 'resolved');
              if (!items.length) {
                el.innerHTML = '<div class="empty-state">No conversations match this filter yet.</div>';
                return;
              }
              el.innerHTML = items.map((t) => {
                const title = t.name ? esc(t.name) : ('Anonymous #' + esc(t.cid.slice(0, 7)));
                const prefix = t.last_who === 'a' ? 'You: ' : t.last_who === 'b' ? 'AI: ' : '';
                return '<div class="thread-row ' + (selectedCid === t.cid ? 'active' : '') + '" data-cid="' + esc(t.cid) + '">' +
                  '<div class="thread-top">' +
                    '<div class="thread-name">' + title + (t.contact ? ' <span style="font-weight:400;color:var(--ink2);font-size:11.5px;">(' + esc(t.contact) + ')</span>' : '') + '</div>' +
                    '<div class="thread-time mono">' + esc(relTime(t.last_ts)) + '</div>' +
                  '</div>' +
                  '<div class="thread-preview">' + esc(prefix + (t.last_msg || '(no messages yet)')) + '</div>' +
                  '<div class="thread-tags mono">' +
                    (t.unread > 0 ? '<span class="mini-tag unread">' + t.unread + ' new</span>' : '') +
                    (t.route ? '<span class="mini-tag route">' + esc(t.route) + '</span>' : '') +
                    (t.country ? '<span class="mini-tag">' + esc(t.country) + '</span>' : '') +
                    '<span class="mini-tag">' + esc((t.lang || 'en').toUpperCase()) + '</span>' +
                    (t.status === 'resolved' ? '<span class="mini-tag resolved">resolved</span>' : '') +
                  '</div>' +
                '</div>';
              }).join('');
            }

            async function loadChats() {
              const { ok, status, data, error } = await apiFetch('/api/admin/chats');
              if (!ok) {
                // Never location.reload() here: on 401/500 that caused an infinite
                // reload loop that looked like "Loading conversations..." forever.
                const listEl = document.getElementById('chatThreadList');
                if (status === 401) {
                  listEl.innerHTML = '<div class="empty-state">Session expired or not authorized.' +
                    '<br><button type="button" class="btn primary" style="margin-top:10px;" onclick="location.reload()">Sign in again</button></div>';
                } else if (!chatListData) {
                  listEl.innerHTML = '<div class="empty-state">Could not load conversations (' + esc(error || ('HTTP ' + status)) + ').' +
                    '<br><button type="button" class="btn" style="margin-top:10px;" onclick="loadChats()">↻ Retry</button></div>';
                }
                // If we already have a list rendered, keep it (transient refresh failure).
                return;
              }
              chatListData = data;
              const pill = document.getElementById('unreadTotalPill');
              if (chatListData.totalUnread > 0) {
                pill.textContent = String(chatListData.totalUnread);
                pill.style.display = 'inline-grid';
              } else {
                pill.style.display = 'none';
              }
              renderLlmBar();
              renderThreadList();
            }

            async function openChatThread(cid, silent = false) {
              selectedCid = cid;
              renderThreadList();
              const pane = document.getElementById('chatDetailPane');
              if (!silent) {
                pane.innerHTML = '<div class="empty-state">Loading conversation...</div>';
              }
              const { ok, data, error } = await apiFetch('/api/admin/chat?cid=' + encodeURIComponent(cid));
              if (!ok || !data) {
                if (!silent) {
                  pane.innerHTML = '<div class="empty-state">Failed to load conversation (' + esc(error || 'request failed') + ').' +
                    '<br><button type="button" class="btn" style="margin-top:10px;" data-act="retry-thread" data-cid="' + esc(cid) + '">↻ Retry</button></div>';
                }
                return;
              }
              selectedChatState = data;
              renderChatDetail();
              // Clear local unread counter immediately
              if (chatListData?.threads) {
                const row = chatListData.threads.find((t) => t.cid === cid);
                if (row && row.unread) {
                  chatListData.totalUnread = Math.max(0, (chatListData.totalUnread || 0) - row.unread);
                  row.unread = 0;
                  const pill = document.getElementById('unreadTotalPill');
                  pill.textContent = String(chatListData.totalUnread);
                  pill.style.display = chatListData.totalUnread > 0 ? 'inline-grid' : 'none';
                  renderThreadList();
                }
              }
            }

            function renderChatDetail() {
              const pane = document.getElementById('chatDetailPane');
              const s = selectedChatState;
              if (!s) return;
              const m = s.meta || {};
              const title = m.name ? esc(m.name) : ('Anonymous #' + esc(s.cid.slice(0, 8)));
              const aiPaused = m.ai_paused === '1';
              const isResolved = m.status === 'resolved';

              // Preserve draft text if polling updated the view
              const prevDraft = document.getElementById('adminReplyInput')?.value || '';
              const wasFocused = document.activeElement?.id === 'adminReplyInput';

              const msgsHtml = (s.messages || []).length
                ? s.messages.map((msg) => {
                    const whoLabel = msg.who === 'v' ? (m.name || 'Visitor') : msg.who === 'b' ? 'AI Assistant' : 'You (Hieu)';
                    return '<div class="cmsg ' + esc(msg.who) + '">' +
                      '<div class="cmsg-bub">' + esc(msg.body) + '</div>' +
                      '<div class="cmsg-meta mono">' + esc(whoLabel) + ' · ' + esc(new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) + '</div>' +
                    '</div>';
                  }).join('')
                : '<div class="empty-state">No messages in this conversation yet.</div>';

              pane.innerHTML =
                '<div class="chat-detail-head">' +
                  '<div>' +
                    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                      '<strong style="font-size:15px;">' + title + '</strong>' +
                      (s.online > 0
                        ? '<span class="online-pill mono">● Online (' + s.online + ')</span>'
                        : '<span class="offline-pill mono">○ Offline</span>') +
                      (m.route ? '<span class="badge mono">' + esc(m.route) + '</span>' : '') +
                      (aiPaused ? '<span class="badge warn mono">AI Paused</span>' : '<span class="badge ai mono">AI Active</span>') +
                    '</div>' +
                    '<div class="chat-meta-line mono">' +
                      (m.contact ? '<span>📬 ' + esc(m.contact) + '</span>' : '<span>No contact info</span>') +
                      '<span>Page: ' + esc(m.page || '/') + '</span>' +
                      (m.country ? '<span>🌍 ' + esc(m.country) + '</span>' : '') +
                      '<span>Lang: ' + esc((m.lang || 'en').toUpperCase()) + '</span>' +
                      (m.vid ? '<a href="#" data-act="trail" data-vid="' + esc(m.vid) + '" style="color:var(--accent);">Inspect activity trail →</a>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<button type="button" class="btn" data-act="ai">' + (aiPaused ? 'Resume AI' : 'Pause AI') + '</button>' +
                    '<button type="button" class="btn" data-act="resolve" data-status="' + (isResolved ? 'open' : 'resolved') + '">' + (isResolved ? 'Reopen' : '✓ Resolve') + '</button>' +
                    '<button type="button" class="btn danger" data-act="delete">Delete</button>' +
                  '</div>' +
                '</div>' +
                '<div class="chat-msgs" id="adminChatMsgs">' + msgsHtml + '</div>' +
                '<form class="chat-reply-box" onsubmit="sendAdminReply(event)">' +
                  '<textarea id="adminReplyInput" rows="2" placeholder="Reply live to ' + title + '... (Ctrl+Enter to send)"></textarea>' +
                  '<button type="submit" class="btn primary" id="adminSendBtn" style="padding:10px 16px;white-space:nowrap;">Send Reply</button>' +
                '</form>';

              const msgsEl = document.getElementById('adminChatMsgs');
              if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;
              const draftEl = document.getElementById('adminReplyInput');
              if (draftEl && prevDraft) draftEl.value = prevDraft;
              if (draftEl) {
                draftEl.addEventListener('keydown', (ev) => {
                  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') sendAdminReply(ev);
                });
              }
              if (draftEl && wasFocused) draftEl.focus();
            }

            async function sendAdminReply(e) {
              if (e) e.preventDefault();
              if (!selectedCid) return;
              const inp = document.getElementById('adminReplyInput');
              const btn = document.getElementById('adminSendBtn');
              const text = (inp?.value || '').trim();
              if (!text) return;
              btn.disabled = true;
              try {
                const r = await fetch('/api/admin/chat/reply', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ cid: selectedCid, text }),
                });
                if (r.ok) {
                  inp.value = '';
                  await openChatThread(selectedCid, true);
                  await loadChats();
                } else {
                  alert('Reply failed (HTTP ' + r.status + '). Your text is still in the box — please try again.');
                }
              } catch {
                alert('Reply failed (network error). Your text is still in the box — please try again.');
              } finally {
                if (btn) btn.disabled = false;
              }
            }

            async function controlChat(opts) {
              if (!selectedCid) return;
              await fetch('/api/admin/chat/control', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ cid: selectedCid, ...opts }),
              });
              await openChatThread(selectedCid, true);
              await loadChats();
            }

            async function deleteChat() {
              if (!selectedCid) return;
              if (!confirm('Delete this conversation and its message history?')) return;
              await fetch('/api/admin/chat/control', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ cid: selectedCid, remove: true }),
              });
              selectedCid = '';
              selectedChatState = null;
              document.getElementById('chatDetailPane').innerHTML = '<div class="empty-state">Conversation deleted.</div>';
              await loadChats();
            }

            async function jumpToVisitor(vid) {
              switchView('analytics');
              if (!statsData) await loadStats();
              inspectVisitor(vid);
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

            // Delegated click handlers. IMPORTANT: rows/buttons carry data-* attributes
            // instead of inline onclick="fn('...')" strings — embedding quotes inside
            // onclick attributes of this template-literal-generated script once produced
            // a SyntaxError that killed the whole console (stuck on "Loading conversations...").
            document.getElementById('chatThreadList').addEventListener('click', (e) => {
              const row = e.target.closest('.thread-row');
              if (row && row.dataset.cid) openChatThread(row.dataset.cid);
            });
            document.getElementById('chatDetailPane').addEventListener('click', (e) => {
              const el = e.target.closest('[data-act]');
              if (!el) return;
              e.preventDefault();
              const act = el.dataset.act;
              if (act === 'ai') controlChat({ aiPaused: !(selectedChatState?.meta?.ai_paused === '1') });
              else if (act === 'resolve') controlChat({ status: el.dataset.status });
              else if (act === 'delete') deleteChat();
              else if (act === 'trail') jumpToVisitor(el.dataset.vid);
              else if (act === 'retry-thread') openChatThread(el.dataset.cid);
            });
            document.getElementById('visitorsTable').addEventListener('click', (e) => {
              const tr = e.target.closest('tr[data-vid]');
              if (tr && tr.dataset.vid) inspectVisitor(tr.dataset.vid);
            });

            loadChats();
            // Auto-refresh live chats every 6 seconds while tab is visible
            setInterval(() => {
              if (document.hidden || activeView !== 'chats') return;
              loadChats();
              if (selectedCid) openChatThread(selectedCid, true);
            }, 6000);
          </script>`
    }
  </div>
</body>
</html>`;
}
