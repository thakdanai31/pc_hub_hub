import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "admin@pchub.com";
  const user = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN", isActive: true }
  });
  console.log(`✅ User ${email} updated to role: ${user.role}`);
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
