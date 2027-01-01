import { getLevel, generateAbcQuestion } from "../data/abc-levels.js";
import { getHero } from "../data/heroes.js";
import { gameAudio } from "../audio.js";
import { gameTts } from "../tts.js";
import { drawHeroSprite, drawMonsterSprite, drawStarIcon } from "../sprites.js";
import { updateProfile, MAX_HEARTS } from "../storage.js";
import { launchFlyingStar, launchConfettiShower } from "../effects.js";

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const WRONG_ANSWER_PENALTY_PCT = 10;

export function computeAbcRaceState({
  solved = 0,
  needed = 5,
  elapsedSec = 0,
  paceSec = 34,
  penaltyPct = 0,
  finished = false
}) {
  const runnerPct = Math.min(100, (solved / Math.max(1, needed)) * 100);
  const rawChaser = (elapsedSec / Math.max(1, paceSec)) * 100 - 28 + penaltyPct;
  const chaserPct = Math.min(100, Math.max(0, rawChaser));
  const gapPct = Math.max(0, runnerPct - rawChaser);
  const caught = !finished && (elapsedSec > 8 || penaltyPct > 0) && rawChaser >= runnerPct && runnerPct < 100;
  const won = runnerPct >= 100 && !caught;
  return { runnerPct, rawChaser, chaserPct, gapPct, caught, won };
}

