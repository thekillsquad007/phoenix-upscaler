// Phoenix Labs site behaviour. Plain script, no build step, every page.

document.documentElement.classList.remove("no-js");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ── Old home-page anchors ──────────────────────────────────────────────────
// The home page used to be the Upscaler's page, and installed copies of the
// app still open https://getphoenixlabs.com/#price. Those sections live on
// upscaler.html now, so send the old anchors there.
(() => {
  const path = location.pathname.replace(/\/index\.html$/, "/");
  const moved = ["#price", "#download", "#what", "#paths", "#proof", "#proof-2", "#how", "#faq", "#cloud"];
  if ((path === "/" || path.endsWith("/")) && moved.includes(location.hash)) {
    location.replace(`/upscaler${location.hash}`);
  }
})();

// ── Checkout (Creem, via /buy on the Worker) ─────────────────────────────────────────────────
// These point at the Worker's /buy/<product>, which opens a Creem checkout
// (and shows a waitlist page if Creem can't be reached).
// Paste each product's checkout URL here. Until one is set, the buy button
// falls back to the free-download section.
const LEMON_CHECKOUT_URL = "https://api.phoenixlabs.space/buy/upscaler";
// Separate product, separate URL: Editor is $99 with a year of updates, not
// the $129 perpetual Upscaler, so it must never fall back to the one above.
const LEMON_EDITOR_CHECKOUT_URL = "https://api.phoenixlabs.space/buy/editor";

// Upscaler Business: $299 once, client work, 5 computers. Same app, same key
// box; the licence is a usage right, not a feature tier.
const LEMON_BUSINESS_CHECKOUT_URL = "https://api.phoenixlabs.space/buy/upscaler-business";

// Phoenix Local AI (Android) is $9.99 once.
const LOCAL_AI_CHECKOUT_URL = "https://api.phoenixlabs.space/buy/local-ai";

// ── Affiliate links (Klibon) ───────────────────────────────────────────────
// An affiliate's link lands with ?via=<code>. Keep it in this browser for 60
// days (last click wins), take it out of the address bar, and hand it to the
// Upscaler checkouts as custom data; the Worker reports the sale to Klibon
// (studio_worker/src/affiliate.ts). No third-party script, no cookie.
const AFFILIATE_DAYS = 60;
const affiliateCode = (() => {
  const key = "phoenix_via";
  try {
    const params = new URLSearchParams(location.search);
    const via = params.get("via");
    if (via && /^[A-Za-z0-9_-]{1,64}$/.test(via)) {
      localStorage.setItem(key, JSON.stringify({ code: via, at: Date.now() }));
      params.delete("via");
      const rest = params.toString();
      history.replaceState(null, "", location.pathname + (rest ? `?${rest}` : "") + location.hash);
    }
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved && Date.now() - saved.at < AFFILIATE_DAYS * 86400000) return saved.code;
  } catch { /* storage blocked: no attribution, the page still works */ }
  return null;
})();
// Creem's own affiliate program (affiliates.creem.io/join/phoenixlabs): its
// links land here with ?creem_ref=<signed token>. Keep it 60 days and pass it
// to /buy, which adds it to the Creem checkout link (Creem's cookie on its
// own domain usually attributes the sale too; this covers blocked cookies).
const creemRef = (() => {
  const key = "phoenix_creem_ref";
  try {
    const params = new URLSearchParams(location.search);
    const ref = params.get("creem_ref");
    if (ref && ref.length <= 512) localStorage.setItem(key, JSON.stringify({ ref, at: Date.now() }));
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved && Date.now() - saved.at < AFFILIATE_DAYS * 864e5) return saved.ref;
    localStorage.removeItem(key);
  } catch { /* storage blocked: Creem's cookie still attributes */ }
  return null;
})();

const withAffiliate = (url) => {
  if (!url || (!affiliateCode && !creemRef)) return url;
  const u = new URL(url);
  if (affiliateCode) u.searchParams.set("via", affiliateCode);
  if (creemRef) u.searchParams.set("creem_ref", creemRef);
  return u.toString();
};

