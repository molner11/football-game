const TOURNAMENT_META = {
  wc:      { id: 'wc',      priority: 3, title: "Чемпионат Мира",   periodText: "Раз в 2 недели", sticker: "🌍", mmr: [500, 250, 120] },
  ucl:     { id: 'ucl',     priority: 2, title: "Лига Чемпионов",   periodText: "Раз в неделю",   sticker: "👑", mmr: [250, 120, 60] },
  daily25: { id: 'daily25', priority: 1, title: "Кубок по футболу", periodText: "Каждые 25ч",     sticker: "🏆", mmr: [120, 60, 30] }
};

let liveStats = {
  totalOnline: 1428,
  tournaments: {
    wc:      { registeredCount: 614, userRegistered: false },
    ucl:     { registeredCount: 248, userRegistered: false },
    daily25: { registeredCount: 94,  userRegistered: false }
  }
};

setInterval(() => {
  const deltaOnline = Math.floor(Math.random() * 9) - 3;
  liveStats.totalOnline = Math.max(850, liveStats.totalOnline + deltaOnline);
  document.getElementById('ui-total-online').textContent = liveStats.totalOnline.toLocaleString('ru-RU');

  if (Math.random() > 0.35) liveStats.tournaments.daily25.registeredCount += Math.floor(Math.random() * 3) + 1;
  if (Math.random() > 0.45) liveStats.tournaments.ucl.registeredCount += Math.floor(Math.random() * 4) + 1;
  if (Math.random() > 0.55) liveStats.tournaments.wc.registeredCount += Math.floor(Math.random() * 6) + 1;

  updateTournamentsSchedule();
}, 3500);

const RANKS = [
  { name: "Бронза", min: 0 },
  { name: "Серебро", min: 1100 },
  { name: "Золото", min: 1300 },
  { name: "Платина", min: 1500 },
  { name: "Алмаз", min: 1800 },
  { name: "Легенда", min: 2200 }
];

let playerData = JSON.parse(localStorage.getItem('football_save_v4')) || {
  nick: "Ярослав",
  mmr: 1000,
  activeSticker: "",
  trophies: {
    daily25: { first: 0, second: 0, third: 0 },
    ucl:     { first: 0, second: 0, third: 0 },
    wc:      { first: 0, second: 0, third: 0 }
  }
};

function savePlayer() {
  localStorage.setItem('football_save_v4', JSON.stringify(playerData));
  updateProfileUI();
}

function getRankTitle(mmr) {
  let current = RANKS[0].name;
  for (let r of RANKS) {
    if (mmr >= r.min) current = r.name;
  }
  return `${current} (${mmr})`;
}

function updateProfileUI() {
  document.getElementById('ui-nick').textContent = playerData.nick;
  document.getElementById('ui-sticker').textContent = playerData.activeSticker || "";
  document.getElementById('ui-rank').textContent = getRankTitle(playerData.mmr);
}
function toggleRegistration(tKey) {
  const tStat = liveStats.tournaments[tKey];
  if (!tStat.userRegistered) {
    tStat.userRegistered = true;
    tStat.registeredCount++;
  } else {
    tStat.userRegistered = false;
    tStat.registeredCount--;
  }
  updateTournamentsSchedule();
}

