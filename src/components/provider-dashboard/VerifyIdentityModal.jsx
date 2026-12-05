import { useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import FaceCapture from "../../pages/signup/ServiceProvider/AccountSetup/FacialCapture";
import { reverifyUserNin, verifyUserNin } from "../../api/user";
import { updateProviderProfileDetails } from "../../api/provider";
import { useAuthStore } from "../../stores/auth.store";

const NIN_LENGTH = 11;

const getNinVerified = (response) =>
  response?.ninVerified ??
  response?.data?.ninVerified ??
  response?.data?.data?.ninVerified ??
  response?.data?.profile?.ninVerified;

const isFailedResponse = (response) =>
  response?.success === false || response?.data?.success === false;

const assertNinVerified = (response) => {
  if (isFailedResponse(response) || getNinVerified(response) !== true) {
    throw new Error(
      response?.message ||
        response?.data?.message ||
        "Unable to verify your NIN.",
    );
  }
};

const verifyNinWithServer = async (nin, config = {}) => {
  let response;
  try {
    response = await verifyUserNin(nin, config);
  } catch (error) {
    if (error?.response?.status !== 409) throw error;
    response = await reverifyUserNin(nin, config);
  }
  assertNinVerified(response);
};

const reverifyNinWithServer = async (nin, config = {}) => {
  const response = await reverifyUserNin(nin, config);
  assertNinVerified(response);
};

export default function VerifyIdentityModal({
  onComplete,
  onNinVerified,
  onClose,
}) {
  const [nin, setNin] = useState("");
  const [ninVerified, setNinVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [showFaceCapture, setShowFaceCapture] = useState(false);
  const requestRef = useRef(null);

  useEffect(
    () => () => {
      requestRef.current?.abort();
    },
    [],
  );

  const verifyNin = async (value) => {
    if (value.length !== NIN_LENGTH) return;

    const controller = new AbortController();
    requestRef.current = controller;
    setIsVerifying(true);
    setError("");

    try {
      await verifyNinWithServer(value, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setNinVerified(true);
      onNinVerified?.(true);
      useAuthStore.getState().updateUser((currentUser) => {
        if (!currentUser) return currentUser;
        const verifiedProfile = { nin: value, ninVerified: true };
        if (currentUser.data) {
          return {
            ...currentUser,
            data: { ...currentUser.data, ...verifiedProfile },
          };
        }
        if (currentUser.user) {
          return {
            ...currentUser,
            user: { ...currentUser.user, ...verifiedProfile },
          };
        }
        return { ...currentUser, ...verifiedProfile };
      });
    } catch (verificationError) {
      if (controller.signal.aborted) return;
      setError(
        verificationError?.response?.data?.message ||
          verificationError?.message ||
          "Unable to verify your NIN. Please try again.",
      );
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsVerifying(false);
      }
    }
  };

  const handleNinChange = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, NIN_LENGTH);
    if (value === nin) return;

    requestRef.current?.abort();
    requestRef.current = null;
    setIsVerifying(false);
    setNinVerified(false);
    setError("");
    setNin(value);
    if (value.length === NIN_LENGTH) verifyNin(value);
  };

  const saveProviderIdentity = async (facialCapture) => {
    if (!ninVerified || nin.length !== NIN_LENGTH) {
      throw new Error("Verify your NIN before saving your facial capture.");
    }

    const response = await updateProviderProfileDetails({
      nin,
      facialCapture,
    });
    if (isFailedResponse(response)) {
      throw new Error(
        response?.message ||
          response?.data?.message ||
          "Unable to save your profile.",
      );
    }

    // Saving identity details invalidates KYC on the server, so verify again
    // after the final profile update before treating the provider as verified.
    try {
      await reverifyNinWithServer(nin);
    } catch (verificationError) {
      onNinVerified?.(false);
      useAuthStore.getState().updateUser((currentUser) => {
        if (!currentUser) return currentUser;
        if (currentUser.data) {
          return {
            ...currentUser,
            data: { ...currentUser.data, ninVerified: false },
          };
        }
        if (currentUser.user) {
          return {
            ...currentUser,
            user: { ...currentUser.user, ninVerified: false },
          };
        }
        return { ...currentUser, ninVerified: false };
      });
      throw verificationError;
    }

    onNinVerified?.(true);
    useAuthStore.getState().updateUser((currentUser) => {
      if (!currentUser) return currentUser;
      const verifiedProfile = {
        nin,
        ninVerified: true,
        facialCapture,
      };
      if (currentUser.data) {
        return {
          ...currentUser,
          data: { ...currentUser.data, ...verifiedProfile },
        };
      }
      if (currentUser.user) {
        return {
          ...currentUser,
          user: { ...currentUser.user, ...verifiedProfile },
        };
      }
      return { ...currentUser, ...verifiedProfile };
    });
    return { success: true };
  };

  if (showFaceCapture) {
    return (
      <div className="fixed inset-0 z-[120] overflow-y-auto bg-white">
        <p
          role="status"
          className="fixed left-1/2 top-3 z-[130] flex -translate-x-1/2 items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700 shadow"
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          NIN verified
        </p>
        <FaceCapture
          data={{}}
          onBack={() => setShowFaceCapture(false)}
          onNext={onComplete}
          onSaveCapture={saveProviderIdentity}
        />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="provider-identity-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="provider-identity-title"
              className="text-xl font-semibold text-gray-900"
            >
              Verify your identity
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Verify your NIN and capture your face to continue.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
            aria-label="Close identity verification"
          >
            <X size={20} />
          </button>
        </div>

        <label
          htmlFor="provider-identity-nin"
          className="mb-1.5 block text-sm font-medium text-gray-800"
        >
          National Identification Number (NIN)
        </label>
        <input
          id="provider-identity-nin"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={NIN_LENGTH}
          value={nin}
          onChange={handleNinChange}
          placeholder="Enter your 11-digit NIN"
          disabled={ninVerified}
          aria-describedby="provider-identity-nin-help provider-identity-nin-count"
          className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-[#34805A] focus:outline-none focus:ring-2 focus:ring-[#34805A]/20 disabled:bg-gray-50"
        />
        <div className="mt-2 flex items-start justify-between gap-3">
          <p id="provider-identity-nin-help" className="text-sm text-gray-500">
            We&apos;ll verify it as soon as you enter all 11 digits.
          </p>
          <span
            id="provider-identity-nin-count"
            className="shrink-0 text-sm text-gray-500"
            aria-live="polite"
          >
            {nin.length}/{NIN_LENGTH}
          </span>
        </div>

        {isVerifying && (
          <p role="status" className="mt-3 text-sm text-gray-500">
            Verifying NIN...
          </p>
        )}
        {ninVerified && (
          <p className="mt-3 flex items-center gap-1 text-sm text-green-700">
            <CheckCircle2 size={16} aria-hidden="true" />
            NIN verified
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => setShowFaceCapture(true)}
          disabled={!ninVerified}
          className="mt-5 w-full rounded-lg bg-[#34805A] px-4 py-3 font-semibold text-white hover:bg-[#2d6f4f] disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          Continue to face capture
        </button>
      </section>
    </div>
  );
}
