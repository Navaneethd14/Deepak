function setupScratch() {
  const canvas = document.getElementById("scratchCanvas");
  const section = document.getElementById("revealSection");
  const card = document.getElementById("photoReveal");
  if (!canvas || !section || !card) return;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  const scratchedCells = new Set();
  let scratching = false;
  let done = false;
  let lastPoint = null;

  const paintCover = () => {
    const rect = card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gradient = context.createLinearGradient(0, 0, rect.width, rect.height);
    gradient.addColorStop(0, "#9a7118");
    gradient.addColorStop(.22, "#f7e7ae");
    gradient.addColorStop(.48, "#c29a43");
    gradient.addColorStop(.72, "#fff2c7");
    gradient.addColorStop(1, "#9a7118");
    context.globalCompositeOperation = "source-over";
    context.fillStyle = gradient;
    context.fillRect(0, 0, rect.width, rect.height);

    context.globalAlpha = .16;
    context.fillStyle = "#fff";
    for (let x = -rect.height; x < rect.width + rect.height; x += 18) {
      context.save();
      context.translate(x, 0);
      context.rotate(-.55);
      context.fillRect(0, -rect.height, 5, rect.height * 3);
      context.restore();
    }
    context.globalAlpha = 1;

    scratchedCells.clear();
    done = false;
    section.classList.remove("reveal-done");
    document.getElementById("progressPercentage").textContent = "0%";
    document.getElementById("progressBar").style.width = "0%";
  };

  const reveal = (instant = false) => {
    if (done) return;
    done = true;
    if (instant) context.clearRect(0, 0, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));
    section.classList.add("reveal-done");
    document.getElementById("progressPercentage").textContent = "100%";
    document.getElementById("progressBar").style.width = "100%";
  };

  const scratchLine = (from, to) => {
    const rect = card.getBoundingClientRect();
    const radius = Math.max(20, rect.width * .052);

    context.globalCompositeOperation = "destination-out";
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "rgba(0,0,0,1)";
    context.lineWidth = radius * 2;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();

    const cellSize = radius;
    const columns = Math.ceil(rect.width / cellSize);
    const rows = Math.ceil(rect.height / cellSize);
    const total = columns * rows;
    const startX = Math.floor(Math.min(from.x, to.x) / cellSize);
    const endX = Math.floor(Math.max(from.x, to.x) / cellSize);
    const startY = Math.floor(Math.min(from.y, to.y) / cellSize);
    const endY = Math.floor(Math.max(from.y, to.y) / cellSize);

    for (let y = Math.max(0, startY - 1); y <= Math.min(rows - 1, endY + 1); y++) {
      for (let x = Math.max(0, startX - 1); x <= Math.min(columns - 1, endX + 1); x++) {
        const cx = x * cellSize + cellSize / 2;
        const cy = y * cellSize + cellSize / 2;
        const nearestX = Math.max(from.x, Math.min(to.x, cx));
        const nearestY = Math.max(from.y, Math.min(to.y, cy));
        if (Math.hypot(cx - nearestX, cy - nearestY) < radius) scratchedCells.add(`${x}:${y}`);
      }
    }

    const percentage = Math.min(100, Math.round((scratchedCells.size / total) * 100));
    document.getElementById("progressPercentage").textContent = `${percentage}%`;
    document.getElementById("progressBar").style.width = `${percentage}%`;
    if (percentage >= 82) reveal(false);
  };

  const getPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  canvas.addEventListener("pointerdown", (event) => {
    if (done) return;
    scratching = true;
    canvas.setPointerCapture(event.pointerId);
    lastPoint = getPoint(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!scratching || done) return;
    event.preventDefault();
    const point = getPoint(event);
    scratchLine(lastPoint || point, point);
    lastPoint = point;
  });
  const stopScratch = () => { scratching = false; lastPoint = null; };
  canvas.addEventListener("pointerup", stopScratch);
  canvas.addEventListener("pointercancel", stopScratch);

  document.getElementById("quickRevealBtn").addEventListener("click", () => reveal(true));
  document.getElementById("continueToInvitationBtn").addEventListener("click", () => {
    section.classList.remove("active");
    section.setAttribute("aria-hidden", "true");
  });
  document.getElementById("skipRevealBtn").addEventListener("click", () => {
    section.classList.remove("active");
    section.setAttribute("aria-hidden", "true");
  });

  const resetWhenActive = () => {
    if (section.classList.contains("active")) paintCover();
  };
  let wasActive = section.classList.contains("active");
  new MutationObserver(() => {
    const isActive = section.classList.contains("active");
    if (isActive && !wasActive) window.requestAnimationFrame(paintCover);
    wasActive = isActive;
  }).observe(section, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", resetWhenActive);
  window.requestAnimationFrame(resetWhenActive);
}
