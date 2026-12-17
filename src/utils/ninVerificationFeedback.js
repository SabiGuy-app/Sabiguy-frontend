export function getNinVerificationFeedback(response, { reverify = false } = {}) {
  const result = response?.response?.data || response;
  const message = String(result?.message || "").toLowerCase();
  const attempts = result?.data?.reverifyAttemptsRemaining;
  const status = response?.response?.status ?? response?.status;
  const invalidNin = /(?:invalid|incorrect) nin|nin(?: number)? (?:is )?(?:invalid|incorrect|not found|does not exist|doesn't exist|does not match any record)|no (?:matching|valid) nin|could not find (?:the |your )?nin/.test(message);
  const nameMismatch = reverify
    ? /name does not match|details do not match/.test(message) || status === 422 || Number.isInteger(attempts)
    : /nin details were saved.*name does not match|name on your profile does not match your nin/.test(message);

  if (result?.success === true && result?.data?.ninVerified === true) {
    return { verified: true, message: "Your NIN is already verified. You can continue." };
  }

  if (/verification request has already been attempted/.test(message)) {
    return {
      verified: false,
      reason: "support",
      message: "Your NIN verification was already attempted. Please contact customer support for help.",
    };
  }

  if (reverify && status === 409) {
    return { verified: false, reason: "missing_nin", message: "We don't have a NIN on file yet. Enter your NIN to verify it first." };
  }

  if (!reverify && invalidNin) {
    return {
      verified: false,
      reason: "invalid_nin",
      canReverify: false,
      message: "We couldn't find this NIN. Check the number and try again.",
    };
  }

  if (status === 423 || attempts === 0) {
    return { verified: false, reason: "support", canReverify: false, attemptsRemaining: 0, message: "You have no NIN re-verification attempts left. Please contact support for help." };
  }

  if (nameMismatch) {
    if (reverify) {
      const remaining = Number.isInteger(attempts)
        ? ` You have ${attempts} re-verification ${attempts === 1 ? "attempt" : "attempts"} left.`
        : "";
      return {
        verified: false,
        reason: "name_mismatch",
        message: `Your updated profile name still doesn't match your NIN record.${remaining} Correct your profile name before rechecking again, or chat with support for help.`,
        canReverify: true,
        attemptsRemaining: Number.isInteger(attempts) ? attempts : null,
      };
    }
    const remaining = Number.isInteger(attempts)
      ? attempts === 0
        ? " You have no re-verification attempts left. Please contact support."
        : ` You have ${attempts} re-verification ${attempts === 1 ? "attempt" : "attempts"} left.`
      : "";
    return {
      verified: false,
      reason: "name_mismatch",
      message: `The name on your profile does not match your NIN record. Correct your profile name before re-verifying your NIN.${remaining}`,
      canReverify: true,
      attemptsRemaining: Number.isInteger(attempts) ? attempts : null,
    };
  }

  if (/already saved/.test(message)) {
    return {
      verified: false,
      reason: "saved_nin",
      message: "Your NIN is already on file. Check your profile name, then use NIN re-verification.",
      canReverify: true,
      attemptsRemaining: null,
    };
  }

  return {
    verified: false,
    message: "We couldn't verify your NIN. Check the number and try again.",
  };
}
