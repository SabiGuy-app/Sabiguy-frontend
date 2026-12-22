import ProviderDashboardLayout from "../../../components/layouts/ProviderDashboardLayout";
import ChatView from "../../../components/shared/ChatView";
import OrderConversation from "../../../components/orders/OrderConversation";
import { useLocation, useSearchParams } from "react-router-dom";

const ProviderChat = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const orderId = searchParams.get("orderId");

  if (orderId) {
    return (
      <OrderConversation
        orderId={orderId}
        participant={location.state?.participant}
        order={location.state?.order}
        mode="seller"
        backPath={`/dashboard/provider/orders/${encodeURIComponent(orderId)}`}
      />
    );
  }

  return (
    <ProviderDashboardLayout>
      <ChatView
        emptyStateText="Choose a conversation from the list to start messaging with your customers."
      />
    </ProviderDashboardLayout>
  );
};

export default ProviderChat;
