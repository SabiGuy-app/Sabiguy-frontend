import {
  Check,
  Clock3,
  House,
  MapPin,
  Pencil,
  Plus,
  Save,
  Store,
  Trash2,
} from "lucide-react";
import AddService from "../../pages/signup/ServiceProvider/AccountSetup/SkillsSection/AddService";
import { vehicleTypes } from "../../pages/signup/ServiceProvider/AccountSetup/SkillsSection/jobData";
import { useEffect, useRef, useState } from "react";
import {
  updateProviderServiceDetails,
  updateProviderWorkVisuals,
} from "../../api/provider";
import api from "../../api/axios";
import { getServiceCategories } from "../../api/categories";
import toast from "react-hot-toast";
import UploadBox from "../uploadBox";
import { useAuthStore } from "../../stores/auth.store";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const isTransportCategory = (category) =>
  /transport|logistics/i.test(
    typeof category === "string"
      ? category
      : `${category?.slug || ""} ${category?.name || category?.label || ""}`,
  );
const isTransportRole = (title) => vehicleTypes.some((role) => role.value === title);

const SERVICE_LOCATIONS = [
  {
    key: "walk_in",
    value: "Walk in Salon",
    label: "Studio, Office or Shop",
    Icon: Store,
  },
  {
    key: "provider_address",
    value: "My home address",
    label: "My Home Address",
    Icon: House,
  },
  {
    key: "customer_address",
    value: "customer_address",
    label: "Customer Address",
    Icon: MapPin,
  },
];

const toNumberOrEmpty = (value) =>
  value === "" || value === null || value === undefined ? "" : Number(value);

const normalizeService = (service) => ({
  serviceName: service?.serviceName || service?.name || "",
  description: service?.description || "",
  duration: service?.duration || "",
  fixedPrice: toNumberOrEmpty(service?.fixedPrice),
  subServices: (service?.subServices || []).map((subService) => ({
    subService: subService?.subService || subService?.name || "",
    description: subService?.description || "",
    duration: subService?.duration || "",
    pricingModel: {
      walk_in: toNumberOrEmpty(subService?.pricingModel?.walk_in),
      provider_address: toNumberOrEmpty(subService?.pricingModel?.provider_address),
      customer_address: toNumberOrEmpty(subService?.pricingModel?.customer_address),
    },
  })),
  pricingModel: {
    walk_in: toNumberOrEmpty(service?.pricingModel?.walk_in ?? service?.price),
    provider_address: toNumberOrEmpty(service?.pricingModel?.provider_address),
    customer_address: toNumberOrEmpty(service?.pricingModel?.customer_address),
  },
});

const serializeService = (service) => {
  const serializePrices = (prices) => Object.fromEntries(
    Object.entries(prices || {})
      .filter(
        ([, value]) =>
          value !== "" &&
          value !== null &&
          value !== undefined &&
          !Number.isNaN(Number(value)),
      )
      .map(([location, value]) => [location, Number(value)]),
  );
  const pricingModel = serializePrices(service?.pricingModel);

  return {
    serviceName: service?.serviceName || service?.name || "",
    ...(service?.description?.trim() ? { description: service.description.trim() } : {}),
    ...(service?.duration ? { duration: service.duration } : {}),
    ...(Object.keys(pricingModel).length > 0 ? { pricingModel } : {}),
    ...(service?.fixedPrice !== "" && service?.fixedPrice != null
      ? { fixedPrice: Number(service.fixedPrice) } : {}),
    ...(service?.subServices?.length ? {
      subServices: service.subServices.map((subService) => ({
        subService: subService.subService.trim(),
        ...(subService.description?.trim() ? { description: subService.description.trim() } : {}),
        ...(subService.duration?.trim() ? { duration: subService.duration.trim() } : {}),
        pricingModel: serializePrices(subService.pricingModel),
      })),
    } : {}),
  };
};

const formatPrice = (value) =>
  value === "" || value === null || value === undefined
    ? "Not set"
    : `₦${Number(value).toLocaleString("en-NG")}`;

export default function ProviderServiceProfileTab({
  profile,
  onProfileUpdate,
  focusSection,
}) {
  const { user, updateUser } = useAuthStore();
  const [addService, setAddService] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [isSavingService, setIsSavingService] = useState(false);

  const [vehicleInfo, setVehicleInfo] = useState({
    driverLicenseNumber: profile?.driverLicenseNumber || user?.data?.driverLicenseNumber || "",
    vehicleName: profile?.vehicleName || user?.data?.vehicleName || "",
    vehicleProductionYear: profile?.vehicleProductionYear || user?.data?.vehicleProductionYear || "",
    vehicleColor: profile?.vehicleColor || user?.data?.vehicleColor || "",
    vehicleRegNo: profile?.vehicleRegNo || user?.data?.vehicleRegNo || "",
  });
  const [isSavingVehicle, setIsSavingVehicle] = useState(false);
  const [vehicleInfoDirty, setVehicleInfoDirty] = useState(false);
  const vehicleSectionRef = useRef(null);

  useEffect(() => {
    if (vehicleInfoDirty) return;
    setVehicleInfo({
      driverLicenseNumber: user?.data?.driverLicenseNumber || "",
      vehicleName: user?.data?.vehicleName || "",
      vehicleProductionYear: user?.data?.vehicleProductionYear || "",
      vehicleColor: user?.data?.vehicleColor || "",
      vehicleRegNo: user?.data?.vehicleRegNo || "",
    });
  }, [
    user?.data?.driverLicenseNumber,
    user?.data?.vehicleName,
    user?.data?.vehicleProductionYear,
    user?.data?.vehicleColor,
    user?.data?.vehicleRegNo,
    vehicleInfoDirty,
  ]);

  // Real services from user data (populated during signup via POST /provider/job-service)
  const [services, setServices] = useState(() => {
    const userServices = user?.data?.service || [];
    return userServices.map(normalizeService);
  });
  const [yearsOfExperience, setYearsOfExperience] = useState(
    profile?.yearsOfExperience ?? user?.data?.yearsOfExperience ?? "",
  );
  const [availableDays, setAvailableDays] = useState(
    profile?.availableDays || user?.data?.availableDays || [],
  );
  const [businessHours, setBusinessHours] = useState(
    profile?.businessHours ||
      user?.data?.businessHours || { start: "", end: "" },
  );
  const [servicePlace, setServicePlace] = useState(
    profile?.servicePlace || user?.data?.servicePlace || [],
  );
  const [isSavingServiceDetails, setIsSavingServiceDetails] = useState(false);
  const [serviceDetailsDirty, setServiceDetailsDirty] = useState(false);

  // The service-details endpoint replaces the submitted service list.
  const saveServicesToBackend = async (updatedServices) => {
    setIsSavingService(true);
    try {
      const servicePayload = updatedServices.map(serializeService);
      await updateProviderServiceDetails({ service: servicePayload });

      // Update local store
      updateUser({
        data: {
          ...user.data,
          service: servicePayload,
        },
      });
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update services",
      );
      throw error;
    } finally {
      setIsSavingService(false);
    }
  };

  const handleSaveVehicleInfo = async () => {
    if (!isTransportRole(jobInfo.subCategory)) {
      toast.error("Select Car Driver or Motorbike Rider before saving your vehicle details.");
      return;
    }
    const requiredFields = jobInfo.subCategory === "car_driver"
      ? ["driverLicenseNumber", "vehicleName", "vehicleProductionYear", "vehicleRegNo"]
      : ["vehicleRegNo"];
    if (requiredFields.some((field) => !String(vehicleInfo[field]).trim())) {
      toast.error("Complete the required vehicle details before saving.");
      return;
    }

    const currentJobs = user?.data?.job || [];
    if (!isTransportCategory(currentJobs[0]?.service)) {
      toast.error("Save Transport & Logistics as your work category first.");
      return;
    }

    setIsSavingVehicle(true);
    try {
      const updatedJobs = currentJobs.map((job) =>
        isTransportCategory(job?.service)
          ? { ...job, title: jobInfo.subCategory }
          : job,
      );
      const details = Object.fromEntries(
        Object.entries(vehicleInfo).map(([key, value]) => [key, String(value).trim()]),
      );
      await api.post("/provider/job-service", {
        job: updatedJobs,
        service: user?.data?.service || [],
        ...details,
      });
      updateUser({ data: { ...user.data, ...details, job: updatedJobs } });
      setJobInfoDirty(false);
      setVehicleInfoDirty(false);
      toast.success("Driver and vehicle details saved");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to save vehicle details");
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const handleVehicleInfoChange = (event) => {
    const { name, value } = event.target;
    setVehicleInfo((current) => ({ ...current, [name]: value }));
    setVehicleInfoDirty(true);
  };

  const handleEditService = (service, index) => {
    setEditingService({ ...service, index });
    setAddService(true);
  };

  const handleDeleteService = async (index) => {
    const updatedServices = services.filter((_, i) => i !== index);
    try {
      await saveServicesToBackend(updatedServices);
      setServices(updatedServices);
      toast.success("Service removed");
    } catch {
      // Error already handled in saveServicesToBackend
    }
  };

  const handleSaveService = async (newService) => {
    const isEditing = Boolean(editingService);
    let updatedServices;
    if (isEditing) {
      updatedServices = services.map((s, i) =>
        i === editingService.index ? newService : s,
      );
    } else {
      updatedServices = [...services, newService];
    }

    try {
      await saveServicesToBackend(updatedServices);
      setServices(updatedServices);
      setEditingService(null);
      setAddService(false);
      toast.success(isEditing ? "Service updated" : "Service added");
      return true;
    } catch {
      // Error already handled
      return false;
    }
  };

  const toggleArrayValue = (setter, currentValues, value) => {
    setter(
      currentValues.includes(value)
        ? currentValues.filter((item) => item !== value)
        : [...currentValues, value],
    );
    setServiceDetailsDirty(true);
  };

  const handleSaveServiceDetails = async () => {
    setIsSavingServiceDetails(true);
    try {
      const payload = {
        service: services.map(serializeService),
        yearsOfExperience:
          yearsOfExperience === "" ? undefined : Number(yearsOfExperience),
        availableDays,
        businessHours,
        servicePlace,
      };

      await updateProviderServiceDetails(payload);
      updateUser({
        data: {
          ...user.data,
          ...payload,
        },
      });
      setServiceDetailsDirty(false);
      toast.success("Service profile updated");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update service profile",
      );
    } finally {
      setIsSavingServiceDetails(false);
    }
  };

  // --- Work Visuals State ---
  // Safely extract from profile.workVisuals if exists
  const initialPictures = profile?.workVisuals?.[0]?.pictures || [];
  const initialVideos = profile?.workVisuals?.[0]?.videos || [];

  const [videos, setVideos] = useState(initialVideos);
  const [pictures, setPictures] = useState(initialPictures);
  const [visualsDirty, setVisualsDirty] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isSavingVisuals, setIsSavingVisuals] = useState(false);

  const email = user?.data?.email || profile?.email;

  useEffect(() => {
    if (visualsDirty) return;
    setPictures(user?.data?.workVisuals?.[0]?.pictures || []);
    setVideos(user?.data?.workVisuals?.[0]?.videos || []);
  }, [user?.data?.workVisuals, visualsDirty]);

  const uploadVehiclePhoto = async (file) => {
    if (!email) throw new Error("Your account email is unavailable. Please sign in again.");
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post(uploadEndpoint, formData);
    return data?.file?.url;
  };

  const handleSaveWorkVisuals = async () => {
    if (isTransport && pictures.length < 2) {
      toast.error("Upload at least two vehicle photos before saving.");
      return;
    }
    try {
      setIsSavingVisuals(true);
      await updateProviderWorkVisuals({
        workVisuals: [
          {
            pictures,
            videos,
          },
        ],
      });

      // Update global store locally so UI reacts
      if (user && user.data) {
        updateUser({
          data: {
            ...user.data,
            workVisuals: [
              {
                pictures,
                videos,
              },
            ],
          },
        });
      }
      setVisualsDirty(false);

      toast.success("Work visuals updated successfully");
    } catch (error) {
      console.error("Failed to update work visuals:", error);
      toast.error(error?.response?.data?.message || "Failed to save gallery");
    } finally {
      setIsSavingVisuals(false);
    }
  };

  // --- Job Info State (Work Category, Sub-Category, Tagline) ---
  const firstJobService = user?.data?.job?.[0]?.service || "";
  const initialWorkCategory =
    firstJobService === "beauty_personal_care"
      ? "beauty-personal-care"
      : firstJobService === "home_repair"
        ? "home-repair"
        : firstJobService;

  const [jobInfo, setJobInfo] = useState({
    workCategory: isTransportCategory(profile?.workCategory || initialWorkCategory)
      ? "transport"
      : profile?.workCategory || initialWorkCategory || "",
    subCategory: profile?.subCategory || user?.data?.job?.[0]?.title || "",
    tagLine: profile?.tagLine || user?.data?.job?.[0]?.tagLine || "",
  });
  const isTransport = isTransportCategory(jobInfo.workCategory);
  const uploadEndpoint = `${import.meta.env.VITE_BASE_URL}/file/${email}/${isTransport ? "automobile" : "work_visuals"}`;
  const [isSavingJob, setIsSavingJob] = useState(false);
  const [jobInfoDirty, setJobInfoDirty] = useState(false);
  const [categories, setCategories] = useState([]);
  const categoryOptions = [
    ...categories.filter((category) => !isTransportCategory(category)),
    { slug: "transport", name: "Transport & Logistics" },
  ];
  const [categoryError, setCategoryError] = useState("");
  const workCategoryRef = useRef(null);
  const transportRoleRef = useRef(null);

  useEffect(() => {
    if (!isTransport || !["vehicle", "role"].includes(focusSection)) return undefined;
    const target = focusSection === "role" ? transportRoleRef : vehicleSectionRef;
    const frame = requestAnimationFrame(() => target.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [focusSection, isTransport]);

  useEffect(() => {
    if (jobInfoDirty) return;
    const category = profile?.workCategory || initialWorkCategory || "";
    setJobInfo({
      workCategory: isTransportCategory(category) ? "transport" : category,
      subCategory: profile?.subCategory || user?.data?.job?.[0]?.title || "",
      tagLine: profile?.tagLine || user?.data?.job?.[0]?.tagLine || "",
    });
  }, [profile?.workCategory, profile?.subCategory, profile?.tagLine, initialWorkCategory, user?.data?.job, jobInfoDirty]);

  useEffect(() => {
    let active = true;
    getServiceCategories()
      .then((data) => {
        if (active) setCategories(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (active) {
          setCategories([]);
          toast.error(
            error?.response?.data?.message || "Unable to load work categories.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveJobInfo = async () => {
    if (isTransport && !isTransportRole(jobInfo.subCategory)) {
      toast.error("Select Car Driver or Motorbike Rider before saving Transport & Logistics.");
      transportRoleRef.current?.querySelector("select")?.focus();
      return;
    }
    setIsSavingJob(true);
    try {
      const currentJobs = user?.data?.job || [];
      const categorySlug = jobInfo.workCategory;
      const backendService =
        categorySlug === "beauty-personal-care"
          ? "beauty_personal_care"
          : categorySlug === "home-repair"
            ? "home_repair"
            : categorySlug;
      const updatedJob = {
        service: backendService,
        title: jobInfo.subCategory,
        tagLine: jobInfo.tagLine,
        startingPrice: currentJobs[0]?.startingPrice || "0",
      };

      // Replace first job or create new one
      const updatedJobs =
        currentJobs.length > 0
          ? [updatedJob, ...currentJobs.slice(1)]
          : [updatedJob];

      const payload = {
        job: updatedJobs,
        service: user?.data?.service || [],
      };

      await api.post("/provider/job-service", payload);

      updateUser({
        data: {
          ...user.data,
          job: updatedJobs,
        },
      });

      toast.success("Work info updated!");
      setJobInfoDirty(false);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update work info",
      );
    } finally {
      setIsSavingJob(false);
    }
  };

  const handleOpenAddService = () => {
    setCategoryError("");
    if (!jobInfo.workCategory) {
      setCategoryError("Select a Work Category before adding services.");
      workCategoryRef.current?.focus();
      return;
    }

    setEditingService(null);
    setAddService(true);
  };

  return (
    <div className="mb-12">
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Work Category
          </label>
          {jobInfo.workCategory ? (
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#E8F4EC] px-3 py-1.5 text-sm font-medium text-[#005823]">
              <Check size={14} />
              {categoryOptions.find((c) => c.slug === jobInfo.workCategory)?.name ||
                jobInfo.workCategory}
            </div>
          ) : null}
          <select
            ref={workCategoryRef}
            id="provider-work-category"
            name="workCategory"
            value={jobInfo.workCategory}
            onChange={(e) => {
              const value = e.target.value;
              setCategoryError("");
              setAddService(false);
              setJobInfo((prev) => ({
                ...prev,
                workCategory: value,
                subCategory: "",
              }));
              setJobInfoDirty(true);
            }}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
          >
            <option value="">Select a work category</option>
            {categoryOptions.map((option) => (
              <option
                key={option.slug || option.value}
                value={option.slug || option.value}
              >
                {option.name || option.label}
              </option>
            ))}
          </select>
          {categoryError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {categoryError}
            </p>
          )}
        </div>
        {isTransport && (
          <div ref={transportRoleRef} className="scroll-mt-6">
            <label htmlFor="provider-transport-role" className="block text-sm font-medium text-gray-700 mb-2">
              I want to join as
            </label>
            <select
              id="provider-transport-role"
              value={jobInfo.subCategory}
              onChange={(event) => {
                setJobInfo((current) => ({ ...current, subCategory: event.target.value }));
                setJobInfoDirty(true);
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
            >
              <option value="">Select a role</option>
              {vehicleTypes.map(({ label, value }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        )}
        {/* <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tagline/Headline
          </label>
          <input
            type="text"
            name="tagLine"
            value={jobInfo.tagLine}
            onChange={handleJobInfoChange}
            placeholder="e.g. Flawless beauty for your special day"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
          />
        </div> */}

        {jobInfoDirty && (
          <button
            type="button"
            onClick={handleSaveJobInfo}
            disabled={isSavingJob}
            className="px-6 py-2.5 bg-[#005823] text-white font-medium rounded-lg hover:bg-[#004019] transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isSavingJob ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Work Info
              </>
            )}
          </button>
        )}

        {!isTransport && <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className=" border-gray-200 pt-6">
            <div className="mb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-semibold text-lg text-gray-900">
                    Services you provide
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Keep your service list and customer-facing prices up to
                    date.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddService}
                  className="inline-flex items-center justify-center gap-2 px-2 py-1.5 bg-[#005823] text-white font-medium rounded-lg hover:bg-[#004019] transition-colors"
                >
                  <Plus size={17} />
                  Add service
                </button>
              </div>

              {services.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {services.map((service, index) => (
                    <article
                      key={`${service.serviceName}-card-${index}`}
                      className="rounded-lg border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            {service.serviceName}
                          </h4>
                          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-gray-500">
                            <Clock3 size={15} />
                            {service.duration || "Duration not set"}
                          </p>
                          {service.description && <p className="mt-2 text-sm text-gray-600">{service.description}</p>}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditService(service, index)}
                            className="p-2 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                            aria-label={`Edit ${service.serviceName}`}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(index)}
                            className="p-2 rounded-md text-gray-500 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Delete ${service.serviceName}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        {service.fixedPrice !== "" && <p className="text-sm font-medium text-[#005823]">Fixed price: {formatPrice(service.fixedPrice)}</p>}
                        {service.subServices?.length > 0 && (
                          <p className="text-sm text-gray-600">
                            Sub-services: {service.subServices.map((item) => item.subService).join(", ")}
                          </p>
                        )}
                        {SERVICE_LOCATIONS.map(({ key, label, Icon }) => (
                          <div
                            key={key}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <span className="inline-flex items-center gap-2 text-gray-600">
                              <Icon size={15} />
                              {label}
                            </span>
                            <span className="font-semibold text-[#005823]">
                              {formatPrice(service.pricingModel[key])}
                            </span>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Add a service to configure pricing.
                </p>
              )}
            </div>
          </div>
        </section>}

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-semibold text-lg text-gray-900">
                Availability
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Tell customers when and where they can book your services.
              </p>
            </div>

            <div>
              <label
                htmlFor="yearsOfExperience"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Years of experience
              </label>
              <input
                id="yearsOfExperience"
                type="number"
                min="0"
                value={yearsOfExperience}
                onChange={(event) => {
                  setYearsOfExperience(event.target.value);
                  setServiceDetailsDirty(true);
                }}
                className="w-full sm:max-w-xs px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
              />
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Available days
              </h3>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const selected = availableDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        toggleArrayValue(setAvailableDays, availableDays, day)
                      }
                      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                        selected
                          ? "bg-[#388659] text-white"
                          : "border border-gray-300 text-gray-600 hover:border-[#388659] hover:text-[#005823]"
                      }`}
                      aria-pressed={selected}
                    >
                      {selected && <Check size={14} className="inline mr-1" />}
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Business hours
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <label className="text-sm text-gray-600">
                  Opening time
                  <input
                    type="time"
                    value={businessHours.start || ""}
                    onChange={(event) => {
                      setBusinessHours((previous) => ({
                        ...previous,
                        start: event.target.value,
                      }));
                      setServiceDetailsDirty(true);
                    }}
                    className="mt-2 w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                  />
                </label>
                <label className="text-sm text-gray-600">
                  Closing time
                  <input
                    type="time"
                    value={businessHours.end || ""}
                    onChange={(event) => {
                      setBusinessHours((previous) => ({
                        ...previous,
                        end: event.target.value,
                      }));
                      setServiceDetailsDirty(true);
                    }}
                    className="mt-2 w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                  />
                </label>
              </div>
            </div>

            {!isTransport && <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Where do you provide your service?
              </h3>
              <div className="flex flex-wrap gap-2">
                {SERVICE_LOCATIONS.map(({ value, label, Icon }) => {
                  const selected = servicePlace.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        toggleArrayValue(setServicePlace, servicePlace, value)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                        selected
                          ? "bg-[#388659] text-white"
                          : "border border-gray-300 text-gray-600 hover:border-[#388659] hover:text-[#005823]"
                      }`}
                      aria-pressed={selected}
                    >
                      {selected ? <Check size={14} /> : <Plus size={14} />}
                      <Icon size={14} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>}

            {serviceDetailsDirty && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveServiceDetails}
                  disabled={isSavingServiceDetails}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#005823] text-white font-medium rounded-lg hover:bg-[#004019] transition-colors disabled:opacity-50"
                >
                  {isSavingServiceDetails ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  Save service profile
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <h2 className="font-semibold text-lg">{isTransport ? "Vehicle photos" : "Portfolio/Work Gallery"}</h2>
              <p className="text-sm text-gray-500">
                {isTransport
                  ? "Upload at least two photos of your vehicle, including its plate number."
                  : "Showcase photos and videos of your best work"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveWorkVisuals}
              disabled={isSavingVisuals || isUploadingMedia}
              className="px-4 sm:px-5 py-2 bg-[#005823] text-white font-medium rounded-lg hover:bg-[#004019] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm w-full sm:w-auto"
            >
              {isSavingVisuals ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Save size={16} />
              )}
              {isTransport ? "Save vehicle photos" : "Save Gallery"}
            </button>
          </div>

          <div className="space-y-6">
            {/* <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Videos</h3>
              {videos.length === 0 && (
                <UploadBox
                  uploadEndpoint={uploadEndpoint}
                  accept="video/*"
                  multiple={false}
                  onUploadComplete={(urls) => setVideos((prev) => [...prev, ...urls])}
                  onUploadStart={() => setIsUploadingMedia(true)}
                  onUploadEnd={() => setIsUploadingMedia(false)}
                />
              )}
              {videos.length > 0 && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
                  {videos.map((vid, idx) => (
                    <div key={idx} className="relative group">
                      <video
                        src={vid}
                        controls
                        className="w-full h-32 sm:h-40 object-cover rounded-lg border bg-black"
                      />
                      <button
                        type="button"
                        onClick={() => setVideos(v => v.filter((_, i) => i !== idx))}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-red-600 shadow"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <div className="col-span-1">
                    <UploadBox
                      uploadEndpoint={uploadEndpoint}
                      accept="video/*"
                      multiple={false}
                      onUploadComplete={(urls) => setVideos((prev) => [...prev, ...urls])}
                      onUploadStart={() => setIsUploadingMedia(true)}
                      onUploadEnd={() => setIsUploadingMedia(false)}
                    />
                  </div>
                </div>
              )}
            </div> */}

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                {isTransport ? "Vehicle pictures" : "Pictures"}
              </h3>
              {pictures.length === 0 && (
                <UploadBox
                  uploadEndpoint={uploadEndpoint}
                  uploadFile={isTransport ? uploadVehiclePhoto : undefined}
                  accept="image/*"
                  multiple={true}
                  onUploadComplete={(urls) => {
                    setVisualsDirty(true);
                    setPictures((prev) => [...prev, ...urls]);
                  }}
                  onError={(message) => toast.error(message)}
                  onUploadStart={() => setIsUploadingMedia(true)}
                  onUploadEnd={() => setIsUploadingMedia(false)}
                />
              )}
              {pictures.length > 0 && (
                <>
                  {isTransport && (
                    <p role="status" className="mb-3 text-sm text-[#005823]">
                      {pictures.length} vehicle {pictures.length === 1 ? "photo" : "photos"} {visualsDirty ? "uploaded. Save vehicle photos to add to your profile." : "saved to your profile."}
                    </p>
                  )}
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
                    {pictures.map((pic, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={pic}
                          alt={isTransport ? "Vehicle" : "Portfolio"}
                          className="w-full h-32 sm:h-40 object-cover rounded-lg border shadow-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setVisualsDirty(true);
                            setPictures((p) => p.filter((_, i) => i !== idx));
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-red-600 shadow"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <div className="col-span-1">
                      <UploadBox
                        uploadEndpoint={uploadEndpoint}
                        uploadFile={isTransport ? uploadVehiclePhoto : undefined}
                        accept="image/*"
                        multiple={true}
                        onUploadComplete={(urls) => {
                          setVisualsDirty(true);
                          setPictures((prev) => [...prev, ...urls]);
                        }}
                        onError={(message) => toast.error(message)}
                        onUploadStart={() => setIsUploadingMedia(true)}
                        onUploadEnd={() => setIsUploadingMedia(false)}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {isTransport && <section ref={vehicleSectionRef} id="vehicle-details" className="scroll-mt-6 bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h2 className="font-semibold text-lg mb-1">
            Driver & Vehicle Details
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Add your driver's licence number and vehicle information.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Driver's Licence Number
              </label>
              <input
                type="text"
                name="driverLicenseNumber"
                value={vehicleInfo.driverLicenseNumber}
                onChange={handleVehicleInfoChange}
                placeholder="Enter your driver's licence number"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
              />
            </div>

            <p className="text-sm font-medium text-gray-500 pt-2 border-t border-gray-200">
              Vehicle Information
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Name
                </label>
                <input
                  type="text"
                  name="vehicleName"
                  value={vehicleInfo.vehicleName}
                  onChange={handleVehicleInfoChange}
                  placeholder="e.g. Toyota Corolla"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Production Year
                </label>
                <input
                  type="text"
                  name="vehicleProductionYear"
                  value={vehicleInfo.vehicleProductionYear}
                  onChange={handleVehicleInfoChange}
                placeholder="e.g. 2022"
                inputMode="numeric"
                  maxLength={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Color
                </label>
                <input
                  type="text"
                  name="vehicleColor"
                  value={vehicleInfo.vehicleColor}
                  onChange={handleVehicleInfoChange}
                  placeholder="e.g. Blue"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Registration Number
                </label>
                <input
                  type="text"
                  name="vehicleRegNo"
                  value={vehicleInfo.vehicleRegNo}
                  onChange={handleVehicleInfoChange}
                  placeholder="e.g. LND-482XY"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8BC53F] focus:border-transparent bg-gray-50"
                />
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={handleSaveVehicleInfo}
                disabled={isSavingVehicle || (!vehicleInfoDirty && !jobInfoDirty)}
                className="px-6 py-2.5 bg-[#005823] text-white font-medium rounded-lg hover:bg-[#004019] transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isSavingVehicle ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save driver and vehicle details
              </button>
            </div>
          </div>
        </section>}

        <AddService
          isOpen={addService}
          workCategory={jobInfo.workCategory}
          existingServices={services}
          onClose={() => {
            setAddService(false);
            setEditingService(null);
          }}
          onSave={handleSaveService}
          editingService={editingService}
        />
      </div>
    </div>
  );
}
