import type { NextConfig } from 'next';
import { imageHosts } from './src/lib/images';
const nextConfig: NextConfig = {
  images: {
    remotePatterns: imageHosts.map((hostname) => ({ protocol: 'https', hostname, port: '' })),
  },
};
export default nextConfig;
