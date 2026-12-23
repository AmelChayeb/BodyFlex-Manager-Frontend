# BodyFlex Manager – Frontend

**A Web-Based Gym Management Application**

[![Angular](https://img.shields.io/badge/Angular-20.2-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)](https://getbootstrap.com/)
[![Status](https://img.shields.io/badge/Project-Gym%20Management-22C55E)]()

## Overview

**BodyFlex Manager** is a web-based gym management application designed to digitalize and streamline administrative and operational processes within a fitness center.

This repository contains the frontend application, providing an interactive interface for managing gym-related operations and communicating with the backend services.

The application focuses on improving operational efficiency, centralizing information and providing a structured user experience.

## Related Repository

This project is part of a full-stack application developed using a separate frontend/backend architecture.

| Component | Repository | Technology |
|---|---|---|
| Frontend | [BodyFlex-Manager-Frontend](https://github.com/AmelChayeb/BodyFlex-Manager-Frontend) | Angular |
| Backend | [Bodyflex-Manager-Backend](https://github.com/AmelChayeb/Bodyflex-Manager-Backend) | Spring Boot |

## Technology Stack

- **Angular 20** – Frontend framework
- **TypeScript** – Application logic
- **HTML5 & CSS3** – Structure and styling
- **Bootstrap 5** – Responsive interface components
- **NG Bootstrap** – Angular UI components
- **Chart.js** – Data visualization
- **RxJS** – Reactive programming
- **Font Awesome** – Icons

## Key Implementation Areas

- Responsive navigation bar and sidebar with dropdown menus.
- Frontend configuration and backend API proxy integration.
- User interface components for gym management operations.
- Salary input and display with Tunisian Dinar (DT) formatting.
- Structured Angular application architecture.

## Project Structure

```text
BodyFlex-Manager-Frontend/
│
├── public/
├── src/
│   ├── app/
│   ├── assets/
│   └── styles/
│
├── angular.json
├── package.json
├── proxy.conf.json
├── tsconfig.json
└── README.md
```

*The exact application modules and source organization may evolve.*

## Getting Started

### Prerequisites

- Node.js
- npm
- Angular CLI 20.2.x
- Backend application running and configured

### 1. Clone the repository

```bash
git clone https://github.com/AmelChayeb/BodyFlex-Manager-Frontend.git

cd BodyFlex-Manager-Frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure backend connection

Check `proxy.conf.json` and ensure its target matches the address and port of your running backend.

### 4. Start the development server

```bash
npm start
```

Open your browser at:

```text
http://localhost:4200/
```

### 5. Build for production

```bash
npm run build
```

### 6. Run unit tests

```bash
npm test
```

## Development

The application uses Angular CLI.

Generate a component:

```bash
ng generate component component-name
```

For additional Angular CLI commands:

```bash
ng help
```

## Project Objectives

- Digitalize gym administrative workflows.
- Improve accessibility and organization of operational information.
- Provide a responsive and user-friendly management interface.
- Integrate frontend components with backend business services.
- Support more consistent data management and reporting.

## Author

**Amel Chayeb**

IT Engineer | Software · AI · Data

- [GitHub](https://github.com/AmelChayeb)
- [LinkedIn](https://www.linkedin.com/in/amelchayeb5/)

---

Part of the **BodyFlex Manager** full-stack application.
