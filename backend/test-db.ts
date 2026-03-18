import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

async function testConnection() {
  console.log("๐ฑ Testing Database Connection...");
  console.log("Target URL:", process.env.DATABASE_URL?.replace(/:[^:]+@/, ":****@"));

  const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$connect();
    console.log("โ… Connection Successful!");
    
    const userCount = await prisma.user.count();
    console.log(`๐ค Total Users in DB: ${userCount}`);
    
    const admin = await prisma.user.findUnique({ where: { email: "admin@pchub.com" } });
    if (admin) {
      console.log("โœ… Admin Account Found:", admin.email);
      console.log("Role:", admin.role);
    } else {
      console.log("โ❌ Admin Account NOT FOUND. Please run seed script.");
    }

  } catch (error) {
    console.error("โ❌ Connection Failed!");
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
