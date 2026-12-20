import React, { useRef, useState, useEffect } from "react";
import Webcam from "react-webcam";
import { FaceMesh } from "@mediapipe/face_mesh";
import { Camera } from "@mediapipe/camera_utils";
import Button from "../button";
import { FaCamera, FaExclamationCircle } from "react-icons/fa";
import { IoIosArrowBack } from "react-icons/io";
import { LuRefreshCw } from "react-icons/lu";
import { useAuthStore } from "../../stores/auth.store";

const closeSafely = (resource, method) => {
  try {
    resource?.[method]();
  } catch {
    // Camera cleanup is best-effort when a device has already stopped.
  }
};

export default function FaceCapture({
  onNext,
  onBack,
  onSaveCapture,
  data = {},
}) {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraInstanceRef = useRef(null);
  const faceMeshRef = useRef(null);
  const prevDetectedRef = useRef(false);
  const isCleaningUpRef = useRef(false);

  const [image, setImage] = useState(null); // fresh base64 preview, this session only
  // Whatever the parent already knows about, from a previous successful save
  const [savedUrl, setSavedUrl] = useState(data.facialCaptureUrl || null);
  // Controls whether we show the "already captured" screen or the live webcam flow
  const [retaking, setRetaking] = useState(false);

  const [shouldInitialize, setShouldInitialize] = useState(true);
  const [faceQuality, setFaceQuality] = useState({
    detected: false,
    centered: false,
    tooClose: false,
    tooFar: false,
  });
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [captureError, setCaptureError] = useState("");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [detectionReady, setDetectionReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  const authEmail = useAuthStore(
    (state) =>
      state.user?.data?.email ||
      state.user?.data?.user?.email ||
      state.user?.user?.email ||
      state.user?.email,
  );
  const email = [
    data.email,
    authEmail,
    localStorage.getItem("email"),
    localStorage.getItem("google-email"),
  ]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .find((value) => value && !/^(null|undefined)$/i.test(value));

  const uploadEndpoint = email
    ? `${import.meta.env.VITE_BASE_URL}/file/${encodeURIComponent(email)}/facial_captures`
    : null;
  const saveEndpoint = `${import.meta.env.VITE_BASE_URL}/provider/facial-capture`;

  // Only run the face-mesh/webcam pipeline when we actually need the live camera
  // (no saved photo yet, or user explicitly chose to retake).
  const showLiveCapture = (!savedUrl || retaking) && !image;

  useEffect(() => {
    if (!showLiveCapture || !webcamRef.current || !shouldInitialize) return;

    const videoElement = webcamRef.current.video;
    const canvasElement = canvasRef.current;
    const canvasCtx = canvasElement?.getContext("2d");

    if (!canvasElement || !canvasCtx || !videoElement) return;

    isCleaningUpRef.current = false;
    let detectionTimer;
    let receivedFirstResult = false;

    if (cameraInstanceRef.current) {
      closeSafely(cameraInstanceRef.current, "stop");
      cameraInstanceRef.current = null;
    }

    if (faceMeshRef.current) {
      closeSafely(faceMeshRef.current, "close");
      faceMeshRef.current = null;
    }

    const faceMesh = new FaceMesh({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    faceMesh.onResults((results) => {
      if (isCleaningUpRef.current) return;

      if (!receivedFirstResult) {
        receivedFirstResult = true;
        detectionTimer = setTimeout(() => setDetectionReady(true), 1500);
      }

      if (
        !results.multiFaceLandmarks ||
        results.multiFaceLandmarks.length === 0
      ) {
        const currentDetected = false;
        if (currentDetected !== prevDetectedRef.current) {
          setFaceQuality({
            detected: false,
            centered: false,
            tooClose: false,
            tooFar: false,
          });
          canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
          prevDetectedRef.current = currentDetected;
        }
        return;
      }

      const landmarks = results.multiFaceLandmarks[0];
      const noseTip = landmarks[1];
      const centered =
        Math.abs(noseTip.x - 0.5) < 0.2 && Math.abs(noseTip.y - 0.5) < 0.2;
      const leftCheek = landmarks[234];
      const rightCheek = landmarks[454];
      const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
      const tooClose = faceWidth > 0.65;
      const tooFar = faceWidth < 0.25;
      const currentDetected = true;

      if (currentDetected !== prevDetectedRef.current || currentDetected) {
        setFaceQuality({ detected: true, centered, tooClose, tooFar });

        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

        canvasCtx.fillStyle =
          centered && !tooClose && !tooFar ? "#00FF00" : "#FFD700";
        for (const point of landmarks) {
          const x = point.x * canvasElement.width;
          const y = point.y * canvasElement.height;
          canvasCtx.beginPath();
          canvasCtx.arc(x, y, 1.5, 0, 2 * Math.PI);
          canvasCtx.fill();
        }

        canvasCtx.strokeStyle =
          centered && !tooClose && !tooFar ? "#00FF00" : "#FFD700";
        canvasCtx.lineWidth = 3;
        canvasCtx.beginPath();

        const faceOval = [
          10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365,
          379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93,
          234, 127, 162, 21, 54, 103, 67, 109,
        ];
        for (let i = 0; i < faceOval.length; i++) {
          const point = landmarks[faceOval[i]];
          const x = point.x * canvasElement.width;
          const y = point.y * canvasElement.height;
          if (i === 0) canvasCtx.moveTo(x, y);
          else canvasCtx.lineTo(x, y);
        }
        canvasCtx.closePath();
        canvasCtx.stroke();
        canvasCtx.restore();
        prevDetectedRef.current = currentDetected;
      }
    });

    faceMeshRef.current = faceMesh;

    let camera = null;
    if (videoElement) {
      camera = new Camera(videoElement, {
        onFrame: async () => {
          if (isCleaningUpRef.current || !faceMeshRef.current) return;
          try {
            await faceMeshRef.current.send({ image: videoElement });
          } catch (error) {
            if (!isCleaningUpRef.current)
              console.error("Error sending frame:", error);
          }
        },
        width: 280,
        height: 280,
      });

      camera
        .start()
        .then(() => {
          if (!isCleaningUpRef.current) setModelsLoaded(true);
        })
        .catch((error) => {
          if (!isCleaningUpRef.current) {
            console.error("Camera start error:", error);
            setCameraError("Failed to start camera. Please check permissions.");
          }
        });
      cameraInstanceRef.current = camera;
    }

    return () => {
      isCleaningUpRef.current = true;
      clearTimeout(detectionTimer);
      if (cameraInstanceRef.current) {
        closeSafely(cameraInstanceRef.current, "stop");
        cameraInstanceRef.current = null;
      }
      if (videoElement?.srcObject) {
        videoElement.srcObject.getTracks().forEach((track) => {
          closeSafely(track, "stop");
        });
      }
      if (faceMeshRef.current) {
        closeSafely(faceMeshRef.current, "close");
        faceMeshRef.current = null;
      }
    };
  }, [shouldInitialize, showLiveCapture]);

  const stopCamera = () => {
    isCleaningUpRef.current = true;
    if (cameraInstanceRef.current) {
      closeSafely(cameraInstanceRef.current, "stop");
      cameraInstanceRef.current = null;
    }
    if (webcamRef.current?.video?.srcObject) {
      webcamRef.current.video.srcObject.getTracks().forEach((track) => {
        closeSafely(track, "stop");
      });
    }
    if (faceMeshRef.current) {
      closeSafely(faceMeshRef.current, "close");
      faceMeshRef.current = null;
    }
  };

  const capture = () => {
    const { detected, centered, tooClose, tooFar } = faceQuality;

    if (!detected) {
      setCaptureError(
        "No face detected! Please ensure your face is clearly visible.",
      );
      setTimeout(() => setCaptureError(""), 3000);
      return;
    }
    if (!centered) {
      setCaptureError("Please center your face in the frame.");
      setTimeout(() => setCaptureError(""), 3000);
      return;
    }
    if (tooClose) {
      setCaptureError("You're too close! Please move back a bit.");
      setTimeout(() => setCaptureError(""), 3000);
      return;
    }
    if (tooFar) {
      setCaptureError("You're too far! Please move closer.");
      setTimeout(() => setCaptureError(""), 3000);
      return;
    }

    setCaptureError("");
    const imageSrc = webcamRef.current.getScreenshot();
    setImage(imageSrc);
    stopCamera();
  };

  const retake = () => {
    setImage(null);
    setRetaking(true);
    setCaptureError("");
    setErrorMessage("");
    setModelsLoaded(false);
    setDetectionReady(false);
    setFaceQuality({
      detected: false,
      centered: false,
      tooClose: false,
      tooFar: false,
    });
    setShouldInitialize(false);
    setTimeout(() => setShouldInitialize(true), 100);
  };

  const handleSave = async () => {
    if (!image) return;
    if (!uploadEndpoint) {
      setErrorMessage("Your account email is unavailable. Please sign in again.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setErrorMessage("Your session token is missing. Please verify your email and try again.");
      return;
    }

    setUploading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const blob = await fetch(image).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "profile.jpg");

      const res = await fetch(uploadEndpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      if (!res.ok) throw new Error(`Upload failed with status: ${res.status}`);

      const uploadData = await res.json();
      if (!uploadData.file?.url) {
        setErrorMessage("Upload failed: No URL returned.");
        setUploading(false);
        return;
      }

      let saveData;
      if (onSaveCapture) {
        saveData = await onSaveCapture(uploadData.file.url);
      } else {
        const saveRes = await fetch(saveEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ imageUrl: uploadData.file.url }),
        });

        saveData = await saveRes.json();
      }

      if (saveData.success) {
        setSuccessMessage("Facial capture successful!");
        setSavedUrl(uploadData.file.url);
        setRetaking(false);
        setTimeout(() => {
          // Send the persisted result up so this survives back/forward nav
          onNext?.({
            facialCaptureUrl: uploadData.file.url,
            faceCaptured: true,
          });
        }, 1500);
      } else {
        setErrorMessage(saveData.message || "Failed to save facial capture");
      }
    } catch (err) {
      console.error("Upload error:", err);
      setErrorMessage(err.message || "Something went wrong while uploading");
    } finally {
      setUploading(false);
    }
  };

  const getFeedbackMessage = () => {
    if (cameraError) return "Camera unavailable";
    if (!modelsLoaded || (!detectionReady && !faceQuality.detected)) {
      return "Setting up facial capture...";
    }
    const { detected, centered, tooClose, tooFar } = faceQuality;
    if (!detected) return "❌ No face detected";
    if (tooClose) return "⚠️ Too close - move back";
    if (tooFar) return "⚠️ Too far - move closer";
    if (!centered) return "⚠️ Center your face";
    return "✅ Perfect! Ready to capture";
  };

  const getFeedbackColor = () => {
    if (cameraError) return "text-red-500";
    if (!modelsLoaded || (!detectionReady && !faceQuality.detected)) return "text-gray-500";
    const { detected, centered, tooClose, tooFar } = faceQuality;
    if (!detected) return "text-red-500";
    if (tooClose || tooFar || !centered) return "text-yellow-600";
    return "text-green-600";
  };

  const canCapture =
    faceQuality.detected &&
    faceQuality.centered &&
    !faceQuality.tooClose &&
    !faceQuality.tooFar;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white p-6">
      <div
        onClick={onBack}
        className="flex items-center justify-center gap-2 w-fit mb-6 cursor-pointer hover:text-red-600"
      >
        <IoIosArrowBack size={24} />
        <h2 className="text-lg">Back</h2>
      </div>

      <h1 className="text-2xl font-semibold mb-3">Facial Capture</h1>
      <p className="mb-6 text-gray-600">
        Please look into the camera and hold still.
      </p>

      {cameraError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
          <FaExclamationCircle />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Already captured (from a previous visit to this step) and not retaking */}
      {savedUrl && !retaking && !image ? (
        <div className="flex flex-col items-center">
          <img
            src={savedUrl}
            alt="Saved face capture"
            className="shadow-lg w-[280px] h-[280px] mb-5 border border-[#1D9E75] object-cover rounded-lg"
          />
          <p className="text-sm text-[#1D9E75] mb-4">
            ✓ Face capture already saved
          </p>
          <div className="flex gap-3">
            <button
              onClick={retake}
              className="px-4 py-2 border border-[#005823] bg-white text-[#005823] rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <LuRefreshCw size={16} /> Retake
            </button>
            <button
              onClick={() =>
                onNext?.({ facialCaptureUrl: savedUrl, faceCaptured: true })
              }
              className="px-4 py-2 text-white bg-[#005823] hover:bg-[#004419] rounded-lg transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      ) : !image ? (
        <div className="flex flex-col items-center">
          <div className="relative w-[280px] h-[280px] mb-5">
            <Webcam
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              mirrored
              className="absolute top-0 left-0 w-full h-full border border-gray-300 rounded-lg object-cover"
              videoConstraints={{ facingMode: "user", width: 280, height: 280 }}
              onUserMediaError={(error) => {
                console.error("Camera error:", error);
                setCameraError(
                  "Camera access denied. Please enable camera permissions.",
                );
              }}
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full rounded-lg"
              width={280}
              height={280}
            />
          </div>

          <div className={`text-sm font-medium mb-3 ${getFeedbackColor()}`}>
            {getFeedbackMessage()}
          </div>

          {captureError && (
            <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm flex items-center gap-2">
              <FaExclamationCircle />
              <span>{captureError}</span>
            </div>
          )}

          <Button
            onClick={capture}
            disabled={!canCapture || !modelsLoaded}
            className={`mt-4 w-20 h-20 flex p-3 items-center justify-center rounded-full transition-all duration-200 ${
              canCapture && modelsLoaded
                ? "bg-[#005823] hover:bg-[#004419] text-white shadow-lg cursor-pointer"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            <FaCamera size={24} />
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <img
            src={image}
            alt="Captured face"
            className="shadow-lg w-[280px] h-[280px] mb-5 border border-gray-300 object-cover rounded-lg"
          />

          {errorMessage && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
              <FaExclamationCircle />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg text-green-600 text-sm">
              {successMessage}
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <button
              onClick={retake}
              disabled={uploading}
              className="px-4 py-2 border border-[#005823] bg-white text-[#005823] rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Retake
            </button>
            <button
              onClick={handleSave}
              disabled={uploading}
              className="px-4 py-2 text-white bg-[#005823] hover:bg-[#004419] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {uploading ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
