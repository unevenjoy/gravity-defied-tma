import { cloudGet, cloudSet, getInitData } from './telegram.js';
import { PROGRESS_VERSION, defaultProgress, sanitizeProgress, mergeProgress, BIKE_IDS, LEGACY_BIKE } from './progress.js';
import { PROGRESS_API_URL } from './config.js';
import { probeProgressApi, fetchProgress, pushProgress } from './cloud-sync.js';

const KEY = 'gd_tma_progress_v1';
const CLOUD_KEY = 'gd_tma_progress_v1';
// Bump when the handling model changes enough that old lap times are no
// longer comparable. Completed tracks and unlocks are preserved.
export class ProgressStore {
  constructor() {
    this.local = defaultProgress();
    this.cloud = null;
    this.ready = false;
    this.saveTimer = null;
    this.remoteSaveTimer = null;
    this.remoteReady = false;
    this.remoteAuthReady = false;
    this.remoteLastSync = 0;
    this.remoteEnabled = Boolean(PROGRESS_API_URL);
  }

  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.local = sanitizeProgress(JSON.parse(raw));
    } catch {
      this.local = defaultProgress();
    }
    this.ready = true;
    // CloudStorage / Worker are advisory. Read local progress immediately so
    // the home screen and level pack are never blocked by a slow network.
    this.loadCloud();
    if (this.remoteEnabled && getInitData()) this.loadRemote();
    return this.local;
  }

  notifyExternalUpdate() {
    if (typeof this.onExternalUpdate === 'function') this.onExternalUpdate();
  }

  loadCloud() {
    cloudGet(CLOUD_KEY).then((cloudRaw) => {
      if (!cloudRaw) return;
      try {
        this.cloud = sanitizeProgress(JSON.parse(cloudRaw));
        this.local = mergeProgress(this.local, this.cloud);
        this.writeLocal();
        this.notifyExternalUpdate();
        this.queueCloudSave();
        this.queueRemoteSave();
      } catch {
        this.cloud = null;
      }
    }).catch(() => {});
  }

  async loadRemote() {
    try {
      const health = await probeProgressApi();
      if (!health?.authReady) return;
      this.remoteAuthReady = true;
      const remote = await fetchProgress(getInitData());
      if (remote?.progress) {
        this.local = mergeProgress(this.local, remote.progress);
        this.writeLocal();
        this.notifyExternalUpdate();
      }
      this.remoteReady = true;
      this.remoteLastSync = Date.now();
      // Push the locally merged snapshot so offline laps made before this
      // sync are not lost on the server.
      this.queueRemoteSave(0);
      this.queueCloudSave();
    } catch {
      this.remoteReady = false;
      this.remoteAuthReady = false;
    }
  }

  get() {
    return this.local;
  }

  update(updater) {
    const next = updater({ ...this.local, best: { ...this.local.best }, finished: { ...this.local.finished } });
    this.local = sanitizeProgress(next);
    this.writeLocal();
    this.queueCloudSave();
    this.queueRemoteSave();
    return this.local;
  }

  recordFinish(trackId, timeMs, bikeId = LEGACY_BIKE) {
    const ms = Math.max(1, Math.round(timeMs));
    const scope = BIKE_IDS.includes(bikeId) ? bikeId : LEGACY_BIKE;
    const scopeBest = scope === LEGACY_BIKE ? this.local.best : (this.local.bikeBest?.[scope] || {});
    const previous = scopeBest[trackId];
    const isRecord = !previous || ms < previous;
    this.update((progress) => {
      progress.finished = { ...progress.finished, [trackId]: true };
      progress.plays += 1;
      progress.lastTrack = trackId;
      if (isRecord) {
        if (scope === LEGACY_BIKE) {
          progress.best = { ...progress.best, [trackId]: ms };
        } else {
          progress.bikeBest = {
            ...progress.bikeBest,
            [scope]: { ...(progress.bikeBest?.[scope] || {}), [trackId]: ms },
          };
        }
      }
      return progress;
    });
    return { isRecord, previous: previous ?? null, time: ms, bikeId: scope };
  }

  setLastTrack(trackId) {
    if (this.local.lastTrack === trackId) return this.local;
    return this.update((progress) => ({ ...progress, lastTrack: trackId }));
  }

  setSound(enabled) {
    return this.update((progress) => ({ ...progress, sound: Boolean(enabled) }));
  }

  setClassicKeys(enabled) {
    return this.update((progress) => ({ ...progress, classicKeys: Boolean(enabled) }));
  }

  markHelpSeen() {
    if (this.local.seenHelp) return this.local;
    return this.update((progress) => ({ ...progress, seenHelp: true }));
  }

  queueRemoteSave(delay = 800) {
    if (!this.remoteEnabled || !this.remoteAuthReady || !getInitData()) return;
    clearTimeout(this.remoteSaveTimer);
    this.remoteSaveTimer = setTimeout(async () => {
      try {
        const result = await pushProgress(getInitData(), this.local);
        if (result?.progress) {
          this.local = mergeProgress(this.local, result.progress);
          this.writeLocal();
        }
        this.remoteReady = true;
        this.remoteLastSync = Date.now();
      } catch {
        this.remoteReady = false;
      }
    }, delay);
  }

  writeLocal() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.local));
    } catch {
      // Private mode can reject writes; the game still works for this session.
    }
  }

  queueCloudSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      cloudSet(CLOUD_KEY, JSON.stringify(this.local)).catch(() => {});
    }, 700);
  }
}
