# PenCom Enterprise Assistant

## Overview
PenCom Enterprise Assistant is a full-stack web application for the National Pension Commission (PenCom), featuring an AI-powered, multi-departmental chatbot. It supports diverse queries across HR, Finance, IT, Operations, and Legal departments. Key capabilities include role-based access control, intent-level authorization, context-aware responses, and data masking/redaction for enterprise-level security. The vision is to provide a comprehensive, secure, and intelligent assistant for enterprise operations, enhancing efficiency and compliance.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Achievements (January 2025)
- ✅ **Comprehensive RBAC System**: 37 permissions, 5 roles, JWT authentication with session management
- ✅ **Personalized User Onboarding**: Role-based onboarding flows with 17 specialized steps
- ✅ **Authentication Working**: All user accounts operational with secure login system
- ✅ **Database Schema Complete**: All RBAC and onboarding tables properly configured
- ✅ **User Management Feature**: Complete CRUD operations for users, roles, and permissions with modern UI
- ✅ **Professional Navigation Structure**: Administration menu professionally organized with collapsible sub-categories:
  - Overview & Analytics (Dashboard, Reports)
  - User Management (User Management, Intent Authorization)
  - Security & Privacy (Security Settings, AI Redaction)
  - **Data Management** ↩️ (Collapsible sub-category with External Sources, Database Sources, Data Integration)
  - Automation & Workflows (Integration Management, Workflow Management)

## System Architecture
The application follows a clean separation of concerns with a React frontend and an Express backend, sharing a common schema for type safety.

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query (React Query)
- **Routing**: Wouter

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with ESM modules
- **Database**: PostgreSQL with Drizzle ORM, using Neon for serverless PostgreSQL
- **File Upload**: Multer
- **AI Integration**: Azure OpenAI API

### Key Architectural Decisions
- **Database Choice**: PostgreSQL for robust relational data handling and full-text search.
- **ORM Selection**: Drizzle ORM for type safety and SQL-like query building.
- **AI Integration**: Azure OpenAI API for natural language processing, policy interpretation, and advanced features like redaction and summarization.
- **State Management**: TanStack Query for efficient server state caching and synchronization.
- **Component Library**: shadcn/ui for consistent, accessible UI components.
- **File Structure**: Monorepo with shared schema between client and server.
- **Storage Strategy**: Persistent PostgreSQL database storage for all data.
- **UI/UX Decisions**: Redesigned for a simplified, minimalistic aesthetic with a clean white background, subtle gray borders, and a card-based design, moving away from complex gradients.
- **Security**: Implemented comprehensive Role-Based Access Control (RBAC) with bcrypt and JWT, fine-grained Intent-Level Authorization, and AI-powered data masking/redaction.
- **Core Features**:
    - **Chat Interface**: Real-time AI conversation with context-aware, structured responses.
    - **Policy Management**: Upload, manage, and search company policy documents.
    - **Multi-departmental Support**: Dynamic department loading and content relevant to HR, Finance, IT, Operations, and Legal.
    - **External Data Integration**: Fetches information from regulatory websites (PenCom, CBN, FIRS, NAICOM) with keyword-based search.
    - **Document Processing**: Advanced file processing with OCR, cloud storage integration (Google Drive, OneDrive, Dropbox, AWS S3), and email system integration (IMAP, Exchange).
    - **Reports Management**: Six predefined report types with CSV export, scheduling, and custom query builders.
    - **Data Integration Management**: Advanced database querying, AI-powered summarization, trend analysis, and data health monitoring.
    - **Document Summarization**: AI-powered document analysis with multiple summarization types and compliance extraction.

## External Dependencies

### Production Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL serverless driver
- **drizzle-orm**: Type-safe ORM for database operations
- **openai**: Official OpenAI API client (for Azure OpenAI integration)
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Headless UI components
- **tailwindcss**: Utility-first CSS framework
- **multer**: File upload middleware
- **wouter**: Lightweight routing library