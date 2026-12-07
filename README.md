# Phone Number Lookup API

A Node.js / Express API that parses and validates international phone numbers using `libphonenumber-js/max` and authenticates requests with HMAC-SHA-256 hashed company API keys stored in Neon Postgres.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables in `.env.local` (or `.env`), using `.env.example` as a template:

```bash
cp .env.example .env.local
```

Generate a strong `API_KEY_PEPPER` secret:

```bash
openssl rand -hex 32
```

Set in `.env.local`:
- `DATABASE_URL`: Your Neon Postgres connection string (TLS is required).
- `API_KEY_PEPPER`: The generated 64-character hex secret.
- `PORT`: Listening port (defaults to `3000`).
- `NODE_ENV`: Set to `production` to enforce HTTPS (`req.secure` or `X-Forwarded-Proto: https`).

Never commit `.env`, `.env.local`, `DATABASE_URL`, or `API_KEY_PEPPER` to source control.

3. Run the database migration (creates `company` and `"api-key"`):

```bash
npm run migrate
```

## Company & API Key Management

1. Add a company in Neon Postgres (for example, via `psql` or the Neon SQL Editor):

```sql
INSERT INTO company (company_name, spoc_name, spoc_email)
VALUES ('Acme Corp', 'Jane Doe', 'jane@acme.example')
RETURNING id;
```

2. Generate an API key for that company ID (the plaintext key is printed once):

```bash
npm run api-key:generate -- --company-id 1
```

A company can have multiple API keys; only the HMAC-SHA-256 hex digest is stored in `"api-key"`.

## Running the Server

```bash
npm start
```

## Usage (`POST /num-fetch`)

Interactive HTML API documentation is available without an API key at [`GET /num-fetch/api-doc`](/num-fetch/api-doc) (for example, `http://localhost:3000/num-fetch/api-doc`).

Send a JSON body with a single `phone` string containing digits and an optional leading `+`, including the country calling code.

Example request (usable in Postman, Make, or n8n):

```bash
curl -X POST 'https://platform.mantracare.com/num-fetch' \
  -H "X-API-Key: $NUM_FETCH_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"phone":"918076068155"}'
```

Both `{"phone":"918076068155"}` and `{"phone":"+918076068155"}` return `200 OK` with:

```json
{
  "phone_data": {
    "success": true,
    "countryCode": "91",
    "country": "IN",
    "nationalNumber": "8076068155",
    "fullNumber": "+918076068155",
    "internationalFormat": "+91 80760 68155"
  }
}
```

## Tests

```bash
npm test
```
