import { loadLevelPack } from './levels.js';
import { BIKES, createBike, stepBike, speedKmh, consumeEvents } from './physics.js';
import { GameRenderer, HeroRenderer } from './render.js';
import { ProgressStore } from './storage.js';
import { defaultProgress } from './progress.js';
import { GameAudio } from './audio.js';
import { mapKeyboardInput, mapKeypadInput, isClassicKeyCode } from './input.js';
import { CHANNEL, FEATURES } from './config.js';
import {
  initTelegram,
  getTelegramUser,
  haptics,
  shareResult,
  isTelegram,
  getInitData,
} from './telegram.js';

const SHARE_BOT_URL = 'https://t.me/gdtrtma_bot';

const LEAGUES = [
  {
    key: 'easy',
    label: 'EASY',
    ru: 'Легкая лига',
    cc: 100,
    bikeId: 'b100',
    color: '#c8ff49',
    summary: '100cc · Enduro',
    text: 'Спокойные склоны и широкие приземления. Здесь учат не бояться газа.',
  },
  {
    key: 'medium',
    label: 'MEDIUM',
    ru: 'Средняя лига',
    cc: 175,
    bikeId: 'b175',
    color: '#ffb454',
    summary: '175cc · Cross',
    text: 'Длинные подъемы, резкие перепады и первые настоящие прыжки.',
  },
  {
    key: 'hard',
    label: 'HARD',
    ru: 'Жесткая лига',
    cc: 220,
    bikeId: 'b220',
    color: '#ff6f59',
    summary: '220cc · Rally',
    text: 'Узкие гребни, слепые спуски и трассы, где ошибка стоит заезда.',
  },
];

const TIPS = [
  'На крутом подъеме держи газ и отклоняйся назад — переднее колесо должно пройти вершину.',
  'Перед резким уступом приподними переднее колесо. Заднее колесо само найдет опору.',
  'В воздухе наклон крутит байк. Выровняй его до приземления — иначе шлем встретит грунт.',
  'На спуске наклонись вперед: так переднее колесо не потеряет контакт с трассой.',
  'Тормоз — не кнопка «стоп». Коротко прижми его перед вершиной, чтобы не улететь в небо.',
  'Если потерял скорость на склоне, не жми газ в стену. Откатись назад и атакуй с разгона.',
];

const FIXED_STEP = 1 / 120;
const appEl = document.getElementById('app');
const els = {
  screens: document.getElementById('screens'),
  topbar: document.getElementById('topbar'),
  navBack: document.getElementById('nav-back'),
  brand: document.getElementById('brand'),
  screenHome: document.getElementById('screen-home'),
  screenTracks: document.getElementById('screen-tracks'),
  game: document.getElementById('game'),
  gameCanvas: document.getElementById('game-canvas'),
  heroCanvas: document.getElementById('hero-canvas'),
  continueCard: document.getElementById('continue-card'),
  continueIndex: document.getElementById('continue-index'),
  continueName: document.getElementById('continue-name'),
  continueMeta: document.getElementById('continue-meta'),
  continuePlay: document.getElementById('continue-play'),
  continueRoute: document.getElementById('continue-route'),
  chooseTrack: document.getElementById('choose-track'),
  howToPlay: document.getElementById('how-to-play'),
  statFinished: document.getElementById('stat-finished'),
  statRecords: document.getElementById('stat-records'),
  statBike: document.getElementById('stat-bike'),
  garageNote: document.getElementById('garage-note'),
  bikeRail: document.getElementById('bike-rail'),
  leagueTabs: document.getElementById('league-tabs'),
  leagueSummary: document.getElementById('league-summary'),
  leagueLabel: document.getElementById('league-label'),
  leagueTitle: document.getElementById('league-title'),
  leagueText: document.getElementById('league-text'),
  leaguePercent: document.getElementById('league-percent'),
  leagueTracks: document.getElementById('league-tracks'),
  leagueRing: document.getElementById('league-ring'),
  trackList: document.getElementById('track-list'),
  profileChip: document.getElementById('profile-chip'),
  profileName: document.getElementById('profile-name'),
  profileAvatar: document.getElementById('profile-avatar'),
  profileBigAvatar: document.getElementById('profile-big-avatar'),
  profileTitle: document.getElementById('profile-title'),
  profileHandle: document.getElementById('profile-handle'),
  profileFinished: document.getElementById('profile-finished'),
  profileRecords: document.getElementById('profile-records'),
  profilePercent: document.getElementById('profile-percent'),
  profileSyncNote: document.getElementById('profile-sync-note'),
  profileClose: document.getElementById('profile-close'),
  soundToggle: document.getElementById('sound-toggle'),
  hudLeague: document.getElementById('hud-league'),
  hudTrackName: document.getElementById('hud-track-name'),
  hudTime: document.getElementById('hud-time'),
  hudBest: document.getElementById('hud-best'),
  hudSpeed: document.getElementById('hud-speed'),
  hudAir: document.getElementById('hud-air'),
  airChip: document.getElementById('air-chip'),
  raceProgressFill: document.getElementById('race-progress-fill'),
  raceProgressDot: document.getElementById('race-progress-dot'),
  countdown: document.getElementById('countdown'),
  countdownValue: document.getElementById('countdown-value'),
  countdownLabel: document.getElementById('countdown-label'),
  hudToast: document.getElementById('hud-toast'),
  gamePause: document.getElementById('game-pause'),
  modalPause: document.getElementById('modal-pause'),
  modalFinish: document.getElementById('modal-finish'),
  modalCrash: document.getElementById('modal-crash'),
  modalHelp: document.getElementById('modal-help'),
  modalProfile: document.getElementById('modal-profile'),
  pauseCode: document.getElementById('pause-code'),
  pauseTitle: document.getElementById('pause-title'),
  pauseTrack: document.getElementById('pause-track'),
  pauseTime: document.getElementById('pause-time'),
  pauseProgress: document.getElementById('pause-progress'),
  pauseSpeed: document.getElementById('pause-speed'),
  pauseResume: document.getElementById('pause-resume'),
  pauseRestart: document.getElementById('pause-restart'),
  pauseExit: document.getElementById('pause-exit'),
  pauseHelp: document.getElementById('pause-help'),
  finishEyebrow: document.getElementById('finish-eyebrow'),
  finishRecord: document.getElementById('finish-record'),
  finishTitle: document.getElementById('finish-title'),
  finishTrack: document.getElementById('finish-track'),
  finishTime: document.getElementById('finish-time'),
  finishDelta: document.getElementById('finish-delta'),
  finishTop: document.getElementById('finish-top'),
  finishAir: document.getElementById('finish-air'),
  finishDist: document.getElementById('finish-dist'),
  finishNext: document.getElementById('finish-next'),
  finishReplay: document.getElementById('finish-replay'),
  finishShare: document.getElementById('finish-share'),
  finishTracks: document.getElementById('finish-tracks'),
  crashCode: document.getElementById('crash-code'),
  crashTitle: document.getElementById('crash-title'),
  crashTip: document.getElementById('crash-tip'),
  crashProgress: document.getElementById('crash-progress'),
  crashTime: document.getElementById('crash-time'),
  crashRetry: document.getElementById('crash-retry'),
  crashTracks: document.getElementById('crash-tracks'),
  crashHome: document.getElementById('crash-home'),
  helpClose: document.getElementById('help-close'),
  modalHelpClose: document.querySelector('[data-close="modal-help"]'),
  modalProfileClose: document.querySelector('[data-close="modal-profile"]'),
  toast: document.getElementById('app-toast'),
  keyboardHintClassic: document.getElementById('keyboard-hint-classic'),
};

