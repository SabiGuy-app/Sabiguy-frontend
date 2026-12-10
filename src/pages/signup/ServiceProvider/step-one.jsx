import AuthLayout from "./components/AuthLayout";
import Button from "./components/Button";
import InputField from "./components/InputField";
import Navbar from "./components/Navbar";
import { FaArrowRight } from "react-icons/fa";
import { Link } from "react-router-dom";
import { BsEye, BsEyeSlash } from "react-icons/bs";
import { useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Formik, ErrorMessage } from "formik";
import { SignUpSchema } from "./schema";
import { useGoogleLogin } from "@react-oauth/google";
import { trackEvent } from "../../../services/analytics";
import PasswordRequirements from "../../../components/PasswordRequirements";
import ForgotPassword from "../../Forgot-Password/ForgotPassword";
import { SIGNUP_PLATFORM } from "../../../constants/platform";
import { useAuthStore } from "../../../stores/auth.store";

const MotionDiv = motion.div;

const replaceSignupSession = (token) => {
  useAuthStore.getState().logout();
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  if (token) {
    localStorage.setItem("token", token);
    useAuthStore.getState().setToken(token);
  }
};

export default function StepOne({ onNext, email }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [termAccepted, setTermAccepted] = useState(false);
  const [termError, setTermError] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    if (!termAccepted) {
      setTermError("You must accept the Privacy Policy and Terms of Service.");
      setSubmitting(false);
      return;
    }

    setLoading(true);
    setSuccessMessage("");
    trackEvent("signup_started", { role: "provider", method: "password" });
    const effectiveEmail = (email || values.email || "").trim();
    const fullName = `${values.firstName.trim()} ${values.lastName.trim()}`;

    try {
      const payload = {
        fullName,
        phoneNumber: values.phoneNumber,
        email: effectiveEmail,
        password: values.password,
        term: termAccepted,
        signupPlatform: SIGNUP_PLATFORM, // new
      };

      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/auth/provider`,
        payload,
        {
          headers: { "x-client-platform": SIGNUP_PLATFORM },
        },
      );

      // console.log("Backend response:", response);

      if (
        response.data?.message?.startsWith(
          "Email not verified. OTP sent to email",
        )
      ) {
        trackEvent("signup_otp_sent", { role: "provider", method: "password" });
        setErrorMessage(
          "Your email is registered but not verified yet, you have however recieved another OTP. You will be redirected to the otp input page in a moment...",
        );
        localStorage.setItem("email", effectiveEmail);
        setTimeout(() => {
          onNext?.({ email: effectiveEmail, fullName });
        }, 5000);
        return;
      }

      if (response.status === 200 || response.status === 201) {
        trackEvent("signup_completed", {
          role: "provider",
          method: "password",
        });
        const token = response.data?.token || response.data?.data?.token || response.data?.accessToken || response.data?.data?.accessToken;
        replaceSignupSession(token);
        setSuccessMessage("Registration successful");
        onNext?.({ email: effectiveEmail, fullName });
        localStorage.setItem("email", effectiveEmail);
      } else {
        const data = response.data;
        if (data.debugMessage === "Email already in use") {
          setErrorMessage(
            `${data.debugMessage}. Please login to continue your sign-up process.`,
          );
        } else {
          setErrorMessage(data.message || "Something went wrong");
        }
      }
    } catch (error) {
      console.error("An error occurred:", error);
      if (error.response) {
        const apiMessage = error.response.data?.message;
        if (apiMessage?.startsWith("Email not verified. OTP sent to email")) {
          trackEvent("signup_otp_sent", {
            role: "provider",
            method: "password",
          });
          setSuccessMessage(
            "Your email is registered but not verified yet, you have however received another OTP. You will be redirected to the otp input page in a moment...",
          );
          localStorage.setItem("email", effectiveEmail);
          setTimeout(() => {
            onNext?.({ email: effectiveEmail, fullName });
          }, 5000);
        } else {
          trackEvent("signup_failed", {
            role: "provider",
            method: "password",
            status: error.response.status,
          });
          setErrorMessage(apiMessage || "An error occurred");
        }
      } else if (error.request) {
        setErrorMessage("No response from the server. Please try again later.");
      } else {
        setErrorMessage("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        setGoogleLoading(true);
        setErrorMessage("");
        setSuccessMessage("");
        trackEvent("signup_started", { role: "provider", method: "google" });

        // Get Google user info
        const userInfo = await fetch(
          "https://www.googleapis.com/oauth2/v3/userinfo",
          {
            headers: {
              Authorization: `Bearer ${tokenResponse.access_token}`,
            },
          },
        );

        const profile = await userInfo.json();
        // console.log("Google Profile:", profile);

        // Make sure you're sending the access_token
        const res = await fetch(
          `${import.meta.env.VITE_BASE_URL}/auth/google-provider`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-client-platform": SIGNUP_PLATFORM,
            },
            body: JSON.stringify({ token: tokenResponse.access_token }), // Send access_token
            signupPlatform: SIGNUP_PLATFORM, // new
          },
        );

        const data = await res.json();
        // console.log("Server response:", data);

        const googleEmail =
          data?.email || data?.newUser?.email || profile?.email || "";

        if (
          data?.message?.startsWith("Email not verified. OTP sent to email")
        ) {
          trackEvent("signup_otp_sent", { role: "provider", method: "google" });
          setSuccessMessage(
            "Your email is registered but not verified yet, you have however recieved another OTP. You will be redirected to the otp input page in a moment...",
          );
          localStorage.setItem("email", googleEmail);
          setTimeout(() => {
            onNext?.({ email: googleEmail, fullName: data?.fullName || data?.newUser?.fullName || profile?.name });
          }, 5000);
          setGoogleLoading(false);
          return;
        }

        if (!res.ok) {
          trackEvent("signup_failed", { role: "provider", method: "google" });
          setGoogleLoading(false);
          setErrorMessage(
            data?.message || "An error occurred. Please try again.",
          );
          return;
        }

        const token = data?.token || data?.data?.token || data?.accessToken || data?.data?.accessToken;
        if (!token) {
          setErrorMessage("Your account was created, but no session token was returned. Please sign in to continue.");
          setGoogleLoading(false);
          return;
        }
        replaceSignupSession(token);

        if (!googleEmail) {
          trackEvent("signup_failed", { role: "provider", method: "google" });
          setErrorMessage(
            "Google did not return an email address for this account.",
          );
          setGoogleLoading(false);
          return;
        }

        trackEvent("signup_completed", { role: "provider", method: "google" });
        localStorage.setItem("google-email", googleEmail);
        localStorage.setItem("email", googleEmail);
        setGoogleLoading(false);
        onNext({ email: googleEmail, fullName: data?.fullName || data?.newUser?.fullName || profile?.name, skipOtp: true });
      } catch (err) {
        console.error(err);
        trackEvent("signup_failed", { role: "provider", method: "google" });
        setGoogleLoading(false);
        setErrorMessage("Google login failed");
      }
    },

    onError: () => {
      trackEvent("signup_failed", { role: "provider", method: "google" });
      setErrorMessage("Google login failed.");
      setGoogleLoading(false);
    },
  });
  // Keep page visible; we'll disable Google button while loading

  return (
    <div className="h-screen">
      <Navbar />
      <AuthLayout
        title="Let's Get Started!"
        description="Join us to connect customers with your services anytime, anywhere."
      >
        <MotionDiv
          key="step-one"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.3 }}
        >
          <h2 className="text-2xl font-semibold text-center mt-7 mb-1">
            Please enter your details{" "}
          </h2>
          <Formik
            initialValues={{
              firstName: "",
              lastName: "",
              email: email || "",
              phoneNumber: "",
              password: "",
              term: false,
            }}
            onSubmit={handleSubmit}
            validationSchema={SignUpSchema}
            enableReinitialize
          >
            {({ values, handleChange, handleBlur, handleSubmit }) => (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <InputField
                    name="firstName"
                    label="First Name"
                    placeholder="Enter your first name"
                    value={values.firstName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  <ErrorMessage
                    name="firstName"
                    component="span"
                    className="text-[#db3a3a]"
                  />
                </div>
                <div>
                  <InputField
                    name="lastName"
                    label="Last Name (Surname)"
                    placeholder="Enter your last name"
                    value={values.lastName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  <ErrorMessage
                    name="lastName"
                    component="span"
                    className="text-[#db3a3a]"
                  />
                </div>
                <div>
                  <InputField
                    name="email"
                    label="Email"
                    placeholder="Email from KYC"
                    value={email || ""}
                    disabled
                    readOnly
                    inputClassName="bg-gray-100 text-gray-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <InputField
                    name="phoneNumber"
                    label="Phone number"
                    placeholder="Enter your phone number"
                    value={values.phoneNumber}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  <ErrorMessage
                    name="phoneNumber"
                    component="span"
                    className="text-[#db3a3a]"
                  />
                </div>

                <div className="relative">
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-sm font-medium text-gray-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-sm font-medium text-[#005823] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <InputField
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={values.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  <ErrorMessage
                    name="password"
                    component="span"
                    className="text-[#db3a3a]"
                  />
                  <PasswordRequirements password={values.password} />
                  {showPassword ? (
                    <BsEye
                      onClick={handleShowPassword}
                      className="absolute top-11 right-3 cursor-pointer"
                    />
                  ) : (
                    <BsEyeSlash
                      onClick={handleShowPassword}
                      className="absolute top-11 right-3 cursor-pointer"
                    />
                  )}
                </div>

                {errorMessage && (
                  <div className="text-center text-[#db3a3a] mt-2">
                    {errorMessage}
                  </div>
                )}
                {successMessage && (
                  <div className="text-center text-[#005823BF] mt-2">
                    {successMessage}
                  </div>
                )}

                <div className="">
                  <div className="flex gap-2">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={termAccepted}
                      onChange={() => {
                        setTermAccepted((prev) => !prev);
                        setTermError("");
                      }}
                      className="accent-[#005823BF]"
                    />
                    <label
                      htmlFor="terms"
                      value={values.term}
                      className="text-sm text-gray-600"
                    >
                      I agree to the{" "}
                      <Link
                        to="/policies/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#005823BF] font-medium"
                      >
                        Privacy Policy
                      </Link>
                      ,{" "}
                      <Link
                        to="/policies/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#005823BF] font-medium"
                      >
                        Terms of Use
                      </Link>
                      , and{" "}
                      <Link
                        to="/policies"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#005823BF] font-medium"
                      >
                        related policies
                      </Link>
                      .
                    </label>
                  </div>
                  {termError && (
                    <span className="text-[#db3a3a] text-sm">{termError}</span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={
                    !(
                      values.firstName.trim() &&
                      values.lastName.trim() &&
                      (email || values.email).trim() &&
                      values.phoneNumber.trim() &&
                      values.password.trim() &&
                      termAccepted
                    )
                  }
                >
                  {loading ? "Loading..." : "Continue"}
                </Button>

                <div className="flex items-center my-4">
                  <div className="grow border-t border-gray-300"></div>
                  <span className="mx-2 text-gray-500 text-sm">or</span>
                  <div className="grow border-t border-gray-300"></div>
                </div>

                <button
                  type="button"
                  onClick={() => googleLogin()}
                  disabled={googleLoading}
                  className="w-full border border-gray-300 rounded-lg py-3 flex items-center justify-center gap-3 hover:bg-gray-50 transition"
                >
                  <img src="/Google.svg" alt="Google" className="w-5 h-5" />
                  <span className="text-gray-700 font-medium">
                    {googleLoading
                      ? "Just a moment..."
                      : "Continue with Google"}
                  </span>
                </button>

                <p className="text-center mb-4 text-sm mt-4">
                  Already have an account?
                  <Link
                    to="/login"
                    className="text-[#005823] font-medium hover:text-black transition-all duration-200 inline-flex items-center group ml-1"
                  >
                    Login
                    <FaArrowRight
                      size={18}
                      className="ml-2 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"
                    />
                  </Link>
                </p>
              </form>
            )}
          </Formik>
        </MotionDiv>
      </AuthLayout>
      <ForgotPassword
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
      />
    </div>
  );
}
