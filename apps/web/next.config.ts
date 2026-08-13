import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../.."),

  transpilePackages: ["@alp/algorithm-engine", "@alp/algorithms", "@alp/shared", "@alp/visualizer-contracts"],
};

export default nextConfig;
