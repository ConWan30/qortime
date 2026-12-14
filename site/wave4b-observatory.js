/* Wave 4B Interactive Observatory Controllers (QorTime)
 * Progressive enhancement with strict prefers-reduced-motion compliance.
 */

const RM = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function initBeamSpotlights() {
  if (RM() || !window.matchMedia("(pointer: fine)").matches) return;
  if (document.documentElement.dataset.w4bBeamBound === "true") return;
  document.documentElement.dataset.w4bBeamBound = "true";
  document.addEventListener(
    "pointermove",
    (e) => {
      const card = e.target?.closest?.(".beam-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
    },
    { passive: true }
  );
}

function initMatchesLedger() {
  const root = document.querySelector("[data-w4b-ledger]");
  const grid = document.querySelector("[data-w4b-ledger-grid]");
  if (!root || !grid) return;

  const cards = Array.from(grid.querySelectorAll(".mc"));
  const statsOut = root.querySelector("[data-w4b-ledger-stats]");
  const buttons = Array.from(root.querySelectorAll("[data-w4b-filter]"));
  const seamNode = root.querySelector("[data-w4b-ledger-seam]");

  const verifiedCount = cards.filter((c) => c.querySelector(".lockg")).length;
  const failCount = cards.filter((c) => {
    const tag = c.querySelector(".tag.x");
    return Boolean(tag);
  }).length;
  const otherCount = cards.length - verifiedCount;

  if (statsOut) {
    statsOut.textContent = `${cards.length} published · ${verifiedCount} referee-VERIFIED · ${failCount} FAIL · ${otherCount} non-verified`;
  }

  const applyFilter = (mode) => {
    buttons.forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.w4bFilter === mode ? "true" : "false");
    });
    cards.forEach((card) => {
      const isVerified = Boolean(card.querySelector(".lockg"));
      const show =
        mode === "all" ||
        (mode === "verified" && isVerified) ||
        (mode === "other" && !isVerified);
      card.hidden = !show;
    });
    if (seamNode) {
      seamNode.textContent =
        mode === "verified"
          ? `FILTER: REFEREE-VERIFIED (${verifiedCount})`
          : mode === "other"
            ? `FILTER: UNVERIFIED & FAIL (${otherCount})`
            : `ALL RECORDED LEDGER ENTRIES (${cards.length})`;
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyFilter(btn.dataset.w4bFilter || "all"));
  });

  applyFilter("all");
}

function initChallengeArena() {
  const arena = document.querySelector("[data-w4b-duel]");
  const app = document.getElementById("app");
  if (!arena || !app) return;

  const leftHandle = arena.querySelector("[data-w4b-duel-left]");
  const leftPsn = arena.querySelector("[data-w4b-duel-left-psn]");
  const rightHandle = arena.querySelector("[data-w4b-duel-right]");
  const rightPsn = arena.querySelector("[data-w4b-duel-right-psn]");
  const seamLabel = arena.querySelector("[data-w4b-duel-seam]");
  const chipLeft = arena.querySelector("[data-w4b-chip-left]");
  const chipRight = arena.querySelector("[data-w4b-chip-right]");

  const cleanText = (val, fallback, maxLen = 18) => {
    const t = String(val || "").trim();
    if (!t) return fallback;
    return t.length > maxLen ? `${t.slice(0, maxLen - 1)}…` : t;
  };

  const syncFromDom = () => {
    const form = app.querySelector("#f");
    if (form) {
      const creator = cleanText(form.querySelector('[name="creator"]')?.value, "@you");
      const opponent = cleanText(form.querySelector('[name="opponent"]')?.value, "@rival");
      const cPsn = cleanText(form.querySelector('[name="creator_psn"]')?.value, "pending", 16);
      const oPsn = cleanText(form.querySelector('[name="opponent_psn"]')?.value, "pending", 16);
      if (leftHandle) leftHandle.textContent = creator;
      if (leftPsn) leftPsn.textContent = `PSN: ${cPsn}`;
      if (rightHandle) rightHandle.textContent = opponent;
      if (rightPsn) rightPsn.textContent = `PSN: ${oPsn}`;
      if (chipLeft) chipLeft.textContent = `Creator: ${creator}`;
      if (chipRight) chipRight.textContent = `Opponent: ${opponent}`;
      if (seamLabel) seamLabel.textContent = "READY FOR /v1/h2h";
      return;
    }

    const vs = app.querySelector("h1.vs");
    if (vs) {
      const spans = vs.querySelectorAll(":scope > span");
      const leftText = cleanText(spans[0]?.childNodes[0]?.textContent, "Creator");
      const rightText = cleanText(spans[1]?.childNodes[0]?.textContent, "Opponent");
      const leftSub = cleanText(spans[0]?.querySelector(".psn")?.textContent, "QorCap receipt");
      const rightSub = cleanText(spans[1]?.querySelector(".psn")?.textContent, "Challenge link");
      const statusTag = app.querySelector(".res .tag")?.textContent?.trim() || "CHALLENGE ACTIVE";
      if (leftHandle) leftHandle.textContent = leftText;
      if (leftPsn) leftPsn.textContent = leftSub;
      if (rightHandle) rightHandle.textContent = rightText;
      if (rightPsn) rightPsn.textContent = rightSub;
      if (chipLeft) chipLeft.textContent = `Left: ${leftText}`;
      if (chipRight) chipRight.textContent = `Right: ${rightText}`;
      if (seamLabel) seamLabel.textContent = statusTag.toUpperCase().slice(0, 26);
    }
  };

  app.addEventListener("input", syncFromDom);
  if ("MutationObserver" in window) {
    new MutationObserver(syncFromDom).observe(app, { childList: true });
  }
  syncFromDom();
}

