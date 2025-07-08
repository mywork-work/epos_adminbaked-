# Use official Node.js image
FROM node:18

# Set working directory inside the container
WORKDIR /app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install

# Copy rest of the code
COPY . .

# Expose port (adjust if your app runs on a different one)
EXPOSE 8081

# Start the app
CMD ["node", "server.js"]
