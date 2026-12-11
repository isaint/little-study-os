# Deploying LittleStudy OS on Azure Container Apps (Optional Cloud Guide)

For families who want HTTPS access anywhere with zero public storage exposure, LittleStudy OS runs cleanly as a single Azure Container App (`0.5 vCPU / 1 GiB`) backed by a private Azure Storage Account over VNet + Private Endpoint + Managed Identity (zero storage keys).

## Recommended Architecture
1. **Virtual Network + Delegated Subnets**:
   - Container Apps Environment subnet (`/23`, delegated to `Microsoft.App/environments`)
   - Private Endpoint subnet (`/24`)
2. **Private Blob Storage (`publicNetworkAccess: Disabled`, `allowSharedKeyAccess: false`)**:
   - Private Endpoint (`blob`) + Private DNS Zone (`privatelink.blob.core.windows.net`)
   - Grant the Container App's **System-Assigned Managed Identity** `Storage Blob Data Contributor`
3. **Container App Configuration**:
   - Uncomment `requirements-azure.txt` in `Dockerfile` (or install `azure-identity` + `azure-storage-blob`)
   - Set environment variables:
     - `SF_STORAGE_BACKEND=azure_blob`
     - `DATA_BLOB_ACCOUNT=<your-storage-account-name>`
     - `DATA_BLOB_CONTAINER=appdata`
     - `DATA_BLOB_NAME=littlestudy.db`
     - `SF_DB_PATH=/tmp/littlestudy-data/littlestudy.db`
     - `SF_INITIAL_PASSWORD=<your-6-digit-passcode>`
     - `SF_INITIAL_PIN=<your-4-to-6-digit-pin>`
4. **Custom Domain + Free Managed TLS**:
   - Add a `CNAME` record pointing `<subdomain>.yourdomain.com` to the Container App FQDN
   - Add a `TXT` record `asuid.<subdomain>` with the Container App custom domain verification ID
   - Run `az containerapp hostname add` and `az containerapp hostname bind --validation-method CNAME`
