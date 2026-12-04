import { useBeautyBookingStore } from "../../stores/beautyBooking.store";
import { useState, useEffect } from "react";
import { Bell, Search, Menu, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import NotificationToast from "../NotificationToast";
import NotificationCompletionModal from "../NotificationCompletionModal";
import BeautyCompletionReviewModal from "./BeautyCompletionReviewModal";
import BookingRequestModal from "../BookingRequestModal";
import ConfirmProductDeliveryModal from "../ConfirmProductDeliveryModal";
import DisputeProductDeliveryModal from "../DisputeProductDeliveryModal";
import ActivityDetailsModal from "./ActivityDetailsModal";
import ReviewModal from "./ReviewModal";
import DisputeCompletionModal from "./DisputeCompletionModal";
import notificationSoundService from "../../services/notificationSoundService";
import NotificationDrawer from "./Notification";
import { useAuthStore } from "../../stores/auth.store";
import { notificationService } from "../../api/notifications";
import { acceptCompletion, disputeCompletion, getAllBookings, getBookingsDetails } from "../../api/bookings";
import {
  confirmProductOrderDelivery,
  disputeProductOrderDelivery,
} from "../../api/products";
import { getProductOrderId } from "../../utils/productOrders";
import { getSharedSocket, releaseSocket } from "../../services/socketManager";
import userLocationService from "../../services/userLocationService";

export default function Navbar({
  onMenuClick,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = "Search providers or services...",
}) {
  const sampleUnread = useBeautyBookingStore((state) => state.notifications.filter((item) => !item.isRead).length);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [, setLocationEnabled] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [completionNotification, setCompletionNotification] = useState(null);
  const [completionBooking, setCompletionBooking] = useState(null);
  const [completionBookingLoading, setCompletionBookingLoading] = useState(false);
  const [completionBookingError, setCompletionBookingError] = useState("");
  const [showBookingRequestModal, setShowBookingRequestModal] = useState(false);
  const [bookingRequestNotification, setBookingRequestNotification] = useState(null);
  const [productDeliveryNotification, setProductDeliveryNotification] = useState(null);
  const [confirmingProductDelivery, setConfirmingProductDelivery] = useState(false);
  const [productDeliveryError, setProductDeliveryError] = useState("");
  const [productDeliveryDispute, setProductDeliveryDispute] = useState(null);
  const [submittingProductDeliveryDispute, setSubmittingProductDeliveryDispute] =
    useState(false);
  const [productDeliveryDisputeError, setProductDeliveryDisputeError] =
    useState("");
  const [jobCompletedNotification, setJobCompletedNotification] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewApiError, setReviewApiError] = useState(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeLoading, setDisputeLoading] = useState(false);
  const [disputeApiError, setDisputeApiError] = useState(null);
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hydrated);
  const [socket, setSocket] = useState(null);
  const navigate = useNavigate();
  const hasPageSearch = typeof onSearchChange === "function";
  const completionNotificationTypes = [
    "booking_completed",
    "booking_completed_awaiting_acceptance",
  ];
  const bookingRequestNotificationTypes = [
    "new_booking_request",
    "booking_selected",
    "booking_assigned",
  ];

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationService.fetchUnreadCount();
      if (res.success) {
        setUnreadCount(res.data.unreadCount);
      }
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  const fetchNotifications = async () => {
    setLoadingNotifications(true);

    try {
      const res = await notificationService.fetchNotifications();

      if (res.success) {
        setNotifications(res.data.notifications);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      const res = await notificationService.markAsRead(id);

      if (res.success) {
        // Update local state
        setNotifications((prev) =>
          prev.map((notif) =>
            notif._id === id ? { ...notif, isRead: true } : notif,
          ),
        );
        // Refresh unread count
        fetchUnreadCount();
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await notificationService.markAllAsRead();
      if (res.success) {
        // Update local state
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isRead: true })),
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      const res = await notificationService.deleteNotification(id);
      if (res.success) {
        // Remove from local state
        setNotifications((prev) => prev.filter((notif) => notif._id !== id));
        // Refresh unread count
        fetchUnreadCount();
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  // Show toast notification
  const showNotificationToast = (notification) => {
    // console.log(
    //   "🔔 showNotificationToast called for type:",
    //   notification?.type,
    // );

    // Play sound for all notifications
    // play() method handles initialization internally
    notificationSoundService.play().catch((err) => {
      console.warn("⚠️ Sound playback failed:", err);
    });

    if (completionNotificationTypes.includes(notification?.type)) {
      setCompletionNotification(notification);
      setShowCompletionModal(true);
      return;
    }

    if (bookingRequestNotificationTypes.includes(notification?.type)) {
      setBookingRequestNotification(notification);
      setShowBookingRequestModal(true);
      return;
    }

    if (notification?.type === "product_order_delivered") {
      setProductDeliveryNotification(notification);
      setProductDeliveryError("");
      return;
    }

    if (notification?.type === "job_completed_confirmed") {
      setJobCompletedNotification(notification);
      return;
    }

    // Show toast
    toast.custom(
      (t) => (
        <NotificationToast
          notification={notification}
          onClose={() => {
            toast.dismiss(t.id);
          }}
          onClick={() => {
            toast.dismiss(t.id);
            setShowNotifications(true);
          }}
        />
      ),
      {
        duration: 5000,
        position: "top-right",
      },
    );
  };
  // Initialize socket connection — Fix 2.4/2.5: use shared socket manager
  useEffect(() => {
    // Initialize sound service
    notificationSoundService.init();

    // Fix 2.5: Read token from Zustand store instead of localStorage
    const token = useAuthStore.getState().token;
    if (!token) return;

    // Track seen notification IDs to prevent duplicate toasts
    const seenNotifications = new Set();

    // Fix 2.4: Use shared socket instead of creating a new one
    const newSocket = getSharedSocket();
    if (!newSocket) return;

    const onConnect = () => {
      // console.log("✅ User socket connected");
    };

    const onConnectError = (error) => {
      console.error("❌ Socket connection error:", error);
    };

    // Listen for new notifications via socket
    const onNewNotification = (notification) => {
      const notifId = notification._id || notification.id;

      // Skip if we already showed a toast for this notification
      if (notifId && seenNotifications.has(notifId)) {
        return;
      }
      if (notifId) {
        seenNotifications.add(notifId);
      }

      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
      // Show toast with sound
      showNotificationToast(notification);
    };

    newSocket.on("connect", onConnect);
    newSocket.on("connect_error", onConnectError);
    newSocket.on("new_notification", onNewNotification);

    setSocket(newSocket);

    // Cleanup: remove listeners and release shared socket
    return () => {
      userLocationService.stopTracking();
      newSocket.off("connect", onConnect);
      newSocket.off("connect_error", onConnectError);
      newSocket.off("new_notification", onNewNotification);
      releaseSocket();
    };
  }, []);

  // Fetch initial data
  useEffect(() => {
    fetchUnreadCount();
    fetchNotifications();

    // Poll for new notifications every 30 seconds (optional if socket is working)
    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Unlock audio on first user interaction to enable autoplay
  useEffect(() => {
    const handleUserInteraction = async () => {
      // console.log("👆 User interaction detected - unlocking audio");
      await notificationSoundService.unlock();
      // Remove listener after first interaction
      document.removeEventListener("click", handleUserInteraction);
      document.removeEventListener("touchstart", handleUserInteraction);
    };

    document.addEventListener("click", handleUserInteraction);
    document.addEventListener("touchstart", handleUserInteraction);

    return () => {
      document.removeEventListener("click", handleUserInteraction);
      document.removeEventListener("touchstart", handleUserInteraction);
    };
  }, []);

  const handleNotificationClick = () => {
    setShowNotifications(true);
    fetchNotifications();
  };

  const handleBookingCompletedNotification = (notification) => {
    setCompletionNotification(notification);
    setShowCompletionModal(true);
  };

  const handleProductDeliveryNotification = (notification) => {
    setProductDeliveryNotification(notification);
    setProductDeliveryError("");
  };

  const handleConfirmProductDelivery = async () => {
    if (!productDeliveryNotification || confirmingProductDelivery) return;

    const orderId = getProductOrderId(productDeliveryNotification);

    if (!orderId) {
      setProductDeliveryError(
        "We couldn't find the order ID. Please open your order history to confirm delivery.",
      );
      return;
    }

    setConfirmingProductDelivery(true);
    setProductDeliveryError("");
    try {
      await confirmProductOrderDelivery(orderId);
      if (productDeliveryNotification._id) {
        await markAsRead(productDeliveryNotification._id);
      }
      setProductDeliveryNotification(null);
      toast.success("Delivery confirmed");
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to confirm delivery. Please try again.";
      setProductDeliveryError(message);
      toast.error(message);
    } finally {
      setConfirmingProductDelivery(false);
    }
  };

  const handleDisputeProductDelivery = async (reason) => {
    if (!productDeliveryDispute || submittingProductDeliveryDispute) return;
    const orderId = getProductOrderId(
      productDeliveryDispute.notification,
    );

    if (!orderId) {
      setProductDeliveryDisputeError(
        "We couldn't find the order ID. Please open your order history to submit a dispute.",
      );
      return;
    }

    setSubmittingProductDeliveryDispute(true);
    setProductDeliveryDisputeError("");
    try {
      await disputeProductOrderDelivery(orderId, reason);
      if (productDeliveryDispute.notification._id) {
        await markAsRead(productDeliveryDispute.notification._id);
      }
      setProductDeliveryDispute(null);
      setProductDeliveryNotification(null);
      toast.success("Delivery dispute submitted");
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to submit the delivery dispute. Please try again.";
      setProductDeliveryDisputeError(message);
      toast.error(message);
    } finally {
      setSubmittingProductDeliveryDispute(false);
    }
  };

  const openProductDeliveryDispute = () => {
    if (!productDeliveryNotification) return;
    const data =
      productDeliveryNotification.data?.order ||
      productDeliveryNotification.data?.productOrder ||
      productDeliveryNotification.data?.product_order ||
      productDeliveryNotification.data ||
      {};
    setProductDeliveryDispute({
      notification: productDeliveryNotification,
      order: {
        ...(typeof data === "object" ? data : {}),
        id: getProductOrderId(productDeliveryNotification),
      },
    });
    setProductDeliveryDisputeError("");
  };

  const handleBookingRequestNotification = async (notification) => {
    if (!notification) return;

    setShowBookingRequestModal(false);
    setBookingRequestNotification(null);

    if (notification.type === "booking_assigned") {
      navigate("/dashboard/provider/hire-alert", {
        state: {
          bookingData: notification.data,
          tab: "jobs",
        },
      });
      return;
    }

    try {
      const serviceType = notification.data?.serviceType;
      const modeOfDelivery = notification.data?.modeOfDelivery;

      const bookingResponse = await getAllBookings({
        status: "awaiting_provider_acceptance",
        serviceType: serviceType
          ? String(serviceType).trim().toLowerCase()
          : undefined,
        modeOfDelivery: modeOfDelivery
          ? String(modeOfDelivery).trim()
          : undefined,
        page: 1,
        limit: 20,
      });

      const bookingData = bookingResponse.data || bookingResponse;

      navigate("/dashboard/provider/hire-alert", {
        state: {
          bookingData: notification.data,
          fetchedAlerts: bookingData,
          tab: "alert",
        },
      });
    } catch (err) {
      console.error("Error preparing booking request navigation:", err);
      navigate("/dashboard/provider/hire-alert", {
        state: {
          bookingData: notification.data,
          tab: "alert",
        },
      });
    }
  };

  const completionBookingId =
    completionNotification?.data?.bookingId ||
    completionNotification?.data?.booking?._id ||
    completionNotification?.bookingId ||
    completionNotification?.data?._id ||
    null;

  const completionProviderName =
    completionNotification?.data?.providerName ||
    completionNotification?.data?.provider?.fullName ||
    (completionBooking?._id === completionBookingId ? completionBooking?.providerId?.fullName : null) ||
    null;

  useEffect(() => {
    if (!showCompletionModal || !completionBookingId) return undefined;
    let active = true;
    getBookingsDetails(completionBookingId)
      .then((response) => {
        if (!active) return;
        const booking = response?.data?.booking || response?.data?.data?.booking || response?.data?.data || response?.data || response?.booking || response;
        if (!booking?._id) throw new Error("Booking details are unavailable.");
        setCompletionBooking(booking);
        setCompletionBookingError("");
      })
      .catch((err) => { if (active) setCompletionBookingError(err.response?.data?.message || err.message || "Unable to load booking details."); })
      .finally(() => { if (active) setCompletionBookingLoading(false); });
    setCompletionBooking(null);
    setCompletionBookingLoading(true);
    return () => { active = false; };
  }, [showCompletionModal, completionBookingId]);

  const activeCompletionBooking = completionBooking?._id === completionBookingId ? completionBooking : null;
  const completionDetailsPending = showCompletionModal && !!completionBookingId && !activeCompletionBooking && !completionBookingError;
  const isBeautyCompletion = String(activeCompletionBooking?.serviceType || completionNotification?.data?.serviceType || "")
    .toLowerCase().includes("beauty");

  const handleAcceptCompletion = () => {
    if (!completionBookingId) {
      toast.error("Booking details are unavailable for this notification.");
      return;
    }

    setShowCompletionModal(false);
    setShowDisputeModal(false);
    setReviewApiError(null);
    setShowReviewModal(true);
  };

  const handleDisputeCompletion = () => {
    if (!completionBookingId) {
      toast.error("Booking details are unavailable for this notification.");
      return;
    }

    setShowCompletionModal(false);
    setShowReviewModal(false);
    setDisputeApiError(null);
    setShowDisputeModal(true);
  };

  const handleReviewSubmit = async ({ score, review, tipAmount }) => {
    if (!completionBookingId) {
      setReviewApiError("Booking details are unavailable.");
      return;
    }

    setReviewLoading(true);
    setReviewApiError(null);

    try {
      const payload = { score, review };
      const tipIsEmpty =
        tipAmount === undefined ||
        tipAmount === null ||
        tipAmount === "" ||
        tipAmount === 0;
      if (!tipIsEmpty) payload.tipAmount = tipAmount;

      const response = await acceptCompletion(completionBookingId, payload);
      const successMsg =
        response?.message ||
        response?.data?.message ||
        "Job completion accepted successfully";
      toast.success(successMsg);
      setShowReviewModal(false);
      setCompletionNotification(null);
    } catch (err) {
      console.error("Failed to submit completion review:", err);
      const status = err.response?.status;
      let message = "Something went wrong. Please try again later.";
      if (status === 400)
        message =
          "Invalid rating score or tip amount. Please check your inputs.";
      else if (status === 401) message = "Unauthorized. Please log in again.";
      else if (status === 409) message = "Job completion already accepted.";

      setReviewApiError(message);
      toast.error(message);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleDisputeSubmit = async ({ reason }) => {
    if (!completionBookingId) {
      setDisputeApiError("Booking details are unavailable.");
      return;
    }

    setDisputeLoading(true);
    setDisputeApiError(null);

    try {
      const response = await disputeCompletion(completionBookingId, { reason });
      const successMsg =
        response?.message ||
        response?.data?.message ||
        "Job completion disputed successfully";
      toast.success(successMsg);
      setShowDisputeModal(false);
      setCompletionNotification(null);
    } catch (err) {
      console.error("Failed to dispute completion:", err);
      const status = err.response?.status;
      let message = "Something went wrong. Please try again later.";
      if (status === 400) {
        message = "Please provide a valid dispute reason.";
      } else if (status === 401) {
        message = "Unauthorized. Please log in again.";
      } else if (status === 409) {
        message = "This job completion has already been processed.";
      } else {
        message =
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          message;
      }

      setDisputeApiError(message);
      toast.error(message);
    } finally {
      setDisputeLoading(false);
    }
  };

  const startLocationTracking = async () => {
    if (!navigator.geolocation) {
      alert("Your browser does not support location tracking");
      return false;
    }

    try {
      // Request permission first
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
        });
      });

      // console.log("✅ User location permission granted");

      // Send an immediate update on login
      if (position?.coords) {
        userLocationService.sendLocation(
          position.coords.latitude,
          position.coords.longitude,
          position.coords.accuracy,
        );
      }

      // Start continuous tracking
      userLocationService.startTracking(socket);
      setLocationEnabled(true);

      return true;
    } catch (error) {
      console.error("❌ User location permission denied:", error);

      // Show user-friendly error
      const errorMessages = {
        1: "Location permission denied. Please enable location access in your browser settings.",
        2: "Location unavailable. Please check your device settings.",
        3: "Location request timed out. Please try again.",
      };

      alert(errorMessages[error.code] || "Failed to enable location tracking");
      return false;
    }
  };

  useEffect(() => {
    startLocationTracking();

    return () => {
      userLocationService.stopTracking();
      setLocationEnabled(false);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    userLocationService.setSocket(socket);
  }, [socket]);

  if (!hydrated) {
    return <nav className="fixed left-0 right-0 top-0 z-30 flex h-20 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="h-8 w-32 animate-pulse rounded bg-gray-200" />
      <div className="h-8 w-8 animate-pulse rounded-full bg-gray-200" />
    </nav>;
  }

  return (
    <>
      <Toaster position="top-right" />
      <header className="fixed left-0 right-0 top-0 z-50 flex h-16 sm:h-20 items-center justify-between bg-white border-b border-gray-200 px-3 sm:px-6 py-4 shadow-sm">
        {/* Mobile Menu Button (toggles sidebar) */}
        <button
          className="md:hidden p-2 text-gray-600 hover:text-gray-800 mr-0.5"
          onClick={onMenuClick}
        >
          <Menu size={26} className="text-gray-600" />
        </button>

        {/* Logo */}
        <button
          className="text-2xl md:text-3xl font-bold text-[#005823]"
          onClick={() => navigate("/dashboard")}
        >
          <img
            src="/logo.jpg"
            alt="SabiGuy Logo"
            className="h-6 sm:h-8 w-auto"
          />
        </button>

        {/* Desktop Search */}
        {hasPageSearch && (
          <div className="hidden md:flex flex-1 items-center ml-2 max-w-sm bg-white border border-gray-300 rounded-lg px-3 py-2">
          <Search size={18} className="text-gray-500 mr-2" />
          <input
            type="text"
            value={searchValue || ""}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSearchSubmit?.(searchValue || "");
            }}
            placeholder={searchPlaceholder}
            className="bg-transparent w-full outline-none text-sm text-gray-800 placeholder:text-gray-400"
          />
        </div>
        )}

        {/* Mobile Search Toggle */}
        {hasPageSearch && (
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="md:hidden text-gray-600"
            aria-label="Search"
          >
            <Search size={22} />
          </button>
        )}

        {/* Right Icons */}
        <div className="flex items-center space-x-4">
          {/* Location Indicator (user) */}
          {/* <div className="flex items-center gap-1.5 px-2 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
            {locationEnabled ? (
              <>
                <MapPin size={12} className="text-green-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-gray-700">
                  Location On
                </span>
              </>
            ) : (
              <>
                <MapPin size={12} className="text-gray-400" />
                <span className="text-[11px] font-semibold text-gray-400">
                  Location Off
                </span>
              </>
            )}
          </div> */}

          {/* Test Button (remove after debugging) */}
          {/* <button
            onClick={testNotification}
            className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
          >
            Test
          </button> */}

          {/* Bell */}
          <button
            id="notification-bell"
            onClick={handleNotificationClick}
            className="relative"
          >
            <Bell size={24} />
            {unreadCount + sampleUnread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-4 bg-red-500 text-white text-xs font-semibold rounded-full flex items-center justify-center px-1">
                {unreadCount + sampleUnread > 99 ? "99+" : unreadCount + sampleUnread}
              </span>
            )}
          </button>

          {/* Profile */}
          <button
            onClick={() => navigate("/dashboard/settings")}
            className="flex items-center"
          >
            {user?.data?.profilePicture && !imageError ? (
              <img
                src={user.data.profilePicture}
                alt="Profile"
                onError={() => setImageError(true)}
                className="w-8 h-8 rounded-full border"
              />
            ) : (
              <img
                src="/avatar.png"
                alt="Profile"
                className="w-8 h-8 rounded-full border"
              />
            )}
          </button>
        </div>

        {/* Mobile Search Dropdown */}
        {hasPageSearch && showSearch && (
          <div className="absolute top-16 left-0 w-full bg-white border-t border-gray-200 p-4 md:hidden">
            <div className="flex items-center bg-gray-100 rounded-lg px-4 py-2">
              <Search size={18} className="text-gray-500 mr-2" />
              <input
                type="text"
                value={searchValue || ""}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") onSearchSubmit?.(searchValue || "");
                }}
                placeholder={searchPlaceholder}
                className="bg-transparent w-full outline-none text-sm"
              />
            </div>
          </div>
        )}

        <NotificationDrawer
          isOpen={showNotifications}
          onClose={() => setShowNotifications(false)}
          notifications={notifications}
          loading={loadingNotifications}
          unreadCount={unreadCount + sampleUnread}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onDelete={deleteNotification}
          onBookingCompleted={handleBookingCompletedNotification}
          onProductDeliveryClick={handleProductDeliveryNotification}
        />
        <ConfirmProductDeliveryModal
          isOpen={Boolean(productDeliveryNotification)}
          notification={productDeliveryNotification}
          confirming={confirmingProductDelivery}
          error={productDeliveryError}
          onClose={() => {
            if (confirmingProductDelivery) return;
            setProductDeliveryNotification(null);
            setProductDeliveryError("");
          }}
          onConfirm={handleConfirmProductDelivery}
          onDispute={openProductDeliveryDispute}
        />
        <DisputeProductDeliveryModal
          isOpen={Boolean(productDeliveryDispute)}
          order={productDeliveryDispute?.order}
          submitting={submittingProductDeliveryDispute}
          error={productDeliveryDisputeError}
          onClose={() => {
            if (submittingProductDeliveryDispute) return;
            setProductDeliveryDispute(null);
            setProductDeliveryDisputeError("");
          }}
          onSubmit={handleDisputeProductDelivery}
        />
        <NotificationCompletionModal
          isOpen={showCompletionModal && !completionDetailsPending && !completionBookingLoading && !isBeautyCompletion}
          onClose={() => {
            setShowCompletionModal(false);
            setCompletionNotification(null);
          }}
          onAcceptCompletion={handleAcceptCompletion}
          onDisputeCompletion={handleDisputeCompletion}
          providerName={completionProviderName}
          notification={completionNotification}
        />
        <BeautyCompletionReviewModal
          isOpen={showCompletionModal && isBeautyCompletion}
          booking={activeCompletionBooking}
          loading={completionBookingLoading || completionDetailsPending}
          error={completionBookingError}
          onClose={() => { setShowCompletionModal(false); setCompletionNotification(null); }}
          onConfirm={handleAcceptCompletion}
        />
        <BookingRequestModal
          isOpen={showBookingRequestModal}
          onClose={() => {
            setShowBookingRequestModal(false);
            setBookingRequestNotification(null);
          }}
          onViewBooking={() =>
            handleBookingRequestNotification(bookingRequestNotification)
          }
          notification={bookingRequestNotification}
        />
        <ActivityDetailsModal
          isOpen={!!jobCompletedNotification}
          onClose={() => setJobCompletedNotification(null)}
          notification={jobCompletedNotification}
        />

        <DisputeCompletionModal
          isOpen={showDisputeModal}
          onClose={() => {
            setShowDisputeModal(false);
            setDisputeApiError(null);
          }}
          onSubmit={handleDisputeSubmit}
          loading={disputeLoading}
          apiError={disputeApiError}
          providerName={completionProviderName}
        />
        <ReviewModal
          isOpen={showReviewModal}
          onClose={() => {
            setShowReviewModal(false);
            setReviewApiError(null);
          }}
          onSubmit={handleReviewSubmit}
          loading={reviewLoading}
          apiError={reviewApiError}
          providerName={completionProviderName}
        />
      </header>
    </>
  );
}
