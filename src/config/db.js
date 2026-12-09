import mongoose from "mongoose";

function atlasQuerySuffix() {
  const params = new URLSearchParams();
  params.set("retryWrites", "true");
  params.set("w", "majority");
  const appName = process.env.MONGODB_APP_NAME?.trim() || "novasa-backend";
  params.set("appName", appName);
  const authSource = process.env.MONGODB_AUTH_SOURCE?.trim() || "admin";
  if (authSource) params.set("authSource", authSource);
  return params.toString();
}

/** Ensure Atlas URI targets MONGODB_DB (URI like ...mongodb.net/ often omits the db name). */
export function ensureDatabaseName(uri, dbName) {
  if (!dbName) return uri;
  const qIndex = uri.indexOf("?");
  const base = qIndex === -1 ? uri : uri.slice(0, qIndex);
  const query = qIndex === -1 ? "" : uri.slice(qIndex);
  const hostMarker = ".mongodb.net";
  const idx = base.indexOf(hostMarker);
  if (idx === -1) return uri;
  const afterHost = base.slice(idx + hostMarker.length);
  if (afterHost.length > 1) return uri;
  const normalized = base.replace(/\/?$/, "");
  return `${normalized}/${encodeURIComponent(dbName)}${query}`;
}

/** Full URI, or MONGODB_USER + MONGODB_PASSWORD (password may contain @ # % etc.). */
export function resolveMongoUri() {
  const dbName = process.env.MONGODB_DB?.trim();
  const direct = process.env.MONGODB_URI?.trim();
  if (direct && !direct.includes("<db_username>") && !direct.includes("<db_password>")) {
    const withDb = ensureDatabaseName(direct, dbName);
    if (withDb.includes("authSource=") && withDb.includes("retryWrites=")) return withDb;
    const sep = withDb.includes("?") ? "&" : "?";
    return `${withDb}${sep}${atlasQuerySuffix()}`;
  }

  const user = process.env.MONGODB_USER?.trim();
  const password = process.env.MONGODB_PASSWORD?.trim();
  if (!user || !password) {
    return direct || "";
  }

  const host = process.env.MONGODB_HOST?.trim() || "twinkliz.3histwf.mongodb.net";
  const path = dbName ? `/${encodeURIComponent(dbName)}?${atlasQuerySuffix()}` : `/?${atlasQuerySuffix()}`;

  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}${path}`;
}

export async function connectDb() {
  const uri = resolveMongoUri();
  if (!uri) {
    console.warn(
      "[api] MongoDB not configured — set MONGODB_URI or MONGODB_USER + MONGODB_PASSWORD in backend/.env",
    );
    return;
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("[api] Connected to MongoDB");
}
