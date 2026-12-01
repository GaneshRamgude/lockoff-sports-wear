-- ============================================================================
-- LOCKOFF Sportswear — PostgreSQL / Supabase Row-Level Security (RLS)
-- Apply after running prisma db push --schema=prisma/schema.postgres.prisma
-- ============================================================================

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Address" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomerPreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ConsentRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportTicket" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;

-- Example Supabase policies assuming auth.uid() maps to "User".id
CREATE POLICY "Users read own profile" ON "User"
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "Users manage own addresses" ON "Address"
  FOR ALL USING (auth.uid()::text = "userId");

CREATE POLICY "Users read own orders" ON "Order"
  FOR SELECT USING (auth.uid()::text = "userId");

CREATE POLICY "Users manage own support tickets" ON "SupportTicket"
  FOR ALL USING (auth.uid()::text = "userId");
