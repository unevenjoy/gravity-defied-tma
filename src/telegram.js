const tg = window.Telegram?.WebApp;

export const isTelegram = Boolean(tg?.initData || tg?.platform && tg.platform !== 'unknown');

export function initTelegram() {
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.('#050807');
    tg.setBackgroundColor?.('#050807');
    tg.disableVerticalSwipes?.();
    tg.enableClosingConfirmation?.();
  } catch {
    // Telegram clients vary; none of this is required for play.
  }

  try {
    const safe = tg.contentSafeAreaInset;
    if (safe) {
      document.documentElement.style.setProperty('--tg-top', `${Math.max(0, safe.top || 0)}px`);
    }
  } catch {
    // ignore
  }
}

export function getInitData() {
  return typeof tg?.initData === 'string' ? tg.initData : '';
}

export function getTelegramUser() {
  const user = tg?.initDataUnsafe?.user;
  if (user) {
    return {
      id: user.id,
      firstName: user.first_name || 'Гонщик',
      lastName: user.last_name || '',
      username: user.username || '',
      photoUrl: user.photo_url || '',
      isTelegram: true,
    };
  }
  return {
    id: null,
    firstName: 'Гонщик',
    lastName: '',
    username: '',
    photoUrl: '',
    isTelegram: false,
  };
}

function callCloud(method, ...args) {
  return new Promise((resolve) => {
    if (!tg?.CloudStorage?.[method]) {
      resolve(null);
      return;
    }
    try {
      if (tg.isVersionAtLeast && !tg.isVersionAtLeast('6.9')) {
        resolve(null);
        return;
      }
    } catch {
      // Fall through to the call and timeout below.
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 2200);
    try {
      tg.CloudStorage[method](...args, (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(error ? null : value ?? null);
      });
    } catch {
      settled = true;
      clearTimeout(timer);
      resolve(null);
    }
  });
}

export async function cloudGet(key) {
  return callCloud('getItem', key);
}

export async function cloudSet(key, value) {
  return callCloud('setItem', key, value);
}

export const haptics = {
  tap() {
    try {
      tg?.HapticFeedback?.impactOccurred('light');
    } catch {}
  },
  impact(style = 'medium') {
    try {
      tg?.HapticFeedback?.impactOccurred(style);
    } catch {}
  },
  success() {
    try {
      tg?.HapticFeedback?.notificationOccurred('success');
    } catch {}
  },
  error() {
    try {
      tg?.HapticFeedback?.notificationOccurred('error');
    } catch {}
  },
};

export function shareResult(text, url) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  try {
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareUrl);
      return;
    }
  } catch {}
  if (navigator.share) {
    navigator.share({ text, url }).catch(() => {});
    return;
  }
  window.open(shareUrl, '_blank', 'noopener,noreferrer');
}

export { tg };