const state = {
  pack: null,
  screen: 'home',
  league: 0,
  selectedBikeId: null,
  user: getTelegramUser(),
  progress: defaultProgress(),
  hero: null,
  gameView: null,
  race: null,
  helpReturn: null,
};

const store = new ProgressStore();
const audio = new GameAudio();
const pressedPointers = new Map();
const pressedKeypad = new Map();
const keyboardKeys = new Set();

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatTime(ms, precise = true) {
  const safe = Math.max(0, Number(ms) || 0);
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor(safe / 1000) % 60;
  const centiseconds = Math.floor(safe / 10) % 100;
  return `${minutes}:${pad(seconds)}${precise ? `.${pad(centiseconds)}` : ''}`;
}

function formatShort(ms) {
  if (!ms) return '—';
  return formatTime(ms);
}

function formatMeters(track) {
  return `${Math.round(track.raceLength)} м`;
}

function formatElevation(track) {
  return `${Math.round(track.bounds.maxY - track.bounds.minY)} м`;
}

function getBike(id) {
  return BIKES.find((bike) => bike.id === id) || BIKES[0];
}

function leagueForTrack(track) {
  return LEAGUES[track.league] || LEAGUES[0];
}

function getTrackBike(track) {
  if (state.selectedBikeId) return getBike(state.selectedBikeId);
  return getBike(leagueForTrack(track).bikeId);
}

function isBikeUnlocked(bike) {
  if (bike.id === 'b325') return completedCount() >= 30;
  return true;
}

function trackById(id) {
  return state.pack?.tracks.find((track) => track.id === id) || null;
}

function nextUnfinishedTrack() {
  if (!state.pack) return null;
  return (
    state.pack.tracks.find((track) => !state.progress.finished[track.id]) ||
    trackById(state.progress.lastTrack) ||
    state.pack.tracks[0]
  );
}

function nextTrackAfter(track) {
  const tracks = state.pack?.tracks || [];
  const index = tracks.indexOf(track);
  if (index < 0 || index >= tracks.length - 1) return null;
  return tracks[index + 1];
}

function getDoneCount(leagueIndex) {
  if (!state.pack) return 0;
  return state.pack.leagues[leagueIndex].tracks.filter((track) => state.progress.finished[track.id]).length;
}

function getLegacyBest(track) {
  return state.progress.best[track.id] || null;
}

function getBikeBest(track, bikeId) {
  return state.progress.bikeBest?.[bikeId]?.[track.id] || null;
}

function getBest(track) {
  let best = getLegacyBest(track) ?? Infinity;
  for (const times of Object.values(state.progress.bikeBest || {})) {
    if (times[track.id]) best = Math.min(best, times[track.id]);
  }
  return Number.isFinite(best) ? best : null;
}

function completedCount() {
  if (!state.pack) return Object.keys(state.progress.finished).length;
  return state.pack.tracks.filter((track) => state.progress.finished[track.id]).length;
}

function recordCount() {
  if (!state.pack) {
    const ids = new Set(Object.keys(state.progress.best));
    for (const times of Object.values(state.progress.bikeBest || {})) {
      for (const id of Object.keys(times)) ids.add(id);
    }
    return ids.size;
  }
  return state.pack.tracks.filter((track) => getBest(track)).length;
}

