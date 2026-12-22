import { X, Phone, PhoneOff, Mic } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useWebRTCCall } from "../../hooks/useWebRTCCall";
import api from "../../api/axios";

export function CallModal({ isOpen, onClose, socket, booking, currentUser, targetOverride }) {
  const {
    callState,
    incomingCall,
    initiateCall,
    answerCall,
    rejectCall,
    endCall,
  } = useWebRTCCall(socket);

  const [iceServers, setIceServers] = useState(null);
  const [iceServerError, setIceServerError] = useState("");
  const [callError, setCallError] = useState("");
  const bookingData = booking?.data?.booking || booking?.originalData || booking || {};
  const userData = currentUser?.data || currentUser || {};

  const isProvider = userData.role === "provider";
  const derivedTargetId = isProvider
    ? bookingData?.userId?._id ||
      bookingData?.userId ||
      bookingData?.buyerId?._id ||
      bookingData?.buyerId ||
      bookingData?.customerId?._id ||
      bookingData?.customerId
    : bookingData?.providerId?._id || bookingData?.providerId;
  const targetId = targetOverride?.targetId || derivedTargetId;
  const targetType =
    targetOverride?.targetType || (isProvider ? "buyer" : "provider");
  const targetName =
    targetOverride?.targetName ||
    (isProvider
      ? bookingData?.userId?.fullName ||
        bookingData?.buyerId?.fullName ||
        bookingData?.customerId?.fullName ||
        "Customer"
      : bookingData?.providerId?.fullName ||
        bookingData?.providerId?.businessName ||
        bookingData?.providerName ||
        "Provider");
  const callerName =
    userData?.businessName || userData?.fullName || userData?.name || "Sabiguy user";
  const incomingCallerName =
    incomingCall?.callerName ||
    incomingCall?.caller?.fullName ||
    incomingCall?.caller?.businessName ||
    incomingCall?.caller?.name ||
    targetName;
  const displayedContactName =
    callState === "incoming" ? incomingCallerName : targetName;
  const bookingId = bookingData?._id || bookingData?.id;
  const modalOpen =
    isOpen ||
    callState === "incoming" ||
    callState === "calling" ||
    callState === "active" ||
    callState === "ended";

  useEffect(() => {
    const loadIceServers = async () => {
      if (!modalOpen) {
        if (iceServers !== null) {
          setIceServers(null);
          setIceServerError("");
        }
        return;
      }
      if (iceServers !== null) return;

      try {
        setIceServerError("");
        const response = await api.get("/call/ice-servers");
        const data = response.data;
        if (!Array.isArray(data?.iceServers) || data.iceServers.length === 0) {
          throw new Error("The call server response did not contain ICE servers.");
        }
        // console.log("ICE response:", data);
        // console.log(
        //   "TURN present:",
        //   data?.iceServers?.some((s) => String(s.urls).includes("turn:")),
        // );
        setIceServers(data?.iceServers || []);
        // console.log("[CallModal] ICE servers stored");
      } catch (error) {
        console.error("Failed to load ICE servers:", error);
        setIceServers([]);
        setIceServerError(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to load call servers. Please try again.",
        );
      }
    };

    loadIceServers();
  }, [modalOpen, iceServers]);

  const startCall = async () => {
    setCallError("");
    if (!targetId) {
      setCallError("The order contact is missing a valid account ID.");
      return;
    }
    if (!socket?.connected) {
      setCallError("The call connection is unavailable. Please try again shortly.");
      return;
    }

    try {
      await initiateCall({
        bookingId,
        receiverId: targetId,
        receiverType: targetType,
        iceServers,
        callerName,
      });
    } catch (error) {
      setCallError(error?.message || "Unable to start the call.");
    }
  };

  const modalTitle = useMemo(() => {
    if (callState === "incoming") return "Incoming call";
    if (callState === "calling") return `Calling ${displayedContactName}`;
    if (callState === "active") return `Live call with ${displayedContactName}`;
    if (callState === "ended") return "Call ended";
    return `Call ${displayedContactName}`;
  }, [callState, displayedContactName]);

  const canAnswer = !!incomingCall?.offer && !!incomingCall?.iceServers?.length;

  if (!modalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-gray-900">{modalTitle}</p>
            <p className="text-xs text-gray-500">
              Booking {bookingId ? bookingId.slice(-6).toUpperCase() : "—"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
            <X className="h-4 w-4 text-gray-600" />
          </button>
        </div>

        <div className="space-y-4 px-4 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#005823]/10">
              <Mic className="h-5 w-5 text-[#005823]" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">
                {displayedContactName}
              </p>
              <p className="text-sm text-gray-500">
                {callState === "idle" && "Ready to start a call"}
                {callState === "calling" && "Ringing..."}
                {callState === "incoming" && "Someone is calling you"}
                {callState === "active" && "Connected"}
                {callState === "ended" && "The call has ended"}
              </p>
            </div>
          </div>

          {callState === "idle" && (
            <button
              type="button"
              onClick={startCall}
              disabled={!iceServers?.length}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white ${
                iceServers?.length ? "bg-[#005823] hover:opacity-95" : "cursor-not-allowed bg-gray-300"
              }`}
            >
              <Phone className="h-4 w-4" />
              Start Call
            </button>
          )}

          {callState === "calling" && (
            <button
              type="button"
              onClick={endCall}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <PhoneOff className="h-4 w-4" />
              Cancel Call
            </button>
          )}

          {callState === "incoming" && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={answerCall}
                disabled={!canAnswer}
                className={`rounded-xl px-4 py-3 text-sm font-semibold text-white ${
                  canAnswer ? "bg-[#005823]" : "cursor-not-allowed bg-gray-300"
                }`}
              >
                {canAnswer ? "Answer" : "Waiting for call setup..."}
              </button>
              <button
                type="button"
                onClick={rejectCall}
                className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700"
              >
                Reject
              </button>
            </div>
          )}

          {callState === "active" && (
            <button
              type="button"
              onClick={endCall}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <PhoneOff className="h-4 w-4" />
              End Call
            </button>
          )}

          {callState === "ended" && (
            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          )}

          {callError && (
            <p role="alert" className="text-sm text-red-600">
              {callError}
            </p>
          )}

          {callState === "idle" &&
            (iceServerError ? (
              <p role="alert" className="text-xs text-red-600">
                {iceServerError}
              </p>
            ) : (
              !iceServers?.length && (
                <p role="status" className="text-xs text-gray-500">
                  Loading call servers...
                </p>
              )
            ))}
        </div>
      </div>
    </div>
  );
}
