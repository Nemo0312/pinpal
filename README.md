# PinPal - Injection Manager

A privacy-first, offline-only injection tracking app built with React Native and TypeScript.

## Overview

PinPal is a cross-platform mobile application for tracking injectable medications and substances. The app prioritizes user privacy by storing all data locally on the device with no cloud synchronization or analytics.

## Features

- **Injectable Management**: Create and manage injectable templates with concentration and dosing information
- **Injection Scheduling**: Set up recurring injection schedules with customizable patterns
- **Injection Logging**: Track injection history with detailed records
- **Lab Work Tracking**: Monitor lab results and biomarkers over time
- **Local Notifications**: Reminders for scheduled injections
- **Offline-First**: All data stored locally, no network dependencies
- **Cross-Platform**: React Native for mobile, React for web (planned)

## Tech Stack

- **Frontend**: React Native 0.74.3, React 18.2.0, TypeScript
- **Database**: SQLite (mobile), IndexedDB (web)
- **State Management**: Zustand
- **Testing**: Jest, React Native Testing Library
- **Development**: Docker, Metro bundler
- **Platform**: Node.js 20

## Architecture

The project follows Domain-Driven Design (DDD) principles with clean architecture:

```
src/
├── domain/           # Business logic layer
│   ├── injectables/  # Injectable management
│   ├── schedules/    # Injection scheduling
│   ├── injections/   # Injection logging
│   ├── labs/         # Lab/biomarker tracking
│   ├── settings/     # App configuration
│   └── notifications/ # Notification management
├── storage/          # Data persistence layer
│   └── repositories/ # Repository pattern implementations
├── components/       # Reusable UI components
├── screens/          # App screens
├── types/           # Shared type definitions
└── utils/           # Utility functions
```

## Development

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- React Native development environment

### Getting Started

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd PinPal
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start development server**

   ```bash
   # Docker-based development (recommended)
   docker-compose up metro

   # Or direct Metro bundler
   npm start
   ```

### Run Locally

With Metro running, launch the app on a device or emulator:

```bash
# Android (emulator or device)
npx react-native run-android

# iOS (simulator)
npx react-native run-ios
```

If you prefer Docker for Metro, keep `docker-compose up metro` running in one terminal and use the run commands above in another.

### Docker Development

Use Docker to run the Metro bundler in a consistent environment:

```bash
# Build the Metro container
docker-compose build metro

# Start Metro
docker-compose up metro
```

Then, in another terminal, launch the app locally:

```bash
npx react-native run-android
npx react-native run-ios
```

For physical Android devices, ensure Metro is reachable:

```bash
adb reverse tcp:8081 tcp:8081
```

Stop Metro when finished:

```bash
docker-compose down
```

### Troubleshooting

- **Android SDK not found**: Ensure `ANDROID_HOME` is set and `platform-tools` are on your PATH.
- **iOS build issues**: Confirm Xcode Command Line Tools are installed and an iOS simulator is available.
- **Metro not connecting**: Run `adb reverse tcp:8081 tcp:8081` for Android devices, or restart Metro.
- **Stale bundler cache**: Run `npm start -- --reset-cache`.
- **File watching issues in Docker**: `CHOKIDAR_USEPOLLING=true` is enabled in `docker-compose.yml`.

### Available Scripts

```bash
# Development
npm start              # Start Metro bundler
docker-compose up metro  # Docker-based development

# Testing
npm test               # Run Jest tests
npm run test:watch     # Watch mode for testing

# Code Quality
npm run lint           # ESLint check
npm run lint:fix       # Auto-fix lint issues
npm run format         # Prettier formatting
npm run format:check   # Check formatting
npm run typecheck      # TypeScript type checking
```

## Database Schema

The app uses SQLite for mobile storage with the following core tables:

- `injectables` - User-defined injectable templates
- `schedules` - Injection scheduling rules
- `injection_logs` - Immutable injection history
- `labs` - Lab work events
- `biomarkers` - Individual biomarker values
- `notifications` - Local notification tracking
- `settings` - App configuration

See `docs/db_v1.md` for detailed schema information.
See `docs/backend.md` for backend integration details.

## Privacy & Security

- **Local Only**: No cloud storage or network requests
- **No PII**: No personally identifiable information stored
- **Encryption**: All data at rest encrypted (planned feature)
- **No Analytics**: No tracking or analytics libraries
- **Harm Reduction**: Focus on tracking, not medical advice

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow Domain-Driven Design patterns
- Maintain strict TypeScript typing
- Use repository pattern for data access
- Prioritize user privacy and data security
- Write tests for new features
- Follow existing code style and naming conventions

## Project Status

**Current Phase**: Business Logic Layer

- ✅ Development tooling setup
- ✅ Database layer implementation
- ✅ Repository pattern implementation
- ✅ Business logic layer
- ✅ State management implementation
- ⏳ UI components and screens

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Harm Reduction Disclaimer

PinPal is designed for harm reduction purposes and does not provide medical advice. Users should consult with healthcare professionals for medical guidance.
