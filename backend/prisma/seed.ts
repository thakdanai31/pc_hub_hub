import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("๐ฑ เริ่มต้นการ Seed ข้อมูลชุดใหม่ (ภาษาไทย)...");

  // 1. ล้างข้อมูลเก่า (Clean up)
  await prisma.auditLog.deleteMany();
  await prisma.claim.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.paymentSlip.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productAttribute.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.userAddress.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  console.log("๐น ล้างข้อมูลเดิมเรียบร้อยแล้ว");

  // 2. สร้างผู้ใช้งาน (Users)
  const passwordHash = await bcrypt.hash("Admin@123", 10);
  const staffPassword = await bcrypt.hash("Staff@123", 10);
  const customerPassword = await bcrypt.hash("Customer@123", 10);

  const admin = await prisma.user.create({
    data: {
      firstName: "ผู้ดูแลระบบ",
      lastName: "สูงสุด",
      email: "admin@pchub.com",
      phone: "0925923953",
      passwordHash,
      role: "ADMIN",
    },
  });

  const staff = await prisma.user.create({
    data: {
      firstName: "เจ้าหน้าที่",
      lastName: "ระบบ",
      email: "staff@pchub.com",
      passwordHash: staffPassword,
      role: "STAFF",
    },
  });

  const customer = await prisma.user.create({
    data: {
      firstName: "สมชาย",
      lastName: "ใจดี",
      email: "customer@pchub.com",
      passwordHash: customerPassword,
      role: "CUSTOMER",
    },
  });

  console.log("๐ค สร้างบัญชีผู้ใช้ (Admin, Staff, Customer) สำเร็จ");

  // 3. สร้างหมวดหมู่ (Categories)
  const categoriesData = [
    { name: "ซีพียู", slug: "cpu", description: "หน่วยประมวลผลกลางประสิทธิภาพสูง" },
    { name: "การ์ดจอ", slug: "gpu", description: "กราฟิกการ์ดสำหรับการเล่นเกมและทำงาน" },
    { name: "เมนบอร์ด", slug: "motherboard", description: "แผงวงจรหลักสำหรับคอมพิวเตอร์" },
    { name: "หน่วยความจำ (RAM)", slug: "ram", description: "แรม DDR4 และ DDR5" },
    { name: "อุปกรณ์เก็บข้อมูล", slug: "storage", description: "SSD และ HDD ความเร็วสูง" },
  ];

  const categories = await Promise.all(
    categoriesData.map((cat) => prisma.category.create({ data: cat }))
  );

  const cat = (name: string) => categories.find((c) => c.name === name)!;

  // 4. สร้างยี่ห้อ (Brands)
  const brandsData = [
    { name: "ASUS", slug: "asus", website: "https://www.asus.com" },
    { name: "MSI", slug: "msi", website: "https://www.msi.com" },
    { name: "Intel", slug: "intel", website: "https://www.intel.com" },
    { name: "AMD", slug: "amd", website: "https://www.amd.com" },
    { name: "Samsung", slug: "samsung", website: "https://www.samsung.com" },
  ];

  const brands = await Promise.all(
    brandsData.map((b) => prisma.brand.create({ data: b }))
  );

  const brand = (name: string) => brands.find((b) => b.name === name)!;

  console.log("๐ หมวดหมู่และยี่ห้อสินค้าพร้อมใช้งาน");

  // 5. สร้างสินค้าตัวอย่าง (Products)
  const productsData = [
    {
      sku: "CPU-INTEL-I7-14700K",
      slug: "intel-core-i7-14700k",
      name: "Intel Core i7-14700K Processor",
      description: "20 คอร์ 28 เธรด ความเร็วสูงสุด 5.6 GHz ฮาร์ดแวร์ระดับท็อปสำหรับเกมเมอร์",
      price: 1.00,
      stockQty: 50,
      warrantyMonths: 36,
      categoryId: cat("ซีพียู").id,
      brandId: brand("Intel").id,
    },
    {
      sku: "GPU-ASUS-RTX4070TI",
      slug: "asus-tuf-rtx4070ti-super",
      name: "ASUS TUF Gaming GeForce RTX 4070 Ti SUPER 16GB",
      description: "กราฟิกการ์ดรุ่นใหม่ล่าสุด พร้อมระบบระบายความร้อนระดับพรีเมียม",
      price: 3.00,
      stockQty: 20,
      warrantyMonths: 36,
      categoryId: cat("การ์ดจอ").id,
      brandId: brand("ASUS").id,
    },
    {
      sku: "MB-MSI-Z790-EDGE",
      slug: "msi-mpg-z790-edge-wifi",
      name: "MSI MPG Z790 EDGE WIFI Motherboard",
      description: "เมนบอร์ดสีขาวสวยงาม รองรับ DDR5 และ Wi-Fi 6E",
      price: 2.50,
      stockQty: 15,
      warrantyMonths: 36,
      categoryId: cat("เมนบอร์ด").id,
      brandId: brand("MSI").id,
    },
    {
      sku: "RAM-AMD-EXP-32GB",
      slug: "gskill-trident-z5-neo-32gb",
      name: "G.Skill Trident Z5 Neo 32GB (2x16GB) DDR5 6000MHz",
      description: "หน่วยความจำความเร็วสูง ปรับแต่งมาเพื่อแพลตฟอร์ม AMD โดยเฉพาะ",
      price: 1.50,
      stockQty: 100,
      warrantyMonths: 0, // Lifetime (0 as infinite)
      categoryId: cat("หน่วยความจำ (RAM)").id,
      brandId: brand("AMD").id,
    },
    {
      sku: "SSD-SAM-990PRO-2TB",
      slug: "samsung-990-pro-2tb",
      name: "Samsung 990 PRO 2TB NVMe M.2 SSD",
      description: "ไดรฟ์เก็บข้อมูลที่เร็วที่สุดในโลก พร้อมความจุจุใจ 2TB",
      price: 4.00,
      stockQty: 30,
      warrantyMonths: 60,
      categoryId: cat("อุปกรณ์เก็บข้อมูล").id,
      brandId: brand("Samsung").id,
    },
  ];

  await Promise.all(
    productsData.map((p) => prisma.product.create({ data: p }))
  );

  console.log("๐ฆ สร้างสินค้าตัวอย่าง 5 รายการเรียบร้อย");

  console.log("\nโ… การ Seed ข้อมูลเสร็จสมบูรณ์!");
  console.log("\n💡 ข้อมูลบัญชีสำหรับทดสอบ:");
  console.log("   ผู้ดูแลระบบ: admin@pchub.com / Admin@123");
  console.log("   เจ้าหน้าที่: staff@pchub.com / Staff@123");
  console.log("   ลูกค้า: customer@pchub.com / Customer@123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
