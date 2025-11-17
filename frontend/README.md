# a2ztest Interview Hub

This is a full-stack application for managing the interview process, from creating question banks to scheduling exams and viewing results.

## Project Structure

The project is divided into a `frontend` and a `backend`.

### Frontend

The frontend is a React application built with Vite. It uses TypeScript, Tailwind CSS, and ShadCN UI components.

### Backend

The backend is a FastAPI application with a PostgreSQL database. It uses SQLAlchemy for ORM and Alembic for database migrations.

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Python (v3.10 or higher)
- MySQL

### Installation & Running Locally

#### Backend

1.  Navigate to the project root directory:
    ```bash
    cd cloud a2zmytest # If you are not already in the root
    ```
2.  Set the `APP_ENV` environment variable to `development`.
    *   **Linux/macOS:**
        ```bash
        export APP_ENV=development
        ```
    *   **Windows (Command Prompt):**
        ```cmd
        set APP_ENV=development
        ```
    *   **Windows (PowerShell):**
        ```powershell
        $env:APP_ENV="development"
        ```
    This will ensure the backend loads `DEV_` prefixed variables from your `.env` file.
3.  Navigate to the `backend` directory, create a virtual environment, install dependencies, and run migrations:
    ```bash
    cd backend
    python -m venv venv
    source venv/bin/activate  # On Windows, use `venv\Scripts\activate`
    pip install -r requirements.txt
    alembic upgrade head
    ```
4.  Ensure you have a `.env` file in the `backend` directory with `DEV_` prefixed variables for your database and mail settings. Example:
    ```env
    # .env content example (backend/.env)
    DEV_DB_TYPE=mysql
    DEV_DB_USER=root
    DEV_DB_PASSWORD="1234"
    DEV_DB_HOST=localhost
    DEV_DB_PORT=3306
    DEV_DB_NAME=hireflow_db
    DEV_DATABASE_URL="mysql+mysqlconnector://root:1234@localhost:3306/hireflow_db"

    DEV_MAIL_SERVER=smtp.gmail.com
    DEV_MAIL_PORT=587
    DEV_MAIL_SSL_TLS=False
    DEV_MAIL_STARTTLS=True
    DEV_MAIL_USERNAME=your-email@gmail.com
    DEV_MAIL_PASSWORD="your-app-password"
    DEV_MAIL_FROM=your-email@gmail.com

    DEV_CORS_ORIGINS="http://localhost:8080,http://127.0.0.1:8080" # Your frontend URLs
    ```
5.  **Run the backend from the project root directory**:
    ```bash
    cd .. # Go back to the project root if you are in the backend directory
    python -m uvicorn backend.main:app --reload
    ```
    The backend should now be running on `http://127.0.0.1:8000`.

#### Frontend

1.  Navigate to the `frontend` directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Create a `.env.development` file in the `frontend` directory with your development API URL. Example:
    ```env
    VITE_API_BASE_URL="http://127.0.0.1:8000"
    VITE_EXAM_FRONTEND_URL="http://localhost:8080"
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```
    The frontend should now be running on `http://localhost:8080` (or another port as indicated by Vite).

### Cloud Deployment

#### Backend Deployment (Docker Recommended)

1.  **Containerization with Docker**:
    The `backend/Dockerfile` provides instructions to build a Docker image for your FastAPI application.
    *   Navigate to the project root directory (where `backend` and `frontend` folders reside).
    *   Build the Docker image:
        ```bash
        docker build -t hireflow-backend -f backend/Dockerfile .
        ```
    *   Run the Docker container (example for local testing, adjust for cloud):
        ```bash
        docker run -p 8000:8000 --env-file ./backend/.env.production hireflow-backend
        ```
        **Note**: In a real cloud environment, you would use your cloud provider's secret management system to inject environment variables securely, rather than an `--env-file`.

2.  **Environment Variables for Production**:
    For cloud deployment, ensure your production environment variables (`PROD_DB_TYPE`, `PROD_DATABASE_URL`, `PROD_MAIL_SERVER`, `PROD_CORS_ORIGINS`, etc.) are securely provided to your Docker container or server. **Do not hardcode sensitive information.** Use your cloud provider's secrets management (e.g., AWS Secrets Manager, Google Secret Manager, Azure Key Vault).
    *   The `APP_ENV` environment variable should be set to `production` in your cloud deployment to load the `PROD_` prefixed variables.

3.  **Deployment Options**:
    *   **Container Orchestration (Recommended)**: Deploy your Docker image to services like Kubernetes (EKS, GKE, AKS), AWS ECS, Google Cloud Run, or Azure Container Apps. These services handle scaling, load balancing, and health checks.
    *   **Virtual Machines**: Deploy to a VM (AWS EC2, Google Compute Engine, Azure Virtual Machines) and run the Docker container or Gunicorn directly. You would need to manage the VM, networking, and security yourself.
    *   **Serverless**: While FastAPI can be deployed to serverless functions (e.g., AWS Lambda with API Gateway), it often requires additional setup (e.g., `mangum` library) and might be more complex for stateful applications.

#### Frontend Deployment

1.  **Build for Production**:
    Before deploying, you need to create an optimized production build of the frontend.
    ```bash
    cd frontend
    npm run build
    ```
    This command will create a `dist` folder in your `frontend` directory, containing all the static assets (HTML, CSS, JavaScript) for your production application.

2.  **Environment Variables for Production**:
    Create a `.env.production` file in the `frontend` directory with your production API URLs. Example:
    ```env
    VITE_API_BASE_URL="http://your-production-backend-domain.com:8000" # Or public IP
    VITE_EXAM_FRONTEND_URL="http://your-production-frontend-domain.com"
    ```
    **Important**: The `VITE_API_BASE_URL` here **must** be the external, publicly accessible URL of your backend.

3.  **Serving the Frontend in the Cloud**:
    The `dist` folder generated by `npm run build` should be served by a static file hosting service or a web server in your cloud environment.
    *   **Recommended**: Use a dedicated static site hosting service (e.g., Netlify, Vercel, AWS S3 + CloudFront, Google Cloud Storage + CDN, Azure Static Web Apps). These services are optimized for serving static content, offer global reach (CDNs), and integrate well with CI/CD pipelines.
    *   **Alternative (if using a VM)**: Configure a web server like Nginx or Apache to serve the contents of the `dist` folder. Your web server would also be responsible for proxying API requests from the frontend to your FastAPI backend.

**Important Notes for Cloud Deployment**:

*   **Separation of Concerns**: In a real cloud setup, it's generally best practice to deploy your frontend static assets and your backend API separately. The frontend (static files) can be served by a CDN or static hosting service, and the backend (FastAPI) by a container service or VM.
*   **Environment Variables**: Never commit sensitive `.env` files directly to your repository. Use secure methods for managing secrets in the cloud.
*   **`.gitignore`**: Ensure `dist/` and `node_modules/` are listed in your `frontend/.gitignore` file, and `venv/`, `__pycache__/`, and `.env` (unless specifically needed for build process) are in your `backend/.gitignore` file. 