function updateTournamentsSchedule() {
  const now = new Date();
  const period2w = 14 * 24 * 3600 * 1000;
  const baseWC = new Date(2026, 0, 4, 20, 0, 0).getTime();
  const nextWC = baseWC + (Math.floor((now.getTime() - baseWC) / period2w) + 1) * period2w;

  const nextUCL = getNextWeekday(now, 6, 19, 0);

  const period25h = 25 * 3600 * 1000;
  const base25 = new Date(2026, 0, 1, 18, 0, 0).getTime();
  let next25 = base25 + (Math.floor((now.getTime() - base25) / period25h) + 1) * period25h;

  const CONFLICT_WINDOW = 2 * 3600 * 1000;
  let schedule = [
    { key: 'wc',      time: nextWC },
    { key: 'ucl',     time: nextUCL },
    { key: 'daily25', time: next25 }
  ];

  const resolved = [];
  for (let item of schedule) {
    const conflict = resolved.find(higher => Math.abs(higher.time - item.time) < CONFLICT_WINDOW);
    if (conflict) {
      if (item.key === 'daily25') item.time += period25h;
      if (item.key === 'ucl') item.time += 7 * 24 * 3600 * 1000;
      item.shiftedNote = `Сдвинут из-за: ${TOURNAMENT_META[conflict.key].title}`;
    }
    resolved.push(item);
  }

  resolved.sort((a, b) => a.time - b.time);

  const listEl = document.getElementById('tournaments-list');
  listEl.innerHTML = resolved.map((item, idx) => {
    const meta = TOURNAMENT_META[item.key];
    const tStat = liveStats.tournaments[item.key];
    const d = new Date(item.time);
    const timeStr = formatExactDateTime(d, now);
    const diffStr = formatDiff(item.time - now.getTime());
    const isTop = idx === 0 && meta.priority > 1;
    const nextPowerOf2 = Math.max(4, Math.pow(2, Math.ceil(Math.log2(tStat.registeredCount))));

    return `
      <div class="t-item ${isTop ? 'priority-highlight' : ''}">
        <div class="t-top-row">
          <div>
            <div class="t-name">${meta.sticker} ${meta.title}</div>
            <div class="t-sub">${meta.periodText} • 1 место: ${meta.sticker}</div>
            ${item.shiftedNote ? `<div style="font-size:10px; color:#d97706; font-weight:700;">⚡ ${item.shiftedNote}</div>` : ''}
          </div>
          <div class="t-time-block">
            <div class="t-exact-time">${timeStr}</div>
            <div class="t-countdown">через ${diffStr}</div>
          </div>
        </div>
        <div class="t-bottom-row">
          <div class="reg-counter">
            <span>👥 Записались: <b>${tStat.registeredCount}</b> (сетка ${nextPowerOf2})</span>
          </div>
          <div class="reg-actions">
            <button class="btn-reg ${tStat.userRegistered ? 'registered' : ''}" onclick="toggleRegistration('${item.key}')">
              ${tStat.userRegistered ? '✓ Записан' : 'Записаться'}
            </button>
            ${tStat.userRegistered ? `<button class="btn-enter-t" onclick="joinTournament('${item.key}')">Играть &#10095;</button>` : ''}
          </div>
        </div>
      </div>`;
  }).join('');
}

function getNextWeekday(now, targetDay, hour, minute) {
  const res = new Date(now);
  res.setHours(hour, minute, 0, 0);
  let diffDays = (targetDay - now.getDay() + 7) % 7;
  if (diffDays === 0 && res <= now) diffDays = 7;
  res.setDate(res.getDate() + diffDays);
  return res.getTime();
}

function formatExactDateTime(d, now) {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const isToday = d.toDateString() === now.toDateString();
  const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  return isToday ? `${hh}:${mm}` : `${days[d.getDay()]}, ${hh}:${mm}`;
}

function formatDiff(ms) {
  const totalMin = Math.max(1, Math.floor(ms / 60000));
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days}д ${hours}ч`;
  return `${hours}ч ${mins}м`;
}

updateTournamentsSchedule();
let tournamentState = {
  active: false,
  type: 'daily25',
  registeredPlayers: 94,
  bracketSize: 128,
  rounds: [],
  currentRoundIdx: 0,
  isThirdPlaceMatch: false
};

function buildUnlimitedBracket(registeredCount) {
  const power = Math.max(2, Math.ceil(Math.log2(registeredCount)));
  const bracketSize = Math.pow(2, power);
  const rounds = [];
  for (let p = power; p >= 1; p--) {
    const denom = Math.pow(2, p - 1);
    if (denom === 1) rounds.push('ФИНАЛ');
    else if (denom === 2) rounds.push('Полуфинал');
    else rounds.push(`1/${denom} финала`);
  }
  return { bracketSize, rounds };
}

function joinTournament(tType) {
  const tStat = liveStats.tournaments[tType];
  if (!tStat.userRegistered) toggleRegistration(tType);
  const bracket = buildUnlimitedBracket(tStat.registeredCount);

  tournamentState = {
    active: true,
    type: tType,
    registeredPlayers: tStat.registeredCount,
    bracketSize: bracket.bracketSize,
    rounds: bracket.rounds,
    currentRoundIdx: 0,
    isThirdPlaceMatch: false
  };

  if (tType === 'ucl') selectMode(2);
  else selectMode(1);
  startMatchmaking(tType);
}

function openBracketModal() {
  if (!tournamentState.active) return;
  const meta = TOURNAMENT_META[tournamentState.type];

  let roundsHTML = tournamentState.rounds.map((rName, idx) => {
    const teamsLeft = tournamentState.bracketSize / Math.pow(2, idx);
    let statusClass = '';
    let statusBadge = 'Ожидается';

    if (tournamentState.isThirdPlaceMatch && rName === 'ФИНАЛ') {
      rName = 'Матч за 3-е место 🥉';
      statusClass = 'current';
      statusBadge = 'Текущий матч';
    } else if (idx < tournamentState.currentRoundIdx) {
      statusClass = 'done';
      statusBadge = '✅ Пройдено';
    } else if (idx === tournamentState.currentRoundIdx && !tournamentState.isThirdPlaceMatch) {
      statusClass = 'current';
      statusBadge = '🔥 Твой матч';
    }

    return `
      <div class="round-card ${statusClass}">
        <div style="display:flex; justify-content:space-between; font-weight:800;">
          <span>${rName} (${teamsLeft} уч.)</span>
          <span>${statusBadge}</span>
        </div>
      </div>`;
  }).join('');

  showModal(`
    <h2 style="margin:0 0 6px;">${meta.sticker} ${meta.title}</h2>
    <p style="font-size:12px; color:#64748b; margin:0 0 8px;">
      Записалось: <b>${tournamentState.registeredPlayers}</b> • Сетка на <b>${tournamentState.bracketSize}</b> мест (${tournamentState.rounds.length} раундов)
    </p>
    <div class="bracket-rounds">${roundsHTML}</div>
    <button class="btn btn-yellow" onclick="closeModal()">Понятно</button>
  `);
}

function openProfileModal() {
  const t = playerData.trophies;
  const stickers = [
    { icon: 'Без стикера', unlocked: true, val: '' },
    { icon: '🏆 Кубок', unlocked: t.daily25.first > 0, val: '🏆' },
    { icon: '👑 Корона', unlocked: t.ucl.first > 0, val: '👑' },
    { icon: '🌍 Глобус', unlocked: t.wc.first > 0, val: '🌍' }
  ];

  let pickerHTML = stickers.map(s => {
    const isSel = playerData.activeSticker === s.val ? 'selected' : '';
    const isLock = !s.unlocked ? 'locked' : '';
    const clickAttr = s.unlocked ? `onclick="selectSticker('${s.val}')"` : '';
    return `<button class="sticker-opt ${isSel} ${isLock}" ${clickAttr}>${s.icon}${!s.unlocked ? ' 🔒' : ''}</button>`;
  }).join('');

  let cardsHTML = ['wc', 'ucl', 'daily25'].map(key => {
    const meta = TOURNAMENT_META[key];
    const stats = t[key];
    return `
      <div class="trophy-card">
        <div class="trophy-header"><span>${meta.sticker} ${meta.title} (${meta.periodText})</span></div>
        <div class="medals-grid">
          <div class="medal-pill">🥇 1 место: <b>${stats.first}</b></div>
          <div class="medal-pill">🥈 2 место: <b>${stats.second}</b></div>
          <div class="medal-pill">🥉 3 место: <b>${stats.third}</b></div>
        </div>
      </div>`;
  }).join('');

  showModal(`
    <h2 style="margin:0 0 4px;">👤 ${playerData.nick} ${playerData.activeSticker}</h2>
    <div style="font-size:13px; color:#64748b; margin-bottom:8px;">
      Ранг: <b>${getRankTitle(playerData.mmr)}</b> • <span style="color:#2563eb; cursor:pointer;" onclick="changeNick()">Сменить ник</span>
    </div>
    <div style="font-size:12px; font-weight:700; color:#334155;">Активный стикер возле ника:</div>
    <div class="sticker-picker">${pickerHTML}</div>
    <div style="font-size:12px; font-weight:700; color:#334155; text-align:left; margin:8px 0 6px;">Мои награды в турнирах:</div>
    ${cardsHTML}
    <button class="btn btn-yellow" style="margin-top:8px;" onclick="closeModal()">Закрыть</button>
  `);
}

function selectSticker(val) { playerData.activeSticker = val; savePlayer(); openProfileModal(); }

function changeNick() {
  const newNick = prompt("Введи новый никнейм:", playerData.nick);
  if (newNick && newNick.trim()) {
    playerData.nick = newNick.trim().slice(0, 14);
    savePlayer();
    openProfileModal();
  }
}
let selectedMode = 1;
let currentMatchType = 'ranked';
let lobbyInterval = null;
let lobbySeconds = 5;

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function goHome() { cancelMatchmaking(); tournamentState.active = false; showScreen('home-screen'); }

function selectMode(m) {
  selectedMode = m;
  document.getElementById('mode-1v1').classList.toggle('active', m === 1);
  document.getElementById('mode-2v2').classList.toggle('active', m === 2);
}

function startMatchmaking(type) {
  currentMatchType = type;
  if (type === 'ranked') tournamentState.active = false;

  showScreen('lobby-screen');
  document.getElementById('friends-actions').style.display = 'none';
  document.getElementById('lobby-timer-text').style.display = 'block';

  const bracketBar = document.getElementById('tournament-bracket-bar');
  if (tournamentState.active) {
    bracketBar.style.display = 'flex';
    const currentStageName = tournamentState.isThirdPlaceMatch ? "Матч за 3-е место" : tournamentState.rounds[tournamentState.currentRoundIdx];
    document.getElementById('bracket-players-info').textContent = `Участников: ${tournamentState.registeredPlayers} • ${currentStageName}`;
    document.getElementById('lobby-title').textContent = TOURNAMENT_META[type].title;
    document.getElementById('lobby-subtitle').textContent = `Сетка ${tournamentState.bracketSize} • ${currentStageName}`;
  } else {
    bracketBar.style.display = 'none';
    document.getElementById('lobby-title').textContent = "Футбол";
    document.getElementById('lobby-subtitle').textContent = "Ищем игроков онлайн";
  }

  renderLobbySlots(false);
  lobbySeconds = 5;
  document.getElementById('lobby-timer-text').textContent = `Старт через ${lobbySeconds} с • кого не найдём — сыграют боты`;

  clearInterval(lobbyInterval);
  lobbyInterval = setInterval(() => {
    lobbySeconds--;
    if (lobbySeconds > 0) {
      document.getElementById('lobby-timer-text').textContent = `Старт через ${lobbySeconds} с • кого не найдём — сыграют боты`;
    } else {
      clearInterval(lobbyInterval);
      launchGame();
    }
  }, 1000);
}

function openFriendsRoom() {
  currentMatchType = 'friends';
  tournamentState.active = false;
  selectedMode = 2;
  showScreen('lobby-screen');
  document.getElementById('tournament-bracket-bar').style.display = 'none';
  document.getElementById('lobby-title').textContent = "Футбол";
  document.getElementById('lobby-subtitle').textContent = "Комната друзей";
  document.getElementById('lobby-timer-text').textContent = "Отправь ссылку друзьям — до 4 человек, две команды. Свободные места займут боты.";
  document.getElementById('friends-actions').style.display = 'block';
  renderLobbySlots(true);
}

function renderLobbySlots(isFriends) {
  const sticker = playerData.activeSticker ? ` ${playerData.activeSticker}` : "";
  const emptyText = isFriends ? "бот" : "ищем";

  let blueSlots = `<div class="player-slot"><div class="avatar-card filled">😎</div><div class="slot-name">Ты${sticker}</div></div>`;
  let orangeSlots = `<div class="player-slot"><div class="avatar-card searching-orange"></div><div class="slot-name">${emptyText}</div></div>`;

  if (selectedMode === 2) {
    blueSlots += `<div class="player-slot"><div class="avatar-card searching-blue"></div><div class="slot-name">${emptyText}</div></div>`;
    orangeSlots += `<div class="player-slot"><div class="avatar-card searching-orange"></div><div class="slot-name">${emptyText}</div></div>`;
  }

  document.getElementById('lobby-teams').innerHTML = `
    <div class="team-box blue-team"><div class="team-title">ТВОЯ КОМАНДА</div>${blueSlots}</div>
    <div class="vs-badge">VS</div>
    <div class="team-box orange-team"><div class="team-title">СОПЕРНИКИ</div>${orangeSlots}</div>`;
}

function copyInviteLink() { navigator.clipboard?.writeText(window.location.href); alert("Ссылка на комнату скопирована!"); }
function cancelMatchmaking() { clearInterval(lobbyInterval); showScreen('home-screen'); }
function showModal(html) { document.getElementById('modal-content').innerHTML = html; document.getElementById('modal').classList.add('active'); }
function closeModal() { document.getElementById('modal').classList.remove('active'); }
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let gameActive = false;
let gamePaused = false;
let soundEnabled = true;
let scoreBlue = 0;
let scoreOrange = 0;
let matchSeconds = 180;
let timerInterval = null;
let animFrame = null;

let field = { w: 400, h: 750, goalW: 130 };
let ball = { x: 200, y: 375, vx: 0, vy: 0, r: 12 };
let players = [];
let kickCharge = 0;
let isChargingKick = false;

let joy = { active: false, dx: 0, dy: 0 };
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');

function handleJoyMove(clientX, clientY) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  const maxDist = 42;
  if (dist > maxDist) { dx = (dx / dist) * maxDist; dy = (dy / dist) * maxDist; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.dx = dx / maxDist;
  joy.dy = dy / maxDist;
}

joyZone.addEventListener('pointerdown', e => { joy.active = true; joyZone.setPointerCapture(e.pointerId); handleJoyMove(e.clientX, e.clientY); });
joyZone.addEventListener('pointermove', e => { if (joy.active) handleJoyMove(e.clientX, e.clientY); });
joyZone.addEventListener('pointerup', () => { joy.active = false; joy.dx = 0; joy.dy = 0; joyKnob.style.transform = `translate(0px, 0px)`; });

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && !isChargingKick) isChargingKick = true;
  if (e.code === 'ShiftLeft') triggerDash();
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'Space') { executeKick(); isChargingKick = false; }
});

