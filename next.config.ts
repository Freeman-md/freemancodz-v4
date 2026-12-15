import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    incomingRequests: {
      ignore: [
        /^\/workflows\/study-abroad\/?(?:\?|$)/,
        /^\/services\/(?:assessment\/book|shopping-assistant)\/?(?:\?|$)/,
      ],
    },
  },
};

export default nextConfig;
