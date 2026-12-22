import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  LoaderCircle,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { chatService } from "../../api/chat";
import { useAuthStore } from "../../stores/auth.store";
import DashboardLayout from "../layouts/DashboardLayout";
import ProviderDashboardLayout from "../layouts/ProviderDashboardLayout";
import { mockOrderContacts } from "../../data/mockOrders";
import { formatProductOrderStatus } from "../../utils/productOrders";

const formatTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      });
};

export default function OrderConversation({
  orderId,
  participant,
  order,
  mode = "buyer",
  backPath,
}) {
  const Layout = mode === "seller" ? ProviderDashboardLayout : DashboardLayout;
  const navigate = useNavigate();
  const currentUserId = useAuthStore((state) => state.user?.data?._id);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const messagesEndRef = useRef(null);
  const fallbackParticipant =
    mode === "seller" ? mockOrderContacts.buyer : mockOrderContacts.seller;
  const participantName =
    participant?.fullName ||
    participant?.businessName ||
    participant?.storeName ||
    participant?.name ||
    fallbackParticipant.name;
  const participantAvatar =
    participant?.avatar ||
    participant?.profilePicture ||
    fallbackParticipant.profilePicture;
  const matchingContact = `${participantName} ${orderId}`
    .toLowerCase()
    .includes(search.trim().toLowerCase());

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    chatService
      .getOrderMessages(orderId, 1, 100)
      .then((response) => {
        const orderMessages = response?.data?.messages;
        if (!Array.isArray(orderMessages)) {
          throw new Error("Order messages response did not contain a message list.");
        }
        if (active) setMessages([...orderMessages].reverse());
      })
      .catch((requestError) => {
        if (!active) return;
        setError(
          requestError?.response?.data?.message ||
            requestError?.message ||
            "Unable to load messages for this order.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const messageText = message.trim();
    if (!messageText || isSending) return;

    setIsSending(true);
    setError("");
    try {
      const response = await chatService.sendOrderMessage(orderId, {
        message: messageText,
        messageType: "text",
      });
      if (!response?.data || typeof response.data !== "object") {
        throw new Error("The sent message response was invalid.");
      }
      setMessages((current) => [...current, response.data]);
      setMessage("");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to send your message.",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Layout>
      <section className="mx-auto flex h-[calc(100vh-9rem)] min-h-[28rem] max-h-[48rem] w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <aside className="hidden w-72 shrink-0 flex-col border-r border-gray-200 bg-white md:flex lg:w-80">
          <div className="border-b border-gray-200 px-4 py-3">
            <h2 className="font-semibold text-gray-800">Chats</h2>
          </div>
          <div className="border-b border-gray-100 p-4">
            <label htmlFor="order-chat-search" className="sr-only">
              Search chats
            </label>
            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="order-chat-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#8BC53F] focus:ring-2 focus:ring-[#8BC53F]/20"
              />
            </div>
          </div>
          {matchingContact ? (
            <div className="flex items-center gap-3 border-l-4 border-[#8BC53F] bg-blue-50 px-4 py-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-500">
                {participantAvatar ? (
                  <img
                    src={participantAvatar}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <UserRound size={25} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {participantName}
                </p>
                <p className="truncate text-xs text-gray-600">Order #{orderId}</p>
                <p className="truncate text-xs text-gray-500">
                  {messages.at(-1)?.message || "Start a conversation"}
                </p>
              </div>
            </div>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-gray-500">
              No matching chats
            </p>
          )}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-white">
          <header className="border-b border-gray-200 px-4 py-4 shadow-sm sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  navigate(backPath, order ? { state: { order } } : undefined)
                }
                aria-label="Back to order details"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823] md:hidden"
              >
                <ArrowLeft size={19} aria-hidden="true" />
              </button>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-500">
                {participantAvatar ? (
                  <img
                    src={participantAvatar}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <UserRound size={23} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-semibold text-gray-900">
                  {participantName}
                </h1>
                <p className="text-xs text-gray-500">Product order</p>
              </div>
            </div>
            <div className="mt-4 border-t border-gray-200 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Status
              </p>
              <p className="mt-1 text-sm font-medium capitalize text-gray-800">
                {order?.status
                  ? formatProductOrderStatus(order.status)
                  : "—"}
              </p>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white px-4 py-5 sm:px-6">
            <div className="mx-auto max-w-4xl space-y-3">
              {isLoading ? (
                <div
                  role="status"
                  className="flex items-center justify-center py-12"
                >
                  <LoaderCircle
                    size={30}
                    className="animate-spin text-[#8BC53F]"
                    aria-hidden="true"
                  />
                  <span className="sr-only">Loading messages...</span>
                </div>
              ) : error && messages.length === 0 ? (
                <p role="alert" className="py-8 text-center text-sm text-red-600">
                  {error}
                </p>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No messages yet. Start the conversation.
                </p>
              ) : (
                messages.map((item, index) => {
                  const isCurrentUser =
                    item.senderId?.toString() === currentUserId;
                  return (
                    <div
                      key={item._id || `${item.createdAt || "message"}-${index}`}
                      className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                          isCurrentUser
                            ? "rounded-br-none bg-[#8BC53F] text-white"
                            : "rounded-bl-none border border-gray-200 bg-white text-gray-800"
                        }`}
                      >
                        <p className="break-words text-sm">{item.message}</p>
                        <p
                          className={`mt-1 text-right text-xs ${
                            isCurrentUser ? "text-white/75" : "text-gray-400"
                          }`}
                        >
                          {formatTime(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              {error && messages.length > 0 && (
                <p role="alert" className="text-center text-sm text-red-600">
                  {error}
                </p>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-3 border-t border-gray-200 bg-white p-3 sm:p-4"
          >
            <label htmlFor="order-message" className="sr-only">
              Message
            </label>
            <input
              id="order-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Type your message"
              autoComplete="off"
              disabled={isLoading || isSending}
              className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#8BC53F] focus:ring-2 focus:ring-[#8BC53F]/20 disabled:bg-gray-50"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!message.trim() || isLoading || isSending}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8BC53F] text-white transition hover:bg-[#7ab037] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005823] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Send size={18} aria-hidden="true" />
              )}
            </button>
          </form>
        </div>
      </section>
    </Layout>
  );
}
