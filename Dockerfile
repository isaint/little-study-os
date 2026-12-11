FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    SF_WEB_DIR=/app/apps/web \
    SF_PACKS_DIR=/app/packs \
    SF_DB_PATH=/app/data/littlestudy.db

WORKDIR /app

COPY server/requirements.txt /app/server/requirements.txt
RUN pip install --no-cache-dir -r /app/server/requirements.txt

# Optional: uncomment below if using SF_STORAGE_BACKEND=azure_blob
# COPY server/requirements-azure.txt /app/server/requirements-azure.txt
# RUN pip install --no-cache-dir -r /app/server/requirements-azure.txt

COPY server /app/server
COPY apps/web /app/apps/web
COPY packs /app/packs
RUN mkdir -p /app/data && find /app/apps/web -name ".*" -type f -delete

EXPOSE 8000

CMD ["uvicorn", "app:app", "--app-dir", "/app/server", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips=*"]
