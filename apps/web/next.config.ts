import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@alp/algorithm-engine", "@alp/algorithms", "@alp/shared", "@alp/visualizer-contracts"],
};

export default nextConfig;
