import { useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import api from "../../api/axios";
import { getSavedNinReverificationFeedback } from "../../services/ninVerification";
import NinNameCorrection from "../../components/identity/NinNameCorrection";
import NinNameMismatchPrompt from "../../components/identity/NinNameMismatchPrompt";
import NinSupportChat from "../../components/identity/NinSupportChat";
import { getBusinessProfile } from "../../api/auth";
import FaceCapture from "../../components/identity/FaceCapture";
import { getNinVerificationFeedback } from "../../utils/ninVerificationFeedback";

const NIN_LENGTH = 11;

export default function BusinessIdentityPrompt({ business, onClose, onComplete }) {
  const [nin, setNin] = useState("");
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [stage, setStage] = useState("nin");
  const [error, setError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [ninFeedback, setNinFeedback] = useState(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportRequired, setSupportRequired] = useState(false);
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  const verifyNin = async (value) => {
    if (value.length !== NIN_LENGTH) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setVerifying(true);
    setError("");
    setNinFeedback(null);
    let ninVerified = false;
    try {
      const { data } = await api.post("/kyc/nin", { nin: value }, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const feedback = getNinVerificationFeedback(data);
      if (!feedback.verified) {
        setError(feedback.message);
        setNinFeedback(feedback);
        if (feedback.reason === "name_mismatch") { setError(""); setStage("name_prompt"); }
        else if (feedback.canReverify) { setError(""); setStage("name"); }
        return;
      }
      ninVerified = true;
      setVerificationMessage(feedback.message);
      if (/already verified/i.test(data?.message || "")) {
        setVerified(true);
        return;
      }
      const profile = await getBusinessProfile();
      const businessName = profile?.BusinessName || profile?.businessName || business?.BusinessName || business?.businessName;
      const businessAddress = profile?.BusinessAddress || profile?.businessAddress || business?.BusinessAddress || business?.businessAddress;
      const cityOfOperation = profile?.cityOfOperation || business?.cityOfOperation;
      if (!businessName || !businessAddress || !cityOfOperation) {
        throw new Error("Business details are unavailable. Please refresh and try again.");
      }
      await api.post("/businesses/business-details", {
        businessName,
        businessAddress,
        cityOfOperation,
        nin: value,
      }, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setVerified(true);
    } catch (requestError) {
      if (!controller.signal.aborted) {
        const feedback = getNinVerificationFeedback(requestError);
        setError(ninVerified
          ? requestError?.response?.data?.message || requestError.message || "We couldn't save your business details. Please try again."
          : feedback.message);
        if (!ninVerified) setNinFeedback(feedback);
        if (!ninVerified && feedback.reason === "name_mismatch") { setError(""); setStage("name_prompt"); }
        else if (!ninVerified && feedback.canReverify) { setError(""); setStage("name"); }
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setVerifying(false);
      }
    }
  };

  const reverifyNin = async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setVerifying(true);
    setError("");
    try {
      const feedback = await getSavedNinReverificationFeedback({ signal: controller.signal });
      if (controller.signal.aborted) return;
      if (feedback.verified) {
        setNinFeedback(null);
        setVerificationMessage(feedback.message);
        setVerified(true);
        setStage("nin");
      } else {
        setNinFeedback(feedback);
        setError(feedback.message);
        if (feedback.reason === "support") {
          setSupportRequired(true);
          setStage("nin");
          setSupportOpen(true);
        }
        if (feedback.reason === "name_mismatch") setStage("name");
        if (feedback.reason === "missing_nin") setStage("nin");
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setVerifying(false);
      }
    }
  };

  const handleNinChange = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, NIN_LENGTH);
    requestRef.current?.abort();
    requestRef.current = null;
    setNin(value);
    setVerified(false);
    setVerifying(false);
    setError("");
    setVerificationMessage("");
    setNinFeedback(null);
    setSupportRequired(false);
    if (value.length === NIN_LENGTH) void verifyNin(value);
  };

  const saveCapture = async (imageUrl) => {
    const profile = await getBusinessProfile();
    const cacCertificateUrl = profile?.cacCertificateUrl || profile?.cacCertificate?.url || business?.cacCertificateUrl || business?.cacCertificate?.url;
    if (!cacCertificateUrl) {
      return { success: false, message: "Your CAC certificate is unavailable. Please contact support before saving your face capture." };
    }
    await api.post("/businesses/business-verification", {
      cacCertificateUrl,
      profilePhotoUrl: imageUrl,
      businessPhotos: profile?.businessPhotos || business?.businessPhotos || [],
    });
    return { success: true };
  };

  if (stage === "face") {
    return (
      <div className="fixed inset-0 z-[120] overflow-y-auto bg-white">
        <FaceCapture
          data={{}}
          onBack={() => setStage("nin")}
          onNext={onComplete}
          onSaveCapture={saveCapture}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="business-identity-title" className="w-full max-w-[388px] rounded-lg bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="business-identity-title" className="text-lg font-semibold text-[#231F20]">Verify your identity</h2>
            <p className="mt-1 text-sm text-gray-500">Verify your NIN and capture your face to continue.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close identity verification" className="rounded p-1 text-gray-500 hover:bg-gray-100"><X size={18} /></button>
        </div>
        {stage === "name_prompt" ? (
          <div className="mt-5">
            <NinNameMismatchPrompt business onContinue={() => setStage("name")} onNotNow={onClose} />
          </div>
        ) : stage === "name" ? (
          <div className="mt-5">
            <NinNameCorrection
              accountType="business"
              initialName={business?.fullName}
              attemptsRemaining={ninFeedback?.attemptsRemaining}
              loading={verifying}
              onBack={() => setStage("nin")}
              onSupport={() => setSupportOpen(true)}
              onReverify={reverifyNin}
            />
            {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
          </div>
        ) : (
        <>
        <label htmlFor="business-identity-nin" className="mt-5 block text-sm font-medium text-gray-700">National Identification Number (NIN)</label>
        <input
          id="business-identity-nin"
          inputMode="numeric"
          autoComplete="off"
          maxLength={NIN_LENGTH}
          value={nin}
          onChange={handleNinChange}
          disabled={verified}
          placeholder="Enter your 11-digit NIN"
          className="mt-1 w-full rounded-md border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#34805A] focus:ring-1 focus:ring-[#34805A] disabled:bg-gray-50"
        />
        <div className="mt-1 flex items-start justify-between gap-3 text-xs text-gray-500">
          <span>{verifying ? "Verifying NIN..." : verified ? <span className="inline-flex items-center gap-1 text-green-700"><CheckCircle2 size={13} /> {verificationMessage || "NIN verified"}</span> : "We'll verify it as soon as you enter all 11 digits."}</span>
          <span>{nin.length}/{NIN_LENGTH}</span>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        {ninFeedback?.canReverify && !supportRequired && <button type="button" onClick={() => setStage(ninFeedback.reason === "name_mismatch" ? "name_prompt" : "name")} className="mt-2 text-sm font-semibold text-[#005823] underline underline-offset-2">Get help with profile name</button>}
        {(supportRequired || ninFeedback?.reason === "support") && <button type="button" onClick={() => setSupportOpen(true)} className="mt-2 block text-sm font-semibold text-[#005823] underline underline-offset-2">Chat with support</button>}
        <button type="button" onClick={() => setStage("face")} disabled={!verified || verifying} className="mt-5 w-full rounded-md bg-[#005823] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-gray-300">
          Continue to face capture
        </button>
        </>
        )}
      </section>
      <NinSupportChat open={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  );
}
