# Backend for a2ztest Interview Hub

This directory contains the backend services for the a2ztest Interview Hub application. It is built using FastAPI, a modern, fast (high-performance) web framework for building APIs with Python 3.7+ based on standard Python type hints.

## Technologies Used

-   **FastAPI**: Web framework for building the API.
-   **SQLAlchemy**: SQL toolkit and Object-Relational Mapper (ORM) for interacting with the database.
-   **Alembic**: Lightweight database migration tool for SQLAlchemy.
-   **Uvicorn**: ASGI server for running the FastAPI application (development).
-   **Gunicorn**: WSGI HTTP server, used in conjunction with Uvicorn for production deployments.
-   **PyJWT**: For handling JWT (JSON Web Tokens) for authentication.
-   **Passlib**: For password hashing.
-   **python-multipart**: For handling form data and file uploads.
-   **pandas**: For processing CSV/Excel files for candidate and question uploads.
-   **fastapi-mail**: For sending email notifications.
-   **python-dotenv / pydantic-settings**: For managing environment variables.
-   **PyMySQL**: MySQL database driver.
-   **Docker**: For containerization and deployment.

## Setup and Installation

Follow these steps to set up the backend for local development:

1.  **Navigate to the Project Root Directory**:
    Ensure you are in the root directory of your project (the parent directory of `backend/`).
    ```bash
    # If you are in the backend directory, go up one level:
    # cd .. 
    ```

2.  **Create a Virtual Environment** (recommended, from project root):
    ```bash
    python -m venv venv
    ```

3.  **Activate the Virtual Environment**:
    -   **Windows (PowerShell)**:
        ```bash
        .\venv\Scripts\activate
        ```
    -   **macOS/Linux**:
        ```bash
        source venv/bin/activate
        ```

4.  **Install Dependencies**:
    Install all required Python packages using pip:
    ```bash
    pip install -r backend/requirements.txt
    ```

5.  **Database Configuration**:
    This application uses SQLAlchemy and Alembic for database management.
    -   Ensure you have a MySQL (or other configured database) instance running.
    -   Database connection details are managed via environment variables (see next step).

6.  **Environment Variables (`.env` File)**:
    Create a `.env` file directly in the `backend/` directory if one doesn't exist. This file will hold your environment-specific configurations.

    The `APP_ENV` variable determines which set of prefixed variables (`DEV_`, `QA_`, `PROD_`) are loaded.

    Example `backend/.env` content:

    ```env
    # --- Global Settings ---
    # IMPORTANT: Change SECRET_KEY to a strong, random key for production!
    SECRET_KEY="your_super_secret_global_key_here"
    ALGORITHM="HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES="30" # Token expiration in minutes

    # --- Development Environment (APP_ENV=development) ---
    DEV_DB_TYPE="mysql+pymysql"
    DEV_DB_USER="root"
    DEV_DB_PASSWORD="1234"
    DEV_DB_HOST="localhost"
    DEV_DB_PORT="3306"
    DEV_DB_NAME="career_navigator"
    DEV_DATABASE_URL="mysql+pymysql://root:1234@localhost/career_navigator"
    DEV_EXAM_FRONTEND_URL="http://localhost:8080" # Frontend URL for exam links
    DEV_API_BASE_URL="http://127.0.0.1:8000"     # Backend's own URL (used for constructing API URLs if needed)
    DEV_CORS_ORIGINS="http://localhost:8080,http://127.0.0.1:8080,http://localhost:8081" # Comma-separated list of allowed origins

    # Mail configuration for sending invitations in Development
    DEV_MAIL_USERNAME="uplunlimitedpowerfullearning@gmail.com"
    DEV_MAIL_PASSWORD="xfwd emfd dgtb ogbt" # Use Google App Password if 2FA is enabled
    DEV_MAIL_FROM="uplunlimitedpowerfullearning@gmail.com"
    DEV_MAIL_PORT="587"
    DEV_MAIL_SERVER="smtp.gmail.com"
    DEV_MAIL_STARTTLS="True"
    DEV_MAIL_SSL_TLS="False"

    # --- QA Environment (APP_ENV=qa) ---
    QA_DB_TYPE="mysql+pymysql"
    QA_DB_USER="qa_user"
    QA_DB_PASSWORD="qa_password"
    QA_DB_HOST="qa_db_host"
    QA_DB_PORT="3306"
    QA_DB_NAME="qa_career_navigator"
    QA_DATABASE_URL="mysql+pymysql://qa_user:qa_password@qa_db_host/qa_career_navigator"
    QA_EXAM_FRONTEND_URL="http://your-qa-frontend.com"
    QA_API_BASE_URL="http://your-qa-backend.com"
    QA_CORS_ORIGINS="http://your-qa-frontend.com"

    # Mail configuration for QA
    QA_MAIL_USERNAME="your_qa_email@example.com"
    QA_MAIL_PASSWORD="your_qa_email_password"
    QA_MAIL_FROM="your_qa_email@example.com"
    QA_MAIL_PORT="587"
    QA_MAIL_SERVER="smtp.example.com"
    QA_MAIL_STARTTLS="True"
    QA_MAIL_SSL_TLS="False"

    # --- Production Environment (APP_ENV=production) ---
    PROD_DB_TYPE="mysql+pymysql"
    PROD_DB_USER="prod_user"
    PROD_DB_PASSWORD="prod_password"
    PROD_DB_HOST="prod_db_host"
    PROD_DB_PORT="3306"
    PROD_DB_NAME="prod_career_navigator"
    PROD_DATABASE_URL="mysql+pymysql://prod_user:prod_password@prod_db_host/prod_career_navigator"
    PROD_EXAM_FRONTEND_URL="http://172.232.122.64:8080"
    PROD_API_BASE_URL="http://172.232.122.119:8000"
    PROD_CORS_ORIGINS="http://172.232.122.64:8080" # Production frontend URL

    # Mail configuration for Production (Strongly recommend using a dedicated transactional email service)
    PROD_MAIL_USERNAME="uplunlimitedpowerfullearning@gmail.com"
    PROD_MAIL_PASSWORD="xfwd emfd dgtb ogbt" # Use Google App Password, or preferably, a dedicated email service API Key
    PROD_MAIL_FROM="uplunlimitedpowerfullearning@gmail.com"
    PROD_MAIL_PORT="587"
    PROD_MAIL_SERVER="smtp.gmail.com"
    PROD_MAIL_STARTTLS="True"
    PROD_MAIL_SSL_TLS="False"
    ```
    **Security Note**: Never commit your `.env` file with sensitive production credentials to version control. Use environment variables provided by your hosting platform in production.

