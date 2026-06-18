import datetime
import os
import pymysql
from flask import Flask, g, render_template, request, redirect, url_for, session
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('FLASK_SECRET', 'change-me-for-production')
MYSQL_HOST = os.environ.get('MYSQL_HOST', 'localhost')
MYSQL_USER = os.environ.get('MYSQL_USER', 'root')
MYSQL_PASSWORD = os.environ.get('MYSQL_PASSWORD', '')
MYSQL_DATABASE = os.environ.get('MYSQL_DATABASE', 'expense_tracker')

SAMPLE_USER = {
    'username': 'demo',
    'email': 'demo@example.com',
    'password': 'demo123'
}

SAMPLE_EXPENSES = [
    ('Groceries at local market', 6400, 'Food', '2026-05-03'),
    ('Electricity bill', 3200, 'Bills', '2026-05-05'),
    ('Metro recharge', 480, 'Transport', '2026-05-06'),
    ('Mobile bill', 1180, 'Bills', '2026-05-08'),
    ('Family dinner', 900, 'Food', '2026-05-09'),
    ('Fuel refill', 1450, 'Transport', '2026-05-15'),
    ('Household supplies', 2850, 'Food', '2026-05-18'),
    ('Internet subscription', 499, 'Bills', '2026-05-20'),
    ('Online learning course', 2500, 'Other', '2026-05-22'),
    ('Movie night', 850, 'Entertainment', '2026-05-27')
]


def get_connection(database=None):
    config = {
        'host': MYSQL_HOST,
        'user': MYSQL_USER,
        'password': MYSQL_PASSWORD,
        'charset': 'utf8mb4',
        'cursorclass': pymysql.cursors.DictCursor,
        'autocommit': True,
    }
    if database:
        config['database'] = database
    return pymysql.connect(**config)


def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = get_connection(MYSQL_DATABASE)
    return db


def query_db(query, args=(), one=False):
    with get_db().cursor() as cursor:
        cursor.execute(query, args)
        rv = cursor.fetchall()
    return (rv[0] if rv else None) if one else rv


def init_db():
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
    db = get_db()
    with db.cursor() as cursor:
        cursor.execute(
            '''
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(150) NOT NULL UNIQUE,
                email VARCHAR(255) NOT NULL UNIQUE,
                phone VARCHAR(20) DEFAULT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            '''
        )
        cursor.execute(
            '''
            CREATE TABLE IF NOT EXISTS expenses (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                item VARCHAR(255) NOT NULL,
                amount DECIMAL(10, 2) NOT NULL,
                category VARCHAR(100) NOT NULL,
                date DATE NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            '''
        )
        try:
            cursor.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20) DEFAULT NULL UNIQUE")
        except (pymysql.err.InternalError, pymysql.err.OperationalError):
            pass
    db.commit()

    existing_user = query_db('SELECT id FROM users WHERE email = %s', (SAMPLE_USER['email'],), one=True)
    if not existing_user:
        with db.cursor() as cursor:
            cursor.execute(
                'INSERT INTO users (username, email, password_hash) VALUES (%s, %s, %s)',
                (
                    SAMPLE_USER['username'],
                    SAMPLE_USER['email'],
                    generate_password_hash(SAMPLE_USER['password'])
                )
            )
            user_id = cursor.lastrowid
            cursor.executemany(
                'INSERT INTO expenses (user_id, item, amount, category, date) VALUES (%s, %s, %s, %s, %s)',
                [(user_id, item, amount, category, date) for item, amount, category, date in SAMPLE_EXPENSES]
            )
    db.commit()


@app.teardown_appcontext

def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()


@app.before_request

def load_current_user():
    user_id = session.get('user_id')
    g.user = None
    if user_id:
        g.user = query_db('SELECT id, username, email FROM users WHERE id = %s', (user_id,), one=True)


@app.context_processor

def inject_user():
    return {'current_user': g.user}


