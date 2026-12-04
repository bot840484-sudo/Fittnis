/**
 * API utility - Supabase client and AI proxy calls
 */
const API = {
  supabaseUrl: 'https://jevbpfbgkjvdqjosyujv.supabase.co',
  supabaseAnonKey: 'sb_publishable_PlKwnmUKE2rAXkadme1zlw_LoQUuga2',

  aiProxyUrl: '',

  _sbHeaders() {
    return {
      'apikey': this.supabaseAnonKey,
      'Authorization': `Bearer ${this.supabaseAnonKey}`,
      'Content-Type': 'application/json'
    };
  },

  _authHeaders(token) {
    return {
      'apikey': this.supabaseAnonKey,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    };
  },

  async _fetch(url, options = {}) {
    let res;
    try {
      res = await fetch(url, options);
    } catch (e) {
      console.error('API tarmoq xatosi:', e);
      throw new Error('Serverga ulanib bo‘lmadi (Failed to fetch)');
    }

    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = { message: text }; }
    }

    if (!res.ok) {
      const msg = data?.msg || data?.error_description || data?.message || data?.hint || `HTTP ${res.status}`;
      console.error('API xato:', res.status, data);
      throw new Error(msg);
    }
    return data;
  },

  // ===== AUTH =====
  async signUp(email, password, metadata = {}) {
    return this._fetch(`${this.supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: this._sbHeaders(),
      body: JSON.stringify({ email, password, data: metadata })
    });
  },

  async signIn(email, password) {
    return this._fetch(`${this.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: this._sbHeaders(),
      body: JSON.stringify({ email, password })
    });
  },

  async signOut(token) {
    return this._fetch(`${this.supabaseUrl}/auth/v1/logout`, {
      method: 'POST',
      headers: this._authHeaders(token)
    });
  },

  async refreshToken(refreshToken) {
    return this._fetch(`${this.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: this._sbHeaders(),
      body: JSON.stringify({ refresh_token: refreshToken })
    });
  },

  async getUser(token) {
    return this._fetch(`${this.supabaseUrl}/auth/v1/user`, {
      headers: this._authHeaders(token)
    });
  },

  // ===== DATABASE (RLS protected) =====
  async getWorkouts(token, userId) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/workouts?user_id=eq.${userId}&order=date.desc`, {
      headers: this._authHeaders(token)
    });
  },

  async createWorkout(token, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/workouts`, {
      method: 'POST',
      headers: this._authHeaders(token),
      body: JSON.stringify(data)
    });
  },

  async updateWorkout(token, id, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/workouts?id=eq.${id}`, {
      method: 'PATCH',
      headers: this._authHeaders(token),
      body: JSON.stringify(data)
    });
  },

  async deleteWorkout(token, id) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/workouts?id=eq.${id}`, {
      method: 'DELETE',
      headers: this._authHeaders(token)
    });
  },

  async getRuns(token, userId) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/runs?user_id=eq.${userId}&order=started_at.desc`, {
      headers: this._authHeaders(token)
    });
  },

  async createRun(token, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/runs`, {
      method: 'POST',
      headers: this._authHeaders(token),
      body: JSON.stringify(data)
    });
  },

  async deleteRun(token, id) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/runs?id=eq.${id}`, {
      method: 'DELETE',
      headers: this._authHeaders(token)
    });
  },

  async getFoodLogs(token, userId, date) {
    let url = `${this.supabaseUrl}/rest/v1/food_logs?user_id=eq.${userId}&order=logged_at.desc`;
    if (date) url += `&date=eq.${date}`;
    return this._fetch(url, { headers: this._authHeaders(token) });
  },

  async createFoodLog(token, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/food_logs`, {
      method: 'POST',
      headers: this._authHeaders(token),
      body: JSON.stringify(data)
    });
  },

  async deleteFoodLog(token, id) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/food_logs?id=eq.${id}`, {
      method: 'DELETE',
      headers: this._authHeaders(token)
    });
  },

  async getSettings(token, userId) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/user_settings?user_id=eq.${userId}&select=*`, {
      headers: this._authHeaders(token)
    });
  },

  async upsertSettings(token, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/user_settings`, {
      method: 'POST',
      headers: { ...this._authHeaders(token), 'Prefer': 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(data)
    });
  },

  async getUserStats(token, userId) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/user_stats?user_id=eq.${userId}&select=*`, {
      headers: this._authHeaders(token)
    });
  },

  async upsertUserStats(token, data) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/user_stats`, {
      method: 'POST',
      headers: { ...this._authHeaders(token), 'Prefer': 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(data)
    });
  },

  // ===== LEADERBOARD =====
  async getLeaderboard(token, limit = 50) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/rpc/get_leaderboard?limit=${limit}`, {
      method: 'POST',
      headers: this._authHeaders(token)
    });
  },

  async getMyRank(token, userId) {
    return this._fetch(`${this.supabaseUrl}/rest/v1/rpc/get_user_rank`, {
      method: 'POST',
      headers: this._authHeaders(token),
      body: JSON.stringify({ p_user_id: userId })
    });
  },

  // ===== AI PROXY =====
  async aiGenerateWorkout(token, prompt, userProfile) {
    if (!this.aiProxyUrl) throw new Error('AI proxy not configured');
    return this._fetch(`${this.aiProxyUrl}/workout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ prompt, profile: userProfile })
    });
  },

  async aiAnalyzeFood(token, imageBase64, prompt) {
    if (!this.aiProxyUrl) throw new Error('AI proxy not configured');
    return this._fetch(`${this.aiProxyUrl}/food`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ image: imageBase64, prompt })
    });
  },

  async aiChat(token, messages) {
    if (!this.aiProxyUrl) throw new Error('AI proxy not configured');
    return this._fetch(`${this.aiProxyUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ messages })
    });
  }
};

window.API = API;
export default API;
