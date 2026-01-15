import { useAuthStore } from "../stores/useAuthStore";

function ChatPage() {
  const { isLoggingOut, logout } = useAuthStore();

  return (
    <div className="z-10">
      <p>Chat Page</p>
      <button
        onClick={logout}
        disabled={isLoggingOut}
        className="btn bg-red-700 text-white"
      >
        Logout
      </button>
    </div>
  );
}

export default ChatPage;
