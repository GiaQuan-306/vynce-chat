import { useEffect, useRef } from "react";
import { useAuthStore } from "../stores/useAuthStore";
import { emptyConversation, useChatStore } from "../stores/useChatStore";
import { NoChatHistoryPlaceholder } from "./NoChatHistoryPlaceHolder";
import { MessageInput } from "./MessageInput";
import { ChatHeader } from "./ChatHeader";
import { MessagesLoadingSkeleton } from "./MessageLoadingSkeleton";

export const ChatContainer = ({ user }) => {
  const { items, before, loaded, loading } = useChatStore((state) => state.conversations[user._id] ?? emptyConversation);
  const getMessages = useChatStore((state) => state.getMessagesByUserId);
  const ownUserId = useAuthStore((state) => state.authUser._id);
  const messageEnd = useRef(null);
  const lastMessageId = items.at(-1)?._id;

  useEffect(() => {
    getMessages(user._id);
  }, [getMessages, user._id]);

  useEffect(() => {
    if (lastMessageId) messageEnd.current?.scrollIntoView({ block: "end" });
  }, [lastMessageId]);

  return (
    <>
      <ChatHeader />
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6" aria-busy={loading}>
        {before && (
          <button className="mx-auto mb-4 block rounded-lg px-3 py-2 text-sm text-cyan-300"
            type="button" disabled={loading} onClick={() => getMessages(user._id, true)}>
            Load earlier messages
          </button>
        )}
        {items.length ? (
          <div className="mx-auto max-w-3xl space-y-4">
            {items.map((message) => {
              const sent = message.senderId === ownUserId;
              return (
                <div key={message._id} className={`chat ${sent ? "chat-end" : "chat-start"}`}>
                  <div className={`chat-bubble min-w-0 break-words ${sent ? "bg-cyan-700 text-white" : "bg-slate-800 text-slate-200"}`}>
                    {message.image && <img src={message.image} alt="Shared attachment" className="max-h-48 max-w-full rounded-lg object-contain" loading="lazy" />}
                    {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
                    <p className="mt-1 text-xs opacity-75">
                      {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messageEnd} />
          </div>
        ) : loading ? (
          <MessagesLoadingSkeleton />
        ) : loaded ? (
          <NoChatHistoryPlaceholder name={user.fullName} />
        ) : (
          <button className="mx-auto block rounded-lg px-3 py-2 text-sm text-cyan-300"
            type="button" onClick={() => getMessages(user._id)}>Reload messages</button>
        )}
      </div>
      <MessageInput key={user._id} userId={user._id} />
    </>
  );
};
