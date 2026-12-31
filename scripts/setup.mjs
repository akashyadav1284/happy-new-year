#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const ENV_LOCAL_PATH = path.join(ROOT, ".env.local");

function parseEnvFile(text) {
  const map = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    map.set(key, val);
  }
  return map;
}

function hashSecret(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function generateReadableSecret(prefix, bytes = 6) {
  return `${prefix}-${crypto.randomBytes(bytes).toString("hex")}`;
}

async function main() {
  console.log("\n♡ Our Universe 2027 — Local Setup ♡\n");

  // 1. Check dependencies
  let mongoose;
  let dotenv;
  try {
    mongoose = (await import("mongoose")).default;
    dotenv = await import("dotenv");
  } catch {
    console.error(
      "Missing required dependencies (mongoose / dotenv). Run `npm install` first."
    );
    process.exit(1);
  }

  // 2. Ensure .env.local exists and generate ONLY missing secrets
  const existingText = fs.existsSync(ENV_LOCAL_PATH)
    ? fs.readFileSync(ENV_LOCAL_PATH, "utf8")
    : "";
  const envMap = parseEnvFile(existingText);

  let changed = false;
  const newlyGenerated = [];

  if (!envMap.has("MONGODB_URI")) {
    envMap.set("MONGODB_URI", process.env.MONGODB_URI || "");
    changed = true;
  }

  if (!envMap.get("SESSION_SECRET")) {
    envMap.set("SESSION_SECRET", crypto.randomBytes(32).toString("hex"));
    newlyGenerated.push("SESSION_SECRET");
    changed = true;
  }

  if (!envMap.get("ADMIN_INITIAL_PASSWORD")) {
    const pw = generateReadableSecret("akash-admin", 5);
    envMap.set("ADMIN_INITIAL_PASSWORD", pw);
    newlyGenerated.push(`ADMIN_INITIAL_PASSWORD (written to .env.local)`);
    changed = true;
  }

  if (!envMap.get("GUEST_INITIAL_CODE")) {
    const code = generateReadableSecret("universe-2027", 3);
    envMap.set("GUEST_INITIAL_CODE", code);
    newlyGenerated.push(`GUEST_INITIAL_CODE (written to .env.local)`);
    changed = true;
  }

  if (changed || !fs.existsSync(ENV_LOCAL_PATH)) {
    const orderedKeys = [
      "MONGODB_URI",
      "SESSION_SECRET",
      "ADMIN_INITIAL_PASSWORD",
      "GUEST_INITIAL_CODE",
    ];
    const lines = [];
    for (const k of orderedKeys) {
      lines.push(`${k}=${envMap.get(k) ?? ""}`);
    }
    for (const [k, v] of envMap.entries()) {
      if (!orderedKeys.includes(k)) {
        lines.push(`${k}=${v}`);
      }
    }
    fs.writeFileSync(ENV_LOCAL_PATH, `${lines.join("\n")}\n`, "utf8");
    console.log("✔ Updated .env.local without overwriting existing values.");
    if (newlyGenerated.length > 0) {
      console.log(`  Generated: ${newlyGenerated.join(", ")}`);
    }
  } else {
    console.log("✔ Existing .env.local preserved.");
  }

  dotenv.config({ path: ENV_LOCAL_PATH });

  // 3. Build local asset manifest
  console.log("• Scanning local assets/ folders...");
  execSync("node scripts/generate-assets-manifest.mjs", { stdio: "inherit" });

  // 4. Validate MongoDB connectivity & initialize Admin / Settings if URI is provided
  const mongoUri = (process.env.MONGODB_URI || "").trim();
  if (!mongoUri) {
    console.log(
      "\nℹ MONGODB_URI is currently empty in .env.local.\n" +
        "  Paste your MongoDB Atlas connection string into .env.local and run `npm run setup` again\n" +
        "  to test database connectivity and seed initial credentials.\n"
    );
    return;
  }

  console.log("• Testing MongoDB Atlas connection...");
  try {
    await mongoose.connect(mongoUri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
    });
    console.log("✔ Connected to MongoDB Atlas.");

    const db = mongoose.connection.db;
    const collectionsToEnsure = [
      "Admin",
      "WebsiteSettings",
      "Memories",
      "LoveLetters",
      "QuizQuestions",
      "QuizResponses",
      "PersonalReplies",
      "Wishes",
      "ScratchCards",
      "OpenWhenLetters",
      "GiftMessages",
      "BucketList",
      "GameResponses",
      "Notifications",
    ];

    const existingCols = new Set(
      (await db.listCollections().toArray()).map((c) => c.name)
    );
    for (const colName of collectionsToEnsure) {
      if (!existingCols.has(colName)) {
        await db.createCollection(colName);
      }
    }

    const adminCol = db.collection("Admin");
    const adminCount = await adminCol.countDocuments();
    if (adminCount === 0 && process.env.ADMIN_INITIAL_PASSWORD) {
      await adminCol.insertOne({
        username: "admin",
        passwordHash: hashSecret(process.env.ADMIN_INITIAL_PASSWORD.trim()),
        updatedAt: new Date(),
      });
      console.log("✔ Seeded initial Admin account from .env.local.");
    } else {
      console.log("✔ Admin credentials already present (not overwritten).");
    }

    const settingsCol = db.collection("WebsiteSettings");
    const existingSettings = await settingsCol.findOne({ key: "primary" });
    if (existingSettings && !existingSettings.guestCodeHash && process.env.GUEST_INITIAL_CODE) {
      await settingsCol.updateOne(
        { key: "primary" },
        {
          $set: {
            guestCodeHash: hashSecret(process.env.GUEST_INITIAL_CODE.trim()),
            updatedAt: new Date(),
          },
        }
      );
    }

    console.log(
      "✔ MongoDB collections ready. Remaining default Phase 1–3 content auto-seeds cleanly on first request without overwriting existing data.\n"
    );
  } catch (err) {
    console.error("✖ MongoDB connection failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

main();
