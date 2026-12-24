// ── CARD TOGGLE ──────────────────────────────────────────────
function toggleCard(id) {
  const card = document.getElementById('card-' + id);
  card.classList.toggle('open');
}
function openCard(id) {
  const card = document.getElementById('card-' + id);
  card.classList.add('open');
}

// ── PW ROTATING BANNER ──────────────────────────────────────
const pwAds = [
  {
    text: '<strong>Augur</strong> — Natural language business intelligence across HaloPSA, NinjaRMM, and QBO. Know your MSP numbers.',
    cta: 'Explore Augur',
    url: 'https://augurbi.com',
    color: '#f5a623'
  },
  {
    text: '<strong>RevSync</strong> — Automated billing reconciliation between HaloPSA and Pax8. Catch every missed line item.',
    cta: 'Explore RevSync',
    url: 'https://revsyncmsp.com',
    color: '#0099ff'
  },
  {
    text: '<strong>Speciphi</strong> — Continuous UniFi configuration governance. Detect drift before your clients notice.',
    cta: 'Explore Speciphi',
    url: 'https://speciphi.com',
    color: '#3ddc84'
  },
  {
    text: '<strong>Palisade</strong> — Cloud-native Network Access Control for UniFi MSPs. Tenant-isolated FreeRADIUS, zero infrastructure.',
    cta: 'Explore Palisade',
    url: 'https://palisadenac.com',
    color: '#4477cc'
  },
  {
    text: '<strong>AIM CAIRO</strong> — Fractional AI risk and compliance for SMBs. Governance outcomes, not billable hours.',
    cta: 'Explore AIM CAIRO',
    url: 'https://aimcairo.com',
    color: '#00e5ff'
  },
  {
    text: '<strong>MITSAIM</strong> — AI advisory for growing businesses. A fixed-fee AIM Assessment: three measurable priorities, security first.',
    cta: 'Explore MITSAIM',
    url: 'https://mitsaim.com',
    color: '#ff7a59'
  },
  {
    text: '<strong>myipis.org</strong> — Free public IP lookup and DNS leak detector. Bookmark it, share it with clients.',
    cta: 'Visit myipis.org',
    url: 'https://myipis.org',
    color: '#a78bfa'
  }
];
let pwAdIndex = 0;
function rotateBanner() {
  const ad = pwAds[pwAdIndex % pwAds.length];
  const banner = document.getElementById('pwBanner');
  if (!banner) return;
  const text = document.getElementById('pwBannerText');
  const cta = document.getElementById('pwBannerCta');
  banner.style.borderLeftColor = ad.color;
  cta.style.color = ad.color;
  cta.style.borderColor = ad.color + '66';
  text.innerHTML = ad.text.replace('<strong>', `<strong style="color:${ad.color}">`);
  cta.textContent = ad.cta + ' →';
  cta.href = ad.url;
  pwAdIndex++;
}
rotateBanner();
setInterval(rotateBanner, 7000);

