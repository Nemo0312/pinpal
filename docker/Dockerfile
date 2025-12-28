FROM node:20-bullseye
WORKDIR /app
RUN apt-get update && apt-get install -y watchman openjdk-17-jdk && rm -rf /var/lib/apt/lists/*
COPY package.json ./
RUN npm install
COPY . .
EXPOSE 8081
CMD ["npm", "start"]
