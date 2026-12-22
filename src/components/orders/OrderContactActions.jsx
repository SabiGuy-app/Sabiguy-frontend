import { MessageCircle, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCallContext } from "../shared/CallContext";

export default function OrderContactActions({
  role,
  orderId,
  order,
  buyer,
  seller,
}) {
  const navigate = useNavigate();
  const callContext = useCallContext();
  const openCall = callContext?.openCall;
  const isSeller = role === "seller";
  const contact = isSeller ? buyer : seller;
  const contactName =
    contact?.fullName ||
    contact?.businessName ||
    contact?.storeName ||
    contact?.name ||
    (isSeller ? "Buyer" : "Seller");
  const chatPath = isSeller ? "/dashboard/provider/chat" : "/dashboard/chat";
  const callButtonClass =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#005823] bg-white px-4 py-3 text-sm font-semibold text-[#005823] transition hover:bg-green-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]";
  const callTarget = {
    targetId: contact._id || contact.id,
    targetType: isSeller
      ? "buyer"
      : String(contact.sellerType || "provider").toLowerCase(),
    targetName: contactName,
  };

  return (
    <section
      className="rounded-2xl bg-[#f0f7f2] p-5 sm:p-6"
      aria-labelledby="order-contact-heading"
    >
      <h2 id="order-contact-heading" className="text-lg font-semibold text-gray-900">
        Order contact
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Get in touch with {contactName} about this order.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {openCall ? (
          <button
            type="button"
            onClick={() =>
              openCall({
                booking: { id: orderId, serviceType: "Product order" },
                targetOverride: callTarget,
              })
            }
            className={callButtonClass}
          >
            <Phone size={18} aria-hidden="true" />
            Call
          </button>
        ) : contact.phone ? (
          <a
            href={`tel:${contact.phone}`}
            aria-label={`Call ${contactName} at ${contact.phone}`}
            className={callButtonClass}
          >
            <Phone size={18} aria-hidden="true" />
            Call
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-label={`Phone number unavailable for ${contactName}`}
            title="Phone number unavailable"
            className={`${callButtonClass} cursor-not-allowed border-gray-300 text-gray-400`}
          >
            <Phone size={18} aria-hidden="true" />
            Call
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            navigate(`${chatPath}?orderId=${encodeURIComponent(orderId)}`, {
              state: {
                orderId,
                participant: { ...contact, name: contactName },
                order,
              },
            })
          }
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#005823] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#00461d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823]"
        >
          <MessageCircle size={18} aria-hidden="true" />
          Message
        </button>
      </div>
    </section>
  );
}
