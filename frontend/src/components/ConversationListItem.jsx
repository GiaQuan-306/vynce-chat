import { useAuthStore } from "../stores/useAuthStore";
import { useChatStore } from "../stores/useChatStore";

export function ConversationListItem({ user }) {
  const isOnline = useAuthStore((state) => state.onlineUsers.includes(user._id));
  const { selectedUser, setSelectedUser } = useChatStore();
  const selected = selectedUser?._id === user._id;

  return (
    <button type="button" aria-pressed={selected} onClick={() => setSelectedUser(user)}
      className={`flex w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-cyan-500/20 ${selected ? "bg-cyan-500/20" : "bg-cyan-500/10"}`}>
      <span className={`avatar ${isOnline ? "online" : "offline"} shrink-0`}>
        <span className="size-10 overflow-hidden rounded-full">
          <img src={user.profilePic || "/avatar.png"} alt="" />
        </span>
      </span>
      <span className="truncate font-medium text-slate-200">{user.fullName}</span>
    </button>
  );
}
