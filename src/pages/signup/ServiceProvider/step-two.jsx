import AuthLayout from "./components/AuthLayout";
import Navbar from "./components/Navbar";
import Button from "./components/Button";
import { FaChevronLeft } from "react-icons/fa";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { useAuthStore } from "../../../stores/auth.store";

export default function StepTwo({ onNext, email }) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [countdown, setCountdown] = useState(60); // 10 minutes in seconds
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef([]);
  const google_email = localStorage.getItem("google-email");

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [countdown]);

  // Format countdown time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleChange = (index, value) => {
    if (/^[0-9]?$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Auto move to next input
      if (value && index < 5) inputRefs.current[index + 1].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();

    const pastedData = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedData) return;

    const newOtp = [...otp];

    pastedData.split("").forEach((digit, index) => {
      newOtp[index] = digit;
    });

    setOtp(newOtp);

    // Focus the next empty input, or the last input
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleSubmit = async () => {
    const fullOtp = otp.join("");
    if (fullOtp.length !== 6) {
      setErrorMessage("Please enter all 6 digits of the verification code.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/auth/email`,
        { otp: fullOtp },
      );

      if (response.status === 200 || response.status === 201) {
        const token =
          response.data?.token ||
          response.data?.data?.token ||
          response.data?.accessToken ||
          response.data?.data?.accessToken;
        if (!token) {
          setErrorMessage(
            "Email verified, but no authentication token was returned. Please try again.",
          );
          return;
        }
        useAuthStore.getState().logout();
        localStorage.removeItem("refreshToken");
        if (token) {
          localStorage.setItem("token", token);
          useAuthStore.getState().setToken(token);
        } else {
          localStorage.removeItem("token");
        }
        setSuccessMessage("Email verified successfully!");
        setTimeout(() => onNext(), 1000);
      } else {
        setErrorMessage("Verification failed. Please try again.");
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error.response?.data?.message || "Invalid or expired code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setResending(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/auth/resend-otp`,
        { email: email || google_email },
      );
      if (response.status === 200 || response.status === 201) {
        setSuccessMessage("Verification code resent successfully!");
        setCountdown(60); // Reset countdown to 10 minutes
        setCanResend(false);
        setOtp(["", "", "", "", "", ""]); // Clear OTP inputs
        inputRefs.current[0]?.focus(); // Focus first input
      } else {
        setErrorMessage("Failed to resend code. Please try again.");
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error.response?.data?.message || "Failed to resend verification code.",
      );
    } finally {
      setResending(false);
    }
  };

  const isOtpComplete = otp.every((digit) => digit !== "");

  return (
    <div className="h-screen">
      <Navbar />
      <AuthLayout
        title="Let's Get Started!"
        // description="Sign up, get verified, and get a 5% credit bonus on every ride!"
        description="Join us to connect customers with your services anytime, anywhere."
      >
        <motion.div
          key="step-two"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.3 }}
        >
          <h2 className="text-2xl font-semibold text-center mb-1">
            Verify your email address
          </h2>
          <p className="text-gray-500 text-center mb-6">
            We've sent a verification code to your email:{" "}
            <span className="font-bold">{email || google_email}</span>
          </p>

          <div className="flex flex-col gap-4 items-center">
            <div className="flex justify-center gap-1.5 sm:gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  maxLength="1"
                  value={digit}
                  onPaste={handlePaste}
                  ref={(el) => (inputRefs.current[index] = el)}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-11 h-12 sm:w-14 sm:h-14 box-border appearance-none px-1.5 sm:px-3 text-center border border-gray-300 rounded-md text-lg sm:text-xl focus:outline-none focus:ring-2 focus:ring-[#8BC53FBF]"
                />
              ))}
            </div>

            {successMessage && (
              <p className="text-center text-sm text-[#005823] mt-2">
                {successMessage}
              </p>
            )}
            {errorMessage && (
              <p className="text-center text-sm text-red-500 mt-2">
                {errorMessage}
              </p>
            )}

            <Button
              variant="secondary"
              onClick={handleSubmit}
              disabled={!isOtpComplete || loading}
            >
              {loading ? "Verifying..." : "Verify Email"}
            </Button>

            {/* Countdown and Resend Section */}
            <div className="flex flex-col items-center gap-2 mt-2">
              <p className="text-gray-500 text-center text-sm">
                Didn't receive an email? Please check your spam folder
              </p>

              {!canResend ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">
                    Request new code in
                  </span>
                  <span className="text-sm font-semibold text-[#005823] bg-[#8BC53F1A] px-3 py-1 rounded-md">
                    {formatTime(countdown)}
                  </span>
                </div>
              ) : (
                <button
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="text-sm font-medium text-[#005823] hover:text-[#004019] underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {resending ? "Resending..." : "Resend verification code"}
                </button>
              )}
            </div>

            <div className="inline-flex mt-2">
              <Link to="/login">
                <button className="w-90 text-sm px-2 py-2 font-medium text-[#005823] hover:bg-gray-100 transition-all duration-200 flex items-center justify-center gap-3 rounded-md">
                  <FaChevronLeft size={20} className="text-[#005823]" />
                  <span>Back to sign in</span>
                </button>
              </Link>
            </div>
          </div>
        </motion.div>
      </AuthLayout>
    </div>
  );
}
