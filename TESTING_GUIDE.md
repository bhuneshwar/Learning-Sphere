# Testing Suite Documentation

## Overview

The Learning Sphere platform has a comprehensive testing suite covering unit tests, integration tests, and end-to-end tests for both frontend and backend components.

## Test Structure

```
project/
├── backend/
│   ├── tests/
│   │   ├── setup/
│   │   │   └── setup.js
│   │   ├── fixtures/
│   │   │   └── testFixtures.js
│   │   ├── config/
│   │   │   └── testConfig.js
│   │   ├── mocks/
│   │   │   └── externalMocks.js
│   │   ├── models/
│   │   │   ├── userModel.test.js
│   │   │   └── courseModel.test.js
│   │   ├── controllers/
│   │   │   └── authController.test.js
│   │   └── middlewares/
│   │       ├── authMiddleware.test.js
│   │       └── roleMiddleware.test.js
│   ├── jest.config.js
│   ├── package.json (updated)
│   └── .env.test
├── frontend/
│   ├── src/
│   │   ├── setupTests.js
│   │   ├── store/
│   │   │   └── authSlice.test.js
│   │   └── components/
│   │       ├── Toast/
│   │       │   └── Toast.test.js
│   │       └── LoadingSpinner/
│   │           └── LoadingSpinner.test.js
│   └── package.json (updated)
├── e2e/
│   ├── fixtures/
│   │   └── testFixtures.js
│   ├── auth.spec.js
│   ├── course.spec.js
│   ├── enrollment.spec.js
│   └── admin.spec.js
├── playwright.config.js
└── .github/workflows/test.yml
```

## Backend Testing

### Technologies Used
- **Jest**: Testing framework
- **MongoDB Memory Server**: In-memory database for testing
- **Supertest**: HTTP testing utilities
- **Bcrypt**: Password hashing (tested)
- **JSON Web Token**: Authentication token testing

### Test Categories

#### Model Tests
- User model validation and functionality
- Course model structure and relationships
- Data validation and constraints
- Password hashing verification
- Virtual fields calculation

#### Controller Tests
- Authentication flows (register, login, logout)
- User profile management
- Course CRUD operations
- Error handling and edge cases
- HTTP status code verification

#### Middleware Tests
- Authentication middleware
- Role-based authorization
- Token validation and expiration
- Error handling in middleware chain

### Running Backend Tests

```bash
# Install dependencies
cd backend
npm install

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- userModel.test.js
```

### Test Configuration

The Jest configuration includes:
- Test environment setup
- Coverage thresholds (70% minimum)
- MongoDB memory server integration
- Global test fixtures and utilities
- Mock configurations for external services

## Frontend Testing

### Technologies Used
- **React Testing Library**: Component testing
- **Jest**: Testing framework (via Create React App)
- **MSW**: Mock Service Worker for API mocking
- **@testing-library/jest-dom**: Custom Jest matchers

### Test Categories

#### Component Tests
- Component rendering and props
- User interactions (clicks, form submissions)
- State management and side effects
- Event handlers and callbacks
- Conditional rendering

#### Redux Tests
- Action creators and reducers
- State management logic
- Async action handling
- Middleware integration

#### Integration Tests
- Component + Redux integration
- Router integration
- API integration with mocking

### Running Frontend Tests

```bash
# Install dependencies
cd frontend
npm install

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in CI mode
npm run test:ci
```

### Test Configuration

Key configurations in Create React App:
- Test environment setup with DOM
- Global test utilities and mocks
- Mock implementations for:
  - Axios API calls
  - Local Storage/Session Storage
  - React Router navigation
  - Web Crypto API

## E2E Testing

### Technologies Used
- **Playwright**: End-to-end testing framework
- **Browser automation**: Chrome, Firefox, Safari, Mobile
- **Parallel execution**: Multiple browsers simultaneously

### Test Scenarios

#### Authentication Flow
- User registration
- User login/logout
- Protected route access
- Invalid credential handling

#### Course Management
- Course creation (instructors)
- Adding sections and lessons
- Course publishing
- Course deletion

