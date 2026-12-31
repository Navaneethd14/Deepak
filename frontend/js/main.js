const config = window.WEDDING_CONFIG;

document.getElementById("letterDate").textContent = config.dateLabel;
document.getElementById("cardVenue").textContent = config.venue;
document.getElementById("cardCity").textContent = config.location;
document.getElementById("venueName").textContent = config.venue;
document.getElementById("venueAddress").textContent = config.location;
document.getElementById("receptionDate").textContent = config.receptionDate;
document.getElementById("muhurthamDate").textContent = config.muhurthamDate;
document.getElementById("muhurthamTime").textContent = config.muhurthamTime;

if (config.mapUrl) {
  const locationButton = document.getElementById("locationButton");
  locationButton.hidden = false;
  locationButton.addEventListener("click", () => window.open(config.mapUrl, "_blank", "noopener"));
}

document.getElementById("copyAddressButton").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(`${config.venue}\n${config.location}`);
    const button = document.getElementById("copyAddressButton");
    button.textContent = "Address Copied";
  } catch {
    document.getElementById("copyAddressButton").textContent = "Copy unavailable";
  }
});

document.getElementById("shareInviteBtn").addEventListener("click", () => {
  const text = `You are invited to the wedding of ${config.groomName} and ${config.brideName}!`;
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${location.href}`)}`, "_blank", "noopener");
});

const calendarStartDate = new Date(config.weddingDate);
const hasCalendarDate = Number.isFinite(calendarStartDate.getTime());
const calendarDurationMinutes = Number.isFinite(config.calendarDurationMinutes)
  ? Math.max(1, config.calendarDurationMinutes)
  : 60;
const calendarButtons = [
  document.getElementById("addGoogleCalendarBtn"),
  document.getElementById("downloadIcalBtn"),
];
calendarButtons.forEach((button) => {
  button.disabled = !hasCalendarDate;
  if (!hasCalendarDate) button.title = "Add the wedding date in config.js to enable this action";
});

const formatCalendarDate = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

document.getElementById("addGoogleCalendarBtn").addEventListener("click", () => {
  if (!hasCalendarDate) return;
  const start = formatCalendarDate(calendarStartDate);
  const end = formatCalendarDate(new Date(calendarStartDate.getTime() + calendarDurationMinutes * 60000));
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", `${config.groomName} & ${config.brideName} Wedding`);
  url.searchParams.set("dates", `${start}/${end}`);
  url.searchParams.set("location", `${config.venue}, ${config.location}`);
  window.open(url, "_blank", "noopener");
});

