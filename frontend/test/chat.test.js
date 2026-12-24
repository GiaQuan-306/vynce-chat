import assert from "node:assert/strict";
import test from "node:test";
import { axiosInstance } from "../src/lib/axios.js";

Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: () => "false" }, configurable: true,
});

const { useChatStore } = await import("../src/stores/useChatStore.js");
const { useAuthStore } = await import("../src/stores/useAuthStore.js");

function fixture() {
  const chat = useChatStore.getState();
  chat.resetSession();
  const pending = new Map();
  axiosInstance.defaults.adapter = (config) => new Promise((resolve) => {
    pending.set(config.url, (data) => resolve({ config, data, status: 200, headers: {} }));
  });
  return { chat, pending };
}
const partner = (_id) => ({ _id });
const message = (_id, senderId) => ({ _id, senderId, receiverId: "owner" });
const page = (items, nextCursor = null) => ({ items, nextCursor });

test("older responses stay in their own conversation and realtime messages are merged once", async () => {
  const { chat, pending } = fixture();
  chat.setSelectedUser(partner("alice"));
  const first = chat.getMessagesByUserId("alice");
  chat.setSelectedUser(partner("bob"));
  const second = chat.getMessagesByUserId("bob");
  const received = { message: message("b2", "bob"), partner: partner("bob") };
  chat.receiveMessage(received, "owner");
  pending.get("/message/bob")(page([message("b1", "bob")]));
  await second;
  pending.get("/message/alice")(page([message("a1", "alice")]));
  await first;
  chat.receiveMessage(received, "owner");

  const state = useChatStore.getState();
  assert.equal(state.selectedUser._id, "bob");
  assert.deepEqual(state.conversations.bob.items.map((item) => item._id), ["b1", "b2"]);
  assert.deepEqual(state.conversations.alice.items.map((item) => item._id), ["a1"]);
  assert.equal(state.chats[0]._id, "bob");
});

test("reconnect uses the history cursor and merges missed messages with live events", async () => {
  const { chat } = fixture();
  const requests = [];
  let release;
  axiosInstance.defaults.adapter = (config) => {
    requests.push(config.params);
    const data = config.params.after === "a1" ? page([message("a2", "alice")], "a2")
      : config.params.after === "a2" ? page([message("a3", "alice")])
      : page([message("a1", "alice")]);
    if (config.params.after === "a1") {
      return new Promise((resolve) => { release = () => resolve({ config, data, status: 200 }); });
    }
    return Promise.resolve({ config, data, status: 200 });
  };
  await chat.getMessagesByUserId("alice");
  const sync = chat.getMessagesByUserId("alice", false, true);
  chat.receiveMessage({ message: message("a3", "alice"), partner: partner("alice") }, "owner");
  release();
  await sync;
  assert.deepEqual(requests, [{}, { after: "a1" }, { after: "a2" }]);
  assert.deepEqual(useChatStore.getState().conversations.alice.items.map((item) => item._id), ["a1", "a2", "a3"]);
});

test("logout clears drafts, old replies and a socket even while reconnecting", async () => {
  const { chat, pending } = fixture();
  chat.setSelectedUser(partner("alice"));
  chat.setDraft("alice", { text: "Draft" });
  chat.setDraft("bob", { text: "Separate draft" });
  const history = chat.getMessagesByUserId("alice");
  let disconnected = false;
  useAuthStore.setState({
    authUser: partner("owner"),
    socket: { connected: false, removeAllListeners() {}, disconnect() { disconnected = true; } },
  });

  const logout = useAuthStore.getState().logout();
  pending.get("/auth/logout")({});
  await logout;
  pending.get("/message/alice")(page([message("a1", "alice")]));
  await history;

  assert.equal(disconnected, true);
  assert.equal(useAuthStore.getState().socket, null);
  assert.equal(useChatStore.getState().selectedUser, null);
  assert.deepEqual(useChatStore.getState().drafts, {});
  assert.deepEqual(useChatStore.getState().conversations, {});
});
