import DashboardLayout from "../../../components/layouts/DashboardLayout";
import ProviderCard from "../../../components/dashboard/ProviderCard";
import CategoryCarousel from "../../../components/dashboard/CategoryCarousel";
import Button from "../../../components/dashboard/Button";
import ServicesCard from "../../../components/dashboard/ServicesCard";
import {
  ArrowRight,
  BriefcaseBusiness,
  Car,
  CarFront,
  Camera,
  Flower2,
  GraduationCap,
  Grid2X2,
  Hammer,
  House,
  Shirt,
  Search,
  Sparkles,
  Utensils,
  Video,
  WashingMachine,
  X,
  ShieldCheck,
  Star,
  MapPin,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../../stores/auth.store";
// import { getAllProviders } from "../../../api/provider";
import { useEffect, useMemo, useState } from "react";
import { getAuthenticatedProfile, mergeProfilePreservingActiveRole } from "../../../api/auth";
import { getNearbyProviders } from "../../../api/provider";
import { getNearbyProducts } from "../../../api/products";
import {
  getCategoryDestination,
  useExploreCategories,
} from "../../../other-services/dashboard/data/exploreCategories";
import new1 from "/new1.png";
import new2 from "/new2.png";
import new3 from "/new3.png";
import new4 from "/new4.png";
import new5 from "/new5.png";
import new6 from "/new6.png";
import new7 from "/new7.png";
import new8 from "/new8.png";
import new9 from "/new9.png";
import new10 from "/new16.png";
import new11 from "/new11.png";
import new12 from "/new12.png";
import new13 from "/new13.png";
import new14 from "/new14.png";
import new15 from "/new15.png";
import DashboardTour from "../../../components/tour/DashboardTour";
import NotificationTest from "../../../services/testNotify";
import AccountSetupCarousel from "../../../components/provider-dashboard/AccountSetupCarousel";
import BuyerIdentityPrompt from "../../../components/identity/BuyerIdentityPrompt";
import { isBuyerIdentityComplete } from "../../../utils/buyerKycStatus";

// Every service from /categories, each linking to its category page.
// The category page then asks the backend which providers actually offer it.
const buildSearchableTasks = (exploreCategories) =>
  Array.from(
    new Map(
      exploreCategories
        .flatMap((category) =>
          (category.id === "transport"
            ? category.tasks
            : category.serviceNames
          ).map((task) => ({ category, task })),
        )
        .map(({ category, task }) => {
          const destination = getCategoryDestination(category, task);
          return [
            destination,
            { label: task, category: category.title, destination },
          ];
        }),
    ).values(),
  );

const COLLAPSED_SUGGESTION_COUNT = 4;
const CATEGORY_ICONS = {
  transport: Car,
  beauty: Flower2,
  automotive: CarFront,
  fashion: Shirt,
  fashon: Shirt,
  "home-repair": Hammer,
  laundry: WashingMachine,
  photography: Camera,
  videography: Video,
  catering: Utensils,
  cleaning: Sparkles,
  domestic: House,
  education: GraduationCap,
};

const getCategoryIcon = (category) =>
  CATEGORY_ICONS[category.id] || BriefcaseBusiness;

const getNearbyProviderPrice = (provider, firstJob, firstService) => {
  const sources = [firstJob, firstService];

  for (const source of sources) {
    if (!source) continue;

    const pricingModel = source.pricingModel;
    if (pricingModel && typeof pricingModel === "object") {
      const prices = [
        pricingModel.walk_in,
        pricingModel.customer_address,
        pricingModel.provider_address,
      ]
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value > 0);

      if (prices.length) {
        return `₦${Math.min(...prices).toLocaleString()}`;
      }
    }

    const price = Number(source.fixedPrice ?? source.price);
    if (Number.isFinite(price) && price > 0) {
      return `₦${price.toLocaleString()}`;
    }
  }

  const providerPrice = Number(
    provider.price ?? provider.startingPrice ?? provider.minimumPrice,
  );
  return Number.isFinite(providerPrice) && providerPrice > 0
    ? `₦${providerPrice.toLocaleString()}`
    : "Price unavailable";
};