function sparkline(track, width = 320, height = 31, options = {}) {
  const profile = track.profile;
  const padX = options.padX ?? 3;
  const padY = options.padY ?? 4;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const points = profile.map((value, index) => {
    const x = padX + (innerW * index) / (profile.length - 1);
    const y = padY + value * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${points.join(' L ')}`;
  const area = `${line} L ${width - padX},${height} L ${padX},${height} Z`;
  const color = options.color || 'var(--acid)';
  const fill = options.fill || 'rgba(200, 255, 73, 0.09)';
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${area}" fill="${fill}"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="${options.strokeWidth || 1.2}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="${padX}" y1="0" x2="${padX}" y2="${height}" stroke="${color}" stroke-opacity=".28" vector-effect="non-scaling-stroke"/>
    <line x1="${width - padX}" y1="0" x2="${width - padX}" y2="${height}" stroke="${color}" stroke-opacity=".28" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

function bikeSilhouette() {
  return `<svg viewBox="0 0 110 58" aria-hidden="true">
    <circle cx="21" cy="43" r="10.5"/><circle cx="88" cy="43" r="10.5"/>
    <path d="M21 43 48 25l15 18H21Zm27-18 15-6 13 12M48 25l-3-9h12m4 24 8-15h8M63 25l14 18M31 26h13"/>
  </svg>`;
}

function updateProfileUI() {
  const user = state.user;
  const first = user.firstName || 'Гонщик';
  const initials = `${first[0] || 'G'}${(user.lastName || 'D')[0] || 'D'}`.toUpperCase();
  els.profileName.textContent = first;
  els.profileAvatar.textContent = initials;
  els.profileBigAvatar.textContent = initials;
  els.profileTitle.textContent = `${first}${user.lastName ? ` ${user.lastName}` : ''}`;
  els.profileHandle.textContent = user.username
    ? `@${user.username}`
    : isTelegram
      ? 'Telegram pilot'
      : 'Локальный профиль';
  if (els.profileSyncNote) {
    const channelNote = CHANNEL === 'testflight1'
      ? 'TESTFLIGHT 1 · API/DB. '
      : CHANNEL === 'testflight2'
        ? 'TESTFLIGHT 2 · UI. '
        : '';
    if (store.remoteAuthReady) {
      els.profileSyncNote.textContent = `${channelNote}Прогресс: этот браузер, Telegram CloudStorage и Cloudflare D1.`;
    } else if (isTelegram) {
      els.profileSyncNote.textContent = `${channelNote}Прогресс: этот браузер и Telegram CloudStorage. D1-синхронизация ждёт привязки бота.`;
    } else {
      els.profileSyncNote.textContent = `${channelNote}Прогресс сохраняется в этом браузере (localStorage).`;
    }
  }
}

function refreshHome() {
  if (!state.pack) return;
  const track = nextUnfinishedTrack();
  if (!track) return;
  const done = completedCount();
  const records = recordCount();
  const league = leagueForTrack(track);
  const best = getBest(track);

  els.continueCard.dataset.trackId = track.id;
  const allDone = done === 30;
  document.getElementById('continue-label').textContent = allDone ? 'Кампания пройдена' : 'Продолжить кампанию';
  els.continueIndex.textContent = allDone ? '30 / 30' : `${league.label} ${pad(track.number)}`;
  els.continueName.textContent = track.name;
  els.continueRoute.innerHTML = sparkline(track, 360, 31, {
    color: 'rgba(200, 255, 73, 0.9)',
    fill: 'rgba(200, 255, 73, 0.06)',
    padX: 2,
  });

  els.statFinished.innerHTML = `${done}<span>/30</span>`;
  els.statRecords.textContent = records;
  const activeBike = state.selectedBikeId ? getBike(state.selectedBikeId) : getBike(league.bikeId);
  els.statBike.innerHTML = `${activeBike.cc}<span>cc</span>`;
  els.continueMeta.textContent = `${activeBike.cc}cc · ${formatMeters(track)} · лучший заезд ${best ? formatTime(best) : '—'}`;
  els.garageNote.textContent = `${BIKES.filter(isBikeUnlocked).length} / 4 открыто`;

  els.bikeRail.innerHTML = BIKES.map((bike) => {
    const unlocked = isBikeUnlocked(bike);
    const selected = state.selectedBikeId === bike.id;
    const badge = bike.id === 'b325' ? 'PROTO' : bike.id === 'b220' ? 'HARD' : bike.id === 'b175' ? 'MEDIUM' : 'EASY';
    return `<button class="bike-card${unlocked ? '' : ' is-locked'}${selected ? ' is-selected' : ''}" type="button" data-bike="${bike.id}" style="--bike-color:${bike.color}" ${unlocked ? '' : 'aria-disabled="true"'}>
      <div class="bike-card-top"><span class="bike-cc">${bike.cc}<span>cc</span></span><span class="bike-badge">${badge}</span></div>
      <p class="bike-name">${bike.name}</p>
      <p class="bike-sub">${bike.subtitle}</p>
      <div class="bike-silhouette">${bikeSilhouette()}</div>
      ${unlocked ? '' : `<span class="bike-lock"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>30 трасс</span>`}
    </button>`;
  }).join('');

  els.bikeRail.querySelectorAll('[data-bike]').forEach((button) => {
    button.addEventListener('click', () => {
      const bike = getBike(button.dataset.bike);
      if (!isBikeUnlocked(bike)) {
        showToast('Прототип откроется после 30 трасс');
        return;
      }
      state.selectedBikeId = state.selectedBikeId === bike.id ? null : bike.id;
      haptics.tap();
      refreshHome();
    });
  });
}

function renderLeagueTabs() {
  els.leagueTabs.innerHTML = LEAGUES.map((league, index) => {
    const done = getDoneCount(index);
    return `<button class="league-tab${state.league === index ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.league === index}" data-league="${index}" style="--league-color:${league.color}">
      <span class="tab-cc">${league.cc}cc</span>
      <span class="tab-name">${league.label}</span>
      <span class="tab-count">${done}/10</span>
    </button>`;
  }).join('');
  els.leagueTabs.querySelectorAll('[data-league]').forEach((button) => {
    button.addEventListener('click', () => {
      state.league = Number(button.dataset.league);
      haptics.tap();
      refreshTracks();
    });
  });
}

function refreshTracks() {
  if (!state.pack) return;
  renderLeagueTabs();
  const league = LEAGUES[state.league];
  const tracks = state.pack.leagues[state.league].tracks;
  const done = getDoneCount(state.league);
  const percent = Math.round((done / tracks.length) * 100);

  els.leagueSummary.style.setProperty('--league-color', league.color);
  els.leagueLabel.textContent = league.ru;
  els.leagueTitle.textContent = league.summary;
  els.leagueText.textContent = league.text;
  els.leaguePercent.textContent = `${percent}%`;
  els.leagueTracks.textContent = `${done} / ${tracks.length}`;
  els.leagueRing.style.setProperty('--progress', `${percent}%`);
  els.leagueRing.style.setProperty('--league-color', league.color);

  els.trackList.innerHTML = tracks.map((track) => {
    const best = getBest(track);
    const isDone = Boolean(state.progress.finished[track.id]);
    return `<button class="track-row${isDone ? ' is-done is-best' : ''}" type="button" data-track="${track.id}" style="--league-color:${league.color}">
      <span class="track-number">${pad(track.number)}</span>
      <span class="track-spark">${sparkline(track, 58, 26, { color: league.color, fill: 'rgba(200,255,73,.04)', padX: 1, padY: 3, strokeWidth: 1 })}</span>
      <span class="track-info"><b>${escapeHtml(track.name)}</b><small>${formatMeters(track)} · перепад ${formatElevation(track)}</small></span>
      <span class="track-record"><b>${best ? formatTime(best) : '—'}</b><span class="${isDone ? 'done-mark' : ''}">${isDone ? 'ПРОЙДЕНА' : 'ЗАЕЗД'}</span></span>
      <span class="track-chevron">›</span>
    </button>`;
  }).join('');

  els.trackList.querySelectorAll('[data-track]').forEach((button) => {
    button.addEventListener('click', () => {
      const track = trackById(button.dataset.track);
      if (track) startRace(track);
    });
  });
}

function showScreen(name) {
  state.screen = name;
  appEl.dataset.screen = name;
  const isHome = name === 'home';
  els.screenHome.classList.toggle('is-active', isHome);
  els.screenTracks.classList.toggle('is-active', name === 'tracks');
  els.navBack.hidden = isHome;
  els.screens.hidden = false;
  els.game.hidden = true;
  els.screens.scrollTop = 0;
  if (isHome) {
    refreshHome();
    requestAnimationFrame(() => state.hero?.resize());
  } else {
    refreshTracks();
  }
}

function showGame() {
  appEl.dataset.screen = 'game';
  els.game.hidden = false;
  els.screens.hidden = true;
  state.gameView.resize();
}

function hideGame() {
  els.game.hidden = true;
  els.screens.hidden = false;
}

function openModal(id, options = {}) {
  const modal = $(id);
  if (!modal) return;
  if (options.exclusive !== false) {
    document.querySelectorAll('.modal-scrim').forEach((scrim) => {
      if (scrim.id !== id && !(id === 'modal-help' && scrim.id === 'modal-pause') && !(id === 'modal-help' && scrim.id === 'modal-profile')) {
        scrim.hidden = true;
      }
    });
  }
  modal.hidden = false;
  const focusable = modal.querySelector('button');
  if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 40);
}

function closeModal(id) {
  const modal = $(id);
  if (modal) modal.hidden = true;
}

function closeAllModals() {
  document.querySelectorAll('.modal-scrim').forEach((scrim) => {
    scrim.hidden = true;
  });
}

function showToast(text, ms = 2200) {
  if (!els.toast) return;
  els.toast.textContent = text;
  els.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, ms);
}

function socialShare() {
  const race = state.race;
  if (!race?.result) return;
  const track = race.track;
  const time = formatTime(race.result.time);
  const text = `Прошёл «${track.name}» за ${time} в Gravity Defied. 30 оригинальных трасс в Telegram.`;
  const url = isTelegram || getInitData() ? SHARE_BOT_URL : `${location.origin}${location.pathname}`;
  haptics.tap();
  shareResult(text, url);
}

function updateHud(force = false) {
  const race = state.race;
  if (!race?.bike) return;
  const bike = race.bike;
  const track = race.track;
  const timeText = formatTime(bike.elapsed * 1000);
  if (force || timeText !== els.hudTime.textContent) els.hudTime.textContent = timeText;
  const progress = Math.max(0, Math.min(1, (bike.x - track.startX) / Math.max(1, track.finishX - track.startX)));
  els.raceProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
  els.raceProgressDot.style.left = `${(progress * 100).toFixed(2)}%`;
  els.hudSpeed.textContent = String(speedKmh(bike));
  els.hudAir.textContent = bike.airTime.toFixed(1);
  const airborne = !bike.onGround && bike.airTime > 0.22 && !bike.crashed;
  els.airChip.classList.toggle('is-active', airborne);
  const best = getBikeBest(track, bike.spec.id);
  const bestText = best ? `BEST ${formatTime(best)}` : 'BEST —';
  if (bestText !== els.hudBest.textContent) els.hudBest.textContent = bestText;
}

function startRace(track) {
  if (!track) return;
  if (state.race) {
    clearTimeout(state.race.finishModalTimer);
    clearTimeout(state.race.crashModalTimer);
  }
  pressedPointers.clear();
  pressedKeypad.clear();
  keyboardKeys.clear();
  refreshControlClasses();
  const bikeSpec = getTrackBike(track);
  const bike = createBike(track, bikeSpec);
  state.race = {
    track,
    bike,
    bikeSpec,
    phase: 'countdown',
    finishShown: false,
    crashShown: false,
    paused: false,
    accumulator: 0,
    countdown: 0,
    countdownStage: null,
    crashAt: 0,
    finishAt: 0,
    result: null,
    startedOnce: false,
    lastFrame: performance.now(),
  };
  store.setLastTrack(track.id);
  state.progress = store.get();
  state.league = track.league;
  closeAllModals();
  els.game.hidden = false;
  els.screens.hidden = true;
  appEl.dataset.screen = 'game';
  state.gameView.resize();
  state.gameView.setTrack(track, bike);
  updateGameAnchor();
  const league = leagueForTrack(track);
  els.hudLeague.textContent = state.selectedBikeId === 'b325'
    ? `PROTOTYPE · ${league.label} ${pad(track.number)}`
    : `${league.label} · ${pad(track.number)}`;
  els.hudTrackName.textContent = track.name;
  els.hudTime.textContent = '0:00.00';
  const initialBest = getBikeBest(track, bike.spec.id);
  els.hudBest.textContent = initialBest ? `BEST ${formatTime(initialBest)}` : 'BEST —';
  els.hudSpeed.textContent = '0';
  els.hudAir.textContent = '0.0';
  els.raceProgressFill.style.width = '0%';
  els.raceProgressDot.style.left = '0%';
  els.airChip.classList.remove('is-active');
  els.countdown.hidden = false;
  els.countdown.classList.remove('is-go', 'is-tick');
  els.countdownValue.textContent = '3';
  els.countdownLabel.textContent = 'ПОЕХАЛИ';
  els.hudToast.hidden = true;
  audio.ensure();
  audio.stopEngine();
  haptics.impact('light');
  raceLoopStart();
}

function raceLoopStart() {
  if (state.race) state.race.lastFrame = performance.now();
}

function togglePause(force) {
  const race = state.race;
  if (!race) return;
  const shouldPause = force ?? !race.paused;
  if (shouldPause && race.phase === 'finished') return;
  race.paused = shouldPause;
  if (shouldPause) {
    pressedPointers.clear();
    pressedKeypad.clear();
    refreshControlClasses();
    audio.stopEngine();
    haptics.tap();
    els.pauseCode.textContent = `${leagueForTrack(race.track).label} ${pad(race.track.number)}`;
    els.pauseTrack.textContent = `${race.track.name} · ${race.bikeSpec.cc}cc`;
    els.pauseTime.textContent = formatTime(race.bike.elapsed * 1000);
    const progress = Math.max(0, Math.min(1, (race.bike.x - race.track.startX) / Math.max(1, race.track.finishX - race.track.startX)));
    els.pauseProgress.textContent = `${Math.round(progress * 100)}%`;
    els.pauseSpeed.textContent = String(speedKmh(race.bike));
    openModal('modal-pause');
    state.gameView.render(race.bike, { paused: true });
  } else {
    closeModal('modal-pause');
    race.accumulator = 0;
    audio.startEngine();
  }
}

function resumeRace() {
  const race = state.race;
  if (!race) return;
  if (race.phase === 'countdown') {
    closeModal('modal-pause');
    race.paused = false;
    return;
  }
  togglePause(false);
}

function exitRace(target = 'tracks') {
  pressedPointers.clear();
  pressedKeypad.clear();
  keyboardKeys.clear();
  refreshControlClasses();
  if (state.race) {
    clearTimeout(state.race.finishModalTimer);
    clearTimeout(state.race.crashModalTimer);
    state.race.phase = 'exited';
    state.race = null;
  }
  audio.stopEngine();
  closeAllModals();
  hideGame();
  showScreen(target);
}

function restartRace() {
  if (!state.race) return;
  const track = state.race.track;
  startRace(track);
}

function finishRace() {
  const race = state.race;
  if (!race || race.result) return;
  const track = race.track;
  const timeMs = Math.max(1, Math.round(race.bike.elapsed * 1000));
  const record = store.recordFinish(track.id, timeMs, race.bikeSpec.id);
  state.progress = store.get();
  race.result = { ...record, track };
  race.phase = 'finished';
  audio.stopEngine();
  audio.finish();
  haptics.success();
  const bikeBest = getBikeBest(track, race.bikeSpec.id);
  els.hudBest.textContent = bikeBest ? `BEST ${formatTime(bikeBest)}` : 'BEST —';
  els.finishTrack.textContent = `${leagueForTrack(track).label} ${pad(track.number)} · ${track.name} · ${race.bikeSpec.cc}cc`;
  els.finishTime.textContent = formatTime(record.time);
  els.finishRecord.hidden = !record.isRecord;
  els.finishEyebrow.textContent = record.isRecord ? (record.previous ? 'Новый рекорд' : 'Первый финиш') : 'Финиш';
  els.finishTitle.textContent = record.isRecord ? (record.previous ? 'Рекорд.' : 'Финиш.') : 'Чисто.';
  if (record.previous) {
    const delta = (record.time - record.previous) / 1000;
    els.finishDelta.textContent = record.isRecord
      ? `Лучше на ${Math.abs(delta).toFixed(2)} с`
      : `До рекорда ${delta.toFixed(2)} с`;
  } else {
    els.finishDelta.textContent = 'Первый заезд на этом байке';
  }
  els.finishTop.textContent = String(speedKmh({ ...race.bike, vx: race.bike.topSpeed, vy: 0 }));
  els.finishAir.textContent = race.bike.airTime.toFixed(1);
  els.finishDist.textContent = String(Math.round(race.track.raceLength));
  const next = nextTrackAfter(track);
  els.finishNext.textContent = next ? 'Следующая трасса' : 'К списку трасс';
  els.finishNext.dataset.next = next?.id || '';
  clearTimeout(race.finishModalTimer);
  race.finishModalTimer = setTimeout(() => {
    if (state.race !== race || race.phase !== 'finished' || race.finishShown) return;
    race.finishShown = true;
    showFinishModal();
  }, 780);
  refreshHome();
  refreshTracks();
}

function showFinishModal() {
  if (!state.race?.result) return;
  openModal('modal-finish');
}

function crashRace() {
  const race = state.race;
  if (!race || race.phase === 'crashed') return;
  if (FEATURES.finishWinsAfterCrash && (race.phase === 'finished' || race.result)) return;
  race.phase = 'crashed';
  race.crashAt = performance.now();
  audio.stopEngine();
  audio.crash();
  haptics.error();
  const progress = Math.max(0, Math.min(1, (race.bike.x - race.track.startX) / Math.max(1, race.track.finishX - race.track.startX)));
  els.crashCode.textContent = `${leagueForTrack(race.track).label} ${pad(race.track.number)}`;
  els.crashProgress.textContent = `${Math.round(progress * 100)}%`;
  els.crashTime.textContent = formatTime(race.bike.elapsed * 1000);
  els.crashTip.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  clearTimeout(race.crashModalTimer);
  race.crashModalTimer = setTimeout(() => {
    if (state.race !== race || race.phase !== 'crashed' || race.crashShown) return;
    race.crashShown = true;
    showCrashModal();
  }, 1050);
}

function showCrashModal() {
  if (state.race?.phase !== 'crashed') return;
  openModal('modal-crash');
}

function updateCountdown(dt) {
  const race = state.race;
  if (!race) return;
  race.countdown += dt;
  let stage;
  let value;
  if (race.countdown < 0.85) {
    stage = '3';
    value = '3';
  } else if (race.countdown < 1.65) {
    stage = '2';
    value = '2';
  } else if (race.countdown < 2.45) {
    stage = '1';
    value = '1';
  } else if (race.countdown < 3.15) {
    stage = 'go';
    value = 'ПОЕХАЛИ';
  } else {
    startCountdownGo();
    return;
  }
  if (stage !== race.countdownStage) {
    race.countdownStage = stage;
    if (stage === 'go') {
      els.countdown.classList.add('is-go');
      els.countdownValue.textContent = 'ПОЕХАЛИ';
      els.countdownLabel.textContent = '';
      audio.countdown(true);
      haptics.impact('heavy');
    } else {
      els.countdown.classList.remove('is-go', 'is-tick');
      els.countdownValue.textContent = value;
      els.countdownLabel.textContent = 'ПОЕХАЛИ';
      // Restart the CSS tick animation.
      void els.countdown.offsetWidth;
      els.countdown.classList.add('is-tick');
      audio.countdown(false);
      haptics.impact('light');
    }
  }
}

function startCountdownGo() {
  const race = state.race;
  if (!race) return;
  race.phase = 'racing';
  race.countdown = 0;
  race.accumulator = 0;
  race.bike.elapsed = 0;
  race.bike.topSpeed = 0;
  race.bike.airTime = 0;
  race.bike.distance = 0;
  els.countdown.hidden = true;
  els.countdown.classList.remove('is-go', 'is-tick');
  audio.startEngine();
  haptics.impact('medium');
  race.lastFrame = performance.now();
}

function readInput() {
  const keyboard = mapKeyboardInput(keyboardKeys, state.progress.classicKeys);
  const pad = mapKeypadInput(new Set(pressedKeypad.values()));
  const throttle = keyboard.throttle || pad.throttle || pressedPointersIn('throttle');
  const brake = keyboard.brake || pad.brake || pressedPointersIn('brake');
  const back = keyboard.lean < 0 || pad.lean < 0 || pressedPointersIn('leanBack');
  const forward = keyboard.lean > 0 || pad.lean > 0 || pressedPointersIn('leanForward');
  return {
    throttle: throttle ? 1 : 0,
    brake: brake ? 1 : 0,
    lean: (forward ? 1 : 0) - (back ? 1 : 0),
  };
}

function pressedPointersIn(control) {
  for (const value of pressedPointers.values()) {
    if (value === control) return true;
  }
  return false;
}

function processRaceEvents(events) {
  if (!state.race) return;
  state.gameView.addEvents(events);
  for (const event of events) {
    if (event.type === 'finish' && !state.race.result) {
      finishRace();
      state.race.finishAt = performance.now();
    } else if (event.type === 'crash' && state.race.phase !== 'crashed') {
      // UI candidate: crossing the finish line is final. Keep the ragdoll
      // visual (addEvents above), but do not replace the finish screen with
      // a crash screen or error haptic.
      if (FEATURES.finishWinsAfterCrash && state.race.phase === 'finished') continue;
      crashRace();
    }
  }
}

function stepRace(dt) {
  const race = state.race;
  if (!race) return;
  if (race.phase === 'countdown') {
    updateCountdown(dt);
    return;
  }
  if (race.phase === 'crashed') {
    // The crash is already recorded. Never call the fixed-point solver again:
    // its collision-resolution do/while can in rare poses keep running after
    // the rider is down, freezing the WebView before the result panel shows.
    // Keep only the lightweight ragdoll/particle animation.
    state.gameView.update(dt, race.bike);
    updateHud();
    if (!race.crashShown && performance.now() - race.crashAt > 1050) {
      race.crashShown = true;
      showCrashModal();
    }
    return;
  }

  if (race.phase === 'finished') {
    // Let the bike coast briefly before the result panel appears.
    race.accumulator += Math.min(dt, 0.05);
    let guard = 0;
    while (race.accumulator >= FIXED_STEP && guard < 6) {
      stepBike(race.bike, FIXED_STEP, { throttle: 0, brake: 0, lean: 0 });
      processRaceEvents(consumeEvents(race.bike));
      race.accumulator -= FIXED_STEP;
      guard += 1;
    }
    state.gameView.update(dt, race.bike);
    updateHud();
    if (!race.finishShown && performance.now() - race.finishAt > 780) {
      race.finishShown = true;
      showFinishModal();
    }
    return;
  }

  if (race.phase !== 'racing') return;
  const input = readInput();
  race.accumulator += Math.min(dt, 0.05);
  let steps = 0;
  while (race.accumulator >= FIXED_STEP && steps < 8) {
    stepBike(race.bike, FIXED_STEP, input);
    processRaceEvents(consumeEvents(race.bike));
    race.accumulator -= FIXED_STEP;
    steps += 1;
    if (race.phase !== 'racing') break;
  }
  state.gameView.update(dt, race.bike);
  updateHud();
  audio.update(Math.hypot(race.bike.vx, race.bike.vy), input.throttle, race.bike.onGround);
  if (race.phase === 'crashed' && !race.crashShown && performance.now() - race.crashAt > 1050) {
    race.crashShown = true;
    showCrashModal();
  }
  if (race.phase === 'finished' && !race.finishShown && performance.now() - race.finishAt > 780) {
    race.finishShown = true;
    showFinishModal();
  }
}

let lastFrameNow = 0;
let frameAccumulator = 0;
const FRAME_BUDGET = 1000 / 60 - 0.5;

function frame(now) {
  // Cap high-refresh phones at ~60 fps; the 2D canvas does not need 90-120
  // full-screen paints per second. The accumulator avoids half-rate drops on
  // 90 Hz screens.
  if (!lastFrameNow) {
    lastFrameNow = now;
    requestAnimationFrame(frame);
    return;
  }
  frameAccumulator += Math.min(100, Math.max(0, now - lastFrameNow));
  lastFrameNow = now;
  if (frameAccumulator < FRAME_BUDGET) {
    requestAnimationFrame(frame);
    return;
  }
  frameAccumulator = frameAccumulator > 100 ? 0 : frameAccumulator - FRAME_BUDGET;

  const race = state.race;
  if (race && !els.game.hidden) {
    const dt = Math.min(0.05, Math.max(0, (now - race.lastFrame) / 1000));
    race.lastFrame = now;
    if (!race.paused && !race.finishShown && !race.crashShown) {
      stepRace(dt);
      state.gameView.render(race.bike);
    }
    // Paused/finished/crashed frames are painted once; do not burn the canvas
    // behind a modal that already covers it.
  } else if (state.screen === 'home' && state.hero) {
    const last = state.heroLast || now;
    if (now - last >= 30) {
      state.heroLast = now;
      state.hero.render(Math.min(0.05, (now - last) / 1000));
    }
  }
  requestAnimationFrame(frame);
}

function setupControls() {
  document.querySelectorAll('[data-control]').forEach((button) => {
    const control = button.dataset.control;
    const release = (event) => {
      if (!pressedPointers.has(event.pointerId)) return;
      pressedPointers.delete(event.pointerId);
      refreshControlClasses();
    };
    button.addEventListener('pointerdown', (event) => {
      if (!state.race || state.race.paused) return;
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      pressedPointers.set(event.pointerId, control);
      button.classList.add('is-pressed');
      audio.ensure();
      if (control === 'throttle') haptics.tap();
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  });

  document.querySelectorAll('[data-keypad-key]').forEach((button) => {
    const digit = button.dataset.keypadKey;
    const release = (event) => {
      if (!pressedKeypad.has(event.pointerId)) return;
      pressedKeypad.delete(event.pointerId);
      refreshControlClasses();
    };
    button.addEventListener('pointerdown', (event) => {
      if (!state.race || state.race.paused || !state.progress.classicKeys) return;
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      pressedKeypad.set(event.pointerId, digit);
      refreshControlClasses();
      audio.ensure();
      haptics.tap();
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  });

  window.addEventListener('keydown', (event) => {
    if (!state.race || els.game.hidden) return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code) ||
      (state.progress.classicKeys && isClassicKeyCode(event.code))
    ) {
      event.preventDefault();
    }
    if (event.code === 'Escape') {
      if (!els.modalHelp.hidden) return;
      if (!els.modalFinish.hidden || !els.modalCrash.hidden) return;
      if (!els.modalPause.hidden) resumeRace();
      else togglePause(true);
      return;
    }
    if (event.code === 'KeyR' && !event.repeat) {
      restartRace();
      return;
    }
    if (isClassicKeyCode(event.code) && !state.progress.classicKeys) return;
    keyboardKeys.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    keyboardKeys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keyboardKeys.clear();
    pressedPointers.clear();
    pressedKeypad.clear();
    refreshControlClasses();
  });
}

function refreshControlClasses() {
  document.querySelectorAll('[data-control]').forEach((button) => {
    button.classList.toggle('is-pressed', pressedPointersIn(button.dataset.control));
  });
  const heldDigits = new Set(pressedKeypad.values());
  document.querySelectorAll('[data-keypad-key]').forEach((button) => {
    button.classList.toggle('is-pressed', heldDigits.has(button.dataset.keypadKey));
  });
}

function updateGameAnchor() {
  if (!state.gameView) return;
  if (!state.progress.classicKeys || els.game.hidden) {
    state.gameView.viewAnchor = 0.65;
    return;
  }
  const keypad = document.querySelector('.keypad-cluster');
  const rect = keypad?.getBoundingClientRect();
  const height = state.gameView.height;
  if (rect && rect.height > 0 && height > 0) {
    // Keep the bike above the on-screen keypad on short phones.
    state.gameView.viewAnchor = Math.max(0.4, Math.min(0.65, (rect.top - 80) / height));
  } else {
    state.gameView.viewAnchor = 0.65;
  }
}

function updateClassicUi() {
  const on = Boolean(state.progress.classicKeys);
  appEl.classList.toggle('is-keypad', on);
  document.querySelectorAll('[data-classic-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (els.keyboardHintClassic) els.keyboardHintClassic.hidden = !on;
  updateGameAnchor();
}

function setClassicKeys(enabled) {
  state.progress = store.setClassicKeys(enabled);
  if (!enabled) pressedKeypad.clear();
  updateClassicUi();
  refreshControlClasses();
  haptics.tap();
  showToast(enabled ? 'Цифровая клавиатура включена' : 'Цифровая клавиатура выключена');
}

function setSound(enabled) {
  state.progress = store.setSound(enabled);
  audio.setMuted(!enabled);
  appEl.classList.toggle('is-muted', !enabled);
  els.soundToggle.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
}

function setupUI() {
  els.brand.addEventListener('click', (event) => {
    event.preventDefault();
    if (state.race) exitRace('home');
    else showScreen('home');
  });
  els.navBack.addEventListener('click', () => {
    if (state.screen === 'tracks') showScreen('home');
  });
  els.chooseTrack.addEventListener('click', () => {
    haptics.tap();
    state.league = nextUnfinishedTrack()?.league ?? 0;
    showScreen('tracks');
  });
  els.continuePlay.addEventListener('click', () => {
    const track = nextUnfinishedTrack();
    if (track) startRace(track);
  });
  els.continueCard.addEventListener('click', (event) => {
    if (event.target.closest('#continue-play')) return;
    const track = nextUnfinishedTrack();
    if (track) startRace(track);
  });
  els.howToPlay.addEventListener('click', () => {
    state.helpReturn = null;
    openModal('modal-help');
  });
  document.querySelectorAll('[data-classic-toggle]').forEach((button) => {
    button.addEventListener('click', () => setClassicKeys(!state.progress.classicKeys));
  });
  els.profileChip.addEventListener('click', () => {
    updateProfileUI();
    const done = completedCount();
    els.profileFinished.textContent = String(done);
    els.profileRecords.textContent = String(recordCount());
    els.profilePercent.textContent = `${Math.round((done / 30) * 100)}%`;
    openModal('modal-profile');
  });
  els.profileClose.addEventListener('click', () => closeModal('modal-profile'));
  els.soundToggle.addEventListener('click', () => {
    setSound(!state.progress.sound);
    haptics.tap();
  });
  els.gamePause.addEventListener('click', () => togglePause(true));
  els.pauseResume.addEventListener('click', resumeRace);
  els.pauseRestart.addEventListener('click', restartRace);
  els.pauseExit.addEventListener('click', () => exitRace('tracks'));
  els.pauseHelp.addEventListener('click', () => {
    state.helpReturn = 'modal-pause';
    openModal('modal-help');
  });
  els.helpClose.addEventListener('click', closeHelp);
  els.modalHelpClose?.addEventListener('click', closeHelp);
  els.modalProfileClose?.addEventListener('click', () => closeModal('modal-profile'));
  els.finishReplay.addEventListener('click', () => {
    const track = state.race?.track;
    if (track) startRace(track);
  });
  els.finishNext.addEventListener('click', () => {
    const next = trackById(els.finishNext.dataset.next);
    if (next) startRace(next);
    else exitRace('tracks');
  });
  els.finishTracks.addEventListener('click', () => exitRace('tracks'));
  els.finishShare.addEventListener('click', socialShare);
  els.crashRetry.addEventListener('click', () => {
    if (state.race) startRace(state.race.track);
  });
  els.crashTracks.addEventListener('click', () => exitRace('tracks'));
  els.crashHome.addEventListener('click', () => exitRace('home'));

  document.querySelectorAll('.modal-scrim').forEach((scrim) => {
    scrim.addEventListener('click', (event) => {
      if (event.target !== scrim) return;
      if (scrim.id === 'modal-help' || scrim.id === 'modal-profile') {
        if (scrim.id === 'modal-help') closeHelp();
        else closeModal(scrim.id);
      }
    });
  });

  window.addEventListener('resize', () => {
    state.hero?.resize();
    if (state.race && !els.game.hidden) {
      state.gameView.resize();
      updateGameAnchor();
      if (state.race.paused) state.gameView.render(state.race.bike, { paused: true });
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.race && !state.race.paused && !els.game.hidden) {
      if (state.race.phase === 'racing' || state.race.phase === 'countdown') togglePause(true);
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Escape') return;
    if (!els.modalHelp.hidden) {
      closeHelp();
      event.stopImmediatePropagation();
    } else if (!els.modalProfile.hidden) {
      closeModal('modal-profile');
      event.stopImmediatePropagation();
    }
  });
  window.addEventListener('beforeunload', () => store.writeLocal());
  setupControls();
}

function closeHelp() {
  store.markHelpSeen();
  state.progress = store.get();
  closeModal('modal-help');
  if (state.helpReturn === 'modal-pause') {
    state.helpReturn = null;
    openModal('modal-pause');
  } else if (state.helpReturn === 'modal-profile') {
    state.helpReturn = null;
    openModal('modal-profile');
  }
}

async function boot() {
  appEl.dataset.channel = CHANNEL;
  if (CHANNEL !== 'production') {
    document.title = `Gravity Defied — ${CHANNEL === 'testflight1' ? 'Testflight 1' : 'Testflight 2'}`;
  }
  initTelegram();
  state.user = getTelegramUser();
  updateProfileUI();
  setupUI();
  store.onExternalUpdate = () => {
    state.progress = store.get();
    updateProfileUI();
    if (!state.pack) return;
    refreshHome();
    if (state.screen === 'tracks') refreshTracks();
  };
  state.progress = await store.load();
  setSound(state.progress.sound);
  updateClassicUi();
  try {
    state.pack = await loadLevelPack(new URL('../assets/levels.mrg', import.meta.url));
  } catch (error) {
    els.trackList.innerHTML = `<div class="pack-note"><span class="pack-badge">ERR</span><p>Не удалось загрузить <b>levels.mrg</b>. Запусти приложение через локальный сервер, а не file://.</p></div>`;
    showScreen('tracks');
    console.error(error);
    return;
  }

  state.gameView = new GameRenderer(els.gameCanvas);
  state.hero = new HeroRenderer(els.heroCanvas, state.pack.tracks[0]);
  refreshHome();
  refreshTracks();
  if (!state.progress.seenHelp) {
    setTimeout(() => {
      if (state.screen === 'home') {
        state.helpReturn = null;
        openModal('modal-help');
      }
    }, 900);
  }
  if (new URLSearchParams(location.search).has('debug')) {
    window.__GD_DEBUG__ = {
      state,
      store,
      channel: CHANNEL,
      features: FEATURES,
      finishRace,
      crashRace,
      processRaceEvents,
      startRace,
      exitRace,
      togglePause,
      nextUnfinishedTrack,
      getRace: () => state.race,
    };
  }
  requestAnimationFrame(frame);
}

// Track selection starts a race directly. This click handler is set up after
// boot so state.pack is available.
document.addEventListener('DOMContentLoaded', boot);
