import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Self-contained build for the Docker image (ADR-007).
  output: 'standalone',
}

export default nextConfig
