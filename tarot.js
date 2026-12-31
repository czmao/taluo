const Tarot = (() => {
  const artworkPath = "assets/tarot/";
  const cards = Object.entries(TAROT_CARDS).map(([id, card]) => ({ id, ...card, ...TAROT_MEANINGS[id] }));
  const upperPileCount = 7;
  const lowerPileCount = 4;
  const pileCount = upperPileCount + lowerPileCount;

  let opened = false;

  function meaningDetails(card, direction, meaning) {
    return `<span>
      <span class="tarot-name">${card.name}</span>
      <span class="tarot-direction">${direction}</span>
      <span class="tarot-description">${meaning.text}</span>
    </span>`;
  }

  function open() {
    if (opened) return;
    opened = true;

    const table = document.getElementById("tarot-table");
    const upperPiles = document.getElementById("tarot-deck");
    const lowerPiles = document.getElementById("tarot-piles");
    const results = document.getElementById("tarot-results");
    const next = document.getElementById("tarot-next");
    const reset = document.getElementById("tarot-reset");
    const continueDraw = document.getElementById("tarot-continue");
    const openPreview = document.getElementById("tarot-open-preview");
    const preview = document.getElementById("tarot-preview");
    const previewTitle = document.getElementById("tarot-preview-title");
    const previewFronts = document.getElementById("tarot-preview-fronts");
    const previewBacks = document.getElementById("tarot-preview-backs");
    const spreadPanel = document.getElementById("tarot-spreads");
    const spreadOptions = document.getElementById("tarot-spread-options");
    const hint = document.getElementById("tarot-spread-hint");
    const reading = document.getElementById("tarot-reading");
    const drawn = [];
    let spreadIndex = 0;

    function showReading() {
      if (drawn.length < 3 || drawn.some(({ read }) => !read)) return;
      reading.textContent = TAROT_SPREADS[spreadIndex].summarize(drawn.map(({ meaning }) => meaning.theme));
      reading.hidden = false;
    }

    function selectSpread(index) {
      spreadIndex = index;
      const spread = TAROT_SPREADS[index];
      Array.from(spreadOptions.children).forEach((button, position) => {
        button.setAttribute("aria-pressed", String(position === index));
      });
      hint.textContent = spread.hint;
      drawn.forEach((result, position) => {
        result.position.textContent = spread.positions[position];
        result.position.hidden = false;
        result.updateLabel();
      });
      showReading();
    }

    TAROT_SPREADS.forEach(({ name }, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn-soft";
      button.textContent = name;
      button.addEventListener("click", () => selectSpread(index));
      spreadOptions.appendChild(button);
    });

    function reveal(card) {
      const reversed = Math.random() < 0.5;
      const direction = reversed ? "逆位" : "正位";
      const meaning = reversed ? card.reversed : card.upright;
      const entry = document.createElement("div");
      entry.innerHTML = `
        <p class="tarot-position" hidden></p>
        <button class="tarot-card${reversed ? " is-reversed" : ""}" type="button" aria-pressed="false">
          <span class="tarot-card-inner">
            <span class="tarot-face" aria-hidden="true">
              <img class="tarot-illustration" src="${artworkPath}${card.id}.webp" width="896" height="1344" alt="">
            </span>
            <span class="tarot-face tarot-meaning" aria-hidden="true">
              ${meaningDetails(card, direction, meaning)}
            </span>
          </span>
        </button>`;
      const button = entry.querySelector("button");
      const position = entry.firstElementChild;
      let flipped = false;
      const result = {
        card, reversed, direction, meaning, position, read: false,
        updateLabel() {
          const slot = position.textContent ? `${position.textContent}，` : "";
          const label = flipped
            ? `${slot}${card.name}，${direction}。${meaning.text} 翻回插画`
            : `${slot}${card.name}，${direction}。翻至牌义`;
          button.setAttribute("aria-label", label);
        },
      };
      button.addEventListener("click", () => {
        flipped = !flipped;
        if (flipped) result.read = true;
        button.setAttribute("aria-pressed", String(flipped));
        result.updateLabel();
        showReading();
      });
      result.updateLabel();
      drawn.push(result);
      results.appendChild(entry);
      return button;
    }

    function draw(card) {
      results.hidden = false;
      const revealed = reveal(card);
      reset.hidden = false;
      const count = drawn.length;
      table.hidden = count !== 2;
      continueDraw.hidden = count !== 1;
      openPreview.hidden = count === 2;
      next.hidden = count !== 2;

      if (count === 2) next.textContent = "再选一张";
      if (count === 3) {
        spreadPanel.hidden = false;
        selectSpread(0);
      }
      revealed.focus({ preventScroll: true });
    }

    function shuffle() {
      const shuffled = [...cards];
      for (let last = shuffled.length - 1; last > 0; last--) {
        const index = Math.floor(Math.random() * (last + 1));
        [shuffled[last], shuffled[index]] = [shuffled[index], shuffled[last]];
      }
      drawn.length = 0;
      results.replaceChildren();
      results.hidden = true;
      spreadPanel.hidden = true;
      reading.hidden = true;
      reading.textContent = "";
      next.hidden = true;
      continueDraw.hidden = true;
      openPreview.hidden = true;
      reset.hidden = true;
      table.hidden = false;

      const piles = Array.from({ length: pileCount }, () => []);
      shuffled.forEach((card, index) => {
        const pileIndex = index < pileCount ? index : Math.floor(Math.random() * pileCount);
        piles[pileIndex].push(card);
      });

      const covers = piles.map((remaining, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", `从第 ${index + 1} 堆随机抽一张`);
        const cover = document.createElement("span");
        cover.className = "tarot-cover";
        button.appendChild(cover);
        button.disabled = remaining.length === 0;
        button.addEventListener("click", () => {
          const position = Math.floor(Math.random() * remaining.length);
          const [card] = remaining.splice(position, 1);
          button.disabled = remaining.length === 0;
          draw(card);
        });
        return button;
      });
      upperPiles.replaceChildren(...covers.slice(0, upperPileCount));
      lowerPiles.replaceChildren(...covers.slice(upperPileCount));
    }

    continueDraw.addEventListener("click", () => {
      continueDraw.hidden = true;
      openPreview.hidden = true;
      next.textContent = "再选两张";
      next.hidden = false;
      table.hidden = false;
      table.querySelector("button:not(:disabled)").focus();
    });
    openPreview.addEventListener("click", () => {
      const spread = drawn.length === 3 ? TAROT_SPREADS[spreadIndex] : null;
      previewTitle.textContent = spread?.name ?? "此刻的提示";
      preview.classList.toggle("is-single", drawn.length === 1);
      previewFronts.innerHTML = drawn.map(({ card, reversed, direction }, index) => `
        <figure class="tarot-preview-front${reversed ? " is-reversed" : ""}">
          ${spread ? `<figcaption class="tarot-position">${spread.positions[index]}</figcaption>` : ""}
          <div class="tarot-preview-card">
            <img class="tarot-illustration" src="${artworkPath}${card.id}.webp" width="896" height="1344" alt="${card.name}，${direction}">
          </div>
        </figure>`).join("");
      previewBacks.innerHTML = drawn.map(({ card, direction, meaning }) => `
        <div class="tarot-preview-card tarot-meaning">${meaningDetails(card, direction, meaning)}</div>`).join("");
      preview.showModal();
    });
    preview.addEventListener("click", () => preview.close());
    reset.addEventListener("click", () => {
      shuffle();
      table.querySelector("button:not(:disabled)").focus();
    });
    shuffle();
  }

  return { open };
})();
