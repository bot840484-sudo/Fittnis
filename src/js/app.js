/**
 * Main App - Router, view management, initialization
 */
const App = {
  views: {},
  currentView: null,
  entering: false,
  routes: {
    today: { view: 'today', auth: true },
    log: { view: 'log', auth: true },
    run: { view: 'run', auth: true },
    prog: { view: 'prog', auth: true },
    plan: { view: 'plan', auth: true },
    food: { view: 'food', auth: true },
    set: { view: 'settings', auth: true },
    cal: { view: 'cal', auth: true },
    sport: { view: 'sport', auth: true },
    fight: { view: 'fight', auth: true },
    status: { view: 'leaderboard', auth: true },
    titles: { view: 'titles', auth: true },
    map: { view: 'map', auth: true },
    gps: { view: 'gps', auth: true },
    auth: { view: 'auth', auth: false }
  },

  async init() {
    try {
      const savedLang = Storage.get('fittnis_language', 'local') || 'uz';
      I18n.init(savedLang);

      const hasSession = Auth.init();

      this.initViews();
      this.bindNavigation();
      this.applyTranslations();
      Auth.onAuthChange(user => this.onAuthChange(user));

      // Xato topilguncha service worker o'chirib qo'yildi
      // this.registerSW();

      if (hasSession) {
        await this.validateAndEnter();
      } else {
        this.showAuth();
      }
    } catch (e) {
      this.showError(e);
    }
  },

  showError(e) {
    console.error(e);
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:9999;margin:0;padding:12px;max-height:50%;overflow:auto;background:#300;color:#fff;white-space:pre-wrap';
    box.textContent = 'Xato: ' + (e?.stack || e?.message || e);
    document.body.appendChild(box);
  },

  initViews() {
    this.views.auth = new AuthView();
    this.views.today = new TodayView();
    this.views.log = new LogView();
    this.views.run = new RunView();
    this.views.food = new FoodView();
    this.views.settings = new SettingsView();
    this.views.leaderboard = new LeaderboardView();

    ['prog', 'plan', 'cal', 'sport', 'fight', 'titles', 'map', 'gps'].forEach(name => {
      this.views[name] = this.createPlaceholderView(name);
    });

    Object.values(this.views).forEach(v => v.init?.());
  },

  createPlaceholderView(name) {
    const el = document.getElementById(`v${name.charAt(0).toUpperCase() + name.slice(1)}`)
      || document.getElementById(`v${name}`);
    return {
      name,
      el,
      initialized: false,
      async init() { this.initialized = true; },
      show() { this.el?.classList.add('active'); },
      hide() { this.el?.classList.remove('active'); },
      render() {
        if (!this.el) return;
        this.el.innerHTML = `
          <div class="card">
            <div class="card-title">${I18n.t(`nav.${name}`)}</div>
            <div class="empty">
              <p>Bu sahifa hali ishlab chiqilmoqda</p>
              <button class="btn btn-primary mt-2" onclick="App.navigate('today')">${I18n.t('nav.today')}</button>
            </div>
          </div>
        `;
      }
    };
  },

  bindNavigation() {
    document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
      btn.addEventListener('click', () => this.navigate(btn.dataset.view));
    });

    window.addEventListener('popstate', e => {
      if (e.state?.view && Auth.user !== null) {
        this.switchView(e.state.view);
      }
    });
  },

  navigate(name) {
    const viewName = this.routes[name]?.view || name;
    if (!this.views[viewName]) return;
    this.switchView(viewName);
    history.pushState({ view: viewName }, '');
  },

  switchView(name) {
    const viewName = this.routes[name]?.view || name;
    const next = this.views[viewName];
    if (!next) return;

    Object.values(this.views).forEach(v => v.hide?.());
    next.show?.();
    next.render?.();
    this.currentView = viewName;

    document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
      const target = this.routes[btn.dataset.view]?.view || btn.dataset.view;
      btn.classList.toggle('active', target === viewName);
    });
  },

  showApp() {
    const nav = document.querySelector('nav');
    if (nav) nav.style.display = '';
    this.switchView('today');
  },

  showAuth() {
    const nav = document.querySelector('nav');
    if (nav) nav.style.display = 'none';
    this.switchView('auth');
  },

  applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      let params = {};
      try {
        params = JSON.parse(el.dataset.i18nParams || '{}');
      } catch (e) {
        console.warn('i18n params xato:', e);
      }
      el.textContent = I18n.t(el.dataset.i18n, params);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = I18n.t(el.dataset.i18nPlaceholder);
    });
  },

  onAuthChange(user) {
    if (user) {
      this.validateAndEnter();
    } else {
      this.showAuth();
    }
  },

  async validateAndEnter() {
    if (this.entering) return; // qayta-qayta chaqirilishdan himoya
    this.entering = true;
    try {
      const valid = await Auth._validateSession();
      if (valid) {
        this.showApp();
      } else {
        this.showAuth();
      }
    } catch (e) {
      this.showAuth();
      this.showError(e);
    } finally {
      this.entering = false;
    }
  },

  async registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
      await navigator.serviceWorker.register('./sw.js');
    } catch (e) {
      console.warn('SW registration failed:', e);
    }
  },

  editWorkout(id) {
    const workout = Store.get('workouts')?.find(w => w.id === id);
    if (workout) this.views.log.openModal(workout);
  },

  async deleteWorkout(id) {
    if (!confirm(I18n.t('common.confirm') + '?')) return;
    try {
      const token = await Auth.getValidToken();
      await API.deleteWorkout(token, id);
      await this.views.log.loadWorkouts();
      this.views.today.render();
    } catch (e) {
      alert(e.message);
    }
  },

  viewRun(id) {
    this.navigate('map');
  },

  async deleteRun(id) {
    if (!confirm(I18n.t('common.confirm') + '?')) return;
    try {
      if (typeof API.deleteRun !== 'function') {
        throw new Error("API.deleteRun funksiyasi hali yo'q");
      }
      const token = await Auth.getValidToken();
      await API.deleteRun(token, id);
      await this.views.today.loadTodayData();
      this.views.today.render();
    } catch (e) {
      alert(e.message);
    }
  },

  async deleteFood(id) {
    if (!confirm(I18n.t('common.confirm') + '?')) return;
    try {
      const token = await Auth.getValidToken();
      await API.deleteFoodLog(token, id);
      await this.views.food.loadFoodLogs();
      this.views.today.render();
    } catch (e) {
      alert(e.message);
    }
  }
};

window.App = App;

document.addEventListener('DOMContentLoaded', () => App.init());

window.addEventListener('langchange', () => {
  App.applyTranslations();
  App.views[App.currentView]?.render?.();
});
// Ekranni ochish tuzatmasi
function openScreen(id) {
  ['authScreen', 'mainApp'].forEach(x => {
    document.getElementById(x)?.classList.toggle('hidden', x !== id);
  });
}

const oldShowAuth = App.showAuth;
App.showAuth = function (...args) {
  openScreen('authScreen');
  return oldShowAuth?.apply(this, args);
};

const oldShowApp = App.showApp;
App.showApp = function (...args) {
  openScreen('mainApp');
  return oldShowApp?.apply(this, args);
};
export default App;
