import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { normalizeBeautyBooking, useBeautyBookingStore } from "../../../../stores/beautyBooking.store";
import { useEffect, useMemo, useState } from "react";
import { initializePayment, payWithWallet } from "../../../../api/payment";
import { getBookingsDetails } from "../../../../api/bookings";
import { getWalletBalance } from "../../../../api/provider";
import { reverseGeocodeCoordinates } from "../../../../services/reverseGeocode";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
  Star,
  UserRound,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import Modal from "../../../../components/Modal";
import Button from "../../../../components/button";
import InputField from "../../../../components/InputField";
import BuyerIdentityPrompt from "../../../../components/identity/BuyerIdentityPrompt";
import { formatMoney } from "../../utils/bookingFormat";
import { getAvailableWalletBalance, getWalletPaymentError } from "../../utils/walletPayment";
import { useAuthStore } from "../../../../stores/auth.store";
import { getBuyerBookingGate } from "../../../../utils/buyerKycStatus";
import CancelBookingButton from "../../../../components/CancelBookingButton";
import { useCallContext } from "../../../../components/shared/CallContext";
import { getServiceCategoryBackendId } from "../../../../stores/serviceCategories.store";
import {
  getExploreCategoryBySlug,
  useExploreCategories,
} from "../../data/exploreCategories";
import { getCategoryForBookingServices } from "../../data/categoryMatcher";

const countdown = (seconds) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
const localDateTime = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

const formatBookingDate = (value) => value?.slice(0, 10);

