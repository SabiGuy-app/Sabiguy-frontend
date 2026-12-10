import ChatBotDrawer from "../dashboard/ChatBoxDrawer";
import ChatBotUI from "../dashboard/ChatBotUI";
import { publicChatbotService } from "../../api/chat";

const ninSupportQuestions = [
  "My profile name does not match my NIN record. What should I do?",
  "My NIN verification was already attempted. How can I get help?",
  "How can I contact a support agent about NIN verification?",
];

export default function NinSupportChat({ open, onClose }) {
  return (
    <ChatBotDrawer
      isOpen={open}
      onClose={onClose}
      title="SabiBot support"
      subtitle="NIN verification help"
      showOverlay
      overlayClassName="fixed inset-0 z-[150] bg-black/50"
      panelClassName="fixed inset-y-0 right-0 z-[160] flex w-full flex-col bg-white shadow-xl sm:w-[420px]"
      contentClassName="min-h-0 flex-1 overflow-hidden"
    >
      {open && (
        <ChatBotUI
          userType="public"
          chatbotService={publicChatbotService}
          visitorName="Website visitor"
          greeting="I can help with NIN verification. Describe the issue without sharing your NIN or other private details."
          initialFaqs={ninSupportQuestions}
          showHumanSupport
        />
      )}
    </ChatBotDrawer>
  );
}
