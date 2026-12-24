import { useEffect } from "react";
import { useChatStore } from "../stores/useChatStore";
import { UsersLoadingSkeleton } from "./UsersLoadingSkeleton";
import { ConversationListItem } from "./ConversationListItem";

export const ContactList = () => {
  const { allContacts, isContactLoading, contactCursor, getAllContacts } = useChatStore();

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isContactLoading && allContacts.length === 0) return <UsersLoadingSkeleton />;

  return (
    <>
      {allContacts.map((contact) => <ConversationListItem key={contact._id} user={contact} />)}
      {contactCursor && (
        <button className="w-full rounded-lg px-3 py-2 text-sm text-cyan-300"
          type="button" disabled={isContactLoading} onClick={() => getAllContacts(true)}>
          Load more contacts
        </button>
      )}
    </>
  );
};
