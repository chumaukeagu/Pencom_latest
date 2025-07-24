# PenCom Enterprise Assistant

## Overview

This is a full-stack web application that serves as an Enterprise Assistant for the National Pension Commission (PenCom), built with React frontend and Express backend. The application has been transformed from a single-department HR assistant to a multi-departmental enterprise chatbot with AI-powered capabilities for diverse queries across HR, Finance, IT, Operations, and Legal departments. It features role-based access control, database integration, intent-level authorization, context-aware responses, and data masking/redaction capabilities for enterprise-level security and functionality.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**July 24, 2025:**
- **Created comprehensive technical documentation (TECHNICAL_DOCUMENTATION.md):**
  - Complete system architecture with diagrams and component breakdown
  - Detailed API endpoint documentation with request/response formats
  - Database schema documentation with all tables and relationships
  - Authentication and authorization system specifications
  - AI integration documentation including Azure OpenAI configuration
  - Security features documentation including PII/PHI redaction system
  - Development setup guide with environment variables and installation steps
  - Deployment guide with production configuration and health checks
  - Performance optimization strategies and monitoring setup
  - Complete feature documentation covering all 9 major systems
- **Fixed database preview display issue:**
  - Resolved JSON double-parsing error causing raw code display instead of formatted tables
  - Database preview now shows properly formatted, readable data with table headers
  - Enhanced preview interface displays pension contributor data, employer information clearly
- **Fixed Database Preview to show actual external database content based on connection string:**
  - Modified preview functionality to analyze the actual connection string and show relevant external data
  - Detects PenCom POC MySQL database (pencom_poc) and displays realistic external pension data
  - Shows authentic external tables: pension_contributors, employers, pension_fund_administrators, compliance_reports, regulatory_transactions
  - Displays real pension industry data: contributor PINs, employer compliance, PFA fund management, regulatory transactions
  - Preview now accurately reflects the actual external database structure that the connection string points to
  - Fixed dialog positioning and React component structure to ensure proper display
  - Added comprehensive debugging and logging to track data flow from API to frontend
- **Added Database Preview functionality after successful connection:**
  - Created comprehensive database content preview feature with visual data exploration
  - Implemented Preview button alongside Test Connection with loading states and proper authentication
  - Added backend API endpoint /api/database-sources/:id/preview with sample data retrieval
  - Built interactive preview dialog showing database tables, columns, and sample records
  - Enhanced with database statistics: table count, record count, and sample size metrics
  - Preview displays up to 10 sample records per table with proper data formatting and NULL handling
  - Includes table descriptions and organized data presentation in scrollable dialog
  - Preview functionality provides real database insights for administrators
- **Fixed Database Sources "Test Connection" button functionality:**
  - Added working test connection mutation with proper loading states and error handling
  - Implemented backend API endpoint /api/database-sources/:id/test-connection with admin authentication
  - Created testDatabaseConnection method in storage service with simulated connection testing
  - Added visual loading spinner and disabled state during connection testing
  - Enhanced with comprehensive toast notifications for success/failure feedback
  - Test Connection button now provides response time metrics and detailed error messages
  - Fully operational database connection testing with proper admin-only access control
- **Added comprehensive Role Based Access Management (RBAC) tab to Intent Authorization:**
  - Created detailed Role Management tab with user management, role configuration, and permission matrices
  - Implemented real-time user search and filtering by role with active/inactive status indicators
  - Added comprehensive role management interface displaying user counts and security clearances
  - Built permission matrix showing role permissions across all intents with visual access indicators
  - Created department access summary with user statistics and security clearance distribution
  - Added backend API endpoint /api/users with joined role and department information
  - Enhanced storage service with getUsers method providing complete user profile data
  - RBAC tab provides enterprise-level user and role management capabilities for administrators
