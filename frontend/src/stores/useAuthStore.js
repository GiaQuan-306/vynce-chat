import { create } from "zustand";

export const useAuthStore = create((set) => ({
  authUser: { name: "", _id: "", age: "" },
  isLoggedIn: false,

  login: () => {
    set({ authUser: { name: "Quan", _id: 1, age: 20 }, isLoggedIn: true });
  },
}));
