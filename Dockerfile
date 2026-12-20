FROM node:24-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN node scripts/app.mjs --build && chown -R node:node .next-app
RUN mkdir -p /data && chown node:node /data
USER node
ENV FIRSTEARN_DATA=/data FIRSTEARN_HOST=0.0.0.0 PORT=3200
EXPOSE 3200
CMD ["node","scripts/app.mjs"]
