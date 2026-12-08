import "./style.css";

const WORDS = [
  "SOL", "GATO", "PATO", "BOLA", "CASA", "SAPO", "LAGO", "FADA", "MALA", "VELA",
  "NAVIO", "BANANA", "ESCOLA", "JANELA", "MACACO", "TOMATE", "CAVALO", "ABELHA", "FORMIGA", "PIRATA",
  "BONECA", "COELHO", "PIPOCA", "CAMISETA", "BORBOLETA", "ELEFANTE", "GIRASSOL", "CACHORRO", "PASSARINHO", "DINOSSAURO"
];

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#overlay");
const mainButton = document.querySelector("#mainButton");
const dialogTitle = document.querySelector("#dialogTitle");
const dialogText = document.querySelector("#dialogText");
const dialogEmoji = document.querySelector("#dialogEmoji");
const wordModal = document.querySelector("#wordModal");
const slotsEl = document.querySelector("#slots");
const bankEl = document.querySelector("#letterBank");
const feedbackEl = document.querySelector("#wordFeedback");
const targetWordEl = document.querySelector("#targetWord");
const collectedCountEl = document.querySelector("#collectedCount");
const phaseLabel = document.querySelector("#phaseLabel");
const scoreLabel = document.querySelector("#scoreLabel");

const W = canvas.width;
const H = canvas.height;
const GROUND_H = 62;
const bird = { x: 205, y: 260, vy: 0, r: 16, rotation: 0 };
let phase = 0;
let score = 0;
let state = "ready"; // ready, playing, assembling, gameover, won
let pipes = [];
let letters = [];
let collected = [];
let arrangement = [];
let bank = [];
let lastTime = 0;
let animationId = 0;
let frame = 0;
let worldSpeed = 2.65;
let pipeTimer = 0;
let nextLetterIndex = 0;
let messageFlash = 0;

function currentWord() { return WORDS[phase]; }
function updateHud() {
  phaseLabel.textContent = `FASE ${Math.min(phase + 1, 30)} / 30`;
  scoreLabel.textContent = `PONTOS: ${score}`;
  targetWordEl.textContent = currentWord();
  collectedCountEl.textContent = `${collected.length} / ${currentWord().length}`;
}

function showOverlay(title, text, button, emoji = "🐤") {
  dialogTitle.textContent = title;
  dialogText.textContent = text;
  mainButton.textContent = button;
  dialogEmoji.textContent = emoji;
  overlay.classList.remove("hidden");
}
function hideOverlay() { overlay.classList.add("hidden"); }

function resetPhase() {
  bird.y = 260; bird.vy = 0; bird.rotation = 0;
  pipes = [];
  letters = [];
  collected = [];
  pipeTimer = 0;
  nextLetterIndex = 0;
  frame = 0;
  worldSpeed = 2.65 + Math.min(phase, 29) * 0.045;
  const count = currentWord().length;
  // A letter appears at a time, spread across the flight route. Repeated letters are separate collectibles.
  for (let i = 0; i < count; i++) {
    letters.push({
      x: 520 + i * 310,
      y: 115 + ((i * 83 + phase * 47) % 300),
      char: currentWord()[i],
      taken: false,
      bob: i * 1.7
    });
  }
  updateHud();
}

function startPhase() {
  wordModal.classList.add("hidden");
  resetPhase();
  state = "playing";
  hideOverlay();
  lastTime = performance.now();
  if (!animationId) animationId = requestAnimationFrame(loop);
}

function flap() {
  if (state === "ready" || state === "gameover") {
    startPhase();
    bird.vy = -6.8;
    return;
  }
  if (state === "playing") bird.vy = -6.8;
}

function addPipe(x = W + 20) {
  const gap = Math.max(148, 190 - phase * 1.35);
  const minCenter = 120 + gap / 2;
  const maxCenter = H - GROUND_H - 95 - gap / 2;
  const center = minCenter + Math.random() * Math.max(20, maxCenter - minCenter);
  pipes.push({ x, w: 78, gap, center, passed: false });
}

function collideRectCircle(rx, ry, rw, rh, cx, cy, cr) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < cr * cr;
}

function hitPipe() {
  for (const p of pipes) {
    const topH = p.center - p.gap / 2;
    const bottomY = p.center + p.gap / 2;
    if (collideRectCircle(p.x, 0, p.w, topH, bird.x, bird.y, bird.r - 2) ||
        collideRectCircle(p.x, bottomY, p.w, H - GROUND_H - bottomY, bird.x, bird.y, bird.r - 2)) return true;
  }
  return false;
}

function endRun() {
  if (state !== "playing") return;
  state = "gameover";
  showOverlay("Ops! Tente novamente", "Você encostou em um obstáculo. A palavra continua esperando por você!", "TENTAR DE NOVO", "💫");
}

function openAssembly() {
  state = "assembling";
  buildAssembly();
  wordModal.classList.remove("hidden");
}

function buildAssembly() {
  const word = currentWord();
  arrangement = Array(word.length).fill(null);
  bank = word.split("").map((char, id) => ({ char, id }));
  // Shuffle letters so the student has to rebuild the word.
  for (let i = bank.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bank[i], bank[j]] = [bank[j], bank[i]];
  }
  feedbackEl.textContent = "";
  feedbackEl.className = "feedback";
  document.querySelector("#wordHint").textContent = `Palavra: ${"_ ".repeat(word.length).trim()}`;
  renderAssembly();
}

function renderAssembly() {
  slotsEl.innerHTML = "";
  arrangement.forEach((item, index) => {
    const slot = document.createElement("button");
    slot.className = `slot${item ? " filled" : ""}`;
    slot.type = "button";
    slot.textContent = item ? item.char : "";
    slot.setAttribute("aria-label", `Espaço ${index + 1}${item ? `, letra ${item.char}` : ", vazio"}`);
    slot.addEventListener("click", () => {
      if (!item) return;
      bank.push(item);
      arrangement[index] = null;
      feedbackEl.textContent = "";
      renderAssembly();
    });
    slotsEl.appendChild(slot);
  });

  bankEl.innerHTML = "";
  bank.forEach((item, index) => {
    const tile = document.createElement("button");
    tile.className = "letter-tile";
    tile.type = "button";
    tile.textContent = item.char;
    tile.addEventListener("click", () => {
      const empty = arrangement.findIndex(x => x === null);
      if (empty < 0) return;
      arrangement[empty] = item;
      bank.splice(index, 1);
      feedbackEl.textContent = "";
      renderAssembly();
    });
    bankEl.appendChild(tile);
  });
}

function clearAssembly() {
  arrangement = Array(currentWord().length).fill(null);
  bank = currentWord().split("").map((char, id) => ({ char, id }));
  for (let i = bank.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bank[i], bank[j]] = [bank[j], bank[i]];
  }
  feedbackEl.textContent = "";
  renderAssembly();
}

function checkAssembly() {
  if (arrangement.some(x => x === null)) {
    feedbackEl.textContent = "Preencha todos os espaços antes de confirmar.";
    feedbackEl.className = "feedback";
    return;
  }
  const answer = arrangement.map(x => x.char).join("");
  if (answer !== currentWord()) {
    feedbackEl.textContent = "Ainda não! Organize as letras e tente novamente.";
    feedbackEl.className = "feedback";
    return;
  }
  score += 10;
  updateHud();
  wordModal.classList.add("hidden");
  if (phase === WORDS.length - 1) {
    state = "won";
    showOverlay("Você venceu! 🏆", `Parabéns! Você completou as 30 fases e fez ${score} pontos!`, "JOGAR NOVAMENTE", "🎉");
  } else {
    phase++;
    state = "ready";
    updateHud();
    showOverlay("Palavra correta!", `Muito bem! Você ganhou 10 pontos pela palavra. Prepare-se para a fase ${phase + 1}!`, "PRÓXIMA FASE", "⭐");
  }
}

function collectLetters() {
  for (const letter of letters) {
    if (letter.taken) continue;
    const bobY = letter.y + Math.sin(frame * 0.055 + letter.bob) * 5;
    const dx = bird.x - letter.x;
    const dy = bird.y - bobY;
    if (dx * dx + dy * dy < 31 * 31) {
      letter.taken = true;
      collected.push(letter.char);
      score += 1;
      updateHud();
      if (collected.length >= currentWord().length) {
        openAssembly();
        break;
      }
    }
  }
}

function drawBackground() {
  ctx.fillStyle = "#70c5ce";
  ctx.fillRect(0, 0, W, H);
  // Soft pixel-like clouds
  const cloudOffset = (frame * worldSpeed * 0.18) % 250;
  for (let i = -1; i < 5; i++) {
    const x = i * 250 - cloudOffset;
    const y = 65 + (i % 3) * 58;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 20, y + 12, 75, 19);
    ctx.fillRect(x + 35, y, 39, 15);
    ctx.fillRect(x + 8, y + 19, 95, 10);
  }
  // distant hills
  ctx.fillStyle = "#a8df8e";
  for (let i = 0; i < 5; i++) {
    const x = i * 240 - ((frame * worldSpeed * 0.35) % 240);
    ctx.beginPath();
    ctx.arc(x + 100, H - GROUND_H + 14, 95, Math.PI, 0);
    ctx.fill();
  }
}

