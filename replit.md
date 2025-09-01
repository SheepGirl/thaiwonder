# 泰玩客 OP 系統 (Thai Player OP System)

## Overview

This is a comprehensive travel agency operations system designed for "泰玩客旅行社" (Thai Player Travel Agency). Its main purpose is to streamline order management, customer data handling, and confirmation document generation. The system features a modern web-based interface for creating and managing travel orders, with integrated Google Sheets synchronization and PDF/JPG export capabilities for professional confirmation documents. It aims to serve as a complete order processing system, enabling travel agents to efficiently input customer information, select trip packages, manage pricing, and automatically generate professional confirmation documents.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite
- **UI Library**: Shadcn/UI (built on Radix UI)
- **Styling**: Tailwind CSS with custom design tokens and Noto Sans TC typography
- **State Management**: React Query (TanStack Query) for server state
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful API with structured error handling
- **Development**: Hot reload support with Vite integration

### Data Storage Solutions
- **Primary Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Schema Management**: Drizzle Kit for migrations
- **Persistence**: All data persisted in PostgreSQL to prevent loss
- **Session Storage**: PostgreSQL-based session storage with `connect-pg-simple`

### Core Data Models
- **Orders**: Travel booking records
- **Trips**: Predefined travel packages
- **Sheets Sync**: Google Sheets synchronization tracking

### Authentication and Authorization
- **Session Management**: Express session-based authentication
- **Security**: Basic session security
- **User Context**: Simple user identification for travel agents

### Design System
- **Component Library**: Comprehensive UI component system
- **Typography**: Chinese-optimized font stack (Noto Sans TC)
- **Color System**: Professional branding color palettes
- **Responsive Design**: Mobile-first with desktop optimization

## External Dependencies

- **Google Sheets Integration**: Utilizes Google Service Account with OAuth2 for synchronizing order data.
- **PDF/JPG Generation Service**: Employs Puppeteer for server-side document generation, supporting custom HTML templates and Chinese typography.
- **Email Service**: Configured for Gmail for automated travel reminders.
- **Replit**: Used as the development environment, with specialized error overlay and cartographer plugins.