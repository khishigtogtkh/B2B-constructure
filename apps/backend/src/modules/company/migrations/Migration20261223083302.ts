import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223083302 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company" add column if not exists "registration_number" text null;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_company_registration_number_unique" ON "company" ("registration_number") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_company_registration_number_unique";`);
    this.addSql(`alter table if exists "company" drop column if exists "registration_number";`);
  }

}
