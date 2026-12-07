import test from "node:test";
import assert from "node:assert/strict";
import {
  getCategoryForBookingServices,
  getCategoryForProvider,
} from "./categoryMatcher.js";

const categories = [
  {
    id: "events",
    slug: "events",
    label: "Events",
    to: "/dashboard/categories/events",
    services: [{ name: "Event photography" }],
  },
  {
    id: "photography-videography",
    slug: "photography-videography",
    label: "Photography & Videography",
    to: "/dashboard/categories/photography-videography",
    services: [
      { name: "Photography" },
      { name: "Wedding Photography" },
      { name: "Birthday Photography" },
    ],
  },
];

test("provider service names do not match a category by partial text", () => {
  const category = getCategoryForProvider(categories, {
    service: [{ serviceName: "Photography" }],
  });

  assert.equal(category?.slug, "photography-videography");
});

test("explicit provider category takes precedence over service-name matching", () => {
  const category = getCategoryForProvider(categories, {
    categorySlug: "photography-videography",
    service: [{ serviceName: "Event photography" }],
  });

  assert.equal(category?.slug, "photography-videography");
});

test("booking service names resolve category despite stale provider category", () => {
  const beautyCategory = {
    id: "beauty",
    slug: "beauty-personal-care",
    services: [{ name: "Barbing" }],
  };

  const category = getCategoryForBookingServices(
    [beautyCategory, ...categories],
    [{ serviceName: "Birthday Photography" }],
    beautyCategory,
  );

  assert.equal(category?.slug, "photography-videography");
});

test("ambiguous or mixed booking services retain the supplied category", () => {
  const eventsCategory = {
    id: "events",
    slug: "events",
    services: [{ name: "Catering" }],
  };
  const cateringCategory = {
    id: "catering",
    slug: "catering",
    services: [{ name: "Catering" }],
  };
  const photographyCategory = categories[1];

  assert.equal(
    getCategoryForBookingServices(
      [eventsCategory, cateringCategory, photographyCategory],
      [{ serviceName: "Catering" }],
      eventsCategory,
    ),
    eventsCategory,
  );
  assert.equal(
    getCategoryForBookingServices(
      [eventsCategory, photographyCategory],
      [{ serviceName: "Catering" }, { serviceName: "Birthday Photography" }],
      eventsCategory,
    ),
    eventsCategory,
  );
});
