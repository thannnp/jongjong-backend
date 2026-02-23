-- CreateTable
CREATE TABLE "branch_roles" (
    "id" SERIAL NOT NULL,
    "merchant_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 0,
    "is_custom" BOOLEAN NOT NULL DEFAULT false,
    "branch_id" UUID,

    CONSTRAINT "branch_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_staffs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "branch_role_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "hired_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branch_staffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_role_permissions" (
    "branch_role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,

    CONSTRAINT "branch_role_permissions_pkey" PRIMARY KEY ("branch_role_id","permission_id")
);

-- CreateTable
CREATE TABLE "branch_customers" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "last_visit" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branch_customers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "branch_staffs_user_id_idx" ON "branch_staffs"("user_id");

-- CreateIndex
CREATE INDEX "branch_staffs_branch_id_idx" ON "branch_staffs"("branch_id");

-- CreateIndex
CREATE INDEX "branch_staffs_merchant_id_idx" ON "branch_staffs"("merchant_id");

-- CreateIndex
CREATE INDEX "branch_customers_branch_id_idx" ON "branch_customers"("branch_id");

-- CreateIndex
CREATE INDEX "branch_customers_user_id_idx" ON "branch_customers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "branch_customers_branch_id_user_id_key" ON "branch_customers"("branch_id", "user_id");

-- AddForeignKey
ALTER TABLE "branch_roles" ADD CONSTRAINT "branch_roles_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_roles" ADD CONSTRAINT "branch_roles_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_staffs" ADD CONSTRAINT "branch_staffs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_staffs" ADD CONSTRAINT "branch_staffs_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_staffs" ADD CONSTRAINT "branch_staffs_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_staffs" ADD CONSTRAINT "branch_staffs_branch_role_id_fkey" FOREIGN KEY ("branch_role_id") REFERENCES "branch_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_role_permissions" ADD CONSTRAINT "branch_role_permissions_branch_role_id_fkey" FOREIGN KEY ("branch_role_id") REFERENCES "branch_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_role_permissions" ADD CONSTRAINT "branch_role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_customers" ADD CONSTRAINT "branch_customers_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_customers" ADD CONSTRAINT "branch_customers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