// ── TENANT ID LOOKUP ─────────────────────────────────────────
async function lookupTenant() {
  let domain = document.getElementById('tenantDomain').value.trim().toLowerCase();
  if (!domain) return;
  domain = domain.replace(/^https?:\/\//, '').replace(/\/.*/, '');
  const result = document.getElementById('tenantResult');
  const cta = document.getElementById('tenantCta');
  result.className = 'result-box visible loading';
  result.innerHTML = '<span class="spinner"></span> Querying Microsoft federation endpoint...';
  cta.classList.remove('visible');
  try {
    const url = `https://login.microsoftonline.com/${encodeURIComponent(domain)}/.well-known/openid-configuration`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('No tenant found for this domain');
    const data = await res.json();
    const issuer = data.issuer || '';
    const tenantId = issuer.match(/\/([0-9a-f-]{36})\//i)?.[1] || null;
    const tokenEndpoint = data.token_endpoint || '';

    if (!tenantId) throw new Error('Could not parse tenant ID from response');

    result.className = 'result-box visible';
    result.innerHTML = `
      <div class="result-section-title">Tenant Information</div>
      <div class="result-row">
        <span class="result-label">Domain</span>
        <span class="result-val">${escHtml(domain)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">Tenant ID</span>
        <span class="result-val mono good" id="tenantIdValue">${escHtml(tenantId)} <span class="status-badge badge-info" onclick="copyText('${escHtml(tenantId)}')" style="cursor:pointer">copy</span></span>
      </div>
      <div class="result-row">
        <span class="result-label">Issuer</span>
        <span class="result-val mono" style="font-size:11px">${escHtml(issuer)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">Token Endpoint</span>
        <span class="result-val mono" style="font-size:11px">${escHtml(tokenEndpoint)}</span>
      </div>
      <div class="result-section-title" style="margin-top:1rem">Quick Links</div>
      <div class="result-row">
        <span class="result-label">Azure Portal</span>
        <span class="result-val"><a href="https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/Overview" target="_blank" style="color:var(--cyan)">Open Azure AD →</a></span>
      </div>
      <div class="result-row">
        <span class="result-label">Admin Center</span>
        <span class="result-val"><a href="https://admin.microsoft.com" target="_blank" style="color:var(--cyan)">Open M365 Admin →</a></span>
      </div>
    `;
    cta.classList.add('visible');
  } catch(e) {
    result.className = 'result-box visible';
    result.innerHTML = `<span class="result-val bad">✗ ${escHtml(e.message)}</span><br/><span style="color:var(--text-mute);font-size:11px">This domain may not be associated with a Microsoft 365 tenant, or the tenant may be configured to block external queries.</span>`;
  }
}

// ── DNS / EMAIL SECURITY ─────────────────────────────────────
async function dohQuery(name, type) {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  const res = await fetch(url, { headers: { 'Accept': 'application/dns-json' } });
  if (!res.ok) throw new Error('DNS query failed');
  return await res.json();
}

function parseSPFRecord(spf) {
  if (!spf) return { status: 'fail', detail: 'No SPF record found', score: 0 };
  const mechanisms = spf.split(' ');
  const hasAll = mechanisms.find(m => m === '-all' || m === '~all' || m === '?all' || m === '+all');
  const allType = hasAll || 'none';
  let score = 50;
  let detail = '';
  if (allType === '-all') { score = 100; detail = 'Hard fail (-all) — strict enforcement'; }
  else if (allType === '~all') { score = 75; detail = 'Soft fail (~all) — permissive, consider upgrading to -all'; }
  else if (allType === '?all') { score = 30; detail = 'Neutral (?all) — SPF will not protect you'; }
  else if (allType === '+all') { score = 0; detail = 'Pass all (+all) — everyone can send as you. Fix immediately.'; }
  else { score = 20; detail = 'No "all" mechanism — incomplete SPF record'; }
  const includes = mechanisms.filter(m => m.startsWith('include:')).map(m => m.slice(8));
  return { status: score >= 75 ? 'pass' : score >= 50 ? 'warn' : 'fail', score, detail, includes, raw: spf };
}

function parseDMARC(dmarc) {
  if (!dmarc) return { status: 'fail', detail: 'No DMARC record found', score: 0 };
  const parts = {};
  dmarc.replace(/^v=DMARC1;?\s*/i, '').split(/\s*;\s*/).forEach(p => {
    const [k, v] = p.split('=');
    if (k && v !== undefined) parts[k.trim().toLowerCase()] = v.trim();
  });
  const policy = parts['p'] || 'none';
  let score = 0;
  if (policy === 'reject') score = 100;
  else if (policy === 'quarantine') score = 70;
  else if (policy === 'none') score = 30;
  const hasRua = !!parts['rua'];
  const sp = parts['sp'] || policy;
  let detail = `Policy: ${policy.toUpperCase()}`;
  if (policy === 'none') detail += ' — monitoring only, no enforcement';
  else if (policy === 'quarantine') detail += ' — suspicious mail goes to spam';
  else if (policy === 'reject') detail += ' — unauthorized mail rejected';
  return { status: score >= 70 ? 'pass' : score >= 30 ? 'warn' : 'fail', score, policy, sp, hasRua, rua: parts['rua'], detail, raw: dmarc };
}

async function checkDNS() {
  let domain = document.getElementById('dnsDomain').value.trim().toLowerCase();
  const selector = document.getElementById('dkimSelector').value.trim() || 'selector1';
  if (!domain) return;
  domain = domain.replace(/^https?:\/\//, '').replace(/\/.*/, '');
  const result = document.getElementById('dnsResult');
  const cta = document.getElementById('dnsCta');
  result.className = 'result-box visible loading';
  result.innerHTML = '<span class="spinner"></span> Running DNS lookups via Cloudflare DoH...';
  cta.classList.remove('visible');

  try {
    const [mxData, spfData, dmarcData, dkimData, nsData] = await Promise.all([
      dohQuery(domain, 'MX'),
      dohQuery(domain, 'TXT'),
      dohQuery('_dmarc.' + domain, 'TXT'),
      dohQuery(`${selector}._domainkey.${domain}`, 'TXT'),
      dohQuery(domain, 'NS')
    ]);

    // MX
    const mxRecords = (mxData.Answer || []).filter(r => r.type === 15).map(r => r.data).sort();

    // SPF
    const spfRaw = (spfData.Answer || []).filter(r => r.type === 16).map(r => r.data.replace(/^"|"$/g, '')).find(r => r.startsWith('v=spf1'));
    const spf = parseSPFRecord(spfRaw);

    // DMARC
    const dmarcRaw = (dmarcData.Answer || []).filter(r => r.type === 16).map(r => r.data.replace(/^"|"$/g, '')).find(r => r.toLowerCase().startsWith('v=dmarc1'));
    const dmarc = parseDMARC(dmarcRaw);

    // DKIM
    const dkimRaw = (dkimData.Answer || []).filter(r => r.type === 16).map(r => r.data.replace(/^"|"$/g, '')).join('');
    const dkimFound = dkimRaw.includes('p=') || dkimRaw.includes('k=');

    // NS
    const nsRecords = (nsData.Answer || []).filter(r => r.type === 2).map(r => r.data);

    // Score
    const totalScore = Math.round((spf.score + dmarc.score + (dkimFound ? 80 : 0)) / 3);
    const scoreColor = totalScore >= 80 ? 'var(--green)' : totalScore >= 50 ? 'var(--yellow)' : 'var(--red)';
    const scoreLabel = totalScore >= 80 ? 'Good' : totalScore >= 50 ? 'Needs Work' : 'Poor';

    result.className = 'result-box visible';
    result.innerHTML = `
      <div class="score-bar-wrap">
        <div class="score-bar-label"><span>Email Security Score</span><span style="color:${scoreColor}">${totalScore}/100 — ${scoreLabel}</span></div>
        <div class="score-bar-track"><div class="score-bar-fill" style="width:${totalScore}%;background:${scoreColor}"></div></div>
      </div>

      <div class="result-section-title">MX Records</div>
      <div class="dns-checks">
        ${mxRecords.length ? mxRecords.map(mx => `
          <div class="dns-check-item">
            <span class="dns-check-icon">✉️</span>
            <div class="dns-check-content">
              <div class="dns-check-record">${escHtml(mx)}</div>
            </div>
          </div>
        `).join('') : '<div class="dns-check-item"><span class="dns-check-icon">❌</span><div class="dns-check-content"><div class="dns-check-record bad" style="color:var(--red)">No MX records found</div></div></div>'}
      </div>

      <div class="result-section-title">SPF <span class="status-badge ${spf.status === 'pass' ? 'badge-pass' : spf.status === 'warn' ? 'badge-warn' : 'badge-fail'}">${spf.status}</span></div>
      <div class="dns-checks">
        <div class="dns-check-item">
          <span class="dns-check-icon">${spf.status === 'pass' ? '✅' : spf.status === 'warn' ? '⚠️' : '❌'}</span>
          <div class="dns-check-content">
            <div class="dns-check-name">${spf.detail}</div>
            ${spfRaw ? `<div class="dns-check-record">${escHtml(spfRaw)}</div>` : ''}
            ${spf.includes && spf.includes.length ? `<div class="dns-check-detail">Includes: ${spf.includes.map(i => escHtml(i)).join(', ')}</div>` : ''}
            ${spf.status === 'fail' ? `<div class="fix-hint">
              <strong>How to fix:</strong> Add a TXT record to your DNS:<br/>
              <code>v=spf1 include:spf.protection.outlook.com -all</code><br/>
              Replace the include value with your mail provider's SPF entry. The <code>-all</code> at the end enforces strict rejection of unauthorized senders.
              <br/><button class="fix-me-btn" onclick="openCheckout('${escHtml(domain)}', 'SPF')">Fix This For Me — $99</button>
            </div>` : spf.status === 'warn' ? `<div class="fix-hint warn">
              <strong>How to improve:</strong> Change <code>~all</code> to <code>-all</code> at the end of your SPF record to enable strict enforcement and stop spoofing attempts.
              <br/><button class="fix-me-btn" onclick="openCheckout('${escHtml(domain)}', 'SPF')">Fix This For Me — $99</button>
            </div>` : ''}
          </div>
        </div>
      </div>

      <div class="result-section-title">DMARC <span class="status-badge ${dmarc.status === 'pass' ? 'badge-pass' : dmarc.status === 'warn' ? 'badge-warn' : 'badge-fail'}">${dmarc.status}</span></div>
      <div class="dns-checks">
        <div class="dns-check-item">
          <span class="dns-check-icon">${dmarc.status === 'pass' ? '✅' : dmarc.status === 'warn' ? '⚠️' : '❌'}</span>
          <div class="dns-check-content">
            <div class="dns-check-name">${dmarc.detail || 'No DMARC record'}</div>
            ${dmarcRaw ? `<div class="dns-check-record">${escHtml(dmarcRaw)}</div>` : ''}
            ${dmarc.hasRua ? `<div class="dns-check-detail">Reports sent to: ${escHtml(dmarc.rua)}</div>` : dmarc.policy ? '<div class="dns-check-detail" style="color:var(--yellow)">No RUA tag — you won\'t receive DMARC reports</div>' : ''}
            ${dmarc.status === 'fail' ? `<div class="fix-hint">
              <strong>How to fix:</strong> Add a TXT record to <code>_dmarc.${escHtml(domain)}</code>:<br/>
              <code>v=DMARC1; p=quarantine; rua=mailto:dmarc@${escHtml(domain)}; pct=100</code><br/>
              Start with <code>p=quarantine</code> and move to <code>p=reject</code> once you've confirmed no legitimate mail is being blocked.
              <br/><button class="fix-me-btn" onclick="openCheckout('${escHtml(domain)}', 'DMARC')">Fix This For Me — $99</button>
            </div>` : dmarc.status === 'warn' ? `<div class="fix-hint warn">
              <strong>How to improve:</strong> Upgrade your DMARC policy from <code>p=none</code> to <code>p=quarantine</code> or <code>p=reject</code> to actually enforce the policy and protect your domain from spoofing.
              <br/><button class="fix-me-btn" onclick="openCheckout('${escHtml(domain)}', 'DMARC')">Fix This For Me — $99</button>
            </div>` : ''}
          </div>
        </div>
      </div>

      <div class="result-section-title">DKIM — selector: ${escHtml(selector)} <span class="status-badge ${dkimFound ? 'badge-pass' : 'badge-fail'}">${dkimFound ? 'found' : 'not found'}</span></div>
      <div class="dns-checks">
        <div class="dns-check-item">
          <span class="dns-check-icon">${dkimFound ? '✅' : '❌'}</span>
          <div class="dns-check-content">
            <div class="dns-check-name">${dkimFound ? 'DKIM public key present' : 'No DKIM record at this selector'}</div>
            ${dkimRaw ? `<div class="dns-check-record" style="font-size:10px">${escHtml(dkimRaw.substring(0,120))}${dkimRaw.length > 120 ? '...' : ''}</div>` : ''}
            ${!dkimFound ? `<div class="dns-check-detail" style="color:var(--text-dim)">Try selector2 for M365, or check your mail provider for the correct selector name</div>
            <div class="fix-hint">
              <strong>How to fix:</strong> DKIM requires generating a key pair in your mail provider (e.g. Microsoft 365 Admin Center → Settings → Domains → DKIM) and adding the provided CNAME or TXT record to your DNS. The exact steps depend on your mail platform.
              <br/><button class="fix-me-btn" onclick="openCheckout('${escHtml(domain)}', 'DKIM')">Fix This For Me — $99</button>
            </div>` : ''}
          </div>
        </div>
      </div>

      ${nsRecords.length ? `
      <div class="result-section-title">Nameservers</div>
      <div class="dns-checks">
        ${nsRecords.map(ns => `<div class="dns-check-item"><span class="dns-check-icon">🌐</span><div class="dns-check-content"><div class="dns-check-record">${escHtml(ns)}</div></div></div>`).join('')}
      </div>` : ''}
    `;
    cta.classList.add('visible');
  } catch(e) {
    result.className = 'result-box visible';
    result.innerHTML = `<span class="result-val bad">✗ Error: ${escHtml(e.message)}</span>`;
  }
}

// ── UNIFI FIRMWARE ────────────────────────────────────────────
// Ubiquiti's firmware API is keyed by product family + hardware platform code,
// not by the retail model name. id = "<product>|<platform>".
const unifiModels = {
  gateway: [
    { label: 'Dream Machine Pro Max (UDM-Pro-Max)', id: 'unifi-dream|UDMPROMAX' },
    { label: 'Dream Machine SE (UDM-SE)', id: 'unifi-dream|UDMPROSE' },
    { label: 'Dream Machine Pro (UDM-Pro)', id: 'unifi-dream|UDMPRO' },
    { label: 'Dream Machine (UDM)', id: 'unifi-dream|UDM' },
    { label: 'Dream Router 7 (UDR7)', id: 'unifi-dream|UDR7' },
    { label: 'Dream Router (UDR)', id: 'unifi-dream|UDR' },
    { label: 'Dream Wall (UDW)', id: 'unifi-dream|UDW' },
    { label: 'Cloud Gateway Fiber (UCG-Fiber)', id: 'unifi-dream|UCGF' },
    { label: 'Cloud Gateway Max (UCG-Max)', id: 'unifi-dream|UCGMAX' },
    { label: 'Cloud Gateway Ultra (UCG-Ultra)', id: 'unifi-dream|UDRULT' },
    { label: 'Next-Gen Gateway Pro (UXG-Pro)', id: 'unifi-firmware|UXGPRO' },
    { label: 'Security Gateway Pro (USG-PRO-4)', id: 'unifi-firmware|UGW4' },
    { label: 'Security Gateway (USG)', id: 'unifi-firmware|UGW3' },
  ],
  switch: [
    { label: 'USW-Pro-48-PoE', id: 'unifi-firmware|US48PRO' },
    { label: 'USW-Pro-24-PoE', id: 'unifi-firmware|US24PRO' },
    { label: 'USW-48-PoE', id: 'unifi-firmware|USL48P' },
    { label: 'USW-24-PoE', id: 'unifi-firmware|USL24P' },
    { label: 'USW-Lite-8-PoE', id: 'unifi-firmware|USL8LP' },
    { label: 'USW-Flex-Mini', id: 'unifi-firmware|USMINI' },
    { label: 'US-8-60W', id: 'unifi-firmware|US8P60' },
    { label: 'US-16-150W', id: 'unifi-firmware|US16P150' },
    { label: 'US-24-250W', id: 'unifi-firmware|US24P250' },
    { label: 'US-48-500W', id: 'unifi-firmware|US48P500' },
  ],
  ap: [
    { label: 'U7 Pro', id: 'unifi-firmware|U7PRO' },
    { label: 'U7 Pro Max', id: 'unifi-firmware|U7PROMAX' },
    { label: 'U6 Enterprise', id: 'unifi-firmware|U6ENT' },
    { label: 'U6 Pro', id: 'unifi-firmware|UAP6MP' },
    { label: 'U6 Lite', id: 'unifi-firmware|UAL6' },
    { label: 'U6 Long-Range', id: 'unifi-firmware|UALR6v2' },
    { label: 'U6 Mesh', id: 'unifi-firmware|UAM6' },
    { label: 'U6 Extender', id: 'unifi-firmware|UAE6' },
    { label: 'U6 In-Wall', id: 'unifi-firmware|UAIW6' },
    { label: 'UAP-AC-Pro', id: 'unifi-firmware|U7PG2' },
    { label: 'UAP-AC-Lite', id: 'unifi-firmware|U7LT' },
    { label: 'UAP-AC-LR', id: 'unifi-firmware|U7LR' },
    { label: 'UAP-AC-HD', id: 'unifi-firmware|U7HD' },
    { label: 'UAP-nanoHD', id: 'unifi-firmware|U7NHD' },
  ],
  nvr: [
    { label: 'UniFi NVR (UNVR)', id: 'unifi-nvr|UNVR' },
    { label: 'UniFi NVR Pro (UNVR-Pro)', id: 'unifi-nvr|UNVRPRO' },
  ]
};

function updateUnifiModels() {
  const line = document.getElementById('unifiLine').value;
  const modelSel = document.getElementById('unifiModel');
  modelSel.innerHTML = '';
  if (!line) {
    modelSel.innerHTML = '<option value="">— Select line first —</option>';
    return;
  }
  modelSel.innerHTML = '<option value="">— Select model —</option>';
  (unifiModels[line] || []).forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    modelSel.appendChild(opt);
  });
}

async function checkUnifiFirmware() {
  const modelSel = document.getElementById('unifiModel');
  const model = modelSel.value;
  const modelLabel = modelSel.options[modelSel.selectedIndex]?.textContent || model;
  if (!model) {
    alert('Please select a product line and model first.');
    return;
  }
  const result = document.getElementById('unifiResult');
  const cta = document.getElementById('unifiCta');
  result.className = 'result-box visible loading';
  result.innerHTML = '<span class="spinner"></span> Querying UI firmware API...';
  cta.classList.remove('visible');

  try {
    const [fwProduct, fwPlatform] = model.split('|');
    const url = `https://fw-update.ui.com/api/firmware-latest?filter=eq~~product~~${encodeURIComponent(fwProduct)}&filter=eq~~platform~~${encodeURIComponent(fwPlatform)}&filter=eq~~channel~~release`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Firmware API returned ${res.status}`);
    const data = await res.json();
    const fw = data._embedded?.firmware?.[0];
    if (!fw) throw new Error('No firmware data returned for this device. The model identifier may have changed.');

    const version = fw.version || 'Unknown';
    const releaseDate = fw.created ? new Date(fw.created).toLocaleDateString('en-US', {year:'numeric',month:'long',day:'numeric'}) : 'Unknown';
    const channel = fw.channel || 'release';
    const dlUrl = fw._links?.data?.href || fw.url || null;
    const platform = fw.platform || 'Unknown';
    const bytes = fw.file_size || fw.size;
    const size = bytes ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : 'Unknown';

    result.className = 'result-box visible';
    result.innerHTML = `
      <div class="result-section-title">Latest Stable Firmware</div>
      <div class="result-row">
        <span class="result-label">Device</span>
        <span class="result-val">${escHtml(modelLabel)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">Version</span>
        <span class="result-val good" style="font-size:1.1em;font-weight:600">${escHtml(version)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">Channel</span>
        <span class="result-val"><span class="status-badge badge-pass">${escHtml(channel)}</span></span>
      </div>
      <div class="result-row">
        <span class="result-label">Released</span>
        <span class="result-val">${escHtml(releaseDate)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">Platform</span>
        <span class="result-val mono">${escHtml(platform)}</span>
      </div>
      <div class="result-row">
        <span class="result-label">File Size</span>
        <span class="result-val">${escHtml(size)}</span>
      </div>
      ${dlUrl ? `<div class="result-row">
        <span class="result-label">Download</span>
        <span class="result-val"><a href="${escHtml(dlUrl)}" target="_blank" style="color:var(--cyan)">Direct firmware link →</a></span>
      </div>` : ''}
      <div class="result-row">
        <span class="result-label">Release Notes</span>
        <span class="result-val"><a href="https://community.ui.com/releases" target="_blank" style="color:var(--cyan)">community.ui.com/releases →</a></span>
      </div>
    `;
    cta.classList.add('visible');
  } catch(e) {
    result.className = 'result-box visible';
    result.innerHTML = `
      <span class="result-val bad">✗ ${escHtml(e.message)}</span><br/><br/>
      <span style="color:var(--text-mute);font-size:11px">You can also check firmware directly at <a href="https://www.ui.com/download" target="_blank" style="color:var(--cyan-dim)">ui.com/download</a> or via your UniFi Network controller's update notifications.</span>
    `;
  }
}

// ── WHOIS / RDAP ─────────────────────────────────────────────
async function lookupWhois() {
  let domain = document.getElementById('whoisDomain').value.trim().toLowerCase();
  if (!domain) return;
  domain = domain.replace(/^https?:\/\//, '').replace(/\/.*/, '');
  const result = document.getElementById('whoisResult');
  const cta = document.getElementById('whoisCta');
  result.className = 'result-box visible loading';
  result.innerHTML = '<span class="spinner"></span> Querying RDAP bootstrap service...';
  cta.classList.remove('visible');

  try {
    const url = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
    const res = await fetch(url, { headers: { 'Accept': 'application/rdap+json' } });
    if (!res.ok) throw new Error(`RDAP returned ${res.status} — domain may not exist or TLD not supported`);
    const d = await res.json();

    const getName = (arr, type) => (arr || []).find(e => (e.type || '').toLowerCase().includes(type))?.value || null;
    const getEvent = (arr, action) => (arr || []).find(e => e.eventAction === action)?.eventDate || null;

    // Basic info
    const status = (d.status || []).join(', ') || 'Unknown';
    const registered = getEvent(d.events, 'registration');
    const expiry = getEvent(d.events, 'expiration');
    const updated = getEvent(d.events, 'last changed') || getEvent(d.events, 'last update of RDAP database');
    const nameservers = (d.nameservers || []).map(ns => ns.ldhName || ns.unicodeName || '').filter(Boolean);

    // Registrar
    const registrarEntity = (d.entities || []).find(e => (e.roles || []).includes('registrar'));
    const registrarName = registrarEntity?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || registrarEntity?.handle || 'Unknown';
    const registrarUrl = registrarEntity?.links?.[0]?.href || null;

    // Registrant
    const registrantEntity = (d.entities || []).find(e => (e.roles || []).includes('registrant'));
    const registrantName = registrantEntity?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || null;
    const registrantOrg = registrantEntity?.vcardArray?.[1]?.find(v => v[0] === 'org')?.[3] || null;

    // Expiry warning
    let expiryBadge = '';
    if (expiry) {
      const daysLeft = Math.round((new Date(expiry) - new Date()) / 86400000);
      if (daysLeft < 0) expiryBadge = '<span class="status-badge badge-fail">EXPIRED</span>';
      else if (daysLeft < 30) expiryBadge = `<span class="status-badge badge-fail">expires in ${daysLeft}d</span>`;
      else if (daysLeft < 90) expiryBadge = `<span class="status-badge badge-warn">expires in ${daysLeft}d</span>`;
      else expiryBadge = `<span class="status-badge badge-pass">expires in ${daysLeft}d</span>`;
    }

    const fmt = d => d ? new Date(d).toLocaleDateString('en-US', {year:'numeric',month:'long',day:'numeric'}) : 'Unknown';

    result.className = 'result-box visible';
    result.innerHTML = `
      <div class="result-section-title">Domain Registration</div>
      <div class="result-row"><span class="result-label">Domain</span><span class="result-val">${escHtml(d.ldhName || domain)}</span></div>
      <div class="result-row"><span class="result-label">Status</span><span class="result-val mono" style="font-size:11px">${escHtml(status)}</span></div>
      <div class="result-row"><span class="result-label">Registered</span><span class="result-val">${fmt(registered)}</span></div>
      <div class="result-row"><span class="result-label">Expires</span><span class="result-val">${fmt(expiry)} ${expiryBadge}</span></div>
      <div class="result-row"><span class="result-label">Last Updated</span><span class="result-val">${fmt(updated)}</span></div>
      <div class="result-section-title">Registrar</div>
      <div class="result-row"><span class="result-label">Name</span><span class="result-val">${escHtml(registrarName)}${registrarUrl ? ` — <a href="${escHtml(registrarUrl)}" target="_blank" style="color:var(--cyan)">website →</a>` : ''}</span></div>
      ${registrantName || registrantOrg ? `
      <div class="result-section-title">Registrant</div>
      ${registrantName ? `<div class="result-row"><span class="result-label">Name</span><span class="result-val">${escHtml(registrantName)}</span></div>` : ''}
      ${registrantOrg ? `<div class="result-row"><span class="result-label">Org</span><span class="result-val">${escHtml(registrantOrg)}</span></div>` : ''}
      ` : ''}
      ${nameservers.length ? `
      <div class="result-section-title">Nameservers</div>
      ${nameservers.map(ns => `<div class="result-row"><span class="result-label"></span><span class="result-val mono">${escHtml(ns)}</span></div>`).join('')}
      ` : ''}
      <div class="result-section-title">Source</div>
      <div class="result-row"><span class="result-label">RDAP URL</span><span class="result-val"><a href="${escHtml(url)}" target="_blank" style="color:var(--cyan);font-size:11px">View raw RDAP →</a></span></div>
    `;
    cta.classList.add('visible');
  } catch(e) {
    result.className = 'result-box visible';
    result.innerHTML = `<span class="result-val bad">✗ ${escHtml(e.message)}</span><br/><br/><span style="color:var(--text-mute);font-size:11px">Some TLDs may not support RDAP. Try searching at <a href="https://lookup.icann.org" target="_blank" style="color:var(--cyan-dim)">lookup.icann.org</a>.</span>`;
  }
}

// ── ARIN / IP LOOKUP ──────────────────────────────────────────
function isIPAddress(str) {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(str) || /^[0-9a-fA-F:]+$/.test(str);
}

async function resolveToIP(domain) {
  const data = await dohQuery(domain, 'A');
  const record = (data.Answer || []).find(r => r.type === 1);
  if (!record) throw new Error(`Could not resolve ${domain} to an IP address`);
  return record.data;
}

async function lookupARIN() {
  let input = document.getElementById('arinInput').value.trim();
  if (!input) return;
  input = input.replace(/^https?:\/\//, '').replace(/\/.*/, '');
  const result = document.getElementById('arinResult');
  const cta = document.getElementById('arinCta');
  result.className = 'result-box visible loading';
  result.innerHTML = '<span class="spinner"></span> Resolving...';
  cta.classList.remove('visible');

  try {
    let ip = input;
    let resolvedFrom = null;
    if (!isIPAddress(input)) {
      result.innerHTML = '<span class="spinner"></span> Resolving domain to IP...';
      ip = await resolveToIP(input);
      resolvedFrom = input;
    }

    result.innerHTML = '<span class="spinner"></span> Querying ARIN RDAP...';

    // Use ipapi.co for rich geo+ASN data (free, no key required)
    const ipapiRes = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`);
    if (!ipapiRes.ok) throw new Error('IP lookup service unavailable');
    const ipd = await ipapiRes.json();
    if (ipd.error) throw new Error(ipd.reason || 'IP not found');

    // Also hit ARIN RDAP for official RIR data
    let arinData = null;
    try {
      const arinRes = await fetch(`https://rdap.arin.net/registry/ip/${encodeURIComponent(ip)}`);
      if (arinRes.ok) arinData = await arinRes.json();
    } catch(_) {}

    const arinName = arinData?.name || null;
    const arinHandle = arinData?.handle || null;
    const arinCountry = arinData?.country || null;
    const arinStart = arinData?.startAddress || null;
    const arinEnd = arinData?.endAddress || null;
    const abuseEntity = (arinData?.entities || []).find(e => (e.roles||[]).includes('abuse'));
    const abuseEmail = abuseEntity?.vcardArray?.[1]?.find(v => v[0] === 'email')?.[3] || null;

    const isPrivate = /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.|127\.|::1|fc00:|fe80:)/.test(ip);

    result.className = 'result-box visible';
    result.innerHTML = `
      ${resolvedFrom ? `<div style="font-family:var(--mono);font-size:11px;color:var(--text-dim);margin-bottom:1rem;">Domain <strong style="color:var(--text)">${escHtml(resolvedFrom)}</strong> resolved to <strong style="color:var(--cyan)">${escHtml(ip)}</strong></div>` : ''}
      ${isPrivate ? `<div style="color:var(--yellow);font-family:var(--mono);font-size:12px;margin-bottom:1rem;">⚠ This is a private/RFC1918 address — no public ARIN record exists</div>` : ''}
      <div class="result-section-title">IP Address</div>
      <div class="result-row"><span class="result-label">IP</span><span class="result-val mono good">${escHtml(ip)}</span></div>
      <div class="result-row"><span class="result-label">Version</span><span class="result-val">${ip.includes(':') ? 'IPv6' : 'IPv4'}</span></div>
      ${arinHandle ? `<div class="result-row"><span class="result-label">ARIN Handle</span><span class="result-val mono">${escHtml(arinHandle)}</span></div>` : ''}
      ${arinName ? `<div class="result-row"><span class="result-label">Network Name</span><span class="result-val">${escHtml(arinName)}</span></div>` : ''}
      ${arinStart && arinEnd ? `<div class="result-row"><span class="result-label">IP Range</span><span class="result-val mono" style="font-size:11px">${escHtml(arinStart)} – ${escHtml(arinEnd)}</span></div>` : ''}

      <div class="result-section-title">Organization</div>
      <div class="result-row"><span class="result-label">Org</span><span class="result-val">${escHtml(ipd.org || 'Unknown')}</span></div>
      <div class="result-row"><span class="result-label">ISP</span><span class="result-val">${escHtml(ipd.isp || 'Unknown')}</span></div>
      <div class="result-row"><span class="result-label">ASN</span><span class="result-val mono">${escHtml(ipd.asn || 'Unknown')}</span></div>
      <div class="result-row"><span class="result-label">AS Name</span><span class="result-val">${escHtml(ipd.as_name || ipd.org || 'Unknown')}</span></div>
      ${abuseEmail ? `<div class="result-row"><span class="result-label">Abuse Contact</span><span class="result-val"><a href="mailto:${escHtml(abuseEmail)}" style="color:var(--red)">${escHtml(abuseEmail)}</a></span></div>` : ''}

      <div class="result-section-title">Geolocation</div>
      <div class="result-row"><span class="result-label">Country</span><span class="result-val">${escHtml(ipd.country_name || arinCountry || 'Unknown')}${ipd.country_code ? ` (${escHtml(ipd.country_code)})` : ''}</span></div>
      <div class="result-row"><span class="result-label">Region</span><span class="result-val">${escHtml(ipd.region || 'Unknown')}</span></div>
      <div class="result-row"><span class="result-label">City</span><span class="result-val">${escHtml(ipd.city || 'Unknown')}</span></div>
      <div class="result-row"><span class="result-label">Timezone</span><span class="result-val">${escHtml(ipd.timezone || 'Unknown')}</span></div>

      <div class="result-section-title">References</div>
      <div class="result-row"><span class="result-label">ARIN</span><span class="result-val"><a href="https://search.arin.net/rdap/?query=${encodeURIComponent(ip)}" target="_blank" style="color:var(--cyan)">View on ARIN →</a></span></div>
      <div class="result-row"><span class="result-label">Shodan</span><span class="result-val"><a href="https://www.shodan.io/host/${encodeURIComponent(ip)}" target="_blank" style="color:var(--cyan)">View on Shodan →</a></span></div>
      <div class="result-row"><span class="result-label">AbuseIPDB</span><span class="result-val"><a href="https://www.abuseipdb.com/check/${encodeURIComponent(ip)}" target="_blank" style="color:var(--cyan)">Check AbuseIPDB →</a></span></div>
    `;
    cta.classList.add('visible');
  } catch(e) {
    result.className = 'result-box visible';
    result.innerHTML = `<span class="result-val bad">✗ ${escHtml(e.message)}</span>`;
  }
}


function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    const badge = document.querySelector('#tenantIdValue .status-badge');
    if (badge) { badge.textContent = 'copied!'; setTimeout(() => { badge.textContent = 'copy'; }, 2000); }
  });
}

