import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pg is a Node library with optional native bindings. Keeping it out of the
  // bundle is what Vercel's own docs recommend for Postgres clients.
  serverExternalPackages: ["pg"],
};

export default nextConfig;