export default function DashboardHome() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const hydrated = useAuthStore((state) => state.hydrated);
  // const { providers, setProviders } = useProviderStore();
  const [activeCategory, setActiveCategory] = useState(null);
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [nearbySlide, setNearbySlide] = useState(0);
  const [nearbyItemsPerView, setNearbyItemsPerView] = useState(2);
  const [nearbyPaused, setNearbyPaused] = useState(false);
  const [nearbyItems, setNearbyItems] = useState([]);
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  useEffect(() => {
    const updateItemsPerView = () =>
      setNearbyItemsPerView(window.innerWidth >= 768 ? 2 : 1);

    updateItemsPerView();
    window.addEventListener("resize", updateItemsPerView);
    return () => window.removeEventListener("resize", updateItemsPerView);
  }, []);

  useEffect(() => {
    if (!hydrated || !useAuthStore.getState().token) return;
    let active = true;
    getAuthenticatedProfile()
      .then((freshProfile) => {
        if (!active || freshProfile.role !== "buyer") return;
        useAuthStore.getState().updateUser((currentUser) =>
          mergeProfilePreservingActiveRole(currentUser, freshProfile, "buyer"),
        );
      })
      .catch((error) => console.warn("Could not refresh buyer profile:", error));
    return () => { active = false; };
  }, [hydrated]);
  const { exploreCategories } = useExploreCategories();
  const searchableTasks = useMemo(
    () => buildSearchableTasks(exploreCategories),
    [exploreCategories],
  );
  const findCategory = (id) =>
    exploreCategories.find((category) => category.id === id);

  const query = searchTerm.trim().toLowerCase();
  const matchingTasks = query
    ? searchableTasks.filter(({ label, category }) =>
        [label, category].some((value) => value.toLowerCase().includes(query)),
      )
    : [];

  const providerSearchPath = `/dashboard/search?q=${encodeURIComponent(searchTerm.trim())}`;

  const submitSearch = () => {
    if (query) navigate(providerSearchPath);
  };

  const profile = user?.data || user?.user?.data || user?.user || user || {};
  const identityComplete = isBuyerIdentityComplete(user);
  const needsFaceCapture = profile.ninVerified === true && !identityComplete;
  const setupCards = [
    ...(!identityComplete
      ? [
          {
            title: "Verify your identity",
            subtitle:
              "Add your NIN and a face photo so customers know they can trust you.",
            action: "Verify now",
            icon: ShieldCheck,
            onClick: () => setShowIdentityModal(true),
          },
        ]
      : []),
  ];

  if (!hydrated) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mx-auto mb-4"></div>
            <div className="h-4 w-96 bg-gray-200 rounded animate-pulse mx-auto"></div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const categories = [
    {
      title: "Package Delivery",
      description: "Your items delivered quickly and safely",
      image: new1,
      comingSoon: false,
    },
    {
      title: "Book a Ride",
      description: "Reliable rides, ready whenever you are.",
      image: new2,
      // bgColor: "#BF4A0B4D",
      comingSoon: false,
    },
    {
      title: "Welding",
      description: "Reliable welding for repairs and fabrication",
      image: new3,
      // bgColor: "#72280080",
      destination: getCategoryDestination(
        findCategory("home-repair"),
        "Welder",
      ),
    },
    {
      title: "Household Support",
      description: "Quick, dependable household assistance anytime.",
      image: new4,
      // bgColor: "#0054AE80",
      destination: getCategoryDestination(findCategory("domestic")),
    },
    {
      title: "Towing & Roadside",
      description: "Fast help for breakdowns and emergencies",
      image: new5,
      // bgColor: "#B100004D",
      destination: getCategoryDestination(findCategory("automotive"), "Towing"),
    },
    {
      title: "Legal & Financial",
      description: "Expert guidance for legal and financial needs",
      image: new6,
      // bgColor: "#4800D94D",
      comingSoon: true,
    },
    {
      title: "Plumbing",
      description: "Fast help for breakdowns and emergencies",
      image: new7,
      // bgColor: "#BF4A0B4D",
      destination: getCategoryDestination(
        findCategory("home-repair"),
        "Plumber",
      ),
    },
    {
      title: "Digital Design",
      description: "Modern designs for web, brand, and media.",
      image: new8,
      bgColor: "#A30B4B4D",
      comingSoon: true,
    },

    {
      title: "Carpentry",
      description: "Expert woodwork tailored to your space and style.",
      image: new9,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("home-repair"),
        "Carpenter",
      ),
    },

    {
      title: "Barbing",
      description: "Fresh cuts and clean fades to keep you looking sharp.",
      image: new10,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(findCategory("beauty"), "Barbing"),
    },

    {
      title: "Hair Dresser",
      description: "Beautiful styles and expert hair care.",
      image: new11,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("beauty"),
        "Hair Dresser",
      ),
    },

    {
      title: "Fashion Designer",
      description: "Custom designs and outfits tailored to your taste.",
      image: new12,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("fashion"),
        "Fashion Designer",
      ),
    },

    {
      title: "Makeup Artist",
      description: "Flawless looks for every occasion.",
      image: new13,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("beauty"),
        "Makeup Artist",
      ),
    },

    {
      title: "Home Cleaning",
      description: "Keep your space fresh, clean and tidy.",
      image: new14,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("cleaning"),
        "Home Cleaning",
      ),
    },

    {
      title: "Wash & Iron",
      description: "Fresh, clean and neatly pressed clothes.",
      image: new15,
      // bgColor: "#A30B4B4D",
      destination: getCategoryDestination(
        findCategory("laundry"),
        "Wash, Iron & Fold",
      ),
    },
  ];

  const categoryServiceMap = {
    "Package Delivery": "package delivery",
    "Book a Ride": "book a ride",
  };

  useEffect(() => {
    let active = true;
    const fallbackItems = [
      {
        id: "nearby-provider-fallback",
        type: "provider",
        name: "Adebayo Johnson",
        service: "Barbing Services",
        price: "₦5,000",
        location: "Garki 2, Abuja",
        rating: "4.5",
        reviews: 112,
        online: true,
        image: "/home/adebayo.png",
        providerId: null,
        profileDestination: "/dashboard/categories/beauty-personal-care",
        destination: "/dashboard/categories/beauty-personal-care",
      },
      {
        id: "nearby-provider-funke-fallback",
        type: "provider",
        name: "Funke Adetola",
        service: "Makeup Services",
        price: "₦12,000",
        location: "Lekki, Lagos",
        rating: "4.7",
        reviews: 98,
        online: true,
        image: "/home/funke.png",
        providerId: null,
        profileDestination: "/dashboard/categories/beauty-personal-care",
        destination: "/dashboard/categories/beauty-personal-care",
      },
      {
        id: "nearby-product-tools-fallback",
        type: "product",
        name: "Professional Tool Set",
        service: "Hand Tools",
        price: "₦17,000",
        location: "Wuse 2, Abuja",
        rating: "4.8",
        reviews: 86,
        online: true,
        image: "/hand-tools.png",
        providerId: null,
        profileDestination: "/dashboard/categories/beauty-personal-care",
        destination: "/dashboard/categories/beauty-personal-care",
      },
      {
        id: "nearby-product-hair-fallback",
        type: "product",
        name: "Premium Hair Kit",
        service: "Beauty Products",
        price: "₦9,500",
        location: "Ikeja, Lagos",
        rating: "4.6",
        reviews: 74,
        online: true,
        image: "/beauty/hair-featured.png",
        providerId: null,
        profileDestination: "/dashboard/categories/beauty-personal-care",
        destination: "/dashboard/categories/beauty-personal-care",
      },
    ];

    const requestNearbyItems = () => {
      if (!navigator.geolocation) {
        if (active) setNearbyItems(fallbackItems);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          try {
            const [providerResponse, productResponse] = await Promise.all([
              getNearbyProviders(coordinates, { page: 1, limit: 20 }),
              getNearbyProducts(coordinates, { page: 1, limit: 20 }),
            ]);
            if (!active) return;

            const providers =
              Array.isArray(providerResponse?.data)
                ? providerResponse.data
                : Array.isArray(providerResponse?.data?.data)
                  ? providerResponse.data.data
                  : [];
            const products =
              Array.isArray(productResponse?.data)
                ? productResponse.data
                : Array.isArray(productResponse?.data?.data)
                  ? productResponse.data.data
                  : [];

            const providerCards = providers
              .filter((provider) => provider?.id)
              .slice(0, 2)
              .map((provider) => {
                const firstJob = Array.isArray(provider.jobs)
                  ? provider.jobs[0]
                  : null;
                const firstService = Array.isArray(provider.services)
                  ? provider.services[0]
                  : null;
                const rating = provider.rating?.average ?? provider.rating;
                const reviews =
                  provider.rating?.count ??
                  (Array.isArray(provider.rating?.reviews)
                    ? provider.rating.reviews.length
                    : 0);
                const providerId = provider.id;
                const profileDestination =
                  `/dashboard/beauty/${providerId}`;

                return {
                  id: `provider-${providerId}`,
                  type: "provider",
                  name:
                    provider.fullName ||
                    provider.BusinessName ||
                    "Beauty Provider",
                  service:
                    firstJob?.service ||
                    firstJob?.title ||
                    firstService?.name ||
                    provider.businessCategory ||
                    "Beauty & Personal Care",
                  price: getNearbyProviderPrice(
                    provider,
                    firstJob,
                    firstService,
                  ),
                  location:
                    provider.distanceKm != null &&
                    Number.isFinite(Number(provider.distanceKm))
                      ? `${Number(provider.distanceKm).toFixed(1)} km away`
                      : "Nearby",
                  rating: rating == null ? "New" : String(rating),
                  reviews,
                  online: provider.online === true,
                  image: provider.profilePicture || "/avatar.png",
                  providerId,
                  profileDestination,
                  destination: profileDestination,
                };
              });

            const productCards = products
              .filter((product) => product?.id)
              .slice(0, 2)
              .map((product) => {
                const sellerId = product.seller?.id;
                const profileDestination = sellerId
                  ? `/dashboard/beauty/${sellerId}`
                  : "/dashboard/categories/beauty-personal-care";

                return {
                  id: `product-${product.id}`,
                  type: "product",
                  name: product.name || "Product",
                  service: product.description || "Beauty Product",
                  price:
                    product.price != null
                      ? `₦${Number(product.price).toLocaleString()}`
                      : "Price unavailable",
                  location:
                    product.distanceKm != null &&
                    Number.isFinite(Number(product.distanceKm))
                      ? `${Number(product.distanceKm).toFixed(1)} km away`
                      : "Nearby",
                  rating: "New",
                  reviews: 0,
                  online: false,
                  image: product.productImage || "/avatar.png",
                  providerId: sellerId || null,
                  profileDestination,
                  destination: sellerId
                    ? `${profileDestination}?tab=products#provider-products`
                    : profileDestination,
                };
              });

            const completeItems = [
              ...providerCards,
              ...productCards,
            ].slice(0, 4);
            setNearbyItems(
              completeItems.length ? completeItems : fallbackItems,
            );
          } catch (error) {
            console.warn("Could not load nearby providers or products:", error);
            if (active) setNearbyItems(fallbackItems);
          }
        },
        (error) => {
          console.warn("Could not get browser location:", error);
          if (active) setNearbyItems(fallbackItems);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000,
        },
      );
    };

    requestNearbyItems();

    return () => {
      active = false;
    };
  }, []);

  const nearbyMaxSlide = Math.max(
    0,
    nearbyItems.length - nearbyItemsPerView,
  );

  useEffect(() => {
    setNearbySlide((current) => Math.min(current, nearbyMaxSlide));
  }, [nearbyMaxSlide]);

  useEffect(() => {
    if (nearbyPaused || nearbyMaxSlide === 0) return undefined;

    const intervalId = window.setInterval(() => {
      setNearbySlide((current) =>
        current >= nearbyMaxSlide ? 0 : current + 1,
      );
    }, 4500);

    return () => window.clearInterval(intervalId);
  }, [nearbyPaused, nearbyMaxSlide]);

  const handleCategoryClick = (category) => {
    if (category.comingSoon) return;
    if (category.destination) {
      navigate(category.destination);
      return;
    }
    const serviceValue = categoryServiceMap[category.title];
    if (serviceValue) {
      navigate(`/bookings?service=${encodeURIComponent(serviceValue)}`);
    } else {
      navigate("/bookings");
    }
  };

  // useEffect(() => {
  //   const loadProviders = async () => {
  //     const data = await getAllProviders(token);
  //     console.log("Setting providers:", data.data);
  //     setProviders(data.data);
  //   };

  //   loadProviders();
  // }, []);

  return (
    <DashboardLayout
      searchValue={searchTerm}
      onSearchChange={(value) => {
        setSearchTerm(value);
        setShowAllSuggestions(false);
      }}
      onSearchSubmit={submitSearch}
      searchPlaceholder="Search for anything"
    >
      <DashboardTour />
      <div className="mb-5 mt-2 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="mb-4 text-lg font-semibold">
            Welcome Back, {user?.data?.fullName?.split(" ")[0]} 👋
          </h2>
          <h3 className="text-[20px] font-semibold">What do you need today?</h3>
        </div>
        <div className="w-full lg:max-w-xl">
          <AccountSetupCarousel cards={setupCards} />
        </div>
      </div>
      {showIdentityModal && (
        <BuyerIdentityPrompt
          onCancel={() => setShowIdentityModal(false)}
          onComplete={() => setShowIdentityModal(false)}
        />
      )}

      {searchTerm.trim() && (
        <section
          aria-label="Service search results"
          className="mb-6 mt-4 max-w-2xl"
        >
          <h3 className="mb-2 text-sm font-semibold text-[#231F20]">
            Services
          </h3>
          {matchingTasks.length ? (
            <ul className="divide-y divide-gray-200 border-y border-gray-200">
              {(showAllSuggestions
                ? matchingTasks
                : matchingTasks.slice(0, COLLAPSED_SUGGESTION_COUNT)
              ).map((task) => (
                <li key={task.destination}>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/dashboard/search?q=${encodeURIComponent(task.label)}`,
                      )
                    }
                    className="flex w-full items-center justify-between gap-4 py-3 text-left hover:text-[#005823] focus-visible:outline-2 focus-visible:outline-[#005823]"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {task.label}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {task.category}
                      </span>
                    </span>
                    <ArrowRight
                      size={17}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-sm text-gray-500">
              No matching service found.
            </p>
          )}
          {matchingTasks.length > COLLAPSED_SUGGESTION_COUNT && (
            <button
              type="button"
              onClick={() => setShowAllSuggestions((value) => !value)}
              aria-expanded={showAllSuggestions}
              className="mt-2 text-sm font-semibold text-[#005823] hover:underline focus-visible:outline-2 focus-visible:outline-[#005823]"
            >
              {showAllSuggestions
                ? "View less"
                : `View more (${matchingTasks.length - COLLAPSED_SUGGESTION_COUNT})`}
            </button>
          )}
          <button
            type="button"
            onClick={submitSearch}
            className="mt-4 flex w-full items-center gap-3 rounded-md border border-gray-200 bg-white px-3 py-3 text-left text-sm hover:border-[#005823] hover:text-[#005823] focus-visible:outline-2 focus-visible:outline-[#005823]"
          >
            <Search
              size={17}
              className="shrink-0 text-[#005823]"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate">
              Search providers, businesses or products for “{searchTerm.trim()}”
            </span>
            <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* <section
        aria-label="Ride booking promotion"
        className="mb-7 mt-2 overflow-hidden rounded-2xl border border-[#7BCB8C] bg-[#E7F6EC] px-4 py-5 shadow-sm sm:px-6 md:px-8"
      >
        <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(220px,34%)]">
          <div className="max-w-2xl">
            <h3 className="text-xl font-bold leading-tight text-[#231F20] md:text-2xl">
              Get up to ₦500 off your rides in the month of June!
            </h3>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#231F20BF] md:text-base">
              New users enjoy ₦500 discount on their ride
              bookings. Book now and save instantly.
            </p>
            <button
              type="button"
              onClick={handleRidePromoClick}
              className="mt-5 inline-flex items-center justify-center gap-3 rounded-lg bg-[#2F7D4B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#25683E] focus:outline-none focus:ring-2 focus:ring-[#2F7D4B]/30 focus:ring-offset-2 md:px-6"
            >
              Book Now
              <ArrowRight size={18} strokeWidth={2} />
            </button>
          </div>

          <div className="flex justify-center sm:justify-end">
            <img
              src="/car.svg"
              alt="SabiGuy ride service car"
              className="w-full max-w-[230px] object-contain sm:max-w-[270px] lg:max-w-[330px]"
              loading="lazy"
            />
          </div>
        </div>
      </section> */}

      <div id="service-cards">
        <CategoryCarousel
          categories={categories}
          onCategoryClick={handleCategoryClick}
          showTitle={false}
        />
      </div>
      {/* <div>
        <NotificationTest />
      </div> */}
      <div className="mb-6 mt-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-2">
          <h3 className="text-[20px] font-semibold mb-4">Categories</h3>
        </div>
        <div id="explore-categories">
          <div className="grid grid-cols-4 gap-x-3 gap-y-7 sm:grid-cols-4 lg:grid-cols-4">
            {exploreCategories.slice(0, 7).map((category) => {
              const Icon = getCategoryIcon(category);
              return (
                <ServicesCard
                  key={category.id}
                  icon={Icon}
                  title={category.title}
                  onClick={() => setActiveCategory(category)}
                />
              );
            })}
            {
              <button
                type="button"
                onClick={() => navigate("/dashboard/categories")}
                aria-label="View all categories"
                className="group flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F1F4F2] text-[#16804A] transition-colors group-hover:bg-[#E4F2E9] sm:h-24 sm:w-24">
                  <Grid2X2 size={40} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold leading-snug text-[#231F20] sm:text-base">
                  More
                </span>
              </button>
            }
          </div>
        </div>

        <section
          aria-label="Providers and products nearby"
          className="mb-6 mt-8"
          onMouseEnter={() => setNearbyPaused(true)}
          onMouseLeave={() => setNearbyPaused(false)}
          onFocus={() => setNearbyPaused(true)}
          onBlur={() => setNearbyPaused(false)}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[20px] font-semibold">
              Providers and Products Nearby
            </h3>
            <div className="flex gap-1.5" aria-label="Carousel position">
              {Array.from({ length: nearbyMaxSlide + 1 }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Show nearby slide ${index + 1}`}
                  onClick={() => setNearbySlide(index)}
                  className={`h-2 rounded-full transition-all ${
                    nearbySlide === index
                      ? "w-5 bg-[#005823]"
                      : "w-2 bg-gray-300"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="overflow-hidden">
            <div
              className="-mx-2 flex transition-transform duration-500 ease-in-out"
              style={{
                transform: `translateX(-${nearbySlide * (100 / nearbyItemsPerView)}%)`,
              }}
            >
              {nearbyItems.map((item) => (
                <article
                  key={item.id}
                  className="w-full flex-shrink-0 px-2 md:w-1/2"
                >
                  <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                    <div className="h-44 overflow-hidden bg-gray-100 sm:h-52">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#005823]">
                            {item.type === "provider" ? "Provider" : "Product"}
                          </p>
                          <div className="flex items-center gap-2">
                            <h4 className="truncate text-sm font-semibold text-[#231F20]">
                              {item.name}
                            </h4>
                            {item.type === "provider" && (
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium ${
                                  item.online
                                    ? "bg-green-100 text-green-700"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    item.online ? "bg-green-600" : "bg-gray-400"
                                  }`}
                                />
                                {item.online ? "Available" : "Unavailable"}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            {item.service}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[10px] text-gray-500">Starting</p>
                          <p className="text-sm font-bold text-[#231F20]">
                            {item.price}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div className="min-w-0 space-y-1 text-xs text-gray-600">
                          <div className="flex items-center gap-1">
                            <Star
                              size={13}
                              className="fill-yellow-400 text-yellow-400"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-gray-700">
                              {item.rating}
                            </span>
                            <span className="text-gray-400">
                              ({item.reviews} reviews)
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin
                              size={13}
                              className="shrink-0 text-gray-400"
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.location}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(item.destination, {
                              state:
                                item.type === "provider"
                                  ? { nearbyProviderOnline: item.online }
                                  : undefined,
                            })
                          }
                          className="shrink-0 rounded-lg bg-[#005823] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#004019]"
                        >
                          {item.type === "provider"
                            ? "View Profile"
                            : "View Product"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {activeCategory && (
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setActiveCategory(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="featured-services-title"
              className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">Featured services</p>
                  <h3
                    id="featured-services-title"
                    className="mt-1 text-xl font-semibold text-[#231F20]"
                  >
                    {activeCategory.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  aria-label="Close featured services"
                  className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-[#005823]"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                {(activeCategory.tasks?.length
                  ? activeCategory.tasks
                  : activeCategory.serviceNames?.length
                    ? activeCategory.serviceNames
                    : [activeCategory.title]
                ).map((service) => (
                  <button
                    key={service}
                    type="button"
                    onClick={() => {
                      setActiveCategory(null);
                      navigate(
                        `/dashboard/search?q=${encodeURIComponent(service)}`,
                      );
                    }}
                    className="flex w-full items-center justify-between gap-4 py-3 text-left text-sm font-medium text-[#231F20] hover:text-[#005823] focus-visible:outline-2 focus-visible:outline-[#005823]"
                  >
                    {service}
                    <ArrowRight
                      size={17}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
      {/* <div>
        <h3 className="text-xl font-semibold mb-4">Featured Providers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers?.map((pro, idx) => (
            <ProviderCard key={idx} {...pro} />
          ))}
        </div>
      </div> */}
    </DashboardLayout>
  );
}
