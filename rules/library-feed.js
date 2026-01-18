const LIB_FEED_URL =
  "https://cdn.jsdelivr.net/gh/your-org/security-xray-feeds/js-libraries.json";

const ONE_DAY = 24 * 60 * 60 * 1000;
self.latestLibraries = null;

async function loadLibraryFeed(force = false) {
  const now = Date.now();

  // ✅ Guard: chrome.storage may not be ready yet
  if (!chrome?.storage?.local) {
    console.warn("chrome.storage not available yet");
    return;
  }

  let cached = {};
  try {
    cached = await chrome.storage.local.get(["libFeed", "libFeedTime"]);
  } catch (e) {
    console.warn("Storage access failed");
  }

  if (
    !force &&
    cached.libFeed &&
    cached.libFeedTime &&
    now - cached.libFeedTime < ONE_DAY
  ) {
    self.latestLibraries = cached.libFeed;
    return;
  }

  try {
    const res = await fetch(LIB_FEED_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("Feed fetch failed");

    const json = await res.json();
    self.latestLibraries = json;

    await chrome.storage.local.set({
      libFeed: json,
      libFeedTime: now
    });
  } catch (e) {
    console.warn("Using cached / local library rules");
    self.latestLibraries = cached.libFeed || null;
  }
}

// Delay slightly to ensure APIs are ready
setTimeout(() => loadLibraryFeed(), 500);