#### Enrollment Flow
- Course browsing
- Course enrollment
- Payment processing (if applicable)
- Progress tracking

#### Admin Panel
- User management
- Course approval
- Platform analytics
- Instructor application handling

### Running E2E Tests

```bash
# Install Playwright browsers
npx playwright install

# Run all E2E tests
npm run test:e2e

# Run tests with UI mode
npm run test:e2e:ui

# Run tests in specific browser
npx playwright test --project=chromium

# Run tests with video/screenshot
npx playwright test --video=on --screenshot=on
```

### E2E Configuration

Playwright configuration includes:
- Multiple browser support (Chrome, Firefox, Safari, Mobile)
- Parallel test execution
- Video/screenshot capture on failure
- HTML and JUnit test reporters
- Server startup for testing

## CI/CD Integration

### GitHub Actions Workflow

The test suite integrates with GitHub Actions for:
- **Automated testing** on every push/PR
- **Multi-browser E2E testing**
- **Coverage reporting** with Codecov
- **Parallel test execution**
- **Security auditing**

### Test Stages

1. **Backend Unit Tests**
   - Model, Controller, Middleware tests
   - Coverage reporting
   - MongoDB integration

2. **Frontend Unit Tests**
   - Component testing
   - Redux store testing
   - Coverage reporting

3. **E2E Tests**
   - Critical user journeys
   - Cross-browser compatibility
   - Performance testing

4. **Linting & Type Checking**
   - ESLint code quality
   - Security vulnerability scanning

### Environment Variables

Required environment variables for testing:
```bash
# Backend
MONGODB_URI=mongodb://localhost:27017
JWT_SECRET=test-jwt-secret-key
CLOUDINARY_CLOUD_NAME=test-cloud
CLOUDINARY_API_KEY=test-api-key
CLOUDINARY_API_SECRET=test-api-secret

# Frontend
REACT_APP_API_URL=http://localhost:3001
```

## Best Practices

### Test Organization
- **Describe blocks**: Group related tests
- **Test descriptions**: Clear, descriptive test names
- **Setup/Teardown**: Proper test isolation
- **Data factories**: Reusable test data creation

### Mocking Strategy
- **External APIs**: Mock services (Cloudinary, Stripe, etc.)
- **Database**: Use memory server for fast tests
- **Auth**: Mock JWT tokens and user sessions
- **Time**: Mock time-dependent functionality

### Test Data Management
- **Test fixtures**: Reusable test data
- **Database seeding**: Consistent test data
- **Isolation**: Each test should be independent
- **Cleanup**: Proper teardown after tests

### Coverage Goals
- **Backend**: 70% code coverage minimum
- **Frontend**: 60% code coverage minimum
- **Critical paths**: 100% coverage for auth, payment, etc.

## Troubleshooting

### Common Issues

#### Database Connection Errors
```bash
# Start MongoDB for testing
mongod --fork --logpath /tmp/mongodb.log
```

#### Port Conflicts
```bash
# Check if ports are in use
lsof -i :3000
lsof -i :3001

# Kill processes using specific ports
kill -9 <PID>
```

#### Memory Issues
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm test
```

### Debug Mode
```bash
# Backend tests with debugging
DEBUG=* npm test

# Frontend tests with debugging
DEBUG_PRINT_LIMIT=100000 npm test

# E2E tests with debugging
PWDEBUG=1 npx playwright test
```

## Continuous Improvement

### Adding New Tests
1. **Identify test types**: Unit, Integration, or E2E
2. **Choose appropriate directory**: models, controllers, components, e2e
3. **Follow naming conventions**: `featureName.test.js`
4. **Use existing fixtures**: Extend testFixtures.js if needed
5. **Update coverage**: Ensure new code is covered

### Test Metrics
- Track coverage trends over time
- Monitor test execution time
- Identify flaky tests and fix them
- Regular test suite maintenance

### Performance Considerations
- Use in-memory databases for speed
- Mock expensive operations (external APIs)
- Parallel test execution where possible
- Optimize test data creation