7.  **Run Database Migrations**:
    Apply the database schema changes using Alembic. This will create or update the necessary tables in your database.
    ```bash
    # Ensure you are in the project root directory and virtual environment is active
    python -m alembic -c backend/alembic.ini upgrade head
    ```

8.  **Initialize Database Tables and Data**:
    Run this script once to create all database tables and seed initial data (admin user, admin supervisor) if they don't already exist. Ensure your virtual environment is active and you are in the project root directory.
    ```bash
    python backend/create_tables.py
    ```

## Running the Application

### Local Development (Development Environment)

To run the backend for local development with automatic code reloading (run from the **project root directory**):

-   **Windows (PowerShell)**:
    ```bash
    $env:APP_ENV='development'; python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload --reload-exclude frontend
    ```
-   **macOS/Linux**:
    ```bash
    APP_ENV=development python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload --reload-exclude frontend
    ```
    *Note: The `backend/main.py` file includes a `sys.path` modification to ensure `backend` is treated as a package when run via `python -m uvicorn backend.main:app` from the project root, allowing for absolute imports (e.g., `from backend.module import ...`).*

The backend API will now be running at `http://localhost:8000`. You can access the API documentation (Swagger UI) at `http://localhost:8000/docs` and ReDoc at `http://localhost:8000/redoc`.

### QA Environment

To run the backend in a QA environment (run from the **project root directory**):

-   **Windows (PowerShell)**:
    ```bash
    $env:APP_ENV='qa'; python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
    ```
-   **macOS/Linux**:
    ```bash
    APP_ENV=qa python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
    ```

### Production Environment

For production deployments, it is recommended to use `gunicorn` with `uvicorn.workers.UvicornWorker` for better performance and robustness (run from the **project root directory**):

-   **Windows (PowerShell)**:
    ```bash
    $env:APP_ENV='production'; gunicorn backend.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
    ```
-   **macOS/Linux**:
    ```bash
    APP_ENV=production gunicorn backend.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
    ```
    *   `--workers 4`: Specifies the number of worker processes (adjust based on CPU cores).
    *   `--worker-class uvicorn.workers.UvicornWorker`: Integrates Uvicorn as the worker class for Gunicorn.
    *   `--bind 0.0.0.0:8000`: Binds the server to all network interfaces on port 8000.

## Docker Deployment

A `Dockerfile` is provided in the `backend/` directory for containerizing the application. This is the recommended approach for cloud deployments.

1.  **Build the Docker Image** (from the project root directory):
    ```bash
    docker build -t a2ztest-backend:latest -f backend/Dockerfile .
    ```
2.  **Run the Docker Container**:
    ```bash
    docker run -d --name a2ztest-backend-app -p 8000:8000 a2ztest-backend:latest
    ```
    **Note**: For production Docker deployments, environment variables (like `APP_ENV`, database credentials, and mail settings) should be passed securely at runtime (e.g., using `--env-file` or `-e` flags, or a secrets management service).

## Frontend Static File Serving

**Note**: The backend is currently *not* configured to serve the frontend static files. It is assumed the frontend will be deployed and served independently (e.g., via a dedicated static site host or CDN).

If you wish to configure the backend to serve the frontend, you would need to uncomment the `app.mount` line in `backend/main.py` and ensure the `frontend/dist` directory exists (by running `npm run build` in the `frontend/` directory).

## Email Configuration

Email sending is handled by `