export function renderAbcChaseScreen(rootEl, ctx, levelId, monsterObj, openingQuip) {
  const profile = ctx.getActiveProfile();
  if (!profile) { ctx.goHome(); return () => {}; }
  const level = getLevel(levelId);
  const hero = getHero(profile.heroId);
  const tpl = monsterObj.template;

  gameAudio.playBgm(monsterObj.isBoss ? "./assets/music/boss.mp3" : "./assets/music/chase.mp3");

  const needed = level.questionsNeeded || 5;
  let solved = 0;
  let errors = 0;
  let streak = 0;
  let targetPenaltyPct = 0;
  let displayPenaltyPct = 0;
  let lungeUntil = 0;
  let lastFrameTs = 0;
  let startedAt = Date.now();
  let finished = false;
  let caughtState = false;
  let rafId = null;
  let currentQ = generateAbcQuestion(level.id);

  function getPaceSec() {
    const friendly = ctx.getState().settings.friendlyPace !== false;
    return (level.paceSec || 34) * (friendly ? 2.4 : 1.35);
  }

  function getRace() {
    const elapsedSec = (Date.now() - startedAt) / 1000;
    const res = computeAbcRaceState({
      solved,
      needed,
      elapsedSec,
      paceSec: getPaceSec(),
      penaltyPct: displayPenaltyPct,
      finished
    });
    return { ...res, caught: caughtState || res.caught };
  }

  function buildHtml() {
    const state = ctx.getState();
    const prof = ctx.getActiveProfile();
    const heartsStr = "❤️".repeat(Math.max(0, prof.hearts ?? MAX_HEARTS)) || "💔";
    const sfxLabel = state.settings.sfxMuted ? "🔇" : "🔊";
    const bgmLabel = state.settings.bgmEnabled ? "🎵ON" : "🎵OFF";
    const voiceLabel = state.settings.voiceEnabled !== false ? "🗣️ON" : "🗣️OFF";

    rootEl.innerHTML = `
      <div class="hud-bar">
        <div class="hud-group">
          <span class="hud-title">${monsterObj.isBoss ? "👑" : "👾"} ${esc(monsterObj.name.toUpperCase())}</span>
        </div>
        <div class="hud-group">
          <span class="hud-pill" id="hudStep">0 / ${needed}</span>
          <span class="hud-pill hud-hearts-pill" id="hudHearts">${heartsStr}</span>
          <span class="hud-pill hud-star-pill" id="hudStarCounter">★ ${prof.totalStars}</span>
          <button type="button" class="btn btn-icon" id="btnVoice">${voiceLabel}</button>
          <button type="button" class="btn btn-icon" id="btnSfx">${sfxLabel}</button>
          <button type="button" class="btn btn-icon" id="btnBgm">${bgmLabel}</button>
        </div>
      </div>

      <div class="pixel-panel chase-arena-wrap">
        <canvas id="chaseCanvas" class="chase-canvas" width="840" height="175"></canvas>
      </div>

      <div class="pixel-panel" style="padding:14px;text-align:center;margin-bottom:10px;">
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
          <span id="qPrompt" style="font-family:var(--font-mono);font-size:clamp(18px,3.2vw,24px);font-weight:900;"></span>
          <button type="button" class="btn btn-gold btn-sm" id="btnHearAgain">🔊 Hear Again</button>
        </div>
        <div id="qVisual" style="font-size:clamp(30px,5.5vw,44px);margin:6px 0 12px;letter-spacing:3px;min-height:48px;white-space:pre-line;line-height:1.25;"></div>
        <div id="qChoices" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:480px;margin:0 auto;"></div>
        <div id="qFeedback" style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);min-height:18px;margin-top:8px;"></div>
      </div>
    `;
  }

  buildHtml();
  const canvas = rootEl.querySelector("#chaseCanvas");
  const gctx = canvas.getContext("2d");
  const hudStep = rootEl.querySelector("#hudStep");
  const hudHearts = rootEl.querySelector("#hudHearts");
  const hudStarCounter = rootEl.querySelector("#hudStarCounter");
  const qPrompt = rootEl.querySelector("#qPrompt");
  const qVisual = rootEl.querySelector("#qVisual");
  const qChoices = rootEl.querySelector("#qChoices");
  const qFeedback = rootEl.querySelector("#qFeedback");

  function renderQuestion() {
    hudStep.textContent = `${solved} / ${needed}`;
    qPrompt.textContent = currentQ.prompt;
    qVisual.textContent = currentQ.visual || "";
    if (qFeedback) qFeedback.textContent = "";
    qChoices.innerHTML = currentQ.choices
      .map(
        (ch) => `<button type="button" class="btn btn-primary" data-choice="${esc(ch)}" style="font-size:clamp(26px,5vw,38px);padding:16px 10px;min-height:74px;">${esc(ch)}</button>`
      )
      .join("");
    qChoices.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.addEventListener("click", () => handlePick(btn.dataset.choice, btn));
    });
    gameTts.speak(currentQ.spoken);
  }

  function handlePick(choice, btnEl) {
    if (finished) return;
    if (String(choice).toLowerCase() === String(currentQ.answer).toLowerCase()) {
      solved += 1;
      streak += 1;
      gameAudio.playKeyHit(streak);
      if (solved >= needed) {
        finishChase(false);
      } else {
        currentQ = generateAbcQuestion(level.id);
        renderQuestion();
      }
    } else {
      errors += 1;
      streak = 0;
      targetPenaltyPct += WRONG_ANSWER_PENALTY_PCT;
      lungeUntil = performance.now() + 450;
      gameAudio.playKeyError();
      if (btnEl) {
        btnEl.classList.add("btn-danger");
        setTimeout(() => btnEl.classList.remove("btn-danger"), 320);
      }
      if (qFeedback) qFeedback.textContent = `Whoa! ${monsterObj.name} got closer! Try again!`;
    }
  }

  let keyBuf = "";
  let keyBufTimer = null;
  function onKeyDown(e) {
    if (finished) return;
    if (e.key === "Backspace") { keyBuf = keyBuf.slice(0, -1); return; }
    if (e.key.length === 1) {
      if (/^[0-9]$/.test(e.key)) {
        keyBuf = (keyBuf + e.key).slice(0, 2);
        clearTimeout(keyBufTimer);
        keyBufTimer = setTimeout(() => { keyBuf = ""; }, 900);
        const exact2 = currentQ.choices.find((c) => c === keyBuf);
        const startsMulti = currentQ.choices.some((c) => c.length > keyBuf.length && c.startsWith(keyBuf));
        if (exact2 && !startsMulti) { keyBuf = ""; handlePick(exact2, null); return; }
        if (exact2 && keyBuf.length >= 2) { keyBuf = ""; handlePick(exact2, null); return; }
        if (exact2 && !currentQ.choices.some((c) => c.length > 1 && c.startsWith(keyBuf))) { keyBuf = ""; handlePick(exact2, null); return; }
        return;
      }
      const match = currentQ.choices.find((c) => c.toLowerCase() === e.key.toLowerCase());
      if (match) handlePick(match, null);
    }
  }
  window.addEventListener("keydown", onKeyDown);

  function drawScene(ts) {
    const t = ts / 1000;
    const dt = lastFrameTs ? Math.min(0.1, (ts - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = ts;
    if (displayPenaltyPct < targetPenaltyPct) {
      displayPenaltyPct = Math.min(targetPenaltyPct, displayPenaltyPct + dt * 32);
    }
    const race = getRace();
    const W = canvas.width, H = canvas.height;
    const pal = level.palette;
    if (!finished && race.caught) finishChase(true);

    gctx.fillStyle = pal.trackBg;
    gctx.fillRect(0, 0, W, H);
    const scroll = !finished ? (t * 50) % 48 : 0;
    gctx.fillStyle = pal.trackStripe;
    for (let x = -48; x < W + 48; x += 48) gctx.fillRect(x - scroll, 0, 24, H - 46);

    const groundY = H - 32;
    gctx.fillStyle = pal.trackFloor;
    gctx.fillRect(0, groundY - 14, W, 46);
    gctx.fillStyle = pal.trackCurb;
    gctx.fillRect(0, groundY - 16, W, 4);

    const finishX = W - 88;
    gctx.fillStyle = "#2d3748";
    gctx.fillRect(finishX, 38, 6, groundY - 34);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        gctx.fillStyle = (r + c) % 2 === 0 ? "#1b2a4a" : "#ffffff";
        gctx.fillRect(finishX + 6 + c * 7, 64 + r * 7, 7, 7);
      }
    }
    if (!race.won) drawStarIcon(gctx, finishX + 20, 22 + Math.sin(t * 5) * 4, 11);

    const runnerStartX = 185, trackEnd = finishX - 18;
    const rx = runnerStartX + (race.runnerPct / 100) * (trackEnd - runnerStartX);
    const cx = race.caught ? rx - 22 : Math.max(46, rx - Math.max(22, race.gapPct * 3.8 + 26));

    if (performance.now() < lungeUntil) {
      gctx.fillStyle = "#ef4444";
      for (let i = 0; i < 3; i++) {
        gctx.fillRect(cx - 54 - i * 8, groundY - 44 + i * 12, 22, 4);
      }
    }

    // Rainbow streak trail when 3+ in a row!
    if (streak >= 3 && !finished) {
      const cols = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c084fc"];
      cols.forEach((col, i) => {
        gctx.fillStyle = col;
        gctx.fillRect(rx - 44 - i * 8, groundY - 40 + i * 5, 16, 4);
      });
    }

    drawMonsterSprite(gctx, tpl, cx, groundY + 4, monsterObj.isBoss ? 76 : 66, { time: t, chasing: !finished, defeated: race.won });
    drawHeroSprite(gctx, hero, rx, groundY + 4, 70, { mode: race.won ? "cheer" : !finished ? "run" : "idle", time: t, dir: race.won ? "down" : "right" });

    rafId = requestAnimationFrame(drawScene);
  }

  function finishChase(wasCaught) {
    if (finished) return;
    finished = true;
    caughtState = Boolean(wasCaught);
    gameTts.stop();
    const modalRoot = document.getElementById("modalRoot");

    if (!caughtState) {
      gameAudio.playEscapeVictory();
      launchConfettiShower(32);
      const acc = Math.round((solved / Math.max(1, solved + errors)) * 100);
      let totalStars = 0;
      const earnedStars = monsterObj.isBoss ? 2 : 1;
      updateProfile(profile.id, (p) => {
        const lv = p.levels[level.id];
        if (!lv.clearedMonsterIds.includes(monsterObj.uid)) {
          lv.clearedMonsterIds.push(monsterObj.uid);
          lv.monsterStars = (lv.monsterStars || 0) + earnedStars;
        }
        lv.bestAcc = Math.max(lv.bestAcc || 0, acc);
        totalStars = p.totalStars;
      });
      ctx.refreshState();
      totalStars = ctx.getActiveProfile().totalStars;
      const cRect = canvas.getBoundingClientRect();
      launchFlyingStar({ left: cRect.right - 90, top: cRect.top + 30, width: 32, height: 32 }, hudStarCounter, () => {
        if (hudStarCounter) hudStarCounter.textContent = `★ ${totalStars}`;
      });
      const defeatQuip = tpl.defeatQuips[Math.floor(Math.random() * tpl.defeatQuips.length)];
      gameTts.speak(`Yay! You escaped! ${defeatQuip}`);
      modalRoot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" style="text-align:center;">
            <h2 style="font-family:var(--font-mono);color:var(--teal-dark);margin:0 0 8px;">★ YOU ESCAPED! ★</h2>
            <p style="font-family:var(--font-mono);font-size:14px;margin:0 0 10px;">
              <strong>${esc(monsterObj.name)}:</strong> "${esc(defeatQuip)}"
            </p>
            <div class="pixel-panel-soft" style="padding:10px;font-family:var(--font-mono);font-size:13px;font-weight:800;">
              ACCURACY: ${acc}% · +${earnedStars} ★ ${earnedStars > 1 ? "BOSS BONUS!" : "STAR!"}
            </div>
            <div class="modal-actions" style="justify-content:center;">
              <button type="button" class="btn btn-primary" id="btnBackMaze" style="font-size:15px;">▶ BACK TO MAZE</button>
            </div>
          </div>
        </div>
      `;
      const backBtn = modalRoot.querySelector("#btnBackMaze");
      backBtn?.addEventListener("click", () => {
        modalRoot.innerHTML = "";
        ctx.goMaze(level.id);
      });
      setTimeout(() => backBtn?.focus(), 40);
    } else {
      gameAudio.playCaught();
      let rem = 0;
      updateProfile(profile.id, (p) => {
        p.hearts = Math.max(0, (p.hearts ?? MAX_HEARTS) - 1);
        rem = p.hearts;
      });
      ctx.refreshState();
      hudHearts.textContent = "❤️".repeat(rem) || "💔";
      if (rem <= 0) {
        modalRoot.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card" style="text-align:center;">
              <h2 style="font-family:var(--font-mono);color:var(--coral);margin:0 0 8px;">💔 ${esc(tpl.caughtLabel || "CAUGHT!")} — QUEST OVER!</h2>
              <p style="font-size:14px;color:var(--ink-muted);margin:0 0 12px;">Record your <strong>★ ${ctx.getActiveProfile().totalStars} Stars</strong> in the Hall of Fame!</p>
              <div class="modal-actions" style="justify-content:center;">
                <button type="button" class="btn btn-gold" id="btnGoHof">🏆 ENTER HALL OF FAME</button>
              </div>
            </div>
          </div>
        `;
        const hofBtn = modalRoot.querySelector("#btnGoHof");
        hofBtn?.addEventListener("click", () => {
          modalRoot.innerHTML = "";
          ctx.openHallOfFameEntryModal("caught", level);
        });
        setTimeout(() => hofBtn?.focus(), 40);
      } else {
        modalRoot.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card" style="text-align:center;">
              <h2 style="font-family:var(--font-mono);color:var(--coral);margin:0 0 8px;">💥 ${esc(tpl.caughtLabel || "BEAR HUG!")}</h2>
              <p style="font-size:14px;color:var(--ink-muted);margin:0 0 12px;">So close! Let's try again! (${rem} ${rem === 1 ? "heart" : "hearts"} left)</p>
              <div class="modal-actions" style="justify-content:center;">
                <button type="button" class="btn btn-primary" id="btnRetry">↺ Try Again!</button>
                <button type="button" class="btn" id="btnFleeMaze">◀ Back to Maze</button>
              </div>
            </div>
          </div>
        `;
        const retryBtn = modalRoot.querySelector("#btnRetry");
        retryBtn?.addEventListener("click", () => {
          modalRoot.innerHTML = "";
          solved = 0; errors = 0; streak = 0; targetPenaltyPct = 0; displayPenaltyPct = 0; lungeUntil = 0; startedAt = Date.now(); finished = false; caughtState = false;
          currentQ = generateAbcQuestion(level.id);
          renderQuestion();
        });
        modalRoot.querySelector("#btnFleeMaze")?.addEventListener("click", () => {
          modalRoot.innerHTML = "";
          ctx.goMaze(level.id);
        });
        setTimeout(() => retryBtn?.focus(), 40);
      }
    }
  }

  rootEl.querySelector("#btnHearAgain")?.addEventListener("click", () => gameTts.speak(currentQ.spoken, { force: true }));
  rootEl.querySelector("#btnVoice")?.addEventListener("click", (e) => {
    const st = ctx.toggleVoice();
    e.currentTarget.textContent = st.settings.voiceEnabled ? "🗣️ON" : "🗣️OFF";
  });
  rootEl.querySelector("#btnSfx")?.addEventListener("click", (e) => {
    const st = ctx.toggleSfx();
    e.currentTarget.textContent = st.settings.sfxMuted ? "🔇" : "🔊";
  });
  rootEl.querySelector("#btnBgm")?.addEventListener("click", (e) => {
    const st = ctx.toggleBgm(monsterObj.isBoss ? "./assets/music/boss.mp3" : "./assets/music/chase.mp3");
    e.currentTarget.textContent = st.settings.bgmEnabled ? "🎵ON" : "🎵OFF";
  });

  renderQuestion();
  rafId = requestAnimationFrame(drawScene);

  return () => {
    finished = true;
    gameTts.stop();
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("keydown", onKeyDown);
  };
}
