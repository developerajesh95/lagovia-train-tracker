# Use an official lightweight Python image
# FROM arm64v8/python:3.13-alpine
FROM python:3.13-alpine

RUN apk add --no-cache gcc python3-dev libffi-dev musl-dev

# Set the working directory inside the container
WORKDIR /app

# Prevent Python from writing .pyc files and enable unbuffered logging
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1


COPY ./pyproject.toml ./

# Install system dependencies if any are needed (httpx and fastapi don't strictly require complex C-extensions)
# Then install Python packages directly to keep things simple
RUN pip install --no-cache-dir poetry && \
    poetry config virtualenvs.create false && \
    poetry install --no-interaction --no-ansi --no-root

# Copy the rest of the application code into the container
COPY . .

# Expose the port FastAPI will run on
EXPOSE 8000

# Command to run the application using Uvicorn
CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]