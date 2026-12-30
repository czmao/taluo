const TarotWallpaper = (() => {
  const width = 1080;
  const height = 1920;
  const ink = "#432e20";
  const muted = "#765135";
  const gold = "#ba884a";
  const serif = '"Noto Serif SC", "Songti SC", SimSun, serif';

  function font(ctx, size, weight = 400) {
    ctx.font = `${weight} ${size}px ${serif}`;
  }

  function rounded(ctx, x, y, w, h, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function text(ctx, value, x, y, { size, color = ink, weight = 400, align = "left", maxWidth = width }) {
    font(ctx, size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, maxWidth);
  }

  function paragraph(ctx, value, x, y, maxWidth, size, maxLines, align = "left") {
    font(ctx, size);
    const lines = [];
    let line = "";
    for (const char of value) {
      if (line && ctx.measureText(line + char).width > maxWidth && !"，。；、！？）》」".includes(char)) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
    if (line) lines.push(line);
    const visible = lines.slice(0, maxLines);
    if (lines.length > maxLines) visible[maxLines - 1] = `${visible[maxLines - 1].slice(0, -1)}…`;
    visible.forEach((item, index) => {
      text(ctx, item, x, y + index * size * 1.55, { size, maxWidth, align });
    });
  }

  function loadImage(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    });
  }

  function paintBackground(ctx, background) {
    const paper = ctx.createLinearGradient(0, 0, width, height);
    paper.addColorStop(0, "#fff4d8");
    paper.addColorStop(1, "#edc991");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    if (background) {
      ctx.globalAlpha = 0.72;
      ctx.drawImage(background, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    for (const inset of [40, 54]) {
      rounded(ctx, inset, inset, width - inset * 2, height - inset * 2, 34);
      ctx.stroke();
    }
  }

  function panel(ctx, x, y, w, h) {
    rounded(ctx, x, y, w, h, 24);
    ctx.fillStyle = "#fff9e8db";
    ctx.fill();
    ctx.strokeStyle = "#bd8a485e";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintCardImage(ctx, image, reversed, x, y, w) {
    const h = w * 1.5;
    ctx.save();
    rounded(ctx, x, y, w, h, Math.min(14, w / 8));
    ctx.clip();
    if (reversed) {
      ctx.translate(x + w, y + h);
      ctx.rotate(Math.PI);
      ctx.drawImage(image, 0, 0, w, h);
    } else {
      ctx.drawImage(image, x, y, w, h);
    }
    ctx.restore();
  }

  function singleCard(ctx, card, image) {
    const center = width / 2;
    panel(ctx, 130, 445, 820, 1190);
    text(ctx, card.position, center, 555, { size: 38, color: muted, align: "center" });
    if (image) paintCardImage(ctx, image, card.reversed, 366, 610, 348);
    const labelY = image ? 1240 : 870;
    text(ctx, card.name, center, labelY, { size: 70, weight: 700, align: "center" });
    text(ctx, card.reversed ? "逆位" : "正位", center, labelY + 75, { size: 38, color: muted, align: "center" });
    paragraph(ctx, card.meaning.text, center, labelY + 170, 610, 42, 3, "center");
  }

  function cardGrid(ctx, cards, images, bottom) {
    const count = cards.length;
    const columns = count <= 3 ? 1 : count <= 8 ? 2 : count <= 18 ? 3 : count <= 32 ? 4 : 5;
    const rows = Math.ceil(count / columns);
    const gap = rows > 7 ? 8 : 18;
    const cellWidth = (884 - gap * (columns - 1)) / columns;
    const cellHeight = (bottom - 412 - gap * (rows - 1)) / rows;

    cards.forEach((card, index) => {
      const x = 98 + (index % columns) * (cellWidth + gap);
      const y = 412 + Math.floor(index / columns) * (cellHeight + gap);
      panel(ctx, x, y, cellWidth, cellHeight);
      const margin = count <= 3 ? 28 : 14;
      const thumb = images[index] && cellHeight >= 137
        ? Math.min(count <= 3 ? 156 : 76, cellWidth * 0.26, (cellHeight - margin * 2) / 1.5)
        : 0;
      if (thumb) paintCardImage(ctx, images[index], card.reversed, x + margin, y + (cellHeight - thumb * 1.5) / 2, thumb);
      const left = x + margin + (thumb ? thumb + margin : 0);
      const available = x + cellWidth - margin - left;
      const size = count <= 3 ? 44 : Math.max(19, Math.min(33, cellHeight * 0.23));
      const small = count <= 3 ? 29 : Math.max(14, Math.min(24, cellHeight * 0.2));
      const position = y + margin + small;
      text(ctx, card.position, left, position, { size: small, color: muted, maxWidth: available });
      text(ctx, `${card.name} · ${card.reversed ? "逆位" : "正位"}`, left, position + size * 1.32, {
        size, weight: 700, maxWidth: available,
      });
      const bodyY = position + size * 2.48;
      const lines = Math.floor((y + cellHeight - margin - bodyY) / (small * 1.55)) + 1;
      if (lines > 0) {
        paragraph(ctx, count <= 8 ? card.meaning.text : card.meaning.theme, left, bodyY,
          available, small, Math.min(lines, count <= 3 ? 3 : 2));
      }
    });
  }

  async function download({ title, cards, summary }) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const [background, ...images] = location.protocol === "file:" ? [] : await Promise.all([
      loadImage("assets/tarot/reading-back.webp"),
      ...cards.map(({ image }) => loadImage(image)),
    ]);

    paintBackground(ctx, background);
    text(ctx, "小黑猫塔罗", width / 2, 220, { size: 34, align: "center", color: muted });
    text(ctx, title, width / 2, 327, { size: 72, weight: 700, align: "center", maxWidth: 850 });

    if (cards.length === 1) {
      singleCard(ctx, cards[0], images[0]);
    } else {
      cardGrid(ctx, cards, images, summary ? 1420 : 1700);
      if (summary) {
        panel(ctx, 98, 1468, 884, 294);
        text(ctx, "三张合读", 140, 1545, { size: 37, weight: 700 });
        paragraph(ctx, summary, 140, 1610, 800, 32, 3);
      }
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Wallpaper encoding failed");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `小黑猫塔罗-${title}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return { download };
})();
