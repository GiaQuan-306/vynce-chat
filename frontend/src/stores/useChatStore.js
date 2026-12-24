import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios.js";

const sessionState = {
  allContacts: [],
  contactCursor: null,
  chats: [],
  conversations: {},
  drafts: {},
  sendingByUser: {},
  activeTab: "chats",
  selectedUser: null,
  isContactLoading: false,
  isChatLoading: false,
};

export const emptyConversation = { items: [], before: null, syncedThrough: null, loaded: false, loading: false };
export const emptyDraft = { text: "", image: null, clientMessageId: null };

function mergeMessages(previous, incoming) {
  const messages = new Map(previous.map((item) => [item._id, item]));
  for (const item of incoming) messages.set(item._id, item);
  return [...messages.values()].sort((a, b) => a._id.localeCompare(b._id));
}

function errorToast(error) {
  if (error?.response?.status !== 401) {
    toast.error(error?.response?.data?.message || "Something went wrong");
  }
}

export const useChatStore = create((set, get) => {
  let generation = 0;
  let chatRequest = 0;
  const pendingSync = new Set();

  function updateConversation(id, update) {
    set(({ conversations }) => ({
      conversations: { ...conversations, [id]: update(conversations[id] ?? emptyConversation) },
    }));
  }

  function addPartner(partner) {
    set(({ chats }) => ({ chats: [partner, ...chats.filter((user) => user._id !== partner._id)] }));
  }

  return {
    ...sessionState,
    isSoundEnabled: localStorage.getItem("isSoundEnabled") !== "false",
    resetSession: () => {
      generation++;
      pendingSync.clear();
      set(sessionState);
    },
    toggleSound: () => {
      const isSoundEnabled = !get().isSoundEnabled;
      localStorage.setItem("isSoundEnabled", String(isSoundEnabled));
      set({ isSoundEnabled });
    },
    setActiveTab: (activeTab) => set({ activeTab }),
    setSelectedUser: (selectedUser) => set({ selectedUser }),
    setDraft: (id, draft) => set(({ drafts }) => ({
      drafts: { ...drafts, [id]: { ...(drafts[id] ?? emptyDraft), clientMessageId: null, ...draft } },
    })),

    getAllContacts: async (loadMore = false) => {
      const { contactCursor, isContactLoading } = get();
      if (isContactLoading || (loadMore && !contactCursor)) return;
      const requestGeneration = generation;
      set({ isContactLoading: true });
      try {
        const { data } = await axiosInstance.get("/message/contacts", {
          params: loadMore ? { cursor: contactCursor } : {},
        });
        if (requestGeneration !== generation) return;
        set(({ allContacts }) => ({
          allContacts: loadMore ? [...allContacts, ...data.items] : data.items,
          contactCursor: data.nextCursor,
        }));
      } catch (error) {
        if (requestGeneration === generation) errorToast(error);
      } finally {
        if (requestGeneration === generation) set({ isContactLoading: false });
      }
    },

    getChatPartners: async () => {
      const requestGeneration = generation;
      const request = ++chatRequest;
      set({ isChatLoading: true });
      try {
        const { data } = await axiosInstance.get("/message/chats");
        if (requestGeneration !== generation || request !== chatRequest) return;
        set(({ chats }) => ({
          chats: [...new Map([...chats, ...data].map((partner) => [partner._id, partner])).values()],
        }));
      } catch (error) {
        if (requestGeneration === generation && request === chatRequest) errorToast(error);
      } finally {
        if (requestGeneration === generation && request === chatRequest) set({ isChatLoading: false });
      }
    },

    getMessagesByUserId: async (id, loadOlder = false, reconnect = false) => {
      const requestGeneration = generation;
      const conversation = get().conversations[id] ?? emptyConversation;
      if (conversation.loading) {
        if (reconnect) pendingSync.add(id);
        return;
      }
      if (loadOlder && !conversation.before) return;
      updateConversation(id, (current) => ({ ...current, loading: true }));

      try {
        let after = loadOlder ? null : conversation.syncedThrough;
        let next;
        do {
          const { data } = await axiosInstance.get(`/message/${id}`, {
            params: loadOlder ? { before: conversation.before } : after ? { after } : {},
          });
          if (requestGeneration !== generation) return;

          updateConversation(id, (current) => ({
            ...current,
            items: mergeMessages(current.items, data.items),
            before: loadOlder || !conversation.loaded || !after ? data.nextCursor : current.before,
            syncedThrough: loadOlder ? current.syncedThrough : data.items.at(-1)?._id ?? current.syncedThrough,
            loaded: true,
          }));

          next = !loadOlder && after ? data.nextCursor : null;
          after = next;
        } while (next);
      } catch (error) {
        if (requestGeneration === generation) errorToast(error);
      } finally {
        if (requestGeneration === generation) {
          updateConversation(id, (current) => ({ ...current, loading: false }));
          if (pendingSync.delete(id)) get().getMessagesByUserId(id);
        }
      }
    },

    sendMessage: async (id, messageData) => {
      if (get().sendingByUser[id]) return false;
      const requestGeneration = generation;
      set(({ sendingByUser }) => ({ sendingByUser: { ...sendingByUser, [id]: true } }));
      try {
        const { data } = await axiosInstance.post(`/message/send/${id}`, messageData);
        if (requestGeneration !== generation) return false;
        updateConversation(id, (current) => ({ ...current, items: mergeMessages(current.items, [data]) }));
        return true;
      } catch (error) {
        if (requestGeneration === generation) errorToast(error);
        return false;
      } finally {
        if (requestGeneration === generation) {
          set(({ sendingByUser }) => ({ sendingByUser: { ...sendingByUser, [id]: false } }));
        }
      }
    },

    receiveMessage: ({ message, partner }, ownUserId) => {
      const existing = get().conversations[partner._id]?.items.some((item) => item._id === message._id);
      updateConversation(partner._id, (current) => ({ ...current, items: mergeMessages(current.items, [message]) }));
      addPartner(partner);
      if (!existing && message.senderId !== ownUserId && get().isSoundEnabled) {
        new Audio("/sounds/notification.mp3").play().catch(() => {});
      }
    },
  };
});
