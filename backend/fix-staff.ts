import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  let user = await prisma.user.findUnique({ where: { email: "staff@pchub.com" } });
  if (!user) {
    console.log("User not found!");
    return;
  }
  
  console.log("Current user hash:", user.passwordHash);
  
  const isValid = await bcrypt.compare("Staff@123", user.passwordHash);
  console.log("Is password Staff@123 valid?", isValid);
  
  if (!isValid) {
    console.log("Fixing password hash directly...");
    const newHash = await bcrypt.hash("Staff@123", 10);
    await prisma.user.update({
      where: { email: "staff@pchub.com" },
      data: { passwordHash: newHash }
    });
    console.log("Password hash fixed! You can now login with Staff@123");
  }
}

main().finally(() => prisma.$disconnect());
