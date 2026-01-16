import { useChatStore } from "../stores/useChatStore";

export const ProfileHeader = () => {
  const { toggleSound } = useChatStore();

  return <p>ProfileHeader</p>;
};