for (const [attr, url] of [["data-ls-checkout", withAffiliate(LEMON_CHECKOUT_URL)], ["data-ls-checkout-editor", withAffiliate(LEMON_EDITOR_CHECKOUT_URL)], ["data-ls-checkout-business", withAffiliate(LEMON_BUSINESS_CHECKOUT_URL)], ["data-ls-checkout-local-ai", withAffiliate(LOCAL_AI_CHECKOUT_URL)]]) {
  document.querySelectorAll(`[${attr}]`).forEach((btn) => {
    if (!url) return;
    btn.href = url;
    btn.setAttribute("target", "_blank");
    btn.setAttribute("rel", "noopener");
  });
}

// ── Direct downloads: resolve the latest installer asset on GitHub ─────────
// A click on [data-download-latest] goes straight to the current installer
// (matched to the visitor's OS), instead of stopping at the releases page.
const RELEASE_REPOS = {
  upscaler: "thekillsquad007/phoenix-upscaler",
  editor: "thekillsquad007/phoenix-editor-releases",
  "local-ai": "thekillsquad007/phoenix-local-ai-releases",
};
const RELEASE_PATTERNS = {
  upscaler: { windows: /\.exe$/i, linux: /\.AppImage$/i },
  editor: { windows: /\.exe$/i, linux: /\.deb$/i, linuxRpm: /\.rpm$/i },
  "local-ai": { android: /\.apk$/i },
};
const preferredDownloadKind = () => {
  const ua = navigator.userAgent || "";
  const mac = /Macintosh|Mac OS X/i.test(ua) && navigator.maxTouchPoints <= 1;
  if (mac) return "mac";
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return "windows";
};
async function latestDownload(product, kind) {
  const matcher = RELEASE_PATTERNS[product]?.[kind];
  const repo = RELEASE_REPOS[product];
  if (!matcher || !repo) return null;
  const cacheKey = `phoenix_latest_${product}_${kind}`;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.at < 3600000 && cached.url) return cached;
  } catch { /* storage blocked */ }
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) return null;
    const rel = await r.json();
    const asset = (rel.assets || []).find((a) => matcher.test(a.name || ""));
    if (!asset || !asset.browser_download_url) return null;
    const out = { url: asset.browser_download_url, name: asset.name, at: Date.now() };
    try { sessionStorage.setItem(cacheKey, JSON.stringify(out)); } catch { /* storage blocked */ }
    return out;
  } catch { return null; }
}
function clickDownload(url) {
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
document.querySelectorAll("[data-download-latest]").forEach((el) => {
  el.addEventListener("click", async (e) => {
    if (el.dataset.downloadBusy === "1") { e.preventDefault(); return; }
    const product = el.dataset.downloadLatest;
    const productKind = el.dataset.downloadKind || (product === "local-ai" ? "android" : preferredDownloadKind());
    if (productKind === "mac") return; // no desktop build for Mac; follow the fallback link
    e.preventDefault();
    el.dataset.downloadBusy = "1";
    let asset = await latestDownload(product, productKind);
    if (!asset && product === "editor" && productKind === "linux") asset = await latestDownload(product, "linuxRpm");
    delete el.dataset.downloadBusy;
    if (asset && asset.url) {
      clickDownload(asset.url);
    } else {
      window.location.href = el.getAttribute("href") || `https://github.com/${RELEASE_REPOS[product]}/releases/latest`;
    }
  });
});

// After Creem checkout, the success URL comes back with ?bought=1. Tell the
// buyer it worked, start the right installer/APK downloading automatically,
// and leave manual buttons in case the browser blocks automatic downloads.
function startDownload(url) {
  const frame = document.createElement("iframe");
  frame.style.display = "none";
  frame.setAttribute("aria-hidden", "true");
  frame.src = url;
  document.body.appendChild(frame);
  setTimeout(() => frame.remove(), 60000);
}
(() => {
  const params = new URLSearchParams(location.search);
  if (!params.has("bought")) return;
  const path = location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  const info = {
    "/upscaler": { key: "upscaler", name: "Phoenix Upscaler", guide: "/upscaler-guide", desktop: true },
    "/upscaler-guide": { key: "upscaler", name: "Phoenix Upscaler", guide: "/upscaler-guide", desktop: true },
    "/editor": { key: "editor", name: "Phoenix Editor", guide: "/editor-guide", desktop: true },
    "/editor-guide": { key: "editor", name: "Phoenix Editor", guide: "/editor-guide", desktop: true },
    "/local-ai": { key: "local-ai", name: "Phoenix Local AI", guide: "/local-ai-guide", desktop: false },
    "/local-ai-guide": { key: "local-ai", name: "Phoenix Local AI", guide: "/local-ai-guide", desktop: false },
  }[path];
  if (!info) return;
  const main = document.querySelector("main");
  if (!main) return;
  const box = document.createElement("section");
  box.className = "post-buy";
  box.setAttribute("role", "status");
  box.innerHTML = `<div class="post-buy-box"><h2>Payment received — thank you.</h2>
    <p>Your download is starting automatically. Your licence key is on its way by email; check spam if it has not arrived in a couple of minutes.</p>
    <div class="hero-actions" data-post-buy-actions></div>
    <p class="fineprint">Download didn't start? Use a button above, or <a href="https://github.com/${RELEASE_REPOS[info.key]}/releases/latest" target="_blank" rel="noopener">open the latest release page</a>. Need help? <a href="mailto:support@phoenixlabs.space">support@phoenixlabs.space</a>.</p></div>`;
  main.prepend(box);
  const actions = box.querySelector("[data-post-buy-actions]");
  const addButton = (label, href, primary = false) => {
    const a = document.createElement("a");
    a.className = `btn${primary ? "" : " btn-ghost"}`;
    a.href = href;
    a.textContent = label;
    a.rel = "noopener";
    actions.appendChild(a);
  };
  (async () => {
    if (!info.desktop) {
      const asset = await latestDownload("local-ai", "android");
      if (asset && asset.url) {
        addButton("Download Phoenix Local AI (APK)", asset.url, true);
        startDownload(asset.url);
      } else {
        addButton("Download the APK", `https://github.com/${RELEASE_REPOS["local-ai"]}/releases/latest`, true);
      }
      addButton("Setup guide", info.guide);
      return;
    }
    const kinds = ["windows", "linux"];
    const assets = await Promise.all(kinds.map((k) => latestDownload(info.key, k)));
    const labels = { windows: "Download for Windows", linux: info.key === "editor" ? "Download for Linux (.deb)" : "Download for Linux" };
    const preferred = preferredDownloadKind();
    kinds.forEach((kind, i) => {
      const asset = assets[i];
      addButton(labels[kind], asset?.url || `https://github.com/${RELEASE_REPOS[info.key]}/releases/latest`, kind === (preferred === "linux" ? "linux" : "windows"));
    });
    addButton("Setup guide", info.guide);
    if (preferred !== "mac") {
      const url = assets[kinds.indexOf(preferred === "linux" ? "linux" : "windows")]?.url;
      if (url) startDownload(url);
    }
  })();
  try {
    params.delete("bought");
    const q = params.toString();
    history.replaceState(null, "", location.pathname + (q ? `?${q}` : "") + location.hash);
  } catch { /* history blocked */ }
})();

// ── Nav: mobile menu, and the see-through nav over the home video ─────────
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const toggle = nav.querySelector(".nav-toggle");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("menu-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  if (nav.classList.contains("nav-over")) {
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40 || nav.classList.contains("menu-open"));
    window.addEventListener("scroll", onScroll, { passive: true });
    toggle?.addEventListener("click", onScroll);
    onScroll();
  }
})();

