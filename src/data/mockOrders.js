const productImage =
  "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=240&q=80";

export const mockCurrentUser = { role: "buyer" };

export const mockOrderContacts = {
  buyer: {
    id: "mock-buyer-001",
    name: "Ada Okafor",
    phone: "+2348012345678",
  },
  seller: {
    id: "mock-seller-001",
    name: "Sabiguy Store",
    phone: "+2348098765432",
  },
};

export const mockOrders = [
  {
    id: "SG-2026-001",
    orderNumber: "SG-2026-001",
    status: "processing",
    createdAt: "2026-12-17T10:30:00.000Z",
    items: [
      {
        id: "product-1",
        name: "Insulated Water Bottle",
        image: productImage,
        quantity: 2,
        unitPrice: 12500,
      },
      {
        id: "product-2",
        name: "Reusable Travel Cup",
        image: productImage,
        quantity: 1,
        unitPrice: 8500,
      },
    ],
    delivery: {
      recipientName: "Ada Okafor",
      address: "14 Admiralty Way, Lekki Phase 1, Lagos",
      status: "Preparing your order",
    },
    subtotal: 33500,
    platformFee: 500,
    deliveryFee: 1500,
    total: 35500,
  },
  {
    id: "SG-2026-002",
    orderNumber: "SG-2026-002",
    status: "shipped",
    createdAt: "2026-12-15T13:15:00.000Z",
    items: [
      {
        id: "product-3",
        name: "Insulated Water Bottle",
        image: productImage,
        quantity: 1,
        unitPrice: 12500,
      },
    ],
    delivery: {
      recipientName: "Chidi Eze",
      address: "22 Awolowo Road, Ikoyi, Lagos",
      status: "On the way",
    },
    subtotal: 12500,
    platformFee: 250,
    deliveryFee: 1800,
    total: 14550,
  },
  {
    id: "SG-2026-003",
    orderNumber: "SG-2026-003",
    status: "ready_for_pickup",
    createdAt: "2026-12-12T08:00:00.000Z",
    items: [
      {
        id: "product-4",
        name: "Reusable Travel Cup",
        image: productImage,
        quantity: 2,
        unitPrice: 8500,
      },
    ],
    delivery: {
      recipientName: "Mariam Bello",
      address: "Sabiguy Pickup Point, Ikeja, Lagos",
      status: "Ready for collection",
    },
    subtotal: 17000,
    platformFee: 350,
    deliveryFee: 0,
    total: 17350,
  },
  {
    id: "SG-2026-004",
    orderNumber: "SG-2026-004",
    status: "completed",
    createdAt: "2026-12-08T11:45:00.000Z",
    items: [
      {
        id: "product-5",
        name: "Insulated Water Bottle",
        image: productImage,
        quantity: 1,
        unitPrice: 12500,
      },
    ],
    delivery: {
      recipientName: "Tunde Adebayo",
      address: "8 Marina Road, Lagos Island, Lagos",
      status: "Delivered",
    },
    subtotal: 12500,
    platformFee: 250,
    deliveryFee: 1200,
    total: 13950,
  },
  {
    id: "SG-2026-005",
    orderNumber: "SG-2026-005",
    status: "disputed",
    createdAt: "2026-12-05T09:20:00.000Z",
    items: [
      {
        id: "product-6",
        name: "Reusable Travel Cup",
        image: productImage,
        quantity: 1,
        unitPrice: 8500,
      },
    ],
    delivery: {
      recipientName: "Ngozi Obi",
      address: "5 New Market Road, Onitsha",
      status: "Delivery under review",
    },
    subtotal: 8500,
    platformFee: 200,
    deliveryFee: 1500,
    total: 10200,
  },
  {
    id: "SG-2026-006",
    orderNumber: "SG-2026-006",
    status: "cancelled",
    createdAt: "2026-12-01T14:10:00.000Z",
    items: [
      {
        id: "product-7",
        name: "Insulated Water Bottle",
        image: productImage,
        quantity: 1,
        unitPrice: 12500,
      },
    ],
    delivery: {
      recipientName: "Emeka Nwosu",
      address: "30 Wetheral Road, Owerri",
      status: "Order cancelled",
    },
    subtotal: 12500,
    platformFee: 250,
    deliveryFee: 0,
    total: 12750,
  },
  {
    id: "SG-2026-007",
    orderNumber: "SG-2026-007",
    status: "paid",
    createdAt: "2026-11-28T16:35:00.000Z",
    items: [
      {
        id: "product-8",
        name: "Reusable Travel Cup",
        image: productImage,
        quantity: 1,
        unitPrice: 8500,
      },
    ],
    delivery: {
      recipientName: "Fatima Yusuf",
      address: "12 Ahmadu Bello Way, Kaduna",
      status: "Payment received",
    },
    subtotal: 8500,
    platformFee: 200,
    deliveryFee: 1000,
    total: 9700,
  },
];

export const getMockOrderById = (orderId) =>
  mockOrders.find((order) => order.id === orderId);