const formatBookingTime = (value) => {
  const rawTime = value?.slice(11, 16);
  if (!rawTime) return "";

  const [hourValue, minute] = rawTime.split(":");
  const hour = Number(hourValue);
  const period = hour >= 12 ? "PM" : "AM";
  const twelveHour = hour % 12 || 12;

  return `${twelveHour}:${minute} ${period}`;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parseTimeToMinutes = (value) => {
  const match = String(value || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3]?.toUpperCase();
  if (minute > 59 || hour > (period ? 12 : 23) || (period && hour === 0)) {
    return null;
  }
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  return hour * 60 + minute;
};

const formatMinutesAsTime = (minutes) => {
  const hour = Math.floor(minutes / 60);
  const period = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${period}`;
};

const getDurationMinutes = (duration) => {
  if (typeof duration === "number") return duration;
  const match = String(duration || "").match(
    /(\d+(?:\.\d+)?)\s*(hour|hr|min)/i,
  );
  if (!match) return 45;
  const amount = Number(match[1]);
  return /hour|hr/i.test(match[2]) ? amount * 60 : amount;
};

const getProviderAvailability = (provider) => {
  const businessHours =
    provider.businessHours || provider.availability?.businessHours || {};
  return {
    days: Array.isArray(provider.availableDays)
      ? provider.availableDays.map((day) =>
          String(day).slice(0, 3).toLowerCase(),
        )
      : [],
    start: parseTimeToMinutes(businessHours.start),
    end: parseTimeToMinutes(businessHours.end),
  };
};

const getAvailableTimeOptions = (
  provider,
  date,
  duration,
  now = new Date(),
) => {
  const availability = getProviderAvailability(provider);
  const weekday = WEEKDAYS[date.getDay()].toLowerCase();
  if (
    !availability.days.includes(weekday) ||
    availability.start === null ||
    availability.end === null
  ) {
    return [];
  }

  const latestStart = availability.end - getDurationMinutes(duration);
  const options = [];
  for (let time = availability.start; time <= latestStart; time += 30) {
    const slotDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(time / 60),
      time % 60,
    );
    if (slotDate > now) options.push(formatMinutesAsTime(time));
  }
  return options;
};

const makeScheduledDate = (date, timeLabel) => {
  const minutes = parseTimeToMinutes(timeLabel);
  if (minutes === null) return "";
  return localDateTime(
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(minutes / 60),
      minutes % 60,
    ),
  );
};

const getInitialSchedule = (provider, booking) => {
  const now = new Date();
  if (booking.date) {
    const requestedDate = new Date(booking.date);
    const requestedTime = formatMinutesAsTime(
      requestedDate.getHours() * 60 + requestedDate.getMinutes(),
    );
    if (
      getAvailableTimeOptions(
        provider,
        requestedDate,
        booking.duration,
        now,
      ).includes(requestedTime)
    ) {
      return {
        month: new Date(
          requestedDate.getFullYear(),
          requestedDate.getMonth(),
          1,
        ),
        day: requestedDate.getDate(),
        time: requestedTime,
        date: localDateTime(requestedDate),
      };
    }
  }

  for (let offset = 0; offset <= 365; offset += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    );
    const [time] = getAvailableTimeOptions(
      provider,
      candidate,
      booking.duration,
      now,
    );
    if (time) {
      return {
        month: new Date(candidate.getFullYear(), candidate.getMonth(), 1),
        day: candidate.getDate(),
        time,
        date: makeScheduledDate(candidate, time),
      };
    }
  }

  return {
    month: new Date(now.getFullYear(), now.getMonth(), 1),
    day: now.getDate(),
    time: "",
    date: "",
  };
};

const responseCountdown = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(" : ");

const getDurationLabel = (duration) =>
  typeof duration === "string"
    ? duration
    : Number(duration) === 60
      ? "1 hr"
      : `${Number(duration || 45)} mins`;

function ProviderSummary({ provider, isBusiness = false }) {
  const formatAddress = (value) =>
    typeof value === "string" ? value : value?.address || "";
  const businessName =
    provider.businessName || provider.BusinessName || provider.fullName;
  const displayName = isBusiness ? businessName : provider.fullName;
  const providerArea = isBusiness
    ? formatAddress(provider.businessAddress) ||
      formatAddress(provider.BusinessAddress) ||
      provider.city
    : provider.currentLocation?.address || provider.city || provider.businessAddress;

  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-5">
      <div className="flex min-w-0 max-w-full items-center gap-3">
        <img
          src={provider.profilePicture}
          alt={displayName}
          className="h-12 w-12 shrink-0 rounded-full object-cover sm:h-16 sm:w-16"
        />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h3 className="flex items-center gap-2 font-semibold">
            {displayName}
            <BadgeCheck size={15} className="shrink-0 text-[#005823]" />
          </h3>
          <p className="mt-1 flex items-center text-sm text-gray-500">
            <Star size={15} className="fill-amber-400 text-amber-400" />
            {provider.rating} ({provider.reviews} reviews)
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
            <MapPin size={14} className="shrink-0" />
            {providerArea || (isBusiness ? "Business address not provided" : "Location not provided")}
          </p>
        </div>
      </div>
      <div className="grid max-w-full grid-cols-3 divide-x divide-gray-200 text-center text-xs">
        {[
          ["2 - 5 yrs", "Experience"],
          ["25", "Jobs Done"],
          ["< 10 Mins", "Response Time"],
        ].map(([value, label]) => (
          <div key={label} className="min-w-0 px-2 sm:px-3">
            <strong>{value}</strong>
            <p className="mt-1 text-gray-400">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BookingInformation({ booking, date, address }) {
  const rows = [
    { label: "Service", value: booking.service, icon: Wrench },
    { label: "Service Location", value: booking.label, icon: MapPinned },
    ...(booking.isBusiness
      ? [
          {
            label: "Preferred Staff",
            value: booking.staffName || "Any available staff",
            icon: UserRound,
          },
        ]
      : []),
    {
      label: "Start Date & Time",
      value: date
        ? new Date(date).toLocaleString("en-NG", {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "Choose a date and time",
      icon: CalendarDays,
    },
    { label: "Duration", value: `${booking.duration} minutes`, icon: Clock },
    { label: "Location", value: address || "Enter your address", icon: MapPin },
    { label: "Service Cost", value: formatMoney(booking.price), icon: Wallet },
  ];
  return (
    <dl className="space-y-5">
      {rows.map((row) => (
        <div key={row.label} className="flex gap-3">
          <row.icon size={20} className="mt-0.5 shrink-0 text-[#34805A]" />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="text-sm font-medium">{row.label}</dt>
            <dd className="mt-1 text-sm text-gray-500">{row.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export default function ServiceBookingFlow({
  provider,
  booking,
  onClose,
  initialStage = "schedule",
  category: categoryProp,
}) {
  const { exploreCategories } = useExploreCategories();
  const category =
    categoryProp || getExploreCategoryBySlug(exploreCategories, "beauty-personal-care");
  const navigate = useNavigate();
  const callContext = useCallContext();
  const store = useBeautyBookingStore();
  const fetchBookings = store.fetchBookings;
  const [stage, setStage] = useState(initialStage);
  const [createdBookingId, setCreatedBookingId] = useState(null);
  const [bookingRecord, setBookingRecord] = useState(null);
  const [initialSchedule] = useState(() =>
    getInitialSchedule(provider, booking),
  );
  const [calendarMonth, setCalendarMonth] = useState(initialSchedule.month);
  const [selectedDay, setSelectedDay] = useState(initialSchedule.day);
  const [selectedTime, setSelectedTime] = useState(initialSchedule.time);
  const [date, setDate] = useState(initialSchedule.date);
  const [address, setAddress] = useState("");
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState("");
  const [note, setNote] = useState(booking.note || "");
  const [method, setMethod] = useState("wallet");
  const [expiresAt, setExpiresAt] = useState(
    initialStage === "payment"
      ? Date.parse(booking.paymentDeadlineAt || "") || Date.now() + 300000
      : null,
  );
  const [receivedExpiresAt, setReceivedExpiresAt] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [buyerIdentityPromptOpen, setBuyerIdentityPromptOpen] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  useEffect(() => {
    let active = true;
    const location = provider.buyerSearchLocation;

    if (
      !Number.isFinite(Number(location?.latitude)) ||
      !Number.isFinite(Number(location?.longitude))
    ) {
      const customerAddress = localStorage.getItem("currentLocationAddress") || "";
      const providerAddress = [
        provider.currentLocation?.address,
        provider.businessAddress,
        provider.BusinessAddress,
        provider.city !== "Business address not provided" ? provider.city : "",
      ]
        .map((value) =>
          typeof value === "string" ? value : value?.address || "",
        )
        .find(Boolean) || "";
      setAddress(
        booking.pricingOption === "customer_address"
          ? customerAddress
          : providerAddress,
      );
      setLocationError("");
      setLocationLoading(false);
      return undefined;
    }

    setAddress("");
    setLocationError("");
    setLocationLoading(true);
    reverseGeocodeCoordinates(location)
      .then((resolvedAddress) => {
        if (active) setAddress(resolvedAddress);
      })
      .catch((error) => {
        if (active) {
          setLocationError(
            error?.response?.data?.message ||
              error?.message ||
              "Could not resolve the search location. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLocationLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    booking.pricingOption,
    provider.businessAddress,
    provider.BusinessAddress,
    provider.buyerSearchLocation?.latitude,
    provider.buyerSearchLocation?.longitude,
    provider.city,
    provider.currentLocation?.address,
  ]);

  useEffect(() => {
    const schedule = getInitialSchedule(provider, booking);
    setCalendarMonth(schedule.month);
    setSelectedDay(schedule.day);
    setSelectedTime(schedule.time);
    setDate(schedule.date);
  }, [provider.availableDays, provider.businessHours, booking.duration]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (stage !== "received" || !createdBookingId) return undefined;

    let active = true;
    let timeoutId;
    const pollBooking = async () => {
      try {
        let currentBooking = null;
        try {
          const response = await getBookingsDetails(createdBookingId);
          const detail =
            response?.data?.booking ||
            response?.booking ||
            response?.data?.data?.booking ||
            response?.data ||
            response;
          if (detail) currentBooking = normalizeBeautyBooking(detail);
        } catch {
          // Fall back to the cached store list if the detail endpoint fails.
        }
        if (!currentBooking) {
          const bookings = await fetchBookings();
          currentBooking = bookings.find((item) => item.id === createdBookingId);
        }
        if (!active || !currentBooking) {
          if (active) timeoutId = setTimeout(pollBooking, 4000);
          return;
        }

        const providerResponse = String(
          currentBooking.providerResponse ||
            currentBooking.raw?.providerResponse ||
            "",
        )
          .trim()
          .toLowerCase();
        const rawStatus = String(
          currentBooking.apiStatus ||
            currentBooking.raw?.status ||
            currentBooking.status ||
            "",
        )
          .trim()
          .toLowerCase();

        if (
          ["declined", "decline", "rejected"].includes(providerResponse) ||
          rawStatus === "declined" ||
          currentBooking.status === "declined"
        ) {
          setBookingRecord(currentBooking);
          setReceivedExpiresAt(null); // Stop the countdown
          setStage("declined"); // Show the decline modal
          return;
        }

        const isAccepted =
          currentBooking.status === "accepted" ||
          rawStatus === "provider_selected" ||
          rawStatus === "payment_pending" ||
          rawStatus === "accepted";

        if (isAccepted) {
          setBookingRecord(currentBooking);
          setExpiresAt(
            Date.parse(currentBooking.paymentDeadlineAt || "") ||
              Date.now() + 300000,
          );
          setStage("payment");
          return;
        }

        if (
          ["expired", "booking_expired", "cancelled"].includes(rawStatus) ||
          ["expired", "cancelled"].includes(currentBooking.status)
        ) {
          setBookingRecord(currentBooking);
          setStage("expired");
          return;
        }
      } catch {
        // Keep checking; a temporary polling error should not close the request.
      }

      if (active) timeoutId = setTimeout(pollBooking, 4000);
    };

    pollBooking();
    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [createdBookingId, fetchBookings, stage]);
  useEffect(() => {
    if (stage !== "payment") return;

    const fetchBalance = async () => {
      setWalletLoading(true);
      try {
        const response = await getWalletBalance({ bustCache: true });
        setWalletBalance(getAvailableWalletBalance(response));
      } catch {
        setWalletBalance(null);
      } finally {
        setWalletLoading(false);
      }
    };

    fetchBalance();
  }, [stage]);
  const startsIn = date
    ? Math.max(0, Math.ceil((new Date(date).getTime() - now) / 1000))
    : 0;
  const remaining = expiresAt
    ? Math.max(0, Math.ceil((expiresAt - now) / 1000))
    : 300;
  const responseRemaining = receivedExpiresAt
    ? Math.max(0, Math.ceil((receivedExpiresAt - now) / 1000))
    : 300;
  const paymentBooking = bookingRecord || booking;
  const rawPaymentBooking = paymentBooking.raw || paymentBooking;
  const isBusinessBooking = Boolean(
    booking.isBusiness || rawPaymentBooking?.businessId,
  );
  const paymentBookingId =
    rawPaymentBooking?._id || paymentBooking.id || paymentBooking._id;
  const providerId =
    provider.backendId ||
    provider.providerId?._id ||
    provider.providerId ||
    provider._id ||
    rawPaymentBooking?.providerId?._id ||
    rawPaymentBooking?.providerId ||
    provider.id;
  const handleCallProvider = () => {
    if (!paymentBookingId || !providerId) return;

    callContext?.openCall?.({
      booking: rawPaymentBooking,
      targetOverride: {
        targetId: providerId,
        targetType: "provider",
        targetName: provider.fullName || "Provider",
      },
    });
  };
  const handleMessageProvider = () => {
    if (!paymentBookingId) return;

    navigate(`/dashboard/chat?bookingId=${paymentBookingId}`, {
      state: { booking: rawPaymentBooking, provider },
    });
  };
  const total = Number(
    paymentBooking.totalAmount ?? (Number(paymentBooking.price || 0) + 100),
  );
  const serviceCharge = Math.max(0, total - Number(booking.price || 0));
  const canContinue = Boolean(
    address.trim() &&
    date &&
    new Date(date).getTime() > now &&
    getAvailableTimeOptions(
      provider,
      new Date(date),
      booking.duration,
    ).includes(
      formatMinutesAsTime(
        new Date(date).getHours() * 60 + new Date(date).getMinutes(),
      ),
    ),
  );
  const openPayment = () => {
    setExpiresAt(Date.now() + 300000);
    setNow(Date.now());
    setStage("payment");
  };
  const createBooking = async () => {
    if (!canContinue || store.loading) return;

    if (
      !getBuyerBookingGate(useAuthStore.getState().user).canCreateBooking
    ) {
      setBuyerIdentityPromptOpen(true);
      return;
    }

    setSubmitError("");
    try {
      const providerId =
        provider.backendId ||
        provider.providerId?._id ||
        provider.providerId ||
        provider.id;

      if (!providerId || providerId === "phil-crook") {
        throw new Error(
          "This provider profile is not connected to a bookable provider account yet.",
        );
      }

      const services =
        booking.services?.length > 0
          ? booking.services
          : [{ serviceName: booking.service }];
      const bookingCategory = getCategoryForBookingServices(
        exploreCategories,
        services,
        category,
      );

      const response = await store.submit({
        category: getServiceCategoryBackendId(bookingCategory),
        service: services,
        pricingOption: booking.pricingOption || "walk_in",
        date: formatBookingDate(date),
        time: formatBookingTime(date),
        location: address.trim(),
        // Business accounts are booked by businessId, optionally with a staff member.
        ...(booking.isBusiness
          ? {
              businessId: providerId,
              ...(booking.staffCode && { staffCode: booking.staffCode }),
            }
          : { providerId }),
      });
      const createdBooking = useBeautyBookingStore.getState().booking;
      const bookingId =
        createdBooking?.id ||
        response?.data?._id ||
        response?.booking?._id ||
        response?._id;
      if (!bookingId) {
        throw new Error("Booking was created, but its ID was not returned.");
      }
      setCreatedBookingId(bookingId);
      setBookingRecord(createdBooking);
      setReceivedExpiresAt(Date.now() + 300000);
      setStage("received");
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          "Booking creation failed. Please try again.",
      );
    }
  };
  const selectSchedule = (day, timeLabel = selectedTime) => {
    const selectedDate = new Date(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth(),
      day,
    );
    const timeOptions = getAvailableTimeOptions(
      provider,
      selectedDate,
      booking.duration,
    );
    const nextTime = timeOptions.includes(timeLabel)
      ? timeLabel
      : timeOptions[0] || "";
    setSelectedDay(day);
    setSelectedTime(nextTime);
    setDate(nextTime ? makeScheduledDate(selectedDate, nextTime) : "");
  };
  const handlePayment = async () => {
    if (!remaining || paymentLoading) return;

    const bookingId = paymentBooking.id || paymentBooking._id;
    if (!bookingId) {
      toast.error("Booking ID not found. Please refresh.");
      return;
    }

    setPaymentLoading(true);

    try {
      const pickupNote = note.trim() || undefined;

      if (method === "wallet") {
        let balanceResponse;
        try {
          balanceResponse = await getWalletBalance({ bustCache: true });
        } catch {
          throw new Error("Unable to verify your wallet balance. Please try again or choose Pay Online.");
        }
        const latestBalance = getAvailableWalletBalance(balanceResponse);
        setWalletBalance(latestBalance);
        const balanceError = getWalletPaymentError(latestBalance, total);
        if (balanceError) {
          toast.error(balanceError);
          return;
        }
        await payWithWallet(bookingId, pickupNote);
        await store.fetchBookings();
        setStage("success");
        return;
      }

      const response = await initializePayment(bookingId, pickupNote);
      const authorizationUrl =
        response?.data?.authorizationUrl || response?.authorizationUrl;

      if (!authorizationUrl) {
        throw new Error("Payment gateway did not return a checkout link.");
      }

      localStorage.setItem("pendingBookingPaymentId", bookingId);
      localStorage.setItem(`pendingBookingPaymentKind:${bookingId}`, "beauty");
      window.location.href = authorizationUrl;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Payment processing failed. Please try again.",
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  if (stage === "schedule") {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const days = Array.from(
      { length: new Date(year, month + 1, 0).getDate() },
      (_, index) => index + 1,
    );
    const leadingDays = (new Date(year, month, 1).getDay() + 6) % 7;
    const hasSelectedDayInMonth =
      date &&
      new Date(date).getFullYear() === year &&
      new Date(date).getMonth() === month &&
      new Date(date).getDate() === selectedDay;
    const timeOptions = hasSelectedDayInMonth
      ? getAvailableTimeOptions(
          provider,
          new Date(year, month, selectedDay),
          booking.duration,
        )
      : [];
    const availability = getProviderAvailability(provider);

    return (
      <Modal
        isOpen
        onClose={onClose}
        showCloseButton={false}
        overlayClassName="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/35 px-3 py-4 sm:items-center sm:px-4 sm:py-6"
        panelClassName="relative w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl max-h-[calc(100vh-2rem)] overflow-y-auto"
        contentClassName="text-gray-700"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-4 py-3 sm:px-5 sm:py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Select Date & Time
            </h2>
            <p className="text-sm text-gray-500">
              Times shown are based on the provider's availability.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1 text-gray-700 hover:bg-gray-100"
          >
            <X size={22} />
          </button>
        </div>

        <div className="border-b border-gray-200 px-4 py-3 sm:px-5">
          <label
            htmlFor="beauty-booking-location"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {booking.pricingOption === "customer_address"
              ? "Your service address"
              : "Service address"}
          </label>
          <input
            id="beauty-booking-location"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder={
              locationLoading
                ? "Resolving search location..."
                : booking.pricingOption === "customer_address"
                  ? "Enter your address"
                  : "Provider address unavailable; enter an address"
            }
            className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#34805A]"
          />
          {locationError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {locationError}
            </p>
          )}
        </div>

        <div className="grid divide-y divide-gray-200 md:grid-cols-[1fr_0.95fr] md:divide-x md:divide-y-0">
          <section className="px-4 py-4 sm:px-5 sm:py-5">
            <div className="mb-4 flex items-center justify-between sm:mb-6">
              <button
                type="button"
                aria-label="Previous month"
                disabled={
                  year === new Date().getFullYear() &&
                  month <= new Date().getMonth()
                }
                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 text-gray-500"
              >
                <ChevronLeft size={17} />
              </button>
              <h3 className="text-sm font-semibold text-gray-700">
                {calendarMonth.toLocaleDateString("en-NG", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 text-gray-500"
              >
                <ChevronRight size={17} />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-y-2 text-center text-sm sm:gap-y-5">
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
                <span key={day} className="font-medium text-gray-700">
                  {day}
                </span>
              ))}
              {Array.from({ length: leadingDays }, (_, index) => (
                <span key={`empty-${index}`} />
              ))}
              {days.map((day) =>
                (() => {
                  const dayDate = new Date(year, month, day);
                  const canSelectDay =
                    availability.days.includes(
                      WEEKDAYS[dayDate.getDay()].toLowerCase(),
                    ) &&
                    new Date(
                      dayDate.getFullYear(),
                      dayDate.getMonth(),
                      dayDate.getDate() + 1,
                    ).getTime() > now;
                  const isSelected =
                    hasSelectedDayInMonth && selectedDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={!canSelectDay}
                      onClick={() => selectSchedule(day, "")}
                      className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm sm:h-9 sm:w-9 ${
                        isSelected
                          ? "bg-[#34805A] font-semibold text-white"
                          : canSelectDay
                            ? "text-gray-500 hover:bg-gray-50"
                            : "cursor-not-allowed text-gray-300"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })(),
              )}
            </div>
          </section>

          <section className="px-4 py-4 sm:px-5 sm:py-5">
            <h3 className="mb-3 text-base font-semibold text-gray-800 sm:mb-5">
              Select time
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {timeOptions.map((timeOption) => (
                <button
                  key={timeOption}
                  type="button"
                  onClick={() => selectSchedule(selectedDay, timeOption)}
                  className={`rounded-md border px-2 py-2 text-xs font-medium sm:px-3 sm:text-sm ${
                    selectedTime === timeOption
                      ? "border-[#34805A] bg-[#34805A] text-white"
                      : "border-gray-200 text-gray-700 hover:border-[#34805A]"
                  }`}
                >
                  {timeOption}
                </button>
              ))}
            </div>
            {timeOptions.length === 0 && (
              <p className="mt-3 text-sm text-gray-500">
                {!availability.days.length
                  ? "Provider availability has not been added yet."
                  : availability.start === null || availability.end === null
                    ? "Provider business hours are not available yet, so time slots cannot be shown."
                    : "No available times for this day."}
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="flex items-center gap-2 text-sm text-gray-600">
            <Clock size={18} className="text-[#34805A]" />
            This service takes {getDurationLabel(booking.duration)}
          </p>
          <button
            type="button"
            disabled={!canContinue || locationLoading || store.loading}
            onClick={createBooking}
            className="w-full rounded-md bg-[#34805A] px-8 py-2.5 text-sm font-semibold text-white hover:bg-[#2d6f4f] disabled:cursor-not-allowed disabled:bg-gray-300 sm:w-auto"
          >
            {store.loading ? "Creating..." : "Continue"}
          </button>
        </div>

        {submitError && (
          <p className="mx-5 mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </p>
        )}
        {buyerIdentityPromptOpen && (
          <BuyerIdentityPrompt
            onCancel={() => setBuyerIdentityPromptOpen(false)}
            onComplete={() => {
              setBuyerIdentityPromptOpen(false);
              createBooking();
            }}
          />
        )}
      </Modal>
    );
  }

  if (stage === "details")
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Service Details"
        titleClassName="mb-6 border-b border-gray-200 pb-5 pr-6 text-xl font-semibold text-left"
        panelClassName="relative max-h-[92vh] w-[94%] max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8"
      >
        <ProviderSummary provider={provider} isBusiness={isBusinessBooking} />
        <div className="mb-6 mt-8 flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">Booking Information</h2>
          <div className="text-right">
            <p className="text-sm text-gray-500">Service Starts In:</p>
            <p className="text-3xl font-semibold tabular-nums text-[#34805A]">
              {countdown(startsIn)}
            </p>
          </div>
        </div>
        <BookingInformation booking={booking} date={date} address={address} />
        {booking.mode === "later" && (
          <div className="mt-5">
            <InputField
              name="beauty-booking-date"
              type="datetime-local"
              label="Choose date & time"
              value={date}
              min={localDateTime(new Date(now))}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
        )}
        <label className="mt-6 block text-sm text-gray-500">
          Additional note (optional)
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="mt-2 min-h-20 w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm"
            placeholder="Anything the provider should know?"
          />
        </label>
        <div className="mt-6 grid">
          {submitError && (
            <p className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {submitError}
            </p>
          )}
          <Button
            disabled={!canContinue || store.loading}
            onClick={createBooking}
          >
            {store.loading ? "Creating Booking..." : "Continue"}
          </Button>
        </div>
        {buyerIdentityPromptOpen && (
          <BuyerIdentityPrompt
            onCancel={() => setBuyerIdentityPromptOpen(false)}
            onComplete={() => {
              setBuyerIdentityPromptOpen(false);
              createBooking();
            }}
          />
        )}
      </Modal>
    );

  if (stage === "declined")
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Provider Unavailable"
        panelClassName="relative w-[94%] max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <div className="flex flex-col items-center py-4 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <X size={32} />
          </span>
          <h3 className="text-lg font-semibold text-gray-800">
            {provider.fullName} Declined
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            This provider is currently unavailable and declined your request.
            Would you like to select another provider for{" "}
            <strong>{booking.service}</strong>?
          </p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Button
            variant="outline"
            onClick={async () => {
              // Only cancel if they explicitly choose to close/cancel the request
              if (createdBookingId || booking.id) {
                await store
                  .cancel(createdBookingId || booking.id, "Provider declined")
                  .catch(() => {});
              }
              onClose();
              navigate("/bookings?tab=requests");
            }}
            className="border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          >
            View Bookings
          </Button>
          <Button
            onClick={() => {
              // Just close the modal and navigate to find another provider without cancelling
              onClose();
              navigate(
                `${category?.to || "/dashboard/categories"}?service=${encodeURIComponent(booking.service)}`,
              );
            }}
          >
            Find Another Provider
          </Button>
        </div>
      </Modal>
    );

  if (stage === "expired")
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Booking Update"
        panelClassName="relative w-[94%] max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <p className="py-5 text-center text-sm text-gray-600">
          This booking request was {bookingRecord?.status || "closed"}. You can
          return to your bookings to review its status.
        </p>
        <div className="grid">
          <Button
            onClick={() => {
              onClose();
              navigate("/bookings?tab=requests");
            }}
          >
            View bookings
          </Button>
        </div>
      </Modal>
    );

  if (stage === "received") {
    const providerDidNotAccept = responseRemaining <= 0;

    if (providerDidNotAccept) {
      return (
        <Modal
          isOpen
          onClose={onClose}
          showCloseButton={false}
          overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 py-8"
          panelClassName="relative w-[92%] max-w-md rounded-2xl bg-white p-6 shadow-xl"
        >
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <Clock size={28} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Request expired</h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-600">
              Your booking request expired before any provider accepted it. The
              provider didn&apos;t accept your request in time, so please choose
              another provider to continue.
            </p>
            <div className="mt-6 grid">
              <Button
                onClick={() => {
                  onClose();
                  navigate("/dashboard/categories/beauty-personal-care");
                }}
              >
                Choose another provider
              </Button>
            </div>
          </div>
        </Modal>
      );
    }

    return (
      <Modal
        isOpen
        onClose={onClose}
        showCloseButton={false}
        overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#D8D8D8] px-4 py-8"
        panelClassName="relative flex min-h-[62vh] w-full max-w-4xl items-center justify-center bg-white px-6 py-16"
      >
        <span className="absolute left-0 top-[-34px] text-lg font-medium uppercase tracking-wide text-gray-500">
          Searching
        </span>
        <div className="text-center">
          <img
            src="/favicon.png"
            alt="SabiGuy"
            className="mx-auto mb-6 h-20 w-20 object-contain"
          />
          <h2 className="text-2xl font-bold text-gray-800">Request Received</h2>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-gray-500">
            This provider is reviewing your booking.
            <br />
            You'll be notified shortly
          </p>
          <p className="mt-8 text-2xl font-bold tabular-nums text-[#34805A]">
            {responseCountdown(responseRemaining)}
          </p>
          <p className="mt-1 text-xs text-gray-400">Response time remaining</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      showCloseButton={stage !== "success"}
      overlayClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4"
      panelClassName="relative max-h-[94dvh] min-w-0 w-full max-w-6xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-8"
    >
      {stage === "success" ? (
        <div className="mx-auto max-w-lg py-10 text-center">
          <span className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-[#34805A] text-white">
            <Check size={54} strokeWidth={4} />
          </span>
          <h2 className="text-2xl font-bold">Payment Successful!</h2>
          <p className="mb-5 mt-5 text-gray-500">
            Your booking with {provider.fullName} has been confirmed.
          </p>
          <div className="grid">
            <Button
              onClick={() => {
                onClose();
                navigate("/bookings?tab=requests");
              }}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
            <section className="min-w-0">
              <div className="min-w-0 rounded-2xl border border-gray-200 p-3 sm:p-5">
                <ProviderSummary provider={provider} isBusiness={isBusinessBooking} />
                <div className="mt-6 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                  <button
                    type="button"
                    onClick={handleCallProvider}
                    disabled={!paymentBookingId || !providerId}
                    className="min-w-0 w-full flex justify-center items-center gap-2 rounded-lg border border-gray-200 px-2 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400"
                  >
                    <Phone size={16} />
                    Call
                  </button>
                  <button
                    type="button"
                    onClick={handleMessageProvider}
                    disabled={!paymentBookingId}
                    className="min-w-0 w-full flex justify-center items-center gap-2 rounded-lg border border-gray-200 px-2 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400"
                  >
                    <MessageCircle size={16} />
                    Message
                  </button>
                  <CancelBookingButton
                    bookingId={paymentBooking.id || paymentBooking._id}
                    status={paymentBooking.status}
                    role="user"
                    onSuccess={async () => {
                      await store.fetchBookings();
                      onClose();
                    }}
                    className="min-w-0 w-full flex justify-center items-center gap-2 rounded-lg border border-red-200 px-2 py-2 text-sm text-red-600 bg-red-50"
                  />
                </div>
              </div>
              <h2 className="mb-5 mt-8 text-lg font-semibold">
                Booking Details
              </h2>
              <BookingInformation
                booking={booking}
                date={date}
                address={address}
              />
            </section>
            <section className="min-w-0 rounded-2xl border border-gray-200 p-3 [overflow-wrap:anywhere] sm:p-5">
              <div
                role="status"
                className="mb-6 rounded-lg border border-amber-100 bg-amber-50 p-3 text-xs text-gray-600"
              >
                {remaining
                  ? "Complete your payment before the countdown expires"
                  : "This payment session has expired."}
                <strong className="mt-1 block text-sm tabular-nums">
                  {countdown(remaining)}
                </strong>
              </div>
              <h2 className="mb-4 font-semibold">Cost</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt>Service Cost</dt>
                  <dd>{formatMoney(booking.price)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Service Charge</dt>
                  <dd>{formatMoney(serviceCharge)}</dd>
                </div>
                <div className="flex justify-between font-semibold text-[#005823]">
                  <dt>Total Amount</dt>
                  <dd>{formatMoney(total)}</dd>
                </div>
              </dl>
              <fieldset className="mt-6 min-w-0 space-y-3 border-t border-gray-200 pt-5" disabled={paymentLoading}>
                <legend className="sr-only">Payment Method</legend>
                <h2 className="font-semibold">Payment Method</h2>
                {[
                  { id: "wallet", label: "Wallet", icon: Wallet },
                  { id: "online", label: "Pay Online", icon: Globe },
                ].map((item) => (
                  <label
                    key={item.id}
                    className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border p-3 sm:p-4 ${method === item.id ? "border-[#34805A] bg-gray-50" : "border-gray-200"}`}
                  >
                    <input
                      type="radio"
                      name="beauty-payment-method"
                      checked={method === item.id}
                      onChange={() => setMethod(item.id)}
                      className="shrink-0 accent-[#005823]"
                    />
                    <item.icon size={22} className="shrink-0 text-gray-500" />
                    <span className="min-w-0 text-sm">
                      {item.label}
                      {item.id === "wallet" && (
                        <small className="block text-gray-500">
                          Balance:{" "}
                          {walletLoading
                            ? "Checking..."
                            : walletBalance == null
                              ? "Unavailable"
                              : formatMoney(walletBalance)}
                        </small>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>

              {message && (
                <p role="status" className="mt-2 text-xs text-gray-500">
                  {message}
                </p>
              )}
              <label className="mt-6 block text-sm">
                Additional notes (optional)
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-2 min-h-20 min-w-0 w-full max-w-full resize-y rounded-lg border border-gray-200 bg-gray-50 p-3"
                  placeholder="Please arrive 5 minutes early. Call upon arrival."
                />
              </label>
              <div className="mt-5 grid min-w-0">
                <Button
                  disabled={!remaining || paymentLoading || (method === "wallet" && walletLoading)}
                  className="min-w-0 w-full px-3 text-sm sm:px-6 sm:text-lg"
                  onClick={handlePayment}
                >
                  {paymentLoading
                    ? "Processing..."
                    : `Confirm & Pay ${formatMoney(total)}`}
                </Button>
              </div>
              {!remaining && (
                <button
                  onClick={openPayment}
                  className="mt-3 w-full text-sm text-[#005823] underline"
                >
                  Restart payment
                </button>
              )}
            </section>
          </div>
          <p className="mt-7 text-right text-xs italic text-gray-400">
            Provider will only proceed with your booking once payment is
            confirmed.
          </p>
        </>
      )}
    </Modal>
  );
}
