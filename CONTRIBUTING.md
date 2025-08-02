# 🤝 Contributing to Industrial Digital Twin Platform

Thank you for your interest in contributing to the Industrial Digital Twin Platform! This document outlines the guidelines and best practices for contributing to this proprietary project.

## 📋 Before You Begin

**Important**: This is a proprietary software project. By contributing, you agree that:
- All contributions become the exclusive property of the copyright holder
- Your contributions may be used commercially without compensation
- You have the right to make the contributions you're submitting

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose
- Git
- Node.js 18+ (for frontend development)
- Python 3.9+ (for backend services)
- 8GB+ RAM recommended

### Development Setup
```bash
# Clone and setup
git clone https://github.com/shankysingh3/industrial-digital-twin-platform.git
cd industrial-digital-twin-platform
./scripts/setup-dev.sh
./scripts/start-dev.sh
```

## 🔄 Development Workflow

### 1. Create Feature Branch
```bash
# Always create from main
git checkout main
git pull origin main
git checkout -b feature/your-feature-name
```

### 2. Branch Naming Convention
- `feature/` - New features
- `fix/` - Bug fixes  
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `perf/` - Performance improvements
- `security/` - Security fixes

Examples:
- `feature/asset-hierarchy-builder`
- `fix/alert-notification-timeout`
- `docs/api-gateway-endpoints`

### 3. Development Guidelines

#### Code Style
- **Python**: Follow PEP 8, use `black` formatter
- **JavaScript/TypeScript**: Follow ESLint configuration
- **React**: Functional components with hooks
- **Docker**: Multi-stage builds, minimal base images

#### Commit Messages
Follow conventional commits:
```
type(scope): description

feat(asset): add drag-and-drop hierarchy builder
fix(alert): resolve notification timeout issue  
docs(api): update gateway endpoint documentation
perf(db): optimize time-series queries
security(auth): fix JWT token validation
```

#### Testing Requirements
- **Unit Tests**: Required for all new functions/methods
- **Integration Tests**: Required for API endpoints
- **Frontend Tests**: Required for new components
- **End-to-End Tests**: Required for critical user flows

```bash
# Run tests before committing
npm test                    # Frontend tests
pytest tests/              # Backend tests
./scripts/test-all.sh       # All tests
```

## 📝 Pull Request Process

### 1. Before Creating PR
```bash
# Ensure tests pass
./scripts/test-all.sh

# Update documentation
# Add changelog entry under [Unreleased]

# Rebase on main
git fetch origin
git rebase origin/main
```

### 2. PR Requirements
- [ ] All tests pass
- [ ] Code follows style guidelines
- [ ] Documentation updated
- [ ] Changelog entry added
- [ ] No merge conflicts
- [ ] Security review (if applicable)

### 3. PR Template
Use the provided template covering:
- Description of changes
- Related issues
- Type of change
- Testing performed
- Services modified
- Security considerations

## 🏗️ Architecture Guidelines

### Microservices Principles
- **Single Responsibility**: One service, one business capability
- **Database per Service**: No shared databases
- **API First**: Well-defined service contracts
- **Stateless**: Services should be stateless when possible

### Service Structure
```
services/your-service/
├── src/
│   ├── main.py          # Entry point
│   ├── models/          # Data models
│   ├── services/        # Business logic
│   ├── routers/         # API endpoints
│   └── utils/           # Utilities
├── tests/               # Service tests
├── Dockerfile           # Container definition
└── requirements.txt     # Dependencies
```

### Frontend Guidelines
- **Component Structure**: Atomic design principles
- **State Management**: Context API or Redux for complex state
- **Styling**: Styled-components or Material-UI
- **Performance**: Code splitting, lazy loading

## 🔒 Security Guidelines

### Code Security
- **No Hardcoded Secrets**: Use environment variables
- **Input Validation**: Validate all user inputs
- **SQL Injection**: Use parameterized queries
- **XSS Protection**: Sanitize outputs
- **Authentication**: JWT tokens with proper expiration

### Sensitive Data
- Never commit API keys, passwords, or tokens
- Use `.env.example` for configuration templates
- Encrypt sensitive data at rest
- Use HTTPS for all external communications

## 🐛 Bug Reports

### Bug Report Template
```markdown
**Describe the bug**
Clear description of the issue

**To Reproduce**
Steps to reproduce the behavior

**Expected behavior**
What you expected to happen

**Environment**
- OS: [e.g. Windows 10, Ubuntu 20.04]
- Docker version: [e.g. 20.10.8]
- Browser: [e.g. Chrome 91.0]

**Additional context**
Screenshots, logs, or other context
```

## ✨ Feature Requests

### Feature Request Template
```markdown
**Is your feature request related to a problem?**
Clear description of the problem

**Describe the solution you'd like**
Clear description of the desired feature

**Describe alternatives you've considered**
Alternative solutions considered

**Additional context**
Mockups, examples, or additional context
```

## 📊 Performance Guidelines

### Database
- Use appropriate indexes
- Optimize time-series queries
- Use connection pooling
- Monitor query performance

### API
- Implement pagination
- Use caching where appropriate
- Compress responses
- Rate limiting for public endpoints

### Frontend
- Optimize bundle size
- Use React.memo for expensive components
- Implement virtual scrolling for large lists
- Lazy load routes and components

## 🔍 Code Review Process

### For Contributors
- Keep PRs focused and small
- Provide clear descriptions
- Respond to feedback promptly
- Update PR based on comments

### For Reviewers
- Review within 2 business days
- Provide constructive feedback
- Focus on functionality, security, and maintainability
- Approve when requirements are met

## 📚 Documentation Standards

### Code Documentation
- **Python**: Use docstrings following Google style
- **JavaScript/TypeScript**: Use JSDoc comments
- **API**: Document all endpoints with OpenAPI/Swagger
- **README**: Keep service READMEs updated

### Architecture Documentation
- Update architecture diagrams for structural changes
- Document integration patterns
- Maintain API documentation
- Update deployment guides

## 🚢 Release Process

### Version Management
- Follow [Semantic Versioning](https://semver.org/)
- Update CHANGELOG.md for each release
- Tag releases in git
- Update documentation

### Deployment Pipeline
1. **Development**: Feature branches → PR → Code review
2. **Staging**: Merge to main → Automated testing
3. **Production**: Tagged release → Deployment

## 🎯 Priority Labels

- **P0 - Critical**: System down, data loss, security vulnerability
- **P1 - High**: Major feature broken, significant performance issue  
- **P2 - Medium**: Minor feature issue, enhancement request
- **P3 - Low**: Documentation, refactoring, nice-to-have features

## 📞 Getting Help

### Communication Channels
- **Issues**: GitHub Issues for bug reports and feature requests
- **Discussions**: GitHub Discussions for questions and ideas
- **Email**: shankysingh3@github.com for licensing and commercial inquiries

### Development Support
- Check existing documentation in `/docs`
- Search existing issues before creating new ones
- Provide detailed information in bug reports
- Include minimal reproduction cases

## 🏆 Recognition

Contributors will be recognized in:
- CHANGELOG.md for significant contributions
- README.md acknowledgments section
- Release notes for major features

## 📄 Legal Notes

By contributing to this project, you acknowledge that:
- You have read and agree to the Proprietary License terms
- Your contributions become property of the copyright holder  
- You have the legal right to make your contributions
- You understand this is proprietary software with commercial restrictions

---

**Thank you for contributing to the Industrial Digital Twin Platform!** 🎉

Your contributions help build better industrial IoT solutions for organizations worldwide.