const btnKick = document.getElementById('btn-kick');
btnKick.addEventListener('pointerdown', e => { e.preventDefault(); isChargingKick = true; kickCharge = 0; });
btnKick.addEventListener('pointerup', e => { e.preventDefault(); if (isChargingKick) { executeKick(); isChargingKick = false; kickCharge = 0; } });

function triggerDash() {
  const me = players[0];
  if (!me || me.dashCd > 0) return;
  me.dashTimer = 12;
  me.dashCd = 90;
}

function executeKick() {
  const me = players[0];
  if (!me) return;
  const dist = Math.hypot(ball.x - me.x, ball.y - me.y);
  if (dist < me.r + ball.r + 22) {
    const angle = Math.atan2(ball.y - me.y, ball.x - me.x);
    const power = kickCharge > 12 ? 15.5 : 9.5;
    ball.vx = Math.cos(angle) * power;
    ball.vy = Math.sin(angle) * power;
    playBeep(kickCharge > 12 ? 220 : 440, 0.08);
  }
}

function launchGame() {
  showScreen('game-screen');
  const rect = document.getElementById('game-screen').getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  field.w = canvas.width;
  field.h = canvas.height;

  if (tournamentState.active) {
    document.getElementById('hud-stage').textContent = tournamentState.isThirdPlaceMatch ? "За 3 место" : tournamentState.rounds[tournamentState.currentRoundIdx];
  } else {
    document.getElementById('hud-stage').textContent = "до 3 голов";
  }

  scoreBlue = 0;
  scoreOrange = 0;
  matchSeconds = 180;
  updateScoreHUD();
  setupPositions();
  startCountdown();
}

