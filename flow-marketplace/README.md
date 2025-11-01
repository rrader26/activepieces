# Flow Marketplace Platform

A marketplace platform built on top of Activepieces that allows users to create, share, and monetize workflow automations.

## Architecture

This platform uses a layered architecture to maintain compatibility with Activepieces updates:

```
┌─────────────────────────────────────────┐
│           MARKETPLACE LAYER             │
│  • User Management                      │
│  • Flow Discovery                       │
│  • Payment Processing                   │
│  • Usage Tracking                       │
│  • Revenue Distribution                 │
└─────────────────────────────────────────┘
                    │
┌─────────────────────────────────────────┐
│         ABSTRACTION LAYER               │
│  • Marketplace API                      │
│  • Activepieces Adapter                 │
│  • Data Transformation                  │
└─────────────────────────────────────────┘
                    │
┌─────────────────────────────────────────┐
│        ACTIVEPIECES CORE                │
│  • Flow Engine                          │
│  • Flow Builder UI                      │
│  • Pieces Library                       │
│  • Execution System                     │
└─────────────────────────────────────────┘
```

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Set Up Database**
   ```bash
   npm run db:migrate
   ```

3. **Start Development**
   ```bash
   npm run dev
   ```

## Project Structure

```
flow-marketplace/
├── packages/
│   ├── activepieces/          # Activepieces fork (upgradeable)
│   └── marketplace/           # Marketplace layer
├── scripts/                   # Upgrade and deployment scripts
├── docs/                      # Documentation
└── docker-compose.yml         # Development environment
```

## Features

- **Flow Marketplace**: Discover, share, and monetize workflows
- **Pay-per-Use**: Users only pay for flows they actually use
- **Creator Economy**: Flow creators earn from successful executions
- **Upgradeable**: Stay current with Activepieces updates
- **Self-Hosted**: Full control over your platform

## License

MIT License - See LICENSE file for details





