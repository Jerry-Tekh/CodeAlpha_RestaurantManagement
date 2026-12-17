# Task 3 — Restaurant Management System

A backend REST API for managing common restaurant operations. It provides endpoints for menu items, restaurant tables, reservations, customer orders, and inventory.

Built with Node.js, Express, MongoDB, Mongoose, and JavaScript ES modules.

## Features

- Create, view, update, and delete menu items.
- Create and view restaurant tables and update table availability.
- Create and view reservations and cancel reservations.
- Place orders and update their status.
- Manage inventory records and available quantities.
- Calculate order totals using the prices stored on menu items.
- Check inventory before accepting an order and restore deducted quantities if stock is insufficient.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB local instance or MongoDB Atlas
- Postman or another API client for testing

## Setup

1. Open the `Task-3-Restaurant-Management` folder in your terminal.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local `.env` file by copying `.env.example`:

   **Windows Command Prompt:**
   ```cmd
   copy .env.example .env
   ```

   **PowerShell or macOS/Linux:**
   ```bash
   cp .env.example .env
   ```

4. Set `MONGODB_URI` to the connection string for the Restaurant Management database.
5. Start the development server:

   ```bash
   npm run dev
   ```

The API runs on port `4002` by default.

## Environment variables

| Variable | Description | Default |
| --- | --- | --- |
| `NODE_ENV` | Application environment | `development` |
| `PORT` | Port used by the API | `4002` |
| `MONGODB_URI` | MongoDB connection string | Local Restaurant Management database |

## API endpoints

The API base URL is `http://localhost:4002`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Check API status |
| GET, POST | `/api/v1/menu` | List and create menu items |
| PATCH, DELETE | `/api/v1/menu/:id` | Update or delete a menu item |
| GET, POST | `/api/v1/tables` | List and create restaurant tables |
| PATCH | `/api/v1/tables/:id/status` | Update table availability |
| GET, POST | `/api/v1/reservations` | List and create reservations |
| PATCH | `/api/v1/reservations/:id/cancel` | Cancel a reservation |
| GET, POST | `/api/v1/orders` | List and place orders |
| PATCH | `/api/v1/orders/:id/status` | Update an order's status |
| GET, POST | `/api/v1/inventory` | List and create inventory records |
| PATCH | `/api/v1/inventory/:id` | Update inventory quantity |

## Order processing

- The API calculates order and line totals using the menu prices stored in the database.
- A dine-in order must reference a table whose status is `occupied`.
- Menu items must be available before they can be ordered.
- Repeated lines for the same menu item are combined before stock is checked.
- When an order is placed, the API deducts requested quantities from matching inventory records.
- If stock is insufficient, the order is rejected and quantities already deducted for that request are restored.

Create an inventory record linked to a menu item when that menu item should be stock-controlled. Inventory quantities represent available portions or units.

## Reservation handling

A reservation requires an available table with enough capacity and a future reservation date and time.

The current availability check prevents two active reservations for the same table at the exact same date and time. It does not calculate reservation durations or prevent overlapping time windows. Cancelling a reservation changes its status to `cancelled`.

## Project scope and notes

- This project provides backend API functionality; it does not include a frontend interface.
- The README documents the API routes and the business rules implemented by the current application.
- Use Postman or another API client to send requests to the endpoints.
- Use a separate MongoDB database for this task.
- Keep your actual `.env` file private and do not commit database credentials or other secrets.
