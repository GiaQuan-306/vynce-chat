import { useAuthStore } from "../stores/useAuthStore";
import { BorderAnimatedContainer } from "../components/BorderAnimatedContainer";
import { useChatStore } from "../stores/useChatStore";
import { ProfileHeader } from "../components/ProfileHeader";
import { ActiveTabSwitch } from "../components/AciveTabSwitch";
import { ChatList } from "../components/ChatList";
import { ContactList } from "../components/ContactList";
import { ChatContainer } from "../components/ChatContainer";
import { NoConversationPlaceHolder } from "../components/NoConversationPlaceHolder";

function ChatPage() {
  const { isLoggingOut, logout } = useAuthStore();
  const { activeTab, selectedUser } = useChatStore();

  return (
    <div className="relative w-full max-w-6xl h-[800px]">
      <BorderAnimatedContainer>
        {/* LEFT SIDE */}
        <div className="w-80 bg-slate-800/50 backdrop-blur-sm flex flex-col">
          <ProfileHeader />
          <ActiveTabSwitch />

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {activeTab === "chats" ? <ChatList /> : <ContactList />}
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex-1 flex flex-col bg-slate-900/50 backdrop-blur-sm">
          {selectedUser ? <ChatContainer /> : <NoConversationPlaceHolder />}
        </div>
      </BorderAnimatedContainer>
    </div>
  );
}

export default ChatPage;
