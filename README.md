# College Attendance Management System

A full-stack web application built with the MERN stack (MongoDB, Express, React, Node.js) and standard JavaScript.

## Features
- **Role-based Access**: Admin, Teacher, and Student portals.
- **Admin**: Manage Users (Teachers/Students), Subjects, and Batches.
- **Teacher**: Mark attendance for assigned batches and subjects.
- **Student**: View personalized attendance history with dates and P/A status.

## Tech Stack
- **Frontend**: React, Vite, JavaScript (JSX), Tailwind CSS, Axios, React Router.
- **Backend**: Node.js, Express, MongoDB, Mongoose, JWT, Bcrypt.

## Getting Started

### Prerequisites
- Node.js installed
- MongoDB installed and running locally (`mongodb://localhost:27017/attendance-system`)

### Backend Setup
1. Navigate to the `backend` folder.
2. Install dependencies: `npm install`
3. Create a `.env` file (one is already provided with defaults).
4. Start the development server: `npm run dev`

### Frontend Setup
1. Navigate to the `frontend` folder.
2. Install dependencies: `npm install`
3. Start the Vite dev server: `npm run dev`

## Initial Setup (Creating an Admin)
By default, you can register any user using the `/api/auth/register` endpoint.
To create the first admin, you can use a tool like Postman to POST to `http://localhost:5000/api/auth/register` with:
```json
{
  "name": "Admin User",
  "email": "admin@college.edu",
  "password": "adminpassword",
  "role": "admin"
}
```
Once registered, log in through the web UI to start managing the system.