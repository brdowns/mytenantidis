// Builds the static site from src/ into the repo root. No dependencies.
//   node build.mjs
// The generated files are committed, so the host needs no build step.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = 'https://mytenantidis.com';
const YEAR = new Date().getFullYear();
const TODAY = new Date().toISOString().slice(0, 10);

const src = (p) => readFileSync(join(ROOT, 'src', p), 'utf8');
const out = (p, body) => {
  const file = join(ROOT, p);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
  console.log('wrote', p);
};
// Dedicated pages show their one tool expanded.
const opened = (html) => html.replace('class="tool-card"', 'class="tool-card open"');

const TOOLS = [
  {
    key: 'tenant', path: '/', nav: 'Tenant ID', name: 'Azure Tenant ID Lookup',
    blurb: 'Find any Microsoft 365 tenant ID by domain name.',
  },
  {
    key: 'dns', path: '/spf-dmarc-dkim-checker/', nav: 'Email Security', name: 'SPF, DMARC & DKIM Checker',
    blurb: 'Check SPF, DMARC, DKIM and MX records for any domain in one pass.',
    title: 'SPF, DMARC & DKIM Checker — Free Email Security Lookup',
    description: 'Check a domain\'s SPF, DMARC, DKIM and MX records in one pass. Free, runs in your browser, no account. See what is missing and how to fix it.',
    eyebrow: 'Email Security',
    h1: 'SPF, DMARC and <span>DKIM Checker</span>',
    intro: 'Enter a domain to see whether its email is protected against spoofing, and exactly which record needs work.',
    copy: `
  <h2>What this checks</h2>
  <h3>SPF</h3>
  <p>SPF is a TXT record that lists the servers allowed to send mail for a domain. The checker reads the record, shows each mechanism, and flags the common problems: no record at all, more than one record, and a policy that ends in <code>+all</code> or <code>?all</code> and so stops nothing.</p>
  <h3>DMARC</h3>
  <p>DMARC is a TXT record at <code>_dmarc.yourdomain</code> that tells receiving servers what to do with mail that fails SPF and DKIM. A policy of <code>p=none</code> only reports. <code>p=quarantine</code> and <code>p=reject</code> are the settings that stop spoofed mail.</p>
  <h3>DKIM</h3>
  <p>DKIM signs outgoing mail with a key published in DNS under a selector. Selectors cannot be listed from outside, so enter the one you use. Microsoft 365 uses <code>selector1</code> and <code>selector2</code>. Google Workspace uses <code>google</code> by default.</p>
  <h3>MX</h3>
  <p>MX records show where mail for the domain is delivered, which tells you who hosts the mailboxes.</p>
  <h2>Common questions</h2>
  <h3>Do I need all three?</h3>
  <p>Yes. SPF and DKIM each prove a message is genuine in a different way, and DMARC is what tells receivers to act when both fail. Google and Yahoo require all three from bulk senders.</p>
  <h3>Is it safe to go straight to p=reject?</h3>
  <p>Usually not. Start at <code>p=none</code> with a reporting address, confirm every legitimate sender passes, then move to quarantine and reject.</p>
  <h3>Where do the results come from?</h3>
  <p>Your browser queries Cloudflare's public DNS-over-HTTPS resolver directly. The domain you enter is not sent to our servers.</p>`,
  },
  {
    key: 'unifi', path: '/unifi-firmware-checker/', nav: 'UniFi Firmware', name: 'UniFi Firmware Checker',
    blurb: 'Look up the latest stable firmware for any UniFi device.',
    title: 'UniFi Firmware Checker — Latest Stable Firmware by Model',
    description: 'Find the latest stable firmware release for UniFi gateways, switches, access points and Protect NVRs. Free, no account.',
    eyebrow: 'UniFi',
    h1: 'UniFi <span>Firmware Checker</span>',
    intro: 'Pick a product line and model to see the current stable firmware release from Ubiquiti.',
    copy: `
  <h2>How it works</h2>
  <p>The checker asks Ubiquiti's public firmware update service for the newest release on the stable channel for the model you choose, and shows the version and release date. Compare it with the version shown on the device in your UniFi Network application.</p>
  <h2>Common questions</h2>
  <h3>Does this include early access or release candidate firmware?</h3>
  <p>No. Only the stable channel is shown, which is what most managed networks should run.</p>
  <h3>Should I always install the newest firmware?</h3>
  <p>Not on the day it ships. Many MSPs wait a week or two on a new release, test it on one site, and then roll it out. Security fixes are the exception.</p>
  <h3>My model is not listed.</h3>
  <p>The list covers the common gateways, switches, access points and NVRs. For anything else, check the device in your UniFi Network application or ui.com/download.</p>`,
  },
  {
    key: 'whois', path: '/whois-lookup/', nav: 'WHOIS', name: 'WHOIS / RDAP Lookup',
    blurb: 'Registrar, expiry date, nameservers and registrant for any domain.',
    title: 'WHOIS / RDAP Domain Lookup — Registrar, Expiry, Nameservers',
    description: 'Look up a domain\'s registrar, registration and expiry dates, nameservers and status using RDAP, the modern replacement for WHOIS. Free, no account.',
    eyebrow: 'Domain Registration',
    h1: 'WHOIS / RDAP <span>Domain Lookup</span>',
    intro: 'Enter a domain to see who it is registered with, when it expires, and which nameservers it uses.',
    copy: `
  <h2>How it works</h2>
  <p>RDAP is the structured replacement for the old WHOIS protocol. Your browser asks the rdap.org bootstrap service, which forwards the query to the registry responsible for that domain ending. The answer comes back as data, not free text, so the fields are consistent from one registry to the next.</p>
  <h2>Common questions</h2>
  <h3>Why is the registrant hidden?</h3>
  <p>Most registrars redact personal contact details by default, and privacy services replace them with a proxy. The registrar, dates, status and nameservers are still public.</p>
  <h3>Why does a domain return nothing?</h3>
  <p>Some country-code registries do not offer RDAP yet. For those, use the registry's own WHOIS page.</p>
  <h3>What should I look at when onboarding a client?</h3>
  <p>The expiry date, whether auto-renew and transfer lock are on, and which account at which registrar actually holds the domain. An expired domain takes email and the website down together.</p>`,
  },
  {
    key: 'arin', path: '/ip-lookup/', nav: 'IP Lookup', name: 'IP / ARIN Lookup',
    blurb: 'IP ownership, ASN, organization and abuse contact for an IP or domain.',
    title: 'IP Address Owner Lookup — ARIN, ASN and Abuse Contact',
    description: 'Find out who owns an IP address: network name, organization, ASN, location and abuse contact. Enter an IP or a domain. Free, no account.',
    eyebrow: 'IP Intelligence',
    h1: 'IP Address <span>Owner Lookup</span>',
    intro: 'Enter an IPv4 or IPv6 address, or a domain, to see which network and organization it belongs to.',
    copy: `
  <h2>How it works</h2>
  <p>A domain is first resolved to its IP address. The checker then asks ARIN's RDAP service for the registered network and organization, and ipapi.co for the ASN and approximate location. Both requests go straight from your browser.</p>
  <h2>Common questions</h2>
  <h3>What is an ASN?</h3>
  <p>An autonomous system number identifies the network that announces an IP range to the internet. It tells you whether an address belongs to an ISP, a cloud provider or a company's own network.</p>
  <h3>How accurate is the location?</h3>
  <p>City-level location for an IP address is an estimate and is often wrong for mobile, VPN and cloud addresses. The owning network and ASN are reliable.</p>
  <h3>What is the abuse contact for?</h3>
  <p>It is the address the network operator publishes for reports of spam, attacks or compromised hosts coming from its range.</p>`,
  },
];

