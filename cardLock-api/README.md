# CardLock

**Secure Card Management System**

CardLock is a robust Node.js 22 application built with Express.js, DrizzleORM for PostgreSQL, JWT-based authentication, and comprehensive security features including XSS protection and bcrypt encryption.

## 🚀 Features

- **Secure Authentication**: JWT-based authentication with refresh tokens
- **Database**: PostgreSQL with DrizzleORM for type-safe queries
- **Security**: XSS protection, Helmet security headers, bcrypt password hashing
- **CORS Support**: Configurable CORS for cross-origin requests
- **Cookie Support**: Secure cookie handling for authentication
- **API Documentation**: Swagger/OpenAPI documentation
- **Logging**: Winston-based structured logging
- **Type Safety**: Full TypeScript support with strict typing

## 🛠️ Technology Stack

### Backend
- **Framework**: Express.js
- **ORM**: DrizzleORM
- **Security**: JWT-based auth, XSS protection, bcrypt
- **Language**: TypeScript

### Database
- **Type**: PostgreSQL
- **Features**: ACID compliant, JSONB support, materialized views, indexed tables
- **Security**: Parameterized queries, RLS, encrypted sensitive data

## 📋 Prerequisites

- Node.js 22.x
- PostgreSQL 13+
- npm or yarn

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/cardlock.git
cd cardlock
npm install
```

### 2. Environment Setup

Copy the example environment file and configure your settings:

```bash
cp .env.example .env
```

Update the `.env` file with your configuration:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=cardlock_user
DB_PASSWORD=your_secure_password
DB_NAME=cardlock_db
DB_PORT=5432

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Database Setup

Create your PostgreSQL database and run migrations:

```bash
# Generate migration files
npm run db:generate

# Push schema to database
npm run db:push

# Or run migrations
npm run db:migrate
```

### 4. Development

Start the development server:

```bash
npm run dev
```

The server will start on `http://localhost:3000` with:
- API endpoints at `/api/v1`
- Documentation at `/api-docs`
- Health check at `/health`

## 📚 Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build TypeScript to JavaScript
npm run start        # Start production server
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
npm run test         # Run Jest tests
npm run db:generate  # Generate Drizzle migration files
npm run db:push      # Push schema changes to database
npm run db:migrate   # Run database migrations
npm run db:studio    # Open Drizzle Studio (database GUI)
```

## 🏗️ Project Structure

```
cardlock/
├── src/
│   ├── config/          # Configuration files
│   │   ├── database.ts  # DrizzleORM config
│   │   ├── logger.ts    # Winston config
│   │   └── swagger.ts   # Swagger config
│   ├── db/
│   │   ├── schema/      # Drizzle schema files
│   │   └── migrate.ts   # Migration script
│   ├── middleware/      # Express middleware
│   │   ├── auth.ts      # JWT authentication
│   │   ├── errorHandler.ts
│   │   └── security.ts  # Helmet, XSS
│   ├── routes/          # API routes
│   │   └── v1/          # Version 1 API
│   ├── controllers/     # Route controllers
│   ├── services/        # Business logic
│   ├── utils/           # Helper functions
│   ├── types/           # TypeScript types
│   └── app.ts           # Express app setup
├── drizzle/             # Generated migrations
├── tests/               # Test files
├── logs/                # Application logs
├── drizzle.config.ts    # Drizzle configuration
├── .env.example         # Environment template
└── package.json
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with configurable rounds
- **XSS Protection**: Built-in XSS filtering
- **CORS Configuration**: Configurable cross-origin resource sharing
- **Helmet Security**: Security headers for Express
- **Input Validation**: Request validation and sanitization
- **Rate Limiting**: API rate limiting (planned)

## 🗃️ Database Schema

The application uses PostgreSQL with the following main tables:

- **users**: User accounts and authentication
- **cards**: Encrypted card information
- Additional tables as per requirements

## 📖 API Documentation

Once the server is running, visit `http://localhost:3000/api-docs` for interactive API documentation powered by Swagger.

## 🧪 Testing

```bash
npm test                 # Run all tests
npm test -- --watch     # Run tests in watch mode
npm test -- --coverage  # Run tests with coverage report
```

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables for Production

Ensure all production environment variables are set:

- `NODE_ENV=production`
- Strong `JWT_SECRET`
- Production database credentials
- Appropriate `ALLOWED_ORIGINS`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For support and questions:

- Create an issue in the GitHub repository
- Check the API documentation at `/api-docs`
- Review the logs in the `logs/` directory

---

**CardLock Development Team** | Built with ❤️ using Node.js 22, Express.js, DrizzleORM, and PostgreSQL