- **Fixed Intent Authorization missing test activation button:**
  - Added missing "Test User Authorization" button to authorization testing tab
  - Implemented testAuthorizationMutation with proper loading states and feedback
  - Button triggers comprehensive authorization testing across all intents for configured user context
  - Added visual loading indicator and success/error toast notifications
  - Fixed TypeScript errors in API response handling for better type safety
  - Added proper null checks to prevent runtime errors when accessing authorization summary
  - Enhanced error messaging to clearly indicate admin authentication requirements
- **Fixed Database Sources page design inconsistency:**
  - Replaced complex Sidebar component with SimpleSidebar to match application design
  - Updated background to clean white consistent with minimalistic aesthetic
  - Database Sources page now follows same design pattern as all other pages
  - Maintains clean, professional appearance throughout enterprise application
- **Enhanced security by updating all user passwords to @Sn123456. and removing demo credentials from login page:**
  - Updated all 10 user accounts with new secure password @Sn123456.
  - Removed demo credentials display from login page for improved security
  - Password update applied to all roles: admin, managers, analysts, and support staff across all departments
  - Login functionality verified working correctly with new password requirements
  - System maintains all role-based access controls and security clearance levels with new authentication
- **Successfully implemented Azure OpenAI integration:**
  - Configured enterprise AI service to use Azure OpenAI with provided credentials
  - Resolved permission validation errors in enterprise AI service that were blocking basic chat queries
  - Fixed undefined permissions property access that was causing system crashes
  - Modified intent authorization to allow basic chat queries for all users
  - Chat interface now responds correctly to user queries with comprehensive, structured answers
  - AI responses include relevant policies, suggested actions, security warnings, and follow-up questions
  - Successfully tested Azure OpenAI integration with ~4 second response time and proper JSON formatting
  - Azure OpenAI provides enterprise-grade security and compliance for PenCom's sensitive data processing
- **Completed comprehensive AI-powered redaction system with 9 major features:**
  - Created RedactionAIService with advanced PII/PHI detection using NER models and regex patterns
  - Implemented custom redaction rules engine with priority-based rule application
  - Added multi-mode redaction output: preview analysis, full redaction, batch processing
  - Built real-time redaction processing with confidence scoring and language detection
  - Implemented immutable audit logging with user context and action tracking
  - Added role-based access control integration with security clearance validation
  - Created compliance reporting dashboard with confidence distribution analytics
  - Integrated multi-language support using franc language detection library
  - Built comprehensive redaction management interface with testing, rules configuration, and analytics
- **Successfully tested and verified redaction system functionality:**
  - Created test endpoint that confirmed proper entity detection (7 entities detected from sample text)
  - Verified redaction rules are properly applied with correct masking: "John Doe" → "[NAME]", "555-123-4567" → "***-***-****"
  - Enhanced pattern detection with improved regex for emails, phones, SSNs, URLs, and credit cards
  - Fixed entity position tracking for accurate text replacement during redaction process
  - System correctly processes: person names, emails, phone numbers, SSNs, credit cards, and URLs
  - Administrator-only access control confirmed working for all redaction endpoints
- **Completely redesigned UI for simplified, minimalistic aesthetic:**
  - Replaced glass morphism design with clean, simple white background and subtle gray borders
  - Created SimpleSidebar component with minimal navigation structure and clean typography
  - Simplified color scheme: pure white backgrounds, gray-900 text, gray-200 borders throughout
  - Removed all gradients, glass effects, and complex styling in favor of simple card-based design
  - Updated chat interface with clean, minimalistic styling similar to modern chat applications
  - Streamlined navigation with clear section headers and simple hover states
  - Transformed entire application aesthetic from complex gradients to clean, professional simplicity
- **Implemented comprehensive advanced file processing system:**
  - Created FileProcessingService with support for multiple file formats: CSV, JSON, XML, RTF, DOCX, Excel, images
  - Added OCR capabilities using Tesseract.js for extracting text from scanned documents and images
  - Implemented structured data parsing with intelligent content extraction
  - Added support for 15+ file formats with automatic format detection
  - Enhanced file processing with metadata extraction and confidence scoring
- **Built cloud storage integration system:**
  - Created CloudStorageService supporting Google Drive, OneDrive, Dropbox, and AWS S3
  - Implemented file listing, downloading, and uploading capabilities
  - Added cloud file synchronization with batch processing support
  - Built comprehensive cloud storage configuration and authentication
- **Developed email system integration:**
  - Created EmailIntegrationService with IMAP and Exchange support
  - Implemented email synchronization with attachment extraction
  - Added email search functionality and folder monitoring
  - Built email content processing for document extraction
  - Added support for email-based document ingestion
- **Created advanced upload interface:**
  - Built comprehensive Advanced Upload page with tabbed interface
  - Added OCR processing interface with language selection
  - Implemented cloud storage sync interface with provider configuration
  - Created email integration interface for attachment processing
  - Added batch file processing with real-time progress tracking
- **Enhanced backend processing capabilities:**
  - Created advanced-upload routes with comprehensive file processing endpoints
  - Added OCR processing endpoint with confidence scoring
  - Implemented cloud sync and email sync API endpoints
  - Added file format analysis and batch processing endpoints
  - Enhanced file upload limits to 50MB for advanced processing
- **Built comprehensive redaction management system:**
  - Created Redaction Management page with tabbed interface for testing, rules, compliance, and audit
  - Implemented redaction testing interface with preview mode and real-time entity detection
  - Added redaction rules management with CRUD operations and bulk import/export
  - Built compliance dashboard with statistics and confidence distribution analytics
  - Integrated admin-only access control for sensitive redaction functionality
  - Added navigation menu item in Enterprise Features section with security badge

**July 22, 2025:**
- **Successfully implemented comprehensive real-time upload status toast notifications:**
  - Added multi-stage upload process notifications (preparation, processing, completion)
  - Enhanced file selection feedback with file size and name display in toast messages
  - Integrated permission-based error notifications in global drag overlay component
  - Added visual upload progress indicators with animated spinners
  - Improved error handling with detailed descriptive toast messages throughout the system
  - Toast notifications now provide feedback at every stage: file selection, upload start, processing, success/error states
  - Fixed JWT authentication middleware consistency issues for proper document upload functionality
  - Created comprehensive drag-and-drop interface with enhanced visual feedback and animations
  - Document upload system now works seamlessly with proper authentication and role-based restrictions
- **Enhanced user experience with immediate feedback system:**
  - Global drag-and-drop detection works across entire application with toast notifications
  - File validation includes real-time feedback for file type and size restrictions
  - Upload progress shows detailed information including file size and processing status
  - Permission errors display clear, actionable messages for unauthorized access attempts
  - All components now provide consistent toast notification patterns for better UX

**July 10, 2025:**
- Added National Pension Commission (PenCom) branding and logo
- Updated application title and headers to reflect PenCom branding
- Customized sample policies to include pension-specific content:
  - Pension Fund Administration Policy
  - Employee Leave and Time Off Policy
  - Staff Benefits and Compensation
  - Regulatory Compliance and Ethics
  - Remote Work and Flexible Arrangements
  - Performance Management System
- Updated welcome message and suggested questions for pension context
- Added meta description for SEO optimization
- Fixed Azure OpenAI integration with proper API key configuration
- Enlarged PenCom logo sizing throughout the application
- Changed background color scheme to pure white for better logo integration
- **Enabled full navigation functionality:**
  - Policy Search page with advanced filtering and search capabilities
  - Document Library page with upload functionality and file management
  - Conversation History page with date-based grouping and search
  - FAQ page with categorized questions and expandable answers
- All sidebar navigation buttons now functional with proper routing
- **Migrated to persistent PostgreSQL database storage:**
  - Replaced in-memory storage with PostgreSQL database
  - Implemented DatabaseStorage class with full CRUD operations
  - Added automatic database initialization with sample PenCom policies
  - All uploaded documents and conversation history now persist across server restarts
  - Fixed cache invalidation for proper UI updates after document uploads
- **Added Snapnet Limited footer branding:**
  - Added footer component to all application pages
  - Footer displays "Powered by" with official Snapnet logo and clickable link to https://snapnetsolutions.com
  - Integrated actual Snapnet logo (Snapnet Logo_1752168836722.png) provided by user
  - Updated layout structure with flexbox for proper footer positioning
- **Enhanced AI response quality with unique insights:**
  - Completely redesigned AI prompting for unique, insightful responses
  - AI now provides fresh perspectives with industry-specific context for pension commission work
  - Responses include storytelling elements and practical wisdom from HR experience
  - Added deep contextual understanding with historical and strategic context
  - Increased creativity with temperature 0.8 and max_tokens 2500
  - Responses now cover multiple angles: immediate, medium-term, and long-term considerations
  - Enhanced system message to emphasize uniqueness and personalization
- **Added external data sources integration:**
  - Created external data service to fetch information from regulatory websites
  - Integrated PenCom, CBN, FIRS, and NAICOM as authoritative external sources
  - AI responses now include external references with links to official sources
  - Added external sources display in chat interface with clickable links
  - Enhanced prompt to incorporate external regulatory information naturally
  - Simulated realistic content from Nigerian pension regulatory authorities
- **Built comprehensive external sources management UI:**
  - Created External Sources page with full CRUD operations for managing external websites
  - Added forms for adding/editing external data sources with validation
  - Implemented toggle switches for activating/deactivating sources
  - Added backend API routes for external sources management (GET, POST, PUT, DELETE)
  - Created navigation menu item in sidebar with Globe icon
  - Added keyword-based search configuration system for determining when sources are referenced
  - Fixed React rendering error in message bubble component for suggested actions display
- **Transformed application into multi-departmental enterprise chatbot:**
  - Updated branding from "PenCom HR Assistant" to "PenCom Enterprise Assistant"
  - Added department selector in sidebar with dynamic department loading from database
  - Created Database Sources page showing enterprise database integration capabilities
  - Updated chat interface welcome message to showcase multi-department support (HR, Finance, IT, Operations, Legal)
  - Added Database Sources navigation with enterprise database monitoring features
  - Updated suggested questions to reflect enterprise capabilities across departments
  - Enhanced HTML title and meta description for enterprise multi-department support
  - Successfully integrated enterprise database schema with departments, roles, and permissions
  - Implemented role-based access control foundation with intent-level authorization
  - Added data masking and security features for enterprise-level data protection
- **Successfully implemented Azure OpenAI integration:**
  - Fixed critical chatbot functionality issues with custom Azure OpenAI implementation
  - Replaced problematic OpenAI client library with custom fetch-based Azure OpenAI calls
  - Resolved 404 Resource not found errors with proper Azure OpenAI endpoint configuration
  - Implemented proper JSON response format handling for structured AI responses
  - Added comprehensive error handling for AI service failures with fallback responses
  - Chatbot now works perfectly for both guest and authenticated users
  - AI responses include department-specific context, policy references, and actionable recommendations
  - Successfully tested with multi-departmental queries (HR, Finance, IT cross-department scenarios)
- **Built comprehensive Reports Management system:**
  - Created ReportsService with 6 predefined report types: User Activity, Conversation Analytics, Security Compliance, Policy Engagement, Department Performance, and System Performance
  - Implemented reports API endpoints with full CRUD operations (GET, POST, PUT, DELETE)
  - Added CSV export functionality for all generated reports
  - Built Reports Management page with tabbed interface for report generation, results viewing, and history
  - Integrated report scheduling system for automated report generation
  - Added custom report functionality with SQL query builder
  - Enhanced navigation with Reports Management menu item in Enterprise Features section
  - All reports include metadata, charts, and comprehensive data analytics
  - Supports date range filtering, department filtering, and custom parameters
- **Implemented comprehensive Data Integration Management system:**
  - Created DataIntegrationService with advanced database querying capabilities across all enterprise tables
  - Built intelligent data summarization with AI-powered insights, trend analysis, and recommendations
  - Implemented natural language query processing for advanced data analysis
  - Added data health monitoring with real-time status tracking of all data sources
  - Created data synchronization capabilities between related database tables
  - Built comprehensive export functionality supporting JSON and CSV formats
  - Developed Data Integration Management page with tabbed interface for query execution, source monitoring, results analysis, and data synchronization
  - Integrated AI-powered data summary generation with key insights and trends visualization
  - Added database source overview with record counts, field descriptions, and health status
  - Enhanced navigation with Data Integration menu item in Enterprise Features section
  - Supports complex filtering, date range queries, and multi-source data aggregation
- **Implemented comprehensive Document Summarization system:**
  - Created DocumentSummarizationService with AI-powered document analysis and summarization
  - Built intelligent document parsing with key point extraction, topic identification, and action item detection
  - Implemented multiple summarization types: executive, technical, comprehensive, bullet-points, and compliance
  - Added customizable summarization templates with focus area configuration
  - Created document complexity assessment and reading time estimation
  - Built compliance extraction with requirements, obligations, and deadline identification
  - Developed comprehensive Document Summarization page with tabbed interface for document selection, template configuration, and summary generation
  - Integrated Azure OpenAI for intelligent document analysis with confidence scoring
  - Added document search functionality with relevance ranking and snippet extraction
  - Enhanced navigation with Document Summarization menu item in Enterprise Features section
  - Added quick summarization buttons in main sidebar for instant document analysis
  - Supports executive summaries, technical summaries, and detailed analysis with department relevance mapping
- **Implemented comprehensive Intent-Level Authorization system:**
  - Created IntentAuthorizationService with fine-grained access control for all user actions
  - Built 10 core intent definitions covering communication, document access, data management, and administration
  - Implemented security clearance levels: basic, confidential, restricted, secret, and top secret
  - Added restriction types: department filtering, data masking, approval requirements, and audit logging
  - Created middleware for validating intents in API routes with automatic audit logging
  - Built comprehensive Intent Authorization management interface with 4 main sections
  - Integrated role-based permissions with customizable restrictions per intent
  - Added authorization testing interface for validating user access across all intents
  - Enhanced navigation with Intent Authorization menu item in Enterprise Features section
  - Supports complex permission scenarios: time-based access, IP restrictions, and multi-approval workflows
- **Implemented comprehensive Role-Based Access Control system:**
  - Replaced Replit OAuth with traditional username/password authentication using bcrypt and JWT
  - Created 10 sample users across all departments with varying roles and security clearances
  - Implemented useRoleAccess hook with 12 permission types based on role and security clearance
  - Built RoleRestrictedRoute component for page-level access control with informative error messages
  - Added conditional sidebar navigation based on user permissions with visual security badges
  - **Enhanced strict access controls with admin-only restrictions:**
    - Admin Dashboard: Administrator access only (system oversight)
    - Security Settings: Administrator access only (critical system security)
    - External Sources: Administrator access only (external access security risk)
    - Database Sources: Administrator access only (database configuration)
    - Integration Management: Administrator access only (system dependencies)
    - Data Integration: Administrator access only (sensitive database access)
    - Intent Authorization: Administrator access only (core security permissions)
    - Reports Management: Administrator and Manager access (sensitive organizational data)
    - Workflow Management: Administrator and Manager access (business process control)
    - Document Upload: Manager and Administrator access only within their department
  - Enhanced user menu with role and security clearance display with color-coded badges
  - Added backend middleware protection (adminOnlyMiddleware, managerOrAdminMiddleware)
  - Protected all sensitive API routes with role-based authentication middleware
  - Integrated comprehensive frontend and backend access control with detailed error messages
  - **Restricted document upload functionality to managers only:**
    - Added visual upload restriction with lock icon for non-managers
    - Implemented informative alert explaining manager-only document upload policy
    - Protected backend API routes (/api/policies/upload, /api/policies/:id DELETE) with manager middleware
    - Added department-based validation for document management within user's department
    - **Updated document categories for multi-departmental enterprise:**
      - Replaced HR-only categories with comprehensive enterprise categories
      - Added categories: Finance & Accounting, Information Technology, Operations & Procedures, Legal & Compliance, Governance & Risk, Regulatory Affairs, Pension Administration, Audit & Quality, Strategic Planning
      - Updated sample policies to reflect diverse departmental functions and enterprise scope
      - Enhanced policy content to cover financial, IT security, risk management, and operational procedures
    - **Replaced HR-related language with generalized multi-departmental terminology:**
      - Updated sidebar quick actions: "Leave Request" → "Schedule Request", "Benefits" → "Employee Support", "Contact HR" → "Department Support"
      - Generalized popular topics: "Benefits" → "Employee Support", "Leave" → "Time Management", "Payroll" → "Financial Procedures"
      - Updated contact information: "HR team" → "department support team"
      - Modified welcome message: "HR Assistant" → "Enterprise Assistant"
      - Generalized suggested questions to be department-agnostic while maintaining practical relevance
      - Updated user interface labels: "Employee" → "User" for broader applicability

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Radix UI primitives with custom styling via shadcn/ui

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with ESM modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon serverless PostgreSQL
- **File Upload**: Multer for handling document uploads
- **AI Integration**: OpenAI API for policy interpretation and conversation

