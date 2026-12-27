import mongoose from "mongoose";
import dns from "dns";

try {
  dns.setDefaultResultOrder?.("ipv4first");
  if (process.env.NODE_ENV === "development" && process.platform === "win32") {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
} catch (e) {}

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error("Missing MONGO_URI environment variable");
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null, lastPingAt: 0 };
}

// How often to verify the connection is truly alive (ms).
// MongoDB Atlas and serverless NAT gateways drop idle TCP sockets after 30-60s.
const PING_INTERVAL_MS = 30_000;
// Fail fast on dead half-open sockets instead of waiting for socketTimeoutMS.
const PING_TIMEOUT_MS = 2_500;

/**
 * Verifies the cached MongoDB connection is genuinely alive
 * by issuing a lightweight admin ping command with a short timeout.
 */
async function isConnectionAlive(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!cached.conn || cached.conn.readyState !== 1 || !cached.conn.db) return false;

    // Skip ping if we verified recently
    if (Date.now() - cached.lastPingAt < PING_INTERVAL_MS) return true;

    const pingPromise = cached.conn.db.admin().ping();
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("MongoDB ping timeout")), PING_TIMEOUT_MS);
    });

    await Promise.race([pingPromise, timeoutPromise]);
    cached.lastPingAt = Date.now();
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Force-close a stale connection so the next call creates a fresh one.
 */
export async function resetDBConnection(): Promise<void> {
  cached.conn = null;
  cached.promise = null;
  cached.lastPingAt = 0;
  try {
    await mongoose.disconnect();
  } catch {}
}

/**
 * Identifies transient MongoDB / network socket errors that justify resetting the connection.
 */
export function isTransientMongoError(err: any): boolean {
  if (!err) return false;
  const transientNames = new Set([
    "MongooseServerSelectionError",
    "MongoServerSelectionError",
    "MongoNetworkError",
    "MongoNetworkTimeoutError",
    "MongoNotConnectedError",
    "MongoPoolClearedError",
    "MongoTopologyClosedError",
    "MongoWaitQueueTimeoutError",
    "MongoExpiredSessionError",
  ]);
  if (transientNames.has(err.name)) return true;

  const transientCodes = new Set(["ECONNRESET", "ETIMEDOUT", "EPIPE", "ENOTFOUND", "ECONNREFUSED"]);
  if (transientCodes.has(err.code)) return true;

  const msg = typeof err.message === "string" ? err.message : "";
  if (
    msg.includes("buffering timed out") ||
    msg.includes("Client must be connected") ||
    msg.includes("Topology is closed") ||
    msg.includes("connection closed") ||
    msg.includes("socket hang up") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT")
  ) {
    return true;
  }

  return Boolean(mongoose.connection && mongoose.connection.readyState !== 1);
}

export async function connectDB() {
  // Fast path: connection is cached and recently verified alive
  if (cached.conn && cached.conn.readyState === 1) {
    if (Date.now() - cached.lastPingAt < PING_INTERVAL_MS) {
      return cached.conn;
    }

    // Verify the connection is actually alive, not just "readyState 1 with dead socket"
    const alive = await isConnectionAlive();
    if (alive) return cached.conn;

    // Connection is stale -- force reconnect
    console.warn("MongoDB connection stale (ping failed or timed out), forcing reconnect...");
    await resetDBConnection();
  }

  // If readyState is not 1 (disconnected/disconnecting), also force-clean
  if (cached.conn && cached.conn.readyState !== 1) {
    await resetDBConnection();
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: true,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      heartbeatFrequencyMS: 15000,
      family: 4,
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 30000,
    };

    cached.promise = mongoose
      .connect(MONGO_URI!, opts)
      .then((m) => {
        const conn = m.connection;
        if (!(conn as any).__oaListenersAttached) {
          (conn as any).__oaListenersAttached = true;
          const invalidatePing = () => {
            cached.lastPingAt = 0;
          };
          conn.on("disconnected", invalidatePing);
          conn.on("close", invalidatePing);
          conn.on("error", invalidatePing);
        }
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  try {
    const m = await cached.promise;
    cached.conn = m.connection;
    cached.lastPingAt = Date.now();
    return cached.conn;
  } catch (error: any) {
    cached.promise = null;
    cached.conn = null;
    cached.lastPingAt = 0;
    console.error("MongoDB Connection Error:", error.message || error);
    throw error;
  }
}