// ── CHECKOUT MODAL ───────────────────────────────────────────
let checkoutIssue = '';

function openCheckout(domain, issueType) {
  const modal = document.getElementById('checkoutModal');
  checkoutIssue = issueType;
  document.getElementById('modalDomainDisplay').textContent = `domain: ${domain}`;
  document.getElementById('modalDomainDisplay2').textContent = `domain: ${domain}`;
  document.getElementById('modalTitle').textContent = `Fix My ${issueType} — $99`;
  document.getElementById('modalStep1').classList.add('active');
  document.getElementById('modalStep2').classList.remove('active');
  document.getElementById('dot1').classList.add('active');
  document.getElementById('dot2').classList.remove('active');
  document.getElementById('leadName').value = '';
  document.getElementById('leadEmail').value = '';
  document.getElementById('leadPhone').value = '';
  document.getElementById('leadCompany').value = '';
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('checkoutModal').classList.remove('open');
  document.body.style.overflow = '';
}

function proceedToPayment() {
  const name = document.getElementById('leadName').value.trim();
  const email = document.getElementById('leadEmail').value.trim();
  const phone = document.getElementById('leadPhone').value.trim();
  if (!name || !email) { alert('Please enter your name and email to continue.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Please enter a valid email address.'); return; }
  const domain = document.getElementById('modalDomainDisplay').textContent.replace('domain: ', '');
  // Hand the request to our CRM. Payment never waits on this: if it fails,
  // the buyer still reaches checkout and Whop still collects their email.
  const company = document.getElementById('leadCompany').value;
  fetch('/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone, domain, issue: checkoutIssue, company }),
    keepalive: true,
  }).catch(() => {});
  document.getElementById('modalStep1').classList.remove('active');
  document.getElementById('modalStep2').classList.add('active');
  document.getElementById('dot1').classList.remove('active');
  document.getElementById('dot2').classList.add('active');
}

document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('checkoutModal');
  if (overlay) overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
});

// ── ENTER KEY SUPPORT ────────────────────────────────────────
document.getElementById('tenantDomain')?.addEventListener('keydown', e => { if (e.key === 'Enter') lookupTenant(); });
document.getElementById('dnsDomain')?.addEventListener('keydown', e => { if (e.key === 'Enter') checkDNS(); });
document.getElementById('dkimSelector')?.addEventListener('keydown', e => { if (e.key === 'Enter') checkDNS(); });
document.getElementById('whoisDomain')?.addEventListener('keydown', e => { if (e.key === 'Enter') lookupWhois(); });
document.getElementById('arinInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') lookupARIN(); });
