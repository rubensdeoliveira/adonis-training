const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

// ==================== EXEMPLOS DE QUERIES ====================

// 1. Buscar usuário com roles e permissões
async function getUserWithRolesAndPermissions(userId) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      },
      profile: true
    }
  })
}

// 2. Verificar se usuário tem permissão específica
async function userHasPermission(userId, resource, action) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      }
    }
  })

  if (!user) return false

  return user.roles.some(userRole => 
    userRole.role.permissions.some(rolePerm => 
      rolePerm.permission.resource === resource && 
      rolePerm.permission.action === action
    )
  )
}

// 3. Buscar agendamentos de um usuário com filtros
async function getUserAppointments(userId, filters = {}) {
  const where = {
    userId: userId,
    ...(filters.status && { status: filters.status }),
    ...(filters.startDate && { startTime: { gte: filters.startDate } }),
    ...(filters.endDate && { startTime: { lte: filters.endDate } })
  }

  return await prisma.appointment.findMany({
    where,
    include: {
      service: true,
      attendees: true,
      reminders: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true
        }
      }
    },
    orderBy: { startTime: 'asc' }
  })
}

// 4. Criar agendamento com participantes
async function createAppointmentWithAttendees(appointmentData, attendees = []) {
  return await prisma.appointment.create({
    data: {
      ...appointmentData,
      attendees: {
        create: attendees.map(attendee => ({
          email: attendee.email,
          name: attendee.name,
          status: 'PENDING'
        }))
      },
      reminders: {
        create: [
          {
            type: 'EMAIL',
            scheduledFor: new Date(appointmentData.startTime.getTime() - 24 * 60 * 60 * 1000) // 24h antes
          },
          {
            type: 'EMAIL',
            scheduledFor: new Date(appointmentData.startTime.getTime() - 2 * 60 * 60 * 1000) // 2h antes
          }
        ]
      }
    },
    include: {
      attendees: true,
      reminders: true
    }
  })
}

// 5. Buscar estatísticas de agendamentos
async function getAppointmentStats(startDate, endDate) {
  const stats = await prisma.appointment.groupBy({
    by: ['status'],
    where: {
      startTime: {
        gte: startDate,
        lte: endDate
      }
    },
    _count: {
      id: true
    }
  })

  const total = await prisma.appointment.count({
    where: {
      startTime: {
        gte: startDate,
        lte: endDate
      }
    }
  })

  return {
    total,
    byStatus: stats.reduce((acc, stat) => {
      acc[stat.status] = stat._count.id
      return acc
    }, {})
  }
}

// 6. Buscar usuários com paginação e filtros
async function getUsersWithPagination(page = 1, limit = 10, filters = {}) {
  const skip = (page - 1) * limit
  
  const where = {
    ...(filters.isActive !== undefined && { isActive: filters.isActive }),
    ...(filters.search && {
      OR: [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } }
      ]
    })
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        roles: {
          include: {
            role: true
          }
        },
        profile: true,
        _count: {
          select: {
            appointments: true
          }
        }
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.count({ where })
  ])

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  }
}

// 7. Criar notificação para usuário
async function createNotification(userId, notificationData) {
  return await prisma.notification.create({
    data: {
      userId,
      ...notificationData
    }
  })
}

// 8. Marcar notificações como lidas
async function markNotificationsAsRead(userId, notificationIds = []) {
  const where = {
    userId,
    isRead: false,
    ...(notificationIds.length > 0 && { id: { in: notificationIds } })
  }

  return await prisma.notification.updateMany({
    where,
    data: {
      isRead: true,
      readAt: new Date()
    }
  })
}

// 9. Buscar logs de auditoria de um usuário
async function getUserLogs(userId, limit = 50) {
  return await prisma.userLog.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit
  })
}

// 10. Criar log de auditoria
async function createUserLog(userId, action, details = {}) {
  return await prisma.userLog.create({
    data: {
      userId,
      action,
      resource: details.resource,
      resourceId: details.resourceId,
      details: details.data,
      ipAddress: details.ipAddress,
      userAgent: details.userAgent
    }
  })
}

// 11. Buscar configurações do sistema
async function getSystemSettings(publicOnly = false) {
  const where = publicOnly ? { isPublic: true } : {}
  
  const settings = await prisma.systemSetting.findMany({
    where,
    orderBy: { key: 'asc' }
  })

  // Converter para objeto chave-valor
  return settings.reduce((acc, setting) => {
    let value = setting.value
    
    // Converter tipos
    switch (setting.type) {
      case 'NUMBER':
        value = Number(value)
        break
      case 'BOOLEAN':
        value = value === 'true'
        break
      case 'JSON':
        value = JSON.parse(value)
        break
    }
    
    acc[setting.key] = value
    return acc
  }, {})
}

