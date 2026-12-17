import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-secret";
const { default: app } = await import("../src/app.js");

const PASSWORD = "password123";
let mongo;
let server;
let baseUrl;

const call = async (method, path, { body, cookie } = {}) => {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body && JSON.stringify(body),
  });
  return {
    status: response.status,
    json: await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    setCookie: response.headers.get("set-cookie"),
  };
};

const signup = async (firstName, extra = {}) => {
  const response = await call("POST", "/auth/signup", {
    body: {
      firstName,
      lastName: "Test",
      email: `${firstName}@example.com`,
      password: PASSWORD,
      ...extra,
    },
  });
  return { ...response, id: response.json.user?._id };
};

const send = (from, to, status = "interested") =>
  call("POST", `/request/send/${status}/${to.id}`, { cookie: from.cookie });

const review = (user, requestId, status = "accepted") =>
  call("POST", `/request/review/${status}/${requestId}`, {
    cookie: user.cookie,
  });

const firstNames = (response) =>
  response.json.data.map((user) => user.firstName).sort();

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Promise.all(
    Object.values(mongoose.models).map((m) => m.deleteMany({})),
  );
});

describe("auth", () => {
  test("signup logs the user in with an HTTP-only cookie", async () => {
    const akshay = await signup("Akshay");
    assert.equal(akshay.status, 201);
    assert.match(akshay.setCookie, /HttpOnly/);
    assert.match(akshay.setCookie, /SameSite=Strict/);
    assert.equal(akshay.json.user.password, undefined);
  });

  test("passwords are stored hashed", async () => {
    const akshay = await signup("Akshay");
    const user = await mongoose.models.User.findById(akshay.id).select(
      "+password",
    );
    assert.match(user.password, /^\$2b\$/);
  });

  test("signup rejects an email that is already used", async () => {
    await signup("Akshay");
    const again = await signup("Other", { email: "AKSHAY@example.com" });
    assert.equal(again.status, 400);
  });

  test("signup rejects invalid data", async () => {
    for (const extra of [
      { email: "not-an-email" },
      { password: "123" },
      { age: 10 },
      { firstName: 123 },
      { gender: "unknown" },
    ]) {
      const response = await signup("Akshay", extra);
      assert.equal(response.status, 400, JSON.stringify(extra));
    }
  });

  test("login works only with the correct password", async () => {
    await signup("Akshay");
    const email = "akshay@example.com";
    const good = await call("POST", "/auth/login", {
      body: { email, password: PASSWORD },
    });
    const bad = await call("POST", "/auth/login", {
      body: { email, password: "wrong-password" },
    });
    assert.equal(good.status, 200);
    assert.ok(good.cookie);
    assert.equal(bad.status, 400);
    assert.equal(bad.cookie, undefined);
  });

  test("protected routes reject missing and fake tokens", async () => {
    for (const path of ["profile", "requests", "connections", "feed"]) {
      const missing = await call("GET", `/user/${path}`);
      const fake = await call("GET", `/user/${path}`, { cookie: "token=fake" });
      assert.equal(missing.status, 401, path);
      assert.equal(fake.status, 401, path);
    }
  });
});

describe("profile", () => {
  test("updates allowed fields", async () => {
    const akshay = await signup("Akshay");
    const response = await call("PATCH", "/user/profile", {
      cookie: akshay.cookie,
      body: { about: "Full stack", skills: ["Node.js"] },
    });
    assert.equal(response.status, 200);
    assert.equal(response.json.user.about, "Full stack");
  });

  test("blocks protected fields", async () => {
    const akshay = await signup("Akshay");
    for (const body of [
      { password: "hacked1" },
      { email: "new@example.com" },
      { isAdmin: true },
      {},
    ]) {
      const response = await call("PATCH", "/user/profile", {
        cookie: akshay.cookie,
        body,
      });
      assert.equal(response.status, 400, JSON.stringify(body));
    }
  });

  test("deleting an account also removes its requests", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    const { json } = await send(akshay, priya);
    await review(priya, json.data._id);
    const deleted = await call("DELETE", "/user/account", {
      cookie: priya.cookie,
    });
    const connections = await call("GET", "/user/connections", {
      cookie: akshay.cookie,
    });
    assert.equal(deleted.status, 200);
    assert.equal(connections.status, 200);
    assert.deepEqual(connections.json.data, []);
    assert.equal(await mongoose.models.ConnectionRequest.countDocuments(), 0);
  });
});

