/** @type {import('next').NextConfig} */
const nextConfig = {
  // 图片域名白名单配置
  images: {
    domains: ['localhost', 'via.placeholder.com'],
  },

  // Docker环境配置
  output: 'standalone',

  // 移除API代理配置（因为API已经在Next.js内部实现）
  // 如果您确实需要代理到外部API，请取消注释并修改以下配置
  /*
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        // 修改为您的实际后端API地址
        destination: 'http://your-backend-api.com/api/:path*',
      },
    ];
  },
  */
};

module.exports = nextConfig;
