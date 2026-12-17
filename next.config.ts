import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Comprovantes de pagamento (até 3 MB) são enviados pelo formulário de renovação.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
