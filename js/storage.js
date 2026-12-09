(function () {
  "use strict";

  const STORAGE_KEY = "genius-celik-jawi-save-v2";
  const SAVE_SCHEMA_VERSION = 2;

  function makeId() {
    return "profile-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function createEmptyProgress() {
    // Each profile owns its own progress so siblings can play separately.
    const levelMarks = {};
    GameData.levels.forEach((level) => {
      levelMarks[level.id] = 0;
    });

    return {
      completedLevels: [],
      completedStages: {},
      unlockedLevels: ["level1"],
      levelMarks,
      onlineLeague: {
        playerId: null,
        guardianId: null,
        groupId: null,
        safeNickname: "",
        avatarKey: "owl",
        linkedAt: null,
        lastSyncedAt: null,
        syncStatus: "offline"
      }
    };
  }

  function createProfile(name) {
    const cleanName = String(name || "").trim().slice(0, 24) || "Player";

    return {
      id: makeId(),
      name: cleanName,
      totalMarks: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...createEmptyProgress()
    };
  }

  function createSaveFile() {
    return {
      version: 2,
      lastProfileId: null,
      profileOrder: [],
      profiles: {},
      settings: {
        soundOn: true,
        musicOn: true,
        musicVolume: 0.15,
        voiceVolume: 0.85,
        language: "ms"
      }
    };
  }

  function normalizeProfile(profile) {
    const progress = createEmptyProgress();
    const fixed = {
      ...createProfile(profile && profile.name ? profile.name : "Player"),
      ...profile
    };

    const validLevelIds = GameData.levels.map((level) => level.id);

    fixed.completedLevels = Array.isArray(fixed.completedLevels)
      ? fixed.completedLevels.filter((levelId) => validLevelIds.includes(levelId))
      : progress.completedLevels;
    fixed.completedStages = fixed.completedStages && typeof fixed.completedStages === "object"
      ? fixed.completedStages
      : progress.completedStages;
    fixed.unlockedLevels = Array.isArray(fixed.unlockedLevels) && fixed.unlockedLevels.length
      ? fixed.unlockedLevels.filter((levelId) => validLevelIds.includes(levelId))
      : progress.unlockedLevels;
    if (!fixed.unlockedLevels.includes("level1")) {
      fixed.unlockedLevels.unshift("level1");
    }
    fixed.levelMarks = {
      ...progress.levelMarks,
      ...(fixed.levelMarks || {})
    };
    Object.keys(fixed.levelMarks).forEach((levelId) => {
      if (!validLevelIds.includes(levelId)) {
        delete fixed.levelMarks[levelId];
      }
    });
    // Best 1-3 star rating per mission. Missions completed before stars existed start at 1 star.
    const rawStars = fixed.levelStars && typeof fixed.levelStars === "object" ? fixed.levelStars : {};
    fixed.levelStars = {};
    fixed.completedLevels.forEach((levelId) => {
      const value = Math.round(Number(rawStars[levelId]) || 0);
      fixed.levelStars[levelId] = Math.min(3, Math.max(1, value));
    });
    fixed.stickers = Array.isArray(fixed.stickers) ? [...new Set(fixed.stickers.map(String))] : [];
    // Players who already have progress skip the first-run tour; it can be replayed from Settings.
    fixed.tourSeen = typeof fixed.tourSeen === "boolean" ? fixed.tourSeen : fixed.completedLevels.length > 0;

    fixed.scoreLedger = fixed.scoreLedger && typeof fixed.scoreLedger === "object" ? fixed.scoreLedger : {};
    fixed.scoreLedger.dailyRoute = fixed.scoreLedger.dailyRoute || { baseMarks: 0, completionBonusMarks: 0 };

    // A seeded route is the active Daily Route format. Older routes had no
    // seed, so only those are migrated into the score ledger and removed.
    if (fixed.dailyRoute && typeof fixed.dailyRoute === "object") {
      const route = fixed.dailyRoute;
      const hasActiveSeed = Number.isFinite(Number(route.seed));

      if (hasActiveSeed) {
        fixed.dailyRoute = {
          dateKey: typeof route.dateKey === "string" ? route.dateKey : "",
          seed: Number(route.seed),
          completedStops: Array.isArray(route.completedStops) ? route.completedStops.map(String) : [],
          bestMarks: Math.max(0, Number(route.bestMarks) || 0),
          claimedReward: Boolean(route.claimedReward),
          lastWrong: route.lastWrong === undefined || route.lastWrong === null ? null : String(route.lastWrong)
        };
      } else if (typeof route.bestMarks === "number") {
        fixed.scoreLedger.dailyRoute.baseMarks = Number(route.bestMarks) || 0;
        delete fixed.dailyRoute;
      } else {
        // An incomplete route cannot be resumed safely. The next visit will
        // create a fresh seeded route for the day.
        delete fixed.dailyRoute;
      }
    }
    // Migrate legacy bonusMarks
    fixed.bonusMarks = Number(fixed.bonusMarks || 0);
    if (fixed.bonusMarks > 0 && fixed.scoreLedger.dailyRoute.completionBonusMarks === 0) {
      fixed.scoreLedger.dailyRoute.completionBonusMarks = fixed.bonusMarks;
    }

    let ledgerTotal = 0;
    if (fixed.scoreLedger.dailyRoute) {
      ledgerTotal += (Number(fixed.scoreLedger.dailyRoute.baseMarks) || 0) + (Number(fixed.scoreLedger.dailyRoute.completionBonusMarks) || 0);
    }

    fixed.totalMarks = Object.values(fixed.levelMarks).reduce((sum, value) => sum + Number(value || 0), 0) + ledgerTotal;

    const ol = fixed.onlineLeague && typeof fixed.onlineLeague === "object" ? fixed.onlineLeague : {};
    fixed.onlineLeague = {
      playerId: typeof ol.playerId === "string" && ol.playerId ? ol.playerId : null,
      guardianId: typeof ol.guardianId === "string" && ol.guardianId ? ol.guardianId : null,
      groupId: typeof ol.groupId === "string" && ol.groupId ? ol.groupId : null,
      safeNickname: typeof ol.safeNickname === "string" ? ol.safeNickname.slice(0, 32) : (fixed.name || ""),
      avatarKey: typeof ol.avatarKey === "string" && ol.avatarKey ? ol.avatarKey : (fixed.avatar || "owl"),
      linkedAt: typeof ol.linkedAt === "string" ? ol.linkedAt : null,
      lastSyncedAt: typeof ol.lastSyncedAt === "string" ? ol.lastSyncedAt : null,
      syncStatus: typeof ol.syncStatus === "string" ? ol.syncStatus : "offline"
    };

    fixed.detectiveBook = fixed.detectiveBook && typeof fixed.detectiveBook === "object" ? fixed.detectiveBook : {
      solvedLetters: [],
      lastOpenedAt: null
    };

    fixed.letterMastery = fixed.letterMastery && typeof fixed.letterMastery === "object" ? fixed.letterMastery : {};
    if (fixed.letterMastery["\u0643"]) {
      if (!fixed.letterMastery["\u06A9"]) fixed.letterMastery["\u06A9"] = fixed.letterMastery["\u0643"];
      delete fixed.letterMastery["\u0643"];
    }
    Object.keys(fixed.letterMastery).forEach(key => {
      const mastery = fixed.letterMastery[key];
      mastery.needsPractice = typeof mastery.needsPractice === "boolean" ? mastery.needsPractice : false;
      mastery.lastPractisedAt = typeof mastery.lastPractisedAt === "string" ? mastery.lastPractisedAt : null;
    });

    return fixed;
  }

  function normalizeSave(rawSave) {
    // Normalizing lets old save files keep working when the game grows later.
    const save = {
      ...createSaveFile(),
      ...(rawSave || {}),
      version: SAVE_SCHEMA_VERSION
    };

    save.settings = {
      soundOn: true,
      musicOn: true,
      musicVolume: 0.15,
      voiceVolume: 0.85,
      language: "ms",
      ...(save.settings || {})
    };

    if (save.settings.volume !== undefined) {
      if (rawSave && rawSave.settings && rawSave.settings.musicVolume === undefined) {
        save.settings.musicVolume = Number(save.settings.volume);
        save.settings.voiceVolume = Number(save.settings.volume);
      }
      delete save.settings.volume;
    }

    save.settings.musicVolume = Number(save.settings.musicVolume);
    if (!Number.isFinite(save.settings.musicVolume) || save.settings.musicVolume === 0.6) {
      save.settings.musicVolume = 0.15;
    }
    save.settings.musicVolume = Math.min(1, Math.max(0, save.settings.musicVolume));

    save.settings.voiceVolume = Number(save.settings.voiceVolume);
    if (!Number.isFinite(save.settings.voiceVolume) || save.settings.voiceVolume === 0.5) {
      save.settings.voiceVolume = 0.85;
    }
    save.settings.voiceVolume = Math.min(1, Math.max(0, save.settings.voiceVolume));
    save.profiles = save.profiles && typeof save.profiles === "object" && !Array.isArray(save.profiles) ? save.profiles : {};
    save.profileOrder = Array.isArray(save.profileOrder) ? save.profileOrder : Object.keys(save.profiles);

    Object.keys(save.profiles).forEach((profileId) => {
      save.profiles[profileId] = normalizeProfile(save.profiles[profileId]);
    });

    save.profileOrder = save.profileOrder.filter((profileId) => Boolean(save.profiles[profileId]));

    if (save.lastProfileId && !save.profiles[save.lastProfileId]) {
      save.lastProfileId = save.profileOrder[0] || null;
    }

    return save;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return normalizeSave(raw ? JSON.parse(raw) : createSaveFile());
    } catch (error) {
      console.warn("Could not load saved data. Starting a fresh save file.", error);
      return createSaveFile();
    }
  }

  function save(saveData) {
    const normalized = normalizeSave(saveData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      storageBlocked = false;
    } catch (error) {
      // Blocked (iframe/tracking prevention/private mode) or full: keep playing in memory.
      if (!storageBlocked) console.warn("Storage unavailable; progress will not be saved.", error);
      storageBlocked = true;
    }
    return normalized;
  }

  let storageBlocked = false;
  function isStorageBlocked() {
    return storageBlocked;
  }

  function addProfile(saveData, name) {
    const profile = createProfile(name);
    saveData.profiles[profile.id] = profile;
    saveData.profileOrder.push(profile.id);
    saveData.lastProfileId = profile.id;
    return profile;
  }

  function getActiveProfile(saveData) {
    if (!saveData.lastProfileId) {
      return null;
    }

    return saveData.profiles[saveData.lastProfileId] || null;
  }

  function getLevelIndex(levelId) {
    return GameData.levels.findIndex((level) => level.id === levelId);
  }

  function unlockNextLevel(profile, levelId) {
    const currentIndex = getLevelIndex(levelId);
    const nextLevel = GameData.levels[currentIndex + 1];

    if (!nextLevel) {
      return null;
    }

    if (!profile.unlockedLevels.includes(nextLevel.id)) {
      profile.unlockedLevels.push(nextLevel.id);
      return nextLevel;
    }

    return null;
  }

  function completeStage(profile, levelId, stageId, marks) {
    // A completed stage unlocks the next level in GameData.levels.
    if (!profile.completedStages[levelId]) {
      profile.completedStages[levelId] = [];
    }

    const alreadyCompletedStage = profile.completedStages[levelId].includes(stageId);
    if (!alreadyCompletedStage) {
      profile.completedStages[levelId].push(stageId);
    }

    if (!profile.completedLevels.includes(levelId)) {
      profile.completedLevels.push(levelId);
    }

    profile.levelMarks[levelId] = Number(profile.levelMarks[levelId] || 0) + Number(marks || 0);

    let ledgerTotal = 0;
    if (profile.scoreLedger && profile.scoreLedger.dailyRoute) {
      ledgerTotal += (Number(profile.scoreLedger.dailyRoute.baseMarks) || 0) + (Number(profile.scoreLedger.dailyRoute.completionBonusMarks) || 0);
    }
    profile.totalMarks = Object.values(profile.levelMarks).reduce((sum, value) => sum + Number(value || 0), 0) + ledgerTotal;
    profile.updatedAt = new Date().toISOString();

    return {
      alreadyCompletedStage,
      unlockedLevel: unlockNextLevel(profile, levelId)
    };
  }

  // Keeps the best star rating (1-3) for a mission and reports whether it improved.
  function recordStars(profile, levelId, stars) {
    if (!profile) return { previous: 0, best: 0, improved: false };
    profile.levelStars = profile.levelStars && typeof profile.levelStars === "object" ? profile.levelStars : {};
    const previous = Number(profile.levelStars[levelId]) || 0;
    const value = Math.min(3, Math.max(1, Math.round(Number(stars) || 1)));
    const best = Math.max(previous, value);
    profile.levelStars[levelId] = best;
    return { previous, best, improved: best > previous };
  }

  function markActivity(saveData) {
    // Track the last time any activity happened (used for session freshness).
    if (saveData && typeof saveData === "object") {
      saveData.lastActivityAt = new Date().toISOString();
    }
  }

  function awardProfileMarks(profile, reward) {
    if (!profile || !reward) return { awarded: false, reason: "invalid_args" };
    const marks = Number(reward.marks || 0);
    if (marks <= 0) return { awarded: false, reason: "zero_marks" };

    if (reward.rewardId) {
      if (!profile.claimedRewards) profile.claimedRewards = [];
      if (profile.claimedRewards.includes(reward.rewardId)) {
        return { awarded: false, reason: "already_claimed" };
      }
      profile.claimedRewards.push(reward.rewardId);
      if (profile.claimedRewards.length > 200) {
        profile.claimedRewards = profile.claimedRewards.slice(-100);
      }
    }

    if (!profile.scoreLedger) profile.scoreLedger = {};
    if (!profile.scoreLedger.dailyRoute) profile.scoreLedger.dailyRoute = { baseMarks: 0, completionBonusMarks: 0 };

    if (reward.source === "daily-route") {
      if (reward.category === "completion-bonus") {
        profile.scoreLedger.dailyRoute.completionBonusMarks = (profile.scoreLedger.dailyRoute.completionBonusMarks || 0) + marks;
        profile.bonusMarks = profile.scoreLedger.dailyRoute.completionBonusMarks;
      } else {
        profile.scoreLedger.dailyRoute.baseMarks = (profile.scoreLedger.dailyRoute.baseMarks || 0) + marks;
      }
    }

    profile.totalMarks = (Number(profile.totalMarks) || 0) + marks;
    profile.updatedAt = new Date().toISOString();
    return { awarded: true };
  }

  function recordSession(profile, session) {
    // Record a learning session for analytics.
    if (!profile || !session) return;
    if (!profile.sessions) profile.sessions = [];
    profile.sessions.push({
      dateKey: session.dateKey || "",
      startedAt: session.startedAt || new Date().toISOString(),
      durationSeconds: session.durationSeconds || 0,
      activities: session.activities || [],
      marks: session.marks || 0
    });
    // Keep sessions bounded
    if (profile.sessions.length > 50) {
      profile.sessions = profile.sessions.slice(-30);
    }
  }

  window.GameStorage = {
    STORAGE_KEY,
    SAVE_SCHEMA_VERSION,
    load,
    save,
    addProfile,
    isStorageBlocked,
    getActiveProfile,
    completeStage,
    recordStars,
    markActivity,
    awardProfileMarks,
    recordSession
  };
})();
