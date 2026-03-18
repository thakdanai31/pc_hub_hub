import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "admin@pchub.com";
  const passwordHash = await bcrypt.hash("Admin@123", 10);
  
  const user = await prisma.user.update({
    where: { email },
    data: { 
      passwordHash,
      isActive: true,
      role: "ADMIN"
    }
  });
  
  console.log(`✅ Force Updated Admin: ${user.email}`);
  console.log(`✅ Role: ${user.role}, Status: ${user.isActive}`);
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
