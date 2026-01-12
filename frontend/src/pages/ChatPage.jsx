import { useAuthStore } from "../stores/useAuthStore";

function ChatPage() {
  const { authUser, isLoggedIn, login } = useAuthStore();

  return (
    <>
      <p>Chat Page</p>
    </>
  );
}

export default ChatPage;
