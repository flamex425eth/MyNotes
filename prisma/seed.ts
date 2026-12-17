import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Категория «Оборудование» с подкатегориями (для 3D-навигации)
const EQUIPMENT_CHILDREN: { name: string; slug: string }[] = [
  { name: 'CPU', slug: 'equipment-cpu' },
  { name: 'RAM', slug: 'equipment-ram' },
  { name: 'Motherboard', slug: 'equipment-motherboard' },
  { name: 'GPU', slug: 'equipment-gpu' },
  { name: 'Storage', slug: 'equipment-storage' },
  { name: 'PSU', slug: 'equipment-psu' },
  { name: 'Cooling', slug: 'equipment-cooling' },
]

async function main() {
  const equipment = await prisma.category.upsert({
    where: { slug: 'equipment' },
    update: {},
    create: { name: 'Оборудование', slug: 'equipment' },
  })

  for (const child of EQUIPMENT_CHILDREN) {
    await prisma.category.upsert({
      where: { slug: child.slug },
      update: { parentId: equipment.id },
      create: { name: child.name, slug: child.slug, parentId: equipment.id },
    })
  }

  console.log('Категория «Оборудование» и подкатегории готовы')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })