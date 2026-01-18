let allIssues = [];
let currentFilter = "ALL";

toggleExportButton([]);


document.addEventListener("click", e => {
  if (e.target.classList.contains("copy-btn")) {
    const text = e.target.dataset.fix;
    navigator.clipboard.writeText(text);
    e.target.innerText = "✅ Copied";
    setTimeout(() => (e.target.innerText = "📋 Copy"), 1200);
  }
});

function renderOwaspBadge(owasp) {
  if (!owasp) return '';
  return `<span class="owasp-badge">${owasp}</span>`;
}

document.addEventListener("DOMContentLoaded", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    fetchResults(tabs[0].id);
  });

  document.querySelectorAll(".filter").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".filter").forEach(b =>
        b.classList.remove("active")
      );
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    };
  });
});

// function fetchResults(tabId, retries = 3) {
  // chrome.runtime.sendMessage(
    // { type: "GET_RESULTS", tabId },
    // res => {
      // if (chrome.runtime.lastError || !res) {
        // if (retries > 0) {
          // setTimeout(() => fetchResults(tabId, retries - 1), 150);
        // }
        // return;
      // }
		// if (!res.issues.length && res.status !== "SCANNING") {
			  // chrome.tabs.reload(tabId);
			  // return;
			// }

      // allIssues = Array.isArray(res.issues) ? res.issues : [];
      // updateHeader(res);
      // render();
    // }
  // );
// }

function fetchResults(tabId, retries = 10) {
  chrome.runtime.sendMessage(
    { type: "GET_RESULTS", tabId },
    res => {
      if (chrome.runtime.lastError || !res) {
        if (retries > 0) {
          setTimeout(() => fetchResults(tabId, retries - 1), 300);
        }
        return;
      }

      // 🔄 Still scanning → wait
      if (res.status === "SCANNING") {
        setTimeout(() => fetchResults(tabId, retries - 1), 300);
        return;
      }

      allIssues = Array.isArray(res.issues) ? res.issues : [];
      updateHeader(res);
      toggleExportButton(allIssues);
      render();
    }
  );
}


/* =========================
   HEADER (RISK + TRUST)
   ========================= */
function updateHeader(res) {
  const badge = document.getElementById("trustBadge");
  const risk = document.getElementById("riskScore");

  risk.innerText = `Risk Score: ${res.riskScore}/100`;
  badge.className = "badge";

  if (res.trust === "SECURE") {
    badge.innerText = "🟢 Secure Site";
    badge.classList.add("secure");
  } else if (res.trust === "RISKY") {
    badge.innerText = "🟡 Risky Site";
    badge.classList.add("risky");
  } else {
    badge.innerText = "🔴 Critical Risk";
    badge.classList.add("critical");
  }
}

/* =========================
   GROUPING LOGIC
   ========================= */
function groupIssues(issues) {
  return issues.reduce((acc, issue) => {
    const key = `${issue.category}|${issue.locationType}|${issue.location}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(issue);
    return acc;
  }, {});
}

function render() {
  const container = document.getElementById("issues");
  container.innerHTML = "";

  const filtered =
    currentFilter === "ALL"
      ? allIssues
      : allIssues.filter(i => i.severity === currentFilter);

  if (!filtered.length) {
  container.innerHTML = `
    <div class="empty-state">
      🛡️ No security issues detected<br/>
      <span>Your site looks good!</span>
    </div>
  `;
  return;
}


  const groups = groupIssues(filtered);

  Object.keys(groups).forEach(groupKey => {
    const [category, locationType, location] = groupKey.split("|");
    const issues = groups[groupKey];

    /* ✅ DECLARE section FIRST */
    const section = document.createElement("div");
    section.className = "issue-group";

    /* Group header */
    section.innerHTML = `
      <div class="group-header">
        <span class="group-category">${category}</span>
        <span class="group-location">
          ${locationType}: ${location}
        </span>
        <span class="group-toggle">▼</span>
      </div>
    `;

    /* Issue list container */
    const issueList = document.createElement("div");
    issueList.className = "issue-list";

    issues.forEach(i => {
      const div = document.createElement("div");
      div.className = `issue ${i.severity.toLowerCase()}`;

      div.innerHTML = `
        <div class="issue-title">
          ${i.title}
          ${renderOwaspBadge(i.owasp)}
        </div>
        <div class="issue-fix">
  ${i.fix}
  ${i.latestSafe ? `<div class="latest-version">Latest safe: ${i.latestSafe}+</div>` : ""}
  <button class="copy-btn" data-fix="${i.fix}">📋 Copy</button>
</div>

      `;

      issueList.appendChild(div);
    });

    section.appendChild(issueList);

    /* Expand / Collapse */
    section.querySelector(".group-header").onclick = () => {
      issueList.classList.toggle("collapsed");
    };

    container.appendChild(section);
  });
}

function exportToExcel() {
  if (!allIssues.length) return;

  let csv =
    "Category,Severity,Title,Location Type,Location,Fix,OWASP\n";

  allIssues.forEach(i => {
    csv += `"${i.category}","${i.severity}","${i.title}","${i.locationType}","${i.location}","${i.fix}","${i.owasp || ""}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "security-xray-report.csv";
  a.click();

  URL.revokeObjectURL(url);
}
document.getElementById("exportBtn").onclick = exportToExcel;

document.getElementById("rescanBtn").onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tabId = tabs[0].id;

    chrome.runtime.sendMessage(
      { type: "RESCAN_TAB", tabId },
      () => {
        // small delay then refresh results
        setTimeout(() => fetchResults(tabId), 300);
      }
    );
  });
};


function toggleExportButton(issues) {
  const btn = document.getElementById("exportBtn");
  if (!btn) return;

  btn.style.display = issues.length ? "block" : "none";
}
