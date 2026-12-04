FROM python:3.10-slim

WORKDIR /app

# System dependencies (git-lfs for large files)
RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    git-lfs \
    && rm -rf /var/lib/apt/lists/* \
    && git lfs install

# Copy requirements and install Python dependencies
COPY requirements-hf.txt .
RUN pip install --no-cache-dir -r requirements-hf.txt

# Create a non-root user for security
RUN useradd -m -u 1000 user

# Copy application code (owned by the app user so the index can be updated)
COPY --chown=user:user app.py .
COPY --chown=user:user backend/ ./backend/
RUN chown user:user /app
USER user

# Set environment variables
ENV HOME=/home/user \
    FAISS_INDEX_PATH=/app/backend/faiss_index \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1

# Expose the port HF Spaces expects
EXPOSE 7860

# Run the application
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860"]
