import "./App.css";
import "./index.css";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import { useServiceWorker } from "./hooks/useServiceWorker";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import NotificationSoundService from "./services/notificationSoundService";
import { listenForMessages } from "./services/fcmService";
import { initAnalytics, trackPageView } from "./services/analytics";
import Loader from "./components/Loader";
import { Analytics } from "@vercel/analytics/react";
import BusinessForm from "./businessess/signup/BusinessForm";
import VehiclesPage from "./businessess/business-transport/dashboard/pages/VehiclesPage";
import GroupsManagement from "./businessess/business-transport/dashboard/pages/GroupsPage";
import PoliciesPage from "./businessess/business-transport/dashboard/pages/PoliciesPage";
import NotFound from "./pages/Not-found/NotFound";
import ProviderNotFound from "./pages/Not-found/ProviderNotFound";
import UserNotFound from "./pages/Not-found/UserNotFound";
import ServiceOverview from "./other-services/dashboard-provider/pages/ServiceOverview";
import ServiceProfilePage from "./other-services/dashboard-provider/pages/ServiceSettings";
import ServiceContactPage from "./other-services/dashboard-provider/pages/ServiceHelp";
import ServiceActivityPage from "./other-services/dashboard-provider/pages/ServiceActivity";
import ServiceChatPage from "./other-services/dashboard-provider/pages/ServiceChatPage";

