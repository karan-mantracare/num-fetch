CREATE TABLE IF NOT EXISTS company (
  id BIGSERIAL PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  spoc_name TEXT,
  spoc_email VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  update_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "api-key" (
  id BIGSERIAL PRIMARY KEY,
  company_id BIGINT NOT NULL REFERENCES company(id),
  api_key VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  update_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_key_company_id ON "api-key" (company_id);

CREATE OR REPLACE FUNCTION set_update_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.update_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_company_set_update_at ON company;
CREATE TRIGGER trg_company_set_update_at
  BEFORE UPDATE ON company
  FOR EACH ROW
  EXECUTE FUNCTION set_update_at();

DROP TRIGGER IF EXISTS trg_api_key_set_update_at ON "api-key";
CREATE TRIGGER trg_api_key_set_update_at
  BEFORE UPDATE ON "api-key"
  FOR EACH ROW
  EXECUTE FUNCTION set_update_at();
