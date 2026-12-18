import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.species.deleteMany();
  await prisma.species.createMany({
    data: [
      { commonName: "Milkfish", scientificName: "Chanos chanos", category: "Marine fish", description: "A commercially important fish commonly cultured in coastal ponds." },
      { commonName: "Tilapia", scientificName: "Oreochromis niloticus", category: "Freshwater fish", description: "A freshwater fish widely raised in inland aquaculture." },
      { commonName: "Yellowfin tuna", scientificName: "Thunnus albacares", category: "Marine fish", description: "A pelagic tuna species found in tropical and subtropical waters." },
      { commonName: "Indian sardine", scientificName: "Sardinella longiceps", category: "Marine fish", description: "A small schooling fish commonly caught in coastal fisheries." },
      { commonName: "Black tiger shrimp", scientificName: "Penaeus monodon", category: "Crustacean", description: "A large penaeid shrimp produced in aquaculture and coastal fisheries." },
      { commonName: "Round scad", scientificName: "Decapterus macrosoma", category: "Marine fish", description: "A small pelagic fish commonly sold as galunggong." }
    ]
  });
  console.log("Seeded 6 sample species.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