// Lazy-loaded components
const Welcome = lazy(() => import("./pages/signup/welcome"));
const Congrats = lazy(() => import("./pages/signup/ServiceProvider/congrats"));
const ForgotPassword = lazy(
  () => import("./pages/Forgot-Password/ForgotPassword"),
);
const OtpInput = lazy(() => import("./pages/Forgot-Password/OtpInput"));
const ResetPassword = lazy(
  () => import("./pages/Forgot-Password/ResetPassword"),
);
const Success = lazy(() => import("./pages/Forgot-Password/success"));
const FleetDrivers = lazy(
  () => import("./businessess/business-transport/dashboard/pages/Drivers"),
);
const SignupPage = lazy(() => import("./pages/signup/ServiceUser"));
const SignupForm = lazy(() => import("./pages/signup/ServiceProvider"));
const Login = lazy(() => import("./pages/login/Login"));
const DashboardHome = lazy(() => import("./pages/Dashboard/sections/Homepage"));
const Bookings = lazy(
  () => import("./pages/Dashboard/sections/Bookings/Bookings"),
);
const ProductOrderHistoryPage = lazy(
  () => import("./pages/Dashboard/sections/ProductOrderHistoryPage"),
);
const ProductOrderDetailsPage = lazy(
  () => import("./pages/Dashboard/sections/ProductOrderDetailsPage"),
);
const SavedProfile = lazy(
  () => import("./pages/Dashboard/sections/SavedProfile"),
);
const ChatPage = lazy(() => import("./pages/Dashboard/sections/Chat"));
const ActivityPage = lazy(() => import("./pages/Dashboard/sections/Activity"));
const ProfilePage = lazy(() => import("./pages/Dashboard/sections/Settings"));
const ContactPage = lazy(() => import("./pages/Dashboard/sections/Help"));
const Categories = lazy(() => import("./pages/Dashboard/sections/Categories"));
const ServiceProvidersPage = lazy(
  () => import("./other-services/dashboard/pages/ServiceProvidersPage"),
);
const ServiceProviderProfilePage = lazy(
  () => import("./other-services/dashboard/pages/ServiceProviderProfilePage"),
);
const AmbulanceServices = lazy(
  () => import("./other-services/dashboard/services/pages/AmbulanceServices"),
);
const ProviderDetails = lazy(
  () => import("./pages/Dashboard/sections/ProviderDetails"),
);
const ProviderDashboard = lazy(
  () => import("./pages/ProviderDashboard/sections/Homepage"),
);
const HireAlerts = lazy(
  () => import("./pages/ProviderDashboard/sections/HireAlerts/HireAlerts"),
);
const StartNavigation = lazy(
  () => import("./pages/ProviderDashboard/sections/HireAlerts/StartNavigation"),
);
const ServiceServiceJourney = lazy(
  () => import("./other-services/dashboard-provider/pages/ServiceServiceJourney"),
);
const TrackDelivery = lazy(
  () => import("./pages/ProviderDashboard/sections/HireAlerts/TrackDelivery"),
);
const ProviderProfilePage = lazy(
  () => import("./pages/ProviderDashboard/sections/Settings"),
);
const Notifications = lazy(
  () => import("./pages/ProviderDashboard/sections/Notification"),
);
const SearchingLoader = lazy(() => import("./components/dashboard/Searching"));
const AvailableProviders = lazy(
  () => import("./pages/Dashboard/sections/Bookings/AvailableProviders"),
);
const BookingSummary = lazy(
  () => import("./pages/Dashboard/sections/Bookings/BookingSummary"),
);
const PickupLocation = lazy(
  () => import("./pages/Dashboard/sections/Bookings/PickupLocation"),
);
const ProviderHelp = lazy(
  () => import("./pages/ProviderDashboard/sections/ProviderHelp"),
);
const ProviderActivity = lazy(
  () => import("./pages/ProviderDashboard/sections/ProviderActivity"),
);
const ProviderChat = lazy(
  () => import("./pages/ProviderDashboard/sections/ProviderChat"),
);
const WalletCallback = lazy(() => import("./pages/WalletCallback"));
const VehicleType = lazy(
  () => import("./pages/Dashboard/sections/Bookings/VehicleType"),
);
const AvailableRiders = lazy(
  () => import("./pages/Dashboard/sections/Bookings/AvailableRiders"),
);
const BookingSummary2 = lazy(
  () => import("./pages/Dashboard/sections/Bookings/BookingSummary2"),
);
const TrackRider = lazy(
  () => import("./pages/Dashboard/sections/Bookings/TrackRider"),
);
const LandingPage = lazy(() => import("./pages/LandingPage"));
const PolicyPage = lazy(() => import("./pages/Policies/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("./pages/Policies/TermsOfUse"));
const PaymentPolicy = lazy(() => import("./pages/Policies/Payment&Refunds"));
const SafetyPolicy = lazy(() => import("./pages/Policies/Safety&Trust"));
const RideServicesPolicy = lazy(() => import("./pages/Policies/RideServices"));
const DispatchPolicy = lazy(() => import("./pages/Policies/Dispatch&Delivery"));
const WebsiteDisclaimer = lazy(
  () => import("./pages/Policies/WebsiteDisclaimer"),
);
const CookiePolicy = lazy(() => import("./pages/Policies/Cookie"));
const CommunityGuidelines = lazy(
  () => import("./pages/Policies/CommunityGuidelines"),
);
const ProtectedRoute = lazy(() => import("./components/routes/ProtectedRoute"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const NotVerified = lazy(
  () => import("./pages/signup/ServiceProvider/kyc-not-verified"),
);
const NotificationTest = lazy(() => import("./services/testNotify"));
const BuyerNinUpload = lazy(() => import("./pages/kyc/BuyerNinUpload"));
const BuyerKycPending = lazy(() => import("./pages/kyc/BuyerKycPending"));
const FleetOverview = lazy(
  () => import("./businessess/business-transport/dashboard/pages/FleetOverview"),
);
const BusinessSession = lazy(
  () => import("./businessess/other-business-services/dashboard/session/BusinessSession"),
);
const BusinessOverview = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/BusinessOverview"),
);
const BusinessComingSoon = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/ComingSoonPage"),
);
const BusinessLiveMap = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/LiveMapPage"),
);
const BusinessBookings = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/BookingsPage"),
);
const BusinessEarnings = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/Earnings & Payouts"),
);
const BusinessPerformance = lazy(
  () => import("./businessess/other-business-services/dashboard/pages/Performance &Rating"),
);
const Earnings = lazy(
  () => import("./businessess/business-transport/dashboard/pages/Earnings"),
);
const FleetComingSoon = lazy(
  () => import("./businessess/business-transport/dashboard/pages/ComingSoonPage"),
);
const FleetPerformance = lazy(
  () => import("./businessess/business-transport/dashboard/pages/Performance"),
);
const FleetDocuments = lazy(
  () => import("./businessess/business-transport/dashboard/pages/Documents"),
);
const FleetSettings = lazy(
  () => import("./businessess/business-transport/dashboard/pages/Settings"),
);

const BusinessStaffPage = lazy(
  () =>
    import("./businessess/other-business-services/dashboard/pages/BusinessStaffPage"),
);
const ProductManagementPage = lazy(
  () => import("./pages/ProviderDashboard/sections/ProductManagementPage"),
);
const ProductOrdersPage = lazy(
  () => import("./pages/ProviderDashboard/sections/ProductOrdersPage"),
);
const BusinessSettingsPage = lazy(
  () =>
    import("./businessess/other-business-services/dashboard/pages/BusinessSettingsPage"),
);

