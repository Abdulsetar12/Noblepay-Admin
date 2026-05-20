# Noblepay-backend

Noble Pay **Admin** dashboard (React + Vite + TypeScript + MUI). Connects to the Noble Pay Admin API for login, user search, and KYC review.

## Prerequisites

- Node.js 20+ recommended
- NPM

## Setup

```bash
npm install
```

Copy `.env.example` to `.env.development` (or `.env.local`) and set the API base URL:

```bash
# Example — use your server root, no trailing slash required
VITE_API_BASE_URL=https://your-api-host:3000
```

## Build

```bash
npm run build
```

Output is written to `dist/` (ignored by git).

## Development

```bash
npm run dev
```

## Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Vite dev server          |
| `npm run build`| Production build + `tsc` |
| `npm run lint` | ESLint                   |