// ── Before/after image sliders ─────────────────────────────────────────────
// The "before" image sits in a clipped overlay above the "after" image. Both
// are the same displayed size, so the inner <img> is pinned to the container
// width; otherwise narrowing the clip would squash the image.
document.querySelectorAll("[data-ba]").forEach((el) => {
  const range = el.querySelector(".ba-range");
  const clip = el.querySelector(".ba-clip");
  const handle = el.querySelector(".ba-handle");
  const inner = clip && clip.querySelector("img");
  if (!range || !clip || !handle || !inner) return;
  const sync = () => { inner.style.width = `${el.clientWidth}px`; };
  const update = () => {
    clip.style.width = `${range.value}%`;
    handle.style.left = `${range.value}%`;
  };
  range.addEventListener("input", update);
  window.addEventListener("resize", () => { sync(); update(); });
  if (inner.complete) sync(); else inner.addEventListener("load", () => { sync(); update(); });
  sync();
  update();
});

// ── Before/after video: two synced clips, the "before" wiped over the "after" ──
document.querySelectorAll("[data-vcompare]").forEach((el) => {
  const range = el.querySelector(".vc-range");
  const before = el.querySelector(".vc-before");
  const after = el.querySelector(".vc-after");
  if (!range || !before || !after) return;
  const update = () => el.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", update);
  update();
  // "after" leads; "before" follows it whenever they drift apart.
  const follow = () => {
    if (Math.abs(before.currentTime - after.currentTime) > 0.12) before.currentTime = after.currentTime;
  };
  after.addEventListener("timeupdate", follow);
  after.addEventListener("seeked", follow);
  after.addEventListener("play", () => { before.currentTime = after.currentTime; before.play().catch(() => {}); });
  after.addEventListener("pause", () => before.pause());
});

