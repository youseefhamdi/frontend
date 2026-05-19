import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  output: isDev ? undefined : "export",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  allowedDevOrigins: ['localhost', '127.0.0.1', '192.168.1.10'],

  // Development proxy: route same-origin API calls to Django backend
  async rewrites() {
    return [
      { source: '/medical/:path*', destination: 'http://127.0.0.1:8000/api/v1/medical/:path*' },
      { source: '/auth/:path*', destination: 'http://127.0.0.1:8000/api/v1/auth/:path*' },
      { source: '/api/:path*', destination: 'http://127.0.0.1:8000/api/v1/:path*' },
      { source: '/dashboard/:path*', destination: 'http://127.0.0.1:8000/api/v1/dashboard/:path*' },
      { source: '/me/:path*', destination: 'http://127.0.0.1:8000/api/v1/me/:path*' },
      { source: '/admin/:path*', destination: 'http://127.0.0.1:8000/api/v1/admin/:path*' },
      { source: '/patients/:path*', destination: 'http://127.0.0.1:8000/api/v1/patients/:path*' },
      { source: '/pipeline/:path*', destination: 'http://127.0.0.1:8000/api/v1/pipeline/:path*' },
      { source: '/chat/:path*', destination: 'http://127.0.0.1:8000/api/v1/chat/:path*' },
      { source: '/attachments/:path*', destination: 'http://127.0.0.1:8000/api/v1/attachments/:path*' },
      { source: '/tenants/:path*', destination: 'http://127.0.0.1:8000/api/v1/tenants/:path*' },
      { source: '/rag/:path*', destination: 'http://127.0.0.1:8000/api/v1/rag/:path*' },
    ];
  },
};

export default nextConfig;
