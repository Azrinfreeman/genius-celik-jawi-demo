(function () {
  "use strict";

  const HANDOFF_DELAY_MS = 420;
  const TRANSIENT_RETRY_DELAY_MS = 620;
  const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  let stream = null;
  let recorder = null;
  let recordingStartedAt = 0;
  let timerId = null;
  let recordingBlob = null;
  let recordingUrl = "";
  let playbackAudio = null;
  let suppressCompletion = false;
  let releasePromise = Promise.resolve();
  let captureGeneration = 0;
  let lifecycleState = "idle";
  let nativeRecordingActive = false;
  let nativeOnComplete = null;
  let nativeOnError = null;

  function nativeRecorderBridge() {
    const bridge = window.GeniusJawiNativeRecorder;
    return bridge && typeof bridge.startRecording === "function" && typeof bridge.stopRecording === "function" ? bridge : null;
  }
  function canRecordAudio() {
    return Boolean(nativeRecorderBridge()) || Boolean(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
  function delay(milliseconds) { return new Promise((resolve) => setTimeout(resolve, milliseconds)); }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function stopTracks(activeStream) {
    if (!activeStream) return;
    if (stream === activeStream) stream = null;
    activeStream.getTracks().forEach((track) => { try { track.stop(); } catch (_) {} });
  }
  function stopPlayback() { if (playbackAudio) { playbackAudio.pause(); playbackAudio = null; } }
  function clearSavedRecording() {
    recordingBlob = null;
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = "";
  }
  function parseNativeResult(raw) {
    if (raw && typeof raw === "object") return raw;
    try { return JSON.parse(String(raw || "")); }
    catch (_) { return { ok: false, name: "NotReadableError", message: "Android recorder returned an invalid response." }; }
  }
  function nativeError(result, stage) {
    const error = new Error(result && result.message ? result.message : "Android could not start the recorder.");
    error.name = result && result.name ? result.name : "NotReadableError";
    error.pronunciation = { stage, attempt: 1, state: lifecycleState, backend: "native" };
    return error;
  }
  function clearNativeCallbacks() { nativeOnComplete = null; nativeOnError = null; }
  function releaseNativeRecording() {
    const bridge = nativeRecorderBridge();
    nativeRecordingActive = false;
    clearNativeCallbacks();
    if (!bridge || typeof bridge.releaseRecording !== "function") return;
    try { bridge.releaseRecording(); } catch (_) {}
  }
  function reportCaptureDiagnostic(event, detail = {}) {
    if (!window.console || typeof console.error !== "function") return;
    const error = detail.error;
    const summary = {
      event,
      state: lifecycleState,
      origin: window.location ? window.location.origin : "",
      secure: Boolean(window.isSecureContext),
      stage: error && error.pronunciation ? error.pronunciation.stage : detail.stage,
      attempt: error && error.pronunciation ? error.pronunciation.attempt : detail.attempt,
      name: error && error.name ? error.name : "",
      message: error && error.message ? error.message : "",
      constraint: error && error.constraint ? error.constraint : "",
      userAgent: navigator.userAgent || ""
    };
    try { console.error("[PronunciationCapture] " + JSON.stringify(summary)); }
    catch (_) { console.error("[PronunciationCapture] " + event); }
  }
  function enrichError(error, stage, attempt) {
    const result = error instanceof Error ? error : new Error(String(error || "Microphone capture failed."));
    result.pronunciation = { stage, attempt, state: lifecycleState };
    return result;
  }
  function isTransientCaptureError(error) {
    return Boolean(error && ["NotReadableError", "AbortError", "TrackStartError"].includes(error.name));
  }
  function preferredRecorderOptions() {
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== "function") return {};
    const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    return mimeType ? { mimeType } : {};
  }
  function createRecorder(activeStream) {
    const preferred = preferredRecorderOptions();
    const candidates = Object.keys(preferred).length ? [preferred, {}] : [{}];
    let lastError = null;
    for (const options of candidates) {
      try { return { recorder: new MediaRecorder(activeStream, options), options }; }
      catch (error) { lastError = error; }
    }
    throw enrichError(lastError, "MediaRecorder", 0);
  }
  function waitForRecorderStop(activeRecorder) {
    return new Promise((resolve) => {
      if (!activeRecorder || activeRecorder.state === "inactive") { resolve(); return; }
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (recorder === activeRecorder) recorder = null;
        resolve();
      };
      const timeoutId = setTimeout(finish, 700);
      activeRecorder.addEventListener("stop", () => { clearTimeout(timeoutId); finish(); }, { once: true });
      try { activeRecorder.stop(); } catch (_) { clearTimeout(timeoutId); finish(); }
    });
  }
  function queueRelease({ handoff = true } = {}) {
    const release = releasePromise.then(async () => {
      lifecycleState = "releasing";
      stopTimer(); stopPlayback(); suppressCompletion = true;
      releaseNativeRecording();
      const activeRecorder = recorder;
      const activeStream = stream;
      if (activeRecorder && activeRecorder.state !== "inactive") await waitForRecorderStop(activeRecorder);
      recorder = null;
      stopTracks(activeStream);
      clearSavedRecording();
      if (handoff) await delay(HANDOFF_DELAY_MS);
      lifecycleState = "idle";
      suppressCompletion = false;
    });
    releasePromise = release.catch(() => { lifecycleState = "idle"; });
    return release;
  }
  function releaseRecording() {
    captureGeneration += 1;
    return queueRelease();
  }
  function releaseRecordingImmediately() {
    captureGeneration += 1;
    lifecycleState = "releasing";
    stopTimer(); stopPlayback(); suppressCompletion = true;
    releaseNativeRecording();
    const activeRecorder = recorder;
    const activeStream = stream;
    recorder = null;
    if (activeRecorder && activeRecorder.state !== "inactive") { try { activeRecorder.stop(); } catch (_) {} }
    stopTracks(activeStream);
    clearSavedRecording();
    lifecycleState = "idle";
    return Promise.resolve();
  }
  async function requestMicrophone(generation) {
    let lastError = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        lifecycleState = "requesting";
        const activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (generation !== captureGeneration) { stopTracks(activeStream); return null; }
        return activeStream;
      } catch (error) {
        lastError = enrichError(error, "getUserMedia", attempt + 1);
        reportCaptureDiagnostic("getUserMedia-failed", { error: lastError });
        if (!isTransientCaptureError(error) || attempt === 1) throw lastError;
        await delay(TRANSIENT_RETRY_DELAY_MS);
      }
    }
    throw lastError;
  }
  function startNativeRecording(onUpdate, onComplete, onError) {
    const bridge = nativeRecorderBridge();
    const generation = ++captureGeneration;
    return (async () => {
      await queueRelease();
      if (generation !== captureGeneration) return false;
      lifecycleState = "requesting";
      const result = parseNativeResult(bridge.startRecording());
      if (!result.ok) throw nativeError(result, "NativeMediaRecorder");
      nativeRecordingActive = true;
      nativeOnComplete = onComplete;
      nativeOnError = onError;
      recordingStartedAt = Date.now();
      lifecycleState = "recording";
      timerId = setInterval(() => onUpdate?.(Math.floor((Date.now() - recordingStartedAt) / 1000)), 1000);
      onUpdate?.(0);
      return true;
    })().catch((error) => {
      stopTimer();
      nativeRecordingActive = false;
      lifecycleState = "idle";
      reportCaptureDiagnostic("native-recording-start-failed", { error });
      if (generation === captureGeneration) onError?.(error);
      return false;
    });
  }
  function startWebRecording(onUpdate, onComplete, onError) {
    const generation = ++captureGeneration;
    return (async () => {
      await queueRelease();
      if (generation !== captureGeneration) return false;
      suppressCompletion = false;
      recordingStartedAt = Date.now();
      let activeStream = null;
      let activeRecorder = null;
      try {
        activeStream = await requestMicrophone(generation);
        if (!activeStream || generation !== captureGeneration) return false;
        stream = activeStream;
        const created = createRecorder(activeStream);
        activeRecorder = created.recorder;
        recorder = activeRecorder;
        const localChunks = [];
        let recorderError = false;
        activeRecorder.addEventListener("dataavailable", (event) => { if (event.data && event.data.size > 0) localChunks.push(event.data); });
        activeRecorder.addEventListener("stop", () => {
          stopTimer();
          const shouldComplete = generation === captureGeneration && !suppressCompletion && !recorderError;
          const type = activeRecorder.mimeType || created.options.mimeType || "audio/webm";
          const completedBlob = localChunks.length ? new Blob(localChunks, { type }) : null;
          stopTracks(activeStream);
          if (recorder === activeRecorder) recorder = null;
          lifecycleState = "idle";
          if (shouldComplete && completedBlob) {
            recordingBlob = completedBlob;
            recordingUrl = URL.createObjectURL(recordingBlob);
            onComplete?.(recordingBlob, activeRecorder);
          }
          suppressCompletion = false;
        }, { once: true });
        activeRecorder.addEventListener("error", (event) => {
          recorderError = true; suppressCompletion = true; stopTimer(); stopTracks(activeStream);
          if (recorder === activeRecorder) recorder = null;
          lifecycleState = "idle";
          onError?.(enrichError(event.error || new Error("The microphone recorder reported an error."), "MediaRecorder", 0));
        }, { once: true });
        activeRecorder.start(250);
        lifecycleState = "recording";
        timerId = setInterval(() => onUpdate?.(Math.floor((Date.now() - recordingStartedAt) / 1000)), 1000);
        onUpdate?.(0);
        return true;
      } catch (error) {
        stopTimer();
        if (recorder === activeRecorder) recorder = null;
        stopTracks(activeStream || stream);
        lifecycleState = "idle";
        reportCaptureDiagnostic("recording-start-failed", { error });
        if (generation === captureGeneration) onError?.(enrichError(error, error?.pronunciation?.stage || "start", error?.pronunciation?.attempt || 0));
        return false;
      }
    })();
  }
  function startRecording(onUpdate, onComplete, onError) {
    if (!canRecordAudio()) {
      onError?.(enrichError(new Error("Audio recording is not supported on this device."), "support", 0));
      return Promise.resolve(false);
    }
    return nativeRecorderBridge() ? startNativeRecording(onUpdate, onComplete, onError) : startWebRecording(onUpdate, onComplete, onError);
  }
  function stopRecording() {
    if (nativeRecordingActive) {
      lifecycleState = "stopping";
      stopTimer();
      const bridge = nativeRecorderBridge();
      const result = bridge ? parseNativeResult(bridge.stopRecording()) : { ok: false, name: "AbortError", message: "Android recorder is unavailable." };
      nativeRecordingActive = false;
      lifecycleState = "idle";
      const complete = nativeOnComplete;
      const fail = nativeOnError;
      clearNativeCallbacks();
      if (result.ok) { complete?.({ native: true }, null); return true; }
      fail?.(nativeError(result, "NativeMediaRecorder"));
      return false;
    }
    if (!recorder || recorder.state === "inactive") return false;
    lifecycleState = "stopping";
    stopTimer();
    try { recorder.stop(); return true; }
    catch (_) { releaseRecordingImmediately(); return false; }
  }
  function playRecording() {
    const bridge = nativeRecorderBridge();
    if (bridge && typeof bridge.playRecording === "function") {
      try { return Boolean(bridge.playRecording()); } catch (_) { return false; }
    }
    if (!recordingUrl || typeof Audio === "undefined") return false;
    stopPlayback();
    playbackAudio = new Audio(recordingUrl);
    playbackAudio.play().catch(() => {});
    return true;
  }
  function getDiagnostics() {
    return {
      backend: nativeRecorderBridge() ? "android-native" : "web",
      state: lifecycleState,
      recorderState: recorder ? recorder.state : "inactive",
      nativeRecordingActive,
      hasActiveStream: Boolean(stream && stream.active),
      activeTracks: stream ? stream.getAudioTracks().filter((track) => track.readyState === "live").length : 0,
      supportedMimeTypes: MIME_TYPES.filter((type) => !window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== "function" || MediaRecorder.isTypeSupported(type))
    };
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) releaseRecordingImmediately(); });
  if (typeof window !== "undefined") window.addEventListener("pagehide", releaseRecordingImmediately);
  window.PronunciationStudio = { canRecordAudio, startRecording, stopRecording, playRecording, releaseRecording, releaseRecordingImmediately, getDiagnostics };
})();