function initPackDissector() {
  const root = document.querySelector("[data-w4b-dissector]");
  if (!root) return;

  const layers = [
    {
      idx: "0",
      title: "01 · Receipts & Checkpoints · Available Today",
      body: "The signed match receipt, all 7 deterministic referee checks, and the transparency log entry. Anyone can re-verify offline in /verify/.",
    },
    {
      idx: "1",
      title: "02 · Key Moments & Hashed Video Segments · Available Today",
      body: "QorCap live score locks bound to timestamps in the recording and SHA-256 hashed video segments around each play.",
    },
    {
      idx: "2",
      title: "03 · Per-Moment Input-to-Screen Timeline · Coming Later",
      body: "Summary report counts and checkpoint commitments exist today; a per-moment input-to-screen timeline is coming later and is not in packs yet.",
    },
    {
      idx: "3",
      title: "04 · Setup Snapshot · Coming Later",
      body: "A player-reviewed declaration of the capture chain on the capture PC. Not in packs yet; records declared setup and never checks hardware cleanliness.",
    },
  ];

  const btns = Array.from(root.querySelectorAll("[data-w4b-stratum]"));
  const svgLayers = Array.from(root.querySelectorAll("[data-w4b-svg-stratum]"));
  const detailTitle = root.querySelector("[data-w4b-dissector-title]");
  const detailBody = root.querySelector("[data-w4b-dissector-body]");
  const firstManifest = document.querySelector(".rp-manifest");
  const cards = firstManifest ? Array.from(firstManifest.querySelectorAll("article")) : [];

  const selectLayer = (idx) => {
    const info = layers[Number(idx)] || layers[0];
    btns.forEach((b) => b.setAttribute("aria-selected", b.dataset.w4bStratum === String(idx) ? "true" : "false"));
    svgLayers.forEach((g) => g.classList.toggle("is-active", g.dataset.w4bSvgStratum === String(idx)));
    cards.forEach((c, i) => c.classList.toggle("is-spotlight", String(i) === String(idx)));
    if (detailTitle) detailTitle.textContent = info.title;
    if (detailBody) detailBody.textContent = info.body;
  };

  btns.forEach((b) => b.addEventListener("click", () => selectLayer(b.dataset.w4bStratum)));
  svgLayers.forEach((g) => {
    g.addEventListener("click", () => selectLayer(g.dataset.w4bSvgStratum));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectLayer(g.dataset.w4bSvgStratum);
      }
    });
  });

  // Match 220105 score-lock rail telemetry
  const rail = document.querySelector(".rp-rail");
  const railOut = document.querySelector("[data-w4b-rail-out]");
  if (rail && railOut) {
    const items = Array.from(rail.querySelectorAll("li"));
    const showMoment = (li) => {
      const t = li.querySelector(".t")?.textContent || "";
      const score = li.querySelector("b")?.textContent || "";
      const note = li.querySelector("span:last-child")?.textContent || "";
      items.forEach((el) => el.classList.toggle("is-active", el === li));
      railOut.textContent = `Selected lock @ ${t} · Score ${score} (${note})`;
    };
    items.forEach((li) => {
      li.tabIndex = 0;
      li.addEventListener("click", () => showMoment(li));
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showMoment(li);
        }
      });
    });
  }

  selectLayer("0");
}

