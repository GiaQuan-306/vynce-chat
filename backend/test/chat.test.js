import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Message from "../src/models/Message.js";
import Session from "../src/models/Session.js";

Object.assign(process.env, {
  JWT_SECRET: randomBytes(32).toString("hex"),
  CLOUDINARY_CLOUD_NAME: "fixture",
  CLOUDINARY_API_KEY: "fixture",
  CLOUDINARY_API_SECRET: "fixture",
  RESEND_KEY: "re_fixture",
});

const { login, logout } = await import("../src/controllers/auth.controller.js");
const { getMessageByUserId, getMessageImage, sendMessage } = await import("../src/controllers/message.controller.js");
const { protectRoute } = await import("../src/middlewares/auth.middleware.js");
const { decodeImage } = await import("../src/lib/imageUpload.js");

function response() {
  return {
    statusCode: 200, body: null, cookies: {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    cookie(name, value) { this.cookies[name] = value; return this; },
    clearCookie(name) { this.cookies[name] = null; return this; },
  };
}

test("schemas require essential fields and account responses omit the password", async (t) => {
  await assert.rejects(new User().validate(), (error) => {
    assert.deepEqual(Object.keys(error.errors).sort(), ["email", "fullName", "password"]);
    return true;
  });
  await assert.rejects(new Message().validate(), (error) => {
    assert.deepEqual(Object.keys(error.errors).sort(), ["receiverId", "senderId"]);
    return true;
  });
  assert.equal(User.schema.path("password").options.select, false);

  const email = "example@example.invalid";
  const password = "fixture-example-password";
  const user = new User({ email, password: await bcrypt.hash(password, 4), fullName: "Example" });
  t.mock.method(User, "findOne", (filter) => {
    assert.deepEqual(filter, { email });
    return { select(fields) { assert.equal(fields, "+password"); return user; } };
  });
  t.mock.method(Session, "create", async () => {});
  const res = response();
  await login({ body: { email: " Example@Example.Invalid ", password } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.email, email);
  assert.ok(res.cookies.jwt);
  assert.equal(Object.hasOwn(res.body, "password"), false);
});

test("expired, invalidated and logged-out sessions do not authorize requests", async (t) => {
  const userId = String(new mongoose.Types.ObjectId());
  const sessionId = "fixture-session";
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { jwtid: sessionId, expiresIn: "1h" });
  const expired = jwt.sign({ userId }, process.env.JWT_SECRET, { jwtid: sessionId, expiresIn: -1 });
  let active = true;
  t.mock.method(Session, "exists", async () => active);
  t.mock.method(Session, "deleteOne", async () => { active = false; });
  t.mock.method(User, "findById", async () => ({ _id: userId }));

  const expiredRes = response();
  await protectRoute({ cookies: { jwt: expired } }, expiredRes, () => assert.fail("expired session"));
  assert.equal(expiredRes.statusCode, 401);

  let authorized = false;
  await protectRoute({ cookies: { jwt: token } }, response(), () => { authorized = true; });
  assert.equal(authorized, true);

  const logoutRes = response();
  await logout({ cookies: { jwt: token } }, logoutRes);
  assert.equal(logoutRes.cookies.jwt, null);

  const revoked = response();
  await protectRoute({ cookies: { jwt: token } }, revoked, () => assert.fail("revoked session"));
  assert.equal(revoked.statusCode, 401);
});

test("image input accepts supported encoded content and rejects other sources and types", () => {
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jEXsAAAAASUVORK5CYII=";
  assert.ok(Buffer.isBuffer(decodeImage(png)));
  assert.equal(decodeImage("attachment.png"), null);
  assert.equal(decodeImage("https://example.invalid/attachment.png"), null);
  assert.equal(decodeImage(png.replace("image/png", "image/jpeg")), null);
  assert.equal(decodeImage("data:image/png;base64," + "A".repeat(7_000_000)), null);
});

test("history limits the query and scopes it to the authenticated participant", async (t) => {
  const owner = new mongoose.Types.ObjectId();
  const other = new mongoose.Types.ObjectId().toString();
  const items = Array.from({ length: 51 }, () => ({ _id: new mongoose.Types.ObjectId(), senderId: owner, receiverId: other })).reverse();

  t.mock.method(Message, "find", (filter) => {
    assert.deepEqual(filter.$or, [{ senderId: owner, receiverId: other }, { senderId: other, receiverId: owner }]);
    return {
      sort(sortBy) { assert.deepEqual(sortBy, { _id: -1 }); return this; },
      limit(limit) { assert.equal(limit, 51); return this; },
      async lean() { return items; },
    };
  });
  const res = response();
  await getMessageByUserId({ params: { id: other }, query: {}, user: { _id: owner } }, res);
  assert.equal(res.body.items.length, 50);
  assert.equal(res.body.items[0]._id, res.body.nextCursor);
  assert.equal(res.body.items.at(-1)._id, items[0]._id);
});

test("image lookup requires the caller to be a chat participant", async (t) => {
  const owner = new mongoose.Types.ObjectId();
  const id = new mongoose.Types.ObjectId().toString();
  t.mock.method(Message, "findOne", (filter) => {
    assert.deepEqual(filter, { _id: id, $or: [{ senderId: owner }, { receiverId: owner }] });
    return { select() { return this; }, async lean() { return null; } };
  });
  const res = response();
  await getMessageImage({ params: { id }, user: { _id: owner } }, res);
  assert.equal(res.statusCode, 404);
});

test("retrying a saved message returns the original message without writing again", async (t) => {
  const senderId = new mongoose.Types.ObjectId();
  const receiverId = new mongoose.Types.ObjectId();
  const clientMessageId = "46a793ce-bd3d-46e7-88b4-ff392791ca7f";
  const saved = { _id: new mongoose.Types.ObjectId(), senderId, receiverId, text: "Hello" };
  t.mock.method(Message, "findOne", async (filter) => {
    assert.deepEqual(filter, { senderId, clientMessageId });
    return saved;
  });
  t.mock.method(Message, "create", () => assert.fail("duplicate write"));
  const res = response();

  await sendMessage({
    user: { _id: senderId },
    params: { id: String(receiverId) },
    body: { text: "Hello", clientMessageId },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body._id, saved._id);
});
