import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    console.error(
      'Ошибка: переменные окружения ADMIN_EMAIL и ADMIN_PASSWORD не заданы.\n' +
        'Добавьте их в .env (см. .env.example) и запустите seed снова: npm run db:seed'
    )
    process.exit(1)
  }

  const passwordHash = await hash(password, 10)

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash },
  })

  console.log(`Администратор создан/обновлён: ${user.email} (id: ${user.id})`)
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })