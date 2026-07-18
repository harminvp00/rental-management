# Enterprise Rental Management System

A production-ready, highly maintainable, and scalable enterprise ERP application for rental management.

## Project Structure

```text
Rental-Management-System/
├── client/          # Standalone React + Vite Frontend Application
├── server/          # Standalone Express + Prisma Node.js Backend Application
├── docs/            # Complete Architectural Specifications & Diagrams
│   └── ARCHITECTURE.md
├── README.md        # Project Overview & Getting Started Guide
├── .env.example     # Root Environment Variables Scaffolding
└── .gitignore       # System Git Ignore Specifications
```

## Technology Stack

### Frontend (`client/`)
- **Core**: React 18, JavaScript (ES Modules, JSX)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: Redux Toolkit
- **HTTP Client**: Axios
- **Form Management**: React Hook Form + Zod
- **UI Notifications**: React Hot Toast
- **Icons**: Lucide React

### Backend (`server/`)
- **Runtime & Framework**: Node.js, Express (ES Modules)
- **Database & ORM**: PostgreSQL, Prisma ORM
- **Authentication & Security**: JWT, bcryptjs, Helmet, CORS, Cookie Parser
- **Validation**: Zod
- **Performance & Utilities**: Compression, Multer, Nodemailer
- **Logging**: Pino Logger (`pino-http`)

## Getting Started

The client and server applications are completely decoupled and run independently.

### Frontend Setup

```bash
cd client
npm install
npm run dev
```

### Backend Setup

```bash
cd server
npm install
npx prisma generate
npm run dev
```

## Architecture Documentation

For complete enterprise architecture, dependency rules, layer responsibilities, circular dependency prevention strategies, and coding standards, refer to [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
