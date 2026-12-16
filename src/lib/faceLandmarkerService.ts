import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let videoLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let imageLandmarkerPromise: Promise<FaceLandmarker> | null = null;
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

async function createResolver() {
  installMediaPipeStderrFilter();
  try {
    return await FilesetResolver.forVisionTasks("/mediapipe-wasm");
  } catch {
    return await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );
  }
}

async function createLandmarker(runningMode: "VIDEO" | "IMAGE"): Promise<FaceLandmarker> {
  const vision = await createResolver();
  const baseOptions = {
    modelAssetPath: "/api/models/face_landmarker.task",
    delegate: "GPU" as const,
  };

  try {
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions,
      runningMode,
      numFaces: 1,
      minFaceDetectionConfidence: 0.55,
      minFacePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
    });
  } catch {
    // Fallback to CPU delegate on devices without WebGL2 GPU delegate support
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "/api/models/face_landmarker.task",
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
