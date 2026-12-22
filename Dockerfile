# [INPUT]: 构建上下文为 pnpm build 生成的 dist 目录。
# [OUTPUT]: 通过 Nginx 的 80 端口提供多入口静态站点。
# [POS]: 根路径跳转到 V3，保留历史版本与共享资源。
# [PROTOCOL]: Update this header on change, then check AGENTS.md
FROM nginx:alpine

LABEL org.opencontainers.image.title="blog-star-trail" \
      org.opencontainers.image.version="3.1"

COPY . /usr/share/nginx/html/
EXPOSE 80
