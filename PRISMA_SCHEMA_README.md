# Schema Prisma - Sistema de Agendamentos com Roles e Permissões

Este é um exemplo completo de schema Prisma para um sistema de agendamentos com sistema robusto de roles, permissões, notificações e auditoria.

## 🏗️ Estrutura do Schema

### 👥 Usuários e Autenticação
- **User**: Modelo principal de usuário com campos essenciais
- **UserProfile**: Perfil estendido do usuário com informações adicionais
- **Token**: Sistema de tokens para autenticação e recuperação de senha

### 🔐 Sistema de Roles e Permissões
- **Role**: Roles do sistema (admin, manager, user, etc.)
- **Permission**: Permissões granulares por recurso e ação
- **UserRole**: Relacionamento muitos-para-muitos entre usuários e roles
- **RolePermission**: Relacionamento entre roles e permissões

### 📅 Sistema de Agendamentos
- **Appointment**: Agendamentos principais
- **Service**: Serviços disponíveis para agendamento
- **AppointmentAttendee**: Participantes dos agendamentos
- **AppointmentReminder**: Sistema de lembretes

### 🔔 Notificações e Logs
- **Notification**: Sistema de notificações
- **UserLog**: Logs de auditoria das ações dos usuários
- **SystemSetting**: Configurações do sistema

## 🚀 Como Usar

### 1. Instalação do Prisma

```bash
npm install prisma @prisma/client
npx prisma init
```

### 2. Configuração do Banco

Copie o conteúdo do arquivo `schema.prisma` para seu arquivo `prisma/schema.prisma` e configure a variável de ambiente:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/nome_do_banco"
```

### 3. Aplicar Migrações

```bash
npx prisma migrate dev --name init
```

### 4. Popular com Dados Iniciais

```bash
node seed.js
```

### 5. Gerar Cliente Prisma

```bash
npx prisma generate
```

## 📋 Exemplos de Uso

### Buscar Usuário com Roles e Permissões

```javascript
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
```

### Verificar Permissão

```javascript
const canCreateUsers = await userHasPermission(userId, 'users', 'create')
```

### Criar Agendamento com Participantes

```javascript
const appointment = await createAppointmentWithAttendees({
  title: 'Reunião de Equipe',
  description: 'Discussão sobre novos projetos',
  startTime: new Date('2024-01-15T14:00:00Z'),
  endTime: new Date('2024-01-15T15:00:00Z'),
  userId: 'user-id',
  createdById: 'user-id',
  location: 'Sala de Reuniões'
}, [
  { email: 'participante1@email.com', name: 'João Silva' },
  { email: 'participante2@email.com', name: 'Maria Santos' }
])
```

### Buscar Agendamentos com Filtros

```javascript
const appointments = await getUserAppointments(userId, {
  status: 'SCHEDULED',
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-01-31')
})
```

## 🔑 Roles e Permissões

### Roles Padrão
- **admin**: Acesso total ao sistema
- **manager**: Gestão de usuários e agendamentos
- **user**: Usuário comum com permissões básicas

### Permissões por Recurso
- **users**: create, read, update, delete
- **appointments**: create, read, update, delete
- **roles**: create, read, update, delete
- **reports**: read, export
- **settings**: read, update

## 📊 Funcionalidades Principais

### Sistema de Agendamentos
- ✅ Criação e gestão de agendamentos
- ✅ Participantes externos via email
- ✅ Sistema de lembretes automáticos
- ✅ Status de agendamento (scheduled, confirmed, cancelled, etc.)
- ✅ Integração com serviços

### Sistema de Notificações
- ✅ Notificações por email, SMS, push
- ✅ Lembretes de agendamentos
- ✅ Notificações de sistema
- ✅ Marcação de lidas/não lidas

### Auditoria e Logs
- ✅ Log de todas as ações dos usuários
- ✅ Rastreamento de IP e user agent
- ✅ Histórico de alterações
- ✅ Logs de login/logout

### Configurações do Sistema
- ✅ Configurações globais
- ✅ Configurações públicas e privadas
- ✅ Tipos de dados variados (string, number, boolean, JSON)

## 🛠️ Queries Úteis

### Buscar Usuários com Paginação
```javascript
const { users, pagination } = await getUsersWithPagination(1, 10, {
  search: 'joão',
  isActive: true
})
```

### Estatísticas de Agendamentos
```javascript
const stats = await getAppointmentStats(
  new Date('2024-01-01'),
  new Date('2024-01-31')
)
// Retorna: { total: 150, byStatus: { SCHEDULED: 50, CONFIRMED: 80, ... } }
```

### Agendamentos Próximos
```javascript
const upcoming = await getUpcomingAppointments(24) // próximas 24h
```

### Configurações do Sistema
```javascript
const settings = await getSystemSettings(true) // apenas públicas
const appName = settings.app_name
```

## 🔒 Segurança

### Validações Recomendadas
- ✅ Validação de permissões antes de operações sensíveis
- ✅ Sanitização de inputs
- ✅ Rate limiting para APIs
- ✅ Logs de auditoria para ações críticas
- ✅ Validação de tokens JWT

### Middleware de Autorização
```javascript
async function requirePermission(resource, action) {
  return async (req, res, next) => {
    const hasPermission = await userHasPermission(req.user.id, resource, action)
    if (!hasPermission) {
      return res.status(403).json({ error: 'Acesso negado' })
    }
    next()
  }
}
```

## 📈 Performance

### Índices Recomendados
- ✅ Índice em `email` (unique)
- ✅ Índice em `status` para appointments
- ✅ Índice em `startTime` para consultas de agenda
- ✅ Índice composto em `userId, createdAt` para logs

### Otimizações
- ✅ Use `select` para buscar apenas campos necessários
- ✅ Use `include` com moderação
- ✅ Implemente paginação para listas grandes
- ✅ Use `findMany` com `where` para filtros eficientes

## 🧪 Testes

### Dados de Teste
O arquivo `seed.js` cria dados de exemplo:
- 3 usuários (admin, manager, user)
- Roles e permissões configuradas
- Agendamentos de exemplo
- Configurações do sistema

### Credenciais de Teste
- **Admin**: admin@example.com / password
- **Manager**: manager@example.com / password  
- **User**: user@example.com / password

## 🔄 Migrações

### Criar Nova Migração
```bash
npx prisma migrate dev --name nome_da_migracao
```

### Aplicar Migrações em Produção
```bash
npx prisma migrate deploy
```

### Reset do Banco (desenvolvimento)
```bash
npx prisma migrate reset
```

## 📚 Próximos Passos

1. **Implementar APIs REST** baseadas no schema
2. **Adicionar validações** com Zod ou Joi
3. **Implementar cache** com Redis
4. **Adicionar testes** automatizados
5. **Configurar CI/CD** para deploy
6. **Implementar backup** automático
7. **Adicionar monitoramento** e métricas

## 🤝 Contribuição

Este schema é um exemplo e pode ser adaptado conforme suas necessidades específicas. Sinta-se à vontade para:

- Adicionar novos campos
- Criar novos relacionamentos
- Implementar funcionalidades adicionais
- Otimizar queries
- Adicionar validações

## 📄 Licença

Este exemplo é fornecido como está, para fins educacionais e de referência.