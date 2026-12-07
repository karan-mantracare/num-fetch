function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveBaseUrl(configuredUrl) {
  const raw = typeof configuredUrl === 'string' ? configuredUrl.trim() : '';
  if (!raw) {
    return 'https://platform.mantracare.com';
  }
  return raw.replace(/\/+$/, '');
}

function renderApiDocHtml({ baseUrl = resolveBaseUrl(process.env.PUBLIC_API_BASE_URL || process.env.API_BASE_URL) } = {}) {
  const safeBaseUrl = escapeHtml(baseUrl);
  const curlCommand = [
    `curl --request POST '${safeBaseUrl}/num-fetch' \\`,
    `  --header 'X-API-Key: YOUR_API_KEY' \\`,
    `  --header 'Content-Type: application/json' \\`,
    `  --data '{"phone":"+919876543210"}'`,
  ].join('\n');

  const successJson = JSON.stringify(
    {
      phone_data: {
        success: true,
        countryCode: '91',
        country: 'IN',
        nationalNumber: '9876543210',
        fullNumber: '+919876543210',
        internationalFormat: '+91 98765 43210',
      },
    },
    null,
    2
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Phone Number Lookup API — Documentation</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #0f172a;
      --surface: #1e293b;
      --border: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --code-bg: #020617;
      --ok: #22c55e;
      --warn: #f59e0b;
      --err: #ef4444;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f8fafc;
        --surface: #ffffff;
        --border: #e2e8f0;
        --text: #0f172a;
        --muted: #475569;
        --accent: #0284c7;
        --code-bg: #0f172a;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
    }
    main {
      max-width: 860px;
      margin: 0 auto;
      padding: 2.5rem 1.25rem 4rem;
    }
    h1 { margin: 0 0 0.5rem; font-size: 1.875rem; }
    h2 { margin: 2rem 0 0.75rem; font-size: 1.25rem; border-bottom: 1px solid var(--border); padding-bottom: 0.4rem; }
    p { margin: 0.5rem 0 1rem; color: var(--muted); }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1.25rem;
      margin-top: 1rem;
    }
    .endpoint {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.95rem;
    }
    .method {
      background: var(--accent);
      color: #fff;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 6px;
      font-size: 0.8rem;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    .code-wrap {
      position: relative;
      margin-top: 0.75rem;
    }
    pre {
      margin: 0;
      background: var(--code-bg);
      color: #e2e8f0;
      padding: 1rem 1.1rem;
      border-radius: 8px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.875rem;
      line-height: 1.5;
    }
    .copy-btn {
      position: absolute;
      top: 0.6rem;
      right: 0.6rem;
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid #475569;
      border-radius: 6px;
      padding: 0.35rem 0.7rem;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .copy-btn:hover { background: #334155; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 0.75rem;
      font-size: 0.92rem;
    }
    th, td {
      text-align: left;
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    th { color: var(--muted); font-weight: 600; }
    .badge {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 700;
      font-size: 0.8rem;
      padding: 0.15rem 0.45rem;
      border-radius: 5px;
      color: #fff;
    }
    .b-200 { background: var(--ok); }
    .b-400 { background: var(--warn); color: #111827; }
    .b-401 { background: var(--err); }
  </style>
</head>
<body>
  <main>
    <h1>Phone Number Lookup API</h1>
    <p>Parse and validate international phone numbers and retrieve structured country and formatting metadata.</p>

    <h2>1. Endpoint &amp; Authentication</h2>
    <div class="card">
      <div class="endpoint">
        <span class="method">POST</span>
        <span>/num-fetch</span>
      </div>
      <table>
        <thead>
          <tr><th>Required Header</th><th>Value</th></tr>
        </thead>
        <tbody>
          <tr><td><code>Content-Type</code></td><td><code>application/json</code></td></tr>
          <tr><td><code>X-API-Key</code></td><td><code>YOUR_API_KEY</code></td></tr>
        </tbody>
      </table>
      <p style="margin-top: 0.9rem;">
        Send a JSON body containing one string field, <code>phone</code>, including the country calling code.
        Both <code>"+919876543210"</code> and <code>"919876543210"</code> are accepted.
      </p>
    </div>

    <h2>2. cURL Example</h2>
    <div class="code-wrap">
      <button type="button" class="copy-btn" id="copy-curl-btn" data-copy-target="curl-example">Copy</button>
      <pre id="curl-example"><code>${curlCommand}</code></pre>
    </div>

    <h2>3. Successful Response</h2>
    <div class="card">
      <span class="badge b-200">200 OK</span>
      <div class="code-wrap">
        <pre><code>${escapeHtml(successJson)}</code></pre>
      </div>
      <table>
        <thead>
          <tr><th>Field</th><th>Description</th></tr>
        </thead>
        <tbody>
          <tr><td><code>countryCode</code></td><td>Calling code without <code>+</code>.</td></tr>
          <tr><td><code>country</code></td><td>Two-letter ISO country code (or <code>null</code> if unresolvable).</td></tr>
          <tr><td><code>nationalNumber</code></td><td>Phone number without the calling code, preserved as a string.</td></tr>
          <tr><td><code>fullNumber</code></td><td>Full number in E.164 format.</td></tr>
          <tr><td><code>internationalFormat</code></td><td>International display format.</td></tr>
        </tbody>
      </table>
    </div>

    <h2>4. Status &amp; Error Responses</h2>
    <div class="card">
      <table>
        <thead>
          <tr><th>Status</th><th>Description</th><th>Example Body</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><span class="badge b-200">200 OK</span></td>
            <td>The API key and phone number are valid. The response contains the <code>phone_data</code> object.</td>
            <td><code>{ "phone_data": { ... } }</code></td>
          </tr>
          <tr>
            <td><span class="badge b-400">400 Bad Request</span></td>
            <td>Missing or invalid <code>phone</code>, unsupported characters, or invalid JSON.</td>
            <td><code>{"error":"Invalid international phone number"}</code></td>
          </tr>
          <tr>
            <td><span class="badge b-401">401 Unauthorized</span></td>
            <td>Missing or invalid API key in <code>X-API-Key</code>.</td>
            <td><code>{"error":"Unauthorized"}</code></td>
          </tr>
        </tbody>
      </table>
    </div>
  </main>

  <script>
    (function () {
      var btn = document.getElementById('copy-curl-btn');
      var target = document.getElementById('curl-example');
      if (!btn || !target) return;

      btn.addEventListener('click', function () {
        var text = target.innerText || target.textContent || '';
        function markCopied() {
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = 'Copy'; }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }

        function fallbackCopy() {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'absolute';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            markCopied();
          } finally {
            document.body.removeChild(ta);
          }
        }
      });
    })();
  </script>
</body>
</html>
`;
}

module.exports = {
  renderApiDocHtml,
  resolveBaseUrl,
};