// 12. Atualizar configuração do sistema
async function updateSystemSetting(key, value) {
  const setting = await prisma.systemSetting.findUnique({
    where: { key }
  })

  if (!setting) {
    throw new Error(`Configuração '${key}' não encontrada`)
  }

  let stringValue = value
  let type = setting.type

  // Converter valor para string baseado no tipo
  switch (type) {
    case 'JSON':
      stringValue = JSON.stringify(value)
      break
    case 'BOOLEAN':
      stringValue = value.toString()
      break
    case 'NUMBER':
      stringValue = value.toString()
      break
    default:
      stringValue = String(value)
  }

  return await prisma.systemSetting.update({
    where: { key },
    data: {
      value: stringValue,
      updatedAt: new Date()
    }
  })
}

// 13. Buscar agendamentos próximos (próximas 24h)
async function getUpcomingAppointments(hours = 24) {
  const now = new Date()
  const future = new Date(now.getTime() + hours * 60 * 60 * 1000)

  return await prisma.appointment.findMany({
    where: {
      startTime: {
        gte: now,
        lte: future
      },
      status: {
        in: ['SCHEDULED', 'CONFIRMED']
      }
    },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          phone: true
        }
      },
      service: true,
      attendees: true
    },
    orderBy: { startTime: 'asc' }
  })
}

// 14. Cancelar agendamento e notificar participantes
async function cancelAppointment(appointmentId, reason = '') {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      user: true,
      attendees: true
    }
  })

  if (!appointment) {
    throw new Error('Agendamento não encontrado')
  }

  // Atualizar status do agendamento
  const updatedAppointment = await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      status: 'CANCELLED',
      notes: reason ? `${appointment.notes || ''}\n\nCancelado: ${reason}`.trim() : appointment.notes
    }
  })

  // Criar notificações para o usuário e participantes
  const notifications = [
    {
      userId: appointment.userId,
      title: 'Agendamento Cancelado',
      message: `Seu agendamento "${appointment.title}" foi cancelado.${reason ? ` Motivo: ${reason}` : ''}`,
      type: 'APPOINTMENT_CANCELLED',
      data: { appointmentId, reason }
    }
  ]

  // Adicionar notificações para participantes
  for (const attendee of appointment.attendees) {
    if (attendee.email !== appointment.user.email) {
      notifications.push({
        userId: appointment.userId, // Assumindo que participantes são usuários do sistema
        title: 'Agendamento Cancelado',
        message: `O agendamento "${appointment.title}" que você estava convidado foi cancelado.`,
        type: 'APPOINTMENT_CANCELLED',
        data: { appointmentId, reason }
      })
    }
  }

  // Criar todas as notificações
  await prisma.notification.createMany({
    data: notifications
  })

  return updatedAppointment
}

// ==================== EXEMPLO DE USO ====================

async function exemploCompleto() {
  try {
    console.log('🚀 Exemplo de uso do schema Prisma')
    
    // Buscar usuário admin
    const admin = await prisma.user.findFirst({
      where: { email: 'admin@example.com' },
      include: { roles: { include: { role: true } } }
    })
    
    if (admin) {
      console.log('👤 Admin encontrado:', admin.email)
      
      // Verificar permissões
      const canCreateUsers = await userHasPermission(admin.id, 'users', 'create')
      console.log('🔐 Pode criar usuários:', canCreateUsers)
      
      // Buscar agendamentos
      const appointments = await getUserAppointments(admin.id)
      console.log('📅 Agendamentos:', appointments.length)
      
      // Buscar estatísticas
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - 1)
      const stats = await getAppointmentStats(startDate, new Date())
      console.log('📊 Estatísticas:', stats)
      
      // Buscar configurações
      const settings = await getSystemSettings(true)
      console.log('⚙️ Configurações públicas:', Object.keys(settings))
    }
    
  } catch (error) {
    console.error('❌ Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Exportar funções para uso
module.exports = {
  getUserWithRolesAndPermissions,
  userHasPermission,
  getUserAppointments,
  createAppointmentWithAttendees,
  getAppointmentStats,
  getUsersWithPagination,
  createNotification,
  markNotificationsAsRead,
  getUserLogs,
  createUserLog,
  getSystemSettings,
  updateSystemSetting,
  getUpcomingAppointments,
  cancelAppointment,
  exemploCompleto
}

// Executar exemplo se chamado diretamente
if (require.main === module) {
  exemploCompleto()
}