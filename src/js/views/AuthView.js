/**
 * Auth View - Login and Register
 */
class AuthView extends ViewBase {
  constructor() {
    super('auth', document.getElementById('authScreen'));
    this.mode = 'login';
    this._bound = false;
  }

  init() {
    super.init?.();
    this._bind();
  }

  bindEvents() {
    this._bind();
  }

  _tr(key, fallback) {
    try {
      const v = I18n.t(key);
      return v && v !== key ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  _bind() {
    if (this._bound) return;
    this._bound = true;

    // Tepadagi tablar VA pastdagi "Ro'yxatdan o'tish / Kirish" tugmalari
    document.querySelectorAll('#authScreen [data-mode]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        this.switchMode(btn.dataset.mode);
      });
    });

    document.getElementById('loginForm')
      ?.addEventListener('submit', e => this.handleLogin(e));
    document.getElementById('registerForm')
      ?.addEventListener('submit', e => this.handleRegister(e));
  }

  switchMode(mode) {
    this.mode = mode;
    document.querySelectorAll('#authTabs .auth-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.mode === mode);
    });
    document.getElementById('loginForm')?.classList.toggle('hidden', mode !== 'login');
    document.getElementById('registerForm')?.classList.toggle('hidden', mode !== 'register');
    this._showError('login', '');
    this._showError('register', '');
  }

  _showError(form, msg) {
    const id = form === 'login' ? 'authErrorLogin' : 'authErrorRegister';
    const el = document.getElementById(id);
    if (el) el.textContent = msg || '';
  }

  _busy(form, on) {
    const btn = document.getElementById(form === 'login' ? 'btnLogin' : 'btnRegister');
    if (!btn) return;
    btn.disabled = on;
    btn.querySelector('.btn-text')?.classList.toggle('hidden', on);
    btn.querySelector('.btn-loading')?.classList.toggle('hidden', !on);
  }

  _friendly(err, fallback) {
    const m = String(err?.message || '');
    if (/invalid login credentials/i.test(m)) return "Email yoki parol noto'g'ri";
    if (/already registered|already been registered/i.test(m)) return "Bu email allaqachon ro'yxatdan o'tgan";
    if (/email not confirmed/i.test(m)) return 'Avval emailingizni tasdiqlang';
    if (/failed to fetch|networkerror/i.test(m)) return 'Internet yoki server bilan ulanishda xato';
    if (/invalid api key|apikey/i.test(m)) return "Supabase kaliti noto'g'ri";
    return m || fallback;
  }

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
      this._showError('login', this._tr('auth.error.invalid', 'Email va parolni kiriting'));
      return;
    }

    this._busy('login', true);
    this._showError('login', '');
    try {
      await Auth.signIn(email, password);
    } catch (err) {
      this._showError('login', this._friendly(err, "Kirib bo'lmadi"));
    } finally {
      this._busy('login', false);
    }
  }

  async handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirm').value;

    if (!name || !email || !password) {
      this._showError('register', 'Hamma maydonlarni to‘ldiring');
      return;
    }
    if (password.length < 6) {
      this._showError('register', 'Parol kamida 6 belgi bo‘lsin');
      return;
    }
    if (password !== confirm) {
      this._showError('register', 'Parollar bir xil emas');
      return;
    }

    this._busy('register', true);
    this._showError('register', '');
    try {
      const session = await Auth.signUp(email, password, { full_name: name });
      if (!session?.access_token) {
        this._showError('register', 'Hisob yaratildi. Emailingizni tasdiqlab, keyin Kirish orqali kiring.');
      }
    } catch (err) {
      this._showError('register', this._friendly(err, "Ro'yxatdan o'tib bo'lmadi"));
    } finally {
      this._busy('register', false);
    }
  }
}

window.AuthView = AuthView;
export default AuthView;
