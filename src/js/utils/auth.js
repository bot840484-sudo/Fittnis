/**
 * Auth utility - manages user session, tokens, and auth state
 */
const Auth = {
  user: null,
  session: null,
  token: null,
  refreshToken: null,

  _onAuthChange: null,
  _refreshing: null,

  // Faqat saqlangan sessiyani tiklaydi. Tekshirishni app.js qiladi.
  init() {
    const stored = Storage.get('fittnis_session', 'local');
    if (stored && stored.token) {
      this.token = stored.token;
      this.refreshToken = stored.refreshToken;
      this.user = stored.user || null;
      this.session = stored;
    }
    return !!this.token;
  },

  // Bu yerda _notifyChange chaqirilmaydi (cheksiz siklning oldini oladi)
  async _validateSession() {
    if (!this.token) return false;
    try {
      this.user = await API.getUser(this.token);
      this._saveSession();
      return true;
    } catch (e) {
      if (this.refreshToken) return this._tryRefresh();
      this.clear();
      return false;
    }
  },

  _tryRefresh() {
    if (this._refreshing) return this._refreshing;

    this._refreshing = (async () => {
      try {
        const session = await API.refreshToken(this.refreshToken);
        if (!session?.access_token) throw new Error('Token kelmadi');
        this._setSession(session);
        return true;
      } catch (e) {
        this.clear();
        return false;
      } finally {
        this._refreshing = null;
      }
    })();

    return this._refreshing;
  },

  _setSession(session) {
    this.token = session.access_token;
    this.refreshToken = session.refresh_token;
    this.user = session.user || this.user;

    let expiresAt = Date.now() + 3600000;
    if (session.expires_at) expiresAt = session.expires_at * 1000;
    else if (session.expires_in) expiresAt = Date.now() + session.expires_in * 1000;

    this.session = { expiresAt };
    this._saveSession();
  },

  _saveSession() {
    const data = {
      token: this.token,
      refreshToken: this.refreshToken,
      user: this.user,
      expiresAt: this.session?.expiresAt
    };
    this.session = data;
    Storage.set('fittnis_session', data, 'local');
  },

  _notifyChange() {
    if (this._onAuthChange) this._onAuthChange(this.user);
  },

  onAuthChange(callback) {
    this._onAuthChange = callback;
  },

  async signUp(email, password, metadata = {}) {
    const session = await API.signUp(email, password, metadata);
    // Email tasdiqlash yoqilgan bo'lsa, token kelmasligi mumkin
    if (session?.access_token) {
      this._setSession(session);
      this._notifyChange();
    }
    return session;
  },

  async signIn(email, password) {
    const session = await API.signIn(email, password);
    if (!session?.access_token) throw new Error('Kirishda xato: token kelmadi');
    this._setSession(session);
    this._notifyChange();
    return session;
  },

  async signOut() {
    if (this.token) {
      try {
        await API.signOut(this.token);
      } catch (e) {
        console.warn('Signout error:', e);
      }
    }
    this.clear();
  },

  clear() {
    this.user = null;
    this.session = null;
    this.token = null;
    this.refreshToken = null;
    Storage.remove('fittnis_session', 'local');
    this._notifyChange();
  },

  isAuthenticated() {
    return !!this.token && !!this.user;
  },

  getUserId() {
    return this.user?.id || null;
  },

  async getValidToken() {
    if (!this.token) return null;
    if (this.session?.expiresAt && Date.now() > this.session.expiresAt - 300000) {
      await this._tryRefresh();
    }
    return this.token;
  }
};

window.Auth = Auth;
export default Auth;
