# 泰玩客 OP 系統 (Thai Player OP System)

## Overview

This is a comprehensive travel agency operations system built for "泰玩客旅行社" (Thai Player Travel Agency). The system is designed to streamline order management, customer data handling, and confirmation document generation. It features a modern web-based interface for creating and managing travel orders, with integrated Google Sheets synchronization and PDF/JPG export capabilities for professional confirmation documents.

The application serves as a complete order processing system where travel agents can input customer information, select trip packages, manage pricing, and generate professional confirmation documents automatically.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/UI components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and Chinese typography (Noto Sans TC)
- **State Management**: React Query (TanStack Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod schema validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful API with structured error handling and request/response logging
- **Middleware**: Custom logging middleware for API request tracking
- **Development**: Hot reload support with Vite integration in development mode

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Schema Management**: Drizzle Kit for migrations and schema management
- **In-Memory Fallback**: Memory-based storage implementation for development/testing
- **Session Storage**: PostgreSQL-based session storage with connect-pg-simple

### Core Data Models
- **Orders**: Complete travel booking records with customer details, trip information, pricing, and status tracking
- **Trips**: Predefined travel packages with codes, destinations, duration, and base pricing
- **Sheets Sync**: Google Sheets synchronization tracking with status and error logging

### Authentication and Authorization
- **Session Management**: Express session-based authentication
- **Security**: Basic session security with configurable cookie settings
- **User Context**: Simple user identification system for travel agents

### External Service Integrations

#### Google Sheets Integration
- **Purpose**: Synchronize order data with external spreadsheets for reporting and data sharing
- **Authentication**: Google Service Account with OAuth2 credentials
- **Functionality**: Automated data sync with error tracking and status monitoring
- **Configuration**: Environment-based credential management for secure API access

#### PDF Generation Service
- **Technology**: Puppeteer for server-side PDF generation
- **Features**: Custom HTML templates with Chinese typography support, professional document formatting
- **Export Options**: Both PDF and JPG format support for confirmation documents
- **Styling**: Tailored CSS for print-optimized travel confirmation documents

#### Development Tools Integration
- **Replit**: Specialized Replit development environment support with error overlay and cartographer plugins
- **Hot Reload**: Seamless development experience with file watching and automatic updates
- **Error Handling**: Development-specific error modals and debugging tools

### Configuration Management
- **Environment Variables**: Database URLs, Google API credentials, and service configurations
- **Build Configuration**: Separate development and production build processes
- **Path Aliases**: Organized import paths for components, utilities, and shared modules

### Design System
- **Component Library**: Comprehensive UI component system with consistent design tokens
- **Typography**: Chinese-optimized font stack with Noto Sans TC
- **Color System**: Professional travel agency branding with primary, secondary, and semantic color palettes
- **Responsive Design**: Mobile-first responsive layout with desktop optimization

The architecture prioritizes developer experience, type safety, and maintainability while providing a robust foundation for travel agency operations management.