describe("connection requests", () => {
  test("blocks duplicate and reverse requests", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    assert.equal((await send(akshay, priya)).status, 201);
    assert.equal((await send(akshay, priya)).status, 409);
    assert.equal((await send(priya, akshay)).status, 409);
  });

  test("saves only one of two simultaneous requests", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    const responses = await Promise.all([
      send(akshay, priya),
      send(akshay, priya),
    ]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  });

  test("rejects invalid requests", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    const missing = { id: new mongoose.Types.ObjectId().toString() };
    assert.equal((await send(akshay, akshay)).status, 400);
    assert.equal((await send(akshay, priya, "accepted")).status, 400);
    assert.equal((await send(akshay, { id: "hello" })).status, 400);
    assert.equal((await send(akshay, missing)).status, 404);
  });

  test("only the receiver can review, and only once", async () => {
    const [akshay, priya, rahul] = [
      await signup("Akshay"),
      await signup("Priya"),
      await signup("Rahul"),
    ];
    const { json } = await send(akshay, priya);
    const id = json.data._id;
    assert.equal((await review(akshay, id)).status, 404);
    assert.equal((await review(rahul, id)).status, 404);
    assert.equal((await review(priya, id)).status, 200);
    assert.equal((await review(priya, id, "rejected")).status, 404);
  });

  test("an ignored request cannot be accepted", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    const { json } = await send(akshay, priya, "ignored");
    assert.equal((await review(priya, json.data._id)).status, 404);
  });

  test("pending requests show the sender without private data", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    await send(akshay, priya);
    const { json } = await call("GET", "/user/requests", {
      cookie: priya.cookie,
    });
    assert.equal(json.data.length, 1);
    assert.equal(json.data[0].fromUserId.firstName, "Akshay");
    assert.equal(json.data[0].fromUserId.email, undefined);
    assert.equal(json.data[0].fromUserId.password, undefined);
  });

  test("both people see each other after accepting", async () => {
    const [akshay, priya] = [await signup("Akshay"), await signup("Priya")];
    const { json } = await send(akshay, priya);
    await review(priya, json.data._id);
    const forAkshay = await call("GET", "/user/connections", {
      cookie: akshay.cookie,
    });
    const forPriya = await call("GET", "/user/connections", {
      cookie: priya.cookie,
    });
    assert.deepEqual(firstNames(forAkshay), ["Priya"]);
    assert.deepEqual(firstNames(forPriya), ["Akshay"]);
  });
});

describe("feed", () => {
  test("hides the user and everyone they have a request with", async () => {
    const [akshay, priya, sara] = [
      await signup("Akshay"),
      await signup("Priya"),
      await signup("Sara"),
    ];
    await signup("Dev");
    await send(akshay, priya);
    await send(sara, akshay, "ignored");
    const feed = await call("GET", "/user/feed", { cookie: akshay.cookie });
    assert.deepEqual(firstNames(feed), ["Dev"]);
    assert.equal(feed.json.data[0].email, undefined);
  });

  test("splits users into pages and caps the limit", async () => {
    const akshay = await signup("Akshay");
    for (const name of ["Priya", "Rahul", "Sara"]) await signup(name);
    const get = (query) =>
      call("GET", `/user/feed?${query}`, { cookie: akshay.cookie });
    const first = await get("page=1&limit=2");
    const second = await get("page=2&limit=2");
    assert.deepEqual(
      [...firstNames(first), ...firstNames(second)].sort(),
      ["Priya", "Rahul", "Sara"],
    );
    assert.equal((await get("limit=9999")).json.limit, 50);
  });
});

// Keep last: it uses up the login attempts for this test run
test("login is rate limited", async () => {
  let response;
  for (let i = 0; i < 11; i++) {
    response = await call("POST", "/auth/login", { body: {} });
  }
  assert.equal(response.status, 429);
});
