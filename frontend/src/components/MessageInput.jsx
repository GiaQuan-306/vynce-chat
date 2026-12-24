import { useEffect, useRef, useState } from "react";
import useKeyboardSound from "../hooks/useKeyboardSound";
import { emptyDraft, useChatStore } from "../stores/useChatStore";
import toast from "react-hot-toast";
import { XIcon, ImageIcon, SendIcon } from "lucide-react";
import { readChatImage } from "../lib/readChatImage";

export const MessageInput = ({ userId }) => {
  const { playRandomKeyStrokeSound } = useKeyboardSound();
  const draft = useChatStore((state) => state.drafts[userId] ?? emptyDraft);
  const { isSoundEnabled, sendMessage, setDraft } = useChatStore();
  const sending = useChatStore((state) => Boolean(state.sendingByUser[userId]));
  const [readingImage, setReadingImage] = useState(false);
  const input = useRef(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (sending || readingImage || (!draft.text.trim() && !draft.image)) return;

    const clientMessageId = draft.clientMessageId ?? crypto.randomUUID();
    setDraft(userId, { clientMessageId });
    const sent = await sendMessage(userId, { text: draft.text.trim(), image: draft.image, clientMessageId });
    if (sent && useChatStore.getState().drafts[userId]?.clientMessageId === clientMessageId) {
      setDraft(userId, emptyDraft);
      if (input.current) input.current.value = "";
    }
  }

  async function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReadingImage(true);
    try {
      const image = await readChatImage(file);
      if (isMounted.current) setDraft(userId, { image });
    } catch (error) {
      if (isMounted.current) toast.error(error.message);
    } finally {
      if (isMounted.current) setReadingImage(false);
    }
  }

  return (
    <div className="shrink-0 border-t border-slate-700/50 p-3 sm:p-4">
      {draft.image && (
        <div className="relative mb-3 w-fit">
          <img src={draft.image} alt="Attachment preview" className="size-20 rounded-lg object-cover" />
          <button type="button" aria-label="Remove attachment" disabled={sending} onClick={() => setDraft(userId, { image: null })}
            className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-slate-800">
            <XIcon className="size-4" />
          </button>
        </div>
      )}
      <form onSubmit={submit} className="mx-auto flex max-w-3xl gap-2">
        <input
          aria-label="Message"
          value={draft.text}
          maxLength={2000}
          onChange={(event) => {
            setDraft(userId, { text: event.target.value });
            if (isSoundEnabled) playRandomKeyStrokeSound();
          }}
          className="min-w-0 flex-1 rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-2"
          placeholder="Type your message..."
        />
        <input type="file" accept="image/png,image/jpeg,image/webp" ref={input} onChange={chooseImage} className="hidden" />
        <button type="button" aria-label="Attach image" disabled={sending || readingImage} onClick={() => input.current?.click()}
          className="rounded-lg bg-slate-800/50 px-3 text-slate-300 disabled:opacity-50">
          <ImageIcon className="size-5" />
        </button>
        <button type="submit" aria-label={sending ? "Sending" : "Send message"}
          disabled={sending || readingImage || (!draft.text.trim() && !draft.image)}
          className="rounded-lg bg-cyan-700 px-3 text-white disabled:opacity-50">
          <SendIcon className="size-5" />
        </button>
      </form>
    </div>
  );
};
