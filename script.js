const flipper = document.getElementById("flipper");
const playButton = document.getElementById("playButton");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const reelLeft = document.getElementById("reelLeft");
const reelRight = document.getElementById("reelRight");
const playerFrame = document.getElementById("playerFrame");
let player = null;
let playerReady = false;
let isPlaying = false;
let pendingVideoId = null;

function extractYouTubeId(value) {
  try {
    const url = new URL(value);
    if (url.hostname.includes("youtu.be")) return url.pathname.slice(1).split("/")[0];
    if (url.searchParams.get("v")) return url.searchParams.get("v");
    const parts = url.pathname.split("/").filter(Boolean);
    const marker = parts.findIndex(p => ["embed", "shorts", "live"].includes(p));
    if (marker >= 0) return parts[marker + 1] || null;
  } catch (_) {}
  return null;
}

function setStatus(message, playing = false) {
  statusText.textContent = message;
  statusDot.classList.toggle("playing", playing);
  reelLeft.classList.toggle("spinning", playing);
  reelRight.classList.toggle("spinning", playing);
  playButton.textContent = playing ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
}

function onYouTubeIframeAPIReady() {
  if (!pendingVideoId) return;
  createPlayer(pendingVideoId);
}
window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;

function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  return new Promise(resolve => {
    window.__ytReady = resolve;
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (old) old();
      resolve();
    };
    if (!document.querySelector('script[data-youtube-api]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.dataset.youtubeApi = "true";
      document.head.appendChild(tag);
    }
  });
}

function createPlayer(videoId) {
  pendingVideoId = videoId;
  if (!window.YT || !window.YT.Player) return;
  if (player) {
    player.loadVideoById(videoId);
    return;
  }
  player = new YT.Player(playerFrame, {
    height: "1", width: "1", videoId,
    playerVars: { autoplay: 0, controls: 0, playsinline: 1, rel: 0 },
    events: {
      onReady: () => { playerReady = true; setStatus("READY WHEN YOU ARE"); },
      onStateChange: event => {
        if (event.data === YT.PlayerState.PLAYING) { isPlaying = true; setStatus("NOW PLAYING", true); }
        if (event.data === YT.PlayerState.PAUSED) { isPlaying = false; setStatus("PAUSED"); }
        if (event.data === YT.PlayerState.ENDED) { isPlaying = false; setStatus("END OF SIDE A"); }
      },
      onError: () => { isPlaying = false; setStatus("VIDEO CAN'T BE EMBEDDED"); }
    }
  });
}

async function ensurePlayer() {
  const input = document.getElementById("youtubeUrl");
  const videoId = extractYouTubeId(input.value.trim());
  if (!videoId) {
    setStatus("ADD A VALID YOUTUBE VIDEO LINK");
    return false;
  }
  if (!player || pendingVideoId !== videoId) {
    pendingVideoId = videoId;
    await loadYouTubeAPI();
    createPlayer(videoId);
  }
  return true;
}

playButton.addEventListener("click", async () => {
  if (player && playerReady && isPlaying) { player.pauseVideo(); return; }
  const ok = await ensurePlayer();
  if (!ok) return;
  if (playerReady) player.playVideo();
  else setStatus("LOADING TAPE…");
});
document.getElementById("stopButton").addEventListener("click", () => {
  if (player && playerReady) player.stopVideo();
  isPlaying = false; setStatus("STOPPED");
});
document.getElementById("restartButton").addEventListener("click", () => {
  if (player && playerReady) player.seekTo(0, true);
  setStatus("BACK TO THE BEGINNING");
});
document.getElementById("flipButton").addEventListener("click", () => flipper.classList.add("flipped"));
document.getElementById("backFlipButton").addEventListener("click", () => flipper.classList.remove("flipped"));
document.getElementById("settingsButton").addEventListener("click", () => flipper.classList.add("flipped"));

const title = document.getElementById("tapeTitle");
const subtitle = document.getElementById("subtitle");
const titleInput = document.getElementById("titleInput");
const subtitleInput = document.getElementById("subtitleInput");

document.getElementById("saveButton").addEventListener("click", () => {
  const newTitle = titleInput.value.trim() || "Untitled mixtape";
  const newSubtitle = subtitleInput.value.trim();
  title.textContent = newTitle;
  subtitle.textContent = newSubtitle;
  titleInput.value = newTitle;
  try {
    localStorage.setItem("bb-cassette-title", newTitle);
    localStorage.setItem("bb-cassette-subtitle", newSubtitle);
    localStorage.setItem("bb-cassette-youtube", document.getElementById("youtubeUrl").value.trim());
  } catch (_) {}
  setStatus("CHANGES SAVED");
  flipper.classList.remove("flipped");
});

document.querySelectorAll(".swatch").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".swatch").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    document.body.classList.remove("tone-honey", "tone-cocoa");
    if (button.dataset.tone !== "cream") document.body.classList.add(`tone-${button.dataset.tone}`);
    try { localStorage.setItem("bb-cassette-tone", button.dataset.tone); } catch (_) {}
  });
});

try {
  const savedTitle = localStorage.getItem("bb-cassette-title");
  const savedSubtitle = localStorage.getItem("bb-cassette-subtitle");
  const savedUrl = localStorage.getItem("bb-cassette-youtube");
  const savedTone = localStorage.getItem("bb-cassette-tone");
  if (savedTitle) { title.textContent = savedTitle; titleInput.value = savedTitle; }
  if (savedSubtitle !== null) { subtitle.textContent = savedSubtitle; subtitleInput.value = savedSubtitle; }
  if (savedUrl) document.getElementById("youtubeUrl").value = savedUrl;
  if (savedTone && savedTone !== "cream") {
    document.body.classList.add(`tone-${savedTone}`);
    document.querySelector(`.swatch[data-tone="${savedTone}"]`)?.classList.add("active");
    document.querySelector('.swatch[data-tone="cream"]')?.classList.remove("active");
  }
} catch (_) {}
