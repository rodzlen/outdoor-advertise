# Helloooh Backend

Django REST Framework backend for Helloooh advertising platform.

## Tech Stack
- Python 3.13+
- Django 5.2+
- Django REST Framework
- uv (Python package manager)

## Setup

### Prerequisites
- Python 3.13+
- uv installed (`curl -LsSf https://astral.sh/uv/install.sh | sh`)

### Installation
```bash
# Install dependencies
uv sync

# Create .env file
cp .env.example .env

# Run migrations
uv run python manage.py migrate

# Create superuser (optional)
uv run python manage.py createsuperuser

# Run development server
uv run python manage.py runserver
```

## Development

### Using pnpm from monorepo root
```bash
# From monorepo root
pnpm dev:backend        # Run development server
pnpm migrate           # Run migrations
pnpm makemigrations    # Create new migrations
```

### Using uv directly
```bash
# From backend folder
uv run python manage.py runserver  # Run server
uv run python manage.py test       # Run tests
uv run python manage.py shell      # Django shell
```

## API Endpoints
- Admin: http://localhost:8000/admin/
- API Root: http://localhost:8000/api/

## Environment Variables
See `.env.example` for required environment variables.