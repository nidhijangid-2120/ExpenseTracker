# Expense Tracker (Python + MySQL)

This project is now built with Python Flask and uses MySQL as the database backend.

## Features

- Python Flask backend for routing, login, registration, tracker, and report pages
- MySQL database with `users` and `expenses` tables
- User authentication with hashed passwords
- Per-user expense tracking and daily/monthly report generation
- Responsive UI with templates and static CSS

## Setup

1. Install dependencies:
   ```powershell
   python -m pip install flask pymysql werkzeug
   ```
2. Create a MySQL database connection using environment variables:
   - `MYSQL_HOST` (default: `localhost`)
   - `MYSQL_USER` (default: `root`)
   - `MYSQL_PASSWORD`
   - `MYSQL_DATABASE` (default: `expense_tracker`)
   - `FLASK_SECRET`

3. Start the app:
   ```powershell
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in your browser. Do not open the raw `login.html` or other HTML files directly from the file system; use the Flask server routes.

## SQL Setup

If you already have SSMS or MySQL installed, create the database manually if needed:

```sql
CREATE DATABASE expense_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The Flask app will create the tables automatically on first run.

## Notes

- This version uses MySQL, not SQLite.
- If you want to deploy, set strong secrets and run Flask behind a production server.
