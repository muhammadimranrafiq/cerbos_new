# Use an official lightweight Node image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of your project
COPY . .

# Expose your app port (change if different)
EXPOSE 3000

# Default command to start your app
CMD ["npm", "run", "start"]
