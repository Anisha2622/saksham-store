# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)



## 🚀 Quick Start

```bash
npm install
npm run dev:all
```

## Admin Setup (Single Admin Only)

1. Create the single admin account:
```bash
cd backend
node src/scripts/createSingleAdmin.js
```

2. Admin credentials (hardcoded, secure):
```
Email: admin@sakshamstore.com
Password: AdminSaksham2024!
```

3. Login: http://localhost:5173/login → Admin Dashboard: /admin/dashboard

**Note:** Admin registration disabled in code. Only one admin account.

## Backend Setup

Copy `.env.example` to `.env` in `backend/` and configure MongoDB URI.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