// ── Videos that play only while they're on screen ─────────────────────────
// data-inview videos are muted loops. They start when at least a third of
// them is visible and pause when scrolled away, so a page full of clips
// isn't decoding all of them at once. With reduced motion they stay on
// their poster frame.
(() => {
  const vids = [...document.querySelectorAll("video[data-inview]")];
  if (!vids.length) return;
  vids.forEach((v) => { v.muted = true; v.playsInline = true; });
  if (reduceMotion) {
    // Ambient loops (the home hero) just hold their poster; the rest get
    // controls so they can still be played on purpose.
    vids.forEach((v) => { v.removeAttribute("autoplay"); v.pause(); if (!v.hasAttribute("data-ambient")) v.controls = true; });
    return;
  }
  if (!("IntersectionObserver" in window)) {
    vids.forEach((v) => v.play().catch(() => {}));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target;
      if (v.classList.contains("vc-before")) continue; // follows its partner
      if (e.isIntersecting) {
        if (v.preload === "none") v.preload = "auto";
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    }
  }, { threshold: 0.33 });
  vids.forEach((v) => io.observe(v));
})();

// ── Walkthrough videos: YouTube loads only when pressed ────────────────────
// Our own thumbnail stands in for the player, so a page makes no request to
// YouTube (and YouTube sets nothing) until someone asks for the video.
document.querySelectorAll("[data-yt]").forEach((el) => {
  const btn = el.querySelector("button");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.yt}?autoplay=1&rel=0`;
    f.title = btn.getAttribute("aria-label").replace(/^Play the /, "");
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    el.replaceChildren(f);
    f.focus();
  });
});

// ── Reveal on scroll ──────────────────────────────────────────────────────
(() => {
  const els = [...document.querySelectorAll(".reveal")];
  if (!els.length) return;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  els.forEach((el) => io.observe(el));
})();

// ── Copy buttons on code blocks ───────────────────────────────────────────
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const code = btn.closest(".code")?.querySelector("pre");
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.innerText.trim());
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select and copy";
    }
    setTimeout(() => { btn.textContent = "Copy"; }, 1800);
  });
});

// ── WebMCP: the site's own tools for AI agents working in a browser ────────
// Where the browser offers navigator.modelContext (WebMCP), expose a few free,
// read-only tools. Paid work goes through the full MCP server, which
// get_agent_setup points to. The API is a draft, so never let it break the page.
(() => {
  const mc = navigator.modelContext;
  if (!mc) return;
  const API = "https://api.phoenixlabs.space";
  const QUALITY = { standard: "faithful", enhanced: "enhanced", studio_max: "enhanced_max" };
  const reply = (data) => ({ content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] });
  const tools = [
    {
      name: "get_prices",
      description: "Current Phoenix Labs prices in US dollars: Phoenix Motion clips (image to five-second video with sound) and the Phoenix balance top-up range.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        const cfg = await (await fetch(`${API}/motion/config`)).json();
        return reply({
          motion_clip: Object.fromEntries(cfg.sizes.map((s) => [s.size, s.display])),
          upscaler_desktop_app: "$129 once",
          editor_desktop_app: "$99 with a year of updates",
          cloud_restore: "from $2.99; use quote_restore for an exact price",
          top_up_usd: `${cfg.topup.min_cents / 100} to ${cfg.topup.max_cents / 100} by card; USDC on Base from $1`,
        });
      },
    },
    {
      name: "quote_restore",
      description: "Exact price in US dollars to restore one old video in the cloud with Phoenix Cloud Restore, from its length and frame size.",
      inputSchema: {
        type: "object",
        properties: {
          duration_seconds: { type: "number", description: "Length of the video in seconds." },
          quality: { type: "string", enum: ["standard", "enhanced", "studio_max"], description: "standard: clean-up and 2x upscale. enhanced: adds AI detail reconstruction. studio_max: enhanced at up to 4K." },
          width: { type: "integer", description: "Frame width in pixels, if known." },
          height: { type: "integer", description: "Frame height in pixels, if known." },
        },
        required: ["duration_seconds"],
      },
      annotations: { readOnlyHint: true },
      async execute({ duration_seconds, quality = "enhanced", width, height } = {}) {
        const res = await fetch(`${API}/cloud/quote`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ duration_sec: Number(duration_seconds), quality: QUALITY[quality] || "enhanced", width, height }),
        });
        const q = await res.json();
        return reply(res.ok ? { price: q.display, amount_cents: q.amount_cents } : q.detail || "Couldn't price that clip.");
      },
    },
    {
      name: "get_agent_setup",
      description: "How an AI agent can restore videos and make clips with Phoenix for a user: the MCP server, REST API, how agent keys and payment (card balance or USDC via x402) work.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        return reply({
          mcp_server: `${API}/mcp`,
          openapi: `${API}/openapi.json`,
          guide: "https://getphoenixlabs.com/developers",
          agent_skill: "https://getphoenixlabs.com/.well-known/agent-skills/phoenix-labs/SKILL.md",
          paying: "Paid tools need an agent key (pak_...) with a spending limit, made by the user in Phoenix Motion (balance, then Agent keys). Agents with a crypto wallet can add USDC on Base with x402.",
        });
      },
    },
  ];
  try {
    if (typeof mc.provideContext === "function") mc.provideContext({ tools });
    else if (typeof mc.registerTool === "function") tools.forEach((t) => mc.registerTool(t));
  } catch { /* draft API: ignore */ }
})();

// ── One demo with sound at a time ──────────────────────────────────────────
// Only for clips the visitor starts themselves (they have controls and aren't
// the ambient loops): starting one pauses the others, so two never talk over
// each other. Ambient loops are left alone.
(() => {
  const own = [...document.querySelectorAll("video[controls]:not([data-inview])")];
  own.forEach((v) => {
    v.addEventListener("play", () => own.forEach((o) => { if (o !== v) o.pause(); }));
  });
})();

// Footer newsletter: submit without leaving the page (the form still works without JS).
(() => {
  document.querySelectorAll("form.foot-news").forEach((f) => {
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = f.querySelector(".foot-news-msg");
      const btn = f.querySelector("button");
      btn.disabled = true;
      try {
        const r = await fetch(f.action, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } });
        const j = await r.json();
        msg.textContent = j.message || (r.ok ? "Thanks, you're subscribed." : "That didn't work. Try again?");
        if (r.ok) f.reset();
      } catch { msg.textContent = "That didn't work. Try again, or email support@phoenixlabs.space."; }
      btn.disabled = false;
    });
  });
})();

// Phones, tablets and Macs can't run the desktop app: on the Upscaler page,
// lead with the cloud restore instead of a Windows/Linux download.
(() => {
  const box = document.querySelector("[data-cloud-swap]");
  if (!box) return;
  const ua = navigator.userAgent || "";
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const mac = /Macintosh|Mac OS X/.test(ua) && !mobile;
  if (!mobile && !mac) return;
  box.innerHTML =
    '<a class="btn btn-lg" href="/studio-app">Restore a video online</a>' +
    '<a class="btn btn-ghost btn-lg" href="#proof">Watch a before &amp; after</a>';
  const note = document.querySelector("[data-cloud-swap-note]");
  if (note) note.textContent = mac
    ? "The desktop app is for Windows and Linux. On a Mac, upload here: you see the price before you pay, per video, no subscription."
    : "Upload from your phone. You see the price before you pay, per video, no subscription. The desktop app is for Windows and Linux PCs.";
})();
