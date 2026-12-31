function startCountdown(config) {
  const target = Date.parse(config.countdownDate || config.weddingDate);
  const countdownIds = ["cdDays", "cdHours", "cdMinutes", "cdSeconds"];
  if (!Number.isFinite(target)) {
    document.querySelector(".countdown-header").textContent = "EVENT DATE TO BE ANNOUNCED";
    countdownIds.forEach((id) => {
      document.getElementById(id).textContent = "--";
    });
    return;
  }

  const update = () => {
    const distance = Math.max(0, target - Date.now());
    const day = 86400000, hour = 3600000, minute = 60000;
    const values = [
      [countdownIds[0], Math.floor(distance / day)],
      [countdownIds[1], Math.floor((distance % day) / hour)],
      [countdownIds[2], Math.floor((distance % hour) / minute)],
      [countdownIds[3], Math.floor((distance % minute) / 1000)],
    ];
    values.forEach(([id, value]) => {
      document.getElementById(id).textContent = String(value).padStart(2, "0");
    });
  };

  update();
  window.setInterval(update, 1000);
}