def login_required(view):
    def wrapped_view(**kwargs):
        if g.user is None:
            return redirect(url_for('login'))
        return view(**kwargs)
    wrapped_view.__name__ = view.__name__
    return wrapped_view


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/register', methods=('GET', 'POST'))
def register():
    error = None
    if request.method == 'POST':
        username = request.form['username'].strip()
        email = request.form['email'].strip().lower()
        phone = request.form.get('phone', '').strip() or None
        password = request.form['password']

        if not username or not email or not password:
            error = 'Username, email, and password are required.'
        elif query_db('SELECT id FROM users WHERE username = %s', (username,), one=True):
            error = 'Username already exists.'
        elif query_db('SELECT id FROM users WHERE email = %s', (email,), one=True):
            error = 'Email already registered.'
        elif phone and query_db('SELECT id FROM users WHERE phone = %s', (phone,), one=True):
            error = 'Phone number already registered.'
        else:
            db = get_db()
            with db.cursor() as cursor:
                cursor.execute(
                    'INSERT INTO users (username, email, phone, password_hash) VALUES (%s, %s, %s, %s)',
                    (username, email, phone, generate_password_hash(password))
                )
            db.commit()
            user = query_db('SELECT id FROM users WHERE email = %s', (email,), one=True)
            session.clear()
            session['user_id'] = user['id']
            return redirect(url_for('tracker'))

    return render_template('register.html', error=error)


@app.route('/login', methods=('GET', 'POST'))
def login():
    error = None
    message = request.args.get('message')
    if request.method == 'POST':
        email = request.form['email'].strip().lower()
        password = request.form['password']
        user = query_db('SELECT * FROM users WHERE email = %s', (email,), one=True)

        if user is None:
            error = 'No account matches that email.'
        elif not check_password_hash(user['password_hash'], password):
            error = 'Incorrect password.'
        else:
            session.clear()
            session['user_id'] = user['id']
            return redirect(url_for('tracker'))

    return render_template('login.html', error=error, message=message)


@app.route('/forgot-password', methods=('GET', 'POST'))
def forgot_password():
    error = None
    if request.method == 'POST':
        identifier = request.form['identifier'].strip()
        if not identifier:
            error = 'Please enter your email or phone number.'
        else:
            user = query_db(
                'SELECT id FROM users WHERE email = %s OR phone = %s',
                (identifier.lower(), identifier),
                one=True
            )
            if user:
                session['password_reset_user_id'] = user['id']
                return redirect(url_for('reset_password'))
            error = 'No account found with that email or phone number.'

    return render_template('forgot_password.html', error=error)


@app.route('/reset-password', methods=('GET', 'POST'))
def reset_password():
    reset_user_id = session.get('password_reset_user_id')
    if not reset_user_id:
        return redirect(url_for('forgot_password'))

    error = None
    if request.method == 'POST':
        password = request.form['password']
        confirm_password = request.form['confirm_password']
        if not password:
            error = 'Please enter a new password.'
        elif password != confirm_password:
            error = 'Passwords do not match.'
        else:
            db = get_db()
            with db.cursor() as cursor:
                cursor.execute(
                    'UPDATE users SET password_hash = %s WHERE id = %s',
                    (generate_password_hash(password), reset_user_id)
                )
            db.commit()
            session.pop('password_reset_user_id', None)
            return redirect(url_for('login', message='Password reset successful. Please login.'))

    return render_template('reset_password.html', error=error)


@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))


@app.route('/tracker')
@login_required
def tracker():
    expenses = query_db(
        'SELECT id, item, amount, category, date FROM expenses WHERE user_id = %s ORDER BY date DESC, id DESC',
        (g.user['id'],)
    )
    # Warning is calculated for the current month only using YEAR(date) and MONTH(date).
    totals = query_db(
        'SELECT category, SUM(amount) AS total FROM expenses WHERE user_id = %s AND YEAR(date)=YEAR(CURDATE()) AND MONTH(date)=MONTH(CURDATE()) GROUP BY category',
        (g.user['id'],)
    )
    current_month_stats = query_db(
        'SELECT SUM(amount) AS total, COUNT(*) AS count, MAX(amount) AS highest FROM expenses WHERE user_id = %s AND YEAR(date)=YEAR(CURDATE()) AND MONTH(date)=MONTH(CURDATE())',
        (g.user['id'],),
        one=True
    )
    current_month_total = float(current_month_stats['total'] or 0)
    warning_message = None
    warning_type = None
    BUDGET_LIMIT = 20000
    if current_month_total >= BUDGET_LIMIT:
        warning_message = 'Your monthly budget is 20,000. Please reduce your spending.'
        warning_type = 'danger'
    elif current_month_total >= 15000:
        warning_message = 'You are close to your monthly budget. Please watch your spending.'
        warning_type = 'warning'

    summary = {
        'total': current_month_total,
        'count': int(current_month_stats['count'] or 0),
        'highest': float(current_month_stats['highest'] or 0),
        'categories': {row['category']: row['total'] for row in totals}
    }

    return render_template(
        'tracker.html',
        expenses=expenses,
        summary=summary,
        warning_message=warning_message,
        warning_type=warning_type,
        budget_limit=BUDGET_LIMIT
    )


