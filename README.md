# Equipment Rental Management System
**CIS2368 Final Project**

A full-stack application built using a 3-tier architecture to manage an equipment rental business. Both the frontend and backend are deployed to the cloud using Render.

* **Sprint 1 (Backend):** A REST API built with Python and Flask, connected to a MySQL database hosted on AWS RDS. It features full CRUD operations, SQL transactions for inventory management, and strict business rules to prevent data inconsistency. Deployed to Render.
* **Sprint 2 (Frontend):** A dynamic web interface built with Node.js, Express, and EJS templates. It fully integrates with the Flask API, hides database primary keys from the user, and handles UI error messages for backend business rules. Deployed to Render.

## Live Deployment (Extra Credit)
* **Frontend UI:** https://equipment-rental-api-j8wy.onrender.com/api/inventory or https://equipment-rental-api-j8wy.onrender.com/health
* **Flask REST API:** (https://equipment-rental-frontend-lrzu.onrender.com/)

## Core Features & Business Rules
* **Customers, Categories, & Equipment:** Full CRUD operations with inline editing.
* **Rentals:** Deducts from available inventory. The API prevents renting if there is insufficient stock.
* **Returns:** Adds back to available inventory. The API calculates outstanding balances and prevents a customer from returning more items than they currently have rented.
* **Inventory & Customer Views:** Dynamically joins tables to show real-time available stock and specific customer rental histories.
* **Security:** Primary keys (IDs) are completely hidden from the frontend UI.

## Technologies Used
* **Backend API:** Python, Flask, MySQL Connector
* **Database:** MySQL (AWS RDS)
* **Frontend UI:** Node.js, Express, EJS, HTML/CSS
* **Deployment:** Render

**Author:** Joanna Pham

## Technologies
- Python 3 and Flask (REST API)
- MySQL on Amazon RDS
- mysql-connector-python (database access with parameterized queries)
- Postman (endpoint testing)
- Git and GitHub (version control)

## Project structure
- `app.py`: Flask routes and error handling
- `crudops.py`: database functions, including the business rules
- `creds.py`: database connection settings
- `requirements.txt`: Python dependencies
- `rental.sql`: SQL used to create the tables and sample data

## Database
Five tables with auto-generated primary keys and foreign keys:
- `customer` (id, firstname, lastname, email)
- `category` (id, categoryname, description)
- `equipment` (id, equipmentname, categoryid, dailyrate, quantityavailable)
- `rentaltransaction` (id, date, customerid, equipmentid, quantity)
- `returntransaction` (id, date, customerid, equipmentid, quantity)

Transaction dates are filled in automatically by MySQL.

## How to run
The AWS RDS database instance must be running (status "Available") for the app to work.

**1. Backend (Flask API), first terminal**
1. Install the dependencies: `pip install -r requirements.txt`
2. Create the tables with `rental.sql` (MySQL Workbench).
3. Check the connection values in `creds.py`.
4. Start the API: `py app.py`
5. The API runs at `http://127.0.0.1:5000`. Check it at `/health`.

**2. Frontend (Node and EJS), second terminal**
1. Go to the frontend folder: `cd frontend`
2. Install the dependencies: `npm install`
3. Start the site: `node server.js`
4. Open `http://localhost:3000` in a browser.

## Frontend pages
- Home with navigation
- Customers: add, edit, delete, and list
- Categories: add, edit, delete, and list
- Equipment: add, edit, delete, and list (the category is chosen from a dropdown of names)
- Rentals: create and delete rentals, and view what a customer currently has rented
- Returns: create and delete returns
- Inventory: current available quantity of every piece of equipment

Database ids are never shown to the user. Pages show names, and the ids are only sent in hidden form fields. Errors from the API (for example, renting more than is in stock) are shown on the page as messages.


## API endpoints
For `customer`, `category`, and `equipment`:
- `GET /api/<table>` returns all records
- `GET /api/<table>?id=1` returns one record
- `POST /api/<table>` creates a record (JSON body)
- `PUT /api/<table>` updates a record (JSON body with `id`)
- `DELETE /api/<table>?id=1` deletes a record

Transactions (`/api/rental` and `/api/return`):
- `GET` all, one (`?id=1`), or by customer (`?customerid=1`)
- `POST` with `customerid`, `equipmentid`, `quantity`
- `DELETE ?id=1`

Views:
- `GET /api/customer/rentals?customerid=1` shows what a customer currently has rented
- `GET /api/inventory` shows current inventory

## Business rules
- Equipment cannot be rented if there is not enough inventory.
- A customer cannot return more units than they currently have rented.
- Creating or deleting a transaction updates the inventory in the same database transaction, so the two never get out of sync.

## Testing
The API endpoints were tested in Postman, including requests that should be rejected (renting too many units, returning more than rented). The frontend was tested in the browser against the running API.

