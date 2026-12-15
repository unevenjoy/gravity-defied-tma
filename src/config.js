// Deployment channels. The same static bundle is served from three paths:
//   /gravity-defied-tma/             production
//   /gravity-defied-tma/testflight1/ API/DB breaking tests (separate Worker+D1)
//   /gravity-defied-tma/testflight2/ UI tests against the main D1
const path = typeof location === 'undefined' ? '' : location.pathname;
const match = path.match(/\/testflight([12])(?:\/|$)/);
export const CHANNEL = match ? `testflight${match[1]}` : 'production';
export const IS_TESTFLIGHT = CHANNEL !== 'production';
export const PROGRESS_API_URL = CHANNEL === 'testflight1'
  ? 'https://gravity-defied-api.unevenjoy.workers.dev/testflight1'
  : 'https://gravity-defied-api.unevenjoy.workers.dev';
export const FEATURES = Object.freeze({
  // testflight2: a finish is final; a fall after crossing the line must not
  // replace the finish screen. Production keeps the old behaviour for now.
  finishWinsAfterCrash: CHANNEL === 'testflight2',
});