@app.route('/dashboard')
@login_required
def dashboard():
    months = query_db(
        """
        SELECT DATE_FORMAT(date, '%%b %%Y') AS month_label, SUM(amount) AS total
        FROM expenses
        WHERE user_id = %s
        GROUP BY YEAR(date), MONTH(date)
        ORDER BY YEAR(date), MONTH(date)
        """,
        (g.user['id'],)
    )
    categories = query_db(
        'SELECT category, SUM(amount) AS total FROM expenses WHERE user_id = %s GROUP BY category',
        (g.user['id'],)
    )
    daily_totals = query_db(
        'SELECT date, SUM(amount) AS total FROM expenses WHERE user_id = %s GROUP BY date ORDER BY date ASC',
        (g.user['id'],)
    )
    total_count = query_db('SELECT COUNT(*) AS count FROM expenses WHERE user_id = %s', (g.user['id'],), one=True)['count']

    month_labels = [row['month_label'] for row in months]
    month_values = [float(row['total']) for row in months]
    category_labels = [row['category'] for row in categories]
    category_values = [float(row['total']) for row in categories]
    daily_labels = [row['date'].strftime('%d %b') if hasattr(row['date'], 'strftime') else str(row['date']) for row in daily_totals]
    daily_values = [float(row['total']) for row in daily_totals]

    current_month_total = int(month_values[-1]) if month_values else 0
    current_month_label = month_labels[-1] if month_labels else 'No data'
    monthly_average = int(sum(month_values) / len(month_values)) if month_values else 0
    top_category = max(categories, key=lambda row: row['total'])['category'] if categories else None
    top_months = sorted(months, key=lambda row: row['total'], reverse=True)[:3]
    top_months = [(row['month_label'], int(row['total'])) for row in top_months]
    progress_base = max(month_values) if month_values else 1
    current_month_progress = int(min(current_month_total / progress_base * 100, 100))
    monthly_change_text = 'Compare spending across months to see trends.'

    return render_template(
        'dashboard.html',
        current_month_total=current_month_total,
        current_month_label=current_month_label,
        current_month_progress=current_month_progress,
        monthly_average=monthly_average,
        top_category=top_category,
        total_count=total_count,
        top_months=top_months,
        month_labels=month_labels,
        month_values=month_values,
        category_labels=category_labels,
        category_values=category_values,
        daily_labels=daily_labels,
        daily_values=daily_values,
        monthly_change_text=monthly_change_text
    )


@app.route('/add_expense', methods=('POST',))
@login_required
def add_expense():
    item = request.form['item'].strip()
    amount = request.form['amount']
    category = request.form['category']
    date = request.form['date']

    if item and amount and category and date:
        db = get_db()
        with db.cursor() as cursor:
            cursor.execute(
                'INSERT INTO expenses (user_id, item, amount, category, date) VALUES (%s, %s, %s, %s, %s)',
                (g.user['id'], item, float(amount), category, date)
            )
        db.commit()

    return redirect(url_for('tracker'))


@app.route('/delete_expense', methods=('POST',))
@login_required
def delete_expense():
    expense_id = request.form['expense_id']
    db = get_db()
    with db.cursor() as cursor:
        cursor.execute('DELETE FROM expenses WHERE id = %s AND user_id = %s', (expense_id, g.user['id']))
    db.commit()
    return redirect(url_for('tracker'))


@app.route('/report')
@login_required
def report():
    expenses = query_db('SELECT item, amount, category, date FROM expenses WHERE user_id = %s ORDER BY date ASC', (g.user['id'],))
    total = sum([row['amount'] for row in expenses]) if expenses else 0
    daily = {}
    categories = {}
    for row in expenses:
        daily.setdefault(row['date'], {'total': 0, 'count': 0})
        daily[row['date']]['total'] += row['amount']
        daily[row['date']]['count'] += 1
        categories[row['category']] = categories.get(row['category'], 0) + row['amount']

    unique_dates = sorted(daily.keys())
    average = total / len(unique_dates) if unique_dates else 0
    top_categories = sorted(categories.items(), key=lambda item: item[1], reverse=True)[:5]

    return render_template(
        'report.html',
        total=total,
        average=average,
        top_categories=top_categories,
        daily=daily,
        month=unique_dates[0] if unique_dates else None
    )


if __name__ == '__main__':
    with app.app_context():
        init_db()
    app.run(debug=True)
