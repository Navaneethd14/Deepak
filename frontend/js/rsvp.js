function setupRsvp(config) {
  const form = document.getElementById("rsvpForm");
  const status = document.getElementById("rsvpStatus");
  if (!form || !status) return;

  const blessingsWall = document.getElementById("blessingsWall");
  const googleSheetsEndpoint = (config.googleSheetsEndpoint || "").trim();
  const likedStorageKey = "deepak-yasa-liked-wishes";
  let wishesRequestId = 0;
  const loadLikedIds = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(likedStorageKey) || "[]");
      return new Set(Array.isArray(saved) ? saved.map(String) : []);
    } catch {
      return new Set();
    }
  };
  const likedIds = loadLikedIds();
  const saveLikedIds = () => {
    try {
      localStorage.setItem(likedStorageKey, JSON.stringify([...likedIds]));
    } catch {
      return false;
    }
    return true;
  };

  const loadSheetWishes = () => new Promise((resolve, reject) => {
    let endpoint;
    try {
      endpoint = new URL(googleSheetsEndpoint);
    } catch {
      reject(new Error("The shared RSVP endpoint is not a valid URL"));
      return;
    }

    const callbackName = `__weddingWishes_${Date.now()}_${++wishesRequestId}`;
    const script = document.createElement("script");
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out while loading shared wishes"));
    }, 10000);

    const cleanup = () => {
      window.clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    };

    window[callbackName] = (wishes) => {
      cleanup();
      if (!Array.isArray(wishes)) {
        reject(new Error("The shared wishes response was invalid"));
        return;
      }
      resolve(wishes);
    };

    endpoint.searchParams.set("action", "wishes");
    endpoint.searchParams.set("callback", callbackName);
    script.src = endpoint.toString();
    script.onerror = () => {
      cleanup();
      reject(new Error("Unable to load shared wishes"));
    };
    script.onload = () => {
      if (window[callbackName]) {
        cleanup();
        reject(new Error("The shared wishes endpoint did not return data"));
      }
    };
    document.head.append(script);
  });

  const loadWishes = async () => {
    if (googleSheetsEndpoint) return loadSheetWishes();

    const response = await fetch(`${config.apiBaseUrl}/api/v1/rsvp/wishes`);
    if (!response.ok) throw new Error("Unable to load wedding wishes");
    return response.json();
  };

  const sendToGoogleSheet = async (payload) => {
    const endpoint = new URL(googleSheetsEndpoint);
    const body = JSON.stringify(payload);
    const send = () => fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });

    try {
      await send();
    } catch (error) {
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      await send();
    }
  };

  const loadBlessings = async () => {
    const wishes = await loadWishes();

    blessingsWall.replaceChildren();
    if (wishes.length === 0) {
      const empty = document.createElement("p");
      empty.className = "blessings-empty";
      empty.textContent = "Be the first to leave Deepak and Yasa a wish.";
      blessingsWall.append(empty);
      return;
    }

    wishes.forEach(({ id, guest_name, wishes: message }) => {
      const card = document.createElement("article");
      card.className = "blessing-card";
      const quote = document.createElement("p");
      quote.textContent = message;
      const footer = document.createElement("div");
      footer.className = "blessing-card-footer";
      const name = document.createElement("span");
      name.className = "blessing-author";
      name.textContent = guest_name;

      const likeButton = document.createElement("button");
      likeButton.className = "blessing-like";
      likeButton.type = "button";
      likeButton.setAttribute("aria-label", `Like ${guest_name}'s wish`);

      const liked = likedIds.has(String(id));
      const heart = document.createElement("span");
      heart.setAttribute("aria-hidden", "true");
      heart.textContent = liked ? "♥" : "♡";
      const count = document.createElement("span");
      count.className = "blessing-like-count";
      count.textContent = liked ? "1" : "0";
      likeButton.setAttribute("aria-pressed", String(liked));
      likeButton.append(heart, count);

      likeButton.addEventListener("click", () => {
        const key = String(id);
        if (likedIds.has(key)) likedIds.delete(key);
        else likedIds.add(key);
        const isLiked = likedIds.has(key);
        heart.textContent = isLiked ? "♥" : "♡";
        count.textContent = isLiked ? "1" : "0";
        likeButton.setAttribute("aria-pressed", String(isLiked));

        if (!saveLikedIds()) {
          likeButton.title = "Like saved for this page only; browser storage is unavailable.";
        }
      });

      footer.append(name, likeButton);
      card.append(quote, footer);
      blessingsWall.append(card);
    });
  };

  loadBlessings().catch((error) => {
    console.error("Unable to load wedding wishes:", error);
    blessingsWall.textContent = googleSheetsEndpoint
      ? "Shared wishes are temporarily unavailable. Please try again later."
      : "Wishes will appear here when the invitation server is available.";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const id = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const payload = {
      guest_name: form.elements.namedItem("guest_name").value.trim(),
      attendance: form.elements.namedItem("attendance").value,
      wishes: form.elements.namedItem("wishes").value.trim() || null,
    };

    button.disabled = true;
    status.textContent = "Sending...";

    try {
      let savedRsvp;
      if (googleSheetsEndpoint) {
        await sendToGoogleSheet({
          id,
          name: payload.guest_name,
          attendance: payload.attendance,
          blessing: payload.wishes,
        });
        savedRsvp = { id };
      } else {
        const response = await fetch(`${config.apiBaseUrl}/api/v1/rsvp/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => null);
          throw new Error(error?.detail || "Unable to send RSVP");
        }

        savedRsvp = await response.json();
      }

      if (payload.wishes && savedRsvp.id) {
        likedIds.add(String(savedRsvp.id));
        saveLikedIds();
      }

      status.textContent = "Thank you. Your RSVP has been received.";
      form.reset();
      loadBlessings().catch(() => {
        status.textContent = "RSVP received, but the wishes wall could not refresh.";
      });
    } catch (error) {
      status.textContent = error.message || "Unable to send RSVP";
    } finally {
      button.disabled = false;
    }
  });
}