document.getElementById("downloadIcalBtn").addEventListener("click", () => {
  if (!hasCalendarDate) return;
  const endDate = new Date(calendarStartDate.getTime() + calendarDurationMinutes * 60000);
  const escapeIcalText = (value) => String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@deepak-yasa-invitation`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Deepak and Yasa//Wedding Invitation//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatCalendarDate(new Date())}`,
    `DTSTART:${formatCalendarDate(calendarStartDate)}`,
    `DTEND:${formatCalendarDate(endDate)}`,
    `SUMMARY:${escapeIcalText(`${config.groomName} & ${config.brideName} Wedding`)}`,
    `LOCATION:${escapeIcalText(`${config.venue}, ${config.location}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "deepak-and-yasa-wedding.ics";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("backToTop").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

const sectionLinks = [...document.querySelectorAll(".floating-nav a")];
const sectionObserver = new IntersectionObserver((entries) => {
  const visible = entries
    .filter((entry) => entry.isIntersecting)
    .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
  if (!visible) return;

  sectionLinks.forEach((link) => {
    const active = link.hash === `#${visible.target.id}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}, { rootMargin: "-30% 0px -55% 0px", threshold: [0, .2, .5] });
sectionLinks.forEach((link) => {
  const section = document.querySelector(link.hash);
  if (section) sectionObserver.observe(section);
});

startCountdown(config);
setupRsvp(config);
setupScratch();

const opening = document.getElementById("openingScreen");
const reveal = document.getElementById("revealSection");
document.body.classList.add("opening-lock");

const openInvitation = () => {
  playAmbientMusic();
  opening.classList.add("opening");
  window.setTimeout(() => {
    opening.classList.add("hidden");
    reveal.classList.add("active");
    reveal.setAttribute("aria-hidden", "false");
    document.body.classList.remove("opening-lock");
  }, 1700);
};

document.getElementById("openInvitation").addEventListener("click", openInvitation);
document.getElementById("envelopeWrapper").addEventListener("click", openInvitation);
document.getElementById("skipEnvelopeBtn").addEventListener("click", () => {
  playAmbientMusic();
  opening.classList.add("hidden");
  reveal.classList.add("active");
  reveal.setAttribute("aria-hidden", "false");
  document.body.classList.remove("opening-lock");
});

const ambientCanvas = document.getElementById("ambientCanvas");
const ambientContext = ambientCanvas.getContext("2d");
let particles = [];

const resizeAmbient = () => {
  ambientCanvas.width = window.innerWidth;
  ambientCanvas.height = window.innerHeight;
  particles = Array.from({ length: window.innerWidth < 700 ? 24 : 55 }, () => ({
    x: Math.random() * ambientCanvas.width,
    y: Math.random() * ambientCanvas.height,
    r: Math.random() * 1.4 + .3,
    s: Math.random() * .18 + .04,
  }));
};
resizeAmbient();
window.addEventListener("resize", resizeAmbient);

const drawAmbient = () => {
  ambientContext.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
  ambientContext.fillStyle = "rgba(232,198,124,.45)";
  particles.forEach((particle) => {
    particle.y -= particle.s;
    if (particle.y < -4) particle.y = ambientCanvas.height + 4;
    ambientContext.beginPath();
    ambientContext.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ambientContext.fill();
  });
  requestAnimationFrame(drawAmbient);
};
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) drawAmbient();

const musicToggle = document.getElementById("musicToggle");
const musicStatusText = document.getElementById("musicStatusText");
const backgroundMusic = document.getElementById("backgroundMusic");
const musicSource = String(config.musicSource || "").trim();
let musicContext = null;
let musicGain = null;
let musicTimer = null;
let musicPlaying = false;
let musicReverb = null;
let musicChordTimer = null;

if (musicSource) {
  backgroundMusic.src = musicSource;
  backgroundMusic.volume = .65;
}

const setMusicUI = (playing) => {
  musicToggle.classList.toggle("paused", !playing);
  musicToggle.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  musicToggle.setAttribute("aria-pressed", String(playing));
  musicStatusText.textContent = playing ? "Music Playing" : "Music Paused";
};

const stopAmbientMusic = () => {
  if (musicTimer) window.clearInterval(musicTimer);
  if (musicChordTimer) window.clearInterval(musicChordTimer);
  musicTimer = null;
  musicChordTimer = null;
  if (musicSource) backgroundMusic.pause();
  if (musicGain && musicContext) musicGain.gain.setTargetAtTime(0.0001, musicContext.currentTime, .2);
  musicPlaying = false;
  setMusicUI(false);
};

const playAmbientMusic = async () => {
  if (musicPlaying) return true;

  try {
    if (musicSource) {
      await backgroundMusic.play();
    } else {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error("Audio playback is not supported in this browser");

      musicContext ||= new AudioContext();
      await musicContext.resume();
      musicGain ||= musicContext.createGain();
      musicGain.gain.cancelScheduledValues(musicContext.currentTime);
      musicGain.gain.setValueAtTime(.0001, musicContext.currentTime);
      musicGain.gain.exponentialRampToValueAtTime(.16, musicContext.currentTime + 1.8);
      musicGain.disconnect();
      musicGain.connect(musicContext.destination);

      if (!musicReverb) {
        musicReverb = musicContext.createConvolver();
        const length = musicContext.sampleRate * 2.2;
        const impulse = musicContext.createBuffer(2, length, musicContext.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const data = impulse.getChannelData(channel);
          for (let index = 0; index < length; index++) {
            data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, 2.8);
          }
        }
        musicReverb.buffer = impulse;
        musicGain.connect(musicReverb);
        const wetGain = musicContext.createGain();
        wetGain.gain.value = .28;
        musicReverb.connect(wetGain);
        wetGain.connect(musicContext.destination);
      }

      const melodies = [
        [392, 493.88, 523.25, 659.25, 587.33, 523.25, 493.88, 392],
        [349.23, 392, 440, 587.33, 523.25, 440, 392, 349.23],
      ];
      const chords = [
        [261.63, 329.63, 392],
        [349.23, 440, 523.25],
        [220, 261.63, 329.63],
        [293.66, 369.99, 440],
      ];
      let melodySet = 0;
      let index = 0;
      const pluck = () => {
        const now = musicContext.currentTime;
        const oscillator = musicContext.createOscillator();
        const envelope = musicContext.createGain();
        const filter = musicContext.createBiquadFilter();
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(melodies[melodySet][index % 8], now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(720, now + 2);
        envelope.gain.setValueAtTime(.0001, now);
        envelope.gain.exponentialRampToValueAtTime(.32, now + .12);
        envelope.gain.exponentialRampToValueAtTime(.0001, now + 3.2);
        oscillator.connect(filter);
        filter.connect(envelope);
        envelope.connect(musicGain);
        oscillator.start(now);
        oscillator.stop(now + 3.3);
        index++;
        if (index % 16 === 0) melodySet = (melodySet + 1) % melodies.length;
      };

      const playChord = () => {
        const now = musicContext.currentTime;
        const chord = chords[Math.floor((index / 8) % chords.length)];
        chord.forEach((frequency, noteIndex) => {
          const oscillator = musicContext.createOscillator();
          const envelope = musicContext.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency / 2;
          oscillator.detune.value = noteIndex === 0 ? -4 : noteIndex === 2 ? 4 : 0;
          envelope.gain.setValueAtTime(.0001, now);
          envelope.gain.exponentialRampToValueAtTime(.09, now + 1.2);
          envelope.gain.exponentialRampToValueAtTime(.0001, now + 7);
          oscillator.connect(envelope);
          envelope.connect(musicGain);
          oscillator.start(now);
          oscillator.stop(now + 7.2);
        });
      };

      pluck();
      playChord();
      musicTimer = window.setInterval(pluck, 1500);
      musicChordTimer = window.setInterval(playChord, 8000);
    }

    musicPlaying = true;
    setMusicUI(true);
    return true;
  } catch (error) {
    musicPlaying = false;
    setMusicUI(false);
    musicStatusText.textContent = "Music Unavailable";
    console.error("Unable to play invitation music:", error);
    return false;
  }
};

musicToggle.addEventListener("click", () => {
  if (musicPlaying) stopAmbientMusic();
  else playAmbientMusic();
});
