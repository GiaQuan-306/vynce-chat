# 💬 Vynce

A modern **real-time chat application** built with a full-stack JavaScript architecture.

<p align="center">
  <a href="https://vynce-chat.onrender.com">Live Demo</a> •
  <a href="#features">Features</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#installation">Installation</a>
</p>

<p align="center">

![Node.js](https://img.shields.io/badge/backend-Node.js-green?style=for-the-badge&logo=node.js)
![React](https://img.shields.io/badge/frontend-React-blue?style=for-the-badge&logo=react)
![MongoDB](https://img.shields.io/badge/database-MongoDB-green?style=for-the-badge&logo=mongodb)
![Socket.IO](https://img.shields.io/badge/realtime-Socket.IO-black?style=for-the-badge&logo=socket.io)
![Render](https://img.shields.io/badge/deploy-Render-purple?style=for-the-badge&logo=render)

</p>

<p align="center">
  🚀 <b>Live Demo:</b> https://vynce-chat.onrender.com
</p>

📖 About The Project
---
Vynce is a full-stack real-time chat application that allows users to communicate instantly with a modern and responsive interface.

The project demonstrates how to build a secure and scalable chat system using modern web technologies including real-time communication, authentication, cloud media storage, and global state management.

It is designed as a portfolio-level full-stack project showcasing practical architecture used in modern web applications.

✨ Features
---
💬 Real-time messaging using WebSocket

🔐 Secure authentication with JWT

👤 User profile management

🖼 Profile image upload

☁️ Cloud-based image storage

⚡ Fast and responsive UI

🧠 Global state management

🛡 Rate limiting & bot protection

🍪 Secure cookie-based sessions

🧱 Tech Stack
---
### Backend

Node.js

Express.js

MongoDB

Mongoose

Socket.IO

jsonwebtoken

bcryptjs

Resend

Cloudinary

Arcjet

cookie-parser

dotenv

### Frontend

React

React Router

Axios

Zustand

Tailwind CSS

daisyUI

Lucide

🏗 Architecture Overview
---
    Frontend (React)
            │
            │ HTTP / WebSocket
            ▼
    Backend (Express + Socket.IO)
            │
            ▼
    Database (MongoDB)

    External Services
     ├── Cloudinary (image storage)
     ├── Resend (email service)
     └── Arcjet (security & rate limiting)

⚙️ Installation
---
### 1️⃣ Clone the repository
Use Node.js 24.5 or newer on the Node 24 LTS line, or Node.js 22.21 or newer on Node 22.

    git clone https://github.com/GiaQuan-306/vynce-chat.git
    cd vynce-chat

### 2️⃣ Install dependencies
Backend

    cd backend
    npm ci
  
Frontend

    cd frontend
    npm ci

### 3️⃣ Environment Variables

Create a .env file inside the backend directory.

Example:

    PORT=3000
    
    MONGODB_URI=
    
    NODE_ENV=development
    
    JWT_SECRET=
    
    CLIENT_URL=http://localhost:5173
    
    RESEND_KEY=
    
    EMAIL_FROM=
    EMAIL_FROM_NAME=
    
    CLOUDINARY_CLOUD_NAME=
    CLOUDINARY_API_KEY=
    CLOUDINARY_API_SECRET=
    
    ARCJET_KEY=
    ARCJET_ENV=development
    
### 4️⃣ Run the project
Start backend

    npm run dev
    
Start frontend

    npm run dev
    
🌐 Deployment
---
The application is deployed using: Render

Set the Render Node version to a supported release and set `CLIENT_URL` to the public origin. Sessions created before this update require a new login. Chat images uploaded after the update use authenticated Cloudinary delivery. Existing chat images keep their original URLs until those assets are migrated.

Live Demo: https://vynce-chat.onrender.com

⚠️ Note:
Render free services may sleep after inactivity, so the first request might take a few seconds to start.

📂 Project Structure
---
    vynce
    │
    ├── backend
    │   ├── controllers
    │   ├── models
    │   ├── routes
    │   ├── middleware
    |   ├── lib
    |   ├── emails
    │   └── server.js
    │
    ├── frontend
    │   ├── components
    |   ├── hooks
    |   ├── lib
    │   ├── pages
    │   ├── stores
    |   ├── index.css
    |   ├── main.jsx
    │   └── App.jsx
    │
    └── README.md
  
🚀 Future Improvements
---
Group chat support

Typing indicators

Message reactions

File sharing

Push notifications

Mobile optimization

📄 License
---
This project is licensed under the MIT License.

💡 Vynce was built as a learning project to explore modern full-stack architecture and real-time web applications.
