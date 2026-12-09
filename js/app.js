(function () {
  "use strict";

  const app = document.getElementById("app");
  const GAME_WORLD_V2_ENABLED = true;
  // Scene-first shell is deliberately isolated from level logic so the original
  // games can be converted one family at a time and rolled back independently.
  const IMMERSIVE_GAMEPLAY_SHELL_ENABLED = true;
  document.body.classList.toggle("game-world-v2", GAME_WORLD_V2_ENABLED);

  // Public portfolio demo (js/config.js demo:true) and builds without a
  // league server URL hide every online feature; local play is unaffected.
  const DEMO_MODE = Boolean(window.APP_CONFIG && window.APP_CONFIG.demo);
  function onlineFeaturesAvailable() {
    return !DEMO_MODE && Boolean(window.OnlineLeague && window.OnlineLeague.isOnlineAvailable && window.OnlineLeague.isOnlineAvailable());
  }

  // Tablet/TV fit-screen foundation. Individual screens opt into contained
  // stages in later phases; this only provides stable viewport metrics and
  // density hints without shrinking the whole interface.
  const FIT_SCREEN_MIN_WIDTH = 900;
  let fitLayoutFrame = 0;

  function updateFitLayout() {
    const viewport = window.visualViewport;
    const width = Math.round(viewport && viewport.width ? viewport.width : window.innerWidth || 0);
    const height = Math.round(viewport && viewport.height ? viewport.height : window.innerHeight || 0);
    const usableWidth = Math.max(width, 1);
    const usableHeight = Math.max(height, 1);
    const viewportAspect = usableWidth / usableHeight;
    const isLandscape = usableWidth >= usableHeight;
    const isPortraitMobile = !isLandscape && width <= 600;
    const isFitScreen = width >= FIT_SCREEN_MIN_WIDTH && isLandscape;
    const shape = !isFitScreen
      ? "fallback"
      : viewportAspect >= 1.68
        ? "wide"
        : viewportAspect >= 1.45
          ? "standard"
          : "tall";
    const density = isPortraitMobile
      ? "portrait"
      : !isFitScreen
        ? "fallback"
      : width >= 1280 && height >= 760
        ? "roomy"
        : width >= 1024 && height >= 650
          ? "compact"
          : "short";

    document.body.classList.toggle("game-fit-mode", isFitScreen);
    document.body.classList.toggle("game-portrait-mode", isPortraitMobile);
    document.body.dataset.fitDensity = density;
    document.body.dataset.fitShape = shape;
    document.documentElement.style.setProperty("--fit-viewport-height", `${usableHeight}px`);
    document.documentElement.style.setProperty("--fit-viewport-width", `${usableWidth}px`);
    document.documentElement.style.setProperty("--fit-viewport-long-side", `${Math.max(usableWidth, usableHeight)}px`);
    document.documentElement.style.setProperty("--fit-viewport-short-side", `${Math.min(usableWidth, usableHeight)}px`);
    document.documentElement.style.setProperty("--fit-viewport-aspect", viewportAspect.toFixed(4));
    app.classList.toggle("fit-mode-active", isFitScreen);
  }

  function queueFitLayoutUpdate() {
    if (fitLayoutFrame) return;
    fitLayoutFrame = requestAnimationFrame(() => {
      fitLayoutFrame = 0;
      updateFitLayout();
    });
  }

  updateFitLayout();
  window.addEventListener("resize", queueFitLayoutUpdate, { passive: true });
  window.addEventListener("orientationchange", queueFitLayoutUpdate, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", queueFitLayoutUpdate, { passive: true });
  // The world now supports both portrait phones and landscape tablet/TV play.

  let saveData = GameStorage.load();
  let screen = "mainMenu";
  let lastRenderedScreen = "";
  let screenParams = {};
  let selectedChapterId = null;
  let selectedWorldLevelId = null;
  let feedbackText = saveData.settings.language === "en" ? "Tap a letter to hear its name." : "Ketik huruf untuk mendengar namanya.";
  let volumeMenuOpen = false;
  let profileModalOpen = !GameStorage.getActiveProfile(saveData);
  let selectedLetter = GameData.jawiLetters[0];
  let letterLibraryPage = 0;
  const LETTER_LIBRARY_PAGE_SIZE = 14;
  let activeDrag = null;
  let gameMode = "solo";
  let p1ProfileId = saveData.lastProfileId || null;
  let p2ProfileId = null;
  let selectingPlayer2 = false;
  let showSplash = true;
  let challengeMode = false;
  let challengeTimeRemaining = 20;
  let timerInterval = null;
  let lastQuestionIndex = -1;
  let lastLevelScreen = "";
  let dailyRouteFeedback = "";
  let storyReviewRouteFeedback = "";
  let workshopFeedback = "";
  let workshopGroupFilter = "all";
  let parentDashboardPage = "overview";
  let workshopPage = "library";
  let workshopCreateStep = 0;
  let workshopLibraryPage = 0;
  let workshopDraft = { targetIndex: "0" };
  let pronunciationState = {
    wordIndex: 0,
    theme: "all",
    recording: false, starting: false, recordingAvailable: false,
    elapsed: 0,
    feedback: "",
    lastError: ""
  };
  let learningSession = { startedAt: null, activities: [] };
  let calmPracticeMode = false;
  let detectiveFocus = null;
  let storyAudioTimer = null;
  let storyAudioRun = 0;
  let storyAudioPlaying = false;
  let tracePickerOpen = false;
  let tracePickerPage = 0;
  let levelSelectPage = 0;
  let passportPage = 0;
  let leaguePage = 0;
  // Progress Journal view state. Keep these local to the current session so
  // the Prestasi screen can render and its tabs/pager can update safely.
  let dashboardProfileIndex = 0;
  let dashboardPage = 0;
  let dashboardTab = "badges";

  // Auto-dismiss splash screen after 2.5 seconds
  setTimeout(() => {
    showSplash = false;
    render();
  }, 2500);

  const TRANSLATIONS = {
    en: {
      solo: "Solo Play",
      together: "Together Play",
      progress: "Progress",
      settings: "Settings",
      mainSubtitle: "Let's learn Jawi in a fun and easy way!",
      createProfile: "Create & Play!",
      noProfiles: "No profiles found. Create one below to start learning!",
      enterName: "Enter new player name...",
      selectProfile: "Select Profile",
      selectPlayer2: "Select Player 2",
      marks: "marks",
      player1: "Player 1",
      player2: "Player 2",
      vs: "VS",
      selecting: "Selecting...",
      p1mustbeDiff: "Player 2 must be a different profile!",
      tryAgain: "Try again",
      goodJob: "Good job!",
      startAdventure: "Start Adventure",
      back: "Back",
      menu: "Menu",
      totalMarks: "Total Marks",
      levelsCompleted: "Levels Completed",
      objective: "Objective",
      complete: "Complete!",
      congrats: "Congratulations!",
      level: "Level",
      tahniah: "Tahniah!",
      wellDone: "Well done!",
      backToMenu: "Back to Menu",
      playAgain: "Play Again",
      sound: "Sound",
      music: "Music",
      volume: "Volume",
      language: "Language",
      p1: "P1",
      p2: "P2",
      success: "Good job!",
      fail: "Try again",
      finished: "Finished!",
      correct: "Correct!",
      wrong: "Try again!",
      clear: "Clear",
      next: "Next",
      nextLetter: "Next Letter",
      finishLevel: "Finish Level",
      reset: "Reset"
    },
    ms: {
      solo: "Main Solo",
      together: "Main Bersama",
      progress: "Prestasi",
      settings: "Tetapan",
      mainSubtitle: "Jom belajar Jawi dengan cara yang menyeronokkan dan mudah!",
      createProfile: "Cipta & Main!",
      noProfiles: "Tiada profil dijumpai. Cipta satu di bawah untuk mula belajar!",
      enterName: "Masukkan nama pemain baru...",
      selectProfile: "Pilih Profil",
      selectPlayer2: "Pilih Pemain 2",
      marks: "markah",
      player1: "Pemain 1",
      player2: "Pemain 2",
      vs: "LWN",
      selecting: "Memilih...",
      p1mustbeDiff: "Pemain 2 mestilah profil yang berbeza!",
      tryAgain: "Cuba lagi",
      goodJob: "Syabas!",
      startAdventure: "Mula Pengembaraan",
      back: "Kembali",
      menu: "Menu",
      totalMarks: "Jumlah Markah",
      levelsCompleted: "Tahap Selesai",
      objective: "Objektif",
      complete: "Selesai!",
      congrats: "Tahniah!",
      level: "Tahap",
      tahniah: "Tahniah!",
      wellDone: "Syabas!",
      backToMenu: "Kembali ke Menu",
      playAgain: "Main Lagi",
      sound: "Bunyi",
      music: "Muzik",
      volume: "Kelantangan",
      language: "Bahasa",
      p1: "P1",
      p2: "P2",
      success: "Syabas!",
      fail: "Cuba lagi",
      finished: "Selesai!",
      correct: "Betul!",
      wrong: "Cuba lagi!",
      clear: "Padam",
      next: "Seterusnya",
      nextLetter: "Huruf Seterusnya",
      finishLevel: "Selesai Tahap",
      reset: "Set Semula"
    }
  };

  function t(key) {
    const lang = (saveData.settings && saveData.settings.language) || "ms";
    return TRANSLATIONS[lang][key] || key;
  }

  function gameText(en, ms) {
    return saveData.settings.language === "en" ? en : ms;
  }

  function getL(obj, field) {
    const lang = (saveData.settings && saveData.settings.language) || "ms";
    if (lang === "ms" && obj[field + "_ms"]) return obj[field + "_ms"];
    return obj[field];
  }
  const LEVEL_SKILLS = {
    level1: { en: "Recognise", ms: "Kenal" }, level2: { en: "Listen", ms: "Dengar" },
    level3: { en: "Trace", ms: "Surih" }, level4: { en: "Assemble", ms: "Cantum" },
    level5: { en: "Find", ms: "Cari" }, level6: { en: "React", ms: "Pantas" },
    level7: { en: "Remember", ms: "Ingat" }, level8: { en: "Sequence", ms: "Susun" },
    level9: { en: "Build", ms: "Bina" }, level10: { en: "Read", ms: "Baca" },
    level11: { en: "Understand", ms: "Faham" }, level12: { en: "Review", ms: "Ulang kaji" },
    level13: { en: "Use", ms: "Guna" }, level14: { en: "Forge", ms: "Tempa" },
    level15: { en: "Compose", ms: "Bina ayat" }, level16: { en: "Tell", ms: "Bercerita" }
  };

  function renderLevelSkillBadge(level) {
    const skill = LEVEL_SKILLS[level && level.id] || { en: "Practise", ms: "Latih" };
    const isEn = saveData.settings.language === "en";
    return `<span class="level-skill-badge">${isEn ? skill.en : skill.ms}</span>`;
  }

  function renderStoryJourney(activeStep) {
    const isEn = saveData.settings.language === "en";
    const profile = activeProfile() || {};
    const steps = [
      { id: "read", icon: "1", en: "Read", ms: "Baca", complete: (profile.completedLevels || []).includes("level11") },
      { id: "review", icon: "2", en: "Review", ms: "Ulang kaji", complete: Boolean(profile.storyReviewRoute && profile.storyReviewRoute.claimedReward) },
      { id: "sequence", icon: "3", en: "Order", ms: "Susun", complete: (profile.completedLevels || []).includes("level16") },
      { id: "workshop", icon: "4", en: "Create", ms: "Cipta", complete: (saveData.customStories || []).length > 0 }
    ];
    return `<section class="story-journey-ribbon" aria-label="${isEn ? "Story Journey" : "Perjalanan Cerita"}"><div><span class="story-journey-eyebrow">${isEn ? "Story Journey" : "Perjalanan Cerita"}</span><strong>${isEn ? "Read, review, order, and create." : "Baca, ulang kaji, susun, dan cipta."}</strong></div><ol>${steps.map((step) => `<li class="${step.id === activeStep ? "is-current" : ""} ${step.complete ? "is-complete" : ""}"><span>${step.complete ? "✓" : step.icon}</span><small>${isEn ? step.en : step.ms}</small></li>`).join("")}</ol></section>`;
  }

  function getStories() {
    return [...(GameData.stories || []), ...(saveData.customStories || [])];
  }
  function getStoryAssignments() {
    return Array.isArray(saveData.storyAssignments) ? saveData.storyAssignments : [];
  }
  function getStoryAssignmentProgress(profile, assignment) {
    const storyMap = new Map(getStories().map((story) => [story.id, story]));
    const storyIds = [...new Set((assignment && assignment.storyIds || []).map((storyId) => String(storyId)).filter((storyId) => storyMap.has(storyId)))];
    const analytics = profile && profile.storyAnalytics ? profile.storyAnalytics : {};
    const completedIds = storyIds.filter((storyId) => Number(analytics[storyId] && analytics[storyId].completed || 0) > 0);
    return { storyIds, completedIds, total: storyIds.length, completed: completedIds.length, percent: storyIds.length ? Math.round((completedIds.length / storyIds.length) * 100) : 0 };
  }
  function getActiveStoryAssignment(profile) {
    if (!profile) return null;
    return getStoryAssignments().find((assignment) => assignment.id === profile.activeStoryAssignmentId) || null;
  }
  function getAssignmentNextStoryIndex(profile, assignment) {
    const progress = getStoryAssignmentProgress(profile, assignment);
    const nextId = progress.storyIds.find((storyId) => !progress.completedIds.includes(storyId));
    const index = getStories().findIndex((story) => story.id === nextId);
    return index >= 0 ? index : 0;
  }

  const DEFAULT_GAME_VOLUME = 0.5;
  let bgMusicAudio = null;
  let uiAudioContext = null;
  const levelState = {};

  const UI_SOUND_PACK = {
    tap: [
      { frequency: 520, duration: 0.035, gain: 0.025, type: "sine" },
      { frequency: 700, start: 0.025, duration: 0.04, gain: 0.02, type: "sine" }
    ],
    correct: [
      { frequency: 523.25, duration: 0.08, gain: 0.045, type: "triangle" },
      { frequency: 659.25, start: 0.07, duration: 0.09, gain: 0.04, type: "triangle" }
    ],
    wrong: [
      { frequency: 220, duration: 0.08, gain: 0.035, type: "sine" },
      { frequency: 174.61, start: 0.07, duration: 0.1, gain: 0.03, type: "sine" }
    ],
    streak: [
      { frequency: 523.25, duration: 0.07, gain: 0.04, type: "triangle" },
      { frequency: 659.25, start: 0.06, duration: 0.07, gain: 0.04, type: "triangle" },
      { frequency: 783.99, start: 0.12, duration: 0.12, gain: 0.045, type: "triangle" }
    ],
    stamp: [
      { frequency: 140, duration: 0.055, gain: 0.055, type: "square" },
      { frequency: 420, start: 0.04, duration: 0.06, gain: 0.025, type: "sine" }
    ],
    badge: [
      { frequency: 659.25, duration: 0.08, gain: 0.04, type: "triangle" },
      { frequency: 783.99, start: 0.07, duration: 0.08, gain: 0.04, type: "triangle" },
      { frequency: 1046.5, start: 0.14, duration: 0.16, gain: 0.045, type: "triangle" }
    ],
    reward: [
      { frequency: 392, duration: 0.08, gain: 0.04, type: "triangle" },
      { frequency: 523.25, start: 0.07, duration: 0.09, gain: 0.04, type: "triangle" },
      { frequency: 659.25, start: 0.15, duration: 0.16, gain: 0.045, type: "triangle" }
    ],
    chapter: [
      { frequency: 392, duration: 0.09, gain: 0.04, type: "triangle" },
      { frequency: 523.25, start: 0.08, duration: 0.09, gain: 0.04, type: "triangle" },
      { frequency: 659.25, start: 0.16, duration: 0.09, gain: 0.045, type: "triangle" },
      { frequency: 783.99, start: 0.24, duration: 0.2, gain: 0.05, type: "triangle" }
    ]
  };

  function activeProfile() {
    return GameStorage.getActiveProfile(saveData);
  }

  setTimeout(preloadAllAudio, 100);

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function gameIcon(name) {
    const safeName = /^[a-z0-9-]+$/i.test(String(name || "")) ? String(name) : "star";
    return '<svg class="game-icon" aria-hidden="true" focusable="false"><use href="assets/ui/game-icons.svg?v=20260791#' + safeName + '"></use></svg>';
  }
  const OWL_POSE_ASSETS = Object.freeze({
    welcome: "assets/ui/owl-welcome.webp",
    guide: "assets/ui/owl-guide.webp",
    thinking: "assets/ui/owl-thinking.webp",
    celebrate: "assets/ui/owl-celebrate.webp"
  });

  function owlPoseAsset(pose) {
    return OWL_POSE_ASSETS[pose] || OWL_POSE_ASSETS.guide;
  }
  const BADGES = [
    { id: "first_steps", icon: "star", title_en: "First Steps", title_ms: "Langkah Pertama", desc_en: "Complete Level 1: Learn Jawi letters.", desc_ms: "Selesaikan Tahap 1: Belajar huruf Jawi." },
    { id: "hot_streak", icon: "flame", title_en: "Hot Streak", title_ms: "Urutan Hebat", desc_en: "Get a streak of 5 correct answers in a row.", desc_ms: "Dapatkan 5 jawapan betul berturut-turut." },
    { id: "calligrapher", icon: "pencil", title_en: "Calligrapher", title_ms: "Ahli Seni Khat", desc_en: "Complete Level 3: Tracing Jawi letters.", desc_ms: "Selesaikan Tahap 3: Surih huruf Jawi." },
    { id: "puzzle_master", icon: "puzzle", title_en: "Puzzle Master", title_ms: "Pakar Teka-Teki", desc_en: "Complete Level 4: Jawi jigsaw puzzle.", desc_ms: "Selesaikan Tahap 4: Teka-teki huruf Jawi." },
    { id: "balloon_buster", icon: "balloon", title_en: "Balloon Buster", title_ms: "Pelepas Belon", desc_en: "Complete Level 6: Balloon popping game.", desc_ms: "Selesaikan Tahap 6: Permainan meletup belon." },
    { id: "story_reader", icon: "book", title_en: "Story Reader", title_ms: "Pembaca Cerita", desc_en: "Complete Level 11: Story reading quiz.", desc_ms: "Selesaikan Tahap 11: Kuiz bacaan cerita." },
    { id: "story_pathfinder", icon: "compass", title_en: "Story Pathfinder", title_ms: "Penjelajah Cerita", desc_en: "Complete the full 14-story reading path.", desc_ms: "Selesaikan laluan bacaan 14 cerita." },
    { id: "mail_carrier", icon: "envelope", title_en: "Mail Carrier", title_ms: "Penghantar Surat", desc_en: "Complete Level 13: Jawi Post Office.", desc_ms: "Selesaikan Tahap 13: Pejabat Pos Jawi." },
    { id: "jawi_champion", icon: "trophy", title_en: "Jawi Champion", title_ms: "Wira Jawi", desc_en: "Complete Level 12: Final Adventure!", desc_ms: "Selesaikan Tahap 12: Pengembaraan Akhir!" },
    { id: "village_stars", icon: "star", title_en: "Village Stars", title_ms: "Bintang Kampung", desc_en: "Earn 3 stars on every mission in one chapter.", desc_ms: "Dapatkan 3 bintang bagi setiap misi dalam satu bab." },
    { id: "perfect_score", icon: "check", title_en: "Perfect Score", title_ms: "Markah Sempurna", desc_en: "Reach 100+ total marks in your profile.", desc_ms: "Capai 100+ markah keseluruhan dalam profil." }
  ];

  let newlyUnlockedBadge = null;
  let badgeToastTimer = null;

  // First-run home tour: the owl points at four places, one at a time.
  const HOME_TOUR_STEPS = [
    { target: '[data-action="continue-learning"]', en: "Tap here to start your next mission.", ms: "Ketik di sini untuk mula misi seterusnya." },
    { target: '.home-destinations [data-action="open-world-map"], [data-action="open-world-map"]', en: "This is Kampung Jawi. Every mission lights up a place in the village.", ms: "Ini Kampung Jawi. Setiap misi menerangi satu tempat di kampung." },
    { target: '[data-screen="myBook"]', en: "Your stickers and mission stamps live in My Book.", ms: "Pelekat dan setem misi anda ada dalam Buku Saya." },
    { target: '.hud-orb-settings', en: "Grown-ups can change sound, text size and more here.", ms: "Ibu bapa boleh tukar bunyi, saiz teks dan lain-lain di sini." }
  ];
  let homeTourStep = null;

  function shouldStartHomeTour(profile) {
    return Boolean(profile && !profile.tourSeen && gameMode !== "coop" && !profileModalOpen && !showSplash);
  }

  function endHomeTour() {
    const profile = activeProfile();
    if (profile) profile.tourSeen = true;
    homeTourStep = null;
    persist();
  }

  function renderHomeTour() {
    if (homeTourStep === null || screen !== "mainMenu") return "";
    const step = HOME_TOUR_STEPS[homeTourStep];
    if (!step) return "";
    const isEn = saveData.settings.language === "en";
    const isLast = homeTourStep === HOME_TOUR_STEPS.length - 1;
    const dots = HOME_TOUR_STEPS.map((_, index) => `<i class="${index === homeTourStep ? "is-active" : ""}"></i>`).join("");
    return `
      <div class="home-tour" role="dialog" aria-modal="true" aria-label="${isEn ? "Village tour" : "Lawatan kampung"}">
        <div class="home-tour-spotlight" aria-hidden="true"></div>
        <div class="home-tour-card">
          <img src="${owlPoseAsset("welcome")}" alt="" class="home-tour-owl">
          <div class="home-tour-copy">
            <small>${isEn ? "Owl tour" : "Lawatan burung hantu"} · ${homeTourStep + 1}/${HOME_TOUR_STEPS.length}</small>
            <p>${escapeHtml(isEn ? step.en : step.ms)}</p>
            <div class="home-tour-dots" aria-hidden="true">${dots}</div>
          </div>
          <div class="home-tour-actions">
            <button class="button-secondary" data-action="tour-skip">${isEn ? "Skip" : "Langkau"}</button>
            <button class="button-primary" data-action="tour-next">${isLast ? (isEn ? "Let's play!" : "Jom main!") : (isEn ? "Next" : "Seterusnya")}</button>
          </div>
        </div>
      </div>`;
  }

  window.addEventListener("resize", () => { if (homeTourStep !== null) positionHomeTour(); });

  function positionHomeTour() {
    const overlay = document.querySelector(".home-tour");
    if (!overlay || homeTourStep === null) return;
    const step = HOME_TOUR_STEPS[homeTourStep];
    const target = step && [...document.querySelectorAll(step.target)].find((el) => el.getBoundingClientRect().width > 0);
    const spot = overlay.querySelector(".home-tour-spotlight");
    const card = overlay.querySelector(".home-tour-card");
    overlay.classList.toggle("has-no-target", !target);
    if (!target) {
      spot.style.display = "none";
      card.style.top = "50%";
      card.style.transform = "translate(-50%, -50%)";
      return;
    }
    card.style.transform = "";
    const rect = target.getBoundingClientRect();
    const pad = 8;
    spot.style.display = "block";
    spot.style.left = rect.left - pad + "px";
    spot.style.top = rect.top - pad + "px";
    spot.style.width = rect.width + pad * 2 + "px";
    spot.style.height = rect.height + pad * 2 + "px";
    const below = rect.bottom + 16;
    const cardHeight = card.offsetHeight || 150;
    card.style.top = (below + cardHeight < window.innerHeight ? below : Math.max(12, rect.top - cardHeight - 16)) + "px";
    const step0Text = saveData.settings.language === "en" ? step.en : step.ms;
    if (overlay.dataset.spoken !== String(homeTourStep)) {
      overlay.dataset.spoken = String(homeTourStep);
      speak(step0Text);
    }
  }

  function awardBadge(profileId, badgeId) {
    if (!profileId) return;
    const profile = saveData.profiles[profileId];
    if (!profile) return;
    
    if (!profile.badges) {
      profile.badges = [];
    }
    
    if (!profile.badges.includes(badgeId)) {
      profile.badges.push(badgeId);
      persist();
      
      newlyUnlockedBadge = BADGES.find(b => b.id === badgeId);
      if (newlyUnlockedBadge) {
        playUiSound("badge");
        speak("Fantastic! You earned a new badge!");
        render(); // render immediate feedback overlay
        clearTimeout(badgeToastTimer);
        badgeToastTimer = setTimeout(() => {
          newlyUnlockedBadge = null;
          render();
        }, 4000);
      }
    }
  }

  function checkAndAwardAchievements(profileId) {
    if (!profileId) return;
    const profile = saveData.profiles[profileId];
    if (!profile) return;
    if (profile.totalMarks >= 100) {
      awardBadge(profileId, "perfect_score");
    }
    const stars = profile.levelStars || {};
    const hasStarChapter = (GameData.worldChapters || []).some((chapter) => (chapter.levelIds || []).length > 0 && chapter.levelIds.every((id) => stars[id] === 3));
    if (hasStarChapter) awardBadge(profileId, "village_stars");
  }

  // Stars from first-try accuracy: 3 = 90%+, 2 = 70%+, 1 = mission complete.
  function starsFromTally(tally) {
    const total = tally.correct + tally.wrong;
    if (total === 0) return 3;
    const accuracy = tally.correct / total;
    if (accuracy >= 0.9) return 3;
    if (accuracy >= 0.7) return 2;
    return 1;
  }

  function renderStarRow(count, extraClass) {
    const filled = Math.max(0, Math.min(3, Number(count) || 0));
    const stars = [1, 2, 3].map((n) => `<span class="star-slot ${n <= filled ? "is-filled" : ""}" style="--star-delay:${n * 180}ms">${gameIcon("star")}</span>`).join("");
    return `<span class="star-row ${extraClass || ""}" role="img" aria-label="${filled}/3">${stars}</span>`;
  }

  function startQuestionTimer(onTimeUp) {
    if (timerInterval) clearInterval(timerInterval);
    if (!challengeMode) return;
    
    challengeTimeRemaining = 20;
    
    // Update visual components immediately
    setTimeout(() => {
      const bar = document.getElementById("timerProgressFill");
      if (bar) {
        bar.style.width = "100%";
        bar.style.background = "#10B981";
      }
      const text = document.getElementById("timerText");
      if (text) {
        text.innerText = "20s";
      }
    }, 10);

    timerInterval = setInterval(() => {
      challengeTimeRemaining--;
      
      const bar = document.getElementById("timerProgressFill");
      if (bar) {
        const percent = (challengeTimeRemaining / 20) * 100;
        bar.style.width = percent + "%";
        if (percent < 30) {
          bar.style.background = "#EF4444";
        } else if (percent < 60) {
          bar.style.background = "#FBBF24";
        } else {
          bar.style.background = "#10B981";
        }
      }
      
      const text = document.getElementById("timerText");
      if (text) {
        text.innerText = challengeTimeRemaining + "s";
      }
      
      if (challengeTimeRemaining <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        onTimeUp();
      }
    }, 1000);
  }
  
  function stopQuestionTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function handleTimeUp() {
    const state = levelState[screen];
    if (!state || state.answered) return;
    
    recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
    speak("Try again");
    feedbackText = saveData.settings.language === "en" ? "⏰ Time's up! Try the next one!" : "⏰ Masa tamat! Cuba yang seterusnya!";
    
    if (screen === "level1" || screen === "level2") {
      state.answered = true;
      state.lastWrong = "TIMEOUT";
      state.streak = 0;
    } else if (screen === "level6") {
      state.wrongTap = "TIMEOUT";
      state.streak = 0;
      state.waiting = true;
      render();
      setTimeout(() => {
        state.waiting = false;
        state.wrongTap = null;
        state.index++;
        if (state.index >= GameData.quizLength) {
          finishStage("level6", "balloon-pop", state.marks, 0);
        } else {
          state.question = makeLetterQuestion();
          state.popped = [];
          render();
        }
      }, 1500);
    } else if (screen === "level10") {
      state.answered = true;
      state.lastWrong = "TIMEOUT";
      state.streak = 0;
      state.waiting = true;
      render();
      setTimeout(() => {
        state.wordIndex++;
        if (state.wordIndex >= GameData.words.length) {
          finishStage("level10", "read-word", state.marks, 0);
        } else {
          setupReadWord(state);
          render();
        }
      }, 1500);
    } else if (screen === "level11") {
      state.answered = true;
      state.lastWrong = "TIMEOUT";
      state.streak = 0;
      state.waiting = true;
      render();
      setTimeout(() => {
        state.storyIndex++;
        if (state.storyIndex >= getStories().length) {
          finishStage("level11", "story-quiz", state.marks, 0);
        } else {
          setupStoryStage(state);
          render();
        }
      }, 1500);
    } else if (screen === "level12") {
      state.answered = true;
      state.lastWrong = "TIMEOUT";
      state.streak = 0;
      state.waiting = true;
      render();
      setTimeout(() => {
        state.index++;
        state.answered = false;
        state.lastWrong = null;
        state.waiting = false;
        if (state.index >= state.questions.length) {
          finishStage("level12", "adventure-quiz", state.marks, 0);
        } else {
          const nextQ = state.questions[state.index];
          if (nextQ && nextQ.speakText) {
            setTimeout(() => { speak(nextQ.speakText); }, 500);
          }
          render();
        }
      }, 1500);
    }
    render();
  }

  function renderTimerBar() {
    if (!challengeMode || gameMode === "coop") return "";
    return `
      <div class="timer-container">
        <div class="timer-track">
          <div id="timerProgressFill" class="timer-fill" style="width: 100%;"></div>
        </div>
        <span id="timerText" class="timer-label">20s</span>
      </div>
    `;
  }

  // First-try accuracy for the current mission run, per player. Used for star ratings.
  let sessionTally = { p1: { correct: 0, wrong: 0 }, p2: { correct: 0, wrong: 0 } };

  function resetSessionTally() {
    sessionTally = { p1: { correct: 0, wrong: 0 }, p2: { correct: 0, wrong: 0 } };
  }

  function recordSessionAnswer(isCorrect, playerLabel) {
    const bucket = sessionTally[playerLabel === "P2" ? "p2" : "p1"];
    if (isCorrect) bucket.correct += 1;
    else bucket.wrong += 1;
  }

  function updateStreak(pState, isCorrect, playerLabel) {
    recordSessionAnswer(isCorrect, playerLabel);
    if (isCorrect) {
      stopQuestionTimer();
      pState.streak = (pState.streak || 0) + 1;
      pState.maxStreak = Math.max(pState.maxStreak || 0, pState.streak);
      
      let bonus = 0;
      let msg = "";
      if (pState.streak === 3) {
        bonus = 3;
        msg = saveData.settings.language === "en" 
          ? `${playerLabel ? playerLabel + ': ' : ''}3-in-a-row! +3 bonus!`
          : `${playerLabel ? playerLabel + ': ' : ''}3 berturut-turut! +3 bonus!`;
      } else if (pState.streak === 5) {
        bonus = 5;
        msg = saveData.settings.language === "en" 
          ? `${playerLabel ? playerLabel + ': ' : ''}5-in-a-row! Super Hot! +5 bonus!`
          : `${playerLabel ? playerLabel + ': ' : ''}5 berturut-turut! Hebat! +5 bonus!`;
      } else {
        msg = saveData.settings.language === "en" 
          ? `${playerLabel ? playerLabel + ': ' : ''}Streak: ${pState.streak}`
          : `${playerLabel ? playerLabel + ': ' : ''}Urutan: ${pState.streak}`;
      }
      
      let speedBonus = 0;
      if (challengeMode && gameMode !== "coop" && challengeTimeRemaining >= 15) {
        speedBonus = 3;
        msg = saveData.settings.language === "en" 
          ? `Lightning Fast! +3 speed bonus!`
          : `Sangat Pantas! +3 bonus kelajuan!`;
      }
      
      if (pState.streak >= 5) {
        let targetProfId = p1ProfileId;
        if (gameMode === "coop") {
          targetProfId = playerLabel === "P2" ? p2ProfileId : p1ProfileId;
        }
        awardBadge(targetProfId, "hot_streak");
      }

      pState.marks += bonus + speedBonus;
      feedbackText = msg;
      playUiSound(pState.streak >= 3 ? "streak" : "correct");
      return bonus + speedBonus;
    } else {
      stopQuestionTimer();
      pState.streak = 0;
      feedbackText = saveData.settings.language === "en" 
        ? `${playerLabel ? playerLabel + ': ' : ''}Almost! Try again.`
        : `${playerLabel ? playerLabel + ': ' : ''}Hampir! Cuba lagi.`;
      playUiSound("wrong");
      return 0;
    }
  }

  function beginLearningSession(activityId) {
    learningSession = { startedAt: Date.now(), activities: activityId ? [String(activityId)] : [] };
  }

  function finishLearningSession(levelId, stageId, p1Marks, p2Marks, p2Profile) {
    const startedAt = learningSession.startedAt || (Date.now() - 1000);
    const now = new Date();
    const dateKey = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((value) => String(value).padStart(2, "0")).join("-");
    const activities = [...new Set([...(learningSession.activities || []), levelId, stageId].filter(Boolean).map((value) => String(value)))];
    const baseSession = {
      dateKey,
      startedAt: new Date(startedAt).toISOString(),
      durationSeconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      activities
    };
    const p1 = saveData.profiles[p1ProfileId];
    if (p1 && GameStorage.recordSession) GameStorage.recordSession(p1, { ...baseSession, marks: p1Marks });
    if (p2Profile && GameStorage.recordSession) GameStorage.recordSession(p2Profile, { ...baseSession, marks: p2Marks || 0 });
    learningSession = { startedAt: null, activities: [] };
  }
  function setScreen(nextScreen, params) {
    if (nextScreen !== "level11") stopStoryAudio();
    screen = nextScreen;
    screenParams = params || {};
    render();
  }

  function showStorageNotice() {
    if (document.getElementById("storageNotice")) return;
    const en = saveData.settings && saveData.settings.language === "en";
    const note = document.createElement("div");
    note.id = "storageNotice";
    note.setAttribute("role", "status");
    note.style.cssText = "position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;max-width:min(92vw,560px);padding:10px 16px;border-radius:14px;background:#fff8e1;color:#3b2f4a;font:600 0.95rem Outfit,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer";
    note.textContent = en
      ? "Progress can't be saved in this window (browser storage is blocked). Open the game in its own tab to keep progress."
      : "Kemajuan tidak dapat disimpan dalam tetingkap ini (storan pelayar disekat). Buka permainan dalam tab sendiri untuk simpan kemajuan.";
    note.addEventListener("click", () => note.remove());
    document.body.appendChild(note);
  }

  function persist() {
    GameStorage.markActivity(saveData);
    saveData = GameStorage.save(saveData);
    if (GameStorage.isStorageBlocked()) showStorageNotice();
    updatePreloadedAudioVolume();
    updateMusicVolume();
  }

  const preloadedAudio = {};
  const uiVoicesEn = {
    "Good job": "voices/good-job.mp3",
    "Good job!": "voices/good-job.mp3",
    "Try again": "voices/try-again.mp3",
    "Try again.": "voices/try-again.mp3",
    "Well done": "voices/well-done.mp3",
    "Well done.": "voices/well-done.mp3",
    "Well done. You unlocked the next level.": "voices/unlocked.mp3",
    "Welcome": "voices/welcome.mp3",
    "Welcome to Genius Celik Jawi! Select Player 1 profile to begin or create a new profile.": "voices/welcome-long.mp3",
    "Great choice! Select Player 2 profile.": "voices/great-choice-p2.mp3",
    "Fantastic! You earned a new badge!": "voices/en_badge.mp3",
    "Fantastic!": "voices/en_badge.mp3",
    "Fantastic": "voices/en_badge.mp3",
    "Pop": "voices/en_pop.mp3",
    "Challenge mode enabled! Get ready!": "voices/en_challenge_on.mp3",
    "Challenge mode disabled.": "voices/en_challenge_off.mp3",
    "Mission 1. Recognize basic Jawi letter shapes and connect each letter with its sound or name.": "voices/en_brief_level1.mp3",
    "Mission 2. Improve listening skills and strengthen the sound-to-shape connection.": "voices/en_brief_level2.mp3",
    "Mission 3. Practice writing motion and remember Jawi letter shapes through drawing.": "voices/en_brief_level3.mp3",
    "Mission 4. Build visual recognition and problem-solving through a letter puzzle.": "voices/en_brief_level4.mp3",
    "Mission 5. Improve focus, observation, and visual letter recognition.": "voices/en_brief_level5.mp3",
    "Mission 6. Practice quick recognition with active, playful revision.": "voices/en_brief_level6.mp3",
    "Mission 7. Improve memory while reinforcing letter names and shapes.": "voices/en_brief_level7.mp3",
    "Mission 8. Learn alphabet progression and sequencing.": "voices/en_brief_level8.mp3",
    "Mission 9. Introduce simple Jawi spelling and letter combinations.": "voices/en_brief_level9.mp3",
    "Mission 10. Connect Jawi words with meaning and build early reading skills.": "voices/en_brief_level10.mp3",
    "Mission 11. Read Jawi in context and understand simple words in a story.": "voices/en_brief_level11.mp3",
    "Mission 12. Review everything learned and celebrate completing the Jawi adventure.": "voices/en_brief_level12.mp3",
    "Mission 13. Build reading fluency by connecting a complete Jawi word to its meaning in a playful scene.": "voices/en_brief_level13.mp3",
    "Mission 14. Sequence Jawi letters into a complete word and connect spelling with meaning.": "voices/en_brief_level14.mp3",
    "Mission 15. Connect familiar Jawi words in the correct order and read a complete sentence.": "voices/en_brief_level15.mp3",
    "Mission 16. Understand simple narrative order and connect sentences into a meaningful sequence.": "voices/en_brief_level16.mp3"
  };

  // Malay mode: callers pass an English cue ("Good job"); this is the Malay line
  // the child hears instead. Every Malay line has a Malaysian-voice clip below.
  const malayCueText = {
    "Good job": "Bagus!",
    "Good job!": "Bagus!",
    "Try again": "Cuba lagi!",
    "Try again.": "Cuba lagi!",
    "Well done": "Syabas!",
    "Well done.": "Syabas!",
    "Well done. You unlocked the next level.": "Syabas! Misi seterusnya sudah dibuka.",
    "Welcome": "Selamat datang ke Genius Celik Jawi!",
    "Great choice! Select Player 2 profile.": "Pilihan hebat! Pilih profil Pemain 2.",
    "Fantastic! You earned a new badge!": "Hebat! Anda dapat lencana baharu!",
    "Fantastic!": "Hebat!",
    "Fantastic": "Hebat!",
    "Pop": "Pop!",
    "Challenge mode enabled! Get ready!": "Mod Cabaran dibuka! Bersedia!",
    "Challenge mode disabled.": "Mod Cabaran ditutup."
  };

  // Malay line -> clip (ms-MY-YasminNeural, see voices/voice-pack-ms.json).
  const uiVoicesMs = {
    "Bagus!": "voices/good-job_ms.mp3",
    "Cuba lagi!": "voices/try-again_ms.mp3",
    "Syabas!": "voices/well-done_ms.mp3",
    "Syabas! Misi seterusnya sudah dibuka.": "voices/unlocked_ms.mp3",
    "Selamat datang ke Genius Celik Jawi!": "voices/welcome_ms.mp3",
    "Pilihan hebat! Pilih profil Pemain 2.": "voices/great-choice-p2_ms.mp3",
    "Hebat! Anda dapat lencana baharu!": "voices/badge_ms.mp3",
    "Hebat!": "voices/hebat_ms.mp3",
    "Pop!": "voices/pop_ms.mp3",
    "Mod Cabaran dibuka! Bersedia!": "voices/challenge-on_ms.mp3",
    "Mod Cabaran ditutup.": "voices/challenge-off_ms.mp3",
    "Ketik di sini untuk mula misi seterusnya.": "voices/tour-1_ms.mp3",
    "Ini Kampung Jawi. Setiap misi menerangi satu tempat di kampung.": "voices/tour-2_ms.mp3",
    "Pelekat dan setem misi anda ada dalam Buku Saya.": "voices/tour-3_ms.mp3",
    "Ibu bapa boleh tukar bunyi, saiz teks dan lain-lain di sini.": "voices/tour-4_ms.mp3",
    "Misi 1. Mengenali bentuk huruf Jawi asas dan menghubungkan setiap huruf dengan bunyi atau namanya.": "voices/ms_brief_level1.mp3",
    "Misi 2. Meningkatkan kemahiran mendengar dan mengukuhkan hubungan bunyi-ke-bentuk.": "voices/ms_brief_level2.mp3",
    "Misi 3. Berlatih gerakan menulis dan mengingati bentuk huruf Jawi melalui lukisan.": "voices/ms_brief_level3.mp3",
    "Misi 4. Membina pengecaman visual dan penyelesaian masalah melalui teka-teki huruf.": "voices/ms_brief_level4.mp3",
    "Misi 5. Meningkatkan fokus, pemerhatian, dan pengecaman huruf visual.": "voices/ms_brief_level5.mp3",
    "Misi 6. Berlatih pengecaman pantas dengan semakan yang aktif dan menyeronokkan.": "voices/ms_brief_level6.mp3",
    "Misi 7. Meningkatkan ingatan sambil mengukuhkan nama dan bentuk huruf.": "voices/ms_brief_level7.mp3",
    "Misi 8. Pelajari perkembangan dan urutan abjad.": "voices/ms_brief_level8.mp3",
    "Misi 9. Memperkenalkan ejaan Jawi mudah dan gabungan huruf.": "voices/ms_brief_level9.mp3",
    "Misi 10. Menghubungkan perkataan Jawi dengan makna dan membina kemahiran membaca awal.": "voices/ms_brief_level10.mp3",
    "Misi 11. Membaca Jawi dalam konteks dan memahami perkataan mudah dalam cerita.": "voices/ms_brief_level11.mp3",
    "Misi 12. Semak semua yang dipelajari dan raikan penamatan pengembaraan Jawi.": "voices/ms_brief_level12.mp3",
    "Misi 13. Membina kelancaran membaca dengan menghubungkan perkataan Jawi lengkap kepada maksudnya dalam suasana yang menyeronokkan.": "voices/ms_brief_level13.mp3",
    "Misi 14. Menyusun huruf Jawi menjadi perkataan lengkap dan menghubungkan ejaan dengan maksud.": "voices/ms_brief_level14.mp3",
    "Misi 15. Menghubungkan perkataan Jawi yang biasa dalam urutan betul dan membaca ayat lengkap.": "voices/ms_brief_level15.mp3",
    "Misi 16. Memahami urutan cerita mudah dan menghubungkan ayat menjadi urutan yang bermakna.": "voices/ms_brief_level16.mp3"
  };

  function getMusicVolume() {
    const volume = Number(saveData.settings && saveData.settings.musicVolume);
    return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.15;
  }

  function getVoiceVolume() {
    const volume = Number(saveData.settings && saveData.settings.voiceVolume);
    return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.85;
  }

  function createManagedAudio(src) {
    if (typeof Audio === "undefined") return null;
    const audio = new Audio();
    audio.preload = "none";
    if (src) audio.src = src;
    audio.setAttribute("aria-hidden", "true");
    audio.style.display = "none";
    if (document.body && !audio.parentNode) document.body.appendChild(audio);
    return audio;
  }
  function applyAudioVolume(audio) {
    if (audio) audio.volume = getVoiceVolume();
    return audio;
  }

  function getUiAudioContext() {
    if (typeof window === "undefined") return null;
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!uiAudioContext) uiAudioContext = new AudioContextCtor();
    if (uiAudioContext.state === "suspended") uiAudioContext.resume().catch(() => {});
    return uiAudioContext;
  }

  // Short vibration patterns for touch devices. Off when sound is off or the player turns haptics off.
  const HAPTIC_PATTERNS = { tap: 10, correct: 30, streak: [30, 40, 30], wrong: [20, 60, 20] };

  function hapticsEnabled() {
    return Boolean(saveData.settings && saveData.settings.soundOn && saveData.settings.haptics !== false);
  }

  function playHaptic(name) {
    const pattern = HAPTIC_PATTERNS[name];
    if (!pattern || !hapticsEnabled() || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    try { navigator.vibrate(pattern); } catch (error) {}
  }

  function playUiSound(name) {
    playHaptic(name);
    if (!saveData.settings || !saveData.settings.soundOn) return false;
    const notes = UI_SOUND_PACK[name];
    const context = notes && getUiAudioContext();
    if (!context) return false;
    const master = context.createGain();
    master.gain.value = Math.max(0.025, getVoiceVolume() * 0.32);
    master.connect(context.destination);
    const now = context.currentTime + 0.006;
    notes.forEach((note) => {
      const start = now + Number(note.start || 0);
      const duration = Math.max(0.025, Number(note.duration || 0.08));
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = note.type || "sine";
      oscillator.frequency.setValueAtTime(Number(note.frequency || 440), start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.001, Number(note.gain || 0.03)), start + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    });
    return true;
  }

  function updatePreloadedAudioVolume() {
    Object.values(preloadedAudio).forEach(applyAudioVolume);
  }

  function preloadAllAudio() {
    if (typeof Audio === "undefined") return;
    const sentenceItems = [...(GameData.sentenceMissions || []), ...(GameData.storySequences || []).flatMap((sequence) => sequence.sentences || [])];
    [...GameData.jawiLetters, ...GameData.words, ...GameData.storyWords, ...sentenceItems].forEach(item => {
      if (item.audio && !preloadedAudio[item.audio]) {
        const audio = applyAudioVolume(createManagedAudio(item.audio));
        preloadedAudio[item.audio] = audio;
      }
    });
    
    // Preload both English and Malay UI voices
    const allUiVoices = [
      ...Object.values(uiVoicesEn),
      ...Object.values(uiVoicesMs)
    ];
    allUiVoices.forEach(src => {
      if (!preloadedAudio[src]) {
        const audio = applyAudioVolume(createManagedAudio(src));
        preloadedAudio[src] = audio;
      }
    });
  }

  function shouldPlayMusic() {
    return Boolean(saveData.settings && saveData.settings.soundOn && saveData.settings.musicOn);
  }

  // Keep the music comfortably behind speech while preserving the saved slider position.
  const BACKGROUND_MUSIC_GAIN = 0.65;
  function updateMusicVolume() {
    if (bgMusicAudio) bgMusicAudio.volume = getMusicVolume() * BACKGROUND_MUSIC_GAIN;
  }

  function startBackgroundMusic() {
    if (!shouldPlayMusic()) return;
    if (!bgMusicAudio) {
      bgMusicAudio = createManagedAudio("voices/music/background_music.mp3");
      if (!bgMusicAudio) return;
      bgMusicAudio.loop = true;
    }
    updateMusicVolume();
    bgMusicAudio.play().catch(() => {});
  }

  function stopBackgroundMusic() {
    if (bgMusicAudio) bgMusicAudio.pause();
  }

  // Picks a device voice that matches the language of the text. Malay text never
  // takes an English voice while a Malay (or, failing that, Indonesian) voice exists.
  function pickDeviceVoice(synthVoices, lang) {
    const norm = (v) => String(v.lang || "").replace(/_/g, "-").toLowerCase();
    if (lang === "en") {
      return synthVoices.find(v => ["en-us", "en-gb", "en-ca", "en-au"].includes(norm(v)))
        || synthVoices.find(v => norm(v).startsWith("en-") && !["en-my", "en-id", "en-in"].includes(norm(v)))
        || synthVoices.find(v => norm(v).startsWith("en") && !norm(v).includes("my") && !norm(v).includes("id"))
        || null;
    }
    return synthVoices.find(v => norm(v) === "ms-my")
      || synthVoices.find(v => norm(v).startsWith("ms"))
      || synthVoices.find(v => /malay|melayu/i.test(String(v.name || "")))
      || synthVoices.find(v => norm(v) === "id-id")
      || synthVoices.find(v => norm(v).startsWith("id"))
      || null;
  }

  function speakDeviceVoice(text, lang, voicesReady) {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return false;
    try {
      const synth = window.speechSynthesis;
      // Voices load asynchronously on first use; wait briefly so the first line
      // does not fall back to the default (usually English) voice.
      if (!voicesReady && !(synth.getVoices() || []).length && typeof synth.addEventListener === "function") {
        let started = false;
        const start = () => {
          if (started) return;
          started = true;
          synth.removeEventListener("voiceschanged", start);
          speakDeviceVoice(text, lang, true);
        };
        synth.addEventListener("voiceschanged", start);
        setTimeout(start, 700);
        return true;
      }
      synth.cancel();
      window.__activeSpeechUtterances = window.__activeSpeechUtterances || [];
      const utterance = new SpeechSynthesisUtterance(String(text));
      window.__activeSpeechUtterances.push(utterance);
      let keepAliveTimer = setInterval(() => {
        if (!window.speechSynthesis || !window.speechSynthesis.speaking) {
          clearInterval(keepAliveTimer);
          return;
        }
        try {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } catch (e) {}
      }, 9000);
      const cleanup = () => {
        if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
        const idx = window.__activeSpeechUtterances.indexOf(utterance);
        if (idx !== -1) window.__activeSpeechUtterances.splice(idx, 1);
      };
      utterance.onend = cleanup;
      utterance.onerror = cleanup;
      utterance.lang = lang === "en" ? "en-US" : "ms-MY";
      try {
        const voice = pickDeviceVoice(synth.getVoices() || [], lang);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || utterance.lang;
        }
      } catch (e) {
        // Fallback if getVoices fails
      }
      utterance.volume = getVoiceVolume();
      utterance.rate = 0.92;
      synth.speak(utterance);
      return true;
    } catch (error) {
      return false;
    }
  }

  const JAWI_KAF_ALIASES = { "ك": "ک" };

  // Jawi content (letters, words, sentences) is Bahasa Melayu in both UI languages.
  function findMalayContent(text) {
    const glyph = JAWI_KAF_ALIASES[text] || text;
    const letter = GameData.jawiLetters.find((item) => item.name === text || item.letter === glyph);
    if (letter) return { text: letter.name, audio: letter.audio };
    const key = text.toLowerCase();
    const pools = [GameData.words, GameData.storyWords, GameData.vocabulary, GameData.sentenceMissions,
      ...(GameData.storySequences || []).map((sequence) => sequence.sentences || [])];
    for (const pool of pools) {
      const item = (pool || []).find((entry) => entry && String(entry.roman || "").toLowerCase() === key);
      if (item) return { text: item.roman, audio: item.audio || null };
    }
    return null;
  }

  let speechRun = 0;
  let activeVoiceAudio = null;

  function stopVoicePlayback() {
    speechRun += 1;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (activeVoiceAudio) {
      try { activeVoiceAudio.pause(); } catch (e) {}
      activeVoiceAudio.onended = null;
      activeVoiceAudio = null;
    }
    Object.values(preloadedAudio).forEach(a => {
      if (a && !a.paused) {
        try { a.pause(); } catch (e) {}
      }
      if (a) a.onended = null;
    });
  }

  // Plays clips one after another; any clip that fails is read by the device voice.
  function playVoiceClips(parts, lang) {
    const run = speechRun;
    const playAt = (index) => {
      if (run !== speechRun || index >= parts.length) return;
      const part = parts[index];
      const next = () => playAt(index + 1);
      const audio = part.src && typeof Audio !== "undefined" ? applyAudioVolume(preloadedAudio[part.src] || createManagedAudio(part.src)) : null;
      if (!audio) {
        speakDeviceVoice(part.text, lang);
        return;
      }
      let fallbackUsed = false;
      const fallback = () => {
        if (fallbackUsed || run !== speechRun) return;
        fallbackUsed = true;
        speakDeviceVoice(part.text, lang);
      };
      activeVoiceAudio = audio;
      audio.onerror = fallback;
      audio.onended = () => { audio.onended = null; setTimeout(next, 250); };
      audio.muted = false;
      try {
        if (typeof window !== "undefined" && window.navigator && /Android/i.test(window.navigator.userAgent)) {
          try { audio.load(); } catch (e) {}
        }
        audio.currentTime = 0;
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === "function") playResult.catch(fallback);
      } catch (error) {
        fallback();
      }
    };
    playAt(0);
    return true;
  }

  function speak(text) {
    if (!saveData.settings.soundOn) return false;
    const safeText = String(text || "").trim();
    if (!safeText) return false;
    const uiLang = (saveData.settings && saveData.settings.language) || "ms";
    let spoken = safeText;
    let lang = uiLang;
    let src = null;

    if (uiLang === "en") {
      src = uiVoicesEn[safeText] || (safeText.startsWith("Welcome") ? uiVoicesEn["Welcome"] : null);
    } else {
      spoken = malayCueText[safeText] || (safeText.startsWith("Welcome") ? malayCueText["Welcome"] : safeText);
      src = uiVoicesMs[spoken] || null;
    }

    let parts = src ? [{ text: spoken, src }] : null;
    if (!parts) {
      const content = findMalayContent(safeText);
      if (content) {
        lang = "ms";
        parts = [{ text: content.text, src: content.audio }];
      } else {
        // Joined sentences (story sequences) play sentence by sentence.
        const sentences = safeText.split(/(?<=[.!?])\s+/).map((part) => findMalayContent(part));
        if (sentences.length > 1 && sentences.every(Boolean)) {
          lang = "ms";
          parts = sentences.map((item) => ({ text: item.text, src: item.audio }));
        }
      }
    }

    stopVoicePlayback();
    if (!parts) return speakDeviceVoice(spoken, lang);
    return playVoiceClips(parts, lang);
  }
  function stopStoryAudio() {
    if (storyAudioTimer) {
      clearTimeout(storyAudioTimer);
      storyAudioTimer = null;
    }
    storyAudioRun++;
    storyAudioPlaying = false;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function playStoryAudio(story) {
    if (!story || !Array.isArray(story.words) || !story.words.length) return;
    stopStoryAudio();
    const run = storyAudioRun;
    const words = story.words.filter((word) => word && word.roman);
    let index = 0;
    storyAudioPlaying = true;

    const playNext = () => {
      if (run !== storyAudioRun || !storyAudioPlaying) return;
      if (index >= words.length) {
        storyAudioPlaying = false;
        storyAudioTimer = null;
        render();
        return;
      }
      speak(words[index].roman);
      index += 1;
      storyAudioTimer = setTimeout(playNext, 900);
    };

    playNext();
    render();
  }
  function legacyPageShell(title, subtitle, body, actions) {
    const profile = activeProfile();
    const isMain = screen === "mainMenu";
    const lang = saveData.settings.language || "ms";
    
    return `
      <section class="screen fit-page ${isMain ? "main-menu-screen" : ""} ${gameMode === "coop" ? "coop-mode" : ""}">
        ${!isMain ? `
          <header class="top-bar">
            ${actions ? `<div class="top-bar-actions">${actions}</div>` : ""}
            <div class="brand">
              <div class="brand-mark" aria-hidden="true">${GameData.basicLetters[4].letter}</div>
              <div>
                <h1>${escapeHtml(title)}</h1>
                ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
              </div>
            </div>
            <div class="status-strip">
               ${gameMode === "coop" && p1ProfileId && p2ProfileId ? `
                 <div class="coop-hud" style="display: flex; gap: 8px; align-items: center;">
                   <div class="topbar-profile-chip" style="background: var(--solo-green); color: white; border-color: var(--ink);"><span class="topbar-profile-name" style="color: white;">${t("p1")}: ${escapeHtml(saveData.profiles[p1ProfileId].name)}</span></div>
                   <div class="topbar-profile-chip" style="background: var(--together-red); color: white; border-color: var(--ink);"><span class="topbar-profile-name" style="color: white;">${t("p2")}: ${escapeHtml(saveData.profiles[p2ProfileId].name)}</span></div>
                 </div>
               ` : ""}
               <button class="top-switch-button" data-action="toggle-language" style="min-width: 60px;">${lang === "en" ? "🇬🇧 EN" : "🇲🇾 MS"}</button>
               <button class="top-switch-button" data-action="toggle-volume-menu">${t("volume")}</button>
               ${volumeMenuOpen ? `
                 <div class="volume-popup">
                   <div class="volume-row"><label>${t("music")}</label><input type="range" min="0" max="1" step="0.05" value="${getMusicVolume()}" data-action="change-music-volume"></div>
                   <div class="volume-row"><label>${t("sound")}</label><input type="range" min="0" max="1" step="0.05" value="${getVoiceVolume()}" data-action="change-voice-volume"></div>
                 </div>
               ` : ""}
               ${profile && gameMode !== "coop" ? `
                 <div class="topbar-profile-chip" title="${escapeHtml(profile.name)}">
                    <div class="topbar-profile-avatar">${escapeHtml(profile.name.charAt(0).toUpperCase())}</div>
                    <span class="topbar-profile-name">${escapeHtml(profile.name)}</span>
                 </div>
               ` : ""}
            </div>
          </header>
        ` : ""}
        ${body}
      </section>
    `;
  }

  function pageShell(title, subtitle, body, actions, screenClass = "") {
    const profile = activeProfile();
    const isMain = screen === "mainMenu";
    const lang = saveData.settings.language || "ms";
    const isEn = lang === "en";
    const coreLevelMatch = String(screen || "").match(/^level(\d+)$/);
    const coreLevelNumber = coreLevelMatch ? Number(coreLevelMatch[1]) : 0;
    const coreLevelPresentation = CORE_LEVEL_PRESENTATION[coreLevelNumber];
    const isGuardianTool = screenClass.split(/\s+/).includes("guardian-scroll-page");
    const playerScreenClass = isGuardianTool ? "" : "player-game-screen";
    const safeScreenClass = `screen-${String(screen || "mainMenu").replace(/[^a-z0-9_-]/gi, "-")}`;
    const safeProfile = profile || { totalMarks: 0 };

    if (GAME_WORLD_V2_ENABLED && coreLevelPresentation) {
      const chapterNumber = Math.ceil(coreLevelNumber / 4);
      const chapterArt = ["chapter-letter-grove.webp", "chapter-discovery-trail.webp", "chapter-reading-quarter.webp", "chapter-story-finale.webp"][chapterNumber - 1];
      const locationName = isEn ? coreLevelPresentation.en : coreLevelPresentation.ms;
      const missionLabel = isEn ? "Mission" : "Misi";
      const coopHud = gameMode === "coop" && p1ProfileId && p2ProfileId
        ? `<div class="gameplay-coop-hud" aria-label="${isEn ? "Together Play" : "Main Bersama"}"><span class="is-player-one">${t("p1")}: ${escapeHtml(saveData.profiles[p1ProfileId].name)}</span><span class="is-player-two">${t("p2")}: ${escapeHtml(saveData.profiles[p2ProfileId].name)}</span></div>`
        : "";
      return `<section class="screen fit-page ${gameMode === "coop" ? "coop-mode" : ""} player-game-screen ${safeScreenClass} ${screenClass} world-screen world-screen--gameplay gameplay-theme-${coreLevelPresentation.theme} gameplay-chapter-${chapterNumber}" data-game-screen="${escapeHtml(screen)}" aria-label="${escapeHtml(`${missionLabel} ${coreLevelNumber}: ${locationName}`)}"><img class="gameplay-world-backdrop" src="assets/village/${chapterArt}" alt="" aria-hidden="true"><div class="gameplay-world-tint" aria-hidden="true"></div>${renderFloatingBackButton("mainMenu", isEn)}<div class="floating-brand-banner gameplay-brand-banner" aria-hidden="true"><strong>${missionLabel} ${coreLevelNumber}</strong><small>${escapeHtml(locationName)}</small></div>${coopHud}${renderFloatingStatusHud(safeProfile, lang, isEn, renderWorldVolumePopup(), screen)}${body}</section>`;
    }

    if (GAME_WORLD_V2_ENABLED && screen === "complete") {
      const completedLevel = GameData.levels.find((item) => item.id === screenParams.levelId) || GameData.levels[0];
      const completedLevelNumber = Math.max(1, Number(completedLevel.number || 1));
      const completedPresentation = CORE_LEVEL_PRESENTATION[completedLevelNumber] || CORE_LEVEL_PRESENTATION[1];
      const chapterNumber = Math.ceil(completedLevelNumber / 4);
      const chapterArt = ["chapter-letter-grove.webp", "chapter-discovery-trail.webp", "chapter-reading-quarter.webp", "chapter-story-finale.webp"][chapterNumber - 1] || "chapter-letter-grove.webp";
      const locationName = isEn ? completedPresentation.en : completedPresentation.ms;
      const clearLabel = isEn ? "Mission Clear!" : "Misi Selesai!";
      const coopHud = gameMode === "coop" && p1ProfileId && p2ProfileId
        ? `<div class="gameplay-coop-hud reward-coop-hud" aria-label="${isEn ? "Together Play" : "Main Bersama"}"><span class="is-player-one">${t("p1")}: ${escapeHtml(saveData.profiles[p1ProfileId].name)}</span><span class="is-player-two">${t("p2")}: ${escapeHtml(saveData.profiles[p2ProfileId].name)}</span></div>`
        : "";
      return `<section class="screen fit-page ${gameMode === "coop" ? "coop-mode" : ""} player-game-screen screen-complete world-screen world-screen--reward reward-chapter-${chapterNumber}" data-game-screen="complete" aria-label="${escapeHtml(clearLabel)}"><img class="reward-world-backdrop" src="assets/village/${chapterArt}" alt="" aria-hidden="true"><div class="reward-world-tint" aria-hidden="true"></div><div class="reward-world-rays" aria-hidden="true"></div><div class="floating-brand-banner reward-stage-banner" aria-hidden="true"><strong>${clearLabel}</strong><small>${escapeHtml(locationName)}</small></div>${coopHud}${renderFloatingStatusHud(safeProfile, lang, isEn, renderWorldVolumePopup(), "complete")}${body}</section>`;
    }

    const supportPresentation = SUPPORTING_WORLD_PRESENTATION[screen];
    if (GAME_WORLD_V2_ENABLED && supportPresentation && !isGuardianTool) {
      const locationName = isEn ? supportPresentation.en : supportPresentation.ms;
      const returnScreen = supportPresentation.dynamicReturn ? (screenParams.returnScreen || supportPresentation.returnScreen) : supportPresentation.returnScreen;
      const showSettingsControl = screen !== "settings";
      return `<section class="screen fit-page ${gameMode === "coop" ? "coop-mode" : ""} player-game-screen ${safeScreenClass} ${screenClass} world-screen world-screen--support support-theme-${supportPresentation.theme}" data-game-screen="${escapeHtml(screen)}" aria-label="${escapeHtml(`${title || locationName}. ${locationName}`)}"><img class="support-world-backdrop" src="${supportPresentation.backdrop}" alt="" aria-hidden="true"><div class="support-world-tint" aria-hidden="true"></div><div class="support-world-props" aria-hidden="true"><span class="support-world-prop support-world-prop--one">${gameIcon(supportPresentation.icon)}</span><span class="support-world-prop support-world-prop--two">${gameIcon(supportPresentation.icon)}</span><span class="support-world-prop support-world-prop--three">${gameIcon(supportPresentation.secondaryIcon)}</span></div>${renderFloatingBackButton(returnScreen, isEn)}<div class="floating-brand-banner support-stage-banner" aria-hidden="true"><strong>${gameIcon(supportPresentation.icon)} ${escapeHtml(title || locationName)}</strong><small>${escapeHtml(locationName)}</small></div>${renderFloatingStatusHud(safeProfile, lang, isEn, renderWorldVolumePopup(), screen, showSettingsControl)}<div class="support-owl-guide" aria-hidden="true"><img src="${owlPoseAsset("guide")}" alt=""></div>${body}</section>`;
    }

    return `<section class="screen fit-page ${isMain ? "main-menu-screen" : ""} ${gameMode === "coop" ? "coop-mode" : ""} ${playerScreenClass} ${safeScreenClass} ${screenClass}" data-game-screen="${escapeHtml(screen)}">${!isMain ? `<header class="top-bar">${actions ? `<div class="top-bar-actions">${actions}</div>` : ""}<div class="brand"><div class="brand-mark" aria-hidden="true">${GameData.basicLetters[4].letter}</div><div><h1>${escapeHtml(title)}</h1>${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}</div></div><div class="status-strip"><button class="top-switch-button" data-action="toggle-language">${lang === "en" ? "EN" : "MS"}</button><button class="top-switch-button" data-action="toggle-volume-menu">${t("volume")}</button>${renderWorldVolumePopup()}${profile && gameMode !== "coop" ? `<div class="topbar-profile-chip" title="${escapeHtml(profile.name)}"><div class="topbar-profile-avatar">${escapeHtml(profile.name.charAt(0).toUpperCase())}</div><span class="topbar-profile-name">${escapeHtml(profile.name)}</span></div>` : ""}</div></header>` : ""}${body}</section>`;
  }

  function applyAccessibilitySettings() {
    const settings = saveData.settings || {};
    document.documentElement.lang = settings.language === "en" ? "en" : "ms";
    document.body.classList.toggle("accessibility-large-text", settings.largeText === true);
    document.body.classList.toggle("accessibility-reduced-motion", settings.reducedMotion === true);
    document.body.classList.toggle("accessibility-high-contrast", settings.highContrast === true);
  }

  function render() {
    const fitScreenActive = document.body.classList.contains("game-fit-mode");
    const preserveScroll = !fitScreenActive && lastRenderedScreen === screen;
    const previousScrollY = window.scrollY || window.pageYOffset || 0;
    applyAccessibilitySettings();
    document.body.dataset.gameScreen = showSplash ? "splash" : screen;
    // Shared storybook presentation for every player and guardian screen.
    document.body.classList.toggle("storybook-slice", !showSplash);
    if (showSplash) {
      app.innerHTML = renderSplashScreen();
      return;
    }

    if (!activeProfile() && screen !== "mainMenu") {
      screen = "mainMenu";
      profileModalOpen = true;
    }

    const renderers = {
      mainMenu: renderMainMenu, moreMenu: renderMoreMenu, jawiLeague: renderJawiLeague, worldMap: renderWorldMap, passport: renderMissionPassport,
      dashboard: renderDashboard, parentDashboard: renderParentDashboard, dailyRoute: renderDailyRoute, storyReviewRoute: renderStoryReviewRoute, storyWorkshop: renderStoryWorkshop, detectiveBook: renderDetectiveBook,
      pronunciation: renderPronunciationStudio, stickerBook: renderStickerBook, myBook: renderMyBook,
      levelSelect: renderLevelSelect,
      levelIntro: renderLevelIntro,
      settings: renderSettings,
      complete: renderComplete,
      level1: renderLevel1, level2: renderLevel2, level3: renderLevel3, level4: renderLevel4,
      level5: renderLevel5, level6: renderLevel6, level7: renderLevel7, level8: renderLevel8,
      level9: renderLevel9, level10: renderLevel10, level11: renderLevel11, level12: renderLevel12,
      level13: renderLevel13, level14: renderLevel14, level15: renderLevel15, level16: renderLevel16
    };

    let finalHtml = (renderers[screen] || renderMainMenu)();

    if (newlyUnlockedBadge) {
      const isEn = saveData.settings.language === "en";
      const title = isEn ? newlyUnlockedBadge.title_en : newlyUnlockedBadge.title_ms;
      const desc = isEn ? newlyUnlockedBadge.desc_en : newlyUnlockedBadge.desc_ms;
      finalHtml += `
        <div class="badge-toast-overlay fit-dialog-overlay" role="presentation">
          <div class="badge-toast-card badge-dialog fit-dialog-card bounce-in" role="status" aria-live="assertive">
            <div class="badge-toast-sparkles">⭐ ✨ ⭐</div>
            <div class="badge-toast-icon">${gameIcon(newlyUnlockedBadge.icon)}</div>
            <div class="badge-toast-info">
              <h3>${isEn ? "Badge Unlocked!" : "Lencana Dibuka!"}</h3>
              <h2>${escapeHtml(title)}</h2>
              <p>${escapeHtml(desc)}</p>
              <button class="button-primary" data-action="dismiss-badge">${isEn ? "Lovely! Continue" : "Hebat! Teruskan"}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (screen === "mainMenu" && homeTourStep === null && shouldStartHomeTour(activeProfile())) homeTourStep = 0;
    finalHtml += renderHomeTour();
    if (screen === "level1") finalHtml += renderLetterFormsDialog();
    finalHtml += renderProfileModal();
    app.innerHTML = finalHtml;
    lastRenderedScreen = screen;
    const targetScrollY = preserveScroll ? previousScrollY : 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetScrollY, behavior: "auto" });
      const profileDialog = document.querySelector(".profile-popup[role='dialog']");
      if (profileDialog) {
        try {
          profileDialog.focus({ preventScroll: true });
        } catch (error) {
          profileDialog.focus();
        }
      }
    });
    if (homeTourStep !== null) setTimeout(positionHomeTour, 30);
    if (screen === "level3") requestAnimationFrame(setupTraceCanvas);
    if (screen === "complete" && !screenParams.rewardAnimationPlayed) {
      screenParams.rewardAnimationPlayed = true;
      setTimeout(runRewardCeremony, 0);
      setTimeout(startConfetti, 50);
    }

    // Timer triggers on question progression
    const currentLevelState = levelState[screen];
    let currentIdx = -1;
    if (currentLevelState) {
      currentIdx = currentLevelState.wordIndex !== undefined ? currentLevelState.wordIndex : (currentLevelState.storyIndex !== undefined ? currentLevelState.storyIndex : currentLevelState.index);
    }

    const isQuizScreen = ["level1", "level2", "level6", "level10", "level11", "level12"].includes(screen);
    
    const storyReviewActive = currentLevelState && (currentLevelState.waiting || currentLevelState.storyReview);
    if (isQuizScreen && gameMode !== "coop" && challengeMode && !storyReviewActive) {
      if (lastLevelScreen !== screen || lastQuestionIndex !== currentIdx) {
        lastLevelScreen = screen;
        lastQuestionIndex = currentIdx;
        
        startQuestionTimer(() => {
          handleTimeUp();
        });
      }
    } else {
      stopQuestionTimer();
      lastLevelScreen = "";
      lastQuestionIndex = -1;
    }
  }

  function renderProfileModal() {
    if (!profileModalOpen) return "";
    const profiles = saveData.profileOrder.map(id => saveData.profiles[id]).filter(Boolean);
    const activeProf = activeProfile();
    const canClose = !!activeProf;
    const dialogLabel = selectingPlayer2 ? t("selectPlayer2") : t("selectProfile");

    const profileCards = profiles.map(p => {
      const isPlayerOne = selectingPlayer2 && p.id === p1ProfileId;
      const statusLabel = isPlayerOne
        ? (saveData.settings.language === "en" ? "Already Player 1" : "Sudah Pemain 1")
        : "";
      return `
      <button class="profile-card ${activeProf && activeProf.id === p.id ? "active" : ""} ${isPlayerOne ? "is-player-one" : ""}" data-action="select-profile" data-profile-id="${p.id}" ${isPlayerOne ? "disabled aria-disabled='true'" : ""}>
        <div class="profile-avatar-large">${escapeHtml(p.name.charAt(0).toUpperCase())}</div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="subtitle">⭐ ${p.totalMarks} ${t("marks")}</p>
        ${statusLabel ? `<small class="profile-card-status">${statusLabel}</small>` : ""}
      </button>
    `;
    }).join("");

    let headerHtml = `<div class="popup-header"><h2>${dialogLabel}</h2></div>`;
    if (selectingPlayer2 && p1ProfileId && saveData.profiles[p1ProfileId]) {
      const p1 = saveData.profiles[p1ProfileId];
      headerHtml = `
        <div class="coop-setup-header">
          <div class="setup-player p1-active">
            <span class="player-label">${t("player1")}</span>
            <span class="player-name">${escapeHtml(p1.name)}</span>
          </div>
          <div class="setup-vs">${t("vs")}</div>
          <div class="setup-player p2-selecting">
            <span class="player-label">${t("player2")}</span>
            <span class="player-name">${t("selecting")}</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop">
        <div class="profile-popup bounce-in" role="dialog" aria-modal="true" aria-label="${escapeHtml(dialogLabel)}" tabindex="-1">
          ${canClose && !selectingPlayer2 ? `<button class="close-button" data-action="close-profile-modal">X</button>` : ""}
          ${headerHtml}
          ${selectingPlayer2 ? `<p class="coop-selection-help">${saveData.settings.language === "en" ? "Choose a different profile for Player 2, or create one below." : "Pilih profil lain untuk Pemain 2, atau cipta satu di bawah."}</p>` : ""}
          ${profiles.length > 0 ? `<div class="level-grid" style="margin-bottom: 24px;">${profileCards}</div>` : `<p class="subtitle" style="margin-bottom: 24px;">${t("noProfiles")}</p>`}
          <form id="profileForm" class="create-profile-form" style="display: flex; flex-direction: column; gap: 14px; align-items: stretch;">
            <div style="display: flex; gap: 12px; flex-wrap: wrap;">
              <input id="playerName" class="name-input" name="playerName" maxlength="24" placeholder="${t("enterName")}" required autocomplete="off" style="flex: 1; min-width: 200px;">
              <button class="button-primary" type="submit" style="padding: 0 40px; font-size: 1.25rem;">${selectingPlayer2 ? (saveData.settings.language === "en" ? "Create Player 2" : "Cipta Pemain 2") : t("createProfile")}</button>
            </div>
            <div class="profile-ranking-notice" style="display: flex; align-items: center; gap: 10px; background: rgba(16, 185, 129, 0.12); border: 2px solid rgba(16, 185, 129, 0.45); border-radius: 14px; padding: 12px 16px; text-align: left; font-size: 0.9rem; color: var(--text-color, #1e293b); box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
              <span style="font-size: 1.35rem; flex-shrink: 0;">🏆</span>
              <span>
                ${saveData.settings && saveData.settings.language === "en"
                  ? "<b>Ranking Notice:</b> Your profile name will be used on the weekly Jawi League online ranking leaderboard."
                  : "<b>Nota Ranking:</b> Nama profil anda akan digunakan dalam senarai kedudukan (ranking) Liga Jawi Mingguan dalam talian."}
              </span>
            </div>
          </form>
          ${selectingPlayer2 ? `<div class="profile-modal-actions"><button class="button-secondary" data-action="cancel-coop-selection">${saveData.settings.language === "en" ? "Cancel" : "Batal"}</button></div>` : ""}
        </div>
      </div>
    `;
  }

  function runRewardCeremony() {
    const reducedMotion = Boolean(saveData.settings && saveData.settings.reducedMotion);
    const counters = Array.from(document.querySelectorAll("[data-reward-count]"));
    const setCounter = (node, value) => { node.textContent = String(Math.max(0, Math.round(value))); };
    counters.forEach((node) => {
      const target = Math.max(0, Number(node.dataset.rewardCount || 0));
      if (reducedMotion) {
        setCounter(node, target);
        return;
      }
      const startedAt = Date.now();
      const duration = 680;
      const countTimer = setInterval(() => {
        const progress = Math.min(1, (Date.now() - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCounter(node, target * eased);
        if (progress >= 1) clearInterval(countTimer);
      }, 32);
    });

    const stamp = document.querySelector("[data-reward-stamp]");
    const owl = document.querySelector("[data-reward-owl]");
    if (reducedMotion) {
      if (stamp) stamp.classList.add("is-revealed");
      if (owl) owl.classList.add("is-celebrating");
      playUiSound("reward");
      return;
    }
    playUiSound("reward");
    setTimeout(() => {
      if (stamp && stamp.isConnected) stamp.classList.add("is-revealed");
      playUiSound("stamp");
    }, 240);
    setTimeout(() => {
      if (owl && owl.isConnected) owl.classList.add("is-celebrating");
      if (document.querySelector(".chapter-complete-banner")) playUiSound("chapter");
    }, 560);
  }

  let confettiActive = false;
  let confettiParticles = [];
  function startConfetti() {
    if (saveData.settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const celebrationEndsAt = performance.now() + 1500;
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth || window.innerWidth;
    canvas.height = parent.clientHeight || window.innerHeight;
    
    confettiParticles = [];
    const colors = ["#FFC107", "#FF5722", "#E91E63", "#9C27B0", "#3F51B5", "#00BCD4", "#4CAF50", "#4ADE80", "#F87171"];
    
    for (let i = 0; i < 120; i++) {
      confettiParticles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * -canvas.height - 20,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 3 + 3,
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 4 - 2
      });
    }

    confettiActive = true;
    
    function animate() {
      if (!confettiActive || !canvas.isConnected) return;
      if (performance.now() >= celebrationEndsAt) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiActive = false;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      let activeCount = 0;
      confettiParticles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        
        if (p.y < canvas.height + 20) {
          activeCount++;
        }
        
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });
      
      if (activeCount > 0) {
        requestAnimationFrame(animate);
      } else {
        confettiActive = false;
      }
    }
    
    requestAnimationFrame(animate);
  }

  function renderSplashScreen() {
    return `
      <div class="splash-screen">
        <div class="splash-content">
          <img src="${owlPoseAsset("welcome")}" class="splash-mascot float-anim owl-pose owl-pose-welcome" alt="Genius Jawi Owl">
          <h1 class="splash-title">Genius Jawi Adventure</h1>
          <div class="splash-loader">
            <div class="splash-loader-bar"></div>
          </div>
          <p class="splash-tagline">Jom Belajar Jawi!</p>
        </div>
      </div>
    `;
  }

  function getTodayKey() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((value) => String(value).padStart(2, "0"))
      .join("-");
  }

  function makeDailySeed(profileId, dateKey) {
    let hash = 2166136261;
    const source = String(profileId || "player") + ":" + dateKey;
    for (let i = 0; i < source.length; i += 1) {
      hash ^= source.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededShuffle(items, seed) {
    const copy = [...items];
    let value = seed >>> 0;
    for (let i = copy.length - 1; i > 0; i -= 1) {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      const j = value % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function ensureDailyRoute() {
    const profile = activeProfile();
    if (!profile) return null;

    const dateKey = getTodayKey();
    if (!profile.dailyRoute || profile.dailyRoute.dateKey !== dateKey) {
      profile.dailyRoute = {
        dateKey,
        seed: makeDailySeed(profile.id, dateKey),
        completedStops: [],
        bestMarks: 0,
        claimedReward: false
      };
      profile.updatedAt = new Date().toISOString();
      persist();
      return activeProfile().dailyRoute;
    }

    return profile.dailyRoute;
  }

  function makeDailyRouteTasks(seed) {
    const letters = seededShuffle(GameData.quizLetters, seed);
    const words = seededShuffle(GameData.words, seed + 17);
    const letterTarget = letters[0];
    const wordTarget = words[0];
    const mailTarget = words[1] || wordTarget;

    return [
      {
        id: "letters",
        type: "letter",
        marks: 10,
        title_en: "Sound Check",
        title_ms: "Semak Bunyi",
        prompt_en: "Listen and choose the correct Jawi letter.",
        prompt_ms: "Dengar dan pilih huruf Jawi yang betul.",
        target: letterTarget,
        options: seededShuffle([letterTarget, ...letters.slice(1, 4)], seed + 1)
      },
      {
        id: "word",
        type: "word",
        marks: 10,
        title_en: "Picture Match",
        title_ms: "Padanan Gambar",
        prompt_en: "Read the Jawi word and choose its picture.",
        prompt_ms: "Baca perkataan Jawi dan pilih gambarnya.",
        target: wordTarget,
        options: seededShuffle([wordTarget, ...words.slice(1, 4)], seed + 2)
      },
      {
        id: "mail",
        type: "mail",
        marks: 10,
        title_en: "Final Delivery",
        title_ms: "Penghantaran Akhir",
        prompt_en: "Deliver the Jawi word to the matching mailbox.",
        prompt_ms: "Hantar perkataan Jawi ke peti surat yang betul.",
        target: mailTarget,
        options: seededShuffle([mailTarget, ...words.filter((word) => word.id !== mailTarget.id).slice(0, 3)], seed + 3)
      }
    ];
  }

  function completeDailyStop(task) {
    const route = ensureDailyRoute();
    if (!route || !task || route.completedStops.includes(task.id)) return;

    route.completedStops.push(task.id);
    route.bestMarks += task.marks;
    const profile = activeProfile();
    const dateKey = route.dateKey || getTodayKey();

    if (profile) {
      GameStorage.awardProfileMarks(profile, {
        rewardId: `daily:${dateKey}:stop:${task.id}`,
        source: "daily-route",
        category: "base",
        marks: task.marks || 10
      });
    }

    const routeComplete = route.completedStops.length >= 3;

    if (routeComplete && !route.claimedReward) {
      route.claimedReward = true;
      if (profile) {
        GameStorage.awardProfileMarks(profile, {
          rewardId: `daily:${dateKey}:completion`,
          source: "daily-route",
          category: "completion-bonus",
          marks: 15
        });
      }
      dailyRouteFeedback = saveData.settings.language === "en"
        ? "Route complete! You earned 15 bonus marks."
        : "Laluan selesai! Anda mendapat 15 markah bonus.";
      speak("Fantastic");
    } else {
      dailyRouteFeedback = saveData.settings.language === "en"
        ? "Stop complete! The next mission is ready."
        : "Hentian selesai! Misi seterusnya sudah sedia.";
      speak("Good job");
    }

    persist();
    render();
  }

  function getStoryReviewWords() {
    const seen = new Set();
    return (getStories() || []).flatMap((story) => Array.isArray(story.words) ? story.words : []).filter((word) => {
      if (!word || !word.id || seen.has(word.id)) return false;
      seen.add(word.id);
      return true;
    });
  }

  function makeStoryReviewRoute(profile) {
    const words = getStoryReviewWords();
    const seed = makeDailySeed(profile.id, `${getTodayKey()}:${Date.now()}`);
    const now = Date.now();
    const ranked = seededShuffle(words.map((word) => {
      const mastery = getStoryWordMastery(profile.id, word.id) || {};
      const attempts = Number(mastery.attempts || 0);
      const confidence = Number(mastery.confidence || 50);
      const wrong = Number(mastery.wrong || 0);
      const due = mastery.nextReviewAt && Date.parse(mastery.nextReviewAt) <= now;
      const staleDays = mastery.lastSeenAt ? Math.max(0, Math.floor((now - Date.parse(mastery.lastSeenAt)) / 86400000)) : 0;
      const score = (due ? 1000 : 0) + (attempts === 0 ? 120 : Math.max(0, 80 - confidence)) + (wrong * 14) + Math.min(30, staleDays * 3);
      return { word, score };
    }), seed).sort((a, b) => b.score - a.score);

    return {
      generatedAt: new Date().toISOString(),
      seed,
      wordIds: ranked.slice(0, Math.min(3, ranked.length)).map((item) => item.word.id),
      completedWordIds: [],
      marks: 0,
      claimedReward: false
    };
  }

  function ensureStoryReviewRoute() {
    const profile = activeProfile();
    if (!profile) return null;
    const validIds = new Set(getStoryReviewWords().map((word) => word.id));
    const route = profile.storyReviewRoute;
    const validRoute = route && Array.isArray(route.wordIds) && route.wordIds.length > 0 && route.wordIds.every((wordId) => validIds.has(wordId));
    if (!validRoute) {
      profile.storyReviewRoute = makeStoryReviewRoute(profile);
      profile.updatedAt = new Date().toISOString();
      persist();
    }
    return activeProfile().storyReviewRoute;
  }

  function startStoryReviewRoute() {
    const profile = activeProfile();
    if (!profile) return null;
    const current = ensureStoryReviewRoute();
    if (current && current.claimedReward) {
      profile.storyReviewRoute = makeStoryReviewRoute(profile);
      profile.updatedAt = new Date().toISOString();
      persist();
    }
    storyReviewRouteFeedback = "";
    return activeProfile().storyReviewRoute;
  }

  function getStoryReviewTask(route) {
    if (!route || !Array.isArray(route.wordIds)) return null;
    const words = getStoryReviewWords();
    const currentIndex = route.completedWordIds.length;
    const targetId = route.wordIds[currentIndex];
    const target = words.find((word) => word.id === targetId);
    if (!target) return null;
    const distractors = seededShuffle(words.filter((word) => word.id !== target.id), route.seed + currentIndex + 31).slice(0, 3);
    return { target, options: seededShuffle([target, ...distractors], route.seed + currentIndex + 47), currentIndex };
  }

  function answerStoryReview(wordId) {
    const route = ensureStoryReviewRoute();
    const task = getStoryReviewTask(route);
    if (!route || !task || route.claimedReward) return;
    const isEn = saveData.settings.language === "en";
    if (wordId === task.target.id) {
      if (!route.completedWordIds.includes(task.target.id)) route.completedWordIds.push(task.target.id);
      route.marks += 10;
      route.claimedReward = route.completedWordIds.length >= route.wordIds.length;
      recordStoryWordAnswer(p1ProfileId, task.target.id, true);
      storyReviewRouteFeedback = route.claimedReward
        ? (isEn ? "Story Camp complete! You remembered every word." : "Kem Cerita selesai! Anda ingat semua perkataan.")
        : (isEn ? "Great memory! The next word is ready." : "Ingatan hebat! Perkataan seterusnya sudah sedia.");
      speak(route.claimedReward ? "Fantastic" : "Good job");
      persist();
    } else {
      recordStoryWordAnswer(p1ProfileId, task.target.id, false);
      storyReviewRouteFeedback = isEn ? "Almost! Listen to the word and try again." : "Hampir! Dengar perkataan dan cuba lagi.";
      speak("Try again");
    }
    render();
  }

  function renderStoryReviewRoute() {
    const route = ensureStoryReviewRoute();
    const isEn = saveData.settings.language === "en";
    const task = getStoryReviewTask(route);
    const words = getStoryReviewWords();
    const routeCards = (route.wordIds || []).map((wordId, index) => {
      const word = words.find((item) => item.id === wordId);
      const complete = route.completedWordIds.includes(wordId);
      return `<div class="story-route-step ${complete ? "is-complete" : task && task.currentIndex === index ? "is-current" : ""}"><span>${complete ? gameIcon("check") : index + 1}</span><strong>${escapeHtml(word ? word.roman : wordId)}</strong></div>`;
    }).join("");

    let challenge;
    if (route.claimedReward || !task) {
      challenge = `<div class="story-route-complete"><div class="story-route-trophy">${gameIcon("trophy")}</div><h2>${isEn ? "Story Camp complete!" : "Kem Cerita selesai!"}</h2><p>${isEn ? "You practised the words your memory needs most." : "Anda melatih perkataan yang paling memerlukan ingatan."}</p><strong>${route.marks} ${t("marks")}</strong><button class="button-primary" data-action="start-story-review">${isEn ? "Start another camp" : "Mula kem lain"} ${gameIcon("forward")}</button></div>`;
    } else {
      const sourceStory = (getStories() || []).find((story) => (story.words || []).some((word) => word.id === task.target.id));
      const choices = task.options.map((word) => `<button class="story-route-choice" data-action="answer-story-review" data-word-id="${escapeHtml(word.id)}"><span class="jawi">${escapeHtml(word.jawi)}</span><strong>${escapeHtml(getL(word, "meaning"))}</strong></button>`).join("");
      challenge = `<div class="story-route-challenge"><p class="story-route-prompt">${isEn ? "Which meaning matches this Jawi word?" : "Apakah maksud perkataan Jawi ini?"}</p><div class="story-route-word-card"><span class="jawi">${escapeHtml(task.target.jawi)}</span><strong>${escapeHtml(task.target.roman)}</strong><small>${sourceStory ? (isEn ? `From Story ${sourceStory.id.replace("story", "")}` : `Daripada Cerita ${sourceStory.id.replace("story", "")}`) : ""}</small><button class="button-secondary" data-action="speak-story-review" data-word-roman="${escapeHtml(task.target.roman)}">${gameIcon("sound")} ${isEn ? "Hear word" : "Dengar perkataan"}</button></div><div class="story-route-options">${choices}</div></div>`;
    }

    const body = `<section class="activity-panel story-route-panel">${renderStoryJourney("review")}<div class="story-route-hero"><span class="story-route-icon">${gameIcon("book")}</span><div><p class="eyebrow">${isEn ? "Spaced story practice" : "Latihan cerita berjarak"}</p><h2>${isEn ? "Story Camp" : "Kem Cerita"}</h2><p class="subtitle">${isEn ? "Three words chosen from your own reading journey." : "Tiga perkataan dipilih daripada perjalanan bacaan anda."}</p></div></div><div class="story-route-steps">${routeCards}</div>${challenge}<div class="feedback">${escapeHtml(storyReviewRouteFeedback || (isEn ? "Practise a little, remember a lot." : "Latih sedikit, ingat banyak."))}</div></section>`;
    return pageShell(isEn ? "Story Camp" : "Kem Cerita", "", body, backButton("mainMenu"));
  }
  function renderDailyRoute() {
    const route = ensureDailyRoute();
    const isEn = saveData.settings.language === "en";
    const tasks = makeDailyRouteTasks(route.seed);
    const currentIndex = route.completedStops.length;
    const routeComplete = currentIndex >= tasks.length || route.claimedReward;
    const currentTask = routeComplete ? null : tasks[currentIndex];

    const stopCards = tasks.map((task, index) => {
      const completed = route.completedStops.includes(task.id);
      const current = currentTask && currentTask.id === task.id;
      const label = isEn ? task.title_en : task.title_ms;
      return '<div class="daily-stop ' + (completed ? "is-complete" : "") + (current ? " is-current" : "") + '">' +
        '<span class="daily-stop-number">' + (completed ? gameIcon("check") : String(index + 1)) + '</span>' +
        '<div><strong>' + escapeHtml(label) + '</strong><small>' +
        (completed ? (isEn ? "Complete" : "Selesai") : (current ? (isEn ? "Now" : "Sekarang") : (isEn ? "Waiting" : "Menunggu"))) +
        '</small></div></div>';
    }).join("");

    let challenge = "";
    if (routeComplete) {
      challenge = '<div class="daily-route-complete">' +
        '<div class="daily-route-trophy">' + gameIcon("trophy") + '</div>' +
        '<h2>' + (isEn ? "Daily route complete!" : "Laluan harian selesai!") + '</h2>' +
        '<p>' + (isEn ? "Come back tomorrow for a new route." : "Datang semula esok untuk laluan baharu.") + '</p>' +
        '<strong>' + route.bestMarks + ' ' + t("marks") + ' + 15 bonus</strong>' +
      '</div>';
    } else if (currentTask.type === "letter") {
      const choices = currentTask.options.map((letter) =>
        '<button class="daily-route-choice" aria-label="' + (isEn ? "Jawi letter choice" : "Pilihan huruf Jawi") + '" data-action="daily-answer-letter" data-value="' + escapeHtml(letter.letter) + '">' +
          '<span class="jawi">' + escapeHtml(letter.letter) + '</span>' +
        '</button>'
      ).join("");
      challenge = '<div class="daily-route-challenge">' +
        '<p class="daily-route-prompt">' + escapeHtml(isEn ? currentTask.prompt_en : currentTask.prompt_ms) + '</p>' +
        '<button class="button-secondary daily-speak-button" data-action="speak-daily" data-speak-text="' + escapeHtml(currentTask.target.name) + '">' + gameIcon("sound") + ' ' + (isEn ? "Hear the letter" : "Dengar huruf") + '</button>' +
        '<div class="daily-route-options letter-options">' + choices + '</div>' +
      '</div>';
    } else {
      const choices = currentTask.options.map((word) =>
        '<button class="daily-route-choice daily-word-choice" data-action="' + (currentTask.type === "mail" ? "daily-deliver-mail" : "daily-answer-word") + '" data-word-id="' + escapeHtml(word.id) + '">' +
          '<span class="daily-choice-icon">' + escapeHtml(word.icon || "BOX") + '</span><strong>' + escapeHtml(getL(word, "picture")) + '</strong>' +
        '</button>'
      ).join("");
      challenge = '<div class="daily-route-challenge">' +
        '<p class="daily-route-prompt">' + escapeHtml(isEn ? currentTask.prompt_en : currentTask.prompt_ms) + '</p>' +
        '<div class="daily-word-card ' + (currentTask.type === "mail" ? "is-mail" : "") + '">' +
          '<span class="daily-word-jawi">' + escapeHtml(currentTask.target.jawi) + '</span>' +
          '<small>' + (currentTask.type === "mail" ? (isEn ? "Choose a mailbox" : "Pilih peti surat") : (isEn ? "Choose the matching picture" : "Pilih gambar yang sepadan")) + '</small>' +
        '</div>' +
        '<button class="button-secondary daily-speak-button" data-action="speak-daily" data-speak-text="' + escapeHtml(currentTask.target.roman) + '">' + gameIcon("sound") + ' ' + (isEn ? "Hear the word" : "Dengar perkataan") + '</button>' +
        '<div class="daily-route-options word-options">' + choices + '</div>' +
      '</div>';
    }

    const body = '<section class="activity-panel daily-route-panel">' +
      '<div class="daily-route-header">' +
        '<div><h2>' + (isEn ? "Daily Jawi Route" : "Laluan Jawi Harian") + '</h2>' +
        '<p class="subtitle">' + (isEn ? "Three quick stops to keep your Jawi fresh." : "Tiga hentian ringkas untuk mengingati Jawi.") + '</p></div>' +
        '<span class="pill good">' + Math.min(currentIndex, 3) + '/3</span>' +
      '</div>' +
      '<div class="daily-stop-list">' + stopCards + '</div>' +
      challenge +
      '<div class="feedback">' + escapeHtml(dailyRouteFeedback || (routeComplete ? (isEn ? "Route complete! Come back tomorrow." : "Laluan selesai! Datang semula esok.") : (isEn ? "Complete all three stops for a bonus reward." : "Lengkapkan tiga hentian untuk mendapat ganjaran bonus."))) + '</div>' +
    '</section>';

    return pageShell(isEn ? "Daily Jawi Route" : "Laluan Jawi Harian", "", body, backButton("mainMenu"));
  }
  function renderWorldMap() {
    const profile = activeProfile() || { completedLevels: [], unlockedLevels: [] };
    const isEn = saveData.settings.language === "en";
    const completedLevels = profile.completedLevels || [];
    const unlockedLevels = profile.unlockedLevels || [];
    const locations = GameData.worldLocations || [];
    const chapters = GameData.worldChapters || [];

    const currentLocation = locations.find((location, index) => {
      const previous = GameData.levels[index - 1];
      const unlocked = index === 0 || unlockedLevels.includes(location.levelId) || (previous && completedLevels.includes(previous.id));
      return unlocked && !completedLevels.includes(location.levelId);
    }) || locations[locations.length - 1];

    const activeChapterId = selectedChapterId || (currentLocation ? currentLocation.chapterId : "chapter1");
    const activeChapter = chapters.find((ch) => ch.id === activeChapterId) || chapters[0];
    const chapterLocations = locations.filter((loc) => loc.chapterId === activeChapter.id);
    const selectedLocation = chapterLocations.find((loc) => loc.levelId === selectedWorldLevelId)
      || (currentLocation && chapterLocations.some((loc) => loc.levelId === currentLocation.levelId) ? currentLocation : chapterLocations[0]);

    const chapterTabs = chapters.map((ch) => {
      const chapterItems = locations.filter((loc) => loc.chapterId === ch.id);
      const completeCount = chapterItems.filter((loc) => completedLevels.includes(loc.levelId)).length;
      const isComplete = chapterItems.length > 0 && completeCount === chapterItems.length;
      const isActive = ch.id === activeChapter.id;
      return `<button type="button" class="chapter-tab-btn ${isActive ? "is-active" : ""} ${isComplete ? "is-complete" : ""}" data-action="select-chapter" data-chapter-id="${ch.id}" aria-pressed="${isActive ? "true" : "false"}">
        <span class="chapter-tab-number">${ch.order}</span>
        <span class="chapter-tab-copy"><strong>${escapeHtml(isEn ? ch.title_en : ch.title_ms)}</strong><small>${completeCount}/${chapterItems.length} ${isEn ? "missions" : "misi"}</small></span>
        ${isComplete ? '<span class="chapter-tab-check" aria-label="' + (isEn ? "Complete" : "Selesai") + '">' + gameIcon("check") + '</span>' : ""}
      </button>`;
    }).join("");

    const locationNodes = chapterLocations.map((location) => {
      const levelIndex = locations.findIndex((loc) => loc.levelId === location.levelId);
      const level = GameData.levels.find((item) => item.id === location.levelId) || GameData.levels[levelIndex];
      const previous = GameData.levels[levelIndex - 1];
      const isCompleted = completedLevels.includes(location.levelId);
      const isUnlocked = levelIndex === 0 || unlockedLevels.includes(location.levelId) || (previous && completedLevels.includes(previous.id));
      const isCurrent = currentLocation && currentLocation.levelId === location.levelId;
      const isSelected = selectedLocation && selectedLocation.levelId === location.levelId;
      const title = isEn ? location.title_en : location.title_ms;
      const status = isCompleted ? (isEn ? "Complete" : "Selesai") : isCurrent ? (isEn ? "You are here" : "Anda di sini") : isUnlocked ? (isEn ? "Ready" : "Sedia") : (isEn ? "Coming next" : "Seterusnya");
      const statusIcon = isCompleted ? gameIcon("check") : isCurrent ? gameIcon("star") : isUnlocked ? gameIcon("play") : gameIcon("lock");

      return `<button type="button" class="world-location world-chapter-node world-location-${location.color} landmark-${location.landmark} ${isUnlocked ? "is-unlocked" : "is-locked"} ${isCompleted ? "is-complete" : ""} ${isCurrent ? "is-current" : ""} ${isSelected ? "is-selected" : ""}" style="left:${location.x}%;top:${location.y}%;" data-action="select-world-mission" data-level-id="${location.levelId}" aria-label="${escapeHtml(title)} - ${escapeHtml(status)}" ${isCurrent ? 'aria-current="step"' : ""}>
        ${isCompleted ? `<span class="story-village-keepsake" aria-hidden="true">${gameIcon(["sparkle", "star", "gift", "check"][levelIndex % 4])}</span>` : ""}
        <span class="world-location-marker" aria-hidden="true"></span>
        <span class="world-location-orb"><span>${escapeHtml(location.icon)}</span></span>
        <span class="world-location-number">${level.number}</span>
        <span class="world-location-label">${escapeHtml(title)}</span>
        <span class="world-location-status">${statusIcon} ${escapeHtml(status)}</span>
        ${isCompleted ? '<span class="world-location-stamp" aria-hidden="true">' + gameIcon("star") + '</span>' + renderStarRow((profile.levelStars || {})[location.levelId] || 1, "world-location-stars") : ""}
      </button>`;
    }).join("");

    const selectedLevelIndex = locations.findIndex((loc) => loc.levelId === selectedLocation.levelId);
    const selectedLevel = GameData.levels.find((item) => item.id === selectedLocation.levelId) || GameData.levels[selectedLevelIndex];
    const previousLevel = selectedLevelIndex > 0 ? GameData.levels[selectedLevelIndex - 1] : null;
    const selectedComplete = completedLevels.includes(selectedLocation.levelId);
    const selectedUnlocked = selectedLevelIndex === 0 || unlockedLevels.includes(selectedLocation.levelId) || (previousLevel && completedLevels.includes(previousLevel.id));
    const selectedTitle = isEn ? selectedLocation.title_en : selectedLocation.title_ms;
    const selectedSkill = LEVEL_SKILLS[selectedLevel.id] || { en: "Practise", ms: "Latih" };
    const selectedStatus = selectedComplete ? (isEn ? "Mission complete" : "Misi selesai") : selectedUnlocked ? (isEn ? "Ready to explore" : "Sedia diteroka") : (isEn ? "Locked mission" : "Misi terkunci");
    const completeCount = chapterLocations.filter((loc) => completedLevels.includes(loc.levelId)).length;

    const launchButton = selectedUnlocked
      ? `<button class="button-primary mission-card-launch" data-action="open-level" data-level-id="${selectedLocation.levelId}">${gameIcon("play")}<span>${selectedComplete ? (isEn ? "Replay Mission" : "Main Semula") : (isEn ? "Open Mission" : "Buka Misi")}</span></button>`
      : `<button class="button-secondary mission-card-launch" disabled>${gameIcon("star")}<span>${isEn ? "Finish Mission " + (previousLevel ? previousLevel.number : 1) + " first" : "Selesaikan Misi " + (previousLevel ? previousLevel.number : 1) + " dahulu"}</span></button>`;

    const body = `<section class="screen fit-page player-game-screen screen-worldMap world-screen story-village chapter-theme-${activeChapter.theme}" data-game-screen="worldMap" aria-label="${isEn ? "Jawi Village" : "Kampung Jawi"}">
      <header class="story-village-header">${renderFloatingBackButton("mainMenu", isEn)}<div><span class="story-eyebrow">${isEn ? "Your little world" : "Dunia kecil anda"}</span><h1>${isEn ? "Jawi Village" : "Kampung Jawi"}</h1></div>${renderFloatingStatusHud(profile, saveData.settings.language || "ms", isEn, renderWorldVolumePopup(), "worldMap")}</header>
      <nav class="story-chapter-tabs" aria-label="${isEn ? "Chapters" : "Bab"}">${chapterTabs}</nav>
      <div class="story-village-scene" style="--village-art:url('${escapeHtml(new URL(activeChapter.art && activeChapter.art.background || "assets/village/chapter-letter-grove.webp", document.baseURI).href)}')">
        <div class="story-village-caption"><strong>${escapeHtml(isEn ? activeChapter.title_en : activeChapter.title_ms)}</strong><span>${completeCount}/${chapterLocations.length} ${isEn ? "missions complete" : "misi selesai"}</span></div>
        <svg class="story-village-path" viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true"><path d="M 130 170 Q 260 90 375 170 T 625 170 T 870 170"/></svg>
        <nav class="story-village-landmarks" aria-label="${isEn ? "Choose a mission" : "Pilih misi"}">${locationNodes}</nav>
      </div>
      <section class="story-village-selection" aria-live="polite"><div class="story-selection-icon" aria-hidden="true">${escapeHtml(selectedLocation.icon)}</div><div><span class="story-eyebrow">${escapeHtml(selectedStatus)}</span><h2>${escapeHtml(selectedTitle)}</h2><p>${escapeHtml(isEn ? selectedSkill.en : selectedSkill.ms)}</p></div>${launchButton}</section>
      <footer class="story-village-footer"><button class="story-button story-button--quiet" data-action="go" data-screen="levelSelect">${gameIcon("list")} ${isEn ? "All Missions" : "Semua Misi"}</button><button class="story-button story-button--quiet" data-action="start-daily-route">${gameIcon("route")} ${isEn ? "Daily Route" : "Laluan Harian"}</button></footer>
    </section>`;
    return body;
  }
  function renderMissionPassport() {
    const profile = activeProfile() || { completedLevels: [] };
    const isEn = saveData.settings.language === "en";
    const completed = new Set(profile.completedLevels || []);
    const nextLevel = GameData.levels.find((level) => !completed.has(level.id));
    const colorMap = { gold: "#f59e0b", sky: "#0ea5e9", green: "#22c55e", purple: "#8b5cf6", pink: "#ec4899", orange: "#f97316", blue: "#2563eb", red: "#ef4444", teal: "#14b8a6", indigo: "#4f46e5", violet: "#7c3aed", amber: "#d97706", coral: "#f43f5e" };
    const stampPageSize = 4;
    const stampPageCount = Math.max(1, Math.ceil(GameData.levels.length / stampPageSize));
    passportPage = Math.max(0, Math.min(stampPageCount - 1, passportPage));
    const pageStart = passportPage * stampPageSize;
    const visibleLevels = GameData.levels.slice(pageStart, pageStart + stampPageSize);
    const stamps = visibleLevels.map((level) => {
      const location = (GameData.worldLocations || []).find((item) => item.levelId === level.id) || {};
      const earned = completed.has(level.id);
      const isNext = Boolean(nextLevel && nextLevel.id === level.id);
      const title = isEn ? (location.title_en || getL(level, "shortTitle")) : (location.title_ms || getL(level, "shortTitle"));
      const status = earned ? (isEn ? "Collected" : "Dikumpul") : isNext ? (isEn ? "Next mission" : "Misi seterusnya") : (isEn ? "Keep exploring" : "Teruskan meneroka");
      return '<article class="passport-stamp ' + (earned ? "is-earned" : "is-locked") + (isNext ? " is-next" : "") + '" style="--passport-stamp-color:' + (colorMap[location.color] || "#64748b") + '">' +
        '<div class="passport-stamp-perforation"><span class="passport-stamp-icon">' + escapeHtml(location.icon || String(level.number)) + '</span><span class="passport-stamp-number">' + level.number + '</span></div>' +
        '<strong>' + escapeHtml(title) + '</strong><small>' + escapeHtml(status) + '</small>' +
        (earned ? '<span class="passport-stamp-check">' + gameIcon("check") + '</span>' : '') +
        (isNext ? '<button class="button-secondary passport-next-button" data-action="open-level" data-level-id="' + escapeHtml(level.id) + '">' + (isEn ? "Open" : "Buka") + ' &#8594;</button>' : '') +
      '</article>';
    }).join("");
    const completedCount = [...completed].filter((id) => GameData.levels.some((level) => level.id === id)).length;
    const nextCopy = nextLevel ? (isEn ? "Your next stamp is waiting in the village." : "Setem seterusnya sedang menunggu di kampung.") : (isEn ? "Every village mission is in your passport!" : "Semua misi kampung ada dalam pasport anda!");
    const pager = stampPageCount > 1 ? '<div class="fit-page-controls passport-page-controls"><button class="button-secondary" data-action="change-passport-page" data-direction="-1" ' + (passportPage === 0 ? 'disabled' : '') + '>&#8592; ' + (isEn ? "Previous" : "Sebelum") + '</button><span>' + (isEn ? "Stamp page" : "Halaman setem") + ' ' + (passportPage + 1) + '/' + stampPageCount + '</span><button class="button-secondary" data-action="change-passport-page" data-direction="1" ' + (passportPage >= stampPageCount - 1 ? 'disabled' : '') + '>' + (isEn ? "Next" : "Seterusnya") + ' &#8594;</button></div>' : '';
    const body = '<section class="passport-page bounce-in">' +
      '<div class="passport-cover"><div class="passport-cover-emblem">' + gameIcon("passport") + '</div><div><p class="eyebrow">' + (isEn ? "Jawi Village collection" : "Koleksi Kampung Jawi") + '</p><h2>' + (isEn ? "Mission Passport" : "Pasport Misi") + '</h2><p>' + (isEn ? "Collect a stamp every time you complete a mission." : "Kumpul satu setem setiap kali anda menyelesaikan misi.") + '</p></div><div class="passport-cover-count"><strong>' + completedCount + '/' + GameData.levels.length + '</strong><small>' + (isEn ? "stamps" : "setem") + '</small></div></div>' +
      '<div class="passport-progress-track"><span style="width:' + Math.round((completedCount / Math.max(GameData.levels.length, 1)) * 100) + '%"></span></div><p class="passport-next-copy">' + nextCopy + '</p><div class="passport-stamp-grid">' + stamps + '</div>' + pager +
      '<div class="passport-footer"><span>' + gameIcon("sparkle") + ' ' + (isEn ? "Every word takes you further." : "Setiap perkataan membawa anda lebih jauh.") + '</span><button class="button-primary" data-action="open-world-map">' + (isEn ? "View village" : "Lihat kampung") + ' ' + gameIcon("forward") + '</button></div></section>';
    return pageShell(isEn ? "Mission Passport" : "Pasport Misi", "", body, backButton(screenParams.returnScreen || "moreMenu"));
  }
  function renderFloatingPlayerHud(profile, completedCount, totalLevels, isEn) {
    const profileLabel = isEn ? "Switch profile" : "Tukar profil";
    return '<div class="floating-player-hud" aria-label="' + (isEn ? "Player profile" : "Profil pemain") + '">' +
      '<button type="button" class="floating-profile-button" data-action="switch-profile" aria-label="' + profileLabel + '">' +
        '<span class="floating-profile-avatar">' + escapeHtml(profile.name.charAt(0).toUpperCase()) + '</span>' +
        '<span class="floating-profile-copy"><strong>' + escapeHtml(profile.name) + '</strong><small>' + completedCount + '/' + totalLevels + ' ' + (isEn ? "missions complete" : "misi selesai") + '</small></span>' +
        gameIcon("profile") +
      '</button>' +
    '</div>';
  }

  function renderFloatingBackButton(targetScreen, isEn) {
    const label = isEn ? "Back" : "Kembali";
    return '<div class="floating-back-hud">' +
      '<button type="button" class="floating-back-button" data-action="go" data-screen="' + escapeHtml(targetScreen || "mainMenu") + '" aria-label="' + label + '" title="' + label + '">' + gameIcon("back") + '</button>' +
    '</div>';
  }

  function renderWorldVolumePopup() {
    if (!volumeMenuOpen) return "";
    return '<div class="volume-popup world-volume-popup">' +
      '<div class="volume-row"><label>' + t("music") + '</label><input type="range" min="0" max="1" step="0.05" value="' + getMusicVolume() + '" data-action="change-music-volume"></div>' +
      '<div class="volume-row"><label>' + t("sound") + '</label><input type="range" min="0" max="1" step="0.05" value="' + getVoiceVolume() + '" data-action="change-voice-volume"></div>' +
    '</div>';
  }

  function renderFloatingStatusHud(profile, lang, isEn, volumePopup, settingsReturnScreen = "mainMenu", showSettings = true) {
    const languageLabel = isEn ? "Switch to Bahasa Melayu" : "Tukar kepada bahasa Inggeris";
    const settingsLabel = isEn ? "Open settings" : "Buka tetapan";
    return '<div class="floating-status-hud" aria-label="' + (isEn ? "Game status and controls" : "Status dan kawalan permainan") + '">' +
      '<div class="hud-capsule" aria-label="' + profile.totalMarks + ' ' + t("marks") + '">' + gameIcon("star") + '<strong>' + profile.totalMarks + '</strong><small>' + t("marks") + '</small></div>' +
      '<button type="button" class="hud-orb hud-orb-language" data-action="toggle-language" aria-label="' + languageLabel + '">' + gameIcon("language") + '<span>' + (lang === "en" ? "EN" : "MS") + '</span></button>' +
      '<button type="button" class="hud-orb" data-action="toggle-volume-menu" aria-label="' + t("volume") + '" aria-expanded="' + (volumeMenuOpen ? "true" : "false") + '">' + gameIcon("sound") + '</button>' +
      (showSettings ? '<button type="button" class="hud-orb hud-orb-settings" data-action="go" data-screen="settings" data-return-screen="' + escapeHtml(settingsReturnScreen) + '" aria-label="' + settingsLabel + '" title="' + settingsLabel + '">' + gameIcon("settings") + '</button>' : '') +
      volumePopup +
    '</div>';
  }

  function renderMainMenu() {
    const profile = activeProfile() || { name: "Explorer", totalMarks: 0, completedLevels: [] };
    const lang = saveData.settings.language || "ms";
    const isEn = lang === "en";
    const completed = new Set(profile.completedLevels || []);
    const nextLevel = GameData.levels.find((level, index) => !completed.has(level.id) && (index === 0 || completed.has(GameData.levels[index - 1].id))) || GameData.levels[0];
    const finished = GameData.levels.every(level => completed.has(level.id));
    const location = (GameData.worldLocations || []).find(item => item.levelId === nextLevel.id);
    const clue = getDetectiveTargets(profile)[0];
    const count = GameData.levels.filter(level => completed.has(level.id)).length;
    const title = clue ? (isEn ? "A little owl clue" : "Petunjuk si burung hantu")
      : finished ? (isEn ? "Your village is shining!" : "Kampung anda berseri!")
      : (isEn ? location && location.title_en : location && location.title_ms) || getL(nextLevel, "shortTitle");
    const instruction = clue ? (isEn ? "Listen and find " : "Dengar dan cari ") + clue.letter.name + "."
      : finished ? (isEn ? "Choose a favourite and play again." : "Pilih misi kegemaran dan main lagi.")
      : nextLevel.id === "level1" ? (isEn ? "Meet a letter. Hear its name. Have a go!" : "Kenali huruf. Dengar namanya. Jom cuba!")
      : getL(nextLevel, "stageName");
    const body = `<section class="world-screen world-screen--home story-home" aria-label="${isEn ? "Your Jawi village" : "Kampung Jawi anda"}">
      <img src="assets/menu-bg.webp" alt="" class="world-background">
      <div class="story-home-wash" aria-hidden="true"></div>
      <header class="story-home-header">
        ${renderFloatingPlayerHud(profile, count, GameData.levels.length, isEn)}
        <div class="story-wordmark"><span>Genius</span><strong>Celik Jawi<span class="story-wordmark-dot">.</span></strong></div>
        ${renderFloatingStatusHud(profile, lang, isEn, renderWorldVolumePopup())}
      </header>
      <div class="story-home-main">
        <article class="story-quest">
          <span class="story-eyebrow">${gameIcon("sparkle")} ${isEn ? "A little adventure, just for you" : "Pengembaraan kecil untuk anda"}</span>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(instruction)}</p>
          <button class="story-button story-button--play" data-action="continue-learning">${gameIcon("play")} ${finished ? (isEn ? "Play again!" : "Main lagi!") : (isEn ? "Let's play!" : "Jom main!")}${gameIcon("forward")}</button>
          <div class="story-journey-dots" aria-label="${count}/${GameData.levels.length} ${isEn ? "missions completed" : "misi selesai"}">${[0, 1, 2, 3].map(i => `<span class="${count >= (i + 1) * 4 ? "is-complete" : ""}" aria-hidden="true">${gameIcon(count >= (i + 1) * 4 ? "check" : "star")}</span>`).join("")}<small>${isEn ? "Your village is growing" : "Kampung anda semakin berseri"}</small></div>
        </article>
        <div class="story-friend" aria-hidden="true"><div class="story-friend-bubble">${isEn ? "Hello, " : "Hai, "}${escapeHtml(profile.name)}!<strong>${isEn ? "Let's discover Jawi." : "Jom teroka Jawi."}</strong></div><img src="${owlPoseAsset("welcome")}" alt=""></div>
      </div>
      <footer class="story-home-footer">
        <nav class="story-destinations" aria-label="${isEn ? "Explore and play" : "Teroka dan main"}">
          <button class="story-destination story-destination--village" data-action="open-world-map"><span>${gameIcon("home")}</span><strong>${isEn ? "Jawi Village" : "Kampung Jawi"}</strong><small>${isEn ? "Explore the map" : "Teroka peta"}</small></button>
          <button class="story-destination story-destination--book" data-action="go" data-screen="myBook"><span>${gameIcon("book")}</span><strong>${isEn ? "My Book" : "Buku Saya"}</strong><small>${isEn ? "Stickers & stamps" : "Pelekat & setem"}</small></button>
          <button class="story-destination story-destination--friends" data-action="start-coop"><span>${gameIcon("family")}</span><strong>${isEn ? "Play Together" : "Main Bersama"}</strong><small>${isEn ? "Learn with a friend" : "Belajar dengan rakan"}</small></button>
        </nav>
        <button class="story-more" data-action="open-more-menu">${gameIcon("more")} ${isEn ? "More activities" : "Aktiviti lain"}</button>
      </footer>
    </section>`;
    return pageShell("Main Menu", "", body);
  }

  function renderMyBook() {
    const isEn = saveData.settings.language === "en";
    const profile = activeProfile();
    const stickers = new Set(profile.stickers || []);
    const stickerCount = GameData.words.filter(word => stickers.has(word.id)).length;
    const stamps = GameData.levels.filter(level => (profile.completedLevels || []).includes(level.id)).length;
    const body = `<section class="story-book-hub"><span class="story-eyebrow">${isEn ? "Look what you have learned" : "Lihat apa yang anda pelajari"}</span><h2>${isEn ? "A book full of you." : "Buku pengembaraan anda."}</h2><div class="story-book-choices">
      <button class="story-book-cover story-book-cover--stickers" data-action="go" data-screen="stickerBook" data-return-screen="myBook"><span class="story-book-emblem">${gameIcon("gift")}</span><strong>${isEn ? "Sticker Book" : "Buku Pelekat"}</strong><span>${stickerCount}/${GameData.words.length} ${isEn ? "picture words" : "perkataan bergambar"}</span><small>${isEn ? "Tap a sticker to hear its word" : "Ketik pelekat untuk dengar perkataannya"}</small></button>
      <button class="story-book-cover story-book-cover--passport" data-action="open-passport" data-return-screen="myBook"><span class="story-book-emblem">${gameIcon("passport")}</span><strong>${isEn ? "Mission Passport" : "Pasport Misi"}</strong><span>${stamps}/${GameData.levels.length} ${isEn ? "mission stamps" : "setem misi"}</span><small>${isEn ? "Every mission is a little adventure" : "Setiap misi ialah pengembaraan kecil"}</small></button>
    </div></section>`;
    return pageShell(isEn ? "My Book" : "Buku Saya", "", body, backButton("mainMenu"));
  }
  function renderDashboard() {
    const isEn = saveData.settings.language === "en";
    const profiles = [activeProfile()].filter(Boolean);
    if (gameMode === "coop" && p2ProfileId && saveData.profiles[p2ProfileId]) {
      profiles.push(saveData.profiles[p2ProfileId]);
    }
    if (!profiles.length) return pageShell(t("progress"), "", "", backButton("mainMenu"));

    dashboardProfileIndex = Math.max(0, Math.min(profiles.length - 1, dashboardProfileIndex));
    const profile = profiles[dashboardProfileIndex];
    const completedLevels = Array.isArray(profile.completedLevels) ? profile.completedLevels : [];
    const completionRate = Math.round((completedLevels.length / Math.max(GameData.levels.length, 1)) * 100);
    const earnedBadgeCount = Array.isArray(profile.badges) ? profile.badges.length : 0;
    const tabs = [
      { id: "badges", icon: "trophy", en: "Badges", ms: "Lencana" },
      { id: "keepsakes", icon: "sparkle", en: "Keepsakes", ms: "Cenderamata" },
      { id: "journey", icon: "map", en: "Village Journey", ms: "Perjalanan Kampung" }
    ];
    if (!tabs.some((tab) => tab.id === dashboardTab)) dashboardTab = "badges";

    const profileTabs = profiles.length > 1
      ? '<div class="progress-profile-tabs" role="tablist" aria-label="' + (isEn ? "Choose player" : "Pilih pemain") + '">' +
          profiles.map((item, index) => '<button class="progress-profile-tab ' + (index === dashboardProfileIndex ? "is-active" : "") + '" data-action="dashboard-select-profile" data-profile-index="' + index + '" aria-pressed="' + (index === dashboardProfileIndex) + '">' + (index === 0 ? t("player1") : t("player2")) + ': ' + escapeHtml(item.name) + '</button>').join("") +
        '</div>'
      : "";
    const tabButtons = '<div class="progress-journal-tabs" role="tablist" aria-label="' + (isEn ? "Progress sections" : "Bahagian kemajuan") + '">' +
      tabs.map((tab) => '<button class="progress-journal-tab ' + (tab.id === dashboardTab ? "is-active" : "") + '" data-action="dashboard-select-tab" data-dashboard-tab="' + tab.id + '" role="tab" aria-selected="' + (tab.id === dashboardTab) + '"><span>' + gameIcon(tab.icon) + '</span>' + escapeHtml(isEn ? tab.en : tab.ms) + '</button>').join("") +
      '</div>';

    let collection = [];
    let pageSize = 4;
    if (dashboardTab === "badges") {
      collection = BADGES.map((badge) => {
        const unlocked = Array.isArray(profile.badges) && profile.badges.includes(badge.id);
        return '<article class="journal-collectible ' + (unlocked ? "is-earned" : "is-locked") + '">' +
          '<span class="journal-collectible-icon">' + gameIcon(badge.icon) + '</span><div><strong>' + escapeHtml(isEn ? badge.title_en : badge.title_ms) + '</strong><small>' + escapeHtml(isEn ? badge.desc_en : badge.desc_ms) + '</small></div>' +
          '<span class="journal-collectible-state">' + gameIcon(unlocked ? "check" : "lock") + '</span></article>';
      });
    } else if (dashboardTab === "keepsakes") {
      collection = [
        { id: "level3", img: "assets/img/chapter-discovery-keepsake.webp", en: "Discovery Trail Map", ms: "Peta Denai Penemuan" },
        { id: "level6", img: "assets/img/chapter-letter-keepsake.webp", en: "Letter Grove Lantern", ms: "Tanglung Dusun Huruf" },
        { id: "level9", img: "assets/img/chapter-reading-keepsake.webp", en: "Reading Quarter Bridge", ms: "Jambatan Kuarters Membaca" },
        { id: "level12", img: "assets/img/chapter-story-keepsake.webp", en: "Story Finale Scroll", ms: "Skrol Cerita Akhir" }
      ].map((item) => {
        const unlocked = completedLevels.includes(item.id);
        const name = isEn ? item.en : item.ms;
        return '<article class="journal-keepsake ' + (unlocked ? "is-earned" : "is-locked") + '">' +
          '<div class="journal-keepsake-art">' + (unlocked ? '<img src="' + item.img + '" alt="">' : '<span>' + gameIcon("lock") + '</span>') + '</div><strong>' + escapeHtml(name) + '</strong><small>' + (unlocked ? (isEn ? "Collected" : "Dikumpul") : (isEn ? "Complete its chapter to unlock" : "Lengkapkan bab untuk membuka")) + '</small></article>';
      });
    } else {
      collection = GameData.levels.map((level) => {
        const completedStages = (profile.completedStages && profile.completedStages[level.id]) || [];
        const progress = Math.round((completedStages.length / Math.max(level.maxStageCount, 1)) * 100);
        const complete = completedLevels.includes(level.id);
        const marks = (profile.levelMarks && profile.levelMarks[level.id]) || 0;
        const starCount = complete ? (marks >= 30 ? 3 : marks >= 20 ? 2 : 1) : 0;
        return '<article class="journal-mission-row"><div class="journal-mission-number">' + level.number + '</div><div class="journal-mission-copy"><div><strong>' + escapeHtml(getL(level, "shortTitle")) + '</strong><span class="journal-mission-stars">' + Array.from({ length: starCount }, () => gameIcon("star")).join("") + '</span></div><small>' + completedStages.length + '/' + level.maxStageCount + ' ' + (isEn ? "stages" : "peringkat") + ' - ' + marks + ' ' + t("marks") + '</small><div class="progress-track"><div class="progress-fill" style="width:' + progress + '%"></div></div></div><span class="pill ' + (complete ? "good" : "warn") + '">' + (complete ? t("complete") : progress + "%") + '</span></article>';
      });
    }

    const pageCount = Math.max(1, Math.ceil(collection.length / pageSize));
    dashboardPage = Math.max(0, Math.min(pageCount - 1, dashboardPage));
    const visibleItems = collection.slice(dashboardPage * pageSize, dashboardPage * pageSize + pageSize).join("");
    const pager = pageCount > 1
      ? '<div class="fit-page-controls progress-journal-pager"><button class="button-secondary" data-action="dashboard-change-page" data-direction="-1" data-page-count="' + pageCount + '" ' + (dashboardPage === 0 ? "disabled" : "") + '>&#8592; ' + (isEn ? "Previous" : "Sebelum") + '</button><span>' + (dashboardPage + 1) + '/' + pageCount + '</span><button class="button-secondary" data-action="dashboard-change-page" data-direction="1" data-page-count="' + pageCount + '" ' + (dashboardPage >= pageCount - 1 ? "disabled" : "") + '>' + (isEn ? "Next" : "Seterusnya") + ' &#8594;</button></div>'
      : '<div class="progress-journal-pager-placeholder" aria-hidden="true"></div>';
    const panelClass = dashboardTab === "journey" ? "is-journey" : dashboardTab === "keepsakes" ? "is-keepsakes" : "is-badges";

    const body = '<section class="progress-journal game-panel bounce-in">' +
      '<header class="progress-journal-heading"><div><p class="eyebrow">' + (isEn ? "Your adventure book" : "Buku pengembaraan anda") + '</p><h2>' + escapeHtml(profile.name) + '</h2><p>' + (isEn ? "See what you have mastered and what the village holds next." : "Lihat kemahiran yang dikuasai dan apa yang menanti di kampung.") + '</p></div>' + profileTabs + '</header>' +
      '<div class="progress-journal-layout"><aside class="progress-journal-summary"><div class="dashboard-completion-ring"><svg class="completion-ring-svg" viewBox="0 0 160 160" aria-hidden="true"><circle class="ring-bg" cx="80" cy="80" r="70"></circle><circle class="ring-fill" cx="80" cy="80" r="70" style="stroke-dasharray:440;stroke-dashoffset:' + (440 - (440 * completionRate) / 100) + '"></circle></svg><div class="ring-text"><strong class="ring-percent">' + completionRate + '%</strong><span>' + (isEn ? "Done" : "Selesai") + '</span></div></div><div class="journal-summary-stats"><span><b>' + gameIcon("star") + '</b><strong>' + (profile.totalMarks || 0) + '</strong><small>' + t("totalMarks") + '</small></span><span><b>' + gameIcon("trophy") + '</b><strong>' + earnedBadgeCount + '/' + BADGES.length + '</strong><small>' + (isEn ? "Badges" : "Lencana") + '</small></span><span><b>' + gameIcon("map") + '</b><strong>' + completedLevels.length + '/' + GameData.levels.length + '</strong><small>' + (isEn ? "Missions" : "Misi") + '</small></span></div></aside>' +
      '<main class="progress-journal-main">' + tabButtons + '<div class="progress-journal-page ' + panelClass + '">' + visibleItems + '</div>' + pager + '</main></div></section>';
    return pageShell(t("progress"), isEn ? "Your adventure so far" : "Pengembaraan anda setakat ini", body, backButton("mainMenu"));
  }
  // Sticker book: each picture word read correctly (Missions 9, 10, 13) unlocks its sticker.
  let sessionStickers = [];

  function awardSticker(profileId, wordId) {
    const profile = profileId ? saveData.profiles[profileId] : null;
    if (!profile || !GameData.words.some((word) => word.id === wordId)) return;
    profile.stickers = Array.isArray(profile.stickers) ? profile.stickers : [];
    if (profile.stickers.includes(wordId)) return;
    profile.stickers.push(wordId);
    if (profileId === p1ProfileId) sessionStickers.push(wordId);
    persist();
  }

  function renderStickerBook() {
    const profile = activeProfile() || {};
    const isEn = saveData.settings.language === "en";
    const owned = new Set(profile.stickers || []);
    const themes = GameData.wordThemes || {};
    const groups = new Map();
    GameData.words.forEach((word) => {
      const key = word.theme || "other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(word);
    });
    const pages = [...groups.entries()].map(([themeId, words]) => {
      const theme = themes[themeId] || {};
      const ownedCount = words.filter((word) => owned.has(word.id)).length;
      const complete = ownedCount === words.length;
      const cards = words.map((word) => owned.has(word.id)
        ? `<button class="sticker-card is-owned" data-action="play-sticker" data-word-id="${escapeHtml(word.id)}" aria-label="${escapeHtml(word.roman)}"><span class="sticker-icon">${escapeHtml(word.icon || "")}</span><span class="sticker-jawi jawi" dir="rtl">${escapeHtml(word.jawi)}</span><small>${escapeHtml(word.roman)}</small></button>`
        : `<div class="sticker-card is-empty" aria-label="${escapeHtml(word.roman)} — ${isEn ? "Find in Missions 9, 10 or 13" : "Cari dalam Misi 9, 10 atau 13"}"><span class="sticker-icon sticker-silhouette" aria-hidden="true">${escapeHtml(word.icon || "?")}</span><small>${isEn ? "Missions" : "Misi"} 9 · 10 · 13</small></div>`).join("");
      return `<section class="sticker-page ${complete ? "is-complete" : ""}"><header><span>${escapeHtml(theme.icon || "")}</span><strong>${escapeHtml(isEn ? (theme.title_en || themeId) : (theme.title_ms || themeId))}</strong><small>${ownedCount}/${words.length}</small></header><div class="sticker-grid">${cards}</div></section>`;
    }).join("");
    const body = `<section class="sticker-book-panel bounce-in">
      <div class="sticker-book-hero"><img src="${owlPoseAsset("celebrate")}" alt="" class="sticker-owl"><div><span class="level-state good">${isEn ? "Your collection" : "Koleksi anda"}</span><h2>${isEn ? "Sticker Book" : "Buku Pelekat"}</h2><p class="subtitle">${isEn ? "Read a picture word correctly in Missions 9, 10 or 13 to collect its sticker. Tap a sticker to hear it." : "Baca perkataan bergambar dengan betul dalam Misi 9, 10 atau 13 untuk mengumpul pelekatnya. Ketik pelekat untuk mendengarnya."}</p></div><strong class="sticker-count">${owned.size}<small>/${GameData.words.length}</small></strong></div>
      <div class="sticker-pages">${pages}</div>
    </section>`;
    return pageShell(isEn ? "Sticker Book" : "Buku Pelekat", "", body, backButton(screenParams.returnScreen || "mainMenu"));
  }

  function renderDetectiveBook() {
    const profile = activeProfile() || {};
    const isEn = saveData.settings.language === "en";
    const targets = getDetectiveTargets(profile);
    const solvedCount = new Set((profile.detectiveBook && profile.detectiveBook.solvedLetters) || []).size;
    const cases = targets.length
      ? targets.map(({ letter }, index) => `<article class="detective-case-card"><span class="detective-case-number">${index + 1}</span><span class="detective-case-letter jawi">${escapeHtml(letter.letter)}</span><div><strong>${escapeHtml(letter.name)}</strong><small>${isEn ? "The owl saved one gentle listening clue for you." : "Burung hantu menyimpan satu petunjuk mendengar untuk anda."}</small></div><button class="button-primary" data-action="start-detective-practice" data-letter="${escapeHtml(letter.letter)}">${isEn ? "Solve clue" : "Selesai petunjuk"}</button></article>`).join("")
      : `<div class="detective-empty"><span>${gameIcon("search")}</span><strong>${isEn ? "No clues waiting right now." : "Tiada petunjuk menunggu sekarang."}</strong><p>${isEn ? "Keep exploring. The owl will save a friendly clue whenever a letter needs another look." : "Teruskan meneroka. Burung hantu akan menyimpan petunjuk mesra apabila sesuatu huruf perlu dilihat lagi."}</p><button class="button-secondary" data-action="continue-learning">${isEn ? "Continue Adventure" : "Teruskan Pengembaraan"}</button></div>`;
    const body = `<section class="detective-book-panel bounce-in"><div class="detective-book-hero"><span class="detective-owl owl-pose owl-pose-thinking"><img src="${owlPoseAsset("thinking")}" alt=""></span><div><span class="level-state good">${isEn ? "Private owl notes" : "Nota peribadi burung hantu"}</span><h2>${isEn ? "Jawi Detective Book" : "Buku Detektif Jawi"}</h2><p class="subtitle">${isEn ? "Small clues help you revisit letters without losing your adventure progress." : "Petunjuk kecil membantu anda melihat semula huruf tanpa mengganggu kemajuan pengembaraan."}</p></div><strong class="detective-solved-count">${solvedCount}<small>${isEn ? "clues solved" : "petunjuk selesai"}</small></strong></div><div class="detective-case-list">${cases}</div></section>`;
    return pageShell(isEn ? "Jawi Detective Book" : "Buku Detektif Jawi", "", body, backButton("moreMenu"));
  }
  function renderParentDashboard() {
    const profile = activeProfile() || { name: "Player", completedLevels: [], unlockedLevels: [], levelMarks: {}, badges: [], letterMastery: {}, activityLog: [], sessions: [], dailyRoute: {} };
    const isEn = saveData.settings.language === "en";
    const completedLevels = profile.completedLevels || [];
    const unlockedLevels = profile.unlockedLevels || [];
    const activityLog = new Set(profile.activityLog || []);
    const dateKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((value) => String(value).padStart(2, "0")).join("-");
    const today = new Date();
    let streakCursor = new Date(today);
    if (!activityLog.has(dateKey(streakCursor))) streakCursor.setDate(streakCursor.getDate() - 1);
    let currentStreak = 0;
    while (activityLog.has(dateKey(streakCursor)) && currentStreak < 60) {
      currentStreak += 1;
      streakCursor.setDate(streakCursor.getDate() - 1);
    }

    const weekDays = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      return { label: date.toLocaleDateString(isEn ? "en-US" : "ms-MY", { weekday: "short" }), active: activityLog.has(dateKey(date)), key: dateKey(date) };
    });
    const weekDots = weekDays.map((day) => `<div class="parent-week-day ${day.active ? "is-active" : ""}"><span>${day.active ? "&#10003;" : "&#9675;"}</span><small>${escapeHtml(day.label)}</small></div>`).join("");

    const masteryEntries = GameData.jawiLetters.map((letter) => {
      const mastery = (profile.letterMastery && profile.letterMastery[letter.letter]) || { attempts: 0, correct: 0, wrong: 0, confidence: 50 };
      return { letter, mastery };
    });
    const attemptedLetters = masteryEntries.filter((item) => Number(item.mastery.attempts || 0) > 0);
    const masteredLetters = masteryEntries.filter((item) => Number(item.mastery.attempts || 0) >= 3 && Number(item.mastery.confidence || 0) >= 70);
    const averageConfidence = attemptedLetters.length
      ? Math.round(attemptedLetters.reduce((sum, item) => sum + Number(item.mastery.confidence || 0), 0) / attemptedLetters.length)
      : 0;
    const reviewLetters = [...masteryEntries]
      .sort((a, b) => Number(a.mastery.confidence || 0) - Number(b.mastery.confidence || 0) || Number(b.mastery.wrong || 0) - Number(a.mastery.wrong || 0))
      .slice(0, 8);
    const masteryCards = reviewLetters.map((item) => {
      const confidence = Math.max(0, Math.min(100, Number(item.mastery.confidence || 0)));
      const isNew = Number(item.mastery.attempts || 0) === 0;
      const label = isNew ? (isEn ? "Not started" : "Belum dicuba") : confidence >= 70 ? (isEn ? "Strong" : "Baik") : (isEn ? "Review soon" : "Perlu ulang kaji");
      return `<div class="parent-letter-card ${isNew ? "is-new" : confidence < 50 ? "needs-review" : ""}">
        <span class="parent-letter-glyph jawi">${escapeHtml(item.letter.letter)}</span>
        <div class="parent-letter-info"><strong>${escapeHtml(item.letter.name)}</strong><small>${escapeHtml(label)} · ${Number(item.mastery.attempts || 0)} ${isEn ? "tries" : "cubaan"}</small><div class="parent-confidence-track"><span style="width:${confidence}%"></span></div></div>
        <b>${confidence}%</b>
      </div>`;
    }).join("");

    const nextLevel = GameData.levels.find((level, index) => !completedLevels.includes(level.id) && (index === 0 || unlockedLevels.includes(level.id))) || GameData.levels[0];
    const weakestAttempted = reviewLetters.find((item) => Number(item.mastery.attempts || 0) > 0 && Number(item.mastery.confidence || 0) < 70);
    const recommendation = weakestAttempted
      ? (isEn ? `Review ${weakestAttempted.letter.name} in Letter Sounds.` : `Ulang kaji ${weakestAttempted.letter.name} dalam Huruf dan Bunyi.`)
      : (isEn ? `Continue with ${getL(nextLevel, "shortTitle")}.` : `Teruskan dengan ${getL(nextLevel, "shortTitle")}.`);
    const recentLevels = completedLevels.slice(-4).reverse().map((levelId) => GameData.levels.find((level) => level.id === levelId)).filter(Boolean).map((level) => `<span class="parent-recent-level"><b>${level.number}</b>${escapeHtml(getL(level, "shortTitle"))}</span>`).join("");
    const completionRate = Math.round((completedLevels.length / GameData.levels.length) * 100);
    const dailyStops = profile.dailyRoute && Array.isArray(profile.dailyRoute.completedStops) ? profile.dailyRoute.completedStops.length : 0;
    const sessions = Array.isArray(profile.sessions) ? profile.sessions : [];
    const totalPlaySeconds = sessions.reduce((sum, session) => sum + Number(session.durationSeconds || 0), 0);
    const formatDuration = (seconds) => {
      const safeSeconds = Math.max(0, Number(seconds || 0));
      const minutes = Math.floor(safeSeconds / 60);
      const remainder = Math.round(safeSeconds % 60);
      return minutes ? `${minutes}m ${remainder}s` : `${remainder}s`;
    };
    const recentSessionCards = sessions.slice(0, 5).map((session) => {
      const sessionDate = new Date(session.startedAt);
      const dateLabel = Number.isNaN(sessionDate.getTime()) ? session.dateKey : sessionDate.toLocaleDateString(isEn ? "en-US" : "ms-MY", { day: "numeric", month: "short" });
      const level = GameData.levels.find((item) => (session.activities || []).includes(item.id));
      const activityLabel = level ? getL(level, "shortTitle") : (isEn ? "Practice session" : "Sesi latihan");
      return `<div class="recent-session-item"><span class="recent-session-icon">&#128218;</span><div><strong>${escapeHtml(activityLabel)}</strong><small>${escapeHtml(dateLabel)} · ${formatDuration(session.durationSeconds)}</small></div><b>+${Number(session.marks || 0)}</b></div>`;
    }).join("");
    const activeAssignment = getActiveStoryAssignment(profile);
    const activeAssignmentProgress = activeAssignment ? getStoryAssignmentProgress(profile, activeAssignment) : null;
    const assignmentCard = activeAssignment ? `<section class="parent-card parent-route-card assignment-route-card"><div class="parent-card-heading"><div><h3>${isEn ? "Assigned story goal" : "Matlamat cerita"}</h3><p>${escapeHtml(activeAssignment.label)}</p></div><strong>${activeAssignmentProgress.completed}/${activeAssignmentProgress.total}</strong></div><div class="assignment-progress-track"><span style="width:${activeAssignmentProgress.percent}%"></span></div><small class="assignment-progress-label">${isEn ? `${activeAssignmentProgress.percent}% complete` : `${activeAssignmentProgress.percent}% selesai`}</small><button class="button-primary" data-action="start-story-assignment" data-assignment-id="${escapeHtml(activeAssignment.id)}">${activeAssignmentProgress.completed >= activeAssignmentProgress.total ? (isEn ? "Replay pack" : "Main semula pek") : (isEn ? "Continue assignment" : "Teruskan tugasan")} &#8594;</button></section>` : `<section class="parent-card parent-route-card assignment-route-card"><div class="parent-card-heading"><div><h3>${isEn ? "Story assignment" : "Tugasan cerita"}</h3><p>${isEn ? "Choose a shared pack as the next learner goal." : "Pilih pek kongsi sebagai matlamat pembelajaran seterusnya."}</p></div><span class="parent-card-pill">&#128221;</span></div><button class="button-secondary" data-action="open-story-workshop">${isEn ? "Choose a goal" : "Pilih matlamat"}</button></section>`;
    const body = `<section class="parent-dashboard bounce-in">
      <div class="parent-dashboard-hero">
        <div><span class="parent-kicker">${isEn ? "Family view" : "Paparan keluarga"}</span><h2>${isEn ? `${escapeHtml(profile.name)}'s learning journey` : `Perjalanan pembelajaran ${escapeHtml(profile.name)}`}</h2><p class="subtitle">${isEn ? "A calm snapshot of what is improving, what needs practice, and what to try next." : "Ringkasan mudah tentang kemajuan, perkara yang perlu dilatih, dan misi seterusnya."}</p></div>
        <div class="parent-device-note">&#128274; ${isEn ? "Saved on this device" : "Disimpan pada peranti ini"}</div>
      </div>
      <div class="parent-metric-grid">
        <div class="parent-metric-card parent-metric-green"><span>&#128293;</span><small>${isEn ? "Current streak" : "Turutan semasa"}</small><strong>${currentStreak}</strong><em>${isEn ? "days" : "hari"}</em></div>
        <div class="parent-metric-card parent-metric-blue"><span>&#128197;</span><small>${isEn ? "Active days" : "Hari aktif"}</small><strong>${(profile.activityLog || []).length}</strong><em>${isEn ? "logged" : "direkod"}</em></div>
        <div class="parent-metric-card parent-metric-purple"><span>&#1575;</span><small>${isEn ? "Letters mastered" : "Huruf dikuasai"}</small><strong>${masteredLetters.length}</strong><em>/ ${GameData.jawiLetters.length}</em></div>
        <div class="parent-metric-card parent-metric-gold"><span>&#127942;</span><small>${isEn ? "Adventure" : "Pengembaraan"}</small><strong>${completionRate}%</strong><em>${completedLevels.length}/${GameData.levels.length}</em></div>
      </div>
      <div class="parent-dashboard-columns">
        <div class="parent-dashboard-main">
          <section class="parent-card parent-week-card"><div class="parent-card-heading"><div><h3>${isEn ? "This week's rhythm" : "Rentak minggu ini"}</h3><p>${isEn ? "Small, regular practice is the goal." : "Latihan kecil yang konsisten ialah matlamatnya."}</p></div><strong>${weekDays.filter((day) => day.active).length}/7</strong></div><div class="parent-week-grid">${weekDots}</div></section>
          <section class="parent-card"><div class="parent-card-heading"><div><h3>${isEn ? "Letter confidence" : "Keyakinan huruf"}</h3><p>${attemptedLetters.length ? `${averageConfidence}% ${isEn ? "average confidence" : "purata keyakinan"}` : (isEn ? "Confidence appears after the first practice." : "Keyakinan muncul selepas latihan pertama.")}</p></div><span class="parent-card-pill">${masteredLetters.length} ${isEn ? "strong" : "baik"}</span></div><div class="parent-letter-grid">${masteryCards}</div></section>
          <section class="parent-card parent-summary-card"><div class="parent-card-heading"><div><h3>${isEn ? "Recent practice" : "Latihan terkini"}</h3><p>${sessions.length ? `${formatDuration(totalPlaySeconds)} ${isEn ? "total practice time" : "jumlah masa latihan"}` : (isEn ? "Completed levels will appear here." : "Tahap yang selesai akan muncul di sini.")}</p></div><span class="parent-card-pill">${sessions.length}/30</span></div><div class="recent-session-list">${recentSessionCards || `<span class="parent-empty-state">${isEn ? "Finish a level to record a session." : "Selesaikan tahap untuk merekod sesi."}</span>`}</div></section>        </div>
        <aside class="parent-dashboard-side">
          <section class="parent-card parent-recommendation review-recommendation"><span class="parent-recommendation-icon">&#128161;</span><h3>${isEn ? "Best next step" : "Langkah seterusnya"}</h3><p>${escapeHtml(recommendation)}</p><button class="button-primary" data-action="parent-start-review" data-level-id="${nextLevel.id}">${isEn ? "Open practice" : "Buka latihan"}</button></section>
          <section class="parent-card"><div class="parent-card-heading"><div><h3>${isEn ? "Recent milestones" : "Pencapaian terkini"}</h3><p>${isEn ? "Levels completed by the learner." : "Tahap yang telah diselesaikan."}</p></div></div><div class="parent-recent-list">${recentLevels || `<span class="parent-empty-state">${isEn ? "Complete a mission to see it here." : "Selesaikan misi untuk melihatnya di sini."}</span>`}</div></section>
          <section class="parent-card parent-route-card"><div class="parent-card-heading"><div><h3>${isEn ? "Daily Route" : "Laluan Harian"}</h3><p>${isEn ? "Today's quick practice." : "Latihan ringkas hari ini."}</p></div><strong>${dailyStops}/3</strong></div><button class="button-secondary" data-action="start-daily-route">&#128233; ${isEn ? "View route" : "Lihat laluan"}</button></section>
          <section class="parent-card parent-route-card story-camp-card"><div class="parent-card-heading"><div><h3>${isEn ? "Story Camp" : "Kem Cerita"}</h3><p>${isEn ? "Review words selected from mistakes and due dates." : "Ulang kaji perkataan berdasarkan kesilapan dan tarikh ulang kaji."}</p></div><span class="parent-card-pill">&#128218;</span></div><button class="button-secondary" data-action="start-story-review">&#128218; ${isEn ? "Open camp" : "Buka kem"}</button></section>
          ${assignmentCard}
          <section class="parent-card parent-route-card story-workshop-card"><div class="parent-card-heading"><div><h3>Story Workshop / Bengkel Cerita</h3><p>Create local story missions and vocabulary.</p></div><span class="parent-card-pill">&#128221;</span></div><button class="button-secondary" data-action="open-story-workshop">&#128221; Open workshop</button></section>
        </aside>
      </div>
    </section>`;
    return pageShell(isEn ? "Parent Dashboard" : "Papan Pemuka Ibu Bapa", "", body, backButton("mainMenu"));
  }
  function getPronunciationWords() {
    const theme = pronunciationState.theme || "all";
    if (theme !== "all" && GameData.wordGroups && Array.isArray(GameData.wordGroups[theme])) {
      return GameData.wordGroups[theme];
    }
    return GameData.words || [];
  }
  function renderPronunciationStudio() {
    const isEn = saveData.settings.language === "en";
    const words = getPronunciationWords();
    const word = words[pronunciationState.wordIndex % Math.max(words.length, 1)] || { jawi: "ا", roman: "alif", picture: "word" };
    const canRecord = Boolean(window.PronunciationStudio && PronunciationStudio.canRecordAudio());
    const recordedVoice = Boolean(word.audio);
    const audioHint = recordedVoice
      ? `<small class="pronunciation-audio-hint is-recorded">${isEn ? "Recorded example ready" : "Contoh rakaman sedia"}</small>`
      : `<small class="pronunciation-audio-hint">${isEn ? "Device voice ready" : "Suara peranti sedia"}</small>`;
    const voicePack = GameData.wordVoicePack || { recordedCount: 0, totalCount: words.length };
    const voiceCoverage = `${isEn ? "Recorded voices" : "Suara rakaman"}: ${Number(voicePack.recordedCount || 0)}/${Number(voicePack.totalCount || words.length)}`;
    const themeIconMap = { family: "family", school: "book", play: "play", home: "home", food: "food", animals: "paw" };
    const themeButtons = [
      `<button class="pronunciation-theme-button ${pronunciationState.theme === "all" ? "is-active" : ""}" data-action="pronunciation-theme" data-theme="all">${isEn ? "All words" : "Semua perkataan"}</button>`,
      ...Object.values(GameData.wordThemes || {}).map((theme) => `<button class="pronunciation-theme-button ${pronunciationState.theme === theme.id ? "is-active" : ""}" data-action="pronunciation-theme" data-theme="${escapeHtml(theme.id)}">${gameIcon(themeIconMap[theme.id] || "star")} ${escapeHtml(isEn ? theme.title_en : theme.title_ms)}</button>`)
    ].join("");
    const timer = String(pronunciationState.elapsed || 0).padStart(2, "0");
    const pronunciationStep = pronunciationState.step || "listen";
    const steps = [
      { id: "listen", icon: "1", label: isEn ? "Listen" : "Dengar" },
      { id: "say", icon: "2", label: isEn ? "Say" : "Sebut" },
      { id: "replay", icon: "3", label: isEn ? "Replay" : "Dengar semula" }
    ].map((step) => `<div class="pronunciation-step ${pronunciationStep === step.id ? "is-current" : ""} ${pronunciationStep === "replay" || (pronunciationStep === "say" && step.id === "listen") ? "is-done" : ""}"><span>${pronunciationStep === "replay" && step.id !== "replay" ? gameIcon("check") : step.icon}</span><strong>${step.label}</strong></div>`).join("");    const recordLabel = pronunciationState.starting
      ? (isEn ? "Starting microphone..." : "Memulakan mikrofon...")
      : pronunciationState.recording
        ? (isEn ? "Stop recording" : "Henti rakaman")
        : (isEn ? "Start recording" : "Mula rakam");
    const feedback = pronunciationState.feedback
      ? `<div class="pronunciation-feedback is-ready ${pronunciationState.celebrateReplay ? "is-celebrating" : ""}"><strong>${pronunciationState.celebrateReplay ? "Hebat!" : (isEn ? "Hebat!" : "Hebat!")}</strong><span>${escapeHtml(pronunciationState.feedback)}</span></div>`
      : `<div class="pronunciation-feedback"><strong>${isEn ? "Your turn" : "Giliran anda"}</strong><span>${isEn ? "Listen first, then say the word in your own voice." : "Dengar dahulu, kemudian sebut perkataan dengan suara anda."}</span></div>`;
    const error = pronunciationState.lastError
      ? `<p class="pronunciation-error" role="status">${escapeHtml(pronunciationState.lastError)}</p>`
      : "";
    const resetMicrophone = pronunciationState.lastError && canRecord
      ? `<div class="action-row pronunciation-recovery"><button class="button-secondary" data-action="pronunciation-reset-microphone">${isEn ? "Reset microphone" : "Set semula mikrofon"}</button></div>`
      : "";
    const fallback = !canRecord
      ? `<div class="pronunciation-fallback"><strong>${isEn ? "Microphone recording is unavailable" : "Rakaman mikrofon tidak tersedia"}</strong><span>${isEn ? "Use Hear and repeat the word aloud. You can still practise without a microphone." : "Gunakan Dengar dan ulang sebutan dengan kuat. Anda masih boleh berlatih tanpa mikrofon."}</span></div>`
      : "";

    const body = `<section class="pronunciation-panel bounce-in">
      <div class="pronunciation-heading"><div><span class="level-state good">${isEn ? "Speak and listen" : "Dengar dan sebut"}</span><h2>${isEn ? "Pronunciation Studio" : "Studio Sebutan"}</h2><p class="subtitle">${isEn ? "Build confidence by comparing your voice with the example." : "Bina keyakinan dengan membandingkan suara anda dengan contoh."}</p></div><div class="pronunciation-progress">${(pronunciationState.wordIndex % Math.max(words.length, 1)) + 1}/${Math.max(words.length, 1)}</div></div>
      <div class="pronunciation-theme-row" aria-label="${isEn ? "Choose a word theme" : "Pilih tema perkataan"}">${themeButtons}</div>
      <div class="pronunciation-voice-coverage" aria-label="${escapeHtml(voiceCoverage)}">${gameIcon("microphone")} ${escapeHtml(voiceCoverage)}</div>
      <div class="pronunciation-steps" aria-label="${isEn ? "Practice steps" : "Langkah latihan"}">${steps}</div>
      <div class="pronunciation-word-card"><span class="pronunciation-word-icon">${escapeHtml(word.icon || "&#128172;")}</span><span class="pronunciation-jawi jawi">${escapeHtml(word.jawi)}</span><strong>${escapeHtml(word.roman)}</strong><small>${escapeHtml(getL(word, "meaning") || getL(word, "picture") || "")}</small>${audioHint}</div>
      <div class="pronunciation-controls">
        <button class="button-secondary pronunciation-hear-button" data-action="pronunciation-speak">${gameIcon("sound")} ${isEn ? "Hear example" : "Dengar contoh"}</button>
        <button class="pronunciation-record-button ${pronunciationState.recording ? "is-recording" : ""}" data-action="pronunciation-record" ${canRecord && !pronunciationState.starting ? "" : "disabled"} aria-label="${escapeHtml(recordLabel)}"><span class="pronunciation-record-dot"></span>${recordLabel}</button>
        <div class="pronunciation-timer" aria-live="polite">${pronunciationState.recording ? "REC " : ""}${timer}s</div>
        <button class="button-secondary pronunciation-replay-button" data-action="pronunciation-replay" ${pronunciationState.recording || !pronunciationState.recordingAvailable ? "disabled" : ""}>${gameIcon("play")} ${isEn ? "Replay me" : "Dengar suara saya"}</button>
      </div>
      ${feedback}
      ${error}
      ${resetMicrophone}
      ${fallback}
      <p class="pronunciation-privacy">${gameIcon("lock")} ${isEn ? "Your recording stays temporarily on this device and is deleted when you leave." : "Rakaman anda kekal sementara pada peranti ini dan dipadam apabila anda keluar."}</p>
      <div class="action-row pronunciation-actions"><button class="button-primary" data-action="pronunciation-next">${isEn ? "Next word" : "Perkataan seterusnya"} &#8594;</button></div>
    </section>`;
    return pageShell(isEn ? "Pronunciation Studio" : "Studio Sebutan", "", body, backButton("mainMenu"));
  }
  function renderLevelSelect() {
    const profile = activeProfile();
    const coopLevels = ["level6", "level7", "level8", "level9", "level10", "level11", "level12", "level14", "level15", "level16"];
    const filteredLevels = gameMode === "coop" ? GameData.levels.filter((level) => coopLevels.includes(level.id)) : GameData.levels;
    const pageSize = 4;
    const pageCount = Math.max(1, Math.ceil(filteredLevels.length / pageSize));
    levelSelectPage = Math.max(0, Math.min(pageCount - 1, levelSelectPage));
    const pageStart = levelSelectPage * pageSize;
    const visibleLevels = filteredLevels.slice(pageStart, pageStart + pageSize);
    const levelCards = visibleLevels.map((level) => {
      const isCompleted = profile.completedLevels.includes(level.id);
      return `<button class="level-card level-${level.number}" data-action="open-level" data-level-id="${level.id}"><span class="level-art"><span class="level-badge">${t("level")} ${level.number}</span><img src="${level.image}"></span><span class="level-copy"><span class="level-state ${isCompleted ? "good" : "warn"}">${isCompleted ? t("complete") : t("level")} ${level.number}</span>${isCompleted ? renderStarRow(((activeProfile() || {}).levelStars || {})[level.id] || 1, "level-card-stars") : ""}<h3>${escapeHtml(getL(level, "title"))}</h3>${renderLevelSkillBadge(level)}<p class="subtitle">${escapeHtml(getL(level, "description"))}</p></span></button>`;
    }).join("");
    const pager = pageCount > 1 ? `<div class="fit-page-controls level-select-page-controls"><button class="button-secondary" data-action="change-level-select-page" data-direction="-1" ${levelSelectPage === 0 ? "disabled" : ""}>&#8592; ${saveData.settings.language === "en" ? "Previous" : "Sebelum"}</button><span>${saveData.settings.language === "en" ? "Mission page" : "Halaman misi"} ${levelSelectPage + 1}/${pageCount}</span><button class="button-secondary" data-action="change-level-select-page" data-direction="1" ${levelSelectPage >= pageCount - 1 ? "disabled" : ""}>${saveData.settings.language === "en" ? "Next" : "Seterusnya"} &#8594;</button></div>` : "";
    return pageShell(t("solo"), "", `<section class="level-select-fit"><section class="level-grid">${levelCards}</section>${pager}</section>`, backButton("moreMenu"));
  }
  function renderLevelIntro() {
    const levelId = screenParams.levelId;
    const level = GameData.levels.find((item) => item.id === levelId) || GameData.levels[0];
    const isEn = saveData.settings.language === "en";
    const profile = activeProfile() || { name: "Explorer", totalMarks: 0 };
    const lang = saveData.settings.language || "ms";
    const location = (GameData.worldLocations || []).find((item) => item.levelId === level.id) || {};
    const chapter = (GameData.worldChapters || []).find((item) => item.id === location.chapterId) || (GameData.worldChapters || [])[0] || {};
    const skill = LEVEL_SKILLS[level.id] || { en: "Practise", ms: "Latih" };
    const returnScreen = screenParams.returnScreen === "worldMap" ? "worldMap" : "levelSelect";
    const landmarkTitle = isEn ? (location.title_en || getL(level, "shortTitle")) : (location.title_ms || getL(level, "shortTitle"));
    const instructionText = isEn
      ? "Mission " + level.number + ". " + getL(level, "purpose")
      : "Misi " + level.number + ". " + getL(level, "purpose");
    const storyJourney = ["level11", "level16"].includes(level.id) ? renderStoryJourney(level.id === "level11" ? "read" : "sequence") : "";
    const hasTimer = ["level1", "level2", "level6", "level10", "level11", "level12"].includes(level.id);
    const supportsCalmPractice = gameMode !== "coop" && ["level3", "level10"].includes(level.id);
    let timerToggle = "";

    if (hasTimer && gameMode !== "coop") {
      timerToggle = `
        <div class="challenge-toggle-row mission-brief-challenge">
          <button class="button-secondary challenge-btn ${challengeMode ? "challenge-active" : ""}" data-action="toggle-challenge-mode">
            ${gameIcon("star")} ${challengeMode ? (isEn ? "Challenge Mode: ON" : "Mod Cabaran: BUKA") : (isEn ? "Challenge Mode: OFF" : "Mod Cabaran: TUTUP")}
          </button>
          <p class="subtitle">${isEn ? "For confident players: 20-second timer and speed bonus marks." : "Untuk pemain mahir: masa 20 saat dan markah bonus kelajuan."}</p>
        </div>`;
    }

    const steps = MISSION_PREVIEW_STEPS[level.number] || MISSION_PREVIEW_STEPS[1];
    const shortInstruction = steps.map(step => isEn ? step[1] : step[2]).join(". ") + ".";
    const introTitle = level.number === 1 ? (isEn ? "Say hello to Jawi!" : "Jom kenali Jawi!") : landmarkTitle;
    return `<section class="screen world-screen story-intro" data-game-screen="levelIntro" data-mission-number="${level.number}">
      ${renderFloatingBackButton(screenParams.returnScreen || "mainMenu", isEn)}
      ${renderFloatingStatusHud(profile, lang, isEn, renderWorldVolumePopup(), "levelIntro")}
      <article class="story-intro-card">
        <div class="story-intro-art" style="--intro-art:url('${escapeHtml(new URL(chapter.art && chapter.art.background || "assets/village/chapter-letter-grove.webp", document.baseURI).href)}')">
          <span class="story-eyebrow">${isEn ? "Mission" : "Misi"} ${level.number} · ${escapeHtml(isEn ? chapter.title_en : chapter.title_ms)}</span>
          ${level.number === 1 ? '<div class="story-letter-toys" aria-hidden="true"><span class="jawi">ا</span><span class="jawi">ب</span><span class="jawi">چ</span></div>' : `<div class="story-mission-emblem" aria-hidden="true">${gameIcon(steps[0][0])}</div>`}
          <img src="${owlPoseAsset("thinking")}" alt=""><strong>${escapeHtml(isEn ? skill.en : skill.ms)}</strong>
        </div>
        <div class="story-intro-copy"><span class="story-eyebrow">${isEn ? "Ready, little explorer?" : "Sudah sedia, si kecil?"}</span><h1>${escapeHtml(introTitle)}</h1><p>${escapeHtml(shortInstruction)}</p>${renderMissionPreview(level, isEn)}
          <div class="story-intro-actions"><button class="story-button story-button--play" data-action="start-level" data-level-id="${level.id}">${gameIcon("play")} ${isEn ? "Let's start!" : "Jom mula!"}</button><button class="story-button story-button--quiet" data-action="speak-mission-brief" data-speak-text="${escapeHtml(instructionText)}">${gameIcon("sound")} ${isEn ? "Listen" : "Dengar Arahan"}</button></div>
          <details class="story-challenge"><summary>${isEn ? "How to play & options" : "Cara main & pilihan"}</summary><p>${escapeHtml(getL(level, "purpose"))}</p>${timerToggle}${supportsCalmPractice ? `<button class="story-button story-button--quiet" data-action="start-calm-practice" data-level-id="${level.id}">${gameIcon("star")} ${isEn ? "Calm Practice" : "Latihan Tenang"}</button>` : ""}</details>
        </div>
      </article>
    </section>`;
  }

  function workshopValue(data, key, max) {
    return String(data.get(key) || "").trim().slice(0, max);
  }

  function saveStoryWorkshop(form) {
    const data = new FormData(form);
    const isEn = saveData.settings.language === "en";
    const titleMs = workshopValue(data, "storyTitleMs", 80);
    const titleEn = workshopValue(data, "storyTitleEn", 80) || titleMs;
    const storyJawi = workshopValue(data, "storyJawi", 360);
    const storyRoman = workshopValue(data, "storyRoman", 240);
    const missionMs = workshopValue(data, "missionMs", 140);
    const missionEn = workshopValue(data, "missionEn", 140) || missionMs;
    const storyGroup = workshopValue(data, "storyGroup", 40) || (isEn ? "General" : "Umum");
    const storyTags = workshopValue(data, "storyTags", 120).split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 5);
    const questionMs = workshopValue(data, "questionMs", 140);
    const questionEn = workshopValue(data, "questionEn", 140) || questionMs;
    const words = Array.from({ length: 4 }, (_, index) => ({
      id: "custom-story-" + Date.now().toString(36) + "-word-" + index,
      jawi: workshopValue(data, "wordJawi" + index, 40),
      roman: workshopValue(data, "wordRoman" + index, 40),
      meaning: workshopValue(data, "wordMeaningEn" + index, 60),
      meaning_ms: workshopValue(data, "wordMeaningMs" + index, 60)
    }));
    if (!titleMs || !storyJawi || !storyRoman || !questionMs || words.some((word) => !word.jawi || !word.roman || !word.meaning || !word.meaning_ms)) {
      workshopFeedback = isEn ? "Please complete the title, story, question, and all four vocabulary cards." : "Lengkapkan tajuk, cerita, soalan dan keempat-empat kad kosa kata.";
      render();
      return;
    }
    const targetIndex = Math.max(0, Math.min(3, Number(data.get("targetIndex") || 0)));
    const story = {
      id: "custom-story-" + Date.now().toString(36),
      custom: true,
      title_en: titleEn,
      title_ms: titleMs,
      jawi: storyJawi,
      roman: storyRoman,
      theme: "custom",
      group: storyGroup,
      tags: storyTags,
      mission_en: missionEn,
      mission_ms: missionMs || missionEn,
      words,
      question: {
        text_en: questionEn,
        text_ms: questionMs,
        target: words[targetIndex].id,
        choices: words.map((word) => word.id)
      }
    };
    saveData.customStories = [...(saveData.customStories || []), story].slice(-12);
    persist();
    workshopFeedback = isEn ? "Story saved! Open Story Reader to play it." : "Cerita disimpan! Buka Pembaca Cerita untuk memainkannya.";
    workshopDraft = { targetIndex: "0" };
    workshopCreateStep = 0;
    workshopLibraryPage = 0;
    workshopPage = "library";
    render();
  }

  function exportStoryWorkshop() {
    const isEn = saveData.settings.language === "en";
    const stories = Array.isArray(saveData.customStories) ? saveData.customStories : [];
    if (!stories.length) {
      workshopFeedback = isEn ? "Create at least one story before exporting a pack." : "Cipta sekurang-kurangnya satu cerita sebelum mengeksport pek.";
      render();
      return;
    }
    const packId = "pack-" + Date.now().toString(36);
    const packGroups = [...new Set(stories.map((story) => story.group || "Umum"))];
    const packName = (isEn ? "Jawi Story Pack" : "Pek Cerita Jawi") + " " + new Date().toISOString().slice(0, 10);
    saveData.storyAssignments = [{
      id: "assignment-" + packId,
      packId,
      label: packName,
      group: packGroups.length === 1 ? packGroups[0] : (isEn ? "Mixed groups" : "Kumpulan campuran"),
      storyIds: stories.map((story) => story.id),
      assignedAt: new Date().toISOString(),
      source: "exported"
    }, ...(saveData.storyAssignments || [])].slice(0, 30);
    persist();
    const payload = {
      format: "genius-celik-jawi-story-pack",
      version: 2,
      packId,
      packName,
      exportedAt: new Date().toISOString(),
      stories
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "jawi-story-pack-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    workshopFeedback = isEn ? "Story pack exported. Send the JSON file to another device." : "Pek cerita dieksport. Hantar fail JSON kepada peranti lain.";
    render();
  }

  function importStoryWorkshopFile(file) {
    if (!file) return;
    const isEn = saveData.settings.language === "en";
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const imported = Array.isArray(parsed)
          ? parsed
          : (parsed && (Array.isArray(parsed.stories) ? parsed.stories : parsed.customStories));
        if (!Array.isArray(imported) || !imported.length) {
          throw new Error("empty-story-pack");
        }
        const packMeta = !Array.isArray(parsed) && parsed && typeof parsed === "object" ? parsed : {};
        const importedPackId = String(packMeta.packId || "imported-" + Date.now().toString(36)).slice(0, 64).replace(/[^a-zA-Z0-9_-]/g, "");
        const current = Array.isArray(saveData.customStories) ? saveData.customStories : [];
        const knownIds = new Set(current.map((story) => story.id));
        const candidates = imported.filter((story) => story && typeof story === "object" && story.id && !knownIds.has(String(story.id)));
        saveData = GameStorage.save({ ...saveData, customStories: [...current, ...candidates].slice(-12) });
        const importedIds = new Set(candidates.map((story) => String(story.id)));
        const added = saveData.customStories.filter((story) => importedIds.has(String(story.id))).length;
        if (added) {
          const importedGroups = [...new Set(candidates.map((story) => story.group || "Umum"))];
          const importedAssignment = { id: "assignment-" + importedPackId, packId: importedPackId, label: String(packMeta.packName || (isEn ? "Imported Jawi Story Pack" : "Pek Cerita Jawi Diimport")).slice(0, 80), group: importedGroups.length === 1 ? importedGroups[0] : (isEn ? "Mixed groups" : "Kumpulan campuran"), storyIds: candidates.map((story) => String(story.id)).slice(0, 12), assignedAt: new Date().toISOString(), source: "imported" };
          const assignments = Array.isArray(saveData.storyAssignments) ? saveData.storyAssignments.filter((assignment) => assignment.packId !== importedPackId) : [];
          saveData = GameStorage.save({ ...saveData, storyAssignments: [importedAssignment, ...assignments].slice(0, 30) });
        }
        workshopFeedback = added
          ? (isEn ? (added + " new stor" + (added === 1 ? "y" : "ies") + " imported to this device.") : (added + " cerita baharu diimport ke peranti ini."))
          : (isEn ? "No new stories were found in this pack." : "Tiada cerita baharu ditemui dalam pek ini.");
      } catch (error) {
        workshopFeedback = isEn ? "That file is not a valid Jawi story pack." : "Fail itu bukan pek cerita Jawi yang sah.";
      }
      render();
    };
    reader.onerror = () => {
      workshopFeedback = isEn ? "The story pack could not be read." : "Pek cerita tidak dapat dibaca.";
      render();
    };
    reader.readAsText(file);
  }
  function renderStoryWorkshop() {
    const isEn = saveData.settings.language === "en";
    const storyJourneyMarkup = renderStoryJourney("workshop");
const allCustomStories = Array.isArray(saveData.customStories) ? saveData.customStories : [];
    const groups = [...new Set(allCustomStories.map((story) => story.group || "Umum"))].sort((a, b) => a.localeCompare(b));
    if (workshopGroupFilter !== "all" && !groups.includes(workshopGroupFilter)) workshopGroupFilter = "all";
    const customStories = workshopGroupFilter === "all" ? allCustomStories : allCustomStories.filter((story) => (story.group || "Umum") === workshopGroupFilter);
    const storyCards = customStories.length
      ? customStories.map((story) => {
          const tags = Array.isArray(story.tags) ? story.tags.filter(Boolean) : [];
          const tagMarkup = tags.length ? '<div class="workshop-story-tags">' + tags.map((tag) => '<span class="workshop-tag">#' + escapeHtml(tag) + '</span>').join("") + '</div>' : '';
          return '<div class="workshop-story-card"><div><strong>' + escapeHtml(story.title_ms || story.title_en) + '</strong><small class="workshop-story-meta">' + escapeHtml(story.title_en || story.title_ms) + ' · ' + escapeHtml(story.group || "Umum") + ' · ' + story.words.length + ' ' + (isEn ? "words" : "perkataan") + '</small>' + tagMarkup + '</div><button class="button-secondary workshop-delete-button" data-action="delete-custom-story" data-story-id="' + escapeHtml(story.id) + '">' + (isEn ? "Delete" : "Padam") + '</button></div>';
        }).join("")
      : '<div class="workshop-empty">' + (allCustomStories.length ? (isEn ? "No stories match this group." : "Tiada cerita sepadan dengan kumpulan ini.") : (isEn ? "No custom stories yet. Create the first one below." : "Belum ada cerita tersuai. Cipta cerita pertama di bawah.")) + '</div>';
    const wordFields = Array.from({ length: 4 }, (_, index) => '<div class="workshop-word-card"><h4>' + (isEn ? "Word " : "Perkataan ") + (index + 1) + '</h4><label>Jawi<input name="wordJawi' + index + '" required maxlength="40" placeholder="contoh: بولا"></label><label>Roman<input name="wordRoman' + index + '" required maxlength="40" placeholder="bola"></label><label>' + (isEn ? "English meaning" : "Maksud Inggeris") + '<input name="wordMeaningEn' + index + '" required maxlength="60" placeholder="ball"></label><label>' + (isEn ? "Malay meaning" : "Maksud Melayu") + '<input name="wordMeaningMs' + index + '" required maxlength="60" placeholder="bola"></label></div>').join("");
    const targetOptions = [0, 1, 2, 3].map((index) => '<option value="' + index + '">' + (isEn ? "Word " : "Perkataan ") + (index + 1) + '</option>').join("");
const groupOptions = ['all', ...groups].map((group) => '<option value="' + escapeHtml(group) + '"' + (workshopGroupFilter === group ? ' selected' : '') + '>' + (group === 'all' ? (isEn ? 'All groups' : 'Semua kumpulan') : escapeHtml(group)) + '</option>').join('');
    const workshopProfiles = (saveData.profileOrder || []).map((profileId) => saveData.profiles[profileId]).filter(Boolean);
    const formatAssignmentDate = (value) => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? String(value || "") : date.toLocaleDateString(isEn ? "en-US" : "ms-MY", { day: "numeric", month: "short", year: "numeric" });
    };
    const analyticsRows = allCustomStories.map((story) => {
      const totals = workshopProfiles.reduce((sum, profile) => {
        const stats = profile.storyAnalytics && profile.storyAnalytics[story.id];
        if (!stats) return sum;
        sum.attempts += Number(stats.attempts || 0);
        sum.correct += Number(stats.correct || 0);
        if (Number(stats.completed || 0) > 0) sum.learners += 1;
        return sum;
      }, { attempts: 0, correct: 0, learners: 0 });
      const rate = totals.attempts ? Math.round((totals.correct / totals.attempts) * 100) : 0;
      return `<div class="workshop-analytics-row"><div><strong>${escapeHtml(story.title_ms || story.title_en)}</strong><small>${escapeHtml(story.group || "Umum")} · ${totals.learners}/${workshopProfiles.length} ${isEn ? "learners completed" : "pelajar selesai"}</small></div><span>${rate}%<small>${totals.attempts} ${isEn ? "answers" : "jawapan"}</small></span></div>`;
    }).join("");
    const workshopProfile = activeProfile();
    const assignmentHistory = (saveData.storyAssignments || []).slice(0, 5).map((assignment) => {
      const progress = getStoryAssignmentProgress(workshopProfile, assignment);
      const isActive = Boolean(workshopProfile && workshopProfile.activeStoryAssignmentId === assignment.id);
      const goalLabel = isActive ? (isEn ? "Active goal" : "Matlamat aktif") : (isEn ? "Set goal" : "Tetapkan matlamat");
      return `<div class="workshop-assignment-row"><div><strong>${escapeHtml(assignment.label)}</strong><small>${escapeHtml(assignment.group)} · ${progress.completed}/${progress.total} ${isEn ? "stories completed" : "cerita selesai"} · ${formatAssignmentDate(assignment.assignedAt)}</small></div><div class="workshop-assignment-actions"><span>${assignment.source === "imported" ? (isEn ? "Received" : "Diterima") : (isEn ? "Sent" : "Dihantar")}</span><button class="button-secondary" data-action="set-story-assignment" data-assignment-id="${escapeHtml(assignment.id)}">${goalLabel}</button></div></div>`;
    }).join("");
    const teacherAnalytics = `<section class="workshop-analytics-card"><div class="parent-card-heading"><div><h3>${isEn ? "Teacher snapshot" : "Ringkasan guru"}</h3><p>${isEn ? "Local results from custom stories on this device." : "Keputusan setempat daripada cerita tersuai pada peranti ini."}</p></div><span class="parent-card-pill">${workshopProfiles.length} ${isEn ? "learners" : "pelajar"}</span></div><div class="workshop-analytics-metrics"><span><strong>${allCustomStories.length}</strong><small>${isEn ? "stories" : "cerita"}</small></span><span><strong>${(saveData.storyAssignments || []).length}</strong><small>${isEn ? "pack records" : "rekod pek"}</small></span><span><strong>${workshopProfiles.length}</strong><small>${isEn ? "profiles" : "profil"}</small></span></div><div class="workshop-analytics-list">${analyticsRows || `<span class="parent-empty-state">${isEn ? "Play a custom story to see results here." : "Mainkan cerita tersuai untuk melihat keputusan di sini."}</span>`}</div><h4 class="workshop-history-title">${isEn ? "Pack history" : "Sejarah pek"}</h4><div class="workshop-assignment-list">${assignmentHistory || `<span class="parent-empty-state">${isEn ? "Export or import a pack to start the history." : "Eksport atau import pek untuk memulakan sejarah."}</span>`}</div></section>`;
    const groupFilter = '<div class="workshop-group-filter"><label>' + (isEn ? 'Filter group' : 'Tapis kumpulan') + '<select data-action="filter-workshop-group">' + groupOptions + '</select></label><small>' + customStories.length + '/' + allCustomStories.length + ' ' + (isEn ? 'shown' : 'dipaparkan') + '</small></div>';
    const transferTools = '<div class="workshop-transfer-tools"><div><strong>' + (isEn ? "Share story packs" : "Kongsi pek cerita") + '</strong><small>' + (isEn ? "Export a JSON file, then import it on another offline device." : "Eksport fail JSON, kemudian import pada peranti luar talian yang lain.") + '</small></div><div class="workshop-transfer-actions"><button class="button-secondary" type="button" data-action="export-custom-stories">&#128228; ' + (isEn ? "Export" : "Eksport") + '</button><button class="button-secondary" type="button" data-action="import-custom-stories">&#128194; ' + (isEn ? "Import" : "Import") + '</button><input id="storyWorkshopImport" type="file" accept=".json,application/json" hidden></div></div>';
    const body = storyJourneyMarkup + '<section class="story-workshop-panel bounce-in"><div class="story-workshop-hero"><span class="story-workshop-icon">&#128221;</span><div><p class="eyebrow">' + (isEn ? "Local authoring tool" : "Alat cipta tempatan") + '</p><h2>' + (isEn ? "Story Workshop" : "Bengkel Cerita") + '</h2><p class="subtitle">' + (isEn ? "Create a short Jawi mission for your learner. It stays on this device." : "Cipta misi Jawi ringkas untuk pelajar. Ia kekal pada peranti ini.") + '</p></div></div><div class="workshop-saved-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Saved stories" : "Cerita disimpan") + '</h3><p>' + (isEn ? "Up to 12 custom stories can join the Story Reader." : "Sehingga 12 cerita tersuai boleh menyertai Pembaca Cerita.") + '</p></div><span class="parent-card-pill">' + allCustomStories.length + '/12</span></div>' + groupFilter + storyCards + transferTools + '</div>' + teacherAnalytics + '<form id="storyWorkshopForm" class="story-workshop-form"><h3>' + (isEn ? "Create a new mission" : "Cipta misi baharu") + '</h3><div class="workshop-form-grid"><label>' + (isEn ? "Malay title" : "Tajuk Melayu") + '<input name="storyTitleMs" required maxlength="80" placeholder="Misi di taman"></label><label>' + (isEn ? "English title" : "Tajuk Inggeris") + '<input name="storyTitleEn" maxlength="80" placeholder="Mission in the garden"></label><label>Class / group<input name="storyGroup" maxlength="40" placeholder="Year 4 / Umum"></label><label>Tags<input name="storyTags" maxlength="120" placeholder="family, revision"></label><label>' + (isEn ? "Story in Jawi" : "Cerita dalam Jawi") + '<textarea name="storyJawi" required maxlength="360" placeholder="اَ..."></textarea></label><label>' + (isEn ? "Roman reading" : "Bacaan Rumi") + '<textarea name="storyRoman" required maxlength="240" placeholder="Ali baca buku."></textarea></label><label>' + (isEn ? "Mission prompt (Malay)" : "Arahan misi (Melayu)") + '<input name="missionMs" maxlength="140" placeholder="Cari perkataan haiwan."></label><label>' + (isEn ? "Mission prompt (English)" : "Arahan misi (Inggeris)") + '<input name="missionEn" maxlength="140" placeholder="Find the animal word."></label><label>' + (isEn ? "Question (Malay)" : "Soalan (Melayu)") + '<input name="questionMs" required maxlength="140" placeholder="Perkataan manakah haiwan?"></label><label>' + (isEn ? "Question (English)" : "Soalan (Inggeris)") + '<input name="questionEn" maxlength="140" placeholder="Which word is an animal?"></label><label>' + (isEn ? "Correct answer" : "Jawapan betul") + '<select name="targetIndex">' + targetOptions + '</select></label></div><div class="workshop-word-grid">' + wordFields + '</div><p class="workshop-helper">' + (isEn ? "Each story uses four vocabulary choices. Keep the Jawi and meaning paired." : "Setiap cerita menggunakan empat pilihan kosa kata. Pastikan Jawi dan maksud dipadankan.") + '</p><button class="button-primary" type="submit">&#128221; ' + (isEn ? "Save story" : "Simpan cerita") + '</button></form><div class="feedback">' + escapeHtml(workshopFeedback || (isEn ? "Build a story that belongs in your Jawi village." : "Bina cerita yang sesuai dengan kampung Jawi anda.")) + '</div></section>';
    return pageShell(isEn ? "Story Workshop" : "Bengkel Cerita", "", body, backButton("mainMenu"));
  }
  function renderSettings() {
    const isEn = saveData.settings.language === "en";
    const voicePack = GameData.wordVoicePack || { recordedCount: 0, totalCount: (GameData.words || []).length };
    const voiceRecorded = Math.max(0, Number(voicePack.recordedCount || 0));
    const voiceTotal = Math.max(voiceRecorded, Number(voicePack.totalCount || 0));
    const voicePercent = voiceTotal ? Math.round((voiceRecorded / voiceTotal) * 100) : 0;
    const voiceFallbackCopy = isEn ? "All Malay speech uses a recorded Malaysian voice. The device voice is only a backup." : "Semua sebutan Bahasa Melayu menggunakan suara rakaman loghat Malaysia. Suara peranti hanya digunakan sebagai sandaran.";

    const body = `
      <div class="settings-container bounce-in">
        <div class="settings-card">
          <div class="settings-icon-box">${gameIcon("sound")}</div>
          <div class="settings-info">
            <h3>${t("sound")}</h3>
            <p class="subtitle">${saveData.settings.language === "en" ? "Voice and sound effects." : "Kesan bunyi dan suara."}</p>
          </div>
          <div class="settings-actions"><button class="settings-toggle-btn ${saveData.settings.soundOn ? "active" : ""}" data-action="toggle-sound">
            ${saveData.settings.soundOn ? "ON" : "OFF"}
          </button><button class="button-secondary settings-test-button" data-action="test-voice">${gameIcon("sound")} ${saveData.settings.language === "en" ? "Test voice" : "Uji suara"}</button></div>
        </div>
        <div class="settings-card">
          <div class="settings-icon-box">${gameIcon("music")}</div>
          <div class="settings-info">
            <h3>${t("music")}</h3>
            <p class="subtitle">${saveData.settings.language === "en" ? "Background music." : "Muzik latar belakang."}</p>
          </div>
          <button class="settings-toggle-btn ${saveData.settings.musicOn ? "active" : ""}" data-action="toggle-music">
            ${saveData.settings.musicOn ? "ON" : "OFF"}
          </button>
        </div>

        <div class="settings-card">
          <div class="settings-icon-box">${gameIcon("language")}</div>
          <div class="settings-info">
            <h3>${t("language")}</h3>
            <p class="subtitle">${saveData.settings.language === "en" ? "Select your language." : "Pilih bahasa anda."}</p>
          </div>
          <button class="settings-toggle-btn lang-btn" data-action="toggle-language">
            ${saveData.settings.language === "en" ? "English" : "B. Melayu"}
          </button>
        </div>
        <div class="settings-card accessibility-settings-card">
          <div class="settings-icon-box">Aa</div>
          <div class="settings-info"><h3>${saveData.settings.language === "en" ? "Large text" : "Teks besar"}</h3><p class="subtitle">${saveData.settings.language === "en" ? "Make words and controls easier to read." : "Besarkan perkataan dan kawalan."}</p></div>
          <button class="settings-toggle-btn ${saveData.settings.largeText ? "active" : ""}" data-action="toggle-large-text" aria-pressed="${saveData.settings.largeText}">${saveData.settings.largeText ? "ON" : "OFF"}</button>
        </div>
        <div class="settings-card accessibility-settings-card">
          <div class="settings-icon-box">◌</div>
          <div class="settings-info"><h3>${saveData.settings.language === "en" ? "Calm motion" : "Gerakan tenang"}</h3><p class="subtitle">${saveData.settings.language === "en" ? "Reduce animations and movement." : "Kurangkan animasi dan pergerakan."}</p></div>
          <button class="settings-toggle-btn ${saveData.settings.reducedMotion ? "active" : ""}" data-action="toggle-reduced-motion" aria-pressed="${saveData.settings.reducedMotion}">${saveData.settings.reducedMotion ? "ON" : "OFF"}</button>
        </div>
        <div class="settings-card accessibility-settings-card">
          <div class="settings-icon-box">◐</div>
          <div class="settings-info"><h3>${saveData.settings.language === "en" ? "High contrast" : "Kontras tinggi"}</h3><p class="subtitle">${saveData.settings.language === "en" ? "Strengthen borders and text contrast." : "Kuatkan kontras sempadan dan teks."}</p></div>
          <button class="settings-toggle-btn ${saveData.settings.highContrast ? "active" : ""}" data-action="toggle-high-contrast" aria-pressed="${saveData.settings.highContrast}">${saveData.settings.highContrast ? "ON" : "OFF"}</button>
        </div>
        <div class="settings-card accessibility-settings-card">
          <div class="settings-icon-box">${gameIcon("device")}</div>
          <div class="settings-info"><h3>${saveData.settings.language === "en" ? "Vibration" : "Getaran"}</h3><p class="subtitle">${saveData.settings.language === "en" ? "A gentle buzz when you tap and answer." : "Getaran lembut semasa mengetik dan menjawab."}</p></div>
          <button class="settings-toggle-btn ${saveData.settings.haptics !== false ? "active" : ""}" data-action="toggle-haptics" aria-pressed="${saveData.settings.haptics !== false}">${saveData.settings.haptics !== false ? "ON" : "OFF"}</button>
          <button class="settings-toggle-btn settings-tour-btn" data-action="replay-tour">${gameIcon("compass")} ${saveData.settings.language === "en" ? "Tour" : "Lawatan"}</button>
        </div>
        <div class="settings-card voice-readiness-card">
          <div class="settings-icon-box">${gameIcon("music")}</div>
          <div class="settings-info voice-readiness-info"><h3>${isEn ? "Voice pack" : "Pek suara"}</h3><p class="subtitle">${voiceRecorded}/${voiceTotal} ${isEn ? "recorded words" : "perkataan dirakam"}</p><div class="voice-pack-progress"><span style="width:${voicePercent}%"></span></div><small>${voiceFallbackCopy}</small></div>
          <button class="button-secondary settings-test-button" data-action="test-voice">${gameIcon("sound")} ${isEn ? "Test" : "Uji"}</button>
        </div>
      </div>
    `;
    return pageShell(t("settings"), "", body, backButton(screenParams.returnScreen || "moreMenu"));
  }

  function renderComplete() {
    const levelId = screenParams.levelId;
    const level = GameData.levels.find((item) => item.id === levelId) || GameData.levels[0];
    const p1 = saveData.profiles[p1ProfileId];
    const p2 = (gameMode === "coop" && p2ProfileId) ? saveData.profiles[p2ProfileId] : null;
    const isEn = saveData.settings.language === "en";
    const isPractice = Boolean(screenParams.practice);
    const shouldAnimateRewards = !screenParams.rewardAnimationPlayed;
    const p1MissionMarks = Math.max(0, Number(screenParams.p1Marks || 0));
    const p2MissionMarks = Math.max(0, Number(screenParams.p2Marks || 0));
    const initialP1Marks = shouldAnimateRewards ? 0 : p1MissionMarks;
    const initialP2Marks = shouldAnimateRewards ? 0 : p2MissionMarks;
    const allAdventureComplete = GameData.levels.every((item) => (p1.completedLevels || []).includes(item.id));
    const chapter = (GameData.worldChapters || []).find((item) => (item.levelIds || []).includes(levelId));
    const chapterComplete = Boolean(screenParams.chapterComplete && chapter && !isPractice);
    let titleText = isPractice
      ? (isEn ? "Practice complete!" : "Latihan selesai!")
      : gameMode === "coop"
        ? (isEn ? "Great teamwork!" : "Kerjasama hebat!")
        : (isEn ? "Mission complete!" : "Misi selesai!");
    if (allAdventureComplete) titleText = gameMode === "coop" ? (isEn ? "Adventure completed!" : "Pengembaraan selesai!") : (isEn ? "Jawi Champion!" : "Wira Jawi!");

    let scoreDisplay = "";
    if (isPractice) {
      scoreDisplay = `<section class="reward-practice-card"><span aria-hidden="true">&#127793;</span><div><strong>${isEn ? "Calm practice complete" : "Latihan tenang selesai"}</strong><small>${isEn ? "No marks were added. You can practise again any time." : "Tiada markah ditambah. Anda boleh berlatih lagi pada bila-bila masa."}</small></div></section>`;
    } else if (gameMode === "coop" && p2) {
      scoreDisplay = `
        <section class="reward-coop-results" aria-label="${isEn ? "Team marks" : "Markah pasukan"}">
          <article class="reward-player-card is-player-one"><span class="reward-player-avatar">${escapeHtml(p1.name.charAt(0).toUpperCase())}</span><span>${escapeHtml(p1.name)}</span><strong><b data-reward-count="${p1MissionMarks}">${initialP1Marks}</b> ${t("marks")}</strong></article>
          <span class="reward-team-knot" aria-hidden="true">&amp;</span>
          <article class="reward-player-card is-player-two"><span class="reward-player-avatar">${escapeHtml(p2.name.charAt(0).toUpperCase())}</span><span>${escapeHtml(p2.name)}</span><strong><b data-reward-count="${p2MissionMarks}">${initialP2Marks}</b> ${t("marks")}</strong></article>
        </section>`;
    } else {
      scoreDisplay = `
        <section class="reward-marks-card" aria-label="${isEn ? "Mission marks earned" : "Markah misi diperoleh"}">
          <span class="reward-marks-star" aria-hidden="true">${gameIcon("star")}</span>
          <div><strong>+<b data-reward-count="${p1MissionMarks}">${initialP1Marks}</b></strong><span>${isEn ? "mission marks" : "markah misi"}</span><small>${isEn ? "Profile total" : "Jumlah profil"}: ${Number(p1.totalMarks || 0)} ${t("marks")}</small></div>
        </section>`;
    }

    const p1Stars = Number(screenParams.p1Stars || 0);
    const p2Stars = Number(screenParams.p2Stars || 0);
    let starHint = "";
    if (p1Stars && p1Stars < 3) starHint = isEn ? "You kept trying. Your Jawi is growing!" : "Anda terus mencuba. Jawi anda semakin baik!";
    else if (screenParams.p1StarsImproved) starHint = isEn ? "New best star rating!" : "Rekod bintang baharu!";
    const starDisplay = isPractice || !p1Stars ? "" : gameMode === "coop" && p2
      ? `<span class="reward-stars is-coop"><span>${escapeHtml(p1.name.charAt(0).toUpperCase())} ${renderStarRow(p1Stars)}</span><span>${escapeHtml(p2.name.charAt(0).toUpperCase())} ${renderStarRow(p2Stars)}</span></span>`
      : `<span class="reward-stars">${renderStarRow(p1Stars, "is-large")}</span>`;

    const newStickerWords = isPractice ? [] : sessionStickers.map((id) => GameData.words.find((word) => word.id === id)).filter(Boolean);
    const stickerDisplay = newStickerWords.length ? `
      <button class="reward-sticker-ribbon" data-action="go" data-screen="stickerBook"><span aria-hidden="true">${newStickerWords.slice(0, 5).map((word) => escapeHtml(word.icon || "")).join(" ")}</span><strong>${isEn ? `${newStickerWords.length} new sticker${newStickerWords.length > 1 ? "s" : ""}!` : `${newStickerWords.length} pelekat baharu!`}</strong></button>` : "";

    {
      const body = `<section class="complete-panel fit-complete-panel reward-reveal story-reward">
        <canvas id="confettiCanvas" class="reward-confetti" aria-hidden="true"></canvas>
        <div class="story-reward-welcome"><img class="story-reward-owl" src="${owlPoseAsset("celebrate")}" data-reward-owl alt=""><div><span class="story-eyebrow">${isEn ? "Look what you can do!" : "Lihat, anda berjaya!"}</span><h1>${escapeHtml(titleText)}</h1>${starDisplay}</div></div>
        <div class="story-reward-learning"><span>${gameIcon("sound")}</span><div><h2>${escapeHtml(getL(level, "stageName"))}</h2><p>${escapeHtml(isPractice ? (isEn ? "You practised at your own pace. Well done!" : "Anda berlatih mengikut rentak sendiri. Syabas!") : (isEn ? "You explored, learned, and kept trying. Well done!" : "Anda meneroka, belajar dan terus mencuba. Syabas!"))}</p></div></div>
        <div class="story-reward-keepsakes">
          <div class="story-reward-score">${isPractice ? scoreDisplay : gameMode === "coop" ? scoreDisplay : `<span>${gameIcon("star")}</span><strong>+<b data-reward-count="${p1MissionMarks}">${initialP1Marks}</b></strong><span>${isEn ? "mission marks" : "markah misi"}</span>`}</div>
          ${isPractice ? "" : `<button class="story-reward-stamp" data-action="go" data-screen="myBook" data-reward-stamp>${gameIcon("passport")}<span><strong>${isEn ? "A stamp in your book" : "Setem dalam buku anda"}</strong><small>${isEn ? "Open My Book" : "Buka Buku Saya"}</small></span>${gameIcon("forward")}</button>`}
        </div>
        ${chapterComplete ? `<div class="story-chapter-celebration">${gameIcon("gift")}<span>${isEn ? "Chapter complete! A keepsake for your collection." : "Bab selesai! Cenderamata untuk koleksi anda."}</span></div>` : ""}
        ${stickerDisplay}
        <p class="story-reward-next">${escapeHtml(isPractice ? (isEn ? "A little practice is a lovely start." : "Sedikit latihan, permulaan yang baik.") : starHint || (isEn ? "A little learning. A big smile." : "Belajar sedikit, senyum lebar."))}</p>
        <div class="reward-actions story-reward-actions">${allAdventureComplete ? `<button class="story-button story-button--play" data-action="open-world-map">${gameIcon("map")} ${isEn ? "My Village" : "Kampung Saya"}</button>` : `<button class="story-button story-button--play" data-action="continue-learning">${gameIcon("forward")} ${isEn ? "Continue" : "Teruskan"}</button>`}<button class="story-button story-button--quiet" data-action="start-level" data-level-id="${escapeHtml(levelId)}">${gameIcon("play")} ${isEn ? "Play again" : "Main lagi"}</button><button class="story-button story-button--quiet" data-action="go" data-screen="mainMenu">${gameIcon("home")} ${isEn ? "Rest · Home" : "Rehat · Utama"}</button></div>
      </section>`;
      return pageShell(t("complete"), "", body);
    }

  }

  // --- Game State Helpers ---

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function getLetterMastery(profileId, letter) {
    const profile = profileId ? saveData.profiles[profileId] : null;
    if (!profile || !letter) return null;
    if (!profile.letterMastery) profile.letterMastery = {};

    const defaults = {
      attempts: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      confidence: 50,
      lastSeenAt: null,
      nextReviewAt: null
    };
    profile.letterMastery[letter.letter] = {
      ...defaults,
      ...(profile.letterMastery[letter.letter] || {})
    };
    return profile.letterMastery[letter.letter];
  }

  function chooseAdaptiveLetter(profileId) {
    const letters = GameData.quizLetters;
    if (gameMode === "coop" || !profileId) return randomItem(letters);
    if (detectiveFocus && !detectiveFocus.used) {
      const focused = letters.find((letter) => letter.letter === detectiveFocus.letter);
      if (focused) return focused;
    }

    const unseen = letters.filter((letter) => {
      const mastery = getLetterMastery(profileId, letter);
      return mastery && mastery.attempts === 0;
    });
    if (unseen.length && Math.random() < 0.7) {
      return randomItem(unseen);
    }

    const now = Date.now();
    const due = letters.filter((letter) => {
      const mastery = getLetterMastery(profileId, letter);
      return mastery && mastery.nextReviewAt && Date.parse(mastery.nextReviewAt) <= now;
    });
    if (due.length) return randomItem(due);

    const weakest = [...letters].sort((a, b) => {
      const aMastery = getLetterMastery(profileId, a);
      const bMastery = getLetterMastery(profileId, b);
      return Number(aMastery.confidence || 0) - Number(bMastery.confidence || 0);
    }).slice(0, Math.min(6, letters.length));
    return randomItem(weakest);
  }

  function recordLetterAnswer(profileId, letterValue, isCorrect) {
    if (!profileId || !letterValue) return;
    const letter = GameData.jawiLetters.find((item) => item.letter === letterValue);
    const mastery = getLetterMastery(profileId, letter);
    if (!mastery) return;

    const now = Date.now();
    mastery.attempts += 1;
    if (isCorrect) {
      mastery.correct += 1;
      mastery.streak += 1;
      mastery.confidence = Math.min(100, Number(mastery.confidence || 50) + 8);
      const reviewDays = Math.min(7, Math.pow(2, Math.max(0, mastery.streak - 1)));
      mastery.nextReviewAt = new Date(now + reviewDays * 24 * 60 * 60 * 1000).toISOString();
      mastery.needsPractice = false;
    } else {
      mastery.wrong += 1;
      mastery.streak = 0;
      mastery.confidence = Math.max(0, Number(mastery.confidence || 50) - 15);
      mastery.nextReviewAt = new Date(now).toISOString();
      mastery.needsPractice = true;
    }
    mastery.lastSeenAt = new Date(now).toISOString();
    mastery.lastPractisedAt = mastery.lastSeenAt;
    persist();
  }

  function getDetectiveTargets(profile) {
    if (!profile) return [];
    return GameData.jawiLetters.map((letter) => ({ letter, mastery: (profile.letterMastery || {})[letter.letter] || {} }))
      .filter(({ mastery }) => Number(mastery.attempts || 0) > 0 && (mastery.needsPractice === true || Number(mastery.confidence || 50) < 50))
      .sort((a, b) => Number(b.mastery.wrong || 0) - Number(a.mastery.wrong || 0) || Number(a.mastery.confidence || 50) - Number(b.mastery.confidence || 50))
      .slice(0, 3);
  }

  function startDetectivePractice(letterValue) {
    const letter = GameData.jawiLetters.find((item) => item.letter === letterValue);
    if (!letter) return;
    detectiveFocus = { letter: letter.letter, used: false };
    gameMode = "solo";
    openLevel("level2");
  }

  function resolveDetectiveClue(profileId, letterValue) {
    const profile = saveData.profiles[profileId];
    const letter = GameData.jawiLetters.find((item) => item.letter === letterValue);
    const mastery = getLetterMastery(profileId, letter);
    if (!profile || !mastery) return;
    mastery.needsPractice = false;
    profile.detectiveBook = profile.detectiveBook || { solvedLetters: [], lastOpenedAt: null };
    profile.detectiveBook.solvedLetters = [letterValue, ...(profile.detectiveBook.solvedLetters || []).filter((value) => value !== letterValue)].slice(0, 36);
    persist();
  }

  function getStoryWordMastery(profileId, wordId) {
    const profile = profileId ? saveData.profiles[profileId] : null;
    if (!profile || !wordId) return null;
    if (!profile.storyWordMastery) profile.storyWordMastery = {};
    const defaults = {
      attempts: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      confidence: 50,
      lastSeenAt: null,
      nextReviewAt: null
    };
    profile.storyWordMastery[wordId] = {
      ...defaults,
      ...(profile.storyWordMastery[wordId] || {})
    };
    return profile.storyWordMastery[wordId];
  }

  function recordStoryWordAnswer(profileId, wordId, isCorrect) {
    const mastery = getStoryWordMastery(profileId, wordId);
    if (!mastery) return;
    const now = Date.now();
    mastery.attempts += 1;
    if (isCorrect) {
      mastery.correct += 1;
      mastery.streak += 1;
      mastery.confidence = Math.min(100, Number(mastery.confidence || 50) + 8);
      const reviewDays = Math.min(7, Math.pow(2, Math.max(0, mastery.streak - 1)));
      mastery.nextReviewAt = new Date(now + reviewDays * 24 * 60 * 60 * 1000).toISOString();
      mastery.needsPractice = false;
    } else {
      mastery.wrong += 1;
      mastery.streak = 0;
      mastery.confidence = Math.max(0, Number(mastery.confidence || 50) - 15);
      mastery.nextReviewAt = new Date(now).toISOString();
    }
    mastery.lastSeenAt = new Date(now).toISOString();
    persist();
  }

  function recordStoryAnalytics(profileId, story, isCorrect) {
    if (!profileId || !story || !story.custom) return;
    const profile = saveData.profiles[profileId];
    if (!profile) return;
    if (!profile.storyAnalytics) profile.storyAnalytics = {};
    const stats = profile.storyAnalytics[story.id] || { attempts: 0, correct: 0, wrong: 0, completed: 0, lastPlayedAt: null, lastResult: null };
    stats.attempts = Number(stats.attempts || 0) + 1;
    if (isCorrect) {
      stats.correct = Number(stats.correct || 0) + 1;
      stats.completed = Number(stats.completed || 0) + 1;
      stats.lastResult = "correct";
    } else {
      stats.wrong = Number(stats.wrong || 0) + 1;
      stats.lastResult = "wrong";
    }
    stats.lastPlayedAt = new Date().toISOString();
    profile.storyAnalytics[story.id] = stats;
    persist();
  }

  function storyWordNeedsReview(profileId, wordId) {
    const mastery = getStoryWordMastery(profileId, wordId);
    if (!mastery || Number(mastery.attempts || 0) === 0) return false;
    return Number(mastery.confidence || 0) < 50 || Number(mastery.wrong || 0) > Number(mastery.correct || 0);
  }
  function makeLetterQuestion(profileId) {
    const answer = chooseAdaptiveLetter(profileId || p1ProfileId);
    const distractors = shuffle(GameData.quizLetters.filter(l => l.letter !== answer.letter));
    if (gameMode === "coop") {
      const p1Options = shuffle([{ ...answer, player: "p1" }, { ...distractors[0], player: "p1" }]);
      const p2Options = shuffle([{ ...answer, player: "p2" }, { ...distractors[1], player: "p2" }]);
      return { answer, options: [...p1Options, ...p2Options] };
    }
    const options = shuffle([answer, ...distractors.slice(0, 3)]).map(opt => ({ ...opt, player: null }));
    return { answer, options };
  }

  function ensureLevel1() {
    if (!levelState.level1) {
      if (gameMode === "coop") {
        levelState.level1 = { p1: { index: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, marks: 0, streak: 0, maxStreak: 0 }, p2: { index: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, marks: 0, streak: 0, maxStreak: 0 } };
      } else {
        levelState.level1 = { index: 0, marks: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, streak: 0, maxStreak: 0 };
      }
    }
    return levelState.level1;
  }
  function ensureListenState() {
    if (!levelState.level2) {
      if (gameMode === "coop") {
        levelState.level2 = { p1: { index: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, marks: 0, streak: 0, maxStreak: 0 }, p2: { index: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, marks: 0, streak: 0, maxStreak: 0 } };
      } else {
        levelState.level2 = { index: 0, marks: 0, question: makeLetterQuestion(), answered: false, lastWrong: null, streak: 0, maxStreak: 0 };
      }
    }
    return levelState.level2;
  }
  function ensureTraceState() {
    if (!levelState.level3) {
      levelState.level3 = {
        letterIndex: 0,
        completedLetters: [],
        marks: 0,
        drawing: false,
        points: 0,
        lastPoint: null,
        strokeLength: 0,
        accuracy: 0
      };
      feedbackText = saveData.settings.language === "en" ? "Trace the big letter." : "Surih huruf besar Jawi.";
    }
    if (!levelState.level3.completedLetters) levelState.level3.completedLetters = [];
    return levelState.level3;
  }
  const PUZZLE_LETTERS = ["Ba", "Ta", "Tha", "Nun", "Ya"];

  function ensurePuzzleState() {
    if (!levelState.level4) {
      const getTarget = (idx) => {
        const name = PUZZLE_LETTERS[idx] || "Ba";
        return GameData.jawiLetters.find(l => l.name === name) || GameData.jawiLetters[1];
      };
      if (gameMode === "coop") {
        levelState.level4 = { index: 0, target: getTarget(0), p1Pieces: shuffle(["head", "body", "dot"]), p1Placed: {}, p1Selected: null, p2Pieces: shuffle(["head", "body", "dot"]), p2Placed: {}, p2Selected: null, p1Marks: 0, p2Marks: 0, waiting: false };
      } else {
        levelState.level4 = { index: 0, target: getTarget(0), pieces: shuffle(["head", "body", "dot"]), placed: {}, selected: null, marks: 0, waiting: false };
      }
      feedbackText = gameText("Assemble the Jawi letter.", "Cantumkan huruf Jawi.");
    }
    return levelState.level4;
  }
  function ensureHiddenState() {
    if (!levelState.level5) {
      if (gameMode === "coop") {
        levelState.level5 = { targets: [0, 1, 2, 4], index: 0, p1Marks: 0, p2Marks: 0, p1Found: [], p2Found: [] };
      } else {
        levelState.level5 = { targets: [0, 1, 2, 4], index: 0, marks: 0, foundIds: [] };
      }
      feedbackText = gameText("Find the hidden Jawi letter.", "Cari huruf Jawi yang tersembunyi.");
    }
    return levelState.level5;
  }
  function ensureBalloonState() {
    if (!levelState.level6) {
      if (gameMode === "coop") {
        levelState.level6 = { index: 0, p1Marks: 0, p2Marks: 0, question: makeLetterQuestion(), p1Popped: false, p2Popped: false, waiting: false, p1Streak: 0, p1MaxStreak: 0, p2Streak: 0, p2MaxStreak: 0 };
      } else {
        levelState.level6 = { index: 0, marks: 0, question: makeLetterQuestion(), popped: [], waiting: false, streak: 0, maxStreak: 0 };
      }
    }
    return levelState.level6;
  }
  function ensureMemoryState() {
    if (!levelState.level7) {
      const pairs = GameData.basicLetters.slice(0, 4);
      if (gameMode === "coop") {
        const coopPairs = pairs.slice(0, 3);
        const makeCards = (prefix) => shuffle(coopPairs.flatMap((item, index) => [
          { id: `${prefix}-l-${index}`, pairId: item.name, type: "letter", value: item.letter, flipped: false, matched: false },
          { id: `${prefix}-n-${index}`, pairId: item.name, type: "name", value: item.name, flipped: false, matched: false }
        ]));
        levelState.level7 = { p1Cards: makeCards("p1"), p2Cards: makeCards("p2"), p1Open: [], p2Open: [], p1Matches: 0, p2Matches: 0, p1Waiting: false, p2Waiting: false, pairCount: coopPairs.length, p1Marks: 0, p2Marks: 0 };
      } else {
        const cards = shuffle(pairs.flatMap((item, index) => [
          { id: `l-${index}`, pairId: item.name, type: "letter", value: item.letter, flipped: false, matched: false },
          { id: `n-${index}`, pairId: item.name, type: "name", value: item.name, flipped: false, matched: false }
        ]));
        levelState.level7 = { cards, open: [], matches: 0, pairCount: pairs.length, marks: 0 };
      }
    }
    return levelState.level7;
  }
  function setupOrderChunk(state) {
    const startIndex = state.chunkIndex * 5;
    const endIndex = Math.min(startIndex + 5, GameData.jawiLetters.length);
    const chunkLetters = GameData.jawiLetters.slice(startIndex, endIndex).map(l => l.letter);
    
    state.target = chunkLetters;
    state.waiting = false;
    if (gameMode === "coop") {
      state.p1Bank = shuffle([...chunkLetters]);
      state.p2Bank = shuffle([...chunkLetters]);
      state.p1Placed = Array(chunkLetters.length).fill(null);
      state.p2Placed = Array(chunkLetters.length).fill(null);
      state.p1Selected = null;
      state.p2Selected = null;
      state.p1ChunkCorrect = false;
      state.p2ChunkCorrect = false;
    } else {
      state.bank = shuffle([...chunkLetters]);
      state.placed = Array(chunkLetters.length).fill(null);
      state.selected = null;
    }
  }

  function ensureOrderState() {
    if (!levelState.level8) {
      levelState.level8 = {
        chunkIndex: 0,
        waiting: false,
        p1Marks: 0,
        p2Marks: 0,
        marks: 0
      };
      setupOrderChunk(levelState.level8);
    }
    return levelState.level8;
  }
  function setupBuildWord(state) {
    const target = GameData.words[state.wordIndex];
    const letters = Array.from(target.jawi);
    const distractors = GameData.basicLetters
      .map(l => l.letter)
      .filter(l => !letters.includes(l))
      .slice(0, 2);
    
    state.target = target;
    state.answer = letters;
    state.waiting = false;
    
    if (gameMode === "coop") {
      state.p1Bank = shuffle([...letters, ...distractors]);
      state.p2Bank = shuffle([...letters, ...distractors]);
      state.p1Placed = Array(letters.length).fill(null);
      state.p2Placed = Array(letters.length).fill(null);
      state.p1SelectedIndex = null;
      state.p2SelectedIndex = null;
      state.p1Correct = false;
      state.p2Correct = false;
    } else {
      state.bank = shuffle([...letters, ...distractors]);
      state.placed = Array(letters.length).fill(null);
      state.selectedIndex = null;
    }
  }

  function ensureBuildState() {
    if (!levelState.level9) {
      levelState.level9 = {
        wordIndex: 0,
        waiting: false,
        marks: 0,
        p1Marks: 0,
        p2Marks: 0
      };
      setupBuildWord(levelState.level9);
    }
    return levelState.level9;
  }
  function setupReadWord(state) {
    state.waiting = false;
    const totalWords = GameData.words.length;
    
    if (gameMode === "coop") {
      const p1Target = GameData.words[state.wordIndex];
      const p2Target = GameData.words[(state.wordIndex + 1) % totalWords];
      state.p1Target = p1Target;
      state.p2Target = p2Target;
      
      const p1Distractors = shuffle(GameData.words.filter(w => w.id !== p1Target.id));
      state.p1Options = shuffle([p1Target, ...p1Distractors.slice(0, 3)]);
      
      const p2Distractors = shuffle(GameData.words.filter(w => w.id !== p2Target.id));
      state.p2Options = shuffle([p2Target, ...p2Distractors.slice(0, 3)]);
      
      state.p1Answered = false;
      state.p2Answered = false;
      state.p1LastWrong = null;
      state.p2LastWrong = null;
    } else {
      const target = GameData.words[state.wordIndex];
      const distractors = shuffle(GameData.words.filter(w => w.id !== target.id));
      state.target = target;
      state.options = shuffle([target, ...distractors.slice(0, 3)]);
      state.answered = false;
      state.lastWrong = null;
    }
  }

  function ensureReadWordState() {
    if (!levelState.level10) {
      if (gameMode === "coop") {
        levelState.level10 = {
          wordIndex: 0,
          waiting: false,
          marks: 0,
          p1Marks: 0,
          p2Marks: 0,
          p1Streak: 0,
          p1MaxStreak: 0,
          p2Streak: 0,
          p2MaxStreak: 0
        };
      } else {
        levelState.level10 = {
          wordIndex: 0,
          waiting: false,
          marks: 0,
          streak: 0,
          maxStreak: 0
        };
      }
      setupReadWord(levelState.level10);
    }
    return levelState.level10;
  }
  function setupStoryStage(state) {
    state.waiting = false;
    state.storyReview = null;
    const currentStory = getStories()[state.storyIndex];
    state.selectedWordIndex = 0;

    const isEn = saveData.settings.language === "en";
    const qText = isEn ? currentStory.question.text_en : currentStory.question.text_ms;

    if (gameMode === "coop") {
      state.p1Answered = false;
      state.p2Answered = false;
      state.p1LastWrong = null;
      state.p2LastWrong = null;
      state.p1Question = { text: qText, target: currentStory.question.target };
      state.p2Question = { text: qText, target: currentStory.question.target };
    } else {
      state.answered = false;
      state.lastWrong = null;
    }
  }

  function ensureStoryState() {
    const assignment = screenParams.storyAssignmentId ? getStoryAssignments().find((item) => item.id === screenParams.storyAssignmentId) : null;
    const initialStoryIndex = assignment ? getAssignmentNextStoryIndex(activeProfile(), assignment) : 0;
    if (!levelState.level11) {
      if (gameMode === "coop") {
        levelState.level11 = {
          storyIndex: initialStoryIndex,
          waiting: false,
          marks: 0,
          p1Marks: 0,
          p2Marks: 0,
          p1Streak: 0,
          p1MaxStreak: 0,
          p2Streak: 0,
          p2MaxStreak: 0
        };
      } else {
        levelState.level11 = {
          storyIndex: initialStoryIndex,
          waiting: false,
          marks: 0,
          streak: 0,
          maxStreak: 0
        };
      }
      setupStoryStage(levelState.level11);
      
      feedbackText = saveData.settings.language === "en" 
        ? "Tap any word in the story to hear it. Answer the question below." 
        : "Ketik mana-mana perkataan dalam cerita untuk mendengarnya. Jawab soalan di bawah.";
    }
    return levelState.level11;
  }
  function getWordForgeWords() {
    const preferredIds = ["father", "mother", "sibling", "book", "ball", "house", "rice", "cat", "fish", "rabbit"];
    const byId = new Map((GameData.words || []).map((word) => [word.id, word]));
    return preferredIds.map((id) => byId.get(id)).filter((word) => word && word.jawi && Array.from(word.jawi).length >= 3);
  }

  function setupWordForgeRound(state) {
    const words = getWordForgeWords();
    const target = words[state.roundIndex % Math.max(words.length, 1)] || GameData.words[0];
    const targetChars = Array.from(target.jawi || "");
    const extraLetter = (GameData.jawiLetters || []).find((letter) => !targetChars.includes(letter.letter));
    state.target = target;
    state.answer = [];
    state.lastWrongId = null;
    state.waiting = false;
    state.tiles = shuffle(targetChars.map((character, index) => ({ id: "forge-" + index, character, used: false })).concat(extraLetter ? [{ id: "forge-extra", character: extraLetter.letter, used: false }] : []));
  }

  function ensureWordForgeState() {
    if (!levelState.level14) {
      levelState.level14 = { roundIndex: 0, marks: 0, streak: 0, maxStreak: 0, target: null, answer: [], tiles: [], lastWrongId: null, waiting: false };
      setupWordForgeRound(levelState.level14);
      feedbackText = saveData.settings.language === "en"
        ? "Build the word from right to left. Choose the next letter that belongs."
        : "Bina perkataan dari kanan ke kiri. Pilih huruf seterusnya yang betul.";
    }
    return levelState.level14;
  }
  function setupSentenceGardenRound(state) {
    const missions = GameData.sentenceMissions || [];
    const target = missions[state.roundIndex % Math.max(missions.length, 1)] || missions[0];
    const distractor = (GameData.words || []).find((word) => word && !target.words.some((item) => item.jawi === word.jawi));
    state.target = target;
    state.answer = [];
    state.lastWrongId = null;
    state.waiting = false;
    state.tiles = shuffle(target.words.map((word) => ({ id: word.id, jawi: word.jawi, roman: word.roman, used: false })).concat(distractor ? [{ id: "sentence-extra", jawi: distractor.jawi, roman: distractor.roman, used: false }] : []));
  }

  function ensureSentenceGardenState() {
    if (!levelState.level15) {
      levelState.level15 = { roundIndex: 0, marks: 0, streak: 0, maxStreak: 0, target: null, answer: [], tiles: [], lastWrongId: null, waiting: false };
      setupSentenceGardenRound(levelState.level15);
      feedbackText = saveData.settings.language === "en"
        ? "Grow the sentence from right to left. Choose the next word."
        : "Tumbuhkan ayat dari kanan ke kiri. Pilih perkataan seterusnya.";
    }
    return levelState.level15;
  }
  function setupStorySequencerRound(state) {
    const missions = GameData.storySequences || [];
    const target = missions[state.roundIndex % Math.max(missions.length, 1)] || missions[0];
    state.target = target;
    state.answer = [];
    state.lastWrongId = null;
    state.waiting = false;
    state.tiles = shuffle(target.sentences.map((sentence) => ({ id: sentence.id, jawi: sentence.jawi, roman: sentence.roman, used: false })));
  }

  function ensureStorySequencerState() {
    if (!levelState.level16) {
      levelState.level16 = { roundIndex: 0, marks: 0, streak: 0, maxStreak: 0, target: null, answer: [], tiles: [], lastWrongId: null, waiting: false };
      setupStorySequencerRound(levelState.level16);
      feedbackText = saveData.settings.language === "en"
        ? "Guide the story across the bridge. Choose what happens first."
        : "Bawa cerita merentasi jambatan. Pilih apa yang berlaku dahulu.";
    }
    return levelState.level16;
  }
  function setupPostOfficeRound(state) {
    const target = GameData.words[state.wordIndex % GameData.words.length];
    const distractors = shuffle(GameData.words.filter(word => word.id !== target.id));
    state.target = target;
    state.options = shuffle([target, ...distractors.slice(0, 3)]);
    state.selectedId = null;
    state.deliveredId = null;
    state.lastWrongId = null;
    state.waiting = false;
  }
  function ensurePostOfficeState() {
    if (!levelState.level13) {
      levelState.level13 = {
        wordIndex: 0,
        marks: 0,
        streak: 0,
        maxStreak: 0,
        target: null,
        options: [],
        selectedId: null,
        deliveredId: null,
        lastWrongId: null,
        waiting: false
      };
      setupPostOfficeRound(levelState.level13);
      feedbackText = saveData.settings.language === "en"
        ? "Pick up the Jawi mail, then deliver it to the matching mailbox."
        : "Ambil surat Jawi, kemudian hantarnya ke peti gambar yang betul.";
    }
    return levelState.level13;
  }
  function makeAdventureQuestions() {
    const letters = GameData.jawiLetters;
    const wordsList = GameData.words;
    const stories = getStories();

    const questions = [];

    // Let's choose 3 random letters for audio choice questions
    const letterPool = gameMode === "coop"
      ? shuffle(letters)
      : shuffle([...letters]).sort((a, b) => {
        const aMastery = getLetterMastery(p1ProfileId, a);
        const bMastery = getLetterMastery(p1ProfileId, b);
        return (Number(aMastery.attempts || 0) - Number(bMastery.attempts || 0))
          || (Number(aMastery.confidence || 0) - Number(bMastery.confidence || 0));
      });
    for (let i = 0; i < 3; i++) {
      const targetL = letterPool[i];
      const distractors = shuffle(letters.filter(l => l.letter !== targetL.letter)).slice(0, 3);
      const options = shuffle([targetL, ...distractors]).map(l => ({
        value: l.letter,
        label: l.letter,
        jawi: true
      }));
      questions.push({
        type: "choice_audio",
        prompt_en: "Listen and choose the correct Jawi letter.",
        prompt_ms: "Dengar sebutan dan pilih huruf Jawi yang betul.",
        speakText: targetL.name,
        answer: targetL.letter,
        options
      });
    }

    // Vocabulary matching (Jawi to Picture/Icon) - 2 questions
    const wordPool = shuffle(wordsList);
    for (let i = 0; i < 2; i++) {
      const targetW = wordPool[i];
      const distractors = shuffle(wordsList.filter(w => w.id !== targetW.id)).slice(0, 3);
      const options = shuffle([targetW, ...distractors]).map(w => ({
        value: w.jawi,
        label: w.jawi,
        jawi: true
      }));
      questions.push({
        type: "choice",
        prompt_en: `Which Jawi word matches: ${targetW.icon} (${targetW.meaning})?`,
        prompt_ms: `Perkataan Jawi manakah yang sepadan dengan: ${targetW.icon} (${targetW.meaning_ms})?`,
        answer: targetW.jawi,
        options
      });
    }

    // Word spelling/meaning - 2 questions
    for (let i = 2; i < Math.min(4, wordPool.length); i++) {
      const targetW = wordPool[i];
      const distractors = shuffle(wordsList.filter(w => w.id !== targetW.id)).slice(0, 3);
      const options = shuffle([targetW, ...distractors]).map(w => ({
        value: w.meaning,
        label: `${w.icon} ${w.meaning_ms}`,
        jawi: false
      }));
      questions.push({
        type: "choice",
        prompt_en: `What is the meaning of the Jawi word: "${targetW.jawi}"?`,
        prompt_ms: `Apakah maksud perkataan Jawi: "${targetW.jawi}"?`,
        answer: targetW.meaning,
        options
      });
    }

    // Hidden letter search - 1 question
    const hiddenItem = randomItem(GameData.hiddenLetters);
    const targetHiddenLetter = GameData.basicLetters[hiddenItem.letterIndex];
    questions.push({
      type: "hidden",
      prompt_en: `Find the Jawi letter "${targetHiddenLetter.name}" hidden in the scene!`,
      prompt_ms: `Cari huruf Jawi "${targetHiddenLetter.name}" yang tersembunyi!`,
      answer: targetHiddenLetter.letter,
      targetHiddenIndex: hiddenItem.letterIndex
    });

    // Story comprehension - 2 questions
    const storyPool = shuffle(stories);
    for (let i = 0; i < 2; i++) {
      const targetStory = storyPool[i];
      const targetQuest = targetStory.question;
      const options = targetQuest.choices.map(choiceId => {
        const w = targetStory.words.find(x => x.id === choiceId) 
               || GameData.words.find(x => x.id === choiceId) 
               || GameData.storyWords.find(x => x.id === choiceId)
               || { id: choiceId, jawi: choiceId, roman: choiceId };
        return {
          value: w.id,
          label: w.jawi,
          jawi: true
        };
      });
      questions.push({
        type: "choice",
        prompt_en: `In sentence: "${targetStory.jawi}". ${targetQuest.text_en}`,
        prompt_ms: `Dalam ayat: "${targetStory.jawi}". ${targetQuest.text_ms}`,
        answer: targetQuest.target,
        options
      });
    }

    return shuffle(questions).slice(0, 10);
  }

  function ensureAdventureState() {
    if (!levelState.level12) {
      const questions = makeAdventureQuestions();
      if (gameMode === "coop") {
        levelState.level12 = { 
          p1: { index: 0, answered: false, lastWrong: null, marks: 0, waiting: false, streak: 0, maxStreak: 0 },
          p2: { index: 0, answered: false, lastWrong: null, marks: 0, waiting: false, streak: 0, maxStreak: 0 },
          questions 
        };
      } else {
        levelState.level12 = { index: 0, marks: 0, questions, answered: false, lastWrong: null, waiting: false, streak: 0, maxStreak: 0 };
      }
      feedbackText = saveData.settings.language === "en" ? "Final Adventure!" : "Pengembaraan Akhir!";
    }
    return levelState.level12;
  }

  // --- Rendering Snippets ---

  function streakBadge(streak) {
    if (!streak || streak < 1) return "";
    const tier = streak >= 5 ? "super" : streak >= 3 ? "hot" : "warm";
    const label = saveData.settings.language === "en" ? "Streak" : "Urutan";
    return `<span class="game-streak-banner is-${tier}" role="status" aria-label="${escapeHtml(label)} ${streak}"><span class="game-streak-flame" aria-hidden="true">${gameIcon("flame")}</span><span class="game-streak-copy"><small>${escapeHtml(label)}</small><strong>&times;${streak}</strong></span></span>`;
  }

  function letterButton(item) {
    return `<button class="letter-button ${item.letter === selectedLetter.letter ? "is-selected" : ""} ${item.jawiOnly ? "is-jawi-only" : ""}" data-action="select-letter" data-letter="${escapeHtml(item.letter)}" aria-pressed="${item.letter === selectedLetter.letter}" aria-label="${escapeHtml(item.name)}"><span class="jawi">${escapeHtml(item.letter)}</span></button>`;
  }
  function selectedLetterPanel() {
    return `<aside class="letter-info"><div class="big-letter">${escapeHtml(selectedLetter.letter)}</div><h3>${escapeHtml(selectedLetter.name)}</h3>${selectedLetter.jawiOnly ? `<span class="jawi-only-ribbon">${gameText("Jawi letter", "Huruf Jawi")}</span>` : ""}<button class="button-secondary" data-action="speak-selected-letter">${gameIcon("sound")} ${gameText("Hear Name", "Dengar Nama")}</button><button class="button-secondary letter-forms-button" data-action="open-letter-forms">${gameIcon("pencil")} ${gameText("Shapes", "Bentuk")}</button></aside>`;
  }
  // Jawi letters change shape by position. A zero-width joiner (U+200D) asks the
  // font for the joined form without needing a neighbouring letter.
  const ZWJ = "\u200D";
  const RIGHT_JOINING_ONLY = new Set(["\u0627", "\u062F", "\u0630", "\u0631", "\u0632", "\u0648", "\u06CF", "\u0629"]);
  const NON_JOINING = new Set(["\u0621"]);
  let letterFormsOpen = false;

  function letterForms(letter) {
    if (NON_JOINING.has(letter)) return [["isolated", letter]];
    if (RIGHT_JOINING_ONLY.has(letter)) return [["isolated", letter], ["final", ZWJ + letter]];
    return [["isolated", letter], ["initial", letter + ZWJ], ["medial", ZWJ + letter + ZWJ], ["final", ZWJ + letter]];
  }

  function exampleWordFor(letter) {
    const words = GameData.words.filter((word) => Array.from(word.jawi).includes(letter));
    return words.sort((a, b) => a.jawi.length - b.jawi.length)[0] || null;
  }

  function renderLetterFormsDialog() {
    if (!letterFormsOpen || !selectedLetter) return "";
    const isEn = saveData.settings.language === "en";
    const labels = {
      isolated: isEn ? "On its own" : "Sendiri",
      initial: isEn ? "Start" : "Awal",
      medial: isEn ? "Middle" : "Tengah",
      final: isEn ? "End" : "Akhir"
    };
    const forms = letterForms(selectedLetter.letter).map(([key, glyph]) => `<li><span class="letter-form-glyph jawi" dir="rtl">${escapeHtml(glyph)}</span><small>${labels[key]}</small></li>`).join("");
    const example = exampleWordFor(selectedLetter.letter);
    const exampleHtml = example
      ? `<button class="letter-form-example" data-action="speak-form-example" data-word-id="${escapeHtml(example.id)}"><span class="letter-form-example-icon">${escapeHtml(example.icon || "")}</span><span class="jawi" dir="rtl">${escapeHtml(example.jawi)}</span><small>${escapeHtml(example.roman)} ${gameIcon("sound")}</small></button>`
      : "";
    const joinNote = NON_JOINING.has(selectedLetter.letter)
      ? (isEn ? "Hamzah never joins other letters." : "Hamzah tidak bersambung dengan huruf lain.")
      : RIGHT_JOINING_ONLY.has(selectedLetter.letter)
        ? (isEn ? "This letter only joins the letter before it." : "Huruf ini hanya bersambung dengan huruf sebelumnya.")
        : (isEn ? "This letter changes shape when it joins other letters." : "Huruf ini berubah bentuk apabila bersambung.");
    return `
      <div class="letter-forms-overlay fit-dialog-overlay" role="presentation">
        <section class="letter-forms-card fit-dialog-card bounce-in" role="dialog" aria-modal="true" aria-label="${isEn ? "Letter shapes" : "Bentuk huruf"}">
          <header><span class="letter-forms-big jawi">${escapeHtml(selectedLetter.letter)}</span><div><small>${isEn ? "Letter shapes" : "Bentuk huruf"}</small><h3>${escapeHtml(selectedLetter.name)}</h3><p>${escapeHtml(joinNote)}</p></div></header>
          <ol class="letter-forms-row" dir="rtl">${forms}</ol>
          ${exampleHtml ? `<div class="letter-forms-example-row"><small>${isEn ? "Find it in a word" : "Cari dalam perkataan"}</small>${exampleHtml}</div>` : ""}
          <button class="button-primary" data-action="close-letter-forms">${isEn ? "Done" : "Selesai"}</button>
        </section>
      </div>`;
  }

  function renderLetterChoices(options, action, answered, answerLetter, wrongLetter, player, triedLetters) {
    const tried = triedLetters || [];
    return options.map(item => {
      const wasTried = tried.includes(item.letter);
      const className = answered && item.letter === answerLetter ? "is-correct" : (answered && item.letter === wrongLetter) || wasTried ? "is-wrong is-tried" : "";
      return `<button class="quiz-choice ${className}" data-action="${action}" data-letter="${escapeHtml(item.letter)}" data-player="${player||""}" ${answered || wasTried ? "disabled" : ""}><span class="jawi">${escapeHtml(item.letter)}</span></button>`;
    }).join("");
  }
  function backButton(targetScreen) {
    return `<button class="top-action-btn" data-action="go" data-screen="${targetScreen}"><span class="top-action-icon">⬅️</span> ${t("back")}</button>`;
  }
  function levelMenuButton() {
    const label = saveData.settings.language === "en" ? "Menu" : "Menu";
    return `<button class="top-action-btn level-menu-button" data-action="go" data-screen="mainMenu">${gameIcon("home")}<span>${label}</span></button>`;
  }
  const MISSION_PREVIEW_STEPS = {
    1: [["search", "Tap a letter", "Ketik huruf"], ["sound", "Hear its name", "Dengar namanya"], ["check", "Pick the answer", "Pilih jawapan"]],
    2: [["sound", "Listen", "Dengar"], ["search", "Find the letter", "Cari huruf"], ["check", "Tap it", "Ketik"]],
    3: [["search", "Look at the letter", "Lihat huruf"], ["pencil", "Trace it", "Surih"], ["check", "Check", "Semak"]],
    4: [["puzzle", "Pick a piece", "Pilih kepingan"], ["forward", "Place it", "Letak"], ["check", "Letter complete", "Huruf lengkap"]],
    5: [["sound", "Hear the clue", "Dengar petunjuk"], ["search", "Search the scene", "Cari di pemandangan"], ["check", "Tap the letter", "Ketik huruf"]],
    6: [["sound", "Hear the letter", "Dengar huruf"], ["balloon", "Find the balloon", "Cari belon"], ["sparkle", "Pop it", "Letupkan"]],
    7: [["more", "Flip two cards", "Terbalikkan dua kad"], ["search", "Remember", "Ingat"], ["check", "Match them", "Padankan"]],
    8: [["list", "Look at the letters", "Lihat huruf"], ["forward", "Put them in order", "Susun ikut urutan"], ["check", "Check", "Semak"]],
    9: [["search", "See the picture", "Lihat gambar"], ["puzzle", "Build the word", "Bina perkataan"], ["check", "Check", "Semak"]],
    10: [["book", "Read the word", "Baca perkataan"], ["search", "Find the picture", "Cari gambar"], ["check", "Tap it", "Ketik"]],
    11: [["book", "Read the story", "Baca cerita"], ["sound", "Tap the words", "Ketik perkataan"], ["idea", "Answer", "Jawab"]],
    12: [["star", "Letters and sounds", "Huruf dan bunyi"], ["book", "Words and reading", "Perkataan dan bacaan"], ["trophy", "Final quiz", "Kuiz akhir"]],
    13: [["envelope", "Read the letter", "Baca surat"], ["search", "Find the mailbox", "Cari peti surat"], ["check", "Deliver it", "Hantar"]],
    14: [["search", "See the word", "Lihat perkataan"], ["puzzle", "Add each letter", "Tambah setiap huruf"], ["lantern", "Light the lantern", "Nyalakan tanglung"]],
    15: [["list", "Look at the words", "Lihat perkataan"], ["forward", "Order the sentence", "Susun ayat"], ["flower", "Grow the garden", "Tumbuhkan taman"]],
    16: [["book", "Read each sentence", "Baca setiap ayat"], ["forward", "Put the story in order", "Susun cerita"], ["compass", "Cross the bridge", "Seberangi jambatan"]]
  };

  function renderMissionPreview(level, isEn) {
    const steps = MISSION_PREVIEW_STEPS[level.number];
    if (!steps) return "";
    const items = steps.map(([icon, en, ms], index) => `<li><span class="mission-preview-icon">${gameIcon(icon)}<b>${index + 1}</b></span><small>${escapeHtml(isEn ? en : ms)}</small></li>`).join("");
    return `<section class="mission-preview" aria-label="${isEn ? "What you will do" : "Apa yang akan kamu buat"}"><h3>${isEn ? "What you will do" : "Apa yang akan kamu buat"}</h3><ol>${items}</ol></section>`;
  }

  const CORE_LEVEL_PRESENTATION = {
    1: { theme: "letter-grove", icon: "&#1575;", en: "Welcome Gate", ms: "Pintu Selamat Datang" },
    2: { theme: "sound-garden", icon: "&#9835;", en: "Sound Garden", ms: "Taman Bunyi" },
    3: { theme: "writing-tree", icon: "&#9998;", en: "Writing Tree", ms: "Pokok Menulis" },
    4: { theme: "puzzle-pond", icon: "?", en: "Puzzle Pond", ms: "Kolam Teka-teki" },
    5: { theme: "hidden-jungle", icon: "&#9733;", en: "Hidden Jungle", ms: "Rimba Tersembunyi" },
    6: { theme: "balloon-hill", icon: "&#1576;", en: "Balloon Hill", ms: "Bukit Belon" },
    7: { theme: "memory-market", icon: "&#1605;", en: "Memory Market", ms: "Pasar Memori" },
    8: { theme: "letter-station", icon: "&#8594;", en: "Letter Station", ms: "Stesen Huruf" },
    9: { theme: "word-workshop", icon: "&#1705;", en: "Word Workshop", ms: "Bengkel Perkataan" },
    10: { theme: "reading-library", icon: "&#1700;", en: "Reading Library", ms: "Perpustakaan Bacaan" },
    11: { theme: "story-house", icon: "&#1585;", en: "Story House", ms: "Rumah Cerita" },
    12: { theme: "adventure-bridge", icon: "&#1580;", en: "Adventure Bridge", ms: "Jambatan Pengembaraan" },
    13: { theme: "jawi-post-office", icon: "&#9993;", en: "Jawi Post Office", ms: "Pejabat Pos Jawi" },
    14: { theme: "word-forge", icon: "&#1578;", en: "Word Forge", ms: "Tempa Perkataan" },
    15: { theme: "sentence-garden", icon: "&#10048;", en: "Sentence Garden", ms: "Taman Ayat" },
    16: { theme: "story-bridge", icon: "&#1670;", en: "Story Bridge", ms: "Jambatan Cerita" }
  };

  const SUPPORTING_WORLD_PRESENTATION = {
    dailyRoute: { theme: "quest-board", icon: "route", secondaryIcon: "star", en: "Owl Quest Board", ms: "Papan Misi Burung Hantu", backdrop: "assets/village/chapter-discovery-trail.webp", returnScreen: "mainMenu" },
    pronunciation: { theme: "sound-booth", icon: "microphone", secondaryIcon: "sound", en: "Sound Workshop", ms: "Bengkel Bunyi", backdrop: "assets/village/chapter-letter-grove.webp", returnScreen: "mainMenu" },
    dashboard: { theme: "journal-lodge", icon: "book", secondaryIcon: "progress", en: "Explorer's Journal", ms: "Jurnal Penjelajah", backdrop: "assets/village/chapter-reading-quarter.webp", returnScreen: "mainMenu" },
    passport: { theme: "stamp-lodge", icon: "passport", secondaryIcon: "map", en: "Stamp Lodge", ms: "Pondok Setem", backdrop: "assets/village/chapter-story-finale.webp", returnScreen: "moreMenu", dynamicReturn: true },
    jawiLeague: { theme: "trophy-hall", icon: "trophy", secondaryIcon: "sparkle", en: "Trophy Hall", ms: "Dewan Piala", backdrop: "assets/menu-bg.webp", returnScreen: "moreMenu", dynamicReturn: true },
    settings: { theme: "control-camp", icon: "settings", secondaryIcon: "device", en: "Control Camp", ms: "Kem Kawalan", backdrop: "assets/menu-bg.webp", returnScreen: "moreMenu", dynamicReturn: true },
    moreMenu: { theme: "clubhouse", icon: "more", secondaryIcon: "compass", en: "Adventure Clubhouse", ms: "Rumah Kelab Pengembaraan", backdrop: "assets/menu-bg.webp", returnScreen: "mainMenu" }
  };

  function coreFeedbackTone(feedback) {
    const value = String(feedback || "").toLowerCase();
    if (/try again|cuba lagi|try the last|cuba .* semula|wrong|salah|not quite|belum tepat|missed|reset|diset semula|comes later|belongs later|datang kemudian/.test(value)) return "is-wrong";
    if (/correct|betul|syabas|good job|well done|great|nice|bagus|tepat|selesai|complete|streak|urutan|in-a-row|berturut|bonus|lightning|pantas|found it|fits|glowing|menyala|growing beautifully|tumbuh dengan cantik|crossed the bridge|melintasi jambatan|good scene|adegan yang baik|good word|perkataan yang baik/.test(value)) return "is-correct";
    return "is-neutral";
  }

  function currentGameplayStreak(levelNumber) {
    const state = levelState[`level${levelNumber}`];
    if (!state) return 0;
    const values = [
      state.streak,
      state.p1Streak,
      state.p2Streak,
      state.p1 && state.p1.streak,
      state.p2 && state.p2.streak
    ].map((value) => Math.max(0, Number(value || 0)));
    return Math.max(...values, 0);
  }

  function renderGameplayFeedback(feedbackText, feedbackTone, levelNumber, feedbackIcon) {
    const isEn = saveData.settings.language === "en";
    const streak = currentGameplayStreak(levelNumber);
    const hasOwlReaction = feedbackTone === "is-correct" || feedbackTone === "is-wrong";
    const isStreak = feedbackTone === "is-correct" && streak >= 3;
    const reactionClass = isStreak ? "is-streak" : feedbackTone;
    const reactionTitle = isStreak
      ? (isEn ? "Amazing streak!" : "Urutan yang hebat!")
      : feedbackTone === "is-correct"
        ? (isEn ? "The village is glowing!" : "Kampung semakin bersinar!")
        : (isEn ? "Almost there!" : "Hampir berjaya!");
    const safeFeedback = escapeHtml(String(feedbackText || ""));
    const reactionMarkup = hasOwlReaction
      ? `<span class="gameplay-feedback-owl" aria-hidden="true"><img src="${owlPoseAsset(feedbackTone === "is-wrong" ? "thinking" : "celebrate")}" alt=""></span>
         <span class="gameplay-feedback-copy"><strong class="gameplay-feedback-title">${escapeHtml(reactionTitle)}</strong><span class="gameplay-feedback-message">${safeFeedback}</span></span>
         ${isStreak ? `<span class="gameplay-feedback-streak" aria-label="${escapeHtml(isEn ? `${streak} in a row` : `${streak} berturut-turut`)}">${streak}&times;</span>` : ""}`
      : `<span class="game-level-feedback-icon" aria-hidden="true">${feedbackIcon}</span><span class="gameplay-feedback-message">${safeFeedback}</span>`;
    return `
      <div class="feedback fit-feedback game-level-feedback gameplay-feedback-rail ${reactionClass} ${hasOwlReaction ? "has-owl-reaction" : ""}" aria-live="polite">
        ${reactionMarkup}
      </div>`;
  }

  function renderFitLevelPanel(levelClass, mission, stage, feedback) {
    const match = String(levelClass || "").match(/fit-level-(\d+)/);
    const levelNumber = match ? Number(match[1]) : 0;
    const presentation = CORE_LEVEL_PRESENTATION[levelNumber];
    if (!presentation) {
      return `
        <section class="activity-panel fit-core-level ${levelClass}">
          <div class="fit-mission-strip">${mission}</div>
          <div class="fit-stage">${stage}</div>
          <div class="feedback fit-feedback">${escapeHtml(feedback || "")}</div>
        </section>
      `;
    }

    const isEn = saveData.settings.language === "en";
    const feedbackText = String(feedback || (isEn ? "Your mission is ready." : "Misi anda sudah sedia."));
    const feedbackTone = coreFeedbackTone(feedbackText);
    const streak = currentGameplayStreak(levelNumber);
    const isStreakReaction = feedbackTone === "is-correct" && streak >= 3;
    const feedbackIcon = isStreakReaction ? gameIcon("flame") : feedbackTone === "is-correct" ? gameIcon("star") : feedbackTone === "is-wrong" ? "!" : gameIcon("sparkle");
    const gameplayFamily = levelNumber === 3 || levelNumber === 4 || levelNumber === 9 || levelNumber === 14 || levelNumber === 15
      ? "create"
      : levelNumber === 7 || levelNumber === 11
        ? "tabletop"
        : levelNumber === 8 || levelNumber === 10 || levelNumber === 13 || levelNumber === 16
          ? "deliver"
          : "explore";
    const immersiveClass = IMMERSIVE_GAMEPLAY_SHELL_ENABLED ? "immersive-gameplay-shell" : "";
    return `
      <section class="activity-panel fit-core-level game-level-shell ${immersiveClass} core-theme-${presentation.theme} ${feedbackTone} ${isStreakReaction ? "has-streak-reaction" : ""} ${gameMode === "coop" ? "coop-mode" : ""} ${levelClass}" data-core-level="${levelNumber}" data-feedback-tone="${feedbackTone}" data-gameplay-family="${gameplayFamily}" data-immersive-shell="${IMMERSIVE_GAMEPLAY_SHELL_ENABLED ? "scene-v1" : "legacy"}">
        <div class="game-level-mission">
          <div class="game-level-landmark" aria-hidden="true"><span>${presentation.icon}</span><small>${isEn ? "Mission" : "Misi"} ${levelNumber}</small></div>
          <div class="fit-mission-strip">${mission}</div>
          <button class="story-mission-listen" data-action="speak-mission-brief" data-speak-text="${escapeHtml((isEn ? "Mission " : "Misi ") + levelNumber + ". " + getL(GameData.levels[levelNumber - 1], "purpose"))}" aria-label="${isEn ? "Hear instructions" : "Dengar arahan"}">${gameIcon("sound")}</button>
        </div>
        <div class="fit-stage game-level-stage">${stage}</div>
        ${renderGameplayFeedback(feedbackText, feedbackTone, levelNumber, feedbackIcon)}
      </section>
    `;
  }
  function renderAdvancedLevelMission(levelNumber, subtitle, progress, streakMarkup = "") {
    const level = GameData.levels[levelNumber - 1];
    return `
      <div class="activity-header">
        <div>
          <h2>${escapeHtml(getL(level, "title"))}</h2>
          <p class="subtitle">${escapeHtml(subtitle || "")}</p>
        </div>
        <div class="advanced-mission-status">
          ${streakMarkup || ""}
          ${progress ? `<span class="pill good">${escapeHtml(progress)}</span>` : ""}
        </div>
      </div>
    `;
  }

  // --- Level Renderers ---

  function renderLevel1() {
    const state = ensureLevel1();
    const libraryPageCount = Math.ceil(GameData.jawiLetters.length / LETTER_LIBRARY_PAGE_SIZE);
    letterLibraryPage = Math.max(0, Math.min(libraryPageCount - 1, letterLibraryPage));
    const letterStart = letterLibraryPage * LETTER_LIBRARY_PAGE_SIZE;
    const letters = GameData.jawiLetters.slice(letterStart, letterStart + LETTER_LIBRARY_PAGE_SIZE).map(letterButton).join("");
    const isEn = saveData.settings.language === "en";
    
    const renderQuiz = (player) => {
      const pState = gameMode === "coop" ? (player === "p1" ? state.p1 : state.p2) : state;
      const choices = renderLetterChoices(pState.question.options, "answer-level1", pState.answered, pState.question.answer.letter, pState.lastWrong, player, pState.triedLetters);
      return `
        <div class="quiz-box level1-challenge-station">
          <div class="level1-challenge-header">
            ${renderTimerBar()}
            <div class="activity-header">
              <div>
                <h3>${isEn ? `Player ${player === "p1" ? "1" : "2"} Quiz` : `Kuiz Pemain ${player === "p1" ? "1" : "2"}`}</h3>
                <p class="subtitle">${isEn ? "Choose" : "Pilih"} <strong>${escapeHtml(pState.question.answer.name)}</strong>.</p>
              </div>
              <div class="level1-question-status">
                ${streakBadge(pState.streak)}
                <span class="pill warn">${pState.index + 1} / ${GameData.quizLength}</span>
              </div>
            </div>
          </div>
          <div class="quiz-options">${choices}</div>
          <div class="action-row level1-action-slot">
            ${pState.answered ? `<button class="button-primary" data-action="next-level1" data-player="${player}">🚀 ${t("next")}</button>` : ""}
          </div>
        </div>
      `;
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout level1-coop-board">
          <div class="p1-zone level1-player-station">${renderQuiz("p1")}</div>
          <div class="coop-divider"></div>
          <div class="p2-zone level1-player-station">${renderQuiz("p2")}</div>
        </div>
      `;
    } else {
      const choices = renderLetterChoices(state.question.options, "answer-level1", state.answered, state.question.answer.letter, state.lastWrong, "", state.triedLetters);
      content = `
        <div class="story-letter-library">
          <div class="story-library-heading"><strong>${isEn ? "Meet the letters" : "Kenali huruf"}</strong><span>${letterStart + 1}–${Math.min(letterStart + LETTER_LIBRARY_PAGE_SIZE, GameData.jawiLetters.length)} / ${GameData.jawiLetters.length}</span></div>
          <div class="story-letter-grid" aria-label="${isEn ? "Letter library" : "Koleksi huruf"}">${letters}</div>
          <div class="story-library-footer"><button class="story-page-button" data-action="change-letter-page" data-direction="-1" aria-label="${isEn ? "Previous letters" : "Huruf sebelumnya"}" ${letterLibraryPage === 0 ? "disabled" : ""}>${gameIcon("back")}</button><span>${isEn ? "Page" : "Halaman"} ${letterLibraryPage + 1}/${libraryPageCount}</span><button class="story-page-button" data-action="change-letter-page" data-direction="1" aria-label="${isEn ? "Next letters" : "Huruf seterusnya"}" ${letterLibraryPage === libraryPageCount - 1 ? "disabled" : ""}>${gameIcon("forward")}</button></div>
          <aside class="story-letter-exhibit"><span class="jawi" dir="rtl">${escapeHtml(selectedLetter.letter)}</span><div><strong>${escapeHtml(selectedLetter.name)}</strong><small>${selectedLetter.jawiOnly ? (isEn ? "Special Jawi letter" : "Huruf khas Jawi") : (isEn ? "Listen and try saying it" : "Dengar dan cuba sebut")}</small></div><button class="story-page-button" data-action="speak-selected-letter" aria-label="${isEn ? "Hear letter name" : "Dengar nama huruf"}">${gameIcon("sound")}</button><button class="story-shapes-button" data-action="open-letter-forms">${gameIcon("pencil")} ${isEn ? "Shapes" : "Bentuk"}</button></aside>
        </div>
        <div class="quiz-box level1-challenge-station">
          <div class="level1-challenge-header">
            ${renderTimerBar()}
            <div class="activity-header">
              <div>
                <h2>${isEn ? "Can you find it?" : "Boleh cari huruf ini?"}</h2>
                <p class="subtitle">${isEn ? "Choose the Jawi letter for" : "Pilih huruf Jawi bagi"} <strong>${escapeHtml(state.question.answer.name)}</strong>.</p>
              </div>
              <div class="level1-question-status">
                ${streakBadge(state.streak)}
                <span class="pill warn">${state.index + 1} / ${GameData.quizLength}</span>
              </div>
            </div>
          </div>
          <div class="quiz-options">${choices}</div>
          <div class="action-row level1-action-slot">
            ${state.answered ? `<button class="button-primary" data-action="next-level1">🚀 ${t("next")}</button>` : ""}
          </div>
        </div>
      `;
    }

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${saveData.settings.language === "en" ? "Learn Jawi Letters" : "Belajar Huruf Jawi"}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Tap a Jawi letter to see its name and sound." : "Ketik huruf Jawi untuk melihat nama dan bunyinya."}</p>
        </div>
        ${gameMode === "coop" ? `<span class="pill good">${t("together")}</span>` : ""}
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-1 letter-grove-game story-letter-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[0], "shortTitle"), "", body, levelMenuButton("level1"));
  }
  function renderLevel2() {
    const state = ensureListenState();
    const isEn = saveData.settings.language === "en";
    const renderQuiz = (player) => {
      const pState = gameMode === "coop" ? (player === "p1" ? state.p1 : state.p2) : state;
      const choices = renderLetterChoices(pState.question.options, "answer-level2", pState.answered, pState.question.answer.letter, pState.lastWrong, player, pState.triedLetters);
      return `
        <div class="quiz-box sound-garden-play">
          ${renderTimerBar()}
          <div class="activity-header sound-garden-status">
            <div>
              <h3>${isEn ? "Player" : "Pemain"} ${player === "p1" ? "1" : "2"}</h3>
              <p class="subtitle">${isEn ? "Listen carefully." : "Dengar dengan teliti."}</p>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              ${streakBadge(pState.streak)}
              <span class="pill warn">${pState.index + 1} / ${GameData.quizLength}</span>
            </div>
          </div>
          <div class="prompt-card sound-garden-totem">
            <button class="button-secondary" data-action="speak-prompt" data-player="${player}">🔊 ${isEn ? "Hear Name" : "Dengar Nama"}</button>
          </div>
          <div class="quiz-options sound-bloom-options">${choices}</div>
          <div class="action-row">
            ${pState.answered ? `<button class="button-primary" data-action="next-level2" data-player="${player}">🚀 ${t("next")}</button>` : ""}
          </div>
        </div>
      `;
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">${renderQuiz("p1")}</div>
          <div class="coop-divider"></div>
          <div class="p2-zone">${renderQuiz("p2")}</div>
        </div>
      `;
    } else {
      const choices = renderLetterChoices(state.question.options, "answer-level2", state.answered, state.question.answer.letter, state.lastWrong, "", state.triedLetters);
      content = `
        <div class="quiz-box sound-garden-play">
          ${renderTimerBar()}
          <div class="activity-header sound-garden-status">
            <div>
              <h2>${isEn ? "Listen and Choose" : "Dengar dan Pilih"}</h2>
              <p class="subtitle">${isEn ? "Listen carefully to the sound." : "Dengar bunyi dengan teliti."}</p>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              ${streakBadge(state.streak)}
              <span class="pill warn">${state.index + 1} / ${GameData.quizLength}</span>
            </div>
          </div>
          <div class="prompt-card sound-garden-totem">
            <span class="prompt-small">${isEn ? "The game says" : "Permainan menyebut"}</span>
            <button class="button-secondary" data-action="speak-prompt">🔊 ${isEn ? "Hear Name" : "Dengar Nama"}</button>
          </div>
          <div class="quiz-options sound-bloom-options">${choices}</div>
          <div class="action-row">
            ${state.answered ? `<button class="button-primary" data-action="next-level2">🚀 ${t("next")}</button>` : ""}
          </div>
        </div>
      `;
    }

    const mission = `<div class="fit-mission-copy"><strong>${isEn ? "Listen and choose" : "Dengar dan pilih"}</strong><span>${isEn ? "Hear the name, then choose its Jawi letter." : "Dengar nama, kemudian pilih huruf Jawinya."}</span></div>`;
    const body = renderFitLevelPanel("fit-level-2", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[1], "shortTitle"), "", body, levelMenuButton("level2"));
  }
  function renderLevel3() {
    const state = ensureTraceState();
    const item = GameData.traceLetters[state.letterIndex] || GameData.traceLetters[0];
    const totalLetters = GameData.traceLetters.length;
    const completedCount = (state.completedLetters || []).length;
    const percentDone = Math.round((completedCount / totalLetters) * 100);
    const isEn = saveData.settings.language === "en";
    const navigatorSize = 5;
    const navigatorStart = Math.max(0, Math.min(state.letterIndex - 2, totalLetters - navigatorSize));
    const navigatorLetters = GameData.traceLetters.slice(navigatorStart, navigatorStart + navigatorSize).map((letter, idx) => {
      const letterIndex = navigatorStart + idx;
      const isCompleted = (state.completedLetters || []).includes(letterIndex);
      const isActive = letterIndex === state.letterIndex;
      return `<button class="trace-letter-chip ${isActive ? "is-active" : ""} ${isCompleted ? "is-completed" : ""}" data-action="select-trace-letter" data-index="${letterIndex}" aria-label="${escapeHtml(letter.name)}">${escapeHtml(letter.letter)} ${isCompleted ? "✓" : ""}</button>`;
    }).join("");
    const pickerPageSize = 7;
    const pickerPageCount = Math.ceil(totalLetters / pickerPageSize);
    const safePickerPage = Math.max(0, Math.min(tracePickerPage, pickerPageCount - 1));
    const pickerStart = safePickerPage * pickerPageSize;
    const pickerLetters = GameData.traceLetters.slice(pickerStart, pickerStart + pickerPageSize).map((letter, idx) => {
      const letterIndex = pickerStart + idx;
      const isCompleted = (state.completedLetters || []).includes(letterIndex);
      const isActive = letterIndex === state.letterIndex;
      return `<button class="trace-picker-letter ${isActive ? "is-active" : ""} ${isCompleted ? "is-completed" : ""}" data-action="select-trace-letter" data-index="${letterIndex}"><span class="jawi">${escapeHtml(letter.letter)}</span><small>${escapeHtml(letter.name)}</small></button>`;
    }).join("");
    const picker = tracePickerOpen ? `
      <div class="trace-picker-overlay" role="dialog" aria-modal="true" aria-label="${isEn ? "Choose a Jawi letter" : "Pilih huruf Jawi"}">
        <div class="trace-picker-card">
          <div class="trace-picker-heading">
            <div><strong>${isEn ? "Choose a letter" : "Pilih huruf"}</strong><span>${isEn ? `Page ${safePickerPage + 1} of ${pickerPageCount}` : `Halaman ${safePickerPage + 1} daripada ${pickerPageCount}`}</span></div>
            <button class="button-secondary trace-picker-close" data-action="close-trace-picker">${isEn ? "Close" : "Tutup"}</button>
          </div>
          <div class="trace-picker-grid">${pickerLetters}</div>
          <div class="trace-picker-pages">
            <button class="button-secondary" data-action="change-trace-picker-page" data-direction="-1" ${safePickerPage === 0 ? "disabled" : ""}>← ${isEn ? "Previous" : "Sebelum"}</button>
            <button class="button-secondary" data-action="change-trace-picker-page" data-direction="1" ${safePickerPage >= pickerPageCount - 1 ? "disabled" : ""}>${isEn ? "Next" : "Seterusnya"} →</button>
          </div>
        </div>
      </div>
    ` : "";

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[2], "title")}</h2>
          <p class="subtitle">${isEn ? "Trace every Jawi letter to complete this level." : "Surih setiap huruf Jawi untuk menamatkan tahap ini."}</p>
        </div>
        <span class="pill warn">${escapeHtml(item.name)} (${escapeHtml(item.letter)})</span>
      </div>
      <div class="trace-progress-bar-wrap">
        <div class="trace-progress-info">
          <span><strong>${isEn ? `Letter ${state.letterIndex + 1} of ${totalLetters}` : `Huruf ${state.letterIndex + 1} daripada ${totalLetters}`}</strong> (${completedCount}/${totalLetters} ${isEn ? "traced" : "disurih"})</span>
          <span><strong>${percentDone}%</strong> ${isEn ? "Complete" : "Selesai"}</span>
        </div>
        <div class="progress-track" style="height:10px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-top:4px;">
          <div class="progress-fill" style="width:${percentDone}%; height:100%; background:linear-gradient(90deg, #10b981, #059669); transition:width 0.4s ease;"></div>
        </div>
      </div>
    `;
    const stage = `
      <div class="trace-letter-navigator" aria-label="${isEn ? "Letter navigator" : "Navigasi huruf"}">
        <button class="button-secondary trace-nav-button" data-action="select-trace-letter" data-index="${state.letterIndex - 1}" ${state.letterIndex === 0 ? "disabled" : ""}>←</button>
        <div class="trace-letter-window">${navigatorLetters}</div>
        <button class="button-secondary trace-picker-open" data-action="open-trace-picker">${isEn ? "All 28" : "Semua 28"}</button>
        <button class="button-secondary trace-nav-button" data-action="select-trace-letter" data-index="${state.letterIndex + 1}" ${state.letterIndex >= totalLetters - 1 ? "disabled" : ""}>→</button>
      </div>
      <div class="trace-hud">
        <span>${isEn ? "Trace at least 70% accurately" : "Surih sekurang-kurangnya 70% dengan tepat"}</span>
        <span id="traceAccuracyBadge" class="trace-badge trace-low">${isEn ? "Accuracy: 0% (Target: 70%)" : "Ketepatan: 0% (Sasaran: 70%)"}</span>
      </div>
      <div class="trace-stage writing-tree-canvas">
        <canvas id="traceCanvas" width="900" height="420"></canvas>
      </div>
      <div class="action-row fit-action-dock">
        <button class="button-secondary" data-action="clear-trace">${gameIcon("eraser")} ${isEn ? "Clear" : "Padam"}</button>
        <button class="button-secondary" data-action="next-trace-letter">${isEn ? "Skip" : "Langkau"} ${gameIcon("forward")}</button>
        <button class="button-primary" data-action="finish-trace">${gameIcon("check")} ${t("complete")}</button>
      </div>
      ${picker}
    `;
    const body = renderFitLevelPanel("fit-level-3 trace-wrap", mission, stage, feedbackText);
    return pageShell(getL(GameData.levels[2], "shortTitle"), "", body, levelMenuButton("level3"));
  }
  const PART_COLORS = {
    head: "#10B981", // Emerald green
    body: "#FBBF24", // Amber yellow/orange
    dot: "#EF4444"    // Rose red
  };

  function getPartSvgPath(partName) {
    if (partName === "head") return "M 155 85 C 155 105, 150 115, 140 115";
    if (partName === "body") return "M 140 115 L 65 115 C 50 115, 45 105, 45 85";
    return "";
  }

  function getDotPaths(letterName) {
    if (letterName === "Ba") {
      return ["M 100 135 L 110 145 L 100 155 L 90 145 Z"];
    }
    if (letterName === "Ta") {
      return [
        "M 90 50 L 100 60 L 90 70 L 80 60 Z",
        "M 110 50 L 120 60 L 110 70 L 100 60 Z"
      ];
    }
    if (letterName === "Tha") {
      return [
        "M 90 55 L 100 65 L 90 75 L 80 65 Z",
        "M 110 55 L 120 65 L 110 75 L 100 65 Z",
        "M 100 35 L 110 45 L 100 55 L 90 45 Z"
      ];
    }
    if (letterName === "Nun") {
      return ["M 100 50 L 110 60 L 100 70 L 90 60 Z"];
    }
    if (letterName === "Ya") {
      return [
        "M 90 135 L 100 145 L 90 155 L 80 145 Z",
        "M 110 135 L 120 145 L 110 155 L 100 145 Z"
      ];
    }
    return ["M 100 135 L 110 145 L 100 155 L 90 145 Z"];
  }

  function renderPartSvg(part, isPlaced, letterName) {
    const color = PART_COLORS[part] || "var(--ink)";
    const isDot = part === "dot";
    
    let pathHtml = "";
    if (isDot) {
      const paths = getDotPaths(letterName);
      pathHtml = paths.map(path => `<path d="${path}" fill="${isPlaced ? color : "#CBD5E1"}" stroke="none" />`).join("");
    } else {
      const path = getPartSvgPath(part);
      pathHtml = `<path d="${path}" fill="none" stroke="${isPlaced ? color : "#CBD5E1"}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" />`;
    }

    return `
      <svg viewBox="35 30 130 130" class="part-svg part-${part}" style="width: 50px; height: 50px; overflow: visible;">
        ${pathHtml}
      </svg>
    `;
  }

  function renderInteractivePuzzleBoard(placed, letterName) {
    const allPlaced = ["head", "body", "dot"].every(p => placed[p]);
    const dotColor = placed.dot ? PART_COLORS.dot : "transparent";
    const dotPaths = getDotPaths(letterName);
    const dotGuides = dotPaths.map(p => `<path d="${p}" fill="#E2E8F0" stroke="none" />`).join("");
    const dotPlaced = dotPaths.map(p => `<path d="${p}" fill="${dotColor}" stroke="none" class="assembled-part ${placed.dot ? "is-placed" : ""}" />`).join("");

    return `
      <div class="puzzle-guide-svg-container ${allPlaced ? "all-placed" : ""}">
        <svg viewBox="35 30 130 130" style="width: 100%; height: 100%; max-height: 160px; overflow: visible;">
          <!-- Dotted guide outlines for all parts (always behind) -->
          <path d="${getPartSvgPath("head")}" fill="none" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 4" />
          <path d="${getPartSvgPath("body")}" fill="none" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 4" />
          ${dotGuides}
          
          <!-- Placed parts (colored and solid) -->
          <path d="${getPartSvgPath("head")}" fill="none" stroke="${placed.head ? PART_COLORS.head : "transparent"}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" class="assembled-part ${placed.head ? "is-placed" : ""}" />
          <path d="${getPartSvgPath("body")}" fill="none" stroke="${placed.body ? PART_COLORS.body : "transparent"}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" class="assembled-part ${placed.body ? "is-placed" : ""}" />
          ${dotPlaced}
        </svg>
      </div>
    `;
  }

  function renderLevel4() {
    const state = ensurePuzzleState();
    const target = state.target;
    const lang = saveData.settings.language || "ms";
    const pieceNames = lang === "en"
      ? { head: "Top curve", body: "Main body", dot: "Dot" }
      : { head: "Lengkung atas", body: "Badan utama", dot: "Titik" };
    const dropText = lang === "en" ? "Drop here" : "Letak sini";
    
    const renderPuzzle = (pieces, placed, player) => {
      const selectedPiece = state[player + "Selected"];
      const pieceBtns = pieces.map((piece) => `
        <button class="puzzle-piece ${placed[piece] ? "is-used" : ""} ${selectedPiece === piece ? "is-selected" : ""}" data-piece="${piece}" data-player="${player}" data-action="select-puzzle-piece">
          ${renderPartSvg(piece, true, target.name)}
          <small>${pieceNames[piece]}</small>
        </button>
      `).join("");
      const slotBtns = ["head", "body", "dot"].map((slot, i) => `
        <button class="puzzle-slot ${placed[slot] ? "is-filled" : ""} ${selectedPiece && !placed[slot] ? "can-drop" : ""}" data-slot="${slot}" data-player="${player}" data-action="place-puzzle-piece">
          <span>${i + 1}</span>
          ${renderPartSvg(slot, placed[slot], target.name)}
          <strong>${placed[slot] ? pieceNames[slot] : dropText}</strong>
        </button>
      `).join("");
      return `
        <div class="zone-label player-${player}-label">P${player === "p1" ? "1" : "2"}</div>
        <div class="coop-puzzle-container">
          ${renderInteractivePuzzleBoard(placed, target.name)}
          <div class="puzzle-layout coop-puzzle-layout" style="grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="puzzle-pieces">${pieceBtns}</div>
            <div class="puzzle-board">${slotBtns}</div>
          </div>
        </div>
      `;
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">${renderPuzzle(state.p1Pieces, state.p1Placed, "p1")}</div>
          <div class="coop-divider"></div>
          <div class="p2-zone">${renderPuzzle(state.p2Pieces, state.p2Placed, "p2")}</div>
        </div>
      `;
    } else {
      const pieceBtns = state.pieces.map((piece) => `
        <button class="puzzle-piece ${state.placed[piece] ? "is-used" : ""} ${state.selected === piece ? "is-selected" : ""}" data-piece="${piece}" data-action="select-puzzle-piece">
          ${renderPartSvg(piece, true, target.name)}
          <small>${pieceNames[piece]}</small>
        </button>
      `).join("");
      const slotBtns = ["head", "body", "dot"].map((slot, i) => `
        <button class="puzzle-slot ${state.placed[slot] ? "is-filled" : ""} ${state.selected && !state.placed[slot] ? "can-drop" : ""}" data-slot="${slot}" data-action="place-puzzle-piece">
          <span>${i + 1}</span>
          ${renderPartSvg(slot, state.placed[slot], target.name)}
          <strong>${state.placed[slot] ? pieceNames[slot] : dropText}</strong>
        </button>
      `).join("");
      content = `
        <div class="puzzle-layout">
          ${renderInteractivePuzzleBoard(state.placed, target.name)}
          <div class="puzzle-board">${slotBtns}</div>
          <div class="puzzle-pieces">${pieceBtns}</div>
        </div>
      `;
    }

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[3], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? `Complete the letter ${escapeHtml(target.name)}.` : `Lengkapkan huruf ${escapeHtml(target.name)}.`}</p>
        </div>
        <span class="pill warn">${state.index + 1} / 5</span>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-4 puzzle-pond-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[3], "shortTitle"), "", body, levelMenuButton("level4"));
  }
  function renderLevel5() {
    const state = ensureHiddenState();
    const target = GameData.basicLetters[state.targets[state.index]];
    
    const renderScene = (player) => {
      const items = GameData.hiddenLetters.map(item => {
        const letter = GameData.basicLetters[item.letterIndex];
        const isFound = gameMode === "coop" ? (player === "p1" ? state.p1Found.includes(item.id) : state.p2Found.includes(item.id)) : state.foundIds.includes(item.id);
        const isWrong = gameMode === "coop" ? (player === "p1" ? state.p1Wrong === item.id : state.p2Wrong === item.id) : state.wrongTap === item.id;
        return `<button class="hidden-letter ${isFound ? "is-found" : ""} ${isWrong ? "is-wrong" : ""}" style="left:${item.x}%; top:${item.y}%;" data-action="tap-hidden-letter" data-hidden-id="${item.id}" data-player="${player}">${escapeHtml(letter.letter)}</button>`;
      }).join("");
      return `<div class="hidden-scene">
        <div class="garden-cloud" style="top: 10%; left: 5%; width: 120px; height: 40px; animation-duration: 45s;"></div>
        <div class="garden-cloud" style="top: 25%; left: 50%; width: 160px; height: 50px; animation-duration: 60s; opacity: 0.6;"></div>
        <div class="garden-tree" style="bottom: 10%; left: 15%;"></div>
        <div class="garden-tree" style="bottom: 30%; right: 10%; transform: scale(0.85);"></div>
        <div class="garden-tree" style="bottom: 15%; right: 35%; transform: scale(1.15);"></div>
        ${items}
      </div>`;
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="mission-banner-container" style="transform: scale(0.8); margin-bottom: 10px;">
              <div class="mission-banner" style="padding: 8px 16px;">
                <span class="prompt-small" style="font-size: 1rem;">P1: ${gameText("Find", "Cari")} ${escapeHtml(target.name)}</span>
                <span class="jawi-target" style="width: 50px; height: 50px; font-size: 2rem;">${escapeHtml(target.letter)}</span>
              </div>
            </div>
            ${renderScene("p1")}
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="mission-banner-container" style="transform: scale(0.8); margin-bottom: 10px;">
              <div class="mission-banner" style="padding: 8px 16px;">
                <span class="prompt-small" style="font-size: 1rem;">P2: ${gameText("Find", "Cari")} ${escapeHtml(target.name)}</span>
                <span class="jawi-target" style="width: 50px; height: 50px; font-size: 2rem;">${escapeHtml(target.letter)}</span>
              </div>
            </div>
            ${renderScene("p2")}
          </div>
        </div>
      `;
    } else {
      content = `
        <div class="mission-banner-container">
          <div class="mission-banner">
            <span class="prompt-small">${gameText("Find", "Cari")} ${escapeHtml(target.name)}</span>
            <span class="jawi-target">${escapeHtml(target.letter)}</span>
          </div>
        </div>
        ${renderScene("")}
      `;
    }

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[4], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Look carefully in the garden scene." : "Lihat dengan teliti dalam pemandangan taman."}</p>
        </div>
        <span class="pill warn">${state.index + 1} / ${state.targets.length}</span>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-5 hidden-jungle-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[4], "shortTitle"), "", body, levelMenuButton("level5"));
  }
  function renderLevel6() {
    const state = ensureBalloonState();
    const target = state.question.answer;
    
    const renderBalloons = (opts, player) => opts.map((opt, i) => {
      const isPopped = gameMode === "coop" 
        ? (player === "p1" ? state.p1Popped : state.p2Popped) && opt.letter === target.letter
        : state.popped.includes(opt.letter);
      const isWrong = gameMode === "coop" ? (player === "p1" ? state.p1Wrong === opt.letter : state.p2Wrong === opt.letter) : state.wrongTap === opt.letter;
      const colorClass = `balloon-c${(i % 5) + 1}`;
      return `
        <button class="balloon ${colorClass} balloon-${i + 1} ${isPopped ? "is-popped" : ""} ${isWrong ? "is-wrong" : ""}" data-action="pop-balloon" data-letter="${escapeHtml(opt.letter)}" data-player="${player || ""}" style="animation-delay: ${i * 0.2}s">
          <span class="jawi">${escapeHtml(opt.letter)}</span>
        </button>
      `;
    }).join("");

    let content = "";
    if (gameMode === "coop") {
      const p1Options = state.question.options.filter(opt => opt.player === "p1");
      const p2Options = state.question.options.filter(opt => opt.player === "p2");
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="mission-banner-container" style="transform: scale(0.8); margin-bottom: 10px;">
              <div class="mission-banner" style="padding: 8px 16px; display: flex; align-items: center; gap: 8px; justify-content: center;">
                <span class="prompt-small" style="font-size: 1rem;">P1: ${gameText("Pop", "Letupkan")} ${escapeHtml(target.name)}</span>
                ${streakBadge(state.p1Streak)}
                <button class="button-secondary icon-only-button" data-action="speak-balloon" aria-label="${saveData.settings.language === "en" ? "Hear letter" : "Dengar huruf"}">${gameIcon("sound")}</button>
              </div>
            </div>
            <div class="balloon-field">${renderBalloons(p1Options, "p1")}</div>
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="mission-banner-container" style="transform: scale(0.8); margin-bottom: 10px;">
              <div class="mission-banner" style="padding: 8px 16px; display: flex; align-items: center; gap: 8px; justify-content: center;">
                <span class="prompt-small" style="font-size: 1rem;">P2: ${gameText("Pop", "Letupkan")} ${escapeHtml(target.name)}</span>
                ${streakBadge(state.p2Streak)}
                <button class="button-secondary icon-only-button" data-action="speak-balloon" aria-label="${saveData.settings.language === "en" ? "Hear letter" : "Dengar huruf"}">${gameIcon("sound")}</button>
              </div>
            </div>
            <div class="balloon-field">${renderBalloons(p2Options, "p2")}</div>
          </div>
        </div>
      `;
    } else {
      content = `
        <div class="mission-banner-container">
          <div class="mission-banner" style="display: flex; align-items: center; gap: 12px; justify-content: center;">
            <span class="prompt-small">${gameText("Pop", "Letupkan")} ${escapeHtml(target.name)}</span>
            ${streakBadge(state.streak)}
            <button class="button-secondary" data-action="speak-balloon">${gameIcon("sound")} ${saveData.settings.language === "en" ? "Hear Name" : "Dengar Nama"}</button>
          </div>
        </div>
        <div class="balloon-field">${renderBalloons(state.question.options)}</div>
      `;
    }

    const mission = `
      ${renderTimerBar()}
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[5], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Pop the balloon with the correct letter." : "Letupkan belon dengan huruf yang betul."}</p>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${gameMode !== "coop" ? streakBadge(state.streak) : ""}
          <span class="pill warn">${state.index + 1} / ${GameData.quizLength}</span>
        </div>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-6 balloon-panel balloon-hill-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[5], "shortTitle"), "", body, levelMenuButton("level6"));
  }
  function renderLevel7() {
    const state = ensureMemoryState();
    const renderCards = (list, wrongStateKey) => list.map(card => {
      const isWrong = state[wrongStateKey] && state[wrongStateKey].includes(card.id);
      return `
        <button class="memory-card ${card.matched || card.flipped ? "is-open" : ""} ${card.matched ? "is-matched" : ""} ${isWrong ? "is-wrong" : ""}" data-action="flip-memory-card" data-card-id="${card.id}">
          <span class="card-back"></span>
          <span class="card-front ${card.type === "letter" ? "jawi" : ""}">${escapeHtml(card.value)}</span>
        </button>
      `;
    }).join("");
    const grid = gameMode === "coop" 
      ? `<div class="coop-split-layout">
          <div class="p1-zone"><div class="zone-label player-p1-label">P1: ${state.p1Matches}</div><div class="zone-cards memory-board memory-market-board" style="min-height: 200px; padding: 15px;"><div class="memory-grid" style="gap: 10px;">${renderCards(state.p1Cards, "p1WrongPair")}</div></div></div>
          <div class="coop-divider"></div>
          <div class="p2-zone"><div class="zone-label player-p2-label">P2: ${state.p2Matches}</div><div class="zone-cards memory-board memory-market-board" style="min-height: 200px; padding: 15px;"><div class="memory-grid" style="gap: 10px;">${renderCards(state.p2Cards, "p2WrongPair")}</div></div></div>
         </div>` 
      : `<div class="memory-board memory-market-board"><div class="memory-grid">${renderCards(state.cards, "wrongPair")}</div></div>`;
    const progressLabel = gameMode === "coop"
      ? `P1: ${state.p1Matches} | P2: ${state.p2Matches}`
      : `${state.matches} / ${state.pairCount} ${gameText("pairs", "padanan")}`;

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[6], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Match each Jawi letter with its name." : "Padankan setiap huruf Jawi dengan namanya."}</p>
        </div>
        <span class="pill warn">${progressLabel}</span>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-7", mission, grid, feedbackText);
    return pageShell(getL(GameData.levels[6], "shortTitle"), "", body, levelMenuButton("level7"));
  }
  function renderLevel8() {
    const state = ensureOrderState();
    const totalChunks = Math.ceil(GameData.jawiLetters.length / 5);
    const progressText = saveData.settings.language === "en" 
      ? `Train ${state.chunkIndex + 1}/${totalChunks}` 
      : `Kereta Api ${state.chunkIndex + 1}/${totalChunks}`;

    const renderBank = (bank, selected, player) => {
      const isCorrect = player === "p1" ? state.p1ChunkCorrect : player === "p2" ? state.p2ChunkCorrect : false;
      const disabled = isCorrect || state.waiting;
      return bank.map(l => `
        <button class="drag-token ${selected === l ? "is-selected" : ""}" data-order-letter="${escapeHtml(l)}" data-action="select-order-letter" data-player="${player}" ${disabled ? "disabled" : ""}>
          <span class="jawi">${escapeHtml(l)}</span>
        </button>
      `).join("");
    };

    const renderSlots = (placed, player) => {
      const isCorrect = player === "p1" ? state.p1ChunkCorrect : player === "p2" ? state.p2ChunkCorrect : false;
      const disabled = isCorrect || state.waiting;
      return placed.map((l, i) => `
        <button class="train-slot ${l ? "is-filled" : ""} ${isCorrect ? "is-correct" : ""}" data-order-index="${i}" data-action="place-order-letter" data-player="${player}" ${disabled ? "disabled" : ""}>
          <span class="slot-number">${i+1}</span>
          <span class="jawi">${l ? escapeHtml(l) : ""}</span>
        </button>
      `).join("");
    };
    
    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="zone-label player-p1-label">P1: ${gameText("Train", "Kereta Api")}</div>
            <div class="token-bank">${renderBank(state.p1Bank, state.p1Selected, "p1")}</div>
            <div class="train-track railway-dispatch-track" dir="rtl">${renderSlots(state.p1Placed, "p1")}<div class="train-locomotive"></div></div>
            <button class="button-primary" data-action="check-order" data-player="p1" ${(state.p1ChunkCorrect || state.waiting) ? "disabled" : ""}>
              ${state.p1ChunkCorrect ? gameIcon("check") + " " + t("correct") : gameIcon("forward") + " " + gameText("Check P1", "Semak P1")}
            </button>
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="zone-label player-p2-label">P2: ${gameText("Train", "Kereta Api")}</div>
            <div class="token-bank">${renderBank(state.p2Bank, state.p2Selected, "p2")}</div>
            <div class="train-track railway-dispatch-track" dir="rtl">${renderSlots(state.p2Placed, "p2")}<div class="train-locomotive"></div></div>
            <button class="button-primary" data-action="check-order" data-player="p2" ${(state.p2ChunkCorrect || state.waiting) ? "disabled" : ""}>
              ${state.p2ChunkCorrect ? gameIcon("check") + " " + t("correct") : gameIcon("forward") + " " + gameText("Check P2", "Semak P2")}
            </button>
          </div>
        </div>
      `;
    } else {
      content = `
        <div class="token-bank">${renderBank(state.bank, state.selected, "")}</div>
        <div class="train-track railway-dispatch-track" dir="rtl">${renderSlots(state.placed, "")}<div class="train-locomotive"></div></div>
        <div class="action-row">
          <button class="button-primary" data-action="check-order" ${state.waiting ? "disabled" : ""}>${gameIcon("check")} ${gameText("Check Order", "Semak Urutan")}</button>
          <button class="button-secondary" data-action="reset-order" ${state.waiting ? "disabled" : ""}>${gameIcon("eraser")} ${t("reset")}</button>
        </div>
      `;
    }

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[7], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Put the letters in alphabet order." : "Susun huruf mengikut urutan abjad."}</p>
        </div>
        <span class="pill good">${progressText}</span>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-8 order-panel", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[7], "shortTitle"), "", body, levelMenuButton("level8"));
  }
  function renderLevel9() {
    const state = ensureBuildState();
    const target = state.target;
    const totalWords = GameData.words.length;
    const progressText = saveData.settings.language === "en"
      ? `Word ${state.wordIndex + 1}/${totalWords}`
      : `Perkataan ${state.wordIndex + 1}/${totalWords}`;

    const renderBank = (bank, player) => {
      const isCorrect = player === "p1" ? state.p1Correct : player === "p2" ? state.p2Correct : false;
      const selectedIndex = player === "p1" ? state.p1SelectedIndex : player === "p2" ? state.p2SelectedIndex : state.selectedIndex;
      const disabled = isCorrect || state.waiting;
      return bank.map((l, i) => `
        <button class="drag-token ${selectedIndex === i ? "is-selected" : ""}" data-build-index="${i}" data-action="select-build-letter" data-player="${player}" ${disabled ? "disabled" : ""}>
          <span class="jawi">${escapeHtml(l)}</span>
        </button>
      `).join("");
    };

    const renderSlots = (placed, player) => {
      const isCorrect = player === "p1" ? state.p1Correct : player === "p2" ? state.p2Correct : (state.waiting && gameMode !== "coop");
      const disabled = isCorrect || state.waiting;
      return placed.map((l, i) => `
        <button class="word-slot ${l ? "is-filled" : ""} ${isCorrect ? "is-correct" : ""}" data-build-slot="${i}" data-action="place-build-letter" data-player="${player}" ${disabled ? "disabled" : ""}>
          <span class="jawi">${l ? escapeHtml(l) : ""}</span>
        </button>
      `).join("");
    };
    
    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="picture-card"><span>${escapeHtml(target.icon)}</span><strong>${escapeHtml(getL(target, "picture"))}</strong></div>
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="zone-label player-p1-label">${gameText("P1 Builder", "Pembina P1")}</div>
            <div class="word-slots">${renderSlots(state.p1Placed, "p1")}</div>
            <div class="token-bank">${renderBank(state.p1Bank, "p1")}</div>
            <button class="button-primary" data-action="check-build-word" data-player="p1" ${(state.p1Correct || state.waiting) ? "disabled" : ""}>
              ${state.p1Correct ? gameIcon("check") + " " + t("correct") : gameIcon("forward") + " " + gameText("Check P1", "Semak P1")}
            </button>
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="zone-label player-p2-label">${gameText("P2 Builder", "Pembina P2")}</div>
            <div class="word-slots">${renderSlots(state.p2Placed, "p2")}</div>
            <div class="token-bank">${renderBank(state.p2Bank, "p2")}</div>
            <button class="button-primary" data-action="check-build-word" data-player="p2" ${(state.p2Correct || state.waiting) ? "disabled" : ""}>
              ${state.p2Correct ? gameIcon("check") + " " + t("correct") : gameIcon("forward") + " " + gameText("Check P2", "Semak P2")}
            </button>
          </div>
        </div>
      `;
    } else {
      content = `
        <div class="picture-card"><span>${escapeHtml(target.icon)}</span><strong>${escapeHtml(getL(target, "picture"))}</strong></div>
        <div class="word-slots">${renderSlots(state.placed, "")}</div>
        <div class="token-bank">${renderBank(state.bank, "")}</div>
        <div class="action-row">
          <button class="button-primary" data-action="check-build-word" ${state.waiting ? "disabled" : ""}>${gameIcon("check")} ${gameText("Check Word", "Semak Perkataan")}</button>
          <button class="button-secondary" data-action="reset-build-word" ${state.waiting ? "disabled" : ""}>${gameIcon("eraser")} ${t("reset")}</button>
        </div>
      `;
    }

    const mission = `
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[8], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? `Build the word for ${escapeHtml(getL(target, "picture"))} from right to left.` : `Bina perkataan untuk ${escapeHtml(getL(target, "picture"))} dari kanan ke kiri.`}</p>
        </div>
        <span class="pill good">${progressText}</span>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-9 word-build-panel word-workshop-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[8], "shortTitle"), "", body, levelMenuButton("level9"));
  }
  function renderLevel10() {
    const state = ensureReadWordState();
    const totalWords = GameData.words.length;
    const progressText = saveData.settings.language === "en" 
      ? `Word ${state.wordIndex + 1}/${totalWords}` 
      : `Perkataan ${state.wordIndex + 1}/${totalWords}`;

    const renderOptions = (options, targetId, answered, lastWrong, player) => {
      const disabled = answered || state.waiting;
      return options.map(w => `
        <button class="picture-option ${answered && w.id === targetId ? "is-correct" : ""} ${lastWrong === w.id ? "is-wrong" : ""}" data-action="answer-read-word" data-word-id="${w.id}" data-player="${player}" ${disabled ? "disabled" : ""}>
          <span>${escapeHtml(w.icon)}</span>
          <strong>${escapeHtml(getL(w, "picture"))}</strong>
        </button>
      `).join("");
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="zone-label player-p1-label" style="display: flex; align-items: center; justify-content: center; gap: 8px;">${gameText("Player 1", "Pemain 1")} ${streakBadge(state.p1Streak)}</div>
            <button class="big-word" data-action="speak-read-word" data-player="p1" ${state.waiting ? "disabled" : ""}><span class="jawi">${escapeHtml(state.p1Target.jawi)}</span><small>${escapeHtml(state.p1Target.roman)}</small></button>
            <div class="picture-grid">${renderOptions(state.p1Options, state.p1Target.id, state.p1Answered, state.p1LastWrong, "p1")}</div>
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="zone-label player-p2-label" style="display: flex; align-items: center; justify-content: center; gap: 8px;">${gameText("Player 2", "Pemain 2")} ${streakBadge(state.p2Streak)}</div>
            <button class="big-word" data-action="speak-read-word" data-player="p2" ${state.waiting ? "disabled" : ""}><span class="jawi">${escapeHtml(state.p2Target.jawi)}</span><small>${escapeHtml(state.p2Target.roman)}</small></button>
            <div class="picture-grid">${renderOptions(state.p2Options, state.p2Target.id, state.p2Answered, state.p2LastWrong, "p2")}</div>
          </div>
        </div>
      `;
    } else {
      content = `
        <button class="big-word" data-action="speak-read-word" ${state.waiting ? "disabled" : ""}><span class="jawi">${escapeHtml(state.target.jawi)}</span><small>${escapeHtml(state.target.roman)}</small></button>
        <div class="picture-grid">${renderOptions(state.options, state.target.id, state.answered, state.lastWrong, "")}</div>
      `;
    }

    const mission = `
      ${renderTimerBar()}
      <div class="activity-header">
        <div>
          <h2>${getL(GameData.levels[9], "title")}</h2>
          <p class="subtitle">${saveData.settings.language === "en" ? "Tap the word, then choose the matching picture." : "Ketik perkataan, kemudian pilih gambar yang sepadan."}</p>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${gameMode !== "coop" ? streakBadge(state.streak) : ""}
          <span class="pill good">${progressText}</span>
        </div>
      </div>
    `;
    const body = renderFitLevelPanel("fit-level-10 read-word-panel reading-library-game", mission, content, feedbackText);
    return pageShell(getL(GameData.levels[9], "shortTitle"), "", body, levelMenuButton("level10"));
  }
  function renderLevel11() {
    const state = ensureStoryState();
    const currentStory = getStories()[state.storyIndex];
    
    // Auto-update instructions dynamically if no interaction has occurred yet (handles language switches)
    const isEn = saveData.settings.language === "en";
    const storyTheme = currentStory.theme && GameData.wordThemes ? GameData.wordThemes[currentStory.theme] : null;
    const storyThemeBadge = storyTheme
      ? `<span class="story-theme-badge">${escapeHtml(storyTheme.icon)} ${escapeHtml(isEn ? storyTheme.title_en : storyTheme.title_ms)}</span>`
      : "";
    const storyMission = currentStory.mission_en || currentStory.mission_ms
      ? `<div class="story-mission"><span class="story-mission-icon">✦</span><span>${escapeHtml(isEn ? (currentStory.mission_en || currentStory.mission_ms) : (currentStory.mission_ms || currentStory.mission_en))}</span></div>`
      : "";
    const storyAudioLabel = storyAudioPlaying
      ? (isEn ? "Stop Story" : "Henti Cerita")
      : (isEn ? "Listen to Story" : "Dengar Cerita");
    if (state.storyReview) {
      const reviewTitle = isEn ? "Story Review" : "Ulang Kaji Cerita";
      const reviewLead = isEn
        ? "Great reading! Review these words before you continue."
        : "Bacaan hebat! Ulang kaji perkataan ini sebelum meneruskan.";
      const reviewHint = isEn
        ? "Tap a card to hear the word again."
        : "Ketik kad untuk mendengar perkataan sekali lagi.";
      const reviewProfileIds = [p1ProfileId, gameMode === "coop" ? p2ProfileId : null].filter(Boolean);
      const reviewWords = currentStory.words.map(word => {
        const needsReview = reviewProfileIds.some(profileId => storyWordNeedsReview(profileId, word.id));
        const reviewLabel = needsReview ? (isEn ? "Practice again" : "Latih lagi") : "";
        return `
          <button class="story-review-word ${needsReview ? "needs-review" : ""}" data-action="speak-review-word" data-word-roman="${escapeHtml(word.roman)}">
            <span class="jawi">${escapeHtml(word.jawi)}</span>
            <strong>${escapeHtml(word.roman)}</strong>
            <small>${escapeHtml(getL(word, "meaning"))}</small>
            ${reviewLabel ? `<span class="story-review-badge">${reviewLabel}</span>` : ""}
          </button>
        `;
      }).join("");
      const reviewBody = `
        ${renderStoryJourney("review")}<section class="activity-panel story-panel story-review-panel">
          <div class="story-review-hero">
            <span class="story-review-icon">${gameIcon("book")}</span>
            <div>
              <p class="eyebrow">${escapeHtml(isEn ? `Story ${state.storyIndex + 1} complete` : `Cerita ${state.storyIndex + 1} selesai`)}</p>
              <h2>${reviewTitle}</h2>
              <p class="subtitle">${escapeHtml(reviewLead)}</p>
            </div>
          </div>
          <div class="story-review-hint">${gameIcon("sound")} ${escapeHtml(reviewHint)}</div>
          <div class="story-review-word-grid">${reviewWords}</div>
          <button class="button-primary story-review-continue" data-action="continue-story-review">
            ${isEn ? "Continue Adventure" : "Teruskan Pengembaraan"} ${gameIcon("forward")}
          </button>
        </section>
      `;
      const reviewMission = renderAdvancedLevelMission(
        11,
        isEn ? "Review the words from the story before continuing." : "Ulang kaji perkataan daripada cerita sebelum meneruskan.",
        isEn ? `Story ${state.storyIndex + 1}/${getStories().length}` : `Cerita ${state.storyIndex + 1}/${getStories().length}`
      );
      const wrappedReviewBody = renderFitLevelPanel("fit-level-11 story-reader-panel story-review-mode story-house-game", reviewMission, reviewBody, isEn ? "Story review ready." : "Ulang kaji cerita sedia.");
      return pageShell(getL(GameData.levels[10], "shortTitle"), "", wrappedReviewBody, levelMenuButton("level11"));
    }
    if (!state.answered && !state.waiting && !state.p1Answered && !state.p2Answered && !state.lastWrong && !state.p1LastWrong && !state.p2LastWrong) {
      feedbackText = isEn 
        ? "Tap any word in the story to hear it. Answer the question below." 
        : "Ketik mana-mana perkataan dalam cerita untuk mendengarnya. Jawab soalan di bawah.";
    }

    const selectedIndex = state.selectedWordIndex !== undefined ? state.selectedWordIndex : 0;
    const selected = currentStory.words[selectedIndex] || currentStory.words[0];
    const words = currentStory.words.map((w, index) => `
      <button class="story-word ${index === selectedIndex ? "is-selected" : ""}" data-action="select-story-word" data-word-index="${index}">
        <span class="jawi">${escapeHtml(w.jawi)}</span>
      </button>
    `).join("");

    const renderChoices = (targetId, answered, lastWrong, player) => {
      const disabled = answered || state.waiting || (gameMode === "coop" && (player === "p1" ? state.p1Answered : state.p2Answered));
      return currentStory.question.choices.map(choiceId => {
        // Find word in current story first, then look in global GameData or storyWords
        const w = currentStory.words.find(x => x.id === choiceId) 
               || GameData.words.find(x => x.id === choiceId) 
               || GameData.storyWords.find(x => x.id === choiceId)
               || { id: choiceId, jawi: choiceId, roman: choiceId }; // fallback
        return `
          <button class="quiz-choice ${answered && w.id === targetId ? "is-correct" : ""} ${lastWrong === w.id ? "is-wrong" : ""}" data-action="answer-story" data-word-id="${w.id}" data-player="${player}" ${disabled ? "disabled" : ""}>
            <span class="jawi">${escapeHtml(w.jawi)}</span>
          </button>
        `;
      }).join("");
    };

    const progressText = isEn 
      ? `Story ${state.storyIndex + 1}/${getStories().length}` 
      : `Cerita ${state.storyIndex + 1}/${getStories().length}`;

    let quizHtml = "";
    if (gameMode === "coop") {
      quizHtml = `
        <div class="coop-split-layout">
          <div class="p1-zone">
            <div class="zone-label player-p1-label" style="display: flex; align-items: center; justify-content: center; gap: 8px;">${isEn ? "P1 Quiz" : "Kuiz P1"} ${streakBadge(state.p1Streak)}</div>
            <p class="subtitle" style="text-align:center;">${escapeHtml(isEn ? currentStory.question.text_en : currentStory.question.text_ms)}</p>
            <div class="quiz-options" style="grid-template-columns:1fr;">${renderChoices(state.p1Question.target, state.p1Answered, state.p1LastWrong, "p1")}</div>
          </div>
          <div class="coop-divider"></div>
          <div class="p2-zone">
            <div class="zone-label player-p2-label" style="display: flex; align-items: center; justify-content: center; gap: 8px;">${isEn ? "P2 Quiz" : "Kuiz P2"} ${streakBadge(state.p2Streak)}</div>
            <p class="subtitle" style="text-align:center;">${escapeHtml(isEn ? currentStory.question.text_en : currentStory.question.text_ms)}</p>
            <div class="quiz-options" style="grid-template-columns:1fr;">${renderChoices(state.p2Question.target, state.p2Answered, state.p2LastWrong, "p2")}</div>
          </div>
        </div>
      `;
    } else {
      quizHtml = `
        <p class="subtitle">${escapeHtml(isEn ? currentStory.question.text_en : currentStory.question.text_ms)}</p>
        <div class="quiz-options">${renderChoices(currentStory.question.target, state.answered, state.lastWrong, "")}</div>
      `;
    }

    const body = `
      ${renderStoryJourney("read")}<section class="activity-panel story-panel">
        <div class="activity-header">
          <div>
            <h2>${getL(GameData.levels[10], "title")} ${storyThemeBadge}</h2>
            
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            ${gameMode !== "coop" ? streakBadge(state.streak) : ""}
            <span class="pill good">${progressText}</span>
          </div>
        </div>
        ${storyMission}
        <div class="story-line">${words}</div>
        <div class="readout">
          <span class="jawi">${escapeHtml(selected.jawi)}</span>
          <h3>${escapeHtml(selected.roman)}</h3>
          <p class="subtitle">${escapeHtml(getL(selected, "meaning"))}</p>
          <button class="button-secondary" data-action="speak-story-word">${gameIcon("sound")} ${isEn ? "Hear Word" : "Dengar Perkataan"}</button>
          <button class="button-secondary story-audio-button" data-action="toggle-story-audio">${gameIcon("sound")} ${storyAudioLabel}</button>
        </div>
      </section>
      <section class="quiz-box">
        ${renderTimerBar()}
        <h3>${isEn ? "Story Question" : "Soalan Cerita"}</h3>
        ${quizHtml}
        <div class="feedback" style="margin-top:10px;">${escapeHtml(feedbackText)}</div>
      </section>
    `;
    const mission = renderAdvancedLevelMission(
      11,
      isEn ? "Read the story, listen to its words, then solve the clue." : "Baca cerita, dengar perkataannya, kemudian selesaikan petunjuk.",
      progressText,
      gameMode !== "coop" ? streakBadge(state.streak) : ""
    );
    const wrappedBody = renderFitLevelPanel("fit-level-11 story-reader-panel story-house-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[10], "shortTitle"), "", wrappedBody, levelMenuButton("level11"));
  }
  function renderLevel12() {
    const state = ensureAdventureState();
    const isEn = saveData.settings.language === "en";
    
    const renderQuest = (player) => {
      const pState = gameMode === "coop" ? (player === "p1" ? state.p1 : state.p2) : state;
      if (pState.index >= state.questions.length) return `<div class="quiz-box"><h3>${isEn ? "Done!" : "Selesai!"}</h3><p>${isEn ? "Waiting for friend..." : "Menunggu rakan..."}</p></div>`;
      const quest = state.questions[pState.index];
      
      let qHtml = "";
      if (quest.type === "hidden") {
        const letters = GameData.hiddenLetters.map(item => {
          const letter = GameData.basicLetters[item.letterIndex];
          const isFound = gameMode === "coop" ? (player === "p1" ? state.p1Found && state.p1Found.includes(item.id) : state.p2Found && state.p2Found.includes(item.id)) : state.foundIds && state.foundIds.includes(item.id);
          const isWrong = gameMode === "coop" ? (player === "p1" ? state.p1Wrong === item.id : state.p2Wrong === item.id) : state.wrongTap === item.id;
          return `<button class="hidden-letter ${isFound ? "is-found" : ""} ${isWrong ? "is-wrong" : ""}" style="left:${item.x}%; top:${item.y}%;" data-action="answer-adventure" data-value="${escapeHtml(letter.letter)}" data-hidden-id="${item.id}" data-player="${player}">${escapeHtml(letter.letter)}</button>`;
        }).join("");
        qHtml = `<div class="hidden-scene" style="min-height:300px;">
          <div class="garden-cloud" style="top: 10%; left: 5%; width: 120px; height: 40px; animation-duration: 45s;"></div>
          <div class="garden-cloud" style="top: 25%; left: 50%; width: 160px; height: 50px; animation-duration: 60s; opacity: 0.6;"></div>
          <div class="garden-tree" style="bottom: 10%; left: 15%;"></div>
          <div class="garden-tree" style="bottom: 30%; right: 10%; transform: scale(0.85);"></div>
          <div class="garden-tree" style="bottom: 15%; right: 35%; transform: scale(1.15);"></div>
          ${letters}
        </div>`;
      } else {
        const options = quest.options.map(opt => {
          const val = opt.value;
          const lbl = opt.label;
          const isJawi = opt.jawi;
          const className = pState.answered && val === quest.answer ? "is-correct" : pState.lastWrong === val ? "is-wrong" : "";
          return `<button class="quiz-choice ${className}" data-action="answer-adventure" data-value="${escapeHtml(val)}" data-player="${player}" ${pState.answered || pState.waiting ? "disabled" : ""}><span class="${isJawi ? "jawi" : ""}">${escapeHtml(lbl)}</span></button>`;
        }).join("");
        qHtml = `<div class="quiz-options" style="grid-template-columns:1fr;">${options}</div>`;
      }
      
      let audioBtn = "";
      if (quest.speakText) {
        audioBtn = `<div style="text-align:center; margin-bottom:15px;">
          <button class="button-secondary" data-action="speak-adventure-audio" data-speak-text="${escapeHtml(quest.speakText)}" ${pState.waiting ? "disabled" : ""}>${gameIcon("sound")} ${isEn ? "Hear Sound" : "Dengar Bunyi"}</button>
        </div>`;
      }

      return `
        <div class="quiz-box">
          ${renderTimerBar()}
          <div class="zone-label player-${player}-label" style="display: flex; align-items: center; justify-content: center; gap: 8px;">${isEn ? `P${player === "p1" ? "1" : "2"} Quest` : `Misi P${player === "p1" ? "1" : "2"}`} ${streakBadge(pState.streak)}</div>
          <p class="subtitle" style="text-align:center; font-size:1.2rem; font-weight:700;">${escapeHtml(isEn ? quest.prompt_en : quest.prompt_ms)}</p>
          ${audioBtn}
          ${qHtml}
        </div>
      `;
    };

    let content = "";
    if (gameMode === "coop") {
      content = `
        <div class="coop-split-layout">
          <div class="p1-zone">${renderQuest("p1")}</div>
          <div class="coop-divider"></div>
          <div class="p2-zone">${renderQuest("p2")}</div>
        </div>
      `;
    } else {
      if (state.index >= state.questions.length) {
        return ""; 
      }
      const quest = state.questions[state.index];
      let qHtml = "";
      if (quest.type === "hidden") {
        const letters = GameData.hiddenLetters.map(item => {
          const letter = GameData.basicLetters[item.letterIndex];
          const isFound = state.answered && letter.letter === quest.answer;
          const isWrong = state.lastWrong === item.id;
          return `<button class="hidden-letter ${isFound ? "is-found" : ""} ${isWrong ? "is-wrong" : ""}" style="left:${item.x}%; top:${item.y}%;" data-action="answer-adventure" data-value="${escapeHtml(letter.letter)}" data-hidden-id="${item.id}">${escapeHtml(letter.letter)}</button>`;
        }).join("");
        qHtml = `<div class="hidden-scene" style="min-height:300px;">
          <div class="garden-cloud" style="top: 10%; left: 5%; width: 120px; height: 40px; animation-duration: 45s;"></div>
          <div class="garden-cloud" style="top: 25%; left: 50%; width: 160px; height: 50px; animation-duration: 60s; opacity: 0.6;"></div>
          <div class="garden-tree" style="bottom: 10%; left: 15%;"></div>
          <div class="garden-tree" style="bottom: 30%; right: 10%; transform: scale(0.85);"></div>
          <div class="garden-tree" style="bottom: 15%; right: 35%; transform: scale(1.15);"></div>
          ${letters}
        </div>`;
      } else {
        const options = quest.options.map(opt => {
          const val = opt.value;
          const lbl = opt.label;
          const isJawi = opt.jawi;
          const className = state.answered && val === quest.answer ? "is-correct" : state.lastWrong === val ? "is-wrong" : "";
          return `<button class="quiz-choice ${className}" data-action="answer-adventure" data-value="${escapeHtml(val)}" ${state.answered || state.waiting ? "disabled" : ""}><span class="${isJawi ? "jawi" : ""}">${escapeHtml(lbl)}</span></button>`;
        }).join("");
        qHtml = `<div class="quiz-options">${options}</div>`;
      }

      let audioBtn = "";
      if (quest.speakText) {
        audioBtn = `<div style="text-align:center; margin-bottom:15px;">
          <button class="button-secondary" data-action="speak-adventure-audio" data-speak-text="${escapeHtml(quest.speakText)}" ${state.waiting ? "disabled" : ""}>${gameIcon("sound")} ${isEn ? "Hear Sound" : "Dengar Bunyi"}</button>
        </div>`;
      }

      content = `
        <div class="quiz-box">
          ${renderTimerBar()}
          <p class="subtitle" style="text-align:center; font-size:1.3rem; font-weight:700;">${escapeHtml(isEn ? quest.prompt_en : quest.prompt_ms)}</p>
          ${audioBtn}
          ${qHtml}
        </div>
      `;
    }

    const progressText = isEn 
      ? `Question ${Math.min(gameMode === 'coop' ? Math.max(state.p1.index, state.p2.index) + 1 : state.index + 1, 10)}/10` 
      : `Soalan ${Math.min(gameMode === 'coop' ? Math.max(state.p1.index, state.p2.index) + 1 : state.index + 1, 10)}/10`;

    const body = `
      <section class="activity-panel adventure-panel">
        <div class="activity-header">
          <div>
            <h2>${getL(GameData.levels[11], "title")}</h2>
            <p class="subtitle">${isEn ? "Final challenge!" : "Cabaran terakhir!"}</p>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            ${gameMode !== "coop" ? streakBadge(state.streak) : ""}
            <span class="pill good">${progressText}</span>
          </div>
        </div>
        ${content}
        <div class="feedback">${escapeHtml(feedbackText)}</div>
      </section>
    `;
    const mission = renderAdvancedLevelMission(
      12,
      isEn ? "Cross the bridge by solving a mixed Jawi challenge." : "Lintasi jambatan dengan menyelesaikan cabaran Jawi campuran.",
      progressText,
      gameMode !== "coop" ? streakBadge(state.streak) : ""
    );
    const wrappedBody = renderFitLevelPanel("fit-level-12 adventure-bridge-panel adventure-bridge-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[11], "shortTitle"), "", wrappedBody, levelMenuButton("level12"));
  }


  function renderLevel13() {
    const state = ensurePostOfficeState();
    const isEn = saveData.settings.language === "en";
    const target = state.target;
    const progressText = isEn
      ? "Delivery " + Math.min(state.wordIndex + 1, 5) + "/5"
      : "Penghantaran " + Math.min(state.wordIndex + 1, 5) + "/5";
    const mailboxes = state.options.map((word) => {
      const isCorrect = state.deliveredId === word.id;
      const isWrong = state.lastWrongId === word.id;
      return '<button class="post-mailbox ' +
        (isCorrect ? "is-correct" : "") + " " +
        (isWrong ? "is-wrong" : "") +
        '" data-action="deliver-postcard" data-word-id="' + escapeHtml(word.id) +
        '"' + ((!state.selectedId || state.waiting) ? " disabled" : "") + '>' +
        '<span class="mailbox-flag">' + (isCorrect ? "&#10003;" : "&#9993;") + '</span>' +
        '<span class="mailbox-door">' + escapeHtml(word.icon || "BOX") + '</span>' +
        '<strong>' + escapeHtml(getL(word, "picture")) + '</strong>' +
        '<small>' + (isCorrect ? (isEn ? "Delivered!" : "Dihantar!") : (isEn ? "Mailbox" : "Peti surat")) + '</small>' +
        '</button>';
    }).join("");
    const body = '<section class="activity-panel post-office-panel">' +
      '<div class="activity-header"><div>' +
        '<h2>' + getL(GameData.levels[12], "title") + '</h2>' +
        '<p class="subtitle">' + (isEn ? "A new letter has arrived!" : "Surat baharu telah tiba!") + '</p>' +
      '</div><div style="display:flex; align-items:center; gap:8px;">' +
        streakBadge(state.streak) + '<span class="pill good">' + progressText + '</span>' +
      '</div></div>' +
      '<div class="post-office-scene">' +
        '<div class="post-office-sky"><span class="post-office-sun">' + gameIcon("sun") + '</span><span class="post-office-cloud cloud-one"></span><span class="post-office-cloud cloud-two"></span></div>' +
        '<div class="post-office-counter">' +
          '<div class="post-office-sign">' + (isEn ? "MAIL &#9993; JAWI MAIL" : "POS &#9993; POS JAWI") + '</div>' +
          '<button class="postcard ' + (state.selectedId ? "is-picked" : "") + '" data-action="select-postcard"' + (state.waiting ? " disabled" : "") + '>' +
            '<span class="postcard-stamp">JAWI</span>' +
            '<span class="postcard-jawi">' + escapeHtml(target.jawi) + '</span>' +
            '<span class="postcard-roman">' + escapeHtml(target.roman) + '</span>' +
            '<span class="postcard-hint">' + (state.selectedId ? (isEn ? "Mail picked up - choose a mailbox" : "Surat diambil - pilih peti surat") : (isEn ? "Tap to pick up the mail" : "Ketik untuk ambil surat")) + '</span>' +
          '</button>' +
          '<button class="button-secondary post-audio-button" data-action="speak-postcard"' + (state.waiting ? " disabled" : "") + '>' + gameIcon("sound") + ' ' + (isEn ? "Hear the word" : "Dengar perkataan") + '</button>' +
        '</div>' +
        '<div class="post-mailbox-row">' + mailboxes + '</div>' +
      '</div>' +
      '<div class="feedback">' + escapeHtml(feedbackText) + '</div>' +
    '</section>';
    const mission = renderAdvancedLevelMission(
      13,
      isEn ? "Pick up the Jawi mail and deliver it to the matching mailbox." : "Ambil surat Jawi dan hantar ke peti surat yang sepadan.",
      progressText,
      streakBadge(state.streak)
    );
    const wrappedBody = renderFitLevelPanel("fit-level-13 post-office-game-panel post-office-finale-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[12], "shortTitle"), "", wrappedBody, levelMenuButton("level13"));
  }

  function renderLevel14() {
    const state = ensureWordForgeState();
    const isEn = saveData.settings.language === "en";
    const target = state.target || GameData.words[0];
    const targetChars = Array.from(target.jawi || "");
    const progressText = isEn ? "Forge " + Math.min(state.roundIndex + 1, 5) + "/5" : "Tempa " + Math.min(state.roundIndex + 1, 5) + "/5";
    const builtWord = state.answer.length ? state.answer.join("") : (isEn ? "Choose a tile to begin" : "Pilih keping untuk bermula");
    const tiles = (state.tiles || []).map((tile) => '<button class="forge-tile ' + (tile.used ? "is-used" : "") + ' ' + (state.lastWrongId === tile.id ? "is-wrong" : "") + '" data-action="forge-letter" data-tile-id="' + escapeHtml(tile.id) + '"' + ((tile.used || state.waiting) ? " disabled" : "") + '><span>' + escapeHtml(tile.character) + '</span></button>').join("");
    const slots = targetChars.map((character, index) => '<span class="forge-slot ' + (state.answer[index] ? "is-filled" : "") + '">' + (state.answer[index] ? escapeHtml(state.answer[index]) : "·") + '</span>').join("");
    const body = '<section class="activity-panel word-forge-panel">' +
      '<div class="activity-header"><div><h2>' + getL(GameData.levels[13], "title") + '</h2><p class="subtitle">' + (isEn ? "Light the village lantern by forging the word." : "Nyalakan tanglung kampung dengan menempa perkataan.") + '</p></div><div style="display:flex; align-items:center; gap:8px;">' + streakBadge(state.streak) + '<span class="pill good">' + progressText + '</span></div></div>' +
      '<div class="word-forge-scene">' +
        '<div class="forge-sky" aria-hidden="true"><span class="forge-moon">' + gameIcon("moon") + '</span><span class="forge-star forge-star-one">' + gameIcon("sparkle") + '</span><span class="forge-star forge-star-two">' + gameIcon("sparkle") + '</span></div>' +
        '<div class="forge-lantern ' + (state.waiting ? "is-lit" : "") + '"><span class="forge-lantern-glow"></span><span class="forge-lantern-icon">' + gameIcon("lantern") + '</span><strong>' + (state.waiting ? (isEn ? "Word forged!" : "Perkataan ditempa!") : (isEn ? "Village lantern" : "Tanglung kampung")) + '</strong></div>' +
        '<div class="forge-target-card"><span class="forge-target-icon">' + escapeHtml(target.icon || "★") + '</span><div><span class="forge-target-label">' + (isEn ? "Build the word for" : "Bina perkataan untuk") + '</span><h3>' + escapeHtml(getL(target, "meaning")) + '</h3><p>' + escapeHtml(getL(target, "picture")) + ' · ' + escapeHtml(target.roman) + '</p></div><button class="button-secondary forge-speak" data-action="forge-speak-word"' + (state.waiting ? " disabled" : "") + '>' + gameIcon("sound") + ' ' + (isEn ? "Hear" : "Dengar") + '</button></div>' +
        '<div class="forge-workbench"><div class="forge-instruction">' + (isEn ? "Tap the next letter in the word" : "Ketik huruf seterusnya dalam perkataan") + '</div><div class="forge-answer" dir="rtl" aria-live="polite">' + escapeHtml(builtWord) + '</div><div class="forge-slots" dir="rtl">' + slots + '</div><div class="forge-tile-grid" dir="rtl">' + tiles + '</div><button class="button-secondary forge-reset" data-action="forge-reset-answer"' + ((!state.answer.length || state.waiting) ? " disabled" : "") + '>' + gameIcon("undo") + ' ' + (isEn ? "Undo last tile" : "Undur keping terakhir") + '</button></div>' +
      '</div><div class="feedback">' + escapeHtml(feedbackText) + '</div></section>';
    const mission = renderAdvancedLevelMission(
      14,
      isEn ? "Forge the word tile by tile to light the village lantern." : "Tempa perkataan satu demi satu untuk menyalakan tanglung kampung.",
      progressText,
      streakBadge(state.streak)
    );
    const wrappedBody = renderFitLevelPanel("fit-level-14 word-forge-game-panel word-forge-finale-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[13], "shortTitle"), "", wrappedBody, levelMenuButton("level14"));
  }

  function renderLevel15() {
    const state = ensureSentenceGardenState();
    const isEn = saveData.settings.language === "en";
    const target = state.target || (GameData.sentenceMissions || [])[0];
    const progressText = isEn ? "Garden " + Math.min(state.roundIndex + 1, 5) + "/5" : "Taman " + Math.min(state.roundIndex + 1, 5) + "/5";
    const answerWords = (state.answer || []).map((id) => (state.tiles || []).find((tile) => tile.id === id)).filter(Boolean);
    const answerJawi = answerWords.length ? answerWords.map((word) => word.jawi).join(" ") : (isEn ? "Choose the first word" : "Pilih perkataan pertama");
    const slots = target.words.map((word, index) => '<span class="sentence-slot ' + (answerWords[index] ? "is-filled" : "") + '">' + (answerWords[index] ? escapeHtml(answerWords[index].jawi) : "·") + '</span>').join("");
    const tiles = (state.tiles || []).map((tile) => '<button class="sentence-tile ' + (tile.used ? "is-used" : "") + ' ' + (state.lastWrongId === tile.id ? "is-wrong" : "") + '" data-action="sentence-word" data-tile-id="' + escapeHtml(tile.id) + '"' + ((tile.used || state.waiting) ? " disabled" : "") + '><span class="sentence-tile-jawi">' + escapeHtml(tile.jawi) + '</span><small>' + escapeHtml(tile.roman) + '</small></button>').join("");
    const body = '<section class="activity-panel sentence-garden-panel">' +
      '<div class="activity-header"><div><h2>' + getL(GameData.levels[14], "title") + '</h2><p class="subtitle">' + (isEn ? "Grow a complete sentence in the Jawi garden." : "Tumbuhkan ayat lengkap di taman Jawi.") + '</p></div><div style="display:flex; align-items:center; gap:8px;">' + streakBadge(state.streak) + '<span class="pill good">' + progressText + '</span></div></div>' +
      '<div class="sentence-garden-scene">' +
        '<div class="garden-sun" aria-hidden="true">' + gameIcon("sun") + '</div><div class="garden-flower garden-flower-one" aria-hidden="true">' + gameIcon("flower") + '</div><div class="garden-flower garden-flower-two" aria-hidden="true">' + gameIcon("flower") + '</div>' +
        '<div class="sentence-prompt-card"><span class="sentence-prompt-icon">' + escapeHtml(target.icon || "✦") + '</span><div><span class="sentence-prompt-label">' + (isEn ? "Mission clue" : "Petunjuk misi") + '</span><h3>' + escapeHtml(isEn ? target.prompt_en : target.prompt_ms) + '</h3></div><button class="button-secondary sentence-speak" data-action="sentence-speak"' + (state.waiting ? " disabled" : "") + '>' + gameIcon("sound") + ' ' + (isEn ? "Hear sentence" : "Dengar ayat") + '</button></div>' +
        '<div class="sentence-workbench"><div class="sentence-instruction">' + (isEn ? "Tap the next word in the sentence" : "Ketik perkataan seterusnya dalam ayat") + '</div><div class="sentence-answer" dir="rtl" aria-live="polite">' + escapeHtml(answerJawi) + '</div><div class="sentence-slots" dir="rtl">' + slots + '</div><div class="sentence-tile-grid" dir="rtl">' + tiles + '</div><button class="button-secondary sentence-reset" data-action="sentence-reset"' + ((!state.answer.length || state.waiting) ? " disabled" : "") + '>' + gameIcon("undo") + ' ' + (isEn ? "Undo last word" : "Undur perkataan terakhir") + '</button>' + (state.waiting ? '<p class="sentence-complete-reading" dir="ltr">' + escapeHtml(target.roman) + '</p>' : '') + '</div>' +
      '</div><div class="feedback">' + escapeHtml(feedbackText) + '</div></section>';
    const mission = renderAdvancedLevelMission(
      15,
      isEn ? "Grow a complete sentence by choosing each word in order." : "Tumbuhkan ayat lengkap dengan memilih setiap perkataan mengikut urutan.",
      progressText,
      streakBadge(state.streak)
    );
    const wrappedBody = renderFitLevelPanel("fit-level-15 sentence-garden-game-panel sentence-garden-finale-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[14], "shortTitle"), "", wrappedBody, levelMenuButton("level15"));
  }

  function renderLevel16() {
    const state = ensureStorySequencerState();
    const isEn = saveData.settings.language === "en";
    const target = state.target || (GameData.storySequences || [])[0];
    const progressText = isEn ? "Bridge " + Math.min(state.roundIndex + 1, 4) + "/4" : "Jambatan " + Math.min(state.roundIndex + 1, 4) + "/4";
    const answerTiles = (state.answer || []).map((id) => (state.tiles || []).find((tile) => tile.id === id)).filter(Boolean);
    const answerMarkup = answerTiles.length ? answerTiles.map((tile, index) => '<div class="story-order-item"><span>' + (index + 1) + '</span><strong dir="rtl">' + escapeHtml(tile.jawi) + '</strong><small>' + escapeHtml(tile.roman) + '</small></div>').join("") : '<div class="story-order-empty">' + (isEn ? "Choose the first scene" : "Pilih adegan pertama") + '</div>';
    const cards = (state.tiles || []).map((tile) => '<button class="story-sequence-card ' + (tile.used ? "is-used" : "") + ' ' + (state.lastWrongId === tile.id ? "is-wrong" : "") + '" data-action="story-sequence-card" data-tile-id="' + escapeHtml(tile.id) + '"' + ((tile.used || state.waiting) ? " disabled" : "") + '><span dir="rtl">' + escapeHtml(tile.jawi) + '</span><small>' + escapeHtml(tile.roman) + '</small></button>').join("");
    const storyRoman = target.sentences.map((sentence) => sentence.roman).join(" ");
    const body = renderStoryJourney("sequence") + '<section class="activity-panel story-sequencer-panel">' +
      '<div class="activity-header"><div><h2>' + getL(GameData.levels[15], "title") + '</h2><p class="subtitle">' + (isEn ? "Put the story scenes in order and cross the bridge." : "Susun adegan cerita dan lintasi jambatan.") + '</p></div><div style="display:flex; align-items:center; gap:8px;">' + streakBadge(state.streak) + '<span class="pill good">' + progressText + '</span></div></div>' +
      '<div class="story-sequencer-scene"><div class="bridge-sky" aria-hidden="true"><span class="bridge-cloud bridge-cloud-one"></span><span class="bridge-cloud bridge-cloud-two"></span><span class="bridge-lantern">' + gameIcon("lantern") + '</span></div>' +
        '<div class="story-sequence-prompt"><span class="story-sequence-icon">' + escapeHtml(target.icon || "✦") + '</span><div><span>' + (isEn ? "Story mission" : "Misi cerita") + '</span><h3>' + escapeHtml(isEn ? target.prompt_en : target.prompt_ms) + '</h3></div><button class="button-secondary story-sequence-speak" data-action="story-sequence-speak"' + (state.waiting ? " disabled" : "") + '>' + gameIcon("sound") + ' ' + (isEn ? "Hear story" : "Dengar cerita") + '</button></div>' +
        '<div class="story-order-rail"><div class="story-order-label">' + (isEn ? "Your story path" : "Laluan cerita anda") + '</div><div class="story-order-list">' + answerMarkup + '</div></div>' +
        '<div class="story-sequence-cards" dir="rtl">' + cards + '</div>' +
        (state.waiting ? '<p class="story-sequence-reading" dir="ltr">' + escapeHtml(storyRoman) + '</p>' : '') +
        '<button class="button-secondary story-sequence-reset" data-action="story-sequence-reset"' + ((!state.answer.length || state.waiting) ? " disabled" : "") + '>' + gameIcon("undo") + ' ' + (isEn ? "Undo last scene" : "Undur adegan terakhir") + '</button>' +
      '</div><div class="feedback">' + escapeHtml(feedbackText) + '</div></section>';
    const mission = renderAdvancedLevelMission(
      16,
      isEn ? "Put the story scenes in order and guide them across the bridge." : "Susun adegan cerita dan bimbingnya merentasi jambatan.",
      progressText,
      streakBadge(state.streak)
    );
    const wrappedBody = renderFitLevelPanel("fit-level-16 story-bridge-game-panel story-bridge-finale-game", mission, body, feedbackText);
    return pageShell(getL(GameData.levels[15], "shortTitle"), "", wrappedBody, levelMenuButton("level16"));
  }  // --- Core Game Logic ---

  function nextLevelForProfile(profile) {
    const completed = new Set((profile && profile.completedLevels) || []);
    return GameData.levels.find((level, index) => !completed.has(level.id) && (index === 0 || completed.has(GameData.levels[index - 1].id)))?.id || GameData.levels[0]?.id;
  }

  function openLevel(levelId) {
    const returnScreen = screen === "worldMap" ? "worldMap" : "levelSelect";
    setScreen("levelIntro", { levelId, returnScreen });
  }

  function startLevel(levelId, options = {}) {
    calmPracticeMode = Boolean(options.calmPractice && gameMode !== "coop");
    if (calmPracticeMode) challengeMode = false;
    feedbackText = saveData.settings.language === "en" ? "Your mission is ready." : "Misi anda sudah sedia.";
    beginLearningSession(levelId);
    letterFormsOpen = false;
    resetSessionTally();
    sessionStickers = [];
    levelState[levelId] = null;
    setScreen(levelId);
  }

  function finishStage(levelId, stageId, p1Marks, p2Marks) {
    const p1 = saveData.profiles[p1ProfileId];
    const p2 = (gameMode === "coop" && p2ProfileId) ? saveData.profiles[p2ProfileId] : null;

    if (calmPracticeMode && !p2) {
      finishLearningSession(levelId, stageId, 0, 0, null);
      persist();
      calmPracticeMode = false;
      setScreen("complete", { levelId, p1Marks: 0, p2Marks: 0, unlockedLevel: null, practice: true });
      speak("Well done.");
      return;
    }

    const result = GameStorage.completeStage(p1, levelId, stageId, p1Marks);
    const p1StarResult = GameStorage.recordStars(p1, levelId, starsFromTally(sessionTally.p1));
    let p2StarResult = null;
    if (p2) {
      GameStorage.completeStage(p2, levelId, stageId, p2Marks || 0);
      p2StarResult = GameStorage.recordStars(p2, levelId, starsFromTally(sessionTally.p2));
    }
    const completedChapter = (GameData.worldChapters || []).find((chapter) => {
      const chapterLevels = chapter.levelIds || [];
      return chapterLevels[chapterLevels.length - 1] === levelId && chapterLevels.every((id) => (p1.completedLevels || []).includes(id));
    });
    const chapterComplete = Boolean(completedChapter && !result.alreadyCompletedStage);

    finishLearningSession(levelId, stageId, p1Marks, p2Marks, p2);
    persist();

    // Check level achievements
    if (levelId === "level1") {
      awardBadge(p1ProfileId, "first_steps");
      if (p2) awardBadge(p2ProfileId, "first_steps");
    } else if (levelId === "level3") {
      awardBadge(p1ProfileId, "calligrapher");
      if (p2) awardBadge(p2ProfileId, "calligrapher");
    } else if (levelId === "level4") {
      awardBadge(p1ProfileId, "puzzle_master");
      if (p2) awardBadge(p2ProfileId, "puzzle_master");
    } else if (levelId === "level6") {
      awardBadge(p1ProfileId, "balloon_buster");
      if (p2) awardBadge(p2ProfileId, "balloon_buster");
    } else if (levelId === "level11") {
      awardBadge(p1ProfileId, "story_reader");
      awardBadge(p1ProfileId, "story_pathfinder");
      if (p2) awardBadge(p2ProfileId, "story_reader");
      if (p2) awardBadge(p2ProfileId, "story_pathfinder");
    } else if (levelId === "level12") {
      awardBadge(p1ProfileId, "jawi_champion");
      if (p2) awardBadge(p2ProfileId, "jawi_champion");
    } else if (levelId === "level13") {
      awardBadge(p1ProfileId, "mail_carrier");
    }    checkAndAwardAchievements(p1ProfileId);
    if (p2) checkAndAwardAchievements(p2ProfileId);

    setScreen("complete", {
      levelId, p1Marks, p2Marks, unlockedLevel: result.unlockedLevel, firstCompletion: !result.alreadyCompletedStage, chapterComplete,
      p1Stars: starsFromTally(sessionTally.p1), p1BestStars: p1StarResult.best, p1StarsImproved: p1StarResult.improved && p1StarResult.previous > 0,
      p2Stars: p2StarResult ? starsFromTally(sessionTally.p2) : 0
    });
    speak("Well done.");
  }

  // Missions 1-2: the first wrong tap dims that choice and keeps the question open;
  // a second wrong tap reveals the answer. First-try answers keep full marks and streak.
  function applyLetterQuizAnswer(pState, letter, profileId, playerLabel) {
    if (pState.answered) return;
    const answer = pState.question.answer;
    const isCorrect = letter === answer.letter;
    const isEn = saveData.settings.language === "en";
    const prefix = playerLabel ? playerLabel + ": " : "";
    pState.triedLetters = pState.triedLetters || [];
    if (isCorrect) {
      pState.answered = true;
      pState.lastWrong = null;
      if (pState.triedLetters.length === 0) {
        recordLetterAnswer(profileId, answer.letter, true);
        pState.marks += 10;
        updateStreak(pState, true, playerLabel);
      } else {
        pState.marks += 5;
        feedbackText = isEn ? `${prefix}Well done! You found ${answer.name}.` : `${prefix}Syabas! Kamu jumpa ${answer.name}.`;
        playUiSound("correct");
      }
      speak("Good job");
      return;
    }
    if (pState.triedLetters.includes(letter)) return;
    pState.triedLetters.push(letter);
    if (pState.triedLetters.length === 1) {
      recordLetterAnswer(profileId, answer.letter, false);
      updateStreak(pState, false, playerLabel);
      feedbackText = isEn ? `${prefix}Almost! Listen again and try once more.` : `${prefix}Hampir! Dengar sekali lagi dan cuba semula.`;
      setTimeout(() => speak(answer.name), 350);
      return;
    }
    pState.answered = true;
    pState.lastWrong = letter;
    playUiSound("wrong");
    feedbackText = isEn ? `${prefix}This is ${answer.name}. Let's try the next one!` : `${prefix}Ini huruf ${answer.name}. Jom cuba yang seterusnya!`;
    setTimeout(() => speak(answer.name), 350);
  }

  function answerLetterQuiz(state, levelId, letter) {
    if (state.answered) return;
    const firstTry = !(state.triedLetters || []).length;
    if (detectiveFocus && detectiveFocus.letter === state.question.answer.letter) {
      detectiveFocus.used = true;
      if (firstTry && letter === state.question.answer.letter) resolveDetectiveClue(p1ProfileId, detectiveFocus.letter);
    }
    applyLetterQuizAnswer(state, letter, p1ProfileId, "");
    render();
  }

  function nextLetterQuiz(state, levelId, stageId) {
    state.index++;
    if (state.index >= GameData.quizLength) { finishStage(levelId, stageId, state.marks, 0); return; }
    state.question = makeLetterQuestion();
    state.answered = false;
    state.lastWrong = null;
    state.triedLetters = [];
    render();
  }

  function updateTraceAccuracyBadge(acc) {
    const badge = document.getElementById("traceAccuracyBadge");
    if (!badge) return;
    const isEn = saveData.settings.language === "en";
    if (acc >= 70) {
      badge.className = "trace-badge trace-passed";
      badge.textContent = isEn ? `Accuracy: ${acc}% ✓ Passed (>= 70%)` : `Ketepatan: ${acc}% ✓ Lulus (>= 70%)`;
    } else {
      badge.className = "trace-badge trace-low";
      badge.textContent = isEn ? `Accuracy: ${acc}% (Target: 70%)` : `Ketepatan: ${acc}% (Sasaran: 70%)`;
    }
  }

  function calculateTraceAccuracy(state) {
    if (!state || !state.targetCanvas || !state.userCanvas || !state.targetTotalPixels) return 0;
    const tData = state.targetCanvas.getContext("2d").getImageData(0, 0, 900, 420).data;
    const uData = state.userCtx.getImageData(0, 0, 900, 420).data;
    let hitPixels = 0;
    let userTotalPixels = 0;
    for (let i = 3; i < tData.length; i += 16) {
      const isUser = uData[i] > 20;
      const isTarget = tData[i] > 20;
      if (isUser) userTotalPixels++;
      if (isUser && isTarget) hitPixels++;
    }
    const coverage = (hitPixels / state.targetTotalPixels) * 100;
    // Scale coverage so tracing the full shape cleanly scores 85%-100%
    let finalAcc = Math.min(100, Math.round(coverage * 1.15));
    // Apply penalty only if the player scribbles wildly across the canvas (> 2.2x target size)
    if (userTotalPixels > state.targetTotalPixels * 2.2) {
      const excessRatio = (userTotalPixels - state.targetTotalPixels * 2.2) / state.targetTotalPixels;
      finalAcc = Math.max(0, Math.round(finalAcc - excessRatio * 35));
    }
    state.accuracy = finalAcc;
    return finalAcc;
  }

  async function setupTraceCanvas() {
    const canvas = document.getElementById("traceCanvas");
    if (!canvas) return;
    // Canvas text does not repaint when a font arrives. Build the guide and
    // scoring mask only after the same bundled font is ready for both.
    if (document.fonts) {
      try { await document.fonts.load("700 270px 'Noto Naskh Arabic'"); }
      catch (_) { /* Keep tracing available with the existing serif fallback. */ }
      if (canvas !== document.getElementById("traceCanvas")) return;
    }
    const state = ensureTraceState();
    const item = GameData.traceLetters[state.letterIndex] || GameData.jawiLetters[0];
    const ctx = canvas.getContext("2d");
    canvas.width = 900;
    canvas.height = 420;

    // Draw Target Guide Letter on Visible Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.font = "700 270px 'Noto Naskh Arabic', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(234, 179, 8, 0.25)";
    ctx.fillText(item.letter, 450, 220);
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(217, 119, 6, 0.7)";
    ctx.strokeText(item.letter, 450, 220);
    ctx.restore();

    // Create Offscreen Target Mask Canvas (exact letter shape)
    const targetCanvas = document.createElement("canvas");
    targetCanvas.width = 900;
    targetCanvas.height = 420;
    const tCtx = targetCanvas.getContext("2d");
    tCtx.font = "700 270px 'Noto Naskh Arabic', serif";
    tCtx.textAlign = "center";
    tCtx.textBaseline = "middle";
    tCtx.fillStyle = "#000";
    tCtx.fillText(item.letter, 450, 220);

    const targetData = tCtx.getImageData(0, 0, 900, 420).data;
    let targetTotalPixels = 0;
    for (let i = 3; i < targetData.length; i += 16) {
      if (targetData[i] > 20) targetTotalPixels++;
    }
    state.targetCanvas = targetCanvas;
    state.targetTotalPixels = Math.max(1, targetTotalPixels);

    // Create Offscreen User Mask Canvas
    const userCanvas = document.createElement("canvas");
    userCanvas.width = 900;
    userCanvas.height = 420;
    state.userCanvas = userCanvas;
    state.userCtx = userCanvas.getContext("2d");
    state.userCtx.lineCap = "round";
    state.userCtx.lineJoin = "round";
    state.userCtx.lineWidth = 44;
    state.userCtx.strokeStyle = "#000";
    state.accuracy = state.accuracy || 0;
    updateTraceAccuracyBadge(state.accuracy);

    let isDrawing = false;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 34;
    ctx.strokeStyle = "#1E293B";

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const point = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      const clientX = point && point.clientX;
      const clientY = point && point.clientY;
      if (!Number.isFinite(clientX) || !Number.isFinite(clientY) || !rect.width || !rect.height) return null;

      // The tablet layout uses object-fit: contain. Its visible drawing bitmap
      // can therefore be letterboxed inside the canvas element; map touch input
      // to that painted area, not to the entire CSS box.
      const style = window.getComputedStyle(canvas);
      const objectFit = style.objectFit || "fill";
      const canvasRatio = canvas.width / canvas.height;
      const boxRatio = rect.width / rect.height;
      let paintedWidth = rect.width;
      let paintedHeight = rect.height;
      let offsetX = 0;
      let offsetY = 0;

      if (objectFit === "contain") {
        if (boxRatio > canvasRatio) {
          paintedHeight = rect.height;
          paintedWidth = paintedHeight * canvasRatio;
          offsetX = (rect.width - paintedWidth) / 2;
        } else {
          paintedWidth = rect.width;
          paintedHeight = paintedWidth / canvasRatio;
          offsetY = (rect.height - paintedHeight) / 2;
        }
      }

      const localX = clientX - rect.left - offsetX;
      const localY = clientY - rect.top - offsetY;
      if (localX < 0 || localY < 0 || localX > paintedWidth || localY > paintedHeight) return null;
      return { x: localX * (canvas.width / paintedWidth), y: localY * (canvas.height / paintedHeight) };
    }

    const startDraw = (e) => {
      e.preventDefault();
      const pos = getPos(e);
      if (!pos) return;
      isDrawing = true;
      if (e.pointerId !== undefined && canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      state.userCtx.beginPath();
      state.userCtx.moveTo(pos.x, pos.y);
    };

    const moveDraw = (e) => {
      if (!isDrawing) return;
      e.preventDefault();
      const pos = getPos(e);
      if (!pos) return;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      state.userCtx.lineTo(pos.x, pos.y);
      state.userCtx.stroke();
    };

    const endDraw = (e) => {
      if (!isDrawing) return;
      isDrawing = false;
      if (e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      const acc = calculateTraceAccuracy(state);
      updateTraceAccuracyBadge(acc);
    };

    if (window.PointerEvent) {
      canvas.onpointerdown = startDraw;
      canvas.onpointermove = moveDraw;
      canvas.onpointerup = endDraw;
      canvas.onpointercancel = endDraw;
      canvas.ontouchstart = null;
      canvas.ontouchmove = null;
      canvas.ontouchend = null;
    } else {
      canvas.ontouchstart = startDraw;
      canvas.ontouchmove = moveDraw;
      canvas.ontouchend = endDraw;
    }
  }

  function placePuzzlePiece(slot) {
    const state = ensurePuzzleState();
    if (state.waiting) return;
    if (!state.selected) {
      feedbackText = gameText("Choose a puzzle piece first.", "Pilih kepingan teka-teki dahulu.");
      render();
      return;
    }
    if (state.selected === slot) {
      state.placed[slot] = true;
      recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
      state.selected = null;
      feedbackText = gameText("Good job! That piece fits.", "Bagus! Kepingan itu sepadan.");
      if (["head", "body", "dot"].every((piece) => state.placed[piece])) {
        state.waiting = true;
        state.marks += 10;
        feedbackText = saveData.settings.language === "en" ? "Congratulations! Puzzle complete!" : "Tahniah! Teka-teki selesai!";
        render();
        setTimeout(() => {
          state.index++;
          if (state.index >= 5) {
            finishStage("level4", "letter-puzzle", state.marks, 0);
          } else {
            const getTarget = (idx) => {
              const name = PUZZLE_LETTERS[idx] || "Ba";
              return GameData.jawiLetters.find(l => l.name === name) || GameData.jawiLetters[1];
            };
            state.target = getTarget(state.index);
            state.placed = {};
            state.selected = null;
            state.pieces = shuffle(["head", "body", "dot"]);
            state.waiting = false;
            feedbackText = gameText("Assemble the Jawi letter.", "Cantumkan huruf Jawi.");
            render();
          }
        }, 1500);
      } else {
        render();
      }
    } else {
      feedbackText = gameText("Try again! Match the piece name to the slot.", "Cuba lagi! Padankan nama kepingan dengan ruangnya.");
      recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
      speak("Try again");
      render();
    }
  }

  function handleHiddenTap(hiddenId) {
    const state = ensureHiddenState();
    if (state.waiting) return;
    const item = GameData.hiddenLetters.find((hidden) => hidden.id === hiddenId);
    const targetIndex = state.targets[state.index];
    if (!item || state.foundIds.includes(hiddenId)) return;
    
    if (item.letterIndex === targetIndex) {
      state.foundIds.push(hiddenId);
      recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
      state.marks += 10;
      state.waiting = true;
      feedbackText = gameText("Good job! You found it.", "Bagus! Anda menjumpainya.");
      render();
      setTimeout(() => {
        state.index += 1;
        state.waiting = false;
        if (state.index >= state.targets.length) {
          finishStage("level5", "hidden-letter", state.marks, 0);
        } else {
          render();
        }
      }, 1500);
    } else {
      feedbackText = gameText("Try again! Look for the asked letter.", "Cuba lagi! Cari huruf yang diminta.");
      recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
      speak("Try again");
      state.wrongTap = hiddenId;
      render();
      setTimeout(() => {
        if (state.wrongTap === hiddenId) {
          state.wrongTap = null;
          render();
        }
      }, 500);
    }
  }

  function handleBalloonPop(letter, player) {
    const state = ensureBalloonState();
    if (state.waiting) return;
    const isCorrect = letter === state.question.answer.letter;
    if (gameMode === "coop" && player) {
      const popKey = player === "p1" ? "p1Popped" : "p2Popped";
      const wrongKey = player === "p1" ? "p1Wrong" : "p2Wrong";
      const marksKey = player === "p1" ? "p1Marks" : "p2Marks";
      const streakKey = player === "p1" ? "p1Streak" : "p2Streak";
      const maxStreakKey = player === "p1" ? "p1MaxStreak" : "p2MaxStreak";
      if (state[popKey]) return;
      recordLetterAnswer(player === "p2" ? p2ProfileId : p1ProfileId, state.question.answer.letter, isCorrect);
      if (isCorrect) {
        state[popKey] = true;
        state[marksKey] += 10;
        
        if (!state[wrongKey]) {
          const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
          updateStreak(tempState, true, player.toUpperCase());
          state[marksKey] = tempState.marks;
          state[streakKey] = tempState.streak;
          state[maxStreakKey] = tempState.maxStreak;
        }
        
        speak("Pop");
        if (state.p1Popped && state.p2Popped) {
          state.waiting = true;
          setTimeout(() => {
            state.waiting = false; state.index++;
            state.p1Wrong = null; state.p2Wrong = null;
            if (state.index >= GameData.quizLength) { finishStage("level6", "balloon-pop", state.p1Marks, state.p2Marks); }
            else { state.question = makeLetterQuestion(); state.p1Popped = false; state.p2Popped = false; render(); }
          }, 1500);
        }
      } else {
        const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
        updateStreak(tempState, false, player.toUpperCase());
        state[streakKey] = tempState.streak;
        
        speak("Try again");
        state[wrongKey] = letter;
        setTimeout(() => {
          if (state[wrongKey] === letter) { state[wrongKey] = null; render(); }
        }, 500);
      }
    } else {
      recordLetterAnswer(p1ProfileId, state.question.answer.letter, isCorrect);
      if (isCorrect) {
        state.popped.push(letter);
        state.marks += 10;
        
        if (!state.wrongTap) {
          updateStreak(state, true, "");
        }
        
        state.index++; state.waiting = true;
        speak("Pop");
        setTimeout(() => {
          state.waiting = false;
          state.wrongTap = null;
          if (state.index >= GameData.quizLength) { finishStage("level6", "balloon-pop", state.marks, 0); }
          else { state.question = makeLetterQuestion(); state.popped = []; render(); }
        }, 1500);
      } else {
        updateStreak(state, false, "");
        speak("Try again");
        state.wrongTap = letter;
        setTimeout(() => {
          if (state.wrongTap === letter) { state.wrongTap = null; render(); }
        }, 500);
      }
    }
    render();
  }

  function flipMemoryCard(cardId) {
    const state = ensureMemoryState();
    if (state.waiting) return;
    
    if (gameMode === "coop") {
      const player = cardId.startsWith("p1-") ? "p1" : "p2";
      const cards = player === "p1" ? state.p1Cards : state.p2Cards;
      const openKey = player === "p1" ? "p1Open" : "p2Open";
      const waitingKey = player === "p1" ? "p1Waiting" : "p2Waiting";
      const wrongKey = player === "p1" ? "p1WrongPair" : "p2WrongPair";
      if (state[waitingKey]) return;
      const card = cards.find(c => c.id === cardId);
      if (!card || card.matched || card.flipped) return;
      card.flipped = true;
      state[openKey].push(card.id);
      if (state[openKey].length === 2) {
        const first = cards.find(c => c.id === state[openKey][0]);
        const second = cards.find(c => c.id === state[openKey][1]);
        if (first.pairId === second.pairId && first.type !== second.type) {
          first.matched = true; second.matched = true;
          if (player === "p1") state.p1Matches++; else state.p2Matches++;
          if (player === "p1") state.p1Marks += 10; else state.p2Marks += 10;
          state[openKey] = [];
          if (state.p1Matches >= state.pairCount && state.p2Matches >= state.pairCount) {
            finishStage("level7", "memory-match", state.p1Marks, state.p2Marks);
          }
        } else {
          state[waitingKey] = true;
          state[wrongKey] = [first.id, second.id];
          setTimeout(() => {
            first.flipped = false; second.flipped = false;
            state[openKey] = []; state[waitingKey] = false; state[wrongKey] = null; render();
          }, 800);
        }
      }
      render();
      return;
    }

    const card = state.cards.find(c => c.id === cardId);
    if (!card || card.matched || card.flipped) return;
    card.flipped = true;
    state.open.push(card.id);
    if (state.open.length === 2) {
      const first = state.cards.find(c => c.id === state.open[0]);
      const second = state.cards.find(c => c.id === state.open[1]);
      if (first.pairId === second.pairId && first.type !== second.type) {
        first.matched = true; second.matched = true;
        state.matches++; state.marks += 10; state.open = [];
        if (state.matches >= state.pairCount) {
          finishStage("level7", "memory-match", state.marks, 0);
        }
      } else {
        state.waiting = true;
        state.wrongPair = [first.id, second.id];
        setTimeout(() => {
          first.flipped = false; second.flipped = false;
          state.open = []; state.waiting = false; state.wrongPair = null; render();
        }, 800);
      }
    }
    render();
  }

  function placeOrderLetter(index, player) {
    const state = ensureOrderState();
    if (state.waiting) return;
    if (gameMode === "coop" && player) {
      if (player === "p1" && state.p1ChunkCorrect) return;
      if (player === "p2" && state.p2ChunkCorrect) return;
      const selKey = player === "p1" ? "p1Selected" : "p2Selected";
      const bankKey = player === "p1" ? "p1Bank" : "p2Bank";
      const placedKey = player === "p1" ? "p1Placed" : "p2Placed";
      if (!state[selKey]) return;
      if (state[placedKey][index]) state[bankKey].push(state[placedKey][index]);
      state[placedKey][index] = state[selKey];
      state[bankKey] = state[bankKey].filter(l => l !== state[selKey]);
      state[selKey] = null;
    } else {
      if (!state.selected) return;
      if (state.placed[index]) state.bank.push(state.placed[index]);
      state.placed[index] = state.selected;
      state.bank = state.bank.filter(l => l !== state.selected);
      state.selected = null;
    }
    render();
  }

  function checkOrder(player) {
    const state = ensureOrderState();
    if (state.waiting) return;
    const totalChunks = Math.ceil(GameData.jawiLetters.length / 5);

    if (gameMode === "coop" && player) {
      const placed = player === "p1" ? state.p1Placed : state.p2Placed;
      const correctKey = player === "p1" ? "p1ChunkCorrect" : "p2ChunkCorrect";
      if (placed.every(Boolean) && placed.join("|") === state.target.join("|")) {
        state[correctKey] = true;
        feedbackText = saveData.settings.language === "en" ? `${player.toUpperCase()} correct!` : `${player.toUpperCase()} betul!`;
        recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Good job");
        
        if (state.p1ChunkCorrect && state.p2ChunkCorrect) {
          state.waiting = true;
          state.p1Marks += (state.chunkIndex === 5 ? 5 : 3);
          state.p2Marks += (state.chunkIndex === 5 ? 5 : 3);
          setTimeout(() => {
            state.chunkIndex++;
            if (state.chunkIndex >= totalChunks) {
              finishStage("level8", "letter-order", state.p1Marks, state.p2Marks);
            } else {
              setupOrderChunk(state);
              feedbackText = saveData.settings.language === "en" ? "Great! Next train coming!" : "Hebat! Kereta api seterusnya datang!";
              render();
            }
          }, 1500);
        }
      } else {
        feedbackText = saveData.settings.language === "en" ? "Try again!" : "Cuba lagi!";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
      }
    } else {
      if (state.placed.every(Boolean) && state.placed.join("|") === state.target.join("|")) {
        state.waiting = true;
        state.marks += 5;
        recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Good job");
        feedbackText = saveData.settings.language === "en" ? "Correct!" : "Betul!";
        setTimeout(() => {
          state.chunkIndex++;
          if (state.chunkIndex >= totalChunks) {
            finishStage("level8", "letter-order", state.marks, 0);
          } else {
            setupOrderChunk(state);
            feedbackText = saveData.settings.language === "en" ? "Great! Next train coming!" : "Hebat! Kereta api seterusnya datang!";
            render();
          }
        }, 1500);
      } else {
        feedbackText = saveData.settings.language === "en" ? "Try again!" : "Cuba lagi!";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
      }
    }
    render();
  }

  function placeBuildLetter(slotIndex, player) {
    const state = ensureBuildState();
    if (state.waiting) return;
    if (gameMode === "coop" && player) {
      if (player === "p1" && state.p1Correct) return;
      if (player === "p2" && state.p2Correct) return;
      const selKey = player === "p1" ? "p1SelectedIndex" : "p2SelectedIndex";
      const bankKey = player === "p1" ? "p1Bank" : "p2Bank";
      const placedKey = player === "p1" ? "p1Placed" : "p2Placed";
      if (state[selKey] === null) return;
      const letter = state[bankKey][state[selKey]];
      if (state[placedKey][slotIndex]) state[bankKey].push(state[placedKey][slotIndex]);
      state[placedKey][slotIndex] = letter;
      state[bankKey].splice(state[selKey], 1);
      state[selKey] = null;
    } else {
      if (state.selectedIndex === null) return;
      const letter = state.bank[state.selectedIndex];
      if (state.placed[slotIndex]) state.bank.push(state.placed[slotIndex]);
      state.placed[slotIndex] = letter;
      state.bank.splice(state.selectedIndex, 1);
      state.selectedIndex = null;
    }
    render();
  }

  function checkBuildWord(player) {
    const state = ensureBuildState();
    if (state.waiting) return;
    const totalWords = GameData.words.length;

    if (gameMode === "coop" && player) {
      const placed = player === "p1" ? state.p1Placed : state.p2Placed;
      const correctKey = player === "p1" ? "p1Correct" : "p2Correct";
      const built = [...placed].join("");
      const correct = state.answer.join("");
      if (placed.every(Boolean) && built === correct) {
        state[correctKey] = true;
        awardSticker(player === "p2" ? p2ProfileId : p1ProfileId, state.target && state.target.id);
        feedbackText = saveData.settings.language === "en" ? `${player.toUpperCase()} correct!` : `${player.toUpperCase()} betul!`;
        recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Good job");
        
        if (state.p1Correct && state.p2Correct) {
          state.waiting = true;
          state.p1Marks += 4;
          state.p2Marks += 4;
          setTimeout(() => {
            state.wordIndex++;
            if (state.wordIndex >= totalWords) {
              finishStage("level9", "build-word", state.p1Marks, state.p2Marks);
            } else {
              setupBuildWord(state);
              feedbackText = saveData.settings.language === "en" ? "Great! Next word coming!" : "Hebat! Perkataan seterusnya datang!";
              render();
            }
          }, 1500);
        }
      } else {
        feedbackText = saveData.settings.language === "en" ? "Try again!" : "Cuba lagi!";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
      }
    } else {
      const built = [...state.placed].join("");
      const correct = state.answer.join("");
      if (state.placed.every(Boolean) && built === correct) {
        state.waiting = true;
        awardSticker(p1ProfileId, state.target && state.target.id);
        state.marks += 6;
        recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Good job");
        feedbackText = saveData.settings.language === "en" ? "Correct!" : "Betul!";
        setTimeout(() => {
          state.wordIndex++;
          if (state.wordIndex >= totalWords) {
            finishStage("level9", "build-word", state.marks, 0);
          } else {
            setupBuildWord(state);
            feedbackText = saveData.settings.language === "en" ? "Great! Next word coming!" : "Hebat! Perkataan seterusnya datang!";
            render();
          }
        }, 1500);
      } else {
        feedbackText = saveData.settings.language === "en" ? "Try again!" : "Cuba lagi!";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
      }
    }
    render();
  }

  function answerReadWord(wordId, player) {
    const state = ensureReadWordState();
    if (state.waiting) return;
    const totalWords = GameData.words.length;

    if (gameMode === "coop" && player) {
      const ansKey = player === "p1" ? "p1Answered" : "p2Answered";
      const targetKey = player === "p1" ? "p1Target" : "p2Target";
      const wrongKey = player === "p1" ? "p1LastWrong" : "p2LastWrong";
      const marksKey = player === "p1" ? "p1Marks" : "p2Marks";
      const streakKey = player === "p1" ? "p1Streak" : "p2Streak";
      const maxStreakKey = player === "p1" ? "p1MaxStreak" : "p2MaxStreak";
      if (state[ansKey]) return;
      
      if (wordId === state[targetKey].id) {
        state[ansKey] = true;
        awardSticker(player === "p2" ? p2ProfileId : p1ProfileId, wordId);
        
        if (!state[wrongKey]) {
          const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
          updateStreak(tempState, true, player.toUpperCase());
          state[marksKey] = tempState.marks;
          state[streakKey] = tempState.streak;
          state[maxStreakKey] = tempState.maxStreak;
        }
        
        state[wrongKey] = null;
        speak("Good job");
        
        if (state.p1Answered && state.p2Answered) {
          state.waiting = true;
          state.p1Marks += 4;
          state.p2Marks += 4;
          setTimeout(() => {
            state.wordIndex++;
            if (state.wordIndex >= totalWords) {
              finishStage("level10", "read-word", state.p1Marks, state.p2Marks);
            } else {
              setupReadWord(state);
              render();
            }
          }, 1500);
        }
      } else {
        const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
        updateStreak(tempState, false, player.toUpperCase());
        state[streakKey] = tempState.streak;
        
        state[wrongKey] = wordId; speak("Try again");
      }
    } else {
      if (state.answered) return;
      if (wordId === state.target.id) {
        state.answered = true;
        awardSticker(p1ProfileId, wordId);
        
        if (!state.lastWrong) {
          updateStreak(state, true, "");
        }
        
        state.lastWrong = null;
        state.waiting = true;
        state.marks += 6;
        speak("Good job");
        
        setTimeout(() => {
          state.wordIndex++;
          if (state.wordIndex >= totalWords) {
            finishStage("level10", "read-word", state.marks, 0);
          } else {
            setupReadWord(state);
            render();
          }
        }, 1500);
      } else {
        updateStreak(state, false, "");
        state.lastWrong = wordId; speak("Try again");
      }
    }
    render();
  }

  function answerStory(wordId, player) {
    const state = ensureStoryState();
    if (state.waiting) return;
    const currentStory = getStories()[state.storyIndex];
    const isEn = saveData.settings.language === "en";

    if (gameMode === "coop" && player) {
      const ansKey = player === "p1" ? "p1Answered" : "p2Answered";
      const qKey = player === "p1" ? "p1Question" : "p2Question";
      const wrongKey = player === "p1" ? "p1LastWrong" : "p2LastWrong";
      const marksKey = player === "p1" ? "p1Marks" : "p2Marks";
      const streakKey = player === "p1" ? "p1Streak" : "p2Streak";
      const maxStreakKey = player === "p1" ? "p1MaxStreak" : "p2MaxStreak";
      if (state[ansKey]) return;
      
      if (wordId === state[qKey].target) {
        state[ansKey] = true;
        
        if (!state[wrongKey]) {
          const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
          updateStreak(tempState, true, player.toUpperCase());
          state[marksKey] = tempState.marks;
          state[streakKey] = tempState.streak;
          state[maxStreakKey] = tempState.maxStreak;
        }
        
        state[wrongKey] = null;
        recordStoryAnalytics(player === "p2" ? p2ProfileId : p1ProfileId, currentStory, true);
        if (player === "p1") state.p1Marks += 2; else state.p2Marks += 2;
        feedbackText = isEn ? `${player.toUpperCase()} correct!` : `${player.toUpperCase()} betul!`;
        speak("Good job");
        
        if (state.p1Answered && state.p2Answered) {
          state.waiting = true;
          stopStoryAudio();
          state.storyReview = { storyIndex: state.storyIndex };
          render();
        }
      } else {
        const tempState = { marks: state[marksKey], streak: state[streakKey], maxStreak: state[maxStreakKey] };
        updateStreak(tempState, false, player.toUpperCase());
        state[streakKey] = tempState.streak;
        
        state[wrongKey] = wordId;
        recordStoryAnalytics(player === "p2" ? p2ProfileId : p1ProfileId, currentStory, false);
        feedbackText = isEn ? "Try again!" : "Cuba lagi!";
        speak("Try again");
      }
    } else {
      if (state.answered) return;
      if (wordId === currentStory.question.target) {
        state.answered = true;
        recordStoryAnalytics(p1ProfileId, currentStory, true);
        
        if (!state.lastWrong) {
          updateStreak(state, true, "");
        }
        
        state.lastWrong = null;
        state.waiting = true;
        state.marks += 2;
        feedbackText = isEn ? "Correct!" : "Betul!";
        speak("Good job");
        stopStoryAudio();
        state.storyReview = { storyIndex: state.storyIndex };
      } else {
        recordStoryAnalytics(p1ProfileId, currentStory, false);
        updateStreak(state, false, "");
        state.lastWrong = wordId;
        feedbackText = isEn ? "Try again!" : "Cuba lagi!";
        speak("Try again");
      }
    }
    render();
  }

  function answerAdventure(value, hiddenId) {
    const state = ensureAdventureState();
    if (state.answered || state.waiting) return;
    const quest = state.questions[state.index];
    const isEn = saveData.settings.language === "en";
    const isCorrect = value === quest.answer;
    if (quest.type === "choice_audio" || quest.type === "hidden") {
      recordLetterAnswer(p1ProfileId, quest.answer, isCorrect);
    }

    if (quest.type === "hidden") {
      if (isCorrect) {
        state.answered = true;
        state.marks += 10;
        
        if (!state.lastWrong) {
          updateStreak(state, true, "");
        }
        
        feedbackText = isEn ? "Correct!" : "Betul!";
        speak("Good job");
        state.waiting = true;
        render();
        setTimeout(() => {
          state.index++;
          state.answered = false;
          state.lastWrong = null;
          state.waiting = false;
          if (state.index >= state.questions.length) {
            finishStage("level12", "adventure-quiz", state.marks, 0);
          } else {
            const nextQ = state.questions[state.index];
            if (nextQ && nextQ.speakText) {
              setTimeout(() => { speak(nextQ.speakText); }, 500);
            }
            render();
          }
        }, 1500);
      } else {
        updateStreak(state, false, "");
        state.lastWrong = hiddenId;
        feedbackText = isEn ? "Try again!" : "Cuba lagi!";
        speak("Try again");
        state.waiting = true;
        render();
        setTimeout(() => {
          if (state.lastWrong === hiddenId) {
            state.lastWrong = null;
            state.waiting = false;
            render();
          }
        }, 800);
      }
    } else {
      if (isCorrect) {
        state.answered = true;
        state.marks += 10;
        
        if (!state.lastWrong) {
          updateStreak(state, true, "");
        }
        
        feedbackText = isEn ? "Correct!" : "Betul!";
        speak("Good job");
        state.waiting = true;
        render();
        setTimeout(() => {
          state.index++;
          state.answered = false;
          state.lastWrong = null;
          state.waiting = false;
          if (state.index >= state.questions.length) {
            finishStage("level12", "adventure-quiz", state.marks, 0);
          } else {
            const nextQ = state.questions[state.index];
            if (nextQ && nextQ.speakText) {
              setTimeout(() => { speak(nextQ.speakText); }, 500);
            }
            render();
          }
        }, 1500);
      } else {
        updateStreak(state, false, "");
        state.lastWrong = value;
        feedbackText = isEn ? "Try again!" : "Cuba lagi!";
        speak("Try again");
        render();
      }
    }
  }

  function nextAdventure() {
    // Obsolete but kept for backwards compatibility
  }

  // --- Global Event Handlers ---

  function handleClick(event) {
    const target = event.target.closest("[data-action]");
    if (volumeMenuOpen && !event.target.closest('.volume-popup') && (!target || target.dataset.action !== "toggle-volume-menu")) { 
      volumeMenuOpen = false; render(); 
    }
    if (!target) return;
    const action = target.dataset.action;
    startBackgroundMusic();
    if (!String(action || "").startsWith("pronunciation-") && !String(action || "").startsWith("speak-")) playUiSound("tap");

    if (action === "dismiss-badge") {
      clearTimeout(badgeToastTimer);
      newlyUnlockedBadge = null;
      render();
      document.querySelector('.reward-actions button, [data-action="continue-learning"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === "go") {
      const returnScreen = target.dataset.returnScreen;
      setScreen(target.dataset.screen, returnScreen ? { returnScreen } : undefined);
      return;
    }
    if (action === "toggle-challenge-mode") {
      challengeMode = !challengeMode;
      speak(challengeMode ? "Challenge mode enabled! Get ready!" : "Challenge mode disabled.");
      render();
      return;
    }
    if (action === "start-solo") { gameMode = "solo"; setScreen("levelSelect"); return; }
    if (action === "continue-learning") { const detectiveTarget = getDetectiveTargets(activeProfile())[0]; if (detectiveTarget) { startDetectivePractice(detectiveTarget.letter.letter); return; } gameMode = "solo"; openLevel(nextLevelForProfile(activeProfile())); return; }
    if (action === "open-detective-book") { const profile = activeProfile(); if (profile) { profile.detectiveBook = profile.detectiveBook || { solvedLetters: [], lastOpenedAt: null }; profile.detectiveBook.lastOpenedAt = new Date().toISOString(); persist(); } setScreen("detectiveBook"); return; }
    if (action === "start-detective-practice") { startDetectivePractice(target.dataset.letter); return; }
    if (action === "open-more-menu") { setScreen("moreMenu"); return; }
    if (action === "open-league") {
      if (!onlineFeaturesAvailable()) return;
      const returnScreen = target.dataset.returnScreen;
      setScreen("jawiLeague", returnScreen ? { returnScreen } : undefined);
      triggerLiveLeaderboardSync();
      return;
    }
    if (action === "toggle-online-league") {
      if (!onlineFeaturesAvailable()) return;
      if (window.OnlineLeague) {
        const cfg = window.OnlineLeague.getConfig();
        const nextEnabled = !cfg.enabled;
        window.OnlineLeague.setEnabled(nextEnabled);
        if (nextEnabled) {
          triggerLiveLeaderboardSync();
        }
        render();
      }
      return;
    }
    if (action === "start-coop") {
      const playerOne = activeProfile();
      if (!playerOne || selectingPlayer2) return;
      gameMode = "coop";
      p1ProfileId = playerOne.id;
      p2ProfileId = null;
      selectingPlayer2 = true;
      profileModalOpen = true;
      render();
      speak("Great choice! Select Player 2 profile.");
      return;
    }
    if (action === "select-profile") {
      const pid = target.dataset.profileId;
      if (selectingPlayer2) {
        if (pid === p1ProfileId) {
          feedbackText = t("p1mustbeDiff");
          speak("Try again");
          render();
          return;
        }
        p2ProfileId = pid;
        selectingPlayer2 = false;
        profileModalOpen = false;
        setScreen("levelSelect");
      } else {
        saveData.lastProfileId = pid;
        p1ProfileId = pid;
        persist();
        profileModalOpen = false;
      }
      render();
      return;
    }
    if (action === "switch-profile") {
      selectingPlayer2 = false;
      profileModalOpen = true;
      render();
      return;
    }
    if (action === "close-profile-modal") {
      if (selectingPlayer2) {
        gameMode = "solo";
        p2ProfileId = null;
      }
      selectingPlayer2 = false;
      profileModalOpen = false;
      render();
      return;
    }
    if (action === "cancel-coop-selection") {
      gameMode = "solo";
      p2ProfileId = null;
      selectingPlayer2 = false;
      profileModalOpen = false;
      render();
      return;
    }
    if (action === "toggle-volume-menu") { volumeMenuOpen = !volumeMenuOpen; render(); return; }
    if (action === "test-voice") {
      if (saveData.settings.soundOn) speak("Good job");
      return;
    }
    if (action === "toggle-sound") {
      saveData.settings.soundOn = !saveData.settings.soundOn;
      persist();
      if (saveData.settings.soundOn && saveData.settings.musicOn) {
        startBackgroundMusic();
      } else {
        stopBackgroundMusic();
      }
      render();
      return;
    }
    if (action === "toggle-music") {
      saveData.settings.musicOn = !saveData.settings.musicOn;
      persist();
      if (saveData.settings.musicOn && saveData.settings.soundOn) {
        startBackgroundMusic();
      } else {
        stopBackgroundMusic();
      }
      render();
      return;
    }
    if (action === "open-letter-forms") {
      letterFormsOpen = true;
      render();
      document.querySelector('[data-action="close-letter-forms"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === "close-letter-forms") {
      letterFormsOpen = false;
      render();
      document.querySelector('[data-action="open-letter-forms"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === "speak-form-example") {
      const word = GameData.words.find((item) => item.id === target.dataset.wordId);
      if (word) speak(word.roman);
      return;
    }
    if (action === "play-sticker") {
      const word = GameData.words.find((item) => item.id === target.dataset.wordId);
      if (word) speak(word.roman);
      playHaptic("tap");
      return;
    }
    if (action === "tour-next") {
      if (homeTourStep !== null && homeTourStep < HOME_TOUR_STEPS.length - 1) homeTourStep += 1;
      else endHomeTour();
      render();
      return;
    }
    if (action === "tour-skip") {
      endHomeTour();
      render();
      return;
    }
    if (action === "replay-tour") {
      const profile = activeProfile();
      if (profile) profile.tourSeen = false;
      homeTourStep = null;
      persist();
      setScreen("mainMenu");
      return;
    }
    if (action === "toggle-haptics") {
      saveData.settings.haptics = saveData.settings.haptics === false;
      persist();
      playHaptic("tap");
      render();
      return;
    }
    if (action === "toggle-large-text" || action === "toggle-reduced-motion" || action === "toggle-high-contrast") {
      const key = action === "toggle-large-text" ? "largeText" : action === "toggle-reduced-motion" ? "reducedMotion" : "highContrast";
      saveData.settings[key] = !saveData.settings[key];
      persist();
      render();
      return;
    }    if (action === "toggle-language") {
      saveData.settings.language = (saveData.settings.language === "en") ? "ms" : "en";
      feedbackText = gameText("Your mission is ready.", "Misi anda sudah sedia.");
      persist();
      render();
      return;
    }
    if (action === "parent-start-review") { gameMode = "solo"; openLevel(target.dataset.levelId || "level1"); return; }
    if (action === "set-story-assignment") {
      const profile = activeProfile();
      const assignment = getStoryAssignments().find((item) => item.id === target.dataset.assignmentId);
      if (profile && assignment) {
        profile.activeStoryAssignmentId = assignment.id;
        persist();
        workshopFeedback = saveData.settings.language === "en" ? "Goal set. The learner can continue this pack from the parent view." : "Matlamat ditetapkan. Pelajar boleh meneruskan pek ini daripada paparan ibu bapa.";
        render();
      }
      return;
    }
    if (action === "start-story-assignment") {
      const assignment = getStoryAssignments().find((item) => item.id === target.dataset.assignmentId);
      if (!assignment) return;
      gameMode = "solo";
      beginLearningSession("level11");
      levelState.level11 = null;
      setScreen("level11", { storyAssignmentId: assignment.id });
      return;
    }
    if (action === "open-story-workshop") {
      workshopFeedback = "";
      setScreen("storyWorkshop");
      return;
    }
    if (action === "delete-custom-story") {
      saveData.customStories = (saveData.customStories || []).filter((story) => story.id !== target.dataset.storyId);
      workshopFeedback = saveData.settings.language === "en" ? "Story removed from this device." : "Cerita dipadam daripada peranti ini.";
      persist();
      render();
      return;
        }
    if (action === "export-custom-stories") {
      exportStoryWorkshop();
      return;
    }
    if (action === "import-custom-stories") {
      const input = document.getElementById("storyWorkshopImport");
      if (input) input.click();
      return;
    }    if (action === "open-pronunciation") {
      if (window.PronunciationStudio) PronunciationStudio.releaseRecording();
      pronunciationState = { theme: "all", wordIndex: 0, recording: false, starting: false, recordingAvailable: false, elapsed: 0, feedback: "", lastError: "" };
      setScreen("pronunciation");
      return;
    }
    if (action === "pronunciation-theme") {
      if (window.PronunciationStudio) PronunciationStudio.releaseRecording();
      pronunciationState = { theme: target.dataset.theme || "all", wordIndex: 0, recording: false, starting: false, recordingAvailable: false, elapsed: 0, feedback: "", lastError: "" };
      render();
      return;
    }
    if (action === "pronunciation-speak") {
      const words = getPronunciationWords();
      const word = words[pronunciationState.wordIndex % Math.max(words.length, 1)] || GameData.words[0];
      pronunciationState.step = "listen";
      pronunciationState.celebrateReplay = false;
      pronunciationState.feedback = saveData.settings.language === "en" ? "Listen for the sounds, then try saying the word." : "Dengar bunyinya, kemudian cuba sebut perkataan itu.";
      render();
      if (word) speak(word.roman);
      return;
    }
    if (action === "pronunciation-record") {
      if (!window.PronunciationStudio || !PronunciationStudio.canRecordAudio()) {
        pronunciationState.lastError = saveData.settings.language === "en" ? "Recording is unavailable here. Use Hear and repeat instead." : "Rakaman tidak tersedia di sini. Gunakan Dengar dan ulang sebutan.";
        render();
        return;
      }
      if (pronunciationState.starting) return;
      if (pronunciationState.recording) {
        PronunciationStudio.stopRecording();
        return;
      }
      pronunciationState.recording = true;
      pronunciationState.starting = true;
      pronunciationState.recordingAvailable = false;
      pronunciationState.elapsed = 0;
      pronunciationState.feedback = "";
      pronunciationState.lastError = "";
      pronunciationState.step = "say";
      pronunciationState.celebrateReplay = false;
      render();
      PronunciationStudio.startRecording(
        (elapsed) => {
          pronunciationState.elapsed = elapsed;
          if (screen !== "pronunciation") return;
          const timerElement = document.querySelector(".pronunciation-timer");
          if (timerElement) timerElement.textContent = `REC ${String(elapsed).padStart(2, "0")}s`;
        },
        () => {
          pronunciationState.recording = false;
          pronunciationState.starting = false;
          pronunciationState.recordingAvailable = true;
          pronunciationState.step = "replay";
          pronunciationState.feedback = saveData.settings.language === "en"
            ? "Listen back and compare it with the example. Try again whenever you like."
            : "Dengar semula dan bandingkan dengan contoh. Cuba lagi bila-bila masa.";
          if (screen === "pronunciation") render();
        },
        (error) => {
          pronunciationState.recording = false;
          pronunciationState.starting = false;
          pronunciationState.recordingAvailable = false;
          pronunciationState.step = "listen";
          const errorName = error && error.name ? error.name : "";
          const nativePermissionPrompt = Boolean(error && error.pronunciation && error.pronunciation.backend === "native" && errorName === "NotAllowedError");
          if (saveData.settings.language === "en") {
            pronunciationState.lastError = errorName === "NotAllowedError" || errorName === "PermissionDeniedError"
              ? (nativePermissionPrompt
                ? "Allow microphone in the Android prompt, then tap Start recording again."
                : "Microphone is blocked by Android. Open Settings > Apps > Genius Jawi > Permissions > Microphone, choose Allow, then try again.")
              : errorName === "NotFoundError"
                ? "No microphone was found on this device."
                : errorName === "NotReadableError" || errorName === "AbortError"
                  ? "The microphone is temporarily unavailable. Genius Jawi released it and retried once. Tap Reset microphone, then try again. If it repeats, close calls or recording apps."
                  : errorName === "NotSupportedError"
                    ? "This Android WebView cannot start this recording format. Use Hear example to keep practising."
                    : "We could not start the microphone. Reset it, then check the permission and try again.";
          } else {
            pronunciationState.lastError = errorName === "NotAllowedError" || errorName === "PermissionDeniedError"
              ? (nativePermissionPrompt
                ? "Benarkan mikrofon dalam tetingkap Android, kemudian tekan Mula rakam sekali lagi."
                : "Mikrofon disekat oleh Android. Buka Tetapan > Aplikasi > Genius Jawi > Kebenaran > Mikrofon, pilih Benarkan, kemudian cuba lagi.")
              : errorName === "NotFoundError"
                ? "Mikrofon tidak ditemui pada peranti ini."
                : errorName === "NotReadableError" || errorName === "AbortError"
                  ? "Mikrofon tidak tersedia buat sementara. Genius Jawi telah melepaskannya dan mencuba sekali lagi. Tekan Set semula mikrofon, kemudian cuba lagi. Jika berulang, tutup aplikasi panggilan atau rakaman."
                  : errorName === "NotSupportedError"
                    ? "WebView Android ini tidak dapat memulakan format rakaman ini. Gunakan Dengar contoh untuk terus berlatih."
                    : "Mikrofon tidak dapat dimulakan. Set semula, kemudian semak kebenaran dan cuba lagi.";
          }
          if (screen === "pronunciation") render();
        }
      ).then((started) => {
        if (started && screen === "pronunciation") {
          pronunciationState.starting = false;
          render();
        }
      });
      return;
    }
    if (action === "pronunciation-reset-microphone") {
      if (window.PronunciationStudio) {
        pronunciationState.recording = false;
        pronunciationState.starting = false;
        pronunciationState.recordingAvailable = false;
        pronunciationState.elapsed = 0;
        pronunciationState.lastError = "";
        pronunciationState.feedback = saveData.settings.language === "en"
          ? "Microphone reset. Tap Start recording to try again."
          : "Mikrofon telah diset semula. Tekan Mula rakam untuk cuba lagi.";
        PronunciationStudio.releaseRecording().then(() => {
          if (screen === "pronunciation") render();
        });
      }
      return;
    }    if (action === "pronunciation-replay") {
      const replayed = Boolean(window.PronunciationStudio && PronunciationStudio.playRecording());
      if (replayed) {
        pronunciationState.step = "replay";
        pronunciationState.celebrateReplay = true;
        pronunciationState.feedback = saveData.settings.language === "en" ? "Wonderful listening. Compare your voice with the example, then try another word." : "Hebat mendengar. Bandingkan suara anda dengan contoh, kemudian cuba perkataan lain.";
        render();
        setTimeout(() => { if (screen === "pronunciation") { pronunciationState.celebrateReplay = false; render(); } }, 1300);
      }
      return;
    }
    if (action === "pronunciation-next") {
      if (window.PronunciationStudio) PronunciationStudio.releaseRecording();
      pronunciationState = { theme: pronunciationState.theme || "all", wordIndex: pronunciationState.wordIndex + 1, recording: false, starting: false, recordingAvailable: false, elapsed: 0, feedback: "", lastError: "" };
      render();
      return;
    }
    if (action === "dashboard-select-profile") {
      dashboardProfileIndex = Math.max(0, Number(target.dataset.profileIndex) || 0);
      dashboardPage = 0;
      render();
      return;
    }
    if (action === "dashboard-select-tab") {
      const nextTab = target.dataset.dashboardTab;
      if (["badges", "keepsakes", "journey"].includes(nextTab)) {
        dashboardTab = nextTab;
        dashboardPage = 0;
        render();
      }
      return;
    }
    if (action === "dashboard-change-page") {
      const pageCount = Math.max(1, Number(target.dataset.pageCount) || 1);
      dashboardPage = Math.max(0, Math.min(pageCount - 1, dashboardPage + (Number(target.dataset.direction) || 0)));
      render();
      return;
    }    if (action === "change-level-select-page") {
      const coopLevels = ["level6", "level7", "level8", "level9", "level10", "level11", "level12", "level14", "level15", "level16"];
      const filteredLevels = gameMode === "coop" ? GameData.levels.filter((level) => coopLevels.includes(level.id)) : GameData.levels;
      const pageCount = Math.max(1, Math.ceil(filteredLevels.length / 4));
      levelSelectPage = Math.max(0, Math.min(pageCount - 1, levelSelectPage + (Number(target.dataset.direction) || 0)));
      render();
      return;
    }
    if (action === "change-passport-page") {
      const pageCount = Math.max(1, Math.ceil(GameData.levels.length / 4));
      passportPage = Math.max(0, Math.min(pageCount - 1, passportPage + (Number(target.dataset.direction) || 0)));
      render();
      return;
    }
    if (action === "change-league-page") {
      const pageCount = Math.max(1, Math.ceil((liveLeaderboardRows || []).length / 5));
      leaguePage = Math.max(0, Math.min(pageCount - 1, leaguePage + (Number(target.dataset.direction) || 0)));
      render();
      return;
    }    if (action === "open-level") { openLevel(target.dataset.levelId); return; }
    if (action === "open-world-map") { selectedChapterId = null; selectedWorldLevelId = null; setScreen("worldMap"); return; }
    if (action === "select-chapter") { selectedChapterId = target.dataset.chapterId; selectedWorldLevelId = null; render(); return; }
    if (action === "select-world-mission") { selectedWorldLevelId = target.dataset.levelId; render(); return; }
    if (action === "open-passport") { setScreen("passport", { returnScreen: target.dataset.returnScreen || "moreMenu" }); return; }
    if (action === "start-level") { startLevel(target.dataset.levelId); return; }
    if (action === "start-calm-practice") { startLevel(target.dataset.levelId, { calmPractice: true }); return; }
    if (action === "start-daily-route") {
      dailyRouteFeedback = "";
      ensureDailyRoute();
      setScreen("dailyRoute");
      return;
    }
    if (action === "start-story-review") {
      startStoryReviewRoute();
      setScreen("storyReviewRoute");
      return;
    }
    if (action === "speak-mission-brief") {
      speak(target.dataset.speakText || "");
      return;
    }
    if (action === "speak-daily") {
      speak(target.dataset.speakText || "");
      return;
    }
    if (action === "speak-story-review") {
      speak(target.dataset.wordRoman || "");
      return;
    }
    if (action === "answer-story-review") {
      answerStoryReview(target.dataset.wordId);
      return;
    }
    if (action === "daily-answer-letter") {
      const route = ensureDailyRoute();
      const task = route && makeDailyRouteTasks(route.seed)[route.completedStops.length];
      if (!task || task.type !== "letter") return;
      if (target.dataset.value === task.target.letter) {
        completeDailyStop(task);
      } else {
        dailyRouteFeedback = saveData.settings.language === "en" ? "Not this letter. Listen and try again." : "Bukan huruf ini. Dengar dan cuba lagi.";
        speak("Try again");
        render();
      }
      return;
    }
    if (action === "daily-answer-word" || action === "daily-deliver-mail") {
      const route = ensureDailyRoute();
      const task = route && makeDailyRouteTasks(route.seed)[route.completedStops.length];
      if (!task || task.type !== (action === "daily-deliver-mail" ? "mail" : "word")) return;
      if (target.dataset.wordId === task.target.id) {
        completeDailyStop(task);
      } else {
        dailyRouteFeedback = saveData.settings.language === "en" ? "That is not the matching picture. Try again." : "Itu bukan gambar yang sepadan. Cuba lagi.";
        speak("Try again");
        render();
      }
      return;
    }
    if (action === "change-letter-page") {
      const direction = Number(target.dataset.direction);
      letterLibraryPage = Math.max(0, Math.min(Math.ceil(GameData.jawiLetters.length / LETTER_LIBRARY_PAGE_SIZE) - 1, letterLibraryPage + direction));
      render();
      const nextControl = document.querySelector(`[data-action="change-letter-page"][data-direction="${direction}"]:not(:disabled)`);
      (nextControl || document.querySelector('.story-letter-grid button'))?.focus({ preventScroll: true });
      return;
    }
    if (action === "select-letter") {
      selectedLetter = GameData.jawiLetters.find(l => l.letter === target.dataset.letter);
      speak(selectedLetter.name);
      render();
      document.querySelector('.story-letter-grid [aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === "speak-selected-letter") { speak(selectedLetter.name); return; }
    if (action === "answer-level1") {
      const state = ensureLevel1();
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const pState = player === "p1" ? state.p1 : state.p2;
        applyLetterQuizAnswer(pState, target.dataset.letter, player === "p2" ? p2ProfileId : p1ProfileId, player.toUpperCase());
      } else {
        answerLetterQuiz(state, "level1", target.dataset.letter);
      }
      render();
      return;
    }
    if (action === "next-level1") {
      const state = ensureLevel1();
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const pState = player === "p1" ? state.p1 : state.p2;
        pState.index++;
        if (pState.index >= GameData.quizLength) {
          if (state.p1.index >= GameData.quizLength && state.p2.index >= GameData.quizLength) finishStage("level1", "letters-sounds", state.p1.marks, state.p2.marks);
        } else {
          pState.question = makeLetterQuestion();
          pState.answered = false;
          pState.lastWrong = null;
          pState.triedLetters = [];
        }
      } else {
        nextLetterQuiz(state, "level1", "letters-sounds");
      }
      render();
      return;
    }
    if (action === "speak-prompt") {
      const state = ensureListenState();
      const player = target.dataset.player;
      const pState = (gameMode === "coop" && player) ? (player === "p1" ? state.p1 : state.p2) : state;
      speak(pState.question.answer.name);
      return;
    }
    if (action === "answer-level2") {
      const state = ensureListenState();
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const pState = player === "p1" ? state.p1 : state.p2;
        applyLetterQuizAnswer(pState, target.dataset.letter, player === "p2" ? p2ProfileId : p1ProfileId, player.toUpperCase());
      } else {
        answerLetterQuiz(state, "level2", target.dataset.letter);
      }
      render();
      return;
    }
    if (action === "next-level2") {
      const state = ensureListenState();
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const pState = player === "p1" ? state.p1 : state.p2;
        pState.index++;
        if (pState.index >= GameData.quizLength) {
          if (state.p1.index >= GameData.quizLength && state.p2.index >= GameData.quizLength) finishStage("level2", "listen-choose", state.p1.marks, state.p2.marks);
        } else {
          pState.question = makeLetterQuestion();
          pState.answered = false;
          pState.lastWrong = null;
          pState.triedLetters = [];
        }
      } else {
        nextLetterQuiz(state, "level2", "listen-choose");
      }
      render();
      return;
    }
    if (action === "open-trace-picker") {
      const state = ensureTraceState();
      tracePickerOpen = true;
      tracePickerPage = Math.floor(state.letterIndex / 7);
      render();
      return;
    }
    if (action === "close-trace-picker") {
      tracePickerOpen = false;
      render();
      return;
    }
    if (action === "change-trace-picker-page") {
      const state = ensureTraceState();
      const pageCount = Math.ceil(GameData.traceLetters.length / 7);
      const direction = Number(target.dataset.direction) || 0;
      tracePickerPage = Math.max(0, Math.min(pageCount - 1, tracePickerPage + direction));
      if (!tracePickerOpen) tracePickerPage = Math.floor(state.letterIndex / 7);
      render();
      return;
    }
    if (action === "clear-trace") {
      const state = ensureTraceState();
      state.accuracy = 0;
      feedbackText = saveData.settings.language === "en" ? "Trace the letter again." : "Surih huruf semula.";
      render();
      return;
    }
    if (action === "next-trace-letter") {
      const state = ensureTraceState();
      state.letterIndex = (state.letterIndex + 1) % GameData.traceLetters.length;
      state.accuracy = 0;
      feedbackText = saveData.settings.language === "en" ? "Trace the new letter." : "Surih huruf baharu.";
      render();
      return;
    }
    if (action === "select-trace-letter") {
      const state = ensureTraceState();
      const idx = parseInt(target.dataset.index, 10);
      if (!isNaN(idx) && idx >= 0 && idx < GameData.traceLetters.length) {
        state.letterIndex = idx;
        state.accuracy = 0;
        tracePickerOpen = false;
        feedbackText = saveData.settings.language === "en"
          ? `Selected letter: ${GameData.traceLetters[idx].name}`
          : `Huruf dipilih: ${GameData.traceLetters[idx].name}`;
      }
      render();
      return;
    }    if (action === "finish-trace") {
      const state = ensureTraceState();
      const acc = calculateTraceAccuracy(state) || state.accuracy || 0;
      if (acc >= 70) {
        if (!state.completedLetters.includes(state.letterIndex)) {
          state.completedLetters.push(state.letterIndex);
          state.marks = (state.marks || 0) + 10;
        }
        recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Well done");
        const totalLetters = GameData.traceLetters.length;
        if (state.completedLetters.length >= totalLetters || state.letterIndex >= totalLetters - 1) {
          feedbackText = saveData.settings.language === "en"
            ? "Congratulations! You have traced all 28 Jawi letters!"
            : "Tahniah! Anda telah menyurih kesemua 28 huruf Jawi!";
          finishStage("level3", "trace-letter", state.marks || 100);
        } else {
          state.letterIndex = (state.letterIndex + 1) % totalLetters;
          state.accuracy = 0;
          const nextName = (GameData.traceLetters[state.letterIndex] || {}).name || "";
          feedbackText = saveData.settings.language === "en"
            ? `Well done (${acc}%)! Next letter: ${nextName}`
            : `Syabas (${acc}%)! Seterusnya: Huruf ${nextName}`;
          render();
        }
      } else {
        feedbackText = saveData.settings.language === "en"
          ? `Your accuracy is ${acc}%. Please trace at least 70% of the letter carefully!`
          : `Ketepatan anda ${acc}%. Sila surih sekurang-kurangnya 70% huruf dengan teliti!`;
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
        updateTraceAccuracyBadge(acc);
        render();
      }
      return;
    }
    if (action === "select-puzzle-piece") {
      const state = ensurePuzzleState();
      if (state.waiting) return;
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const placedKey = player === "p1" ? "p1Placed" : "p2Placed";
        const selKey = player === "p1" ? "p1Selected" : "p2Selected";
        if (!state[placedKey][target.dataset.piece]) {
          state[selKey] = target.dataset.piece;
          render();
        }
      } else {
        if (!state.placed[target.dataset.piece]) {
          state.selected = target.dataset.piece;
          feedbackText = gameText("Now tap the matching puzzle slot.", "Sekarang ketik ruang teka-teki yang sepadan.");
          render();
        }
      }
      return;
    }
    if (action === "place-puzzle-piece") {
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const state = ensurePuzzleState();
        if (state.waiting) return;
        const selKey = player === "p1" ? "p1Selected" : "p2Selected";
        const placedKey = player === "p1" ? "p1Placed" : "p2Placed";
        if (state[selKey] === target.dataset.slot) {
          state[placedKey][target.dataset.slot] = true;
          recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
          state[selKey] = null;
          if (["head", "body", "dot"].every(p => state.p1Placed[p]) && ["head", "body", "dot"].every(p => state.p2Placed[p])) {
            state.waiting = true;
            state.p1Marks += 10; state.p2Marks += 10;
            feedbackText = saveData.settings.language === "en" ? "Congratulations! Puzzle complete!" : "Tahniah! Teka-teki selesai!";
            render();
            setTimeout(() => {
              state.index++;
              if (state.index >= 5) {
                finishStage("level4", "letter-puzzle", state.p1Marks, state.p2Marks);
              } else {
                const getTarget = (idx) => {
                  const name = PUZZLE_LETTERS[idx] || "Ba";
                  return GameData.jawiLetters.find(l => l.name === name) || GameData.jawiLetters[1];
                };
                state.target = getTarget(state.index);
                state.p1Placed = {};
                state.p2Placed = {};
                state.p1Selected = null;
                state.p2Selected = null;
                state.p1Pieces = shuffle(["head", "body", "dot"]);
                state.p2Pieces = shuffle(["head", "body", "dot"]);
                state.waiting = false;
                feedbackText = gameText("Assemble the Jawi letter.", "Cantumkan huruf Jawi.");
                render();
              }
            }, 1500);
          }
        } else {
          recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
          speak("Try again");
        }
        render();
      } else {
        placePuzzlePiece(target.dataset.slot);
      }
      return;
    }
    if (action === "tap-hidden-letter") {
      const state = ensureHiddenState();
      if (state.waiting) return;
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        const foundKey = player === "p1" ? "p1Found" : "p2Found";
        const wrongKey = player === "p1" ? "p1Wrong" : "p2Wrong";
        const item = GameData.hiddenLetters.find(h => h.id === target.dataset.hiddenId);
        if (!item || state[foundKey].includes(item.id)) return;
        if (item.letterIndex === state.targets[state.index]) {
          state[foundKey].push(item.id);
          recordSessionAnswer(true, typeof player === "string" && player ? player.toUpperCase() : "");
          if (player === "p1") state.p1Marks += 10; else state.p2Marks += 10;
          
          if (state.p1Found.length > state.index && state.p2Found.length > state.index) {
            state.waiting = true;
            render();
            setTimeout(() => {
              state.waiting = false;
              state.index++;
              if (state.index >= state.targets.length) finishStage("level5", "hidden-letter", state.p1Marks, state.p2Marks);
              else render();
            }, 1500);
            return;
          }
        } else {
          recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
          speak("Try again");
          state[wrongKey] = item.id;
          render();
          setTimeout(() => {
            if (state[wrongKey] === item.id) {
              state[wrongKey] = null;
              render();
            }
          }, 500);
          return;
        }
        render();
      } else {
        handleHiddenTap(target.dataset.hiddenId);
      }
      return;
    }
    if (action === "speak-balloon") {
      speak(ensureBalloonState().question.answer.name);
      return;
    }
    if (action === "pop-balloon") {
      handleBalloonPop(target.dataset.letter, target.dataset.player);
      return;
    }
    if (action === "flip-memory-card") {
      flipMemoryCard(target.dataset.cardId);
      return;
    }
    if (action === "select-order-letter") {
      const state = ensureOrderState();
      if (state.waiting) return;
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        if (player === "p1") {
          if (state.p1ChunkCorrect) return;
          state.p1Selected = target.dataset.orderLetter;
        } else {
          if (state.p2ChunkCorrect) return;
          state.p2Selected = target.dataset.orderLetter;
        }
      } else {
        state.selected = target.dataset.orderLetter;
      }
      feedbackText = saveData.settings.language === "en" ? "Tap a train box to place the letter." : "Ketik kotak kereta api untuk meletakkan huruf.";
      render();
      return;
    }
    if (action === "place-order-letter") {
      const player = target.dataset.player;
      placeOrderLetter(Number(target.dataset.orderIndex), player);
      return;
    }
    if (action === "check-order") {
      const player = target.dataset.player;
      checkOrder(player);
      return;
    }
    if (action === "reset-order") {
      const state = ensureOrderState();
      if (state.waiting) return;
      setupOrderChunk(state);
      feedbackText = saveData.settings.language === "en" ? "Train order reset." : "Susunan kereta api diset semula.";
      render();
      return;
    }
    if (action === "select-build-letter") {
      const state = ensureBuildState();
      if (state.waiting) return;
      const player = target.dataset.player;
      if (gameMode === "coop" && player) {
        if (player === "p1") {
          if (state.p1Correct) return;
          state.p1SelectedIndex = Number(target.dataset.buildIndex);
        } else {
          if (state.p2Correct) return;
          state.p2SelectedIndex = Number(target.dataset.buildIndex);
        }
      } else {
        state.selectedIndex = Number(target.dataset.buildIndex);
      }
      feedbackText = saveData.settings.language === "en" ? "Tap a word box to place the letter." : "Ketik kotak perkataan untuk meletakkan huruf.";
      render();
      return;
    }
    if (action === "place-build-letter") {
      const player = target.dataset.player;
      placeBuildLetter(Number(target.dataset.buildSlot), player);
      return;
    }
    if (action === "check-build-word") {
      const player = target.dataset.player;
      checkBuildWord(player);
      return;
    }
    if (action === "reset-build-word") {
      const state = ensureBuildState();
      if (state.waiting) return;
      setupBuildWord(state);
      feedbackText = saveData.settings.language === "en" ? "Word builder reset." : "Binaan perkataan diset semula.";
      render();
      return;
    }
    if (action === "speak-read-word") {
      const state = ensureReadWordState();
      const player = target.dataset.player;
      const t = (gameMode === "coop" && player === "p2") ? state.p2Target : (gameMode === "coop" && player === "p1") ? state.p1Target : state.target;
      speak(t.roman);
      return;
    }
    if (action === "answer-read-word") {
      answerReadWord(target.dataset.wordId, target.dataset.player);
      return;
    }
    if (action === "select-story-word") {
      if (storyAudioPlaying) stopStoryAudio();
      const state = ensureStoryState();
      state.selectedWordIndex = Number(target.dataset.wordIndex);
      const currentStory = getStories()[state.storyIndex];
      const word = currentStory.words[state.selectedWordIndex] || currentStory.words[0];
      speak(word.roman);
      render();
      return;
    }
    if (action === "toggle-story-audio") {
      if (storyAudioPlaying) {
        stopStoryAudio();
        render();
      } else {
        playStoryAudio(getStories()[ensureStoryState().storyIndex]);
      }
      return;
    }
    if (action === "speak-story-word") {
      const state = ensureStoryState();
      const currentStory = getStories()[state.storyIndex];
      const selectedIndex = state.selectedWordIndex !== undefined ? state.selectedWordIndex : 0;
      const word = currentStory.words[selectedIndex] || currentStory.words[0];
      speak(word.roman);
      return;
    }
    if (action === "speak-review-word") {
      speak(target.dataset.wordRoman);
      return;
    }
    if (action === "continue-story-review") {
      const state = ensureStoryState();
      if (!state.storyReview) return;
      state.storyReview = null;
      state.waiting = false;
      state.storyIndex++;
      if (state.storyIndex >= getStories().length) {
        finishStage("level11", "story-quiz", gameMode === "coop" ? state.p1Marks : state.marks, gameMode === "coop" ? state.p2Marks : 0);
      } else {
        setupStoryStage(state);
        render();
      }
      return;
    }
    if (action === "answer-story") {
      answerStory(target.dataset.wordId, target.dataset.player);
      return;
    }
    if (action === "finish-story") {
      const state = ensureStoryState();
      finishStage("level11", "story-quiz", gameMode === "coop" ? state.p1Marks : 20, gameMode === "coop" ? state.p2Marks : 0);
      return;
    }
    if (action === "speak-adventure-audio") {
      speak(target.dataset.speakText);
      return;
    }
    if (action === "answer-adventure") {
      const state = ensureAdventureState();
      const player = target.dataset.player;
      const val = target.dataset.value;
      const hiddenId = target.dataset.hiddenId;
      if (gameMode === "coop" && player) {
        const pState = player === "p1" ? state.p1 : state.p2;
        if (pState.answered || pState.waiting) return;
        const quest = state.questions[pState.index];
        const isCorrect = val === quest.answer;
        
        if (quest.type === "hidden") {
          const foundKey = player === "p1" ? "p1Found" : "p2Found";
          const wrongKey = player === "p1" ? "p1Wrong" : "p2Wrong";
          if (!pState[foundKey]) pState[foundKey] = [];
          if (isCorrect) {
            pState[foundKey].push(hiddenId);
            pState.answered = true;
            pState.marks += 10;
            
            if (!pState[wrongKey]) {
              updateStreak(pState, true, player.toUpperCase());
            }
            
            speak("Good job");
            pState.waiting = true;
            render();
            setTimeout(() => {
              pState.index++;
              pState.answered = false;
              pState.lastWrong = null;
              pState[wrongKey] = null;
              pState.waiting = false;
              pState[foundKey] = [];
              if (state.p1.index >= state.questions.length && state.p2.index >= state.questions.length) {
                finishStage("level12", "adventure-quiz", state.p1.marks, state.p2.marks);
              } else {
                render();
              }
            }, 1500);
          } else {
            updateStreak(pState, false, player.toUpperCase());
            pState[wrongKey] = hiddenId;
            speak("Try again");
            render();
            setTimeout(() => {
              if (pState[wrongKey] === hiddenId) {
                pState[wrongKey] = null;
                render();
              }
            }, 800);
          }
        } else {
          if (isCorrect) {
            pState.answered = true;
            pState.marks += 10;
            
            if (!pState.lastWrong) {
              updateStreak(pState, true, player.toUpperCase());
            }
            
            pState.lastWrong = null;
            speak("Good job");
            pState.waiting = true;
            render();
            setTimeout(() => {
              pState.index++;
              pState.answered = false;
              pState.lastWrong = null;
              pState.waiting = false;
              if (state.p1.index >= state.questions.length && state.p2.index >= state.questions.length) {
                finishStage("level12", "adventure-quiz", state.p1.marks, state.p2.marks);
              } else {
                render();
              }
            }, 1500);
          } else {
            updateStreak(pState, false, player.toUpperCase());
            pState.lastWrong = val;
            speak("Try again");
            render();
          }
        }
      } else {
        answerAdventure(val, hiddenId);
      }
      return;
    }
    if (action === "select-postcard") {
      const state = ensurePostOfficeState();
      if (state.waiting) return;
      state.selectedId = state.target.id;
      state.lastWrongId = null;
      speak(state.target.roman);
      feedbackText = saveData.settings.language === "en"
        ? "Now choose the mailbox that matches the word."
        : "Sekarang pilih peti surat yang sepadan dengan perkataan.";
      render();
      return;
    }
    if (action === "speak-postcard") {
      const state = ensurePostOfficeState();
      speak(state.target.roman);
      return;
    }
    if (action === "deliver-postcard") {
      const state = ensurePostOfficeState();
      if (state.waiting || !state.selectedId) return;
      const wordId = target.dataset.wordId;
      if (wordId !== state.target.id) {
        state.lastWrongId = wordId;
        state.selectedId = null;
        state.streak = 0;
        feedbackText = saveData.settings.language === "en"
          ? "That mailbox belongs to another word. Try the Jawi mail again!"
          : "Peti itu untuk perkataan lain. Cuba surat Jawi sekali lagi!";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
        render();
        setTimeout(() => {
          if (state.lastWrongId === wordId) {
            state.lastWrongId = null;
            render();
          }
        }, 900);
        return;
      }
      state.deliveredId = wordId;
      awardSticker(p1ProfileId, wordId);
      state.waiting = true;
      state.marks += 10;
      updateStreak(state, true, "");
      feedbackText = saveData.settings.language === "en"
        ? "Correct delivery! The Jawi letter reached the right home."
        : "Penghantaran betul! Surat Jawi sampai ke rumah yang tepat.";
      speak("Good job");
      render();
      setTimeout(() => {
        state.wordIndex++;
        if (state.wordIndex >= 5) {
          finishStage("level13", "post-office", state.marks, 0);
        } else {
          setupPostOfficeRound(state);
          render();
        }
      }, 1200);
      return;
    }
    if (action === "story-sequence-speak") {
      const state = ensureStorySequencerState();
      speak(state.target.sentences.map((sentence) => sentence.roman).join(" "));
      return;
    }
    if (action === "story-sequence-reset") {
      const state = ensureStorySequencerState();
      if (state.waiting || !state.answer.length) return;
      const tileId = state.answer.pop();
      const tile = state.tiles.find((item) => item.id === tileId);
      if (tile) tile.used = false;
      state.lastWrongId = null;
      feedbackText = saveData.settings.language === "en" ? "Try the last scene again." : "Cuba adegan terakhir sekali lagi.";
      render();
      return;
    }
    if (action === "story-sequence-card") {
      const state = ensureStorySequencerState();
      if (state.waiting) return;
      const tile = state.tiles.find((item) => item.id === target.dataset.tileId);
      if (!tile || tile.used) return;
      const expectedId = state.target.sentences[state.answer.length] && state.target.sentences[state.answer.length].id;
      if (tile.id !== expectedId) {
        state.lastWrongId = tile.id;
        state.streak = 0;
        feedbackText = saveData.settings.language === "en" ? "That scene comes later. Find the story beginning." : "Adegan itu datang kemudian. Cari permulaan cerita.";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
        render();
        setTimeout(() => {
          if (state.lastWrongId === tile.id) {
            state.lastWrongId = null;
            render();
          }
        }, 850);
        return;
      }
      tile.used = true;
      state.answer.push(tile.id);
      state.lastWrongId = null;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      speak(tile.roman);
      if (state.answer.length >= state.target.sentences.length) {
        state.waiting = true;
        state.marks += 10;
        updateStreak(state, true, "");
        feedbackText = saveData.settings.language === "en" ? "The story crossed the bridge!" : "Cerita sudah melintasi jambatan!";
        speak(state.target.sentences.map((sentence) => sentence.roman).join(" "));
        render();
        setTimeout(() => {
          state.roundIndex++;
          if (state.roundIndex >= 4) {
            finishStage("level16", "story-sequencer", state.marks, 0);
          } else {
            setupStorySequencerRound(state);
            feedbackText = saveData.settings.language === "en" ? "A new story path is ready." : "Laluan cerita baharu sedia.";
            render();
          }
        }, 1100);
      } else {
        feedbackText = saveData.settings.language === "en" ? "Good scene! What happens next?" : "Adegan yang baik! Apa berlaku seterusnya?";
        render();
      }
      return;
    }    if (action === "sentence-speak") {
      const state = ensureSentenceGardenState();
      speak(state.target.roman);
      return;
    }
    if (action === "sentence-reset") {
      const state = ensureSentenceGardenState();
      if (state.waiting || !state.answer.length) return;
      const tileId = state.answer.pop();
      const tile = state.tiles.find((item) => item.id === tileId);
      if (tile) tile.used = false;
      state.lastWrongId = null;
      feedbackText = saveData.settings.language === "en" ? "Try the last word again." : "Cuba perkataan terakhir sekali lagi.";
      render();
      return;
    }
    if (action === "sentence-word") {
      const state = ensureSentenceGardenState();
      if (state.waiting) return;
      const tile = state.tiles.find((item) => item.id === target.dataset.tileId);
      if (!tile || tile.used) return;
      const expectedId = state.target.words[state.answer.length] && state.target.words[state.answer.length].id;
      if (tile.id !== expectedId) {
        state.lastWrongId = tile.id;
        state.streak = 0;
        feedbackText = saveData.settings.language === "en" ? "That word belongs later. Find the sentence beginning." : "Perkataan itu datang kemudian. Cari permulaan ayat.";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
        render();
        setTimeout(() => {
          if (state.lastWrongId === tile.id) {
            state.lastWrongId = null;
            render();
          }
        }, 850);
        return;
      }
      tile.used = true;
      state.answer.push(tile.id);
      state.lastWrongId = null;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      speak(tile.roman);
      if (state.answer.length >= state.target.words.length) {
        state.waiting = true;
        state.marks += 10;
        updateStreak(state, true, "");
        feedbackText = saveData.settings.language === "en" ? "The sentence is growing beautifully!" : "Ayat tumbuh dengan cantik!";
        speak(state.target.roman);
        render();
        setTimeout(() => {
          state.roundIndex++;
          if (state.roundIndex >= 5) {
            finishStage("level15", "sentence-garden", state.marks, 0);
          } else {
            setupSentenceGardenRound(state);
            feedbackText = saveData.settings.language === "en" ? "A new sentence is ready to grow." : "Ayat baharu sedia untuk tumbuh.";
            render();
          }
        }, 1100);
      } else {
        feedbackText = saveData.settings.language === "en" ? "Good word! Find what comes next." : "Perkataan yang baik! Cari yang seterusnya.";
        render();
      }
      return;
    }    if (action === "forge-speak-word") {
      const state = ensureWordForgeState();
      speak(state.target.roman);
      return;
    }
    if (action === "forge-reset-answer") {
      const state = ensureWordForgeState();
      if (state.waiting || !state.answer.length) return;
      const tileIndex = state.answer.length - 1;
      const character = state.answer.pop();
      const tile = state.tiles.find((item) => item.character === character && item.used);
      if (tile) tile.used = false;
      state.lastWrongId = null;
      feedbackText = saveData.settings.language === "en" ? "Try the last letter again." : "Cuba huruf terakhir sekali lagi.";
      render();
      return;
    }
    if (action === "forge-letter") {
      const state = ensureWordForgeState();
      if (state.waiting) return;
      const tile = state.tiles.find((item) => item.id === target.dataset.tileId);
      if (!tile || tile.used) return;
      const expected = Array.from(state.target.jawi || "")[state.answer.length];
      if (tile.character !== expected) {
        state.lastWrongId = tile.id;
        state.streak = 0;
        feedbackText = saveData.settings.language === "en" ? "That letter comes later. Look for the next sound." : "Huruf itu datang kemudian. Cari bunyi seterusnya.";
        recordSessionAnswer(false, typeof player === "string" && player ? player.toUpperCase() : "");
        speak("Try again");
        render();
        setTimeout(() => {
          if (state.lastWrongId === tile.id) {
            state.lastWrongId = null;
            render();
          }
        }, 850);
        return;
      }
      tile.used = true;
      state.answer.push(tile.character);
      state.lastWrongId = null;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      speak(tile.character);
      if (state.answer.length >= Array.from(state.target.jawi || "").length) {
        state.waiting = true;
        state.marks += 10;
        feedbackText = saveData.settings.language === "en" ? "The lantern is glowing! Great spelling." : "Tanglung sudah menyala! Ejaan yang hebat.";
        speak(state.target.roman);
        render();
        setTimeout(() => {
          state.roundIndex++;
          if (state.roundIndex >= 5) {
            finishStage("level14", "word-forge", state.marks, 0);
          } else {
            setupWordForgeRound(state);
            feedbackText = saveData.settings.language === "en" ? "New word, new spark. Build it one tile at a time." : "Perkataan baharu, sinaran baharu. Bina satu keping demi satu.";
            render();
          }
        }, 1100);
      } else {
        feedbackText = saveData.settings.language === "en" ? "Nice! Find the next letter." : "Bagus! Cari huruf seterusnya.";
        render();
      }
      return;
    }    if (action === "next-adventure") {
      // Obsolete click action, auto-advances now
      return;
    }
  }

  function handleInput(event) {
    const action = event.target.dataset.action;
    if (action === "change-music-volume") { saveData.settings.musicVolume = Number(event.target.value); updateMusicVolume(); persist(); }
    else if (action === "change-voice-volume") { saveData.settings.voiceVolume = Number(event.target.value); persist(); }
  }

  function handleChange(event) {
    if (event.target.dataset.action === "filter-workshop-group") {
      workshopGroupFilter = event.target.value || "all";
      render();
      return;
    }
    if (event.target.id === "storyWorkshopImport") {
      importStoryWorkshopFile(event.target.files && event.target.files[0]);
    }
  }
  function handleSubmit(event) {
    if (event.target.id === "storyWorkshopForm") {
      saveStoryWorkshop(event.target);
      return;
    }    if (event.target.id !== "profileForm") return;
    event.preventDefault();
    const profile = GameStorage.addProfile(saveData, new FormData(event.target).get("playerName"));
    if (selectingPlayer2) {
      p2ProfileId = profile.id;
      selectingPlayer2 = false;
      profileModalOpen = false;
      persist();
      setScreen("levelSelect");
    } else {
      saveData.lastProfileId = profile.id;
      p1ProfileId = profile.id;
      persist();
      profileModalOpen = false;
      setScreen("mainMenu");
    }
  }

  function handleDirectionalWorldMapFocus(event) {
    const current = event.target.closest(".world-chapter-node");
    if (!current || !document.body.classList.contains("game-fit-mode")) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    const nodes = Array.from(app.querySelectorAll(".world-chapter-node"));
    if (!nodes.length) return;
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      nodes[event.key === "Home" ? 0 : nodes.length - 1].focus({ preventScroll: true });
      return;
    }
    if (!direction) return;
    const currentRect = current.getBoundingClientRect();
    const currentX = currentRect.left + currentRect.width / 2;
    const currentY = currentRect.top + currentRect.height / 2;
    const candidate = nodes
      .filter((node) => node !== current)
      .map((node) => {
        const rect = node.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - currentX;
        const dy = rect.top + rect.height / 2 - currentY;
        const forward = dx * direction[0] + dy * direction[1];
        const sideways = Math.abs(dx * direction[1] - dy * direction[0]);
        return { node, forward, sideways, score: forward + sideways * 2.2 };
      })
      .filter((item) => item.forward > 6)
      .sort((a, b) => a.score - b.score)[0];
    if (!candidate) return;
    event.preventDefault();
    candidate.node.focus({ preventScroll: true });
  }
  app.addEventListener("input", handleInput);
  app.addEventListener("change", handleChange);
  app.addEventListener("click", handleClick);
  app.addEventListener("keydown", handleDirectionalWorldMapFocus);
  app.addEventListener("keydown", (event) => {
    if (!letterFormsOpen) return;
    const dialog = document.querySelector('.letter-forms-card');
    if (!dialog) return;
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.querySelector('[data-action="close-letter-forms"]')?.click();
    } else if (event.key === "Tab") {
      const buttons = [...dialog.querySelectorAll('button:not(:disabled)')];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    }
  });
  app.addEventListener("submit", handleSubmit);
  // Sandboxed iframes without `allow-forms` block native form submission before the
  // submit event fires. Handle our own forms from the submit button click instead.
  app.addEventListener("click", (event) => {
    const button = event.target.closest && event.target.closest('button[type="submit"]');
    const form = button && button.form;
    if (!form || !app.contains(form) || (form.id !== "profileForm" && form.id !== "storyWorkshopForm")) return;
    event.preventDefault();
    if (!form.reportValidity()) return;
    handleSubmit({ target: form, preventDefault() {} });
  }, true);
  render();

  let liveLeaderboardRows = null;
  function triggerLiveLeaderboardSync() {
    if (!window.OnlineLeague || !onlineFeaturesAvailable()) return;
    const cfg = window.OnlineLeague.getConfig();
    if (!cfg.enabled) return;
    const profile = activeProfile() || { name: "Explorer", totalMarks: 0, avatar: "owl" };
    window.OnlineLeague.syncMyProfileAndScores({
      name: profile.name,
      totalMarks: profile.totalMarks || 0,
      avatarKey: profile.avatar
    }).then((res) => {
      if (res && res.success && res.data && res.data.playerId) {
        if (!profile.onlineLeague) profile.onlineLeague = {};
        profile.onlineLeague.playerId = res.data.playerId;
        if (window.GameStorage && window.GameStorage.save) window.GameStorage.save(saveData);
      }
      return window.OnlineLeague.fetchWeeklyLeaderboard();
    }).then(res => {
      if (res && res.success && res.data && Array.isArray(res.data.leaderboard)) {
        liveLeaderboardRows = res.data.leaderboard;
        render();
      }
    }).catch(err => console.warn("Live leaderboard sync error:", err));
  }

  function renderJawiLeague() {
    if (!onlineFeaturesAvailable()) return renderMoreMenu();
    const isEn = saveData.settings.language === "en";
    const profile = activeProfile() || { name: "Explorer", totalMarks: 0, avatar: "owl" };
    const onlineCfg = (window.OnlineLeague && window.OnlineLeague.getConfig()) || { enabled: false, syncStatus: "offline" };
    const isOnline = onlineCfg.enabled && onlineCfg.syncStatus === "synced";
    const leaderboardPageSize = 5;
    const leaderboardPageCount = Math.max(1, Math.ceil((liveLeaderboardRows || []).length / leaderboardPageSize));
    leaguePage = Math.max(0, Math.min(leaderboardPageCount - 1, leaguePage));
    const leaderboardStart = leaguePage * leaderboardPageSize;
    const visibleLeaderboardRows = (liveLeaderboardRows || []).slice(leaderboardStart, leaderboardStart + leaderboardPageSize);
    let rowsHtml = "";
    if (visibleLeaderboardRows.length > 0) {
      const myPlayerId = (profile.onlineLeague && profile.onlineLeague.playerId) || (window.OnlineLeague && window.OnlineLeague.getConfig().playerId);
      const avatarMap = { owl: "&#129417;", cat: "&#128049;", tiger: "&#128047;", fox: "&#129418;", panda: "&#128060;", rabbit: "&#128048;", lion: "&#129409;", bear: "&#128059;" };
      rowsHtml = visibleLeaderboardRows.map((row, index) => {
        const globalIndex = leaderboardStart + index;
        const rankMedal = globalIndex === 0 ? "&#129351;" : (globalIndex === 1 ? "&#129352;" : (globalIndex === 2 ? "&#129353;" : "&#127942;"));
        const isMe = Boolean(myPlayerId && row.playerId === myPlayerId);
        const avatarIcon = avatarMap[row.avatarKey] || "&#129417;";
        const rowBg = isMe ? "rgba(255,215,0,0.18)" : "var(--bg-secondary)";
        return `<div class="league-row" style="background:${rowBg};"><span>${rankMedal} #${row.rank || (globalIndex + 1)} ${avatarIcon} ${escapeHtml(row.nickname)}${isMe ? " (You)" : ""}</span><strong>${row.verifiedPoints || 0} ${isEn ? "marks" : "markah"}</strong></div>`;
      }).join("");
    } else {
      rowsHtml = `<div class="league-row is-local"><span>&#129351; #1 ${escapeHtml(profile.name)} (You)</span><strong>${profile.totalMarks || 0} ${isEn ? "marks" : "markah"}</strong></div><div class="league-row is-local"><span>&#129352; #2 CerdikOwl</span><strong>40 ${isEn ? "marks" : "markah"}</strong></div><div class="league-row is-local"><span>&#129353; #3 RajinJawi</span><strong>25 ${isEn ? "marks" : "markah"}</strong></div>`;
    }
    const pager = leaderboardPageCount > 1 ? `<div class="fit-page-controls league-page-controls"><button class="button-secondary" data-action="change-league-page" data-direction="-1" ${leaguePage === 0 ? "disabled" : ""}>&#8592; ${isEn ? "Previous" : "Sebelum"}</button><span>${isEn ? "Rank page" : "Halaman kedudukan"} ${leaguePage + 1}/${leaderboardPageCount}</span><button class="button-secondary" data-action="change-league-page" data-direction="1" ${leaguePage >= leaderboardPageCount - 1 ? "disabled" : ""}>${isEn ? "Next" : "Seterusnya"} &#8594;</button></div>` : "";
    const body = `<section class="more-menu-panel league-fit-panel bounce-in" style="max-width:850px;"><div class="more-menu-intro"><span class="level-state ${isOnline ? "good" : "warning"}">${isOnline ? (isEn ? "ONLINE VERIFIED LEAGUE" : "LIGA DALAM TALIAN SAH") : (isEn ? "OFFLINE / LOCAL PLAY" : "LUAR TALIAN / MAIN TEMPATAN")}</span><h2>&#127942; ${isEn ? "Weekly Jawi Learning League" : "Liga Pembelajaran Jawi Mingguan"}</h2><p class="subtitle">${isEn ? "Earn verified Daily Route marks and celebrate learning progress safely with family or classmates." : "Kumpul markah Laluan Harian yang sah dan rai kejayaan belajar secara selamat bersama keluarga atau rakan kelas."}</p></div><div class="league-summary-card"><span>&#129417;</span><div><h3>${escapeHtml(profile.name)} (${isEn ? "Safe Nickname" : "Nama Gelaran"})</h3><p>${isEn ? "Weekly League Score:" : "Markah Liga Mingguan:"} <strong>${profile.totalMarks || 0}</strong> ${isEn ? "marks" : "markah"}</p></div><b>${isEn ? "Tier: Builder" : "Tahap: Pembina"}</b></div><div class="leaderboard-podium-section"><h3>&#127775; ${isEn ? "Weekly Group Leaderboard (Invite-Only)" : "Papan Pemuka Kumpulan Mingguan (Jemputan)"}</h3><p>${isEn ? "Child-safe: no real full names, photos, or direct messaging." : "Mesra kanak-kanak: tiada nama penuh sebenar, foto atau mesej langsung."}</p><div class="leaderboard-rows">${rowsHtml}</div>${pager}</div><div class="parent-privacy-box"><h4>&#128274; ${isEn ? "Guardian Controls & Privacy First" : "Kawalan Penjaga & Privasi Utama"}</h4><p>${isEn ? "Online rankings are optional and require guardian activation. Local play always works offline." : "Kedudukan dalam talian adalah pilihan dan memerlukan pengaktifan penjaga. Main tempatan sentiasa berfungsi luar talian."}</p><button class="menu-button league-sync-button ${onlineCfg.enabled ? "is-disable" : "is-enable"}" data-action="toggle-online-league">${onlineCfg.enabled ? (isEn ? "Disable Online Sync" : "Lumpuhkan Sync Dalam Talian") : (isEn ? "Enable Online Sync (Guardian)" : "Aktifkan Sync Dalam Talian (Penjaga)")}</button></div></section>`;
    return pageShell(isEn ? "Jawi League" : "Liga Jawi", "", body, backButton(screenParams.returnScreen || "moreMenu"));
  }
  function renderMoreMenu() {
    const isEn = saveData.settings.language === "en";
    const body = `<section class="more-menu-panel bounce-in">
      <div class="more-menu-intro"><span class="level-state good">${isEn ? "Your Jawi toolkit" : "Kit Jawi anda"}</span><h2>${isEn ? "More Activities" : "Aktiviti Lain"}</h2><p class="subtitle">${isEn ? "Choose extra ways to practise, collect, and manage your learning journey." : "Pilih cara tambahan untuk berlatih, mengumpul, dan mengurus perjalanan pembelajaran anda."}</p></div>
      <div class="more-menu-grid">
        <button class="menu-button more-destination-card" data-action="start-daily-route"><span class="menu-icon">${gameIcon("route")}</span> ${isEn ? "Daily Route" : "Laluan Harian"}</button>
        <button class="menu-button more-destination-card" data-action="open-pronunciation"><span class="menu-icon">${gameIcon("microphone")}</span> ${isEn ? "Pronunciation Studio" : "Studio Sebutan"}</button>
        <button class="menu-button more-destination-card" data-action="go" data-screen="dashboard"><span class="menu-icon">${gameIcon("progress")}</span> ${t("progress")}</button>
        <button class="menu-button more-destination-card menu-coop" data-action="start-coop"><span class="menu-icon">&#128107;</span> ${t("together")}</button>
        ${onlineFeaturesAvailable() ? `<button class="menu-button menu-league" data-action="open-league"><span class="menu-icon">&#127942;</span> ${isEn ? "Jawi League" : "Liga Jawi"}</button>` : ""}
        <button class="menu-button more-destination-card menu-story-review" data-action="start-story-review"><span class="menu-icon">&#128218;</span> ${isEn ? "Story Camp" : "Kem Cerita"}</button>
        <button class="menu-button more-destination-card menu-detective" data-action="open-detective-book"><span class="menu-icon">🔎</span> ${isEn ? "Detective Book" : "Buku Detektif"}</button>
        <button class="menu-button more-destination-card menu-passport" data-action="open-passport"><span class="menu-icon">&#127183;</span> ${isEn ? "Mission Passport" : "Pasport Misi"}</button>
        <button class="menu-button more-destination-card menu-parent" data-action="go" data-screen="parentDashboard"><span class="menu-icon">&#128106;</span> ${isEn ? "Parent View" : "Paparan Ibu Bapa"}</button>
        <button class="menu-button more-destination-card menu-workshop" data-action="open-story-workshop"><span class="menu-icon">&#128221;</span> ${isEn ? "Story Workshop" : "Bengkel Cerita"}</button>
        <button class="menu-button more-destination-card menu-settings" data-action="go" data-screen="settings"><span class="menu-icon">⚙️</span> ${t("settings")}</button>
        <button class="menu-button more-destination-card menu-level-list" data-action="go" data-screen="levelSelect"><span class="menu-icon">&#9776;</span> ${isEn ? "Level List" : "Senarai Tahap"}</button>
      </div>
    </section>`;
    return pageShell(isEn ? "More Activities" : "Aktiviti Lain", "", body, backButton("mainMenu"));
  }

  function renderParentDashboard() {
    const profile = activeProfile() || { name: "Player", completedLevels: [], unlockedLevels: [], letterMastery: {}, activityLog: [], sessions: [], dailyRoute: {} };
    const isEn = saveData.settings.language === "en";
    const completed = profile.completedLevels || [];
    const activityLog = new Set(profile.activityLog || []);
    const today = new Date();
    const dayKey = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
    let cursor = new Date(today);
    if (!activityLog.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (activityLog.has(dayKey(cursor)) && streak < 60) { streak += 1; cursor.setDate(cursor.getDate() - 1); }
    const week = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      return { active: activityLog.has(dayKey(date)), label: date.toLocaleDateString(isEn ? "en-US" : "ms-MY", { weekday: "short" }) };
    });
    const weekDots = week.map((day) => '<div class="parent-week-day ' + (day.active ? "is-active" : "") + '"><span>' + (day.active ? "&#10003;" : "&#9675;") + '</span><small>' + escapeHtml(day.label) + '</small></div>').join("");
    const letters = GameData.jawiLetters.map((letter) => ({ letter, mastery: (profile.letterMastery || {})[letter.letter] || { attempts: 0, confidence: 50, wrong: 0 } }));
    const attempted = letters.filter((entry) => Number(entry.mastery.attempts || 0) > 0);
    const mastered = letters.filter((entry) => Number(entry.mastery.attempts || 0) >= 3 && Number(entry.mastery.confidence || 0) >= 70);
    const average = attempted.length ? Math.round(attempted.reduce((sum, entry) => sum + Number(entry.mastery.confidence || 0), 0) / attempted.length) : 0;
    const review = letters.slice().sort((a, b) => Number(a.mastery.confidence || 0) - Number(b.mastery.confidence || 0) || Number(b.mastery.wrong || 0) - Number(a.mastery.wrong || 0)).slice(0, 8);
    const letterCards = review.map((entry) => {
      const confidence = Math.max(0, Math.min(100, Number(entry.mastery.confidence || 0)));
      const label = Number(entry.mastery.attempts || 0) === 0 ? (isEn ? "New" : "Baharu") : confidence >= 70 ? (isEn ? "Strong" : "Baik") : (isEn ? "Review" : "Ulang kaji");
      return '<div class="parent-letter-card"><span class="parent-letter-glyph jawi">' + escapeHtml(entry.letter.letter) + '</span><div class="parent-letter-info"><strong>' + escapeHtml(entry.letter.name) + '</strong><small>' + label + ' &middot; ' + Number(entry.mastery.attempts || 0) + '</small><div class="parent-confidence-track"><span style="width:' + confidence + '%"></span></div></div><b>' + confidence + '%</b></div>';
    }).join("");
    const nextLevel = GameData.levels.find((level, index) => !completed.includes(level.id) && (index === 0 || (profile.unlockedLevels || []).includes(level.id))) || GameData.levels[0];
    const weak = review.find((entry) => Number(entry.mastery.attempts || 0) > 0 && Number(entry.mastery.confidence || 0) < 70);
    const recommendation = weak ? (isEn ? "Review " + weak.letter.name + " in Letter Sounds." : "Ulang kaji " + weak.letter.name + " dalam Huruf dan Bunyi.") : (isEn ? "Continue with " + getL(nextLevel, "shortTitle") + "." : "Teruskan dengan " + getL(nextLevel, "shortTitle") + ".");
    const completion = Math.round((completed.length / GameData.levels.length) * 100);
    const stops = profile.dailyRoute && Array.isArray(profile.dailyRoute.completedStops) ? profile.dailyRoute.completedStops.length : 0;
    const sessions = Array.isArray(profile.sessions) ? profile.sessions.slice(0, 4) : [];
    const sessionRows = sessions.map((session) => {
      const level = GameData.levels.find((item) => (session.activities || []).includes(item.id));
      const date = new Date(session.startedAt);
      const label = Number.isNaN(date.getTime()) ? session.dateKey : date.toLocaleDateString(isEn ? "en-US" : "ms-MY", { day: "numeric", month: "short" });
      return '<div class="recent-session-item"><span class="recent-session-icon">&#128218;</span><div><strong>' + escapeHtml(level ? getL(level, "shortTitle") : (isEn ? "Practice" : "Latihan")) + '</strong><small>' + escapeHtml(label) + '</small></div><b>+' + Number(session.marks || 0) + '</b></div>';
    }).join("") || '<span class="parent-empty-state">' + (isEn ? "Finish a level to record a session." : "Selesaikan tahap untuk merekod sesi.") + '</span>';
    const milestones = completed.slice(-4).reverse().map((id) => GameData.levels.find((level) => level.id === id)).filter(Boolean).map((level) => '<span class="parent-recent-level"><b>' + level.number + '</b>' + escapeHtml(getL(level, "shortTitle")) + '</span>').join("") || '<span class="parent-empty-state">' + (isEn ? "Complete a mission to see it here." : "Selesaikan misi untuk melihatnya di sini.") + '</span>';
    const assignment = getActiveStoryAssignment(profile);
    const progress = assignment ? getStoryAssignmentProgress(profile, assignment) : null;
    const assignmentCard = assignment ? '<section class="parent-card parent-route-card assignment-route-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Assigned story goal" : "Matlamat cerita") + '</h3><p>' + escapeHtml(assignment.label) + '</p></div><strong>' + progress.completed + '/' + progress.total + '</strong></div><button class="button-primary" data-action="start-story-assignment" data-assignment-id="' + escapeHtml(assignment.id) + '">' + (isEn ? "Continue assignment" : "Teruskan tugasan") + ' &#8594;</button></section>' : '<section class="parent-card parent-route-card assignment-route-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Story assignment" : "Tugasan cerita") + '</h3><p>' + (isEn ? "Choose a story pack as the next goal." : "Pilih pek cerita sebagai matlamat seterusnya.") + '</p></div></div><button class="button-secondary" data-action="open-story-workshop">' + (isEn ? "Choose a goal" : "Pilih matlamat") + '</button></section>';
    const tab = (page, label) => '<button class="fit-page-tab ' + (parentDashboardPage === page ? "is-active" : "") + '" data-action="change-parent-dashboard-page" data-page="' + page + '">' + label + '</button>';
    const overview = '<div class="parent-fit-grid parent-overview-grid"><section class="parent-card parent-week-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "This week" : "Minggu ini") + '</h3><p>' + (isEn ? "Short, regular practice is the goal." : "Latihan singkat tetapi konsisten.") + '</p></div><strong>' + week.filter((day) => day.active).length + '/7</strong></div><div class="parent-week-grid">' + weekDots + '</div></section><section class="parent-card parent-recommendation"><span class="parent-recommendation-icon">&#128161;</span><h3>' + (isEn ? "Best next step" : "Langkah seterusnya") + '</h3><p>' + escapeHtml(recommendation) + '</p><button class="button-primary" data-action="parent-start-review" data-level-id="' + nextLevel.id + '">' + (isEn ? "Open practice" : "Buka latihan") + '</button></section><section class="parent-card parent-route-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Daily Route" : "Laluan Harian") + '</h3><p>' + (isEn ? "Three quick refreshers for today." : "Tiga latihan ringkas untuk hari ini.") + '</p></div><strong>' + stops + '/3</strong></div><button class="button-secondary" data-action="start-daily-route">&#128233; ' + (isEn ? "View route" : "Lihat laluan") + '</button></section><section class="parent-card parent-route-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Story Camp" : "Kem Cerita") + '</h3><p>' + (isEn ? "Review words that need another look." : "Ulang kaji perkataan yang perlu dilihat semula.") + '</p></div></div><button class="button-secondary" data-action="start-story-review">&#128218; ' + (isEn ? "Open camp" : "Buka kem") + '</button></section></div>';
    const skills = '<div class="parent-fit-grid parent-skills-grid"><section class="parent-card parent-letter-summary"><div class="parent-card-heading"><div><h3>' + (isEn ? "Letter confidence" : "Keyakinan huruf") + '</h3><p>' + (attempted.length ? average + '% ' + (isEn ? "average confidence" : "purata keyakinan") : (isEn ? "Confidence appears after the first practice." : "Keyakinan muncul selepas latihan pertama.")) + '</p></div><span class="parent-card-pill">' + mastered.length + ' ' + (isEn ? "strong" : "baik") + '</span></div><div class="parent-letter-grid">' + letterCards + '</div></section><section class="parent-card parent-recommendation"><span class="parent-recommendation-icon">&#127919;</span><h3>' + (isEn ? "Practice focus" : "Fokus latihan") + '</h3><p>' + escapeHtml(recommendation) + '</p><button class="button-primary" data-action="parent-start-review" data-level-id="' + nextLevel.id + '">' + (isEn ? "Practice now" : "Latih sekarang") + '</button></section></div>';
    const history = '<div class="parent-fit-grid parent-history-grid"><section class="parent-card parent-summary-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Recent practice" : "Latihan terkini") + '</h3><p>' + (isEn ? "Latest learning sessions." : "Sesi pembelajaran terkini.") + '</p></div></div><div class="recent-session-list">' + sessionRows + '</div></section><section class="parent-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Milestones" : "Pencapaian") + '</h3><p>' + (isEn ? "Completed missions." : "Misi yang telah selesai.") + '</p></div></div><div class="parent-recent-list">' + milestones + '</div></section>' + assignmentCard + '<section class="parent-card parent-route-card"><div class="parent-card-heading"><div><h3>Story Workshop / Bengkel Cerita</h3><p>' + (isEn ? "Create or share local story missions." : "Cipta atau kongsi misi cerita setempat.") + '</p></div></div><button class="button-secondary" data-action="open-story-workshop">' + (isEn ? "Open workshop" : "Buka bengkel") + '</button></section></div>';
    const content = parentDashboardPage === "skills" ? skills : parentDashboardPage === "history" ? history : overview;
    const metrics = '<div class="parent-metric-grid"><div class="parent-metric-card parent-metric-green"><span>&#128293;</span><small>' + (isEn ? "Streak" : "Turutan") + '</small><strong>' + streak + '</strong><em>' + (isEn ? "days" : "hari") + '</em></div><div class="parent-metric-card parent-metric-blue"><span>&#128197;</span><small>' + (isEn ? "Active" : "Aktif") + '</small><strong>' + (profile.activityLog || []).length + '</strong><em>' + (isEn ? "days" : "hari") + '</em></div><div class="parent-metric-card parent-metric-purple"><span>&#1575;</span><small>' + (isEn ? "Letters" : "Huruf") + '</small><strong>' + mastered.length + '</strong><em>/' + GameData.jawiLetters.length + '</em></div><div class="parent-metric-card parent-metric-gold"><span>&#127942;</span><small>' + (isEn ? "Adventure" : "Pengembaraan") + '</small><strong>' + completion + '%</strong><em>' + completed.length + '/' + GameData.levels.length + '</em></div></div>';
    const body = '<section class="parent-dashboard fit-parent-dashboard bounce-in"><div class="parent-dashboard-hero"><div><span class="parent-kicker">' + (isEn ? "Family view" : "Paparan keluarga") + '</span><h2>' + escapeHtml(profile.name) + (isEn ? " learning journey" : " &middot; perjalanan pembelajaran") + '</h2></div><div class="parent-device-note">&#128274; ' + (isEn ? "Saved on this device" : "Disimpan pada peranti ini") + '</div></div>' + metrics + '<nav class="fit-page-tabs parent-fit-tabs">' + tab("overview", isEn ? "Overview" : "Ringkasan") + tab("skills", isEn ? "Skills" : "Kemahiran") + tab("history", isEn ? "History" : "Sejarah") + '</nav><div class="parent-fit-stage">' + content + '</div></section>';
    return pageShell(isEn ? "Parent Dashboard" : "Papan Pemuka Ibu Bapa", "", body, backButton("moreMenu"));
  }

  function renderStoryWorkshop() {
    const isEn = saveData.settings.language === "en";
    const allStories = Array.isArray(saveData.customStories) ? saveData.customStories : [];
    const groups = [...new Set(allStories.map((story) => story.group || "Umum"))].sort((a, b) => a.localeCompare(b));
    if (workshopGroupFilter !== "all" && !groups.includes(workshopGroupFilter)) workshopGroupFilter = "all";
    const filtered = workshopGroupFilter === "all" ? allStories : allStories.filter((story) => (story.group || "Umum") === workshopGroupFilter);
    const pageSize = 3;
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    workshopLibraryPage = Math.max(0, Math.min(workshopLibraryPage, pageCount - 1));
    const visibleStories = filtered.slice(workshopLibraryPage * pageSize, workshopLibraryPage * pageSize + pageSize);
    const options = ["all"].concat(groups).map((group) => '<option value="' + escapeHtml(group) + '"' + (workshopGroupFilter === group ? " selected" : "") + '>' + (group === "all" ? (isEn ? "All groups" : "Semua kumpulan") : escapeHtml(group)) + '</option>').join("");
    const storyCards = visibleStories.map((story) => '<div class="workshop-story-card"><div><strong>' + escapeHtml(story.title_ms || story.title_en) + '</strong><small class="workshop-story-meta">' + escapeHtml(story.title_en || story.title_ms) + ' &middot; ' + escapeHtml(story.group || "Umum") + ' &middot; ' + story.words.length + ' ' + (isEn ? "words" : "perkataan") + '</small></div><button class="button-secondary workshop-delete-button" data-action="delete-custom-story" data-story-id="' + escapeHtml(story.id) + '">' + (isEn ? "Delete" : "Padam") + '</button></div>').join("") || '<div class="workshop-empty">' + (allStories.length ? (isEn ? "No stories match this group." : "Tiada cerita sepadan dengan kumpulan ini.") : (isEn ? "No custom stories yet. Create the first one." : "Belum ada cerita tersuai. Cipta cerita pertama.")) + '</div>';
    const libraryPager = pageCount > 1 ? '<div class="fit-page-controls workshop-page-controls"><button class="button-secondary" data-action="change-workshop-library-page" data-direction="-1"' + (workshopLibraryPage === 0 ? " disabled" : "") + '>&#8592;</button><span>' + (workshopLibraryPage + 1) + '/' + pageCount + '</span><button class="button-secondary" data-action="change-workshop-library-page" data-direction="1"' + (workshopLibraryPage >= pageCount - 1 ? " disabled" : "") + '>&#8594;</button></div>' : "";
    const transfer = '<div class="workshop-transfer-tools"><div><strong>' + (isEn ? "Share story packs" : "Kongsi pek cerita") + '</strong><small>' + (isEn ? "Export or import a JSON pack for another offline device." : "Eksport atau import pek JSON untuk peranti luar talian lain.") + '</small></div><div class="workshop-transfer-actions"><button class="button-secondary" type="button" data-action="export-custom-stories">&#128228; ' + (isEn ? "Export" : "Eksport") + '</button><button class="button-secondary" type="button" data-action="import-custom-stories">&#128194; ' + (isEn ? "Import" : "Import") + '</button><input id="storyWorkshopImport" type="file" accept=".json,application/json" hidden></div></div>';
    const profiles = (saveData.profileOrder || []).map((id) => saveData.profiles[id]).filter(Boolean);
    const analytics = allStories.slice(0, 4).map((story) => {
      const totals = profiles.reduce((sum, profile) => { const stats = profile.storyAnalytics && profile.storyAnalytics[story.id]; if (stats) { sum.attempts += Number(stats.attempts || 0); sum.correct += Number(stats.correct || 0); } return sum; }, { attempts: 0, correct: 0 });
      const rate = totals.attempts ? Math.round((totals.correct / totals.attempts) * 100) : 0;
      return '<div class="workshop-analytics-row"><div><strong>' + escapeHtml(story.title_ms || story.title_en) + '</strong><small>' + escapeHtml(story.group || "Umum") + '</small></div><span>' + rate + '%<small>' + totals.attempts + ' ' + (isEn ? "answers" : "jawapan") + '</small></span></div>';
    }).join("") || '<span class="parent-empty-state">' + (isEn ? "Play a custom story to see results here." : "Mainkan cerita tersuai untuk melihat keputusan di sini.") + '</span>';
    const draft = (name) => escapeHtml(String(workshopDraft[name] || ""));
    const input = (label, name, required, placeholder) => '<label>' + label + '<input data-workshop-field name="' + name + '"' + (required ? " required" : "") + ' maxlength="140" value="' + draft(name) + '" placeholder="' + placeholder + '"></label>';
    const area = (label, name, required, placeholder) => '<label>' + label + '<textarea data-workshop-field name="' + name + '"' + (required ? " required" : "") + ' maxlength="360" placeholder="' + placeholder + '">' + draft(name) + '</textarea></label>';
    const fieldNames = ["storyTitleMs", "storyTitleEn", "storyGroup", "storyTags", "storyJawi", "storyRoman", "missionMs", "missionEn", "questionMs", "questionEn", "targetIndex"].concat(Array.from({ length: 4 }, (_, index) => ["wordJawi" + index, "wordRoman" + index, "wordMeaningEn" + index, "wordMeaningMs" + index]).flat());
    let visible = [];
    let stepContent = "";
    if (workshopCreateStep === 0) {
      visible = ["storyTitleMs", "storyTitleEn", "storyGroup", "storyTags"];
      stepContent = '<div class="workshop-form-grid">' + input(isEn ? "Malay title" : "Tajuk Melayu", "storyTitleMs", true, "Misi di taman") + input(isEn ? "English title" : "Tajuk Inggeris", "storyTitleEn", false, "Mission in the garden") + input(isEn ? "Class or group" : "Kelas atau kumpulan", "storyGroup", false, "Year 4 / Umum") + input("Tags", "storyTags", false, "family, revision") + '</div>';
    } else if (workshopCreateStep === 1) {
      visible = ["storyJawi", "storyRoman", "missionMs", "missionEn", "questionMs", "questionEn"];
      stepContent = '<div class="workshop-form-grid">' + area(isEn ? "Story in Jawi" : "Cerita dalam Jawi", "storyJawi", true, "Tulis cerita Jawi di sini") + area(isEn ? "Roman reading" : "Bacaan Rumi", "storyRoman", true, "Ali baca buku.") + input(isEn ? "Mission prompt Malay" : "Arahan misi Melayu", "missionMs", false, "Cari perkataan haiwan.") + input(isEn ? "Mission prompt English" : "Arahan misi Inggeris", "missionEn", false, "Find the animal word.") + input(isEn ? "Question Malay" : "Soalan Melayu", "questionMs", true, "Perkataan manakah haiwan?") + input(isEn ? "Question English" : "Soalan Inggeris", "questionEn", false, "Which word is an animal?") + '</div>';
    } else {
      visible = ["targetIndex"].concat(Array.from({ length: 4 }, (_, index) => ["wordJawi" + index, "wordRoman" + index, "wordMeaningEn" + index, "wordMeaningMs" + index]).flat());
      const words = Array.from({ length: 4 }, (_, index) => '<div class="workshop-word-card"><h4>' + (isEn ? "Word " : "Perkataan ") + (index + 1) + '</h4>' + input("Jawi", "wordJawi" + index, true, "contoh") + input("Roman", "wordRoman" + index, true, "roman") + input(isEn ? "English meaning" : "Maksud Inggeris", "wordMeaningEn" + index, true, "meaning") + input(isEn ? "Malay meaning" : "Maksud Melayu", "wordMeaningMs" + index, true, "maksud") + '</div>').join("");
      const targetOptions = [0, 1, 2, 3].map((index) => '<option value="' + index + '"' + (String(workshopDraft.targetIndex || "0") === String(index) ? " selected" : "") + '>' + (isEn ? "Word " : "Perkataan ") + (index + 1) + '</option>').join("");
      stepContent = '<label class="workshop-target-label">' + (isEn ? "Correct answer" : "Jawapan betul") + '<select data-workshop-field name="targetIndex">' + targetOptions + '</select></label><div class="workshop-word-grid">' + words + '</div>';
    }
    const hidden = fieldNames.filter((name) => !visible.includes(name)).map((name) => '<input type="hidden" name="' + name + '" value="' + draft(name) + '">').join("");
    const steps = [0, 1, 2].map((step) => '<button type="button" class="workshop-step ' + (workshopCreateStep === step ? "is-active" : workshopCreateStep > step ? "is-complete" : "") + '" data-action="change-workshop-create-step" data-step="' + step + '">' + (step + 1) + '<span>' + (step === 0 ? (isEn ? "Details" : "Butiran") : step === 1 ? (isEn ? "Mission" : "Misi") : (isEn ? "Words" : "Perkataan")) + '</span></button>').join("");
    const create = '<form id="storyWorkshopForm" class="story-workshop-form workshop-wizard"><div class="workshop-stepper">' + steps + '</div><h3>' + (workshopCreateStep === 0 ? (isEn ? "Name the mission" : "Namakan misi") : workshopCreateStep === 1 ? (isEn ? "Write the mission" : "Tulis misi") : (isEn ? "Add the vocabulary" : "Tambah kosa kata")) + '</h3>' + stepContent + hidden + '<div class="workshop-wizard-actions">' + (workshopCreateStep > 0 ? '<button class="button-secondary" type="button" data-action="change-workshop-create-step" data-step="' + (workshopCreateStep - 1) + '">&#8592; ' + (isEn ? "Back" : "Kembali") + '</button>' : '<span></span>') + (workshopCreateStep < 2 ? '<button class="button-primary" type="button" data-action="change-workshop-create-step" data-step="' + (workshopCreateStep + 1) + '">' + (isEn ? "Next" : "Seterusnya") + ' &#8594;</button>' : '<button class="button-primary" type="submit">&#128221; ' + (isEn ? "Save story" : "Simpan cerita") + '</button>') + '</div></form>';
    const tab = (page, label) => '<button class="fit-page-tab ' + (workshopPage === page ? "is-active" : "") + '" data-action="change-workshop-page" data-page="' + page + '">' + label + '</button>';
    const library = '<section class="workshop-saved-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Saved stories" : "Cerita disimpan") + '</h3><p>' + (isEn ? "Local stories for Story Reader." : "Cerita setempat untuk Pembaca Cerita.") + '</p></div><span class="parent-card-pill">' + allStories.length + '/12</span></div><div class="workshop-group-filter"><label>' + (isEn ? "Filter group" : "Tapis kumpulan") + '<select data-action="filter-workshop-group">' + options + '</select></label><small>' + filtered.length + '/' + allStories.length + ' ' + (isEn ? "shown" : "dipaparkan") + '</small></div>' + storyCards + libraryPager + transfer + '</section>';
    const insights = '<section class="workshop-analytics-card"><div class="parent-card-heading"><div><h3>' + (isEn ? "Teacher snapshot" : "Ringkasan guru") + '</h3><p>' + (isEn ? "Local results from custom stories." : "Keputusan setempat daripada cerita tersuai.") + '</p></div><span class="parent-card-pill">' + profiles.length + ' ' + (isEn ? "learners" : "pelajar") + '</span></div><div class="workshop-analytics-metrics"><span><strong>' + allStories.length + '</strong><small>' + (isEn ? "stories" : "cerita") + '</small></span><span><strong>' + (saveData.storyAssignments || []).length + '</strong><small>' + (isEn ? "packs" : "pek") + '</small></span><span><strong>' + profiles.length + '</strong><small>' + (isEn ? "profiles" : "profil") + '</small></span></div><div class="workshop-analytics-list">' + analytics + '</div></section>';
    const current = workshopPage === "create" ? create : workshopPage === "insights" ? insights : library;
    const body = '<section class="story-workshop-panel workshop-fit-panel bounce-in"><div class="story-workshop-hero"><span class="story-workshop-icon">&#128221;</span><div><p class="eyebrow">' + (isEn ? "Local authoring tool" : "Alat cipta tempatan") + '</p><h2>' + (isEn ? "Story Workshop" : "Bengkel Cerita") + '</h2></div></div><nav class="fit-page-tabs workshop-fit-tabs">' + tab("library", isEn ? "Library" : "Pustaka") + tab("create", isEn ? "Create" : "Cipta") + tab("insights", isEn ? "Insights" : "Analitik") + '</nav><div class="workshop-fit-stage">' + current + '</div><div class="feedback">' + escapeHtml(workshopFeedback || (isEn ? "Choose a compact view to manage story missions." : "Pilih paparan ringkas untuk mengurus misi cerita.")) + '</div></section>';
    return pageShell(isEn ? "Story Workshop" : "Bengkel Cerita", "", body, backButton("moreMenu"));
  }

  function handleFitGuardianClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if (action === "change-parent-dashboard-page") { parentDashboardPage = target.dataset.page || "overview"; render(); return; }
    if (action === "change-workshop-page") { workshopPage = target.dataset.page || "library"; workshopFeedback = ""; render(); return; }
    if (action === "change-workshop-library-page") { workshopLibraryPage += Number(target.dataset.direction || 0); render(); return; }
    if (action === "change-workshop-create-step") {
      const next = Math.max(0, Math.min(2, Number(target.dataset.step || 0)));
      const required = [["storyTitleMs"], ["storyJawi", "storyRoman", "questionMs"], []][workshopCreateStep] || [];
      if (next > workshopCreateStep && required.some((name) => !String(workshopDraft[name] || "").trim())) {
        workshopFeedback = saveData.settings.language === "en" ? "Complete this step before continuing." : "Lengkapkan langkah ini sebelum meneruskan.";
        render();
        return;
      }
      workshopCreateStep = next;
      workshopFeedback = "";
      render();
    }
  }

  app.addEventListener("click", handleFitGuardianClick);
  app.addEventListener("input", (event) => {
    if (!event.target.dataset.workshopField) return;
    workshopDraft[event.target.name] = event.target.value;
  });
  app.addEventListener("change", (event) => {
    if (!event.target.dataset.workshopField) return;
    workshopDraft[event.target.name] = event.target.value;
  });
  app.addEventListener("submit", (event) => {
    if (event.target && event.target.id === "storyWorkshopForm") event.preventDefault();
  }, true);
})();