function setupPositions() {
  ball.x = field.w / 2;
  ball.y = field.h / 2;
  ball.vx = 0;
  ball.vy = 0;

  const sticker = playerData.activeSticker ? ` ${playerData.activeSticker}` : "";
  players = [
    { x: field.w / 2, y: field.h * 0.65, vx: 0, vy: 0, r: 18, team: 'blue', isUser: true, name: `Ты${sticker}`, dashTimer: 0, dashCd: 0 },
    { x: field.w / 2, y: field.h * 0.35, vx: 0, vy: 0, r: 18, team: 'orange', isUser: false, name: "Алекс", dashTimer: 0, dashCd: 0 }
  ];

  if (selectedMode === 2) {
    players[0].x = field.w * 0.35;
    players.push({ x: field.w * 0.65, y: field.h * 0.68, vx: 0, vy: 0, r: 18, team: 'blue', isUser: false, name: "Макс", dashTimer: 0, dashCd: 0 });
    players[1].x = field.w * 0.35;
    players.push({ x: field.w * 0.65, y: field.h * 0.32, vx: 0, vy: 0, r: 18, team: 'orange', isUser: false, name: "Ден", dashTimer: 0, dashCd: 0 });
  }
}

function startCountdown() {
  gamePaused = true;
  gameActive = true;
  const ov = document.getElementById('countdown-overlay');
  ov.style.display = 'flex';
  let c = 3;
  ov.textContent = c;

  const cdInt = setInterval(() => {
    c--;
    if (c > 0) ov.textContent = c;
    else { clearInterval(cdInt); ov.style.display = 'none'; gamePaused = false; }
  }, 800);

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!gamePaused && gameActive) {
      matchSeconds--;
      updateScoreHUD();
      if (matchSeconds <= 0) finishMatch();
    }
  }, 1000);

  cancelAnimationFrame(animFrame);
  gameLoop();
}

