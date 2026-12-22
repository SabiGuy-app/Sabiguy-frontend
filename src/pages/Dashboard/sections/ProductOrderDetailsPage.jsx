import { useEffect, useState } from "react";
import DashboardLayout from "../../../components/layouts/DashboardLayout";
import ProviderDashboardLayout from "../../../components/layouts/ProviderDashboardLayout";
import BusinessDashboardLayout from "../../../businessess/other-business-services/dashboard/layout/BusinessDashboardLayout";
import {
  getMockOrderById,
  mockCurrentUser,
  mockOrderContacts,
} from "../../../data/mockOrders";
import { getProductOrders } from "../../../api/products";
import OrderContactActions from "../../../components/orders/OrderContactActions";
import {
  formatProductOrderPrice,
  formatProductOrderStatus,
  getProductOrderItems,
  unwrapProductOrders,
} from "../../../utils/productOrders";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  LoaderCircle,
  MapPin,
  Package,
} from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

const trackingStages = [
  "paid",
  "processing",
  "shipped",
  "ready_for_pickup",
  "delivered",
  "completed",
];

const formatDate = (date) => {
  if (!date) return null;
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? null
    : parsedDate.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

function OrderDetailsHeader({ order, orderId, onBack }) {
  const status = String(order.status || "pending_payment").toLowerCase();
  const statusStyles = {
    completed: "bg-green-50 text-green-700",
    delivered: "bg-blue-50 text-blue-700",
    disputed: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-700",
  };

  return (
    <header className="mb-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition hover:text-[#005823] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to My Orders
      </button>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-gray-500">Order details</p>
          <h1 className="mt-1 break-all text-2xl font-semibold text-gray-900">
            #{order.orderNumber || order.orderId || order.id || orderId}
          </h1>
          {formatDate(order.createdAt || order.orderDate) && (
            <p className="mt-1 text-sm text-gray-500">
              Placed {formatDate(order.createdAt || order.orderDate)}
            </p>
          )}
        </div>
        <span
          className={`inline-flex w-fit items-center rounded-full px-3 py-1.5 text-sm font-medium ${
            statusStyles[status] || "bg-gray-100 text-gray-700"
          }`}
        >
          {formatProductOrderStatus(status)}
        </span>
      </div>
    </header>
  );
}

function OrderStatusTracker({ status }) {
  const normalizedStatus = String(status || "").toLowerCase();
  const isExceptional = ["disputed", "cancelled"].includes(normalizedStatus);
  const currentIndex =
    normalizedStatus === "pending_payment"
      ? 0
      : normalizedStatus === "completed"
        ? trackingStages.length
        : trackingStages.indexOf(normalizedStatus);

  return (
    <section
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
      aria-labelledby="order-tracking-heading"
    >
      <div className="mb-5">
        <h2 id="order-tracking-heading" className="text-lg font-semibold text-gray-900">
          Order tracking
        </h2>
        <p className="mt-1 text-sm text-gray-500">Follow your order from payment to completion.</p>
      </div>
      {isExceptional && (
        <div
          role="status"
          className={`mb-5 flex items-start gap-3 rounded-xl p-4 text-sm ${
            normalizedStatus === "disputed"
              ? "bg-amber-50 text-amber-900"
              : "bg-red-50 text-red-800"
          }`}
        >
          <AlertTriangle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {normalizedStatus === "disputed" ? "Delivery is under review" : "This order was cancelled"}
            </p>
            <p className="mt-1">
              {normalizedStatus === "disputed"
                ? "Our support team is reviewing the delivery dispute."
                : "This order will not move through the delivery stages."}
            </p>
          </div>
        </div>
      )}
      <div className="relative">
        <ol className="relative flex flex-col sm:flex-row sm:justify-between">
          {trackingStages.map((stage, index) => {
            const isCompleted = !isExceptional && index < currentIndex;
            const isCurrent = !isExceptional && index === currentIndex;
            const isConnectorCompleted =
              !isExceptional && index < currentIndex && index < trackingStages.length - 1;

            return (
              <li
                key={stage}
                className="relative flex min-h-14 items-start gap-3 sm:min-h-0 sm:flex-1 sm:flex-col sm:items-center sm:gap-3 sm:pb-0"
              >
                {index < trackingStages.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[14px] top-4 h-full w-1 sm:left-1/2 sm:top-[14px] sm:h-1 sm:w-full ${
                      isConnectorCompleted ? "bg-[#005823]" : "bg-gray-200"
                    }`}
                  />
                )}
                <span
                  className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                    isCompleted
                      ? "border-[#005823] bg-[#005823] text-white"
                      : isCurrent
                        ? "border-[#005823] bg-white text-[#005823]"
                        : "border-gray-300 bg-white text-transparent"
                  }`}
                  aria-label={
                    isCompleted ? "Completed" : isCurrent ? "Current stage" : "Upcoming"
                  }
                >
                  {isCompleted ? (
                    <Check size={16} aria-hidden="true" />
                  ) : null}
                </span>
                <span
                  className={`pt-1 text-sm sm:pb-1 sm:pt-0 sm:text-center ${
                    isCompleted || isCurrent
                      ? "font-medium text-gray-900"
                      : "text-gray-500"
                  }`}
                >
                  {formatProductOrderStatus(stage)}
                  {isCurrent && (
                    <span className="ml-2 text-xs font-medium text-[#005823] sm:ml-0 sm:block">
                      Current
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function OrderItem({ item }) {
  const product = item.product || item;
  const name = product.name || item.productName || "Product";
  const quantity = Number(item.quantity) || 1;
  const unitPrice = Number(item.unitPrice ?? item.price ?? product.price) || 0;
  const image =
    product.image || product.productImage || item.productImage || item.image;
  const subtotal =
    Number(item.lineTotal) || unitPrice * quantity;

  return (
    <li className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100">
        {image ? (
          <img src={image} alt={name} className="h-full w-full object-cover" />
        ) : (
          <Package className="text-gray-400" size={26} aria-hidden="true" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <h3 className="truncate font-medium text-gray-900">{name}</h3>
        <p className="mt-1 text-sm text-gray-500">Qty: {quantity}</p>
        <p className="mt-1 text-sm text-gray-500">
          Unit price: {formatProductOrderPrice(unitPrice)}
        </p>
      </div>
      <p className="shrink-0 self-center text-sm font-semibold text-gray-900">
        {formatProductOrderPrice(subtotal)}
      </p>
    </li>
  );
}

function DeliveryInformation({ order, delivery }) {
  const deliveryStatus =
    delivery.status ||
    order.deliveryStatus ||
    formatProductOrderStatus(order.status);
  const fulfillmentType =
    order.fulfillmentType === "pickup" ? "Pickup" : "Delivery";

  return (
    <section
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
      aria-labelledby="delivery-information-heading"
    >
      <div className="mb-4 flex items-center gap-2">
        <MapPin className="text-[#005823]" size={19} aria-hidden="true" />
        <h2 id="delivery-information-heading" className="text-lg font-semibold text-gray-900">
          Delivery information
        </h2>
      </div>
      <dl className="space-y-4 text-sm">
        <div>
          <dt className="text-gray-500">Recipient</dt>
          <dd className="mt-1 font-medium text-gray-900">
            {delivery.recipientName || order.buyer?.fullName || "Not provided"}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Delivery address</dt>
          <dd className="mt-1 font-medium text-gray-900">
            {delivery.address || order.pickupNote || "Not provided"}
          </dd>
        </div>
        {delivery.phone && (
          <div>
            <dt className="text-gray-500">Recipient phone</dt>
            <dd className="mt-1 font-medium text-gray-900">{delivery.phone}</dd>
          </div>
        )}
        {delivery.instructions && (
          <div>
            <dt className="text-gray-500">Delivery instructions</dt>
            <dd className="mt-1 font-medium text-gray-900">
              {delivery.instructions}
            </dd>
          </div>
        )}
        {order.trackingNumber && (
          <div>
            <dt className="text-gray-500">Tracking number</dt>
            <dd className="mt-1 font-medium text-gray-900">
              {order.trackingNumber}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-gray-500">Fulfillment</dt>
          <dd className="mt-1 font-medium text-gray-900">{fulfillmentType}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Delivery status</dt>
          <dd className="mt-1 font-medium text-gray-900">{deliveryStatus}</dd>
        </div>
      </dl>
    </section>
  );
}

function PaymentSummary({ order, items, role }) {
  const isSeller = role === "seller";
  const itemsSubtotal =
    order.subtotal ??
    items.reduce((sum, item) => {
      const product = item.product || item;
      const unitPrice = Number(item.unitPrice ?? item.price ?? product.price) || 0;
      return sum + unitPrice * (Number(item.quantity) || 1);
    }, 0);
  const deliveryFee = Number(order.deliveryFee) || 0;
  const buyerPlatformFee =
    Number(order.buyerPlatformFee ?? order.platformFee) || 0;
  const productCommission = Number(
    order.productCommission ??
      (order.platformFee != null && order.buyerPlatformFee != null
        ? order.platformFee - order.buyerPlatformFee
        : order.platformFee),
  ) || 0;
  const totalAmount = Number(order.totalAmount ?? order.total ?? order.amount);
  const sellerPayout = Number(order.sellerPayout);
  const buyerTotal = Number.isFinite(totalAmount)
    ? totalAmount
    : itemsSubtotal + buyerPlatformFee + deliveryFee;
  const sellerTotal = Number.isFinite(sellerPayout)
    ? sellerPayout
    : itemsSubtotal + deliveryFee - productCommission;

  return (
    <section
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
      aria-labelledby="payment-summary-heading"
    >
      <h2 id="payment-summary-heading" className="mb-5 text-lg font-semibold text-gray-900">
        Payment summary
      </h2>
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-4 text-gray-600">
          <dt>Items subtotal</dt>
          <dd className="font-medium text-gray-900">{formatProductOrderPrice(itemsSubtotal)}</dd>
        </div>
        {isSeller ? (
          <>
            <div className="flex justify-between gap-4 text-gray-600">
              <dt>Delivery fee</dt>
              <dd className="font-medium text-gray-900">{formatProductOrderPrice(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-gray-600">
              <dt>Product commission</dt>
              <dd className="font-medium text-gray-900">-{formatProductOrderPrice(productCommission)}</dd>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between gap-4 text-gray-600">
              <dt>Platform fee</dt>
              <dd className="font-medium text-gray-900">{formatProductOrderPrice(buyerPlatformFee)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-gray-600">
              <dt>Delivery fee</dt>
              <dd className="font-medium text-gray-900">{formatProductOrderPrice(deliveryFee)}</dd>
            </div>
          </>
        )}
        <div className="flex justify-between gap-4 border-t border-gray-100 pt-4 text-base font-semibold text-gray-900">
          <dt>{isSeller ? "Seller payout" : "Total amount"}</dt>
          <dd>{formatProductOrderPrice(isSeller ? sellerTotal : buyerTotal)}</dd>
        </div>
        {order.paymentMethod && (
          <div className="flex justify-between gap-4 text-gray-600">
            <dt>Payment method</dt>
            <dd className="font-medium capitalize text-gray-900">{order.paymentMethod}</dd>
          </div>
        )}
        {order.paidAt && (
          <div className="flex justify-between gap-4 text-gray-600">
            <dt>Paid on</dt>
            <dd className="font-medium text-gray-900">{formatDate(order.paidAt)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export default function ProductOrderDetailsPage({ mode = "buyer" }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const Layout =
    mode === "provider"
      ? ProviderDashboardLayout
      : mode === "business"
        ? BusinessDashboardLayout
        : DashboardLayout;
  const backPath =
    mode === "provider"
      ? "/dashboard/provider/orders"
      : mode === "business"
        ? "/other-business-services/dashboard/orders"
        : "/dashboard/orders";
  const initialOrder = location.state?.order || getMockOrderById(orderId);
  const [order, setOrder] = useState(initialOrder || null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(!initialOrder);
  const [orderLoadError, setOrderLoadError] = useState("");

  useEffect(() => {
    let active = true;
    if (initialOrder) {
      setOrder(initialOrder);
      setIsLoadingOrder(false);
      setOrderLoadError("");
      return () => {
        active = false;
      };
    }

    setOrder(null);
    setIsLoadingOrder(true);
    setOrderLoadError("");
    getProductOrders()
      .then((response) => {
        const orders = unwrapProductOrders(response);
        const requestedId = String(orderId);
        const matchingOrder = orders.find((item) =>
          [item.id, item._id, item.orderNumber].some(
            (value) => value != null && String(value) === requestedId,
          ),
        );
        if (!active) return;
        if (!matchingOrder) {
          setOrderLoadError("We couldn’t find this order in your orders.");
          return;
        }
        setOrder(matchingOrder);
      })
      .catch((error) => {
        if (!active) return;
        setOrderLoadError(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to load order details.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingOrder(false);
      });

    return () => {
      active = false;
    };
  }, [initialOrder, orderId]);

  const items = order ? getProductOrderItems(order) : [];
  const delivery = order?.delivery || order?.deliveryAddress || {};
  const buyerContact = order?.buyer
    ? {
        ...mockOrderContacts.buyer,
        ...order.buyer,
      id: order.buyer._id || order.buyer.id,
        phone:
          order.buyer.phone ||
          delivery.phone ||
          "",
      }
    : mockOrderContacts.buyer;
  const sellerContact = order?.seller
    ? {
        ...mockOrderContacts.seller,
        ...order.seller,
      id: order.seller._id || order.seller.id,
        sellerType: order.sellerType,
        phone: order.seller.phone || "",
      }
    : mockOrderContacts.seller;
  const contactRole =
    mode === "buyer" ? mockCurrentUser.role : "seller";
  return (
    <Layout>
      <div className="mx-auto w-full max-w-5xl min-w-0">
        {isLoadingOrder ? (
          <section
            role="status"
            className="flex items-center justify-center gap-3 rounded-2xl bg-white p-10 text-sm text-gray-600 shadow-sm"
          >
            <LoaderCircle
              size={20}
              className="animate-spin text-[#005823]"
              aria-hidden="true"
            />
            Loading order details...
          </section>
        ) : !order ? (
          <section className="rounded-2xl bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Package size={22} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-gray-900">Order details unavailable</h1>
            <p className="mt-2 text-sm text-gray-500">
              {orderLoadError || "Order details are not available."}
            </p>
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#005823] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00461d]"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Back to My Orders
            </button>
          </section>
        ) : (
          <>
            <OrderDetailsHeader
              order={order}
              orderId={orderId}
              onBack={() => navigate(backPath)}
            />
            <div className="space-y-5">
              <OrderStatusTracker status={order.status} />
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
                <div className="space-y-5">
                  <section
                    className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
                    aria-labelledby="ordered-items-heading"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <Package className="text-[#005823]" size={19} aria-hidden="true" />
                      <h2 id="ordered-items-heading" className="text-lg font-semibold text-gray-900">
                        Ordered items
                      </h2>
                    </div>
                    <ul className="divide-y divide-gray-100">
                      {items.map((item, index) => (
                        <OrderItem key={item.id || item._id || index} item={item} />
                      ))}
                    </ul>
                    <div className="mt-4 border-t border-gray-100 pt-4 text-right text-sm font-semibold text-gray-900">
                      Items subtotal: {formatProductOrderPrice(
                        order.subtotal ??
                          items.reduce((sum, item) => {
                            const product = item.product || item;
                            const unitPrice =
                              Number(item.unitPrice ?? item.price ?? product.price) || 0;
                            return sum + unitPrice * (Number(item.quantity) || 1);
                          }, 0),
                      )}
                    </div>
                  </section>
                  <DeliveryInformation order={order} delivery={delivery} />
                </div>
                <div className="space-y-5">
                  <PaymentSummary
                    order={order}
                    items={items}
                    role={contactRole}
                  />
                  <OrderContactActions
                    role={contactRole}
                    orderId={order.id || order._id || orderId}
                    order={order}
                    buyer={buyerContact}
                    seller={sellerContact}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
