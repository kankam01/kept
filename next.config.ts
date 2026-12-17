import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module: it must be loaded by Node at runtime,
  // not bundled by Next. Keeping it external is what makes it work on Windows.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
