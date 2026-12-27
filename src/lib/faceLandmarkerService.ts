import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

const LOCAL_WASM_BASE = "/mediapipe-wasm";
const CDN_WASM_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";
const MODEL_ASSET_URL = "/api/models/face_landmarker.task";
const WASM_FETCH_RETRIES = 2;

let visionFilesetPromise: Promise<WasmFileset> | null = null;
let videoLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let imageLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let bufferedModelPromise: Promise<Uint8Array> | null = null;
let stderrFilterInstalled = false;

const BENIGN_MEDIAPIPE_LOG_PATTERNS = [
  /^INFO:\s*Created TensorFlow Lite/i,
  /^INFO:\s*Initialized TensorFlow Lite/i,
  /^WARNING:\s*All log messages before absl::InitializeLog/i,
  /^[IW]\d{4}\s+\d{2}:\d{2}:\d{2}\.\d+\s+\d+\s+/,
  /XNNPACK delegate for CPU/i,
];

function installMediaPipeStderrFilter() {
  if (stderrFilterInstalled || typeof console === "undefined") return;
  stderrFilterInstalled = true;

  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const first = typeof args[0] === "string" ? args[0].trim() : "";
    if (first && BENIGN_MEDIAPIPE_LOG_PATTERNS.some((re) => re.test(first))) {
      console.info(...args);
      return;
    }
    originalConsoleError(...args);
  };
}

function isValidWasmMagic(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 4 &&
    bytes[0] === 0x00 &&
    bytes[1] === 0x61 &&
    bytes[2] === 0x73 &&
    bytes[3] === 0x6d
  );
}

async function fetchBinaryWithRetry(
  url: string,
  retries: number,
  validate?: (bytes: Uint8Array) => boolean
): Promise<Uint8Array> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading ${url}`);
      }
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (validate && !validate(bytes)) {
        throw new Error(`Invalid binary payload received from ${url}`);
      }
      return bytes;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function buildBufferedFileset(basePath: string): Promise<WasmFileset> {
  const fileset = await FilesetResolver.forVisionTasks(basePath);
  // Pre-fetch the entire WASM binary once with retry and serve it from an in-memory Blob URL.
  // This prevents mid-stream network aborts during WebAssembly.instantiateStreaming and avoids
  // re-downloading the ~15MB WASM on GPU->CPU fallback or between video and image modes.
  const wasmBytes = await fetchBinaryWithRetry(
    fileset.wasmBinaryPath,
    WASM_FETCH_RETRIES,
    isValidWasmMagic
  );
  const wasmBlob = new Blob([wasmBytes.slice().buffer], { type: "application/wasm" });
  const blobUrl = URL.createObjectURL(wasmBlob);

  return {
    ...fileset,
    wasmBinaryPath: blobUrl,
  };
}

function getVisionFileset(): Promise<WasmFileset> {
  installMediaPipeStderrFilter();
  if (!visionFilesetPromise) {
    visionFilesetPromise = buildBufferedFileset(LOCAL_WASM_BASE)
      .catch(() => buildBufferedFileset(CDN_WASM_BASE))
      .catch((err) => {
        visionFilesetPromise = null;
        throw err;
      });
  }
  return visionFilesetPromise;
}

function getModelBuffer(): Promise<Uint8Array> {
  if (!bufferedModelPromise) {
    bufferedModelPromise = fetchBinaryWithRetry(
      MODEL_ASSET_URL,
      WASM_FETCH_RETRIES,
      (bytes) => bytes.byteLength > 1024
    ).catch((err) => {
      bufferedModelPromise = null;
      throw err;
    });
  }
  return bufferedModelPromise;
}

async function createLandmarker(runningMode: "VIDEO" | "IMAGE"): Promise<FaceLandmarker> {
  const [vision, modelBytes] = await Promise.all([getVisionFileset(), getModelBuffer()]);

  try {
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        // Clone buffer so WebAssembly/MediaPipe can never detach our cached copy
        modelAssetBuffer: modelBytes.slice(),
        delegate: "GPU",
      },
      runningMode,
      numFaces: 1,
      minFaceDetectionConfidence: 0.55,
      minFacePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
    });
  } catch {
    // Fallback to CPU delegate reusing the already-buffered WASM & model (no re-download)
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetBuffer: modelBytes.slice(),
        delegate: "CPU",
      },
      runningMode,
      numFaces: 1,
      minFaceDetectionConfidence: 0.55,
      minFacePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
    });
  }
}

export function getVideoFaceLandmarker(): Promise<FaceLandmarker> {
  if (!videoLandmarkerPromise) {
    videoLandmarkerPromise = createLandmarker("VIDEO").catch((err) => {
      videoLandmarkerPromise = null;
      throw err;
    });
  }
  return videoLandmarkerPromise;
}

export function getImageFaceLandmarker(): Promise<FaceLandmarker> {
  if (!imageLandmarkerPromise) {
    imageLandmarkerPromise = createLandmarker("IMAGE").catch((err) => {
      imageLandmarkerPromise = null;
      throw err;
    });
  }
  return imageLandmarkerPromise;
}

let prefetchStarted = false;

/**
 * Warms up the MediaPipe WASM binary and face_landmarker.task model in memory
 * without blocking rendering or throwing errors if offline/slow.
 */
export function prefetchFaceLandmarker(): void {
  if (prefetchStarted || typeof window === "undefined") return;
  prefetchStarted = true;

  const warm = () => {
    Promise.all([getVisionFileset(), getModelBuffer()]).catch(() => {
      // Allow retrying later on explicit user action
      prefetchStarted = false;
    });
  };

  if ("requestIdleCallback" in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
      warm,
      { timeout: 2500 }
    );
  } else {
    globalThis.setTimeout(warm, 900);
  }
}
