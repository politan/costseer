# Costseer

[![Project Status: In Development](https://img.shields.io/badge/status-in%20development-blueviolet.svg)](https://github.com/politan/costseer)

A web application for cash flow management aimed at project creators like startups, agencies, freelancers, and small businesses.

## Table of Contents

- [Project Description](#project-description)
- [Tech Stack](#tech-stack)
- [Getting Started Locally](#getting-started-locally)
- [Available Scripts](#available-scripts)
- [Project Scope](#project-scope)
- [Project Status](#project-status)
- [License](#license)

## Project Description

Costseer is a web application designed for cash flow management, targeted at project creators such as startups, agencies, freelancers, and small businesses. The primary goal of the application is to provide a simple and centralized tool for ongoing monitoring of project costs and revenues. With Costseer, users can easily make informed financial decisions, analyze profitability, and have full control over their project finances.

The core problem Costseer solves is the fragmentation of financial data. Project creators often struggle with information scattered across invoices, spreadsheets, various bank accounts, and accounting systems. This makes it difficult to quickly and reliably assess the financial health of a project, leading to challenges in decision-making and budget management.

The Minimum Viable Product (MVP) focuses on essential functionalities, including project management, manual transaction entry, basic analytics, and secure user authentication.

## Tech Stack

The project is built with a modern, full-stack TypeScript approach.

| Category | Technology |
| :--- | :--- |
| **Frontend** | Astro 5, React 19, TypeScript 5, Tailwind CSS 4, Shadcn/ui |
| **Backend** | Supabase (PostgreSQL, Auth, Auto-generated API) |
| **AI** | OpenRouter.ai (for future features) |
| **CI/CD & Hosting** | GitHub Actions, Cloudflare Workers |

## Getting Started Locally

To set up and run the project on your local machine, follow these steps.

### Prerequisites

- **Node.js**: Version `22` (as specified in the `.nvmrc` file). We recommend using a version manager like [nvm](https://github.com/nvm-sh/nvm).
- **pnpm**: Version `10.18.1` or higher.
- **Supabase Account**: You will need a Supabase project to handle the database and authentication.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/politan/costseer.git
    cd costseer
    ```

2.  **Set up the Node.js version:**
    If you are using `nvm`, run this command to switch to the correct Node.js version:
    ```bash
    nvm use
    ```

3.  **Install dependencies:**
    ```bash
    pnpm install
    ```

4.  **Set up environment variables:**
    Create a `.env` file in the root of the project by copying the example file:
    ```bash
    cp .env.example .env
    ```
    You will need to add your Supabase project URL and Anon Key to this file:
    ```env
    PUBLIC_SUPABASE_URL="your-supabase-url"
    PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
    ```

5.  **Run the development server:**
    ```bash
    pnpm dev
    ```
    The application will be available at `http://localhost:4321`.

## Available Scripts

The following scripts are available in the `package.json`:

| Script | Description |
| :--- | :--- |
| `pnpm dev` | Starts the development server. |
| `pnpm build` | Builds the application for production. |
| `pnpm preview` | Serves the production build locally for preview. |
| `pnpm lint` | Lints the codebase for errors. |
| `pnpm lint:fix` | Lints and automatically fixes issues. |
| `pnpm format` | Formats the code using Prettier. |

## Project Scope

### Key Features (MVP)

-   **User Management**: Secure registration, login, and password reset.
-   **Project Management**: Create, edit, and delete projects (up to 2 for free users).
-   **Transaction Management**:
    -   Manually add income and expense transactions.
    -   Support for multiple currencies (PLN, USD, EUR).
    -   Attach files (e.g., invoices) to transactions.
    -   Define recurring transactions (monthly, quarterly, yearly).
    -   Limited to 50 transactions per month for free users.
-   **Analytics & Reporting**:
    -   Project dashboard with a financial summary (income, costs, balance).
    -   Line chart showing monthly trends.
    -   CSV data export (limited to the last 3 months for free users).
-   **Onboarding**: A 3-step interactive guide for new users and a demo project option.
-   **Monetization**: A subscription model with a free plan and a paid plan with a 14-day trial.

### Future Features (Out of Scope for MVP)

-   Automated data import from invoices using OCR.
-   Advanced forecasting of future costs and revenues.
-   AI-based analysis and savings recommendations.
-   Integrations with external banking, invoicing, and accounting systems.
-   Advanced, customizable dashboards with filtering.
-   Multi-user support with different roles within a project.
-   Email and push notification system.

## Project Status

This project is currently **in the development phase** for the Minimum Viable Product (MVP).

## License

This project is licensed under the MIT License. See the `LICENSE` file for more details.