function updateScoreHUD() {
  document.getElementById('hud-score-blue').textContent = scoreBlue;
  document.getElementById('hud-score-orange').textContent = scoreOrange;
  const m = Math.floor(matchSeconds / 60);
  const s = String(matchSeconds % 60).padStart(2, '0');
  document.getElementById('hud-timer').textContent = `${m}:${s}`;
}

function gameLoop() {
  if (!gameActive) return;
  if (!gamePaused) updatePhysics();
  drawField();
  animFrame = requestAnimationFrame(gameLoop);
}

function updatePhysics() {
  if (isChargingKick) kickCharge = Math.min(30, kickCharge + 1);

  const me = players[0];
  let ix = joy.dx;
  let iy = joy.dy;
  if (keys['ArrowLeft'] || keys['KeyA']) ix = -1;
  if (keys['ArrowRight'] || keys['KeyD']) ix = 1;
  if (keys['ArrowUp'] || keys['KeyW']) iy = -1;
  if (keys['ArrowDown'] || keys['KeyS']) iy = 1;

  const len = Math.hypot(ix, iy);
  if (len > 1) { ix /= len; iy /= len; }

  const speed = me.dashTimer > 0 ? 7.5 : 3.8;
  me.vx = ix * speed;
  me.vy = iy * speed;

  const stageBonus = tournamentState.active ? Math.min(0.8, tournamentState.currentRoundIdx * 0.1) : 0;
  const botBaseSpeed = 3.0 + stageBonus;

  for (let i = 1; i < players.length; i++) {
    const bot = players[i];
    const targetY = bot.team === 'orange' ? ball.y - 14 : ball.y + 14;
    const dx = ball.x - bot.x;
    const dy = targetY - bot.y;
    const d = Math.hypot(dx, dy) || 1;
    bot.vx = (dx / d) * botBaseSpeed;
    bot.vy = (dy / d) * botBaseSpeed;

    if (Math.hypot(ball.x - bot.x, ball.y - bot.y) < bot.r + ball.r + 8) {
      const goalY = bot.team === 'orange' ? field.h : 0;
      const ang = Math.atan2(goalY - bot.y, (field.w / 2) - bot.x);
      ball.vx = Math.cos(ang) * 10;
      ball.vy = Math.sin(ang) * 10;
    }
  }

  for (let p of players) {
    if (p.dashTimer > 0) p.dashTimer--;
    if (p.dashCd > 0) p.dashCd--;
    p.x = Math.max(24, Math.min(field.w - 24, p.x + p.vx));
    p.y = Math.max(55, Math.min(field.h - 55, p.y + p.vy));

    const dist = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (dist < p.r + ball.r) {
      const ang = Math.atan2(ball.y - p.y, ball.x - p.x);
      const push = p.dashTimer > 0 ? 11 : 4.5;
      ball.vx = Math.cos(ang) * push;
      ball.vy = Math.sin(ang) * push;
    }
  }

  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.975;
  ball.vy *= 0.975;

  if (ball.x - ball.r < 16) { ball.x = 16 + ball.r; ball.vx *= -0.8; }
  if (ball.x + ball.r > field.w - 16) { ball.x = field.w - 16 - ball.r; ball.vx *= -0.8; }

  const inGoalX = ball.x > (field.w - field.goalW) / 2 && ball.x < (field.w + field.goalW) / 2;
  if (ball.y - ball.r < 48) {
    if (inGoalX) { scoreBlue++; onGoal(); return; }
    else { ball.y = 48 + ball.r; ball.vy *= -0.8; }
  }
  if (ball.y + ball.r > field.h - 48) {
    if (inGoalX) { scoreOrange++; onGoal(); return; }
    else { ball.y = field.h - 48 - ball.r; ball.vy *= -0.8; }
  }
}

