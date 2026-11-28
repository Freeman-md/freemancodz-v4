import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    incomingRequests: {
      ignore: [/^\/workflows\/study-abroad\/?(?:\?|$)/],
    },
  },
};

export default nextConfig;