const css = src('styles.css').replace(/^    /gm, '');
const js = src('app.js');
const modal = src('modal.html');
const tool = (key) => src(`tools/${key}.html`);

const head = ({ title, description, path }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${SITE}${path}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="mytenantidis.com" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${SITE}${path}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Barlow:wght@300;400;500;600;700&family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/site.css" />
  <script async defer src="https://js.whop.com/static/checkout/loader.js"></script>
</head>
<body>
`;

const nav = (path) => `
<nav>
  <a class="nav-brand" href="/">
    <div class="nav-logo">MT</div>
    <span class="nav-name">my<span>tenantid</span>is.com</span>
  </a>
  <ul class="nav-links">
${TOOLS.map((t) => `    <li><a href="${t.path}"${t.path === path ? ' class="active" aria-current="page"' : ''}>${t.nav}</a></li>`).join('\n')}
    <li><a href="https://palladiumworks.com" target="_blank" rel="noopener" class="nav-pw-link">Palladium Works ↗</a></li>
  </ul>
</nav>
`;

// First ad is written into the HTML so the banner is never empty; app.js rotates it.
const banner = `
<div class="pw-banner">
  <div class="pw-banner-inner" id="pwBanner">
    <div class="pw-banner-left">
      <span class="pw-banner-badge">PALLADIUM WORKS</span>
      <span class="pw-banner-text" id="pwBannerText"><strong>Augur</strong> — Natural language business intelligence across HaloPSA, NinjaRMM, and QBO. Know your MSP numbers.</span>
    </div>
    <a class="pw-banner-cta" id="pwBannerCta" href="https://augurbi.com" target="_blank" rel="noopener">Explore Augur →</a>
  </div>
</div>
`;

const footer = `
<footer>
  <div class="footer-top">
    <div class="footer-brand">
      <div class="footer-brand-name">my<span>tenantid</span>is.com</div>
      <p>Free diagnostic tools for IT professionals and MSPs. Built and maintained by Palladium Works.</p>
    </div>
    <div class="footer-links-col">
      <h4>Tools</h4>
      <ul>
${TOOLS.map((t) => `        <li><a href="${t.path}">${t.name}</a></li>`).join('\n')}
      </ul>
    </div>
    <div class="footer-links-col">
      <h4>Palladium Works</h4>
      <ul>
        <li><a href="https://augurbi.com" target="_blank" rel="noopener">Augur — MSP BI</a></li>
        <li><a href="https://revsyncmsp.com" target="_blank" rel="noopener">RevSync — Billing</a></li>
        <li><a href="https://speciphi.com" target="_blank" rel="noopener">Speciphi — UniFi Gov</a></li>
        <li><a href="https://palisadenac.com" target="_blank" rel="noopener">Palisade — NAC</a></li>
        <li><a href="https://mitsaim.com" target="_blank" rel="noopener">MITSAIM — AI Advisory</a></li>
        <li><a href="https://palladiumworks.com" target="_blank" rel="noopener">palladiumworks.com</a></li>
      </ul>
    </div>
    <div class="footer-links-col">
      <h4>Legal</h4>
      <ul>
        <li><a href="/privacy/">Privacy Policy</a></li>
        <li><a href="/terms/">Terms of Use</a></li>
        <li><a href="/#about">About</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom">
    <span class="footer-copy">© ${YEAR} Palladium Networks Inc. — All rights reserved.</span>
    <span class="footer-pw">A <a href="https://palladiumworks.com" target="_blank" rel="noopener">Palladium Works</a> property</span>
  </div>
</footer>
`;

const tail = (withModal) => `
<script src="/assets/site.js"></script>
${withModal ? modal : ''}
</body>
</html>
`;

const moreTools = (path) => `
<section class="legal-section more-tools">
  <h2>More free tools</h2>
  <div class="more-tools-grid">
${TOOLS.filter((t) => t.path !== path).map((t) => `    <a class="more-tool" href="${t.path}"><strong>${t.name}</strong><span>${t.blurb}</span></a>`).join('\n')}
  </div>
</section>
`;

// ── Home: tenant ID first, every tool still on the page ────────────────────
const home = {
  path: '/',
  title: 'What Is My Tenant ID? Microsoft 365 & Azure Tenant ID Lookup',
  description: 'Find any Microsoft 365 or Azure tenant ID from a domain name, instantly. Plus free SPF, DMARC and DKIM, WHOIS, IP and UniFi firmware lookups for IT professionals.',
};
out('index.html', `${head(home)}${nav('/')}
<section class="hero">
  <div class="hero-eyebrow">Free MSP Toolbox</div>
  <h1>Find Any Microsoft 365<br/><span>Tenant ID</span></h1>
  <p>No account. No cookies. No nonsense. Tenant ID, email security, WHOIS, IP and UniFi lookups that run right in your browser.</p>
  <div class="hero-tools-list">
${TOOLS.map((t) => `    <a class="hero-tool-tag" href="${t.path === '/' ? '#tools' : t.path}">${t.name}</a>`).join('\n')}
  </div>
</section>
${banner}
<section class="tools-section" id="tools">
${TOOLS.map((t) => tool(t.key)).join('\n')}
</section>

<section class="legal-section" style="margin-top:4rem;">
  <h2>About tenant IDs</h2>
  <h3>What is a tenant ID?</h3>
  <p>Every Microsoft 365 and Azure organization has a tenant ID: a 36-character GUID that identifies its Microsoft Entra ID directory. You need it to set up app registrations, SSO, conditional access, PowerShell and Graph connections, and most third-party integrations.</p>
  <h3>How does the lookup work?</h3>
  <p>Your browser asks Microsoft's public OpenID configuration endpoint for the domain you enter and reads the tenant ID from the answer. Any domain verified in a tenant works, including the <code>onmicrosoft.com</code> name.</p>
  <h3>Is a tenant ID a secret?</h3>
  <p>No. Microsoft publishes it to anyone who asks for a domain, and it grants no access by itself. Treat it like an account number: fine to share with a vendor, useless without credentials.</p>
  <h3>Where is it in the admin portals?</h3>
  <p>In the Microsoft Entra admin center it is on the Overview page as "Tenant ID". In the Azure portal, open Microsoft Entra ID and look under Basic information.</p>
</section>
${src('legal/about.html')}
${footer}${tail(true)}`);

// ── One page per tool ──────────────────────────────────────────────────────
for (const t of TOOLS.filter((x) => x.path !== '/')) {
  out(`${t.path.slice(1)}index.html`, `${head(t)}${nav(t.path)}
<section class="hero hero-tool">
  <div class="hero-eyebrow">${t.eyebrow}</div>
  <h1>${t.h1}</h1>
  <p>${t.intro}</p>
</section>

<section class="tools-section" id="tools" style="margin-top:0;">
${opened(tool(t.key))}
</section>
${banner}
<section class="legal-section">${t.copy}
</section>
${moreTools(t.path)}${footer}${tail(t.key === 'dns')}`);
}

// ── Legal pages ────────────────────────────────────────────────────────────
for (const [slug, title, description] of [
  ['privacy', 'Privacy Policy — mytenantidis.com', 'What mytenantidis.com does and does not collect, and the public APIs its tools call from your browser.'],
  ['terms', 'Terms of Use — mytenantidis.com', 'Terms of use for the free IT lookup tools at mytenantidis.com.'],
]) {
  const path = `/${slug}/`;
  out(`${slug}/index.html`, `${head({ title, description, path })}${nav(path)}
<div style="padding-top:1rem;">
${src(`legal/${slug}.html`)}
</div>
${moreTools(path)}${footer}${tail(false)}`);
}

// ── 404: Cloudflare Pages serves this, with a 404 status, for unknown paths ──
out('404.html', `${head({
  title: 'Page not found — mytenantidis.com',
  description: 'That page does not exist. Try one of the free lookup tools.',
  path: '/404',
}).replace(/^.*rel="canonical".*$/m, '  <meta name="robots" content="noindex" />')}${nav('')}
<section class="legal-section">
  <h1 class="legal-h1">Page not found</h1>
  <p>There is nothing at this address. It may have moved, or the link may be mistyped.</p>
  <p><a href="/" style="color:var(--cyan)">Go to the Tenant ID lookup</a>, or pick a tool below.</p>
</section>
${moreTools('')}${footer}${tail(false)}`);

// ── Assets, sitemap, robots ────────────────────────────────────────────────
out('assets/site.css', css);
out('assets/site.js', js);
const urls = [...TOOLS.map((t) => t.path), '/privacy/', '/terms/'];
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`);
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