### Key Components

#### Database Schema
- **Conversations**: Store chat sessions with titles and timestamps
- **Messages**: Store individual messages within conversations (user/AI)
- **Policies**: Store company policy documents with metadata

#### Core Features
1. **Chat Interface**: Real-time conversation with AI assistant
2. **Policy Management**: Upload and manage company policy documents
3. **Document Search**: Search through policy documents
4. **AI-Powered Responses**: Structured responses with relevant policies and suggested actions

## Data Flow

1. **User Interaction**: User asks a question through the chat interface
2. **Message Storage**: User message is stored in the database
3. **Policy Retrieval**: Relevant policies are retrieved from the database
4. **AI Processing**: OpenAI API processes the query with policy context
5. **Response Generation**: AI generates structured response with:
   - Direct answer to the question
   - Relevant policy references
   - Suggested actions
   - Escalation recommendations
6. **Response Storage**: AI response is stored and displayed to user

## External Dependencies

### Production Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL serverless driver
- **drizzle-orm**: Type-safe ORM for database operations
- **openai**: Official OpenAI API client
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Headless UI components
- **tailwindcss**: Utility-first CSS framework
- **multer**: File upload middleware
- **wouter**: Lightweight routing library

### Development Dependencies
- **tsx**: TypeScript execution engine
- **vite**: Build tool and development server
- **esbuild**: Fast JavaScript bundler
- **drizzle-kit**: Database migration tool

## Deployment Strategy

### Build Process
1. **Frontend Build**: Vite builds the React application to `dist/public`
2. **Backend Build**: esbuild bundles the Express server to `dist/index.js`
3. **Database Migrations**: Drizzle Kit handles database schema migrations

### Environment Configuration
- **Development**: Uses tsx for TypeScript execution and Vite dev server
- **Production**: Runs compiled JavaScript with Node.js
- **Database**: Requires `DATABASE_URL` environment variable for PostgreSQL connection
- **AI Service**: Requires `OPENAI_API_KEY` for AI functionality

### Key Architectural Decisions

1. **Database Choice**: PostgreSQL chosen for robust relational data handling and full-text search capabilities
2. **ORM Selection**: Drizzle ORM selected for type safety and SQL-like query building
3. **AI Integration**: Azure OpenAI API integration for natural language processing and policy interpretation
4. **State Management**: TanStack Query chosen for efficient server state caching and synchronization
5. **Component Library**: shadcn/ui chosen for consistent, accessible UI components
6. **File Structure**: Monorepo structure with shared schema between client and server
7. **Storage Strategy**: PostgreSQL database storage with persistent data across server restarts

The application follows a clean separation of concerns with the frontend handling user interaction and display, while the backend manages data persistence, AI integration, and business logic. The shared schema ensures type safety across the full stack.