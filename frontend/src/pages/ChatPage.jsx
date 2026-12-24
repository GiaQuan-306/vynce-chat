import { BorderAnimatedContainer } from "../components/BorderAnimatedContainer";
import { useChatStore } from "../stores/useChatStore";
import { ProfileHeader } from "../components/ProfileHeader";
import { ActiveTabSwitch } from "../components/AciveTabSwitch";
import { ChatList } from "../components/ChatList";
import { ContactList } from "../components/ContactList";
import { ChatContainer } from "../components/ChatContainer";
import { NoConversationPlaceholder } from "../components/NoConversationPlaceHolder";

function ChatPage() {
  const { activeTab, selectedUser } = useChatStore();

  return (
    <div className="relative h-[calc(100dvh-1.5rem)] w-full max-w-6xl sm:h-[min(800px,calc(100dvh-2rem))]">
      <BorderAnimatedContainer>
        {/* LEFT SIDE */}
        <div className={`${selectedUser ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col bg-slate-800/50 backdrop-blur-sm md:w-72 lg:w-80`}>
          <ProfileHeader />
          <ActiveTabSwitch />

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {activeTab === "chats" ? <ChatList /> : <ContactList />}
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className={`${selectedUser ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col bg-slate-900/50 backdrop-blur-sm`}>
          {selectedUser ? <ChatContainer key={selectedUser._id} user={selectedUser} /> : <NoConversationPlaceholder />}
        </div>
      </BorderAnimatedContainer>
    </div>
  );
}

export default ChatPage;