function onGoal() {
  updateScoreHUD();
  playBeep(600, 0.25);
  if (scoreBlue >= 3 || scoreOrange >= 3) finishMatch();
  else { setupPositions(); startCountdown(); }
}
function drawField() {
  const stripes = 10;
  const stripeH = field.h / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#46b249' : '#3ea341';
    ctx.fillRect(0, i * stripeH, field.w, stripeH);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 48, field.w - 32, field.h - 96);

  ctx.beginPath();
  ctx.moveTo(16, field.h / 2);
  ctx.lineTo(field.w - 16, field.h / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(field.w / 2, field.h / 2, 56, 0, Math.PI * 2);
  ctx.stroke();

  const gw = field.goalW;
  ctx.strokeRect((field.w - gw * 1.6) / 2, 48, gw * 1.6, 65);
  ctx.strokeRect((field.w - gw * 1.6) / 2, field.h - 48 - 65, gw * 1.6, 65);

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect((field.w - gw) / 2, 24, gw, 24);
  ctx.fillRect((field.w - gw) / 2, field.h - 48, gw, 24);

  for (let p of players) {
    ctx.beginPath();
    ctx.arc(p.x, p.y + 8, p.r + 3, 0, Math.PI * 2);
    ctx.fillStyle = p.team === 'blue' ? 'rgba(37, 99, 235, 0.45)' : 'rgba(249, 115, 22, 0.45)';
    ctx.fill();

    if (p.isUser && isChargingKick) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + 8, p.r + 8, -Math.PI / 2, -Math.PI / 2 + (kickCharge / 30) * Math.PI * 2);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.fillStyle = p.team === 'blue' ? '#1d4ed8' : '#ea580c';
    ctx.fillRect(p.x - 12, p.y - 12, 24, 24);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 12, p.y - 12, 24, 24);

    ctx.font = 'bold 11px sans-serif';
    const textW = ctx.measureText(p.name).width + 12;
    ctx.fillStyle = p.isUser ? '#fff' : 'rgba(0,0,0,0.65)';
    ctx.beginPath();
    ctx.roundRect(p.x - textW / 2, p.y - 34, textW, 17, 8);
    ctx.fill();

    ctx.fillStyle = p.isUser ? '#111' : '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, p.x, p.y - 22);
  }

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();
}

