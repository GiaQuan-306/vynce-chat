import { useChatStore } from "../stores/useChatStore";

export const ActiveTabSwitch = () => {
  const { activeTab, setActiveTab } = useChatStore();

  return <p>ActiveTabSwitch</p>;
};
