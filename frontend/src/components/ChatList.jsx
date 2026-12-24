import { useEffect } from "react";
import { useChatStore } from "../stores/useChatStore";
import { UsersLoadingSkeleton } from "./UsersLoadingSkeleton";
import { NoChatsFound } from "./NoChatsFound";
import { ConversationListItem } from "./ConversationListItem";

export const ChatList = () => {
  const { getChatPartners, chats, isChatLoading } = useChatStore();

  useEffect(() => {
    getChatPartners();
  }, [getChatPartners]);

  if (isChatLoading && chats.length === 0) return <UsersLoadingSkeleton />;
  if (chats.length === 0) return <NoChatsFound />;

  return chats.map((user) => <ConversationListItem key={user._id} user={user} />);
};