function finishMatch() {
  gameActive = false;
  clearInterval(timerInterval);
  const won = scoreBlue > scoreOrange;

  if (!tournamentState.active) {
    const diff = currentMatchType === 'friends' ? 0 : (won ? 25 : -15);
    playerData.mmr = Math.max(0, playerData.mmr + diff);
    savePlayer();

    showModal(`
      <h2 style="margin:0 0 6px;">${won ? "🎉 ПОБЕДА!" : "😔 ПОРАЖЕНИЕ"}</h2>
      <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
      <p>Рейтинг: <b>${diff >= 0 ? '+' + diff : diff} MMR</b></p>
      <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
    `);
    return;
  }

  const meta = TOURNAMENT_META[tournamentState.type];
  const totalRounds = tournamentState.rounds.length;
  const isSemiFinal = tournamentState.currentRoundIdx === totalRounds - 2;
  const isFinal = tournamentState.currentRoundIdx === totalRounds - 1;

  if (!won && !isSemiFinal && !isFinal && !tournamentState.isThirdPlaceMatch) {
    const stageName = tournamentState.rounds[tournamentState.currentRoundIdx];
    showModal(`
      <h2 style="margin:0 0 6px;">Вылет на стадии ${stageName}</h2>
      <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
      <p style="font-size:13px; color:#64748b;">Из ${tournamentState.registeredPlayers} участников до медалей доходят 4 лучших игрока.</p>
      <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
    `);
    return;
  }

  if (won && !isSemiFinal && !isFinal && !tournamentState.isThirdPlaceMatch) {
    tournamentState.currentRoundIdx++;
    const nextStage = tournamentState.rounds[tournamentState.currentRoundIdx];
    showModal(`
      <h2 style="margin:0 0 6px;">✅ ПРОХОД ДАЛЬШЕ!</h2>
      <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
      <p style="font-size:13px; color:#334155;">Ты прошёл в следующую стадию сетки: <b>${nextStage}</b>!</p>
      <button class="btn btn-yellow" onclick="closeModal(); startMatchmaking('${tournamentState.type}');">Играть ${nextStage}</button>
    `);
    return;
  }

  if (isSemiFinal && !tournamentState.isThirdPlaceMatch) {
    if (won) {
      tournamentState.currentRoundIdx++;
      showModal(`
        <h2 style="margin:0 0 6px;">🔥 ВЫХОД В ФИНАЛ!</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <p style="font-size:13px; color:#334155;">Впереди финал за <b>1-е место</b> и стикер <b>${meta.sticker}</b>!</p>
        <button class="btn btn-yellow" onclick="closeModal(); startMatchmaking('${tournamentState.type}');">Играть Финал</button>
      `);
    } else {
      tournamentState.isThirdPlaceMatch = true;
      showModal(`
        <h2 style="margin:0 0 6px;">⚔️ МАТЧ ЗА 3-Е МЕСТО</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <p style="font-size:13px; color:#334155;">Поражение в полуфинале, но можно забрать <b>бронзу 🥉</b>!</p>
        <button class="btn btn-yellow" onclick="closeModal(); startMatchmaking('${tournamentState.type}');">Играть за 3-е место</button>
      `);
    }
    return;
  }

  if (isFinal && !tournamentState.isThirdPlaceMatch) {
    if (won) {
      playerData.trophies[tournamentState.type].first++;
      playerData.activeSticker = meta.sticker;
      playerData.mmr += meta.mmr[0];
      savePlayer();

      showModal(`
        <h2 style="margin:0 0 6px;">🥇 1 МЕСТО В ТУРНИРЕ!</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <div style="background:#fef9c3; border:1px solid #fde047; padding:12px; border-radius:14px; margin:10px 0;">
          Ты обошёл <b>${tournamentState.registeredPlayers - 1}</b> соперников!<br>
          Получен стикер <b>${meta.sticker}</b> • Всего побед: <b>${playerData.trophies[tournamentState.type].first}</b> • <b>+${meta.mmr[0]} MMR</b>
        </div>
        <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
      `);
    } else {
      playerData.trophies[tournamentState.type].second++;
      playerData.mmr += meta.mmr[1];
      savePlayer();

      showModal(`
        <h2 style="margin:0 0 6px;">🥈 2 МЕСТО В ТУРНИРЕ!</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <p>Серебро в профиле (всего: <b>${playerData.trophies[tournamentState.type].second}</b>) • <b>+${meta.mmr[1]} MMR</b></p>
        <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
      `);
    }
    return;
  }

  if (tournamentState.isThirdPlaceMatch) {
    if (won) {
      playerData.trophies[tournamentState.type].third++;
      playerData.mmr += meta.mmr[2];
      savePlayer();

      showModal(`
        <h2 style="margin:0 0 6px;">🥉 3 МЕСТО В ТУРНИРЕ!</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <p>Бронза в профиле (всего: <b>${playerData.trophies[tournamentState.type].third}</b>) • <b>+${meta.mmr[2]} MMR</b></p>
        <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
      `);
    } else {
      showModal(`
        <h2 style="margin:0 0 6px;">4 МЕСТО В ТУРНИРЕ</h2>
        <div style="font-size:28px; font-weight:900; margin:6px 0;">${scoreBlue} : ${scoreOrange}</div>
        <p style="font-size:13px; color:#64748b;">В этот раз без медали, попробуй снова!</p>
        <button class="btn btn-yellow" onclick="closeModal(); goHome();">В меню</button>
      `);
    }
  }
}

function quitMatch() { gameActive = false; clearInterval(timerInterval); goHome(); }
function toggleSound() { soundEnabled = !soundEnabled; document.getElementById('btn-sound').textContent = soundEnabled ? "🔊" : "🔇"; }

function playBeep(freq, dur) {
  if (!soundEnabled) return;
  try {
    const actx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = actx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(actx.destination);
    osc.start();
    osc.stop(actx.currentTime + dur);
  } catch (e) {}
}

updateProfileUI();
