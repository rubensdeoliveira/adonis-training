const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...')

  // ==================== CRIAR ROLES ====================
  console.log('📋 Criando roles...')
  
  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: {
      name: 'admin',
      description: 'Administrador do sistema com acesso total',
      isActive: true
    }
  })

  const userRole = await prisma.role.upsert({
    where: { name: 'user' },
    update: {},
    create: {
      name: 'user',
      description: 'Usuário comum do sistema',
      isActive: true
    }
  })

  const managerRole = await prisma.role.upsert({
    where: { name: 'manager' },
    update: {},
    create: {
      name: 'manager',
      description: 'Gerente com acesso a relatórios e gestão de usuários',
      isActive: true
    }
  })

  // ==================== CRIAR PERMISSÕES ====================
  console.log('🔐 Criando permissões...')
  
  const permissions = [
    // Permissões de usuários
    { resource: 'users', action: 'create', description: 'Criar usuários' },
    { resource: 'users', action: 'read', description: 'Visualizar usuários' },
    { resource: 'users', action: 'update', description: 'Atualizar usuários' },
    { resource: 'users', action: 'delete', description: 'Deletar usuários' },
    
    // Permissões de agendamentos
    { resource: 'appointments', action: 'create', description: 'Criar agendamentos' },
    { resource: 'appointments', action: 'read', description: 'Visualizar agendamentos' },
    { resource: 'appointments', action: 'update', description: 'Atualizar agendamentos' },
    { resource: 'appointments', action: 'delete', description: 'Deletar agendamentos' },
    
    // Permissões de roles
    { resource: 'roles', action: 'create', description: 'Criar roles' },
    { resource: 'roles', action: 'read', description: 'Visualizar roles' },
    { resource: 'roles', action: 'update', description: 'Atualizar roles' },
    { resource: 'roles', action: 'delete', description: 'Deletar roles' },
    
    // Permissões de relatórios
    { resource: 'reports', action: 'read', description: 'Visualizar relatórios' },
    { resource: 'reports', action: 'export', description: 'Exportar relatórios' },
    
    // Permissões de configurações
    { resource: 'settings', action: 'read', description: 'Visualizar configurações' },
    { resource: 'settings', action: 'update', description: 'Atualizar configurações' }
  ]

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { 
        resource_action: {
          resource: perm.resource,
          action: perm.action
        }
      },
      update: {},
      create: perm
    })
  }

  // ==================== ATRIBUIR PERMISSÕES AOS ROLES ====================
  console.log('🔗 Atribuindo permissões aos roles...')
  
  // Admin tem todas as permissões
  const allPermissions = await prisma.permission.findMany()
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: permission.id
        }
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: permission.id
      }
    })
  }

  // Manager tem permissões de usuários, agendamentos e relatórios
  const managerPermissions = await prisma.permission.findMany({
    where: {
      OR: [
        { resource: 'users' },
        { resource: 'appointments' },
        { resource: 'reports' }
      ]
    }
  })
  
  for (const permission of managerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: managerRole.id,
          permissionId: permission.id
        }
      },
      update: {},
      create: {
        roleId: managerRole.id,
        permissionId: permission.id
      }
    })
  }

  // User tem permissões básicas de agendamentos
  const userPermissions = await prisma.permission.findMany({
    where: {
      AND: [
        { resource: 'appointments' },
        { action: { in: ['create', 'read', 'update'] } }
      ]
    }
  })
  
  for (const permission of userPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: userRole.id,
          permissionId: permission.id
        }
      },
      update: {},
      create: {
        roleId: userRole.id,
        permissionId: permission.id
      }
    })
  }

  // ==================== CRIAR USUÁRIOS ====================
  console.log('👥 Criando usuários...')
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      username: 'admin',
      password: '$2b$10$K7L1OJ45/4Y2nIvhRVpCe.FSmhDdWoXehVzJvJYpydyP6p5LdKqS2', // 'password'
      firstName: 'Admin',
      lastName: 'Sistema',
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: new Date()
    }
  })

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@example.com' },
    update: {},
    create: {
      email: 'manager@example.com',
      username: 'manager',
      password: '$2b$10$K7L1OJ45/4Y2nIvhRVpCe.FSmhDdWoXehVzJvJYpydyP6p5LdKqS2', // 'password'
      firstName: 'Manager',
      lastName: 'Teste',
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: new Date()
    }
  })

  const regularUser = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      username: 'user',
      password: '$2b$10$K7L1OJ45/4Y2nIvhRVpCe.FSmhDdWoXehVzJvJYpydyP6p5LdKqS2', // 'password'
      firstName: 'Usuário',
      lastName: 'Comum',
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: new Date()
    }
  })

  // ==================== ATRIBUIR ROLES AOS USUÁRIOS ====================
  console.log('👤 Atribuindo roles aos usuários...')
  
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: adminRole.id
      }
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id,
      assignedBy: adminUser.id
    }
  })

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: managerUser.id,
        roleId: managerRole.id
      }
    },
    update: {},
    create: {
      userId: managerUser.id,
      roleId: managerRole.id,
      assignedBy: adminUser.id
    }
  })

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: regularUser.id,
        roleId: userRole.id
      }
    },
    update: {},
    create: {
      userId: regularUser.id,
      roleId: userRole.id,
      assignedBy: adminUser.id
    }
  })

  // ==================== CRIAR PERFIS DE USUÁRIO ====================
  console.log('👤 Criando perfis de usuário...')
  
  await prisma.userProfile.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      bio: 'Administrador do sistema',
      city: 'São Paulo',
      state: 'SP',
      country: 'Brasil'
    }
  })

  await prisma.userProfile.upsert({
    where: { userId: managerUser.id },
    update: {},
    create: {
      userId: managerUser.id,
      bio: 'Gerente responsável pela equipe',
      city: 'Rio de Janeiro',
      state: 'RJ',
      country: 'Brasil'
    }
  })

  await prisma.userProfile.upsert({
    where: { userId: regularUser.id },
    update: {},
    create: {
      userId: regularUser.id,
      bio: 'Usuário comum do sistema',
      city: 'Belo Horizonte',
      state: 'MG',
      country: 'Brasil'
    }
  })

  // ==================== CRIAR SERVIÇOS ====================
  console.log('🛠️ Criando serviços...')
  
  const services = [
    {
      name: 'Consulta Médica',
      description: 'Consulta médica geral',
      duration: 60,
      price: 150.00
    },
    {
      name: 'Exame de Sangue',
      description: 'Coleta de amostra para exame de sangue',
      duration: 30,
      price: 50.00
    },
    {
      name: 'Fisioterapia',
      description: 'Sessão de fisioterapia',
      duration: 45,
      price: 80.00
    },
    {
      name: 'Psicologia',
      description: 'Sessão de terapia psicológica',
      duration: 50,
      price: 120.00
    }
  ]

  for (const service of services) {
    await prisma.service.upsert({
      where: { name: service.name },
      update: {},
      create: service
    })
  }

  // ==================== CRIAR AGENDAMENTOS DE EXEMPLO ====================
  console.log('📅 Criando agendamentos de exemplo...')
  
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(9, 0, 0, 0)

  const dayAfterTomorrow = new Date()
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2)
  dayAfterTomorrow.setHours(14, 30, 0, 0)

  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  nextWeek.setHours(10, 0, 0, 0)

  const appointments = [
    {
      title: 'Consulta de Rotina',
      description: 'Consulta médica de rotina',
      startTime: tomorrow,
      endTime: new Date(tomorrow.getTime() + 60 * 60 * 1000), // +1 hora
      status: 'SCHEDULED',
      location: 'Consultório 1',
      userId: regularUser.id,
      createdById: regularUser.id
    },
    {
      title: 'Exame de Sangue',
      description: 'Coleta de amostra para exames',
      startTime: dayAfterTomorrow,
      endTime: new Date(dayAfterTomorrow.getTime() + 30 * 60 * 1000), // +30 min
      status: 'CONFIRMED',
      location: 'Laboratório',
      userId: regularUser.id,
      createdById: managerUser.id
    },
    {
      title: 'Sessão de Fisioterapia',
      description: 'Fisioterapia para reabilitação',
      startTime: nextWeek,
      endTime: new Date(nextWeek.getTime() + 45 * 60 * 1000), // +45 min
      status: 'SCHEDULED',
      location: 'Sala de Fisioterapia',
      userId: managerUser.id,
      createdById: managerUser.id
    }
  ]

  for (const appointment of appointments) {
    await prisma.appointment.create({
      data: appointment
    })
  }

  // ==================== CRIAR CONFIGURAÇÕES DO SISTEMA ====================
  console.log('⚙️ Criando configurações do sistema...')
  
  const settings = [
    {
      key: 'app_name',
      value: 'Sistema de Agendamentos',
      type: 'STRING',
      description: 'Nome da aplicação',
      isPublic: true
    },
    {
      key: 'max_appointments_per_day',
      value: '20',
      type: 'NUMBER',
      description: 'Máximo de agendamentos por dia',
      isPublic: false
    },
    {
      key: 'reminder_hours_before',
      value: '24',
      type: 'NUMBER',
      description: 'Horas antes do agendamento para enviar lembrete',
      isPublic: false
    },
    {
      key: 'allow_self_registration',
      value: 'true',
      type: 'BOOLEAN',
      description: 'Permitir auto-registro de usuários',
      isPublic: true
    },
    {
      key: 'maintenance_mode',
      value: 'false',
      type: 'BOOLEAN',
      description: 'Modo de manutenção ativo',
      isPublic: true
    }
  ]

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting
    })
  }

  console.log('✅ Seed concluído com sucesso!')
  console.log('\n📊 Resumo:')
  console.log(`- ${await prisma.role.count()} roles criados`)
  console.log(`- ${await prisma.permission.count()} permissões criadas`)
  console.log(`- ${await prisma.user.count()} usuários criados`)
  console.log(`- ${await prisma.service.count()} serviços criados`)
  console.log(`- ${await prisma.appointment.count()} agendamentos criados`)
  console.log(`- ${await prisma.systemSetting.count()} configurações criadas`)
  
  console.log('\n🔑 Credenciais de teste:')
  console.log('Admin: admin@example.com / password')
  console.log('Manager: manager@example.com / password')
  console.log('User: user@example.com / password')
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })