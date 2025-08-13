# PenCom Enterprise Assistant

An advanced enterprise AI assistant that transforms organizational knowledge management through intelligent document processing, multi-departmental support, and comprehensive policy navigation.

## 🚀 Features

- **Multi-Department Support**: HR, Finance, IT, Operations, and Legal departments
- **AI-Powered Chat**: Azure OpenAI integration for intelligent policy interpretation
- **Document Management**: Drag-and-drop upload with real-time status notifications  
- **Role-Based Access Control**: Traditional username/password authentication with JWT
- **Document Summarization**: AI-powered document analysis and summarization
- **Real-time Notifications**: Comprehensive toast notification system
- **Enterprise Security**: Intent-level authorization and data masking capabilities

## 🛠 Technology Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: Azure OpenAI API
- **Authentication**: JWT with bcrypt password hashing
- **File Upload**: Multer with drag-and-drop support

## 🔧 Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- Azure OpenAI API access

### Environment Variables

Create a `.env` file with the following variables:

```env
# Database
DATABASE_URL=your_postgresql_connection_string

# JWT Authentication  
JWT_SECRET=your-jwt-secret-key-change-in-production

# Azure OpenAI
AZURE_OPENAI_API_KEY=your_azure_openai_api_key
AZURE_OPENAI_ENDPOINT=your_azure_openai_endpoint
AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment_name
```

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd pencom-enterprise-assistant
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database**
   ```bash
   npm run db:push
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5000`

## 🔐 Demo Credentials

Use these credentials to test different user roles:

- **Administrator**: admin@pencom.gov.ng / pencom123
- **HR Manager**: hr.manager@pencom.gov.ng / pencom123  
- **Finance Manager**: finance.manager@pencom.gov.ng / pencom123
- **IT Support**: it.support@pencom.gov.ng / pencom123

## 📁 Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Application pages
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utility libraries
├── server/                # Express backend
│   ├── routes/           # API route handlers
│   ├── middleware/       # Authentication middleware
│   ├── services/         # Business logic services
│   └── storage.ts        # Database operations
├── shared/               # Shared TypeScript schemas
└── attached_assets/      # Application assets
```

## 🚀 Deployment

### Deploy on Replit

1. Fork this Repl
2. Set up your environment variables in Secrets
3. Click the "Deploy" button in your Replit workspace

### Deploy Elsewhere  

1. Build the application:
   ```bash
   npm run build
   ```

2. Set up your PostgreSQL database and environment variables

3. Deploy the built application to your hosting provider

## 📋 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run db:push` - Push database schema changes
- `npm run db:studio` - Open database management interface

## 🔑 Key Features Explained

### Document Upload System
- **Drag-and-drop interface** with global file detection
- **Real-time status notifications** during upload process
- **File validation** with size and type restrictions
- **Role-based permissions** for document management

### Authentication System
- **JWT-based authentication** with secure password hashing
- **Role-based access control** with multiple permission levels
- **Department-specific access** restrictions
- **Security clearance levels** for sensitive operations

### AI Integration
- **Azure OpenAI integration** for natural language processing
- **Context-aware responses** with policy references
- **Document summarization** capabilities
- **Multi-department query support**

## 🛡 Security Features

- **Intent-level authorization** for granular permissions
- **Data masking** for sensitive information
- **Audit logging** for security compliance
- **Role-based UI restrictions** with informative error messages

## 📖 Documentation

For detailed documentation about the system architecture, see `replit.md` in the project root.

## 🤝 Contributing

This is an enterprise application built for the National Pension Commission (PenCom). For contributions or modifications, please follow the established coding standards and security practices.

## 📄 License

This project is proprietary software developed for PenCom's internal use.

---

**Powered by Snapnet Limited** - [snapnetsolutions.com](https://snapnetsolutions.com)
# Pencom_POC
# Pencom_latest
