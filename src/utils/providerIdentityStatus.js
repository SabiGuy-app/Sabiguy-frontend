export const getProviderIdentityStatus = (user) => {
  const profile = user?.data || user?.user || user || {};
  if (profile.ninVerified !== true) return "nin_pending";
  return profile.facialCapture || profile.facialCaptureUrl
    ? "complete"
    : "face_pending";
};
