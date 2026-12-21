# rinde-proxy in a small container. No dependencies: only Node's own modules.
# The Tracce key and the access codes come from the host's secret manager, never from this file or the image.
FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs ./
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787
USER node
EXPOSE 8787
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- "http://127.0.0.1:${PORT}/health" >/dev/null || exit 1
CMD ["node", "server.mjs"]