function initSealClock() {
  const root = document.querySelector("[data-w4b-sealclock]");
  if (!root) return;

  const btns = Array.from(root.querySelectorAll("[data-w4b-seal-mode]"));
  const innerRing = root.querySelector("[data-w4b-ring-free]");
  const outerRing = root.querySelector("[data-w4b-ring-planned]");
  const readout = root.querySelector("[data-w4b-seal-readout]");

  const copy = {
    free: {
      lead: "Inner Ring · LIVE TODAY ($0): ",
      detail: "Browser /verify/ checks Ed25519 signatures, checkpoint SHA-256 chains, and timestamps offline on your device.",
    },
    planned: {
      lead: "Outer Ring · PLANNED ($9.99): ",
      detail: "Hosted referee countersign will sit beside the free check without replacing or altering the cryptographic result. No checkout exists yet.",
    },
  };

  const setMode = (mode) => {
    btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.w4bSealMode === mode ? "true" : "false"));
    if (innerRing) innerRing.setAttribute("opacity", mode === "free" ? "1" : "0.45");
    if (outerRing) outerRing.setAttribute("opacity", mode === "planned" ? "1" : "0.45");
    const entry = copy[mode];
    if (readout && entry) {
      const strong = document.createElement("strong");
      strong.textContent = entry.lead;
      readout.replaceChildren(strong, document.createTextNode(entry.detail));
    }
  };

  btns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.w4bSealMode)));
  setMode("free");
}

function initVerdictFirewall() {
  const root = document.querySelector("[data-w4b-firewall]");
  if (!root) return;

  const btns = Array.from(root.querySelectorAll("[data-w4b-fw]"));
  const statusEl = root.querySelector("[data-w4b-fw-status]");
  const badgeEl = root.querySelector("[data-w4b-fw-badge]");
  const capLine = root.querySelector("[data-w4b-fw-cap-line]");

  const scenarios = {
    agree: {
      state: "pass",
      badge: "VERDICT: VERIFIED",
      text: "Deterministic verifier = VERIFIED. Advisory sidecars agree -> advisory leaves verdict unchanged.",
      stroke: "#2ef2ff",
    },
    disagree: {
      state: "partial",
      badge: "LOWERED TO: PARTIAL",
      text: "Deterministic verifier = VERIFIED. Signed advisory flag disagrees -> capped at PARTIAL, never FAIL and never raises.",
      stroke: "#ffb020",
    },
    tamper: {
      state: "pass",
      badge: "VERDICT: VERIFIED (SIDECAR DROPPED)",
      text: "Advisory JSON edited or deleted -> bad/missing signature rejected fail-closed. Deterministic verdict remains VERIFIED.",
      stroke: "#4f7cff",
    },
  };

  const apply = (key) => {
    const s = scenarios[key] || scenarios.agree;
    btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.w4bFw === key ? "true" : "false"));
    if (statusEl) statusEl.textContent = s.text;
    if (badgeEl) {
      badgeEl.dataset.state = s.state;
      badgeEl.textContent = s.badge;
    }
    if (capLine) capLine.setAttribute("stroke", s.stroke);
  };

  btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.w4bFw)));
  apply("agree");
}

export function initWave4BObservatory() {
  initBeamSpotlights();
  initMatchesLedger();
  initChallengeArena();
  initPackDissector();
  initSealClock();
  initVerdictFirewall();
}

initWave4BObservatory();
