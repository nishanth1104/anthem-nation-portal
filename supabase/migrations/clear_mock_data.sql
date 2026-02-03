-- Clear Mock Data
-- Run this to remove all mock/test data from billing and invoices
-- WARNING: This will delete ALL data in these tables. Use with caution.

BEGIN;

-- Clear invoice line items first (foreign key dependency)
DELETE FROM invoice_line_items
WHERE invoice_id IN (
  SELECT id FROM invoices
  WHERE invoice_number LIKE 'INV-%'
);

-- Clear invoices
DELETE FROM invoices
WHERE invoice_number LIKE 'INV-%';

-- Clear billing transactions
DELETE FROM billing_transactions
WHERE provider_transaction_id LIKE 'txn_%'
   OR provider_transaction_id LIKE 'test_%';

-- Clear billing customers (if any mock data was added)
DELETE FROM billing_customers
WHERE provider_customer_id LIKE 'cust_test_%';

COMMIT;

-- Show remaining counts
SELECT 'invoices' as table_name, count(*) as remaining_rows FROM invoices
UNION ALL
SELECT 'invoice_line_items', count(*) FROM invoice_line_items
UNION ALL
SELECT 'billing_transactions', count(*) FROM billing_transactions
UNION ALL
SELECT 'billing_customers', count(*) FROM billing_customers;
