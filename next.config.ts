import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 90 = mascote da hero (borda e granulação do material sem artefato de compressão)
    qualities: [75, 90],
  },
};

export default nextConfig;
