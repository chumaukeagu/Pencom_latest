# PenCom Enterprise Assistant - Deployment Guide

## Required Environment Variables

For successful deployment, ensure these environment variables are set in your Replit deployment:

### Essential Variables
- `DATABASE_URL` - PostgreSQL connection string (provided by Replit)
- `NODE_ENV=production` - Sets production mode

### Azure OpenAI Variables (Required for AI functionality)
- `AZURE_OPENAI_API_KEY` - Your Azure OpenAI API key
- `AZURE_OPENAI_ENDPOINT` - Your Azure OpenAI endpoint URL 
- `AZURE_OPENAI_DEPLOYMENT_NAME` - Your deployment model name

## Deployment Steps

1. **Build the Application**
   ```bash
   npm run build
   ```

2. **Set Environment Variables**
   - In Replit, go to Secrets tab
   - Add all required environment variables listed above

3. **Deploy**
   - Click Deploy button in Replit
   - The deployment will automatically use the built files in `dist/`

## Troubleshooting Deployment Issues

### "Internal Server Error"
- Check that all environment variables are set correctly
- Verify DATABASE_URL is accessible
- Ensure Azure OpenAI credentials are valid

### Database Connection Issues
- Confirm DATABASE_URL format: `postgresql://username:password@host:port/database`
- Test database connectivity

### Health Check Endpoint
- In production: `https://yourapp.replit.app/api/health`
- Should return JSON with environment status

## Production Configuration

The application automatically:
- Serves static files from `dist/public/`
- Uses production optimizations
- Enables secure headers
- Connects to PostgreSQL database

## User Accounts

All users have password: `@Sn123456.`

Sample accounts:
- admin@pencom.gov.ng (Administrator)
- hr.manager@pencom.gov.ng (HR Manager)
- finance.manager@pencom.gov.ng (Finance Manager)
- it.support@pencom.gov.ng (IT Support)

## Security Notes

- All passwords are hashed with bcrypt
- JWT tokens for authentication
- Role-based access control enabled
- Audit logging for sensitive operations