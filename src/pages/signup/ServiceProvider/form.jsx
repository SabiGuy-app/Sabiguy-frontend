import StepOne from "./step-one";
import StepTwo from "./step-two";
import StepThree from "./step-three";
import ConfirmKyc from "./confirm-kyc";
import PersonalInfoForm from "./AccountSetup/PersonalInfo";
import Identity from "./AccountSetup/Identity";
import SkillsVerification from "./AccountSetup/SkillVerification";
import BankAccountForm from "./AccountSetup/BankAccount";
import { AnimatePresence } from "framer-motion";
import FaceCapture from "../../../components/identity/FaceCapture";
import FacialCapture from "./AccountSetup/FaceCapture/FacialCapture";
import UploadDocumnet from "./AccountSetup/UploadDoc";
import UploadAutoMobile from "./AccountSetup/UploadAutomobile";
import Congrats from "./congrats";
import { useEffect, useState } from "react";
// import BeautyAndPersonalCare from "./AccountSetup/BeautyAndPersonalCare";

export default function Form() {
  const switchedIntoProvider =
    localStorage.getItem("switchProfileOnboarding") === "provider";
  const [step, setStep] = useState(switchedIntoProvider ? 1 : 0);
  const [formData, setFormData] = useState({
    gender: "",
    city: "",
    accountType: "",
    ...(switchedIntoProvider
      ? { email: localStorage.getItem("email") || "" }
      : {}),
  });

  const getStepForKycLevel = (level) => {
    const normalized = Number(level);
    if (Number.isNaN(normalized)) return null;

    const kycMap = {
      0: 1, // StepOne
      1: 3, // PersonalInfoForm
      2: 5, // FaceCapture
      3: 7, // Congrats after the final required face capture
      // 5: 8, // UploadAutoMobile
      // 6: 9, // BankAccountForm
    };

    return kycMap[normalized] ?? null;
  };

  const handleNext = (data) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep((prev) => {
      if (data?.requiresOtp) return 2;
      if (data?.kycLevel !== undefined && data?.kycLevel !== null) {
        const mappedStep = getStepForKycLevel(data.kycLevel);
        if (mappedStep !== null) return mappedStep;
      }
      if (prev === 0 && data?.skipOtp) return prev + 2;
      if (prev === 1 && data?.skipOtp) return prev + 2;
      return prev + 1;
    });
  };
  const handleOtpVerified = () => {
    if (formData.requiresOtp) {
      handleNext({
        kycLevel: formData.kycLevel,
        email: formData.email,
        requiresOtp: false,
      });
      return;
    }
    handleNext();
  };
  const handleBack = () => setStep((prev) => Math.max(prev - 1, 0));

  useEffect(() => {
    if (localStorage.getItem("switchProfileOnboarding") === "provider") {
      localStorage.removeItem("switchProfileOnboarding");
    }
    const storedKycLevel = localStorage.getItem("kycLevel");
    const storedEmail = localStorage.getItem("email");
    if (storedKycLevel) {
      const mappedStep = getStepForKycLevel(storedKycLevel);
      if (mappedStep !== null) {
        setStep(mappedStep);
      }
      if (storedEmail) {
        setFormData((prev) => ({ ...prev, email: storedEmail }));
      }
      localStorage.removeItem("kycLevel");
    }
  }, []);

  const forms = [
    <ConfirmKyc onNext={handleNext} />,
    <StepOne onNext={handleNext} email={formData.email} />, //KYC level 1
    <StepTwo
      onNext={handleOtpVerified}
      email={formData.email}
      onBack={handleBack}
    />,
    <StepThree onNext={handleNext} onBack={handleBack} />,
    <PersonalInfoForm
      onNext={handleNext}
      onBack={handleBack}
      data={formData}
    />, //KYC level 2
    <FacialCapture onNext={handleNext} onBack={handleBack} data={formData} />, //KYC level 4
    <FaceCapture onNext={handleNext} onBack={handleBack} data={formData} />,
    // <SkillsVerification onNext={handleNext} onBack={handleBack} />, //KYC level 5
    // <UploadAutoMobile onNext={handleNext} onBack={handleBack} />, //KYC level 6
    // <BankAccountForm onNext={handleNext} onBack={handleBack} />, //KYC level completed
    <Congrats onNext={handleNext} onBack={handleBack} />,
  ];

  return <AnimatePresence mode="wait">{forms[step]}</AnimatePresence>;
}
