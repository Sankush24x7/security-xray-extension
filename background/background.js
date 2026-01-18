//importScripts('../rules/vulnerabilities.js');
importScripts(
  '../rules/vulnerabilities.js',
  '../rules/library-feed.js'
);

/* =========================
   GLOBAL STATE
   ========================= */
const tabIssues = {};
const tabScanStatus = {};
const lastScanTime = {};
const SCAN_COOLDOWN = 1500;

/* =========================
   TAB LIFECYCLE
   ========================= */
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'loading') {
    tabIssues[tabId] = [];
    lastScanTime[tabId] = 0;
    tabScanStatus[tabId] = 'SCANNING';
  }
});

chrome.tabs.onRemoved.addListener(tabId => {
  delete tabIssues[tabId];
  delete lastScanTime[tabId];
  delete tabScanStatus[tabId];
});

/* =========================
   HEADER + COOKIE ANALYSIS
   ========================= */
chrome.webRequest.onHeadersReceived.addListener(
  details => {
    const tabId = details.tabId;
    if (tabId < 0) return;

    if (!tabIssues[tabId]) tabIssues[tabId] = [];
    const headers = details.responseHeaders || [];

    // 🍪 Cookie rules
    headers.forEach(h => {
      if (h.name.toLowerCase() === 'set-cookie') {
        const cookie = (h.value || '').toLowerCase();
        const cookieName = (h.value || '').split('=')[0];

        rules.cookies.forEach(rule => {
          if (!cookie.includes(rule.flag)) {
            pushUnique(tabId, {
              title: rule.title,
              severity: rule.severity,
              fix: rule.fix,
              category: 'COOKIE',
              locationType: 'COOKIE',
              location: cookieName,
              url: details.url
            });
          }
        });
      }
    });

    // 🧱 Security headers (OWASP)
    rules.headers.forEach(rule => {
      const exists = headers.some(h => h.name.toLowerCase() === rule.header);
      if (!exists) {
        pushUnique(tabId, {
          title: rule.title,
          severity: rule.severity,
          fix: rule.fix,
          category: 'HEADER',
          locationType: 'URL',
          location: details.url,
          url: details.url
        });
      }
    });
  },
  { urls: ['<all_urls>'] },
  ['responseHeaders']
);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  try {
    const tabId = msg.tabId || sender.tab?.id;

    if (msg.type === 'GET_RESULTS') {
      const issues = tabIssues[tabId] || [];
      const score = calculateRiskScore(issues);

      sendResponse({
        issues,
        riskScore: score,
        trust: getTrustLevel(score, issues),
        status: tabScanStatus[tabId] || 'SCANNING'
      });

      return true; // 🔑 REQUIRED
    }
	if (msg.type === "RESCAN_TAB") {
	  const tabId = msg.tabId;
	  if (!tabId) return;

	  tabIssues[tabId] = [];
	tabScanStatus[tabId] = "SCANNING";
	lastScanTime[tabId] = 0;

	chrome.tabs.sendMessage(tabId, { type: "FORCE_SCAN" });

	sendResponse({ ok: true, status: "SCANNING" });
	return true;
	}

    if (msg.type === 'TAB_FINDINGS') {
      if (!tabId) return false;

      const now = Date.now();
      if (lastScanTime[tabId] && now - lastScanTime[tabId] < SCAN_COOLDOWN) {
        return false;
      }

      lastScanTime[tabId] = now;
      tabScanStatus[tabId] = 'SCANNING';
      tabIssues[tabId] ??= [];

      msg.findings.forEach(f => evaluateFinding(tabId, f));
      tabScanStatus[tabId] = 'COMPLETE';

      sendResponse({ ok: true });
      return true; // 🔑 REQUIRED
    }
  } catch (e) {
    console.error("Background error:", e);
    sendResponse({ issues: [], error: true });
    return true; // 🔑 EVEN ON ERROR
  }
});


/* =========================
   RULE EVALUATION
   ========================= */
function evaluateFinding(tabId, f) {
  if (f.type === 'HTTP') {
    pushUnique(tabId, {
      title: 'Insecure HTTP',
      severity: 'HIGH',
      fix: 'Use HTTPS + HSTS',
      category: 'HTTP',
      locationType: 'URL',
      location: f.url,
      url: f.url
    });
  }

  if (f.type === 'FORM_GET') {
    pushUnique(tabId, {
      title: 'Form uses GET',
      severity: 'MEDIUM',
      fix: 'Use POST for sensitive data',
      category: 'FORM',
      locationType: 'URL',
      location: f.url,
      url: f.url
    });
  }

  // if (f.type === 'LIBRARY') {
    // const rule = rules.libraries.find(r => r.lib === f.name);
    // if (rule && f.version < rule.vulnerableBelow) {
      // pushUnique(tabId, {
        // title: rule.title,
        // severity: rule.severity,
        // fix: `${rule.fix} (${rule.cve || ''})`,
        // category: 'LIBRARY',
        // locationType: 'FILE',
        // location: `${f.name}-${f.version}`,
        // url: f.url
      // });
    // }
  // }

if (f.type === 'LIBRARY') {
  const localRule = rules.libraries.find(r => r.lib === f.name);
  const remoteRule =
    self.latestLibraries?.libraries?.find(r => r.lib === f.name);

  const rule = remoteRule || localRule;
  if (!rule) return;

  if (compareVersions(f.version, rule.vulnerableBelow) < 0) {
    pushUnique(tabId, {
      title: rule.title || `Outdated ${f.name}`,
      severity: rule.severity || 'MEDIUM',
      fix: rule.fix,
      category: 'LIBRARY',
      locationType: 'FILE',
      location: `${f.name}-${f.version}`,
      url: f.url,
      owasp: 'A06: Vulnerable Components',
  latestSafe: rule.vulnerableBelow   // 👈 ADD THIS
    });
  }
}


  if (f.type === 'DOM') {
    const rule = rules.dom.find(r => r.id === f.ruleId);
    if (rule) {
      pushUnique(tabId, {
        title: rule.title,
        severity: rule.severity,
        fix: rule.fix,
        category: 'DOM',
        locationType: 'INLINE',
        location: rule.id,
        url: f.url
      });
    }
  }

  if (f.type === 'NETWORK') {
    const rule = rules.network.find(r => r.id === f.ruleId);
    if (rule) {
      pushUnique(tabId, {
        title: rule.title,
        severity: rule.severity,
        fix: rule.fix,
        category: 'NETWORK',
        locationType: 'URL',
        location: f.url,
        url: f.url
      });
    }
  }
}

/* =========================
   HELPERS
   ========================= */
function pushUnique(tabId, issue) {
  const key = issue.title + issue.location;
  if (!tabIssues[tabId].some(i => i.title + i.location === key)) {
    tabIssues[tabId].push(issue);
  }
}

function calculateRiskScore(issues) {
  let score = 100;
  issues.forEach(i => {
    if (i.severity === 'HIGH') score -= 25;
    if (i.severity === 'MEDIUM') score -= 10;
  });
  return Math.max(score, 0);
}

function getTrustLevel(score, issues) {
  if (issues.some(i => i.severity === 'HIGH')) return 'CRITICAL';
  if (score >= 80) return 'SECURE';
  if (score >= 50) return 'RISKY';
  return 'CRITICAL';
}

function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);

  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}
