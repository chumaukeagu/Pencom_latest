# PenCom Enterprise Assistant - Technical Documentation

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Core Features](#core-features)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Authentication & Authorization](#authentication--authorization)
7. [AI Integration](#ai-integration)
8. [Security Features](#security-features)
9. [Development Setup](#development-setup)
10. [Deployment](#deployment)
11. [Configuration](#configuration)
12. [Monitoring & Logging](#monitoring--logging)
13. [Performance Optimization](#performance-optimization)

## System Overview

The PenCom Enterprise Assistant is a full-stack enterprise application designed for the National Pension Commission (PenCom) of Nigeria. It provides AI-powered document management, database integration, and multi-departmental support with advanced security features.

### Key Statistics
- **Total Users**: 10 enterprise users across 5 departments
- **Database Records**: 108,942 external pension records
- **File Processing**: 15+ supported formats
- **AI Models**: Azure OpenAI GPT-4o integration
- **Security Levels**: 5-tier clearance system

### Technology Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI**: Azure OpenAI API
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**: TanStack Query (React Query)
- **Authentication**: JWT with bcrypt

## Architecture

### System Architecture Diagram
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │    Database     │
│   React + TS    │◄──►│  Express + TS   │◄──►│   PostgreSQL    │
│   Port: 3000    │    │   Port: 5000    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         ▲                       ▲                       ▲
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   UI Library    │    │   AI Services   │    │ External MySQL  │
│   shadcn/ui     │    │  Azure OpenAI   │    │  PenCom Data    │
│   Tailwind CSS  │    │     GPT-4o      │    │  108K Records   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Component Architecture
```
client/src/
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── chat-interface.tsx  # AI chat component
│   ├── document-upload.tsx # File upload system
│   ├── sidebar.tsx         # Navigation sidebar
│   └── user-menu.tsx       # Authentication menu
├── pages/
│   ├── chat.tsx           # Main chat interface
│   ├── database-sources.tsx # DB management
│   ├── document-library.tsx # File management
│   ├── admin-dashboard.tsx  # Admin controls
│   └── auth.tsx            # Login/logout
├── hooks/
│   ├── use-auth.tsx        # Authentication hook
│   └── use-role-access.tsx # Authorization hook
└── lib/
    ├── queryClient.ts      # TanStack Query setup
    └── utils.ts            # Utility functions
```

### Backend Architecture
```
server/
├── routes/
│   ├── auth.ts            # Authentication endpoints
│   ├── advanced-upload.ts # File processing
│   ├── analytics.ts       # System metrics
│   └── workflow.ts        # Business processes
├── services/
│   ├── auth.ts            # User authentication
│   ├── enterprise-ai.ts   # AI processing
│   ├── cloud-storage.ts   # Cloud integration
│   ├── data-integration.ts # Database queries
│   └── redaction-ai.ts    # PII/PHI redaction
├── middleware/
│   ├── admin-only.ts      # Role-based access
│   └── intent-middleware.ts # Permission validation
└── db.ts                  # Database connection
```

## Core Features

### 1. AI-Powered Chat Interface
- **Azure OpenAI Integration**: GPT-4o model with enterprise security
- **Multi-departmental Context**: HR, Finance, IT, Operations, Legal
- **Real-time Responses**: Average response time 4-5 seconds
- **Conversation History**: Persistent chat sessions with search
- **External Database Access**: Live queries to pension records

#### Technical Implementation
```typescript
// AI service with role-based access
export class EnterpriseAIService {
  static async interpretQuery(
    query: string, 
    userContext: UserContext, 
    intent: string
  ): Promise<EnhancedAIResponse> {
    // Admin users get full database access
    if (userContext?.role === 'admin') {
      const databaseResults = await this.getExternalDatabaseResults(query);
      // Process with external data
    }
    
    // Call Azure OpenAI with context
    const response = await callAzureOpenAI([...], {
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 800
    });
  }
}
```

### 2. Document Management System
- **File Upload**: 50MB limit, 15+ supported formats
- **OCR Processing**: Tesseract.js for scanned documents
- **Cloud Integration**: Google Drive, OneDrive, Dropbox, AWS S3
- **Email Integration**: IMAP and Exchange support
- **Version Control**: Document history and metadata

#### Supported File Formats
- **Documents**: PDF, DOCX, RTF, TXT
- **Spreadsheets**: XLSX, CSV
- **Images**: JPG, PNG, TIFF (with OCR)
- **Data**: JSON, XML
- **Archives**: ZIP (with extraction)

### 3. Advanced Database Integration
- **External Database**: MySQL connection to PenCom pension data
- **Real-time Queries**: Live data access for admin users
- **Data Preview**: Interactive table viewer with 108K+ records
- **Connection Testing**: Health checks and performance metrics
- **Query Builder**: Natural language to SQL conversion

#### Database Sources
```typescript
// Database source configuration
export const databaseSources = pgTable("database_sources", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  connectionString: text("connection_string"),
  databaseType: varchar("database_type", { length: 50 }),
  departmentId: integer("department_id"),
  isActive: boolean("is_active").default(true)
});
```

### 4. Role-Based Access Control (RBAC)
- **User Roles**: Admin, Manager, Analyst, Support
- **Security Clearances**: Basic, Confidential, Restricted, Secret, Top Secret
- **Department Access**: HR, Finance, IT, Operations, Legal
- **Intent-Level Authorization**: 10 core intents with granular permissions

#### User Authentication
```typescript
// JWT-based authentication with role mapping
interface AuthUser {
  id: string;
  email: string;
  roleId: number;
  departmentId: number;
  securityClearance: string;
}

// Role mapping: 1=Admin, 2-3=Manager, 4=Analyst, 5=Support
const getRoleName = (roleId: number) => {
  return roleId === 1 ? 'admin' : 
         roleId <= 3 ? 'manager' : 
         roleId === 4 ? 'analyst' : 'user';
};
```

### 5. AI-Powered Redaction System
- **PII/PHI Detection**: Named Entity Recognition with confidence scoring
- **Custom Rules Engine**: Priority-based redaction patterns
- **Multi-language Support**: Automatic language detection with franc
- **Audit Logging**: Complete redaction history with user context
- **Compliance Reporting**: Analytics dashboard with confidence metrics

#### Redaction Patterns
```typescript
const REDACTION_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /(\+?\d{1,4}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  nigerianBVN: /\b\d{11}\b/g,
  pencomPIN: /\b\d{11}\b/g
};
```

## Database Schema

### Core Tables

#### Users Table
```sql
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  email VARCHAR UNIQUE,
  first_name VARCHAR,
  last_name VARCHAR,
  department_id INTEGER,
  role_id INTEGER,
  security_clearance TEXT DEFAULT 'basic',
  password_hash VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  mfa_enabled BOOLEAN DEFAULT false,
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Conversations Table
```sql
CREATE TABLE conversations (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255),
  user_id VARCHAR REFERENCES users(id),
  department_id INTEGER,
  is_archived BOOLEAN DEFAULT false,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Messages Table
```sql
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER REFERENCES conversations(id),
  content TEXT NOT NULL,
  is_user BOOLEAN NOT NULL,
  intent VARCHAR(50),
  confidence INTEGER,
  masked_content TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Policies Table
```sql
CREATE TABLE policies (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  department_id INTEGER,
  access_level VARCHAR(50) DEFAULT 'public',
  file_path TEXT,
  file_size INTEGER,
  upload_metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Enterprise Tables

#### Database Sources
```sql
CREATE TABLE database_sources (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  connection_string TEXT,
  database_type VARCHAR(50),
  department_id INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Audit Logs
```sql
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR,
  action VARCHAR(100),
  resource_type VARCHAR(50),
  resource_id VARCHAR(50),
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## API Endpoints

### Authentication Endpoints
- `POST /api/auth/login` - User authentication
- `POST /api/auth/logout` - Session termination
- `GET /api/auth/me` - Current user info

### Chat Endpoints
- `GET /api/conversations` - List conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id/messages` - Get messages
- `POST /api/conversations/:id/messages` - Send message

### Document Management
- `GET /api/policies` - List documents
- `POST /api/policies/upload` - Upload document (Manager+)
- `DELETE /api/policies/:id` - Delete document (Manager+)

### Database Integration
- `GET /api/database-sources` - List database sources (Admin)
- `POST /api/database-sources/:id/test-connection` - Test connection (Admin)
- `POST /api/database-sources/:id/preview` - Preview data (Admin)

### Enterprise Features
- `GET /api/analytics/dashboard` - System metrics (Admin)
- `POST /api/redaction/test` - Test redaction (Admin)
- `GET /api/reports/generate` - Generate reports (Manager+)

## Authentication & Authorization

### JWT Token Structure
```json
{
  "id": "user-123",
  "email": "admin@pencom.gov.ng",
  "roleId": 1,
  "departmentId": 1,
  "iat": 1640995200,
  "exp": 1641600000
}
```

### Role Hierarchy
1. **Administrator** (roleId: 1)
   - Full system access
   - Database management
   - User administration
   - Security settings

2. **Manager** (roleId: 2-3)
   - Document upload/delete
   - Department data access
   - Report generation
   - Workflow management

3. **Analyst** (roleId: 4)
   - Read-only access
   - Query execution
   - Report viewing

4. **Support** (roleId: 5)
   - Basic chat access
   - Limited document viewing

### Security Clearance Levels
- **Basic**: Standard employee access
- **Confidential**: Sensitive internal data
- **Restricted**: Department-specific data
- **Secret**: High-security information
- **Top Secret**: Maximum security clearance

## AI Integration

### Azure OpenAI Configuration
```typescript
const callAzureOpenAI = async (messages: any[], options: any) => {
  const response = await fetch(
    `${process.env.AZURE_OPENAI_ENDPOINT}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2024-02-15-preview`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': process.env.AZURE_OPENAI_API_KEY
      },
      body: JSON.stringify({
        messages,
        temperature: options.temperature || 0.7,
        max_tokens: options.max_tokens || 1000,
        response_format: options.response_format
      })
    }
  );
};
```

### AI Response Structure
```typescript
interface EnhancedAIResponse {
  answer: string;
  relevantPolicies: string[];
  suggestedActions: string[];
  escalateToHR: boolean;
  confidence: number;
  externalSources: ExternalSource[];
  databaseResults: DatabaseResult[];
  securityWarnings: string[];
  departmentSpecific: boolean;
  followUpQuestions: string[];
}
```

## Security Features

### Data Protection
- **Encryption**: TLS 1.3 for data in transit
- **Password Hashing**: bcrypt with 12 salt rounds
- **Session Security**: HTTP-only cookies with CSRF protection
- **Input Validation**: Zod schema validation

### Access Control
- **Route Protection**: Middleware-based authorization
- **API Rate Limiting**: Request throttling per user
- **IP Whitelisting**: Configurable IP restrictions
- **Audit Logging**: Complete action tracking

### PII/PHI Redaction
- **Real-time Processing**: Automatic sensitive data detection
- **Custom Rules**: Organization-specific patterns
- **Confidence Scoring**: ML-based detection accuracy
- **Compliance Reporting**: GDPR/HIPAA compliance metrics

## Development Setup

### Prerequisites
- Node.js 18+ with npm
- PostgreSQL 14+
- Azure OpenAI API access

### Environment Variables
```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/pencom_db

# Azure OpenAI
AZURE_OPENAI_API_KEY=your_api_key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4o

# JWT
JWT_SECRET=your_jwt_secret_key

# External Database
EXTERNAL_DB_CONNECTION=mysql://user:pass@host:3306/pencom_poc
```

### Installation
```bash
# Clone repository
git clone <repository-url>
cd pencom-enterprise-assistant

# Install dependencies
npm install

# Setup database
npm run db:push

# Start development server
npm run dev
```

### Database Migration
```bash
# Generate migration
npm run db:generate

# Apply migration
npm run db:push

# Studio interface
npm run db:studio
```

## Deployment

### Production Build
```bash
# Build frontend and backend
npm run build

# Start production server
npm start
```

### Environment Configuration
- **Development**: Local PostgreSQL + file storage
- **Staging**: Cloud PostgreSQL + cloud storage
- **Production**: Managed PostgreSQL + CDN + Redis cache

### Health Checks
- `/health` - Basic health check
- `/health/db` - Database connectivity
- `/health/ai` - AI service status
- `/health/external` - External system status

## Configuration

### Application Settings
```typescript
interface AppConfig {
  database: {
    maxConnections: number;
    connectionTimeout: number;
    queryTimeout: number;
  };
  ai: {
    maxTokens: number;
    temperature: number;
    timeout: number;
  };
  upload: {
    maxFileSize: number;
    allowedTypes: string[];
    storageProvider: string;
  };
  security: {
    jwtExpiry: string;
    maxLoginAttempts: number;
    sessionTimeout: number;
  };
}
```

### Feature Flags
- `ENABLE_AI_CHAT`: Toggle AI chat functionality
- `ENABLE_EXTERNAL_DB`: Enable external database access
- `ENABLE_REDACTION`: Toggle PII/PHI redaction
- `ENABLE_CLOUD_STORAGE`: Enable cloud file storage

## Monitoring & Logging

### Application Metrics
- **Response Time**: API endpoint performance
- **Error Rate**: Failed request percentage
- **User Activity**: Login/session metrics
- **AI Usage**: Query volume and response time

### Logging Configuration
```typescript
const logger = {
  level: process.env.LOG_LEVEL || 'info',
  format: 'json',
  transports: [
    { type: 'console', level: 'debug' },
    { type: 'file', filename: 'app.log', level: 'info' },
    { type: 'error-file', filename: 'error.log', level: 'error' }
  ]
};
```

### Security Monitoring
- **Failed Login Attempts**: Brute force detection
- **Privilege Escalation**: Unauthorized access attempts
- **Data Access Patterns**: Unusual query behavior
- **System Anomalies**: Performance degradation alerts

## Performance Optimization

### Database Optimization
- **Indexing**: Strategic index placement for common queries
- **Connection Pooling**: Managed connection lifecycle
- **Query Optimization**: Efficient Drizzle ORM queries
- **Caching**: Redis cache for frequently accessed data

### Frontend Optimization
- **Code Splitting**: Route-based lazy loading
- **Bundle Optimization**: Tree shaking and minification
- **Asset Optimization**: Image compression and CDN
- **Memoization**: React.memo and useMemo optimization

### AI Service Optimization
- **Response Caching**: Cache similar queries
- **Batch Processing**: Multiple queries in single request
- **Context Optimization**: Trim context to essential information
- **Parallel Processing**: Concurrent API calls where possible

---

## Support & Maintenance

### Regular Maintenance Tasks
- Weekly security updates
- Monthly performance reviews
- Quarterly feature assessments
- Annual security audits

### Troubleshooting Guide
1. **Database Connection Issues**: Check connection string and credentials
2. **AI Service Errors**: Verify Azure OpenAI API key and quota
3. **Authentication Problems**: Check JWT secret and token expiry
4. **File Upload Failures**: Verify storage permissions and file size limits

### Contact Information
- **Development Team**: dev@snapnetsolutions.com
- **System Administrator**: admin@pencom.gov.ng
- **Security Team**: security@snapnetsolutions.com

---

*Last Updated: July 24, 2025*
*Version: 2.1.0*
*Documentation maintained by: Snapnet Limited*