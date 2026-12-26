/* 首页音乐播放器与轻量交互 */
(function () {
  "use strict";

  const musicList = [
    { audio: "audio/失落花园_ - 辞旧梦.mp3", cover: "cover/失落花园_ - 辞旧梦.jpg" },
    { audio: "audio/7AND5 - Driftwood.mp3", cover: "cover/7AND5 - Driftwood.jpg" },
    { audio: "audio/Jannik - Red Brick Fireplace (红砖壁炉).mp3", cover: "cover/Jannik - Red Brick Fireplace (红砖壁炉).jpg" },
    { audio: "audio/Phildel - The Kiss.mp3", cover: "cover/Phildel - The Kiss.jpg" },
    { audio: "audio/WavebeatsMusic - Inspiration.mp3", cover: "cover/WavebeatsMusic - Inspiration.jpg" }
  ];

  const audio = document.getElementById("myaudio");
  const coverBox = document.querySelector(".custom-album-cover");
  const songNameEl = document.getElementById("customSongName");
  const singerNameEl = document.getElementById("customSingerName");
  const progressFill = document.getElementById("customProgressFill");
  const timeCurrentEl = document.getElementById("customTimeCurrent");
  const timeTotalEl = document.getElementById("customTimeTotal");
  const audioWrap = document.querySelector(".custom-audio-wrapper");
  const nextBtn = document.getElementById("customNextBtn");
  const progressContainer = document.querySelector(".custom-progress-container");
  const playBtnBox = document.querySelector(".custom-btn-play");

  let currentIndex = 0;
  let isDragging = false;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function parseFileName(fileUrl) {
    const fileName = decodeURIComponent(fileUrl.split("/").pop()).replace(/\.mp3$/i, "");
    const parts = fileName.split(" - ");
    return parts.length >= 2
      ? { singer: parts[0].trim(), song: parts.slice(1).join(" ").trim() }
      : { singer: "Unknown", song: fileName };
  }

  function getImageMainColor(img, callback) {
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }
      callback(`rgb(${Math.round(r / count)},${Math.round(g / count)},${Math.round(b / count)})`);
    } catch {
      callback("");
    }
  }

  function calcScrollDistance(el) {
    return el.scrollWidth > el.parentElement.clientWidth
      ? -(el.scrollWidth - el.parentElement.clientWidth + 60)
      : 0;
  }

  function updateTextScroll() {
    if (!songNameEl) return;
    songNameEl.classList.remove("scroll");
    songNameEl.style.animation = "";
    songNameEl.getBoundingClientRect();

    const distance = calcScrollDistance(songNameEl);
    if (!distance) return;

    songNameEl.style.setProperty("--scroll-distance", `${distance}px`);
    songNameEl.style.animationDuration = `${Math.max(10, songNameEl.textContent.length * 0.25)}s`;
    requestAnimationFrame(() => songNameEl.classList.add("scroll"));
  }

  function loadTrackInfo(index) {
    if (index < 0 || index >= musicList.length) return;
    currentIndex = index;
    const item = musicList[index];
    const { singer, song } = parseFileName(item.audio);

    if (songNameEl) {
      songNameEl.classList.remove("scroll");
      void songNameEl.offsetWidth;
      songNameEl.textContent = song;
    }
    if (singerNameEl) singerNameEl.textContent = singer;
    if (timeCurrentEl) timeCurrentEl.textContent = "00:00";
    if (timeTotalEl) timeTotalEl.textContent = "00:00";

    const img = new Image();
    img.alt = song;
    img.src = item.cover;
    img.onload = () => {
      if (coverBox) {
        coverBox.replaceChildren(img);
        getImageMainColor(img, color => {
          if (!color) return;
          document.documentElement.style.setProperty("--main-color", color);
          audioWrap?.style.setProperty("--main-color", color);
        });
      }
    };

    requestAnimationFrame(updateTextScroll);
  }

  function ensureAudioSrc() {
    if (!audio || audio.dataset.index === String(currentIndex)) return;
    audio.src = musicList[currentIndex].audio;
    audio.dataset.index = String(currentIndex);
    audio.load();
  }

  function playCurrent() {
    ensureAudioSrc();
    audio?.play().catch(() => {});
  }

  function togglePlay() {
    if (!audio) return;
    if (audio.paused) playCurrent();
    else audio.pause();
  }
  window.togglePlay = togglePlay;

  function updateProgress() {
    if (!audio?.duration || isDragging) return;
    const percent = (audio.currentTime / audio.duration) * 100;
    if (progressFill) progressFill.style.width = `${percent}%`;
    if (timeCurrentEl) timeCurrentEl.textContent = formatTime(audio.currentTime);
  }

  function seekByEvent(event) {
    if (!audio?.duration || !progressContainer) return;
    const rect = progressContainer.getBoundingClientRect();
    const percent = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = percent * audio.duration;
    if (progressFill) progressFill.style.width = `${percent * 100}%`;
  }

  if (audio) {
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", () => {
      if (timeTotalEl) timeTotalEl.textContent = formatTime(audio.duration);
    });
    audio.addEventListener("ended", () => nextBtn?.click());
    audio.addEventListener("play", () => playBtnBox?.classList.add("is-playing"));
    audio.addEventListener("pause", () => playBtnBox?.classList.remove("is-playing"));
  }

  nextBtn?.addEventListener("click", event => {
    event.stopPropagation();
    loadTrackInfo((currentIndex + 1) % musicList.length);
    playCurrent();
  });

  if (progressContainer) {
    progressContainer.addEventListener("mousedown", event => {
      isDragging = true;
      seekByEvent(event);
    });
    document.addEventListener("mousemove", event => isDragging && seekByEvent(event));
    document.addEventListener("mouseup", () => { isDragging = false; });
  }

  window.addEventListener("resize", updateTextScroll);
  loadTrackInfo(0);

  const topBtn = document.querySelector(".top-btn");
  window.addEventListener("scroll", () => {
    topBtn?.classList.toggle("show", window.scrollY > 100);
    audioWrap?.classList.toggle("avoid-top", window.scrollY > 100);
  });

  window.addEventListener("load", () => {
    setTimeout(() => {
      document.getElementById("intro")?.classList.add("intro-hide");
      document.getElementById("app")?.classList.add("show");
    }, 4000);
  });

  const ball1 = document.querySelector(".ball-1");
  const ball2 = document.querySelector(".ball-2");
  const glow = document.querySelector(".cursor-glow");
  window.addEventListener("mousemove", event => {
    const x = event.clientX / window.innerWidth;
    const y = event.clientY / window.innerHeight;
    if (ball1) ball1.style.transform = `translate(${x * 100}px,${y * 100}px)`;
    if (ball2) ball2.style.transform = `translate(${-x * 80}px,${-y * 80}px)`;
    if (glow) {
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
    }
  });
})();