function drawPipes() {
  for (const p of pipes) {
    const topH = p.center - p.gap / 2;
    const bottomY = p.center + p.gap / 2;
    // Classic green pipe body and rim
    ctx.fillStyle = "#65c928";
    ctx.fillRect(p.x, 0, p.w, topH);
    ctx.fillRect(p.x, bottomY, p.w, H - GROUND_H - bottomY);
    ctx.fillStyle = "#8be34b";
    ctx.fillRect(p.x + 8, 0, 13, Math.max(0, topH - 8));
    ctx.fillRect(p.x + 8, bottomY + 8, 13, Math.max(0, H - GROUND_H - bottomY - 8));
    ctx.fillStyle = "#3b9c1c";
    ctx.fillRect(p.x - 5, topH - 23, p.w + 10, 23);
    ctx.fillRect(p.x - 5, bottomY, p.w + 10, 23);
    ctx.fillStyle = "#a0ee62";
    ctx.fillRect(p.x - 3, topH - 21, 9, 18);
    ctx.fillRect(p.x - 3, bottomY + 2, 9, 17);
  }
}

function drawLetters() {
  for (const l of letters) {
    if (l.taken) continue;
    const y = l.y + Math.sin(frame * 0.055 + l.bob) * 5;
    ctx.save();
    ctx.shadowColor = "#19546b66";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#fff3a6";
    ctx.beginPath();
    ctx.arc(l.x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e8a52b";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#8c5412";
    ctx.font = "900 23px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(l.char, l.x, y + 1);
    ctx.restore();
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);
  // pixel-art inspired bird
  ctx.fillStyle = "#ffd34e";
  ctx.fillRect(-17, -12, 30, 25);
  ctx.fillRect(-11, -17, 19, 7);
  ctx.fillStyle = "#f2a62b";
  ctx.fillRect(-17, 7, 26, 7);
  ctx.fillStyle = "#fff";
  ctx.fillRect(4, -12, 10, 10);
  ctx.fillStyle = "#25384a";
  ctx.fillRect(9, -9, 4, 5);
  ctx.fillStyle = "#f28b2b";
  ctx.fillRect(12, -2, 13, 7);
  ctx.fillStyle = "#eaa52e";
  ctx.fillRect(-11, -2, 14, 8);
  ctx.fillStyle = "#fff0a8";
  ctx.fillRect(-9, 0, 11, 4);
  ctx.restore();
}

function drawGround() {
  ctx.fillStyle = "#ded895";
  ctx.fillRect(0, H - GROUND_H, W, GROUND_H);
  ctx.fillStyle = "#83c94b";
  ctx.fillRect(0, H - GROUND_H, W, 13);
  ctx.fillStyle = "#c3b878";
  const offset = (frame * worldSpeed) % 36;
  for (let x = -36; x < W + 36; x += 36) {
    ctx.fillRect(x - offset, H - 29, 18, 5);
    ctx.fillRect(x + 10 - offset, H - 14, 15, 4);
  }
}

function drawScene() {
  drawBackground();
  drawLetters();
  drawPipes();
  drawGround();
  drawBird();
  if (state === "playing") {
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 21px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`+1 POR LETRA`, W / 2, 34);
  }
}

function update(dt) {
  if (state !== "playing") return;
  frame += dt;
  bird.vy += 0.38 * dt;
  bird.y += bird.vy * dt;
  bird.rotation = Math.min(0.85, Math.max(-0.45, bird.vy * 0.075));

  pipeTimer += dt;
  if (pipeTimer > 102) {
    addPipe();
    pipeTimer = 0;
  }
  for (const p of pipes) {
    p.x -= worldSpeed * dt;
    if (!p.passed && p.x + p.w < bird.x) p.passed = true;
  }
  pipes = pipes.filter(p => p.x + p.w > -30);

  for (const l of letters) l.x -= worldSpeed * dt;
  // Keep letters collectible: if a letter is left behind, move it ahead rather than making the level impossible.
  for (const l of letters) {
    if (!l.taken && l.x < bird.x - 55) l.x = bird.x + 260;
  }

  collectLetters();
  if (state !== "playing") return;

  if (bird.y + bird.r > H - GROUND_H || bird.y - bird.r < 0 || hitPipe()) {
    endRun();
  }
}

function loop(now) {
  const dt = Math.min(1.8, (now - (lastTime || now)) / 16.67 || 1);
  lastTime = now;
  update(dt);
  drawScene();
  if (state === "playing" || state === "assembling") {
    animationId = requestAnimationFrame(loop);
  } else {
    animationId = 0;
  }
}

function restartAll() {
  phase = 0;
  score = 0;
  startPhase();
  bird.vy = -6.8;
}

mainButton.addEventListener("click", () => {
  if (state === "won") {
    restartAll();
    return;
  }
  if (state === "ready" && phase > 0) {
    startPhase();
    bird.vy = -6.8;
    return;
  }
  if (state === "gameover") {
    startPhase();
    bird.vy = -6.8;
    return;
  }
  startPhase();
});

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  flap();
});
window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    flap();
  }
});

document.querySelector("#clearWordButton").addEventListener("click", clearAssembly);
document.querySelector("#checkWordButton").addEventListener("click", checkAssembly);

// Initial scene and interface
resetPhase();
drawScene();
showOverlay("Flappy Words", "Voe, desvie dos canos e colete todas as letras da palavra!", "JOGAR", "🐤");
