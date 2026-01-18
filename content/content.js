
// let scanTimeout = null;
// const DEBOUNCE_DELAY = 800; // ms

// function collectFindings() {
  // const findings = [];
  // const pageUrl = location.origin;

  // // HTTP
  // if (location.protocol !== 'https:') {
    // findings.push({ type: 'HTTP', url: pageUrl });
  // }

  // // Forms
  // document.querySelectorAll('form').forEach(f => {
    // if (f.method && f.method.toLowerCase() !== 'post') {
      // findings.push({ type: 'FORM_GET', url: pageUrl });
    // }
  // });

  // // Libraries
  // document.querySelectorAll('script[src]').forEach(s => {
    // const src = s.src.toLowerCase();
    // const match = src.match(/(jquery|lodash|moment)[^0-9]*([\d.]+)/);

    // if (match) {
      // findings.push({
        // type: 'LIBRARY',
        // name: match[1],
        // version: match[2],
        // url: pageUrl
      // });
    // }
  // });

  // chrome.runtime.sendMessage({
    // type: 'TAB_FINDINGS',
    // findings
  // });
// }

// // Debounced trigger
// function debounceScan() {
  // clearTimeout(scanTimeout);
  // scanTimeout = setTimeout(collectFindings, DEBOUNCE_DELAY);
// }

// // Initial load
// debounceScan();

// // SPA / dynamic updates
// const observer = new MutationObserver(debounceScan);
// observer.observe(document.documentElement, {
  // childList: true,
  // subtree: true
// });


// // Password autocomplete
// document.querySelectorAll('input[type="password"]').forEach(p => {
  // if (p.autocomplete !== 'off') {
    // findings.push({
      // type: 'DOM',
      // ruleId: 'PASSWORD_AUTOCOMPLETE',
      // url: location.origin
    // });
  // }
// });

// // Inline scripts
// document.querySelectorAll('script:not([src])').forEach(s => {
  // if (s.innerText.trim().length > 0) {
    // findings.push({
      // type: 'DOM',
      // ruleId: 'INLINE_SCRIPT',
      // url: location.origin
    // });
  // }
// });

// document.querySelectorAll('[src]').forEach(el => {
  // const src = el.getAttribute('src');
  // if (location.protocol === 'https:' && src && src.startsWith('http:')) {
    // findings.push({
      // type: 'NETWORK',
      // ruleId: 'MIXED_CONTENT',
      // url: location.origin
    // });
  // }
// });

/* =========================
   GLOBAL FINDINGS ARRAY
   ========================= */
let findings = [];
let scanTimeout = null;
const DEBOUNCE_DELAY = 800;

/* =========================
   COLLECT FINDINGS
   ========================= */
function collectFindings() {
  findings = []; // reset for fresh scan
  const pageUrl = location.origin;

  /* ---------- HTTP ---------- */
  if (location.protocol !== 'https:') {
    findings.push({
      type: 'HTTP',
      url: pageUrl
    });
  }

  /* ---------- FORMS ---------- */
  document.querySelectorAll('form').forEach(f => {
    if (f.method && f.method.toLowerCase() !== 'post') {
      findings.push({
        type: 'FORM_GET',
        url: pageUrl
      });
    }
  });

  /* ---------- JS LIBRARIES ---------- */
  document.querySelectorAll('script[src]').forEach(s => {
    const src = s.src.toLowerCase();
    const match = src.match(/(jquery|lodash|moment)[^0-9]*([\d.]+)/);

    if (match) {
      findings.push({
        type: 'LIBRARY',
        name: match[1],
        version: match[2],
        url: pageUrl
      });
    }
  });

  /* ---------- PASSWORD AUTOCOMPLETE ---------- */
  document.querySelectorAll('input[type="password"]').forEach(p => {
    if (p.autocomplete !== 'off') {
      findings.push({
        type: 'DOM',
        ruleId: 'PASSWORD_AUTOCOMPLETE',
        url: pageUrl
      });
    }
  });

  /* ---------- INLINE SCRIPTS ---------- */
  document.querySelectorAll('script:not([src])').forEach(s => {
    if (s.innerText.trim().length > 0) {
      findings.push({
        type: 'DOM',
        ruleId: 'INLINE_SCRIPT',
        url: pageUrl
      });
    }
  });

  /* ---------- MIXED CONTENT ---------- */
  if (location.protocol === 'https:') {
    document.querySelectorAll('[src]').forEach(el => {
      const src = el.getAttribute('src');
      if (src && src.startsWith('http:')) {
        findings.push({
          type: 'NETWORK',
          ruleId: 'MIXED_CONTENT',
          url: pageUrl
        });
      }
    });
  }

  /* ---------- SEND TO BACKGROUND ---------- */
  chrome.runtime.sendMessage({
    type: 'TAB_FINDINGS',
    findings
  });
}

/* =========================
   DEBOUNCED SCAN
   ========================= */
function debounceScan() {
  clearTimeout(scanTimeout);
  scanTimeout = setTimeout(collectFindings, DEBOUNCE_DELAY);
}

/* Initial load */
debounceScan();

/* SPA / dynamic changes */
const observer = new MutationObserver(debounceScan);
observer.observe(document.documentElement, {
  childList: true,
  subtree: true
});


chrome.runtime.onMessage.addListener(msg => {
  if (msg.type === "FORCE_SCAN") {
    debounceScan(); // reuse existing logic
  }
});
