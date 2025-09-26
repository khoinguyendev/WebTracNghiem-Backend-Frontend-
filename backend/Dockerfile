# Sử dụng Node.js v22.15.0
FROM node:22.15.0-alpine

# Tạo thư mục app trong container
WORKDIR /usr/src/app

# Copy file package trước để tối ưu cache
COPY package*.json ./

# Cài dependencies
RUN npm install --legacy-peer-deps

# Copy toàn bộ code
COPY . .

# Build ứng dụng NestJS
RUN npm run build

# Expose port NestJS (mặc định 3000)
EXPOSE 3000

# Lệnh khởi chạy app
CMD ["npm", "run", "start:prod"]
