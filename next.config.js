/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  experimental: {
    // Les affiches des formations (5 Mo maximum) sont envoyées depuis l'espace admin.
    serverActions: { bodySizeLimit: '6mb' },
  },
}

module.exports = nextConfig
