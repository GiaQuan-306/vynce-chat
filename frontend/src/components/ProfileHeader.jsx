import { useRef } from "react";
import {
  LogOutIcon,
  VolumeOffIcon,
  Volume2Icon,
  Loader2Icon,
} from "lucide-react";
import { useAuthStore } from "../stores/useAuthStore";
import { useChatStore } from "../stores/useChatStore";
import { readChatImage } from "../lib/readChatImage";
import toast from "react-hot-toast";

const mouseClickSound = new Audio("/sounds/mouse-click.mp3");

export const ProfileHeader = () => {
  const { logout, authUser, updateProfile, isUpdatingProfile, isLoggingOut } = useAuthStore();
  const isOnline = useAuthStore((state) => state.onlineUsers.includes(state.authUser?._id));
  const { isSoundEnabled, toggleSound } = useChatStore();
  const fileInputRef = useRef(null);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const profilePic = await readChatImage(file);
      if (useAuthStore.getState().authUser === authUser) await updateProfile({ profilePic });
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="p-4 border-b border-slate-700/50">
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {/* AVATAR */}
          {isUpdatingProfile ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <div className={`avatar shrink-0 ${isOnline ? "online" : "offline"}`}>
              <button
                className="size-14 rounded-full overflow-hidden relative group"
                onClick={() => fileInputRef.current.click()}
              >
                <img
                  src={authUser.profilePic || "/avatar.png"}
                  alt="User avatar"
                  className="size-full object-cover"
                />

                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <span className="text-white text-xs">Change</span>
                </div>
              </button>

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          )}

          {/* USERNAME & ONLINE TEXT */}
          <div className="min-w-0">
            <h3 className="text-slate-200 font-medium text-base max-w-[180px] truncate">
              {authUser.fullName}
            </h3>

            <p className="text-slate-400 text-xs">{isOnline ? "Online" : "Offline"}</p>
          </div>
        </div>

        {/* BUTTONs */}
        <div className="ml-3 flex shrink-0 items-center gap-3">
          {/* LOGOUT BUTTON */}
          <button
            className="text-slate-400 hover:text-slate-200 transition-colors"
            onClick={logout}
            disabled={isLoggingOut}
            aria-label="Log out"
          >
            <LogOutIcon className="size-5" />
          </button>

          {/* SOUND TOGGLE BUTTON */}
          <button
            className="text-slate-400 hover:text-slate-200 transition-colors"
            aria-label="Toggle notification sound"
            aria-pressed={isSoundEnabled}
            onClick={() => {
              // play sound before toggle
              mouseClickSound.currentTime = 0; // reset to start
              mouseClickSound
                .play()
                .catch((error) => console.log("Audio play failed: ", error));
              toggleSound();
            }}
          >
            {isSoundEnabled ? (
              <Volume2Icon className="size-5" />
            ) : (
              <VolumeOffIcon className="size-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
