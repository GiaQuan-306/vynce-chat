import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { useChatStore } from "./useChatStore.js";

let sessionGeneration = 0;
let authCheck;

function clearSession(set, get) {
  sessionGeneration++;
  const { socket } = get();
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }
  useChatStore.getState().resetSession();
  set({ authUser: null, socket: null, onlineUsers: [], isUpdatingProfile: false });
}

function authError(error) {
  toast.error(error?.response?.data?.message || "Something went wrong");
}

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isCheckingAuth: true,
  isSigningUp: false,
  isLoggingIn: false,
  isLoggingOut: false,
  isUpdatingProfile: false,
  socket: null,
  onlineUsers: [],
  clearSession: () => clearSession(set, get),

  checkAuth: () => {
    if (authCheck) return authCheck;
    const generation = sessionGeneration;
    authCheck = axiosInstance.get("/auth/check").then(({ data }) => {
      if (generation !== sessionGeneration) return;
      set({ authUser: data });
      get().connectSocket();
    }).catch((error) => {
      if (generation !== sessionGeneration) return;
      if (error.response?.status === 401) clearSession(set, get);
      else authError(error);
    }).finally(() => {
      authCheck = null;
      set({ isCheckingAuth: false });
    });

    return authCheck;
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const response = await axiosInstance.post("/auth/signup", data);
      clearSession(set, get);
      set({ authUser: response.data });
      get().connectSocket();
    } catch (error) {
      authError(error);
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const response = await axiosInstance.post("/auth/login", data);
      clearSession(set, get);
      set({ authUser: response.data });
      get().connectSocket();
    } catch (error) {
      authError(error);
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    if (get().isLoggingOut) return;
    set({ isLoggingOut: true });
    try {
      await axiosInstance.post("/auth/logout");
      clearSession(set, get);
    } catch (error) {
      authError(error);
    } finally {
      set({ isLoggingOut: false });
    }
  },

  updateProfile: async (data) => {
    if (get().isUpdatingProfile) return;
    const generation = sessionGeneration;
    set({ isUpdatingProfile: true });
    try {
      const response = await axiosInstance.put("/auth/update-profile", data);
      if (generation !== sessionGeneration) return;
      set({ authUser: response.data });
      toast.success("Profile avatar updated");
    } catch (error) {
      if (generation === sessionGeneration && error.response?.status !== 401) authError(error);
    } finally {
      if (generation === sessionGeneration) set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const { authUser, socket: existing } = get();
    if (!authUser || existing?.connected || existing?.active) return;
    existing?.removeAllListeners();

    const socket = io({ withCredentials: true, autoConnect: false });
    set({ socket });
    socket.on("getOnlineUsers", (onlineUsers) => set({ onlineUsers }));
    socket.on("newMessage", (event) => useChatStore.getState().receiveMessage(event, authUser._id));
    socket.on("sessionReady", () => {
      const { getChatPartners, selectedUser, getMessagesByUserId } = useChatStore.getState();
      getChatPartners();
      if (selectedUser) getMessagesByUserId(selectedUser._id, false, true);
    });
    socket.on("disconnect", (reason) => {
      set({ onlineUsers: [] });
      if (reason === "io server disconnect" && !get().isLoggingOut) get().checkAuth();
    });
    socket.on("connect_error", (error) => {
      if (error.message === "Unauthorized") get().checkAuth();
    });
    socket.connect();
  },
}));

axiosInstance.interceptors.request.use((config) => {
  config.sessionGeneration = sessionGeneration;
  return config;
}, undefined, { synchronous: true });

axiosInstance.interceptors.response.use(undefined, (error) => {
  const { config, response } = error;
  if (response?.status === 401 && config?.sessionGeneration === sessionGeneration &&
      (config.url?.startsWith("/message/") || config.url === "/auth/update-profile")) {
    useAuthStore.getState().clearSession();
  }
  return Promise.reject(error);
});
