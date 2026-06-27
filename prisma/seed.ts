import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function createTenant(name: string, slug: string) {
  const tenant = await prisma.tenant.upsert({
    where: { slug },
    update: { name },
    create: { name, slug },
  });

  const adminPwd = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { tenantId_login: { tenantId: tenant.id, login: "admin" } },
    update: {},
    create: { tenantId: tenant.id, name: "Administrator", login: "admin", password: adminPwd, role: "ADMIN" },
  });

  const waiterPwd = await bcrypt.hash("waiter123", 10);
  await prisma.user.upsert({
    where: { tenantId_login: { tenantId: tenant.id, login: "ali" } },
    update: {},
    create: { tenantId: tenant.id, name: "Ali Karimov", phone: "+998901234567", login: "ali", password: waiterPwd, role: "WAITER" },
  });

  const cookPwd = await bcrypt.hash("cook123", 10);
  await prisma.user.upsert({
    where: { tenantId_login: { tenantId: tenant.id, login: "oshpaz" } },
    update: {},
    create: { tenantId: tenant.id, name: "Sardor Toshmatov", login: "oshpaz", password: cookPwd, role: "COOK" },
  });

  const cashierPwd = await bcrypt.hash("cashier123", 10);
  await prisma.user.upsert({
    where: { tenantId_login: { tenantId: tenant.id, login: "kassir" } },
    update: {},
    create: { tenantId: tenant.id, name: "Malika Yusupova", login: "kassir", password: cashierPwd, role: "CASHIER" },
  });

  // Kategoriyalar
  const cats = await Promise.all([
    prisma.category.create({ data: { tenantId: tenant.id, name: "Birinchi taomlar" } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: "Ikkinchi taomlar" } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: "Ichimliklar" } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: "Salatlar" } }),
  ]);

  // Mahsulotlar
  const products = [
    { name: "Mastava", catIdx: 0, price: 18000, description: "Guruchli sho'rva" },
    { name: "Lagmon", catIdx: 0, price: 22000, description: "Qo'l lagmon" },
    { name: "Shurpa", catIdx: 0, price: 20000, description: "Qo'zichoq shurpa" },
    { name: "Osh", catIdx: 1, price: 25000, description: "O'zbek palov" },
    { name: "Dimlama", catIdx: 1, price: 28000, description: "Sabzavotli dimlama" },
    { name: "Kabob", catIdx: 1, price: 30000, description: "Lula kabob" },
    { name: "Manti", catIdx: 1, price: 22000, description: "10 dona manti" },
    { name: "Somsa", catIdx: 1, price: 8000, description: "3 dona somsa" },
    { name: "Choy", catIdx: 2, price: 5000 },
    { name: "Limonad", catIdx: 2, price: 8000 },
    { name: "Kompot", catIdx: 2, price: 6000 },
    { name: "Salat", catIdx: 3, price: 15000, description: "Tashkent salati" },
    { name: "Achchiq salat", catIdx: 3, price: 18000 },
  ];

  for (const p of products) {
    await prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: cats[p.catIdx].id,
        name: p.name,
        price: p.price,
        description: p.description,
      },
    });
  }

  // Stollar (10 ta)
  for (let i = 1; i <= 10; i++) {
    await prisma.table.create({ data: { tenantId: tenant.id, number: i } });
  }

  console.log(`  ✅ ${name} (slug: ${slug}) tayyor`);
  return tenant;
}

async function main() {
  console.log("🚀 Ma'lumotlar bazasi to'ldirilmoqda...\n");

  // Xoddogxona uchun
  await createTenant("Xoddogxona", "xoddogxona");

  console.log("\n🎉 Seed muvaffaqiyatli yakunlandi!");
  console.log("\nKirish ma'lumotlari (barcha restoranlar uchun bir xil):");
  console.log("  Restoran kodi : xoddogxona");
  console.log("  Admin         : admin / admin123");
  console.log("  Ofitsiant     : ali / waiter123");
  console.log("  Oshpaz        : oshpaz / cook123");
  console.log("  Kassir        : kassir / cashier123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
