// js/online-client.js — Offline-resilient Online League Client

(function (window) {
  "use strict";

  const STORAGE_KEY = "genius_jawi_online_config_v1";

  // Build-time config (js/config.js) is the only source of the server URL.
  // A URL saved in localStorage from an older build is ignored, so changing
  // the build config always wins and no stale endpoint can survive an update.
  const BUILD_CONFIG = window.APP_CONFIG && typeof window.APP_CONFIG === "object" ? window.APP_CONFIG : {};
  const BUILD_SERVER_URL = typeof BUILD_CONFIG.leagueServerUrl === "string"
    ? BUILD_CONFIG.leagueServerUrl.trim().replace(/\/$/, "")
    : "";
  const DEMO_MODE = Boolean(BUILD_CONFIG.demo);
  const ONLINE_AVAILABLE = Boolean(BUILD_SERVER_URL) && !DEMO_MODE;

  function defaultConfig() {
    return {
      enabled: ONLINE_AVAILABLE,
      serverUrl: BUILD_SERVER_URL,
      guardianId: null,
      playerId: null,
      groupId: null,
      syncStatus: ONLINE_AVAILABLE ? "synced" : "offline" // offline | pending_sync | synced | error
    };
  }

  function loadConfig() {
    const cfg = defaultConfig();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          Object.assign(cfg, parsed);
          // Build config always wins over any saved URL or toggle.
          cfg.serverUrl = BUILD_SERVER_URL;
          if (!ONLINE_AVAILABLE) {
            cfg.enabled = false;
            cfg.syncStatus = "offline";
          } else if (!parsed.userExplicitToggle && !parsed.enabled) {
            cfg.enabled = true;
            cfg.syncStatus = "synced";
          }
          return cfg;
        }
      }
    } catch (e) {
      console.warn("Could not load online config from localStorage", e);
    }
    return cfg;
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch (e) {
      console.warn("Could not save online config to localStorage", e);
    }
  }

  let config = loadConfig();

  async function apiRequest(endpoint, options = {}) {
    if (!config.enabled || !ONLINE_AVAILABLE) {
      return { success: false, offline: true, reason: "online_disabled" };
    }
    const url = BUILD_SERVER_URL + endpoint;
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {})
        }
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        config.syncStatus = "synced";
        saveConfig(config);
      }
      return { success: res.ok, status: res.status, data };
    } catch (e) {
      config.syncStatus = "pending_sync";
      saveConfig(config);
      return { success: false, offline: true, error: e.message };
    }
  }

  const OnlineLeague = {
    getConfig() {
      return config;
    },
    isDemoMode() {
      return DEMO_MODE;
    },
    isOnlineAvailable() {
      return ONLINE_AVAILABLE;
    },
    // The optional serverUrl argument is ignored: the build config
    // (js/config.js) is the only source of the server URL.
    setEnabled(enabled) {
      config.enabled = ONLINE_AVAILABLE && Boolean(enabled);
      config.userExplicitToggle = true;
      config.serverUrl = BUILD_SERVER_URL;
      if (config.enabled && config.syncStatus === "offline") {
        config.syncStatus = "synced";
      }
      if (!ONLINE_AVAILABLE) config.syncStatus = "offline";
      saveConfig(config);
      return config;
    },
    setPlayerContext({ guardianId, playerId, groupId }) {
      if (guardianId !== undefined) config.guardianId = guardianId;
      if (playerId !== undefined) config.playerId = playerId;
      if (groupId !== undefined) config.groupId = groupId;
      saveConfig(config);
      return config;
    },
    async activateGuardian(emailOrLoginReference) {
      const res = await apiRequest("/v1/guardian/start", {
        method: "POST",
        body: JSON.stringify({ emailOrLoginReference })
      });
      if (res.success && res.data.guardianId) {
        config.guardianId = res.data.guardianId;
        saveConfig(config);
      }
      return res;
    },
    async createPlayer({ guardianAccountId, safeNickname, avatarKey }) {
      const res = await apiRequest("/v1/players", {
        method: "POST",
        body: JSON.stringify({
          guardianAccountId: guardianAccountId || config.guardianId,
          safeNickname,
          avatarKey
        })
      });
      if (res.success && res.data.playerId) {
        config.playerId = res.data.playerId;
        saveConfig(config);
      }
      return res;
    },
    async createGroup({ name, type }) {
      const res = await apiRequest("/v1/groups", {
        method: "POST",
        body: JSON.stringify({
          ownerGuardianId: config.guardianId,
          name,
          type: type || "family"
        })
      });
      if (res.success && res.data.groupId) {
        config.groupId = res.data.groupId;
        saveConfig(config);
      }
      return res;
    },
    async joinGroup(joinCode) {
      const res = await apiRequest("/v1/groups/join", {
        method: "POST",
        body: JSON.stringify({
          playerId: config.playerId,
          joinCode
        })
      });
      if (res.success && res.data.groupId) {
        config.groupId = res.data.groupId;
        saveConfig(config);
      }
      return res;
    },
    async fetchWeeklyLeaderboard() {
      const query = new URLSearchParams();
      if (config.groupId) query.set("groupId", config.groupId);
      if (config.playerId) query.set("playerId", config.playerId);
      return apiRequest(`/v1/leaderboards/weekly?${query.toString()}`, { method: "GET" });
    },
    async fetchMyLeagueSummary() {
      if (!config.playerId) return { success: false, reason: "no_player_id" };
      return apiRequest(`/v1/me/league?playerId=${encodeURIComponent(config.playerId)}`, { method: "GET" });
    },
    async syncMyProfileAndScores({ name, totalMarks, avatarKey }) {
      const res = await apiRequest("/v1/players/sync", {
        method: "POST",
        body: JSON.stringify({
          playerId: config.playerId,
          safeNickname: name || "GeniusJawi",
          avatarKey: avatarKey || "owl",
          totalMarks: Number(totalMarks || 0)
        })
      });
      if (res && res.success && res.data && res.data.playerId) {
        config.playerId = res.data.playerId;
        saveConfig(config);
      }
      return res;
    }
  };

  window.OnlineLeague = OnlineLeague;
})(typeof window !== "undefined" ? window : global);