const AddYourVehicle = lazy(
  () => import("./businessess/business-transport/components/AddVehicle"),
);

// Fixes double-slash URLs like //wallet/funding/callback from Paystack redirects
function URLNormalizer() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname.includes("//")) {
      const normalized = location.pathname.replace(/\/+/g, "/");
      navigate(normalized + location.search, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  return null;
}

function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView(`${location.pathname}${location.search}`);
  }, [location.pathname, location.search]);

  return null;
}

function ScrollToTopOnRouteChange() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // If there's a hash and an element exists, let the existing handlers handle it.
    if (hash) {
      const id = hash.replace("#", "");
      const el = document.getElementById(id);
      if (el) {
        // scroll to the element smoothly
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    // Otherwise, scroll to top immediately on route change
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname, hash]);

  return null;
}

function App() {
  useServiceWorker();

  // Setup persistent notification listener with beautiful toast
  useEffect(() => {
    // console.log("🔔 Setting up persistent message listener in App...");

    listenForMessages((payload) => {
      // Display beautiful bold notification toast
      const title = payload?.notification?.title || "New Notification";
      const body = payload?.notification?.body || "";

      toast.info(
        <div className="font-bold text-base">
          <div className="font-extrabold text-lg mb-2">{title}</div>
          <div className="font-semibold text-sm text-gray-700">{body}</div>
        </div>,
        {
          position: "top-right",
          autoClose: 6000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          className: "notification-toast-custom",
          bodyClassName: "notification-toast-body",
        },
      );

      // console.log("✅ Toast notification displayed:", title);
    });
  }, []);

  useEffect(() => {
    let soundInitialized = false;

    const initSound = async (event) => {
      if (soundInitialized) return;

      // console.log(
      //   `👆 User interaction detected (${event.type}), initializing sound...`,
      // );

      try {
        await NotificationSoundService.init();

        soundInitialized = true;
        // console.log("✅ Sound service ready");

        // Remove all listeners after successful init
        removeAllListeners();
      } catch (error) {
        console.error("❌ Failed to initialize sound:", error);
      }
    };

    const removeAllListeners = () => {
      document.removeEventListener("click", initSound);
      document.removeEventListener("touchstart", initSound);
      document.removeEventListener("touchend", initSound);
      document.removeEventListener("keydown", initSound);
      document.removeEventListener("scroll", initSound);
      window.removeEventListener("focus", initSound);
    };

    // Listen for MULTIPLE types of user interactions (critical for mobile)
    document.addEventListener("click", initSound);
    document.addEventListener("touchstart", initSound);
    document.addEventListener("touchend", initSound);
    document.addEventListener("keydown", initSound);
    document.addEventListener("scroll", initSound, { once: true });
    window.addEventListener("focus", initSound, { once: true });

    return removeAllListeners;
  }, []);

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={6000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        style={{
          zIndex: 99999,
        }}
        toastClassName={() =>
          "relative flex p-4 min-h-20 rounded-lg justify-between overflow-hidden cursor-pointer shadow-lg bg-white border-l-4 border-blue-500"
        }
        bodyClassName={() =>
          "text-gray-800 font-semibold flex-1 flex items-center"
        }
        progressClassName="toastProgress"
      />

      <Router>
        <ScrollToTopOnRouteChange />
        <URLNormalizer />
        <AnalyticsTracker />
        <div>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/" element={<LandingPage />} />
              <Route path="/policies" element={<PolicyPage />} />
              <Route path="/policies/privacy" element={<PolicyPage />} />
              <Route path="/policies/terms" element={<TermsOfUse />} />
              <Route path="/policies/payment" element={<PaymentPolicy />} />
              <Route path="/policies/safety" element={<SafetyPolicy />} />
              <Route
                path="/policies/ride-services"
                element={<RideServicesPolicy />}
              />
              <Route
                path="/policies/dispatch-delivery"
                element={<DispatchPolicy />}
              />
              <Route path="/policies/website" element={<WebsiteDisclaimer />} />
              <Route path="/policies/cookies" element={<CookiePolicy />} />
              <Route
                path="/policies/community"
                element={<CommunityGuidelines />}
              />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/service-provider/signup" element={<SignupForm />} />
              <Route path="/congrats" element={<Congrats />} />
              <Route
                path="/forgot-password"
                element={<ForgotPassword />}
              />
              <Route path="/otp-input" element={<OtpInput />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/success" element={<Success />} />
              <Route path="/login" element={<Login />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              <Route path="/kyc-not-verified" element={<NotVerified />} />
              <Route
                path="/business-provider/signup"
                element={<BusinessForm />}
              />

              {/* Payment callbacks — outside ProtectedRoute so they work after Paystack redirect */}
              <Route
                path="/wallet/funding/callback"
                element={<WalletCallback />}
              />
              <Route
                path="/product-orders/callback"
                element={<WalletCallback />}
              />
              <Route path="/payment/callback" element={<WalletCallback />} />

              <Route path="*" element={<NotFound />} />

              <Route
                path="/beauty-provider/dashboard"
                element={<ServiceOverview />}
              />

              <Route
                path="/beauty-provider/dashboard/bookings"
                element={<ServiceOverview />}
              />

              <Route
                path="/beauty-provider/dashboard/chat"
                element={<ServiceChatPage />}
              />

              <Route
                path="/beauty-provider/dashboard/activity"
                element={<ServiceActivityPage />}
              />

              <Route
                path="/beauty-provider/dashboard/settings"
                element={<ServiceProfilePage />}
              />

              <Route
                path="/beauty-provider/dashboard/help"
                element={<ServiceContactPage />}
              />

              <Route element={<ProtectedRoute />}>
                <Route path="/kyc/nin" element={<BuyerNinUpload />} />
                <Route path="/kyc/pending" element={<BuyerKycPending />} />
                <Route path="/dashboard" element={<DashboardHome />} />
                <Route path="/bookings" element={<Bookings />} />
                <Route path="/dashboard/orders" element={<ProductOrderHistoryPage />} />
                <Route
                  path="/dashboard/orders/:orderId"
                  element={<ProductOrderDetailsPage />}
                />
                <Route path="/dashboard/saved" element={<SavedProfile />} />
                <Route path="/dashboard/test" element={<NotificationTest />} />
                <Route path="/dashboard/chat" element={<ChatPage />} />
                <Route path="/dashboard/help" element={<ContactPage />} />
                <Route path="/dashboard/settings" element={<ProfilePage />} />
                <Route path="/dashboard/categories" element={<Categories />} />
                <Route
                  path="/dashboard/search"
                  element={<ServiceProvidersPage searchMode />}
                />
                <Route
                  path="/dashboard/categories/beauty-personal-care"
                  element={<ServiceProvidersPage />}
                />
                <Route
                  path="/dashboard/beauty/:providerId"
                  element={<ServiceProviderProfilePage />}
                />
                <Route
                  path="/dashboard/categories/:categorySlug/providers/:providerId"
                  element={<ServiceProviderProfilePage />}
                />
                <Route path="/bookings/vehicletype" element={<VehicleType />} />
                <Route
                  path="/bookings/availableriders"
                  element={<AvailableRiders />}
                />
                <Route path="/bookings/summary" element={<BookingSummary2 />} />
                <Route path="/bookings/trackrider" element={<TrackRider />} />
                <Route path="/dashboard/*" element={<UserNotFound />} />

                <Route
                  path="/dashboard/provider"
                  element={<ProviderDashboard />}
                />
                <Route
                  path="/dashboard/provider/chat"
                  element={<ProviderChat />}
                />
                <Route
                  path="/dashboard/provider/products"
                  element={<ProductManagementPage />}
                />
                <Route
                  path="/dashboard/provider/orders"
                  element={<ProductOrdersPage />}
                />
                <Route
                  path="/dashboard/provider/orders/:orderId"
                  element={<ProductOrderDetailsPage mode="provider" />}
                />
                <Route path="/dashboard/activity" element={<ActivityPage />} />

                <Route
                  path="/dashboard/provider/activity"
                  element={<ProviderActivity />}
                />
                <Route
                  path="/dashboard/provider/hire-alert"
                  element={<HireAlerts />}
                />
                <Route
                  path="/dashboard/provider/start-navigation"
                  element={<StartNavigation />}
                />
                <Route
                  path="/dashboard/provider/service/:bookingId"
                  element={<ServiceServiceJourney />}
                />
                <Route
                  path="/dashboard/provider/track-delivery"
                  element={<TrackDelivery />}
                />
                <Route path="/dashboard/settings" element={<ProfilePage />} />
                {/* Wallet/payment callbacks moved outside ProtectedRoute above */}
                <Route
                  path="/dashboard/provider/help"
                  element={<ProviderHelp />}
                />
                <Route
                  path="/dashboard/categories/:serviceSlug"
                  element={<ServiceProvidersPage />}
                />
                <Route
                  path="/dashboard/categories/emergency"
                  element={<AmbulanceServices />}
                />
                <Route
                  path="/dashboard/provider/:providerId"
                  element={<ProviderDetails />}
                />
                <Route
                  path="/dashboard/provider/track"
                  element={<PickupLocation />}
                />
                <Route
                  path="/dashboard/provider/settings"
                  element={<ProviderProfilePage />}
                />
                <Route
                  path="/dashboard/provider/notification"
                  element={<Notifications />}
                />
                <Route
                  path="/dashboard/provider/searching"
                  element={<SearchingLoader />}
                />
                <Route
                  path="/dashboard/provider/ava"
n i input thr                  element={<AvailableProviders />}
                />
                <Route
                  path="/dashboard/provider/summary"
                  element={<BookingSummary />}
                />
                <Route path="/kyc-not-verified" element={<NotVerified />} />
                <Route
                  path="/dashboard/provider/*"
                  element={<ProviderNotFound />}
                />

                {/* Other-services business dashboard (every category except transport) */}
                {/* BusinessSession keeps the socket, availability and notifications alive across pages. */}
                <Route element={<BusinessSession />}>
                  <Route
                    path="/other-business-services/dashboard"
                    element={<BusinessOverview />}
                  />
                  {/* <Route
                    path="/other-business-services/dashboard/live-map"
                    element={<BusinessLiveMap />}
                  /> */}
                  <Route
                    path="/other-business-services/dashboard/bookings"
                    element={<BusinessBookings />}
                  />
                  <Route
                    path="/other-business-services/dashboard/staff"
                    element={<BusinessStaffPage />}
                  />
                  <Route
                    path="/other-business-services/dashboard/products"
                    element={<ProductManagementPage business />}
                  />
                  <Route
                    path="/other-business-services/dashboard/orders"
                    element={<ProductOrdersPage business />}
                  />
                  <Route
                    path="/other-business-services/dashboard/orders/:orderId"
                    element={<ProductOrderDetailsPage mode="business" />}
                  />
                  <Route
                    path="/other-business-services/dashboard/settings"
                    element={<BusinessSettingsPage />}
                  />
                  <Route
                    path="/other-business-services/dashboard/earnings"
                    element={<BusinessEarnings />}
                  />
                  <Route
                    path="/other-business-services/dashboard/performance"
                    element={<BusinessPerformance />}
                  />
                  <Route
                    path="/other-business-services/dashboard/*"
                    element={<BusinessComingSoon />}
                  />
                </Route>

                {/* Business / fleet-operator dashboard */}
                <Route
                  path="/business-provider/dashboard/live-map"
                  element={<FleetComingSoon title="Live Map" />}
                />
                <Route
                  path="/business-provider/dashboard/drivers"
                  element={<FleetDrivers />}
                />

                <Route
                  path="/business-provider/dashboard/trips"
                  element={<FleetComingSoon title="Trips" />}
                />

                <Route
                  path="/business-provider/dashboard"
                  element={<FleetOverview />}
                />

                <Route
                  path="/business-provider/dashboard/vehicles"
                  element={<VehiclesPage title="Vehicles" />}
                />

                <Route
                  path="/business-provider/dashboard/groups"
                  element={<GroupsManagement title="Groups" />}
                />

                <Route
                  path="/business-provider/dashboard/policies"
                  element={<PoliciesPage title="Policies" />}
                />
                <Route
                  path="/business-provider/dashboard/earnings"
                  element={<Earnings title="Earnings & Payouts" />}
                />
                <Route
                  path="/business-provider/dashboard/performance"
                  element={<FleetComingSoon title="Performance & Ratings" />}
                />
                <Route
                  path="/business-provider/dashboard/documents"
                  element={<FleetComingSoon title="Documents" />}
                />
                <Route
                  path="/business-provider/dashboard/settings"
                  element={<FleetSettings />}
                />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </div>
      </Router>
      <Analytics />
    </>
  );
}

export default App;
