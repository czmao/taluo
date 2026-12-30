const Tarot = (() => {
  const artworkPath = "assets/tarot/";
  const cards = TAROT_PLAYABLE_IDS.map(id => ({ id, ...TAROT_CARDS[id], ...TAROT_MEANINGS[id] }));
  const upperPileCount = 7;
  const lowerPileCount = 4;
  const pileCount = upperPileCount + lowerPileCount;

  let opened = false;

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
    const download = document.getElementById("tarot-download");
    const exportStatus = document.getElementById("tarot-export-status");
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
              <span>
                <span class="tarot-name">${card.name}</span>
                <span class="tarot-direction">${direction}</span>
                <span class="tarot-description">${meaning.text}</span>
              </span>
            </span>
          </span>
        </button>`;
      const button = entry.querySelector("button");
      const position = entry.firstElementChild;
      let flipped = false;
      const result = {
        card, reversed, meaning, position, read: false,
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
      download.hidden = count === 2;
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
      download.hidden = true;
      exportStatus.hidden = true;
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
        button.innerHTML = '<span class="tarot-cover"><span class="tarot-cover-half"></span><span class="tarot-cover-half"></span></span>';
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
      download.hidden = true;
      exportStatus.hidden = true;
      next.textContent = "再选两张";
      next.hidden = false;
      table.hidden = false;
      table.querySelector("button:not(:disabled)").focus();
    });
    download.addEventListener("click", async () => {
      const spread = drawn.length === 3 ? TAROT_SPREADS[spreadIndex] : null;
      const snapshot = {
        title: spread?.title ?? "单张牌阵",
        summary: spread?.summarize(drawn.map(({ meaning }) => meaning.theme)),
        cards: drawn.map(({ card, reversed, meaning }, index) => ({
          name: card.name,
          image: `${artworkPath}${card.id}.webp`,
          reversed,
          meaning,
          position: spread?.positions[index] ?? "此刻的提示",
        })),
      };
      download.disabled = true;
      exportStatus.hidden = true;
      try {
        await TarotWallpaper.download(snapshot);
      } catch (error) {
        console.error(error);
        exportStatus.textContent = "壁纸未能生成，请再试一次。";
        exportStatus.hidden = false;
      } finally {
        download.disabled = false;
      }
    });
    reset.addEventListener("click", () => {
      shuffle();
      table.querySelector("button:not(:disabled)").focus();
    });
    shuffle();
  }

  return { open };
})();
