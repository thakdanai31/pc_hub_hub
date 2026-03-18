import { PrismaClient } from "./src/generated/prisma/client.js";
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.purchaseOrder.count();
  console.log(`Total orders: ${count}`);
  const orders = await prisma.purchaseOrder.findMany({
    take: 5,
    include: {
      user: true,
      payment: true
    }
  });
  console.log(JSON.stringify(orders, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
