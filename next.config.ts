import type { NextConfig } from "next";
const demo = process.env.FIRSTEARN_DEMO === "1";
const config: NextConfig = demo ? {
  distDir: ".next-demo",
  experimental: {proxyClientMaxBodySize:"32mb"},
  async rewrites() {
    return { beforeFiles: [{source:"/api/v1/:path*",destination:"http://127.0.0.1:4311/api/v1/:path*"}] };
  },
} : {};
export default config;
