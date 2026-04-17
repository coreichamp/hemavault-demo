export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'HemaVault API',
    version: '1.0.0',
    description: 'REST API สำหรับรับและจัดเก็บผลวัดเลือด (IV curve data)',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Local dev' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT token จาก POST /auth/login',
      },
      deviceKey: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Device-Key',
        description: 'API key ของเครื่องวัด (ได้จาก POST /admin/devices)',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AppSettings: {
        type: 'object',
        properties: {
          measurementPrefix: { type: 'string', example: 'HV' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Device: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          isActive: { type: 'boolean' },
          ownerId: { type: 'string', format: 'uuid' },
          ownerName: { type: 'string' },
          ownerEmail: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      MeasurementSummary: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          label: { type: 'string', nullable: true },
          recordedAt: { type: 'string', format: 'date-time' },
          createdAt: { type: 'string', format: 'date-time' },
          deviceId: { type: 'string', format: 'uuid' },
          deviceName: { type: 'string', nullable: true },
          pointCount: { type: 'integer', description: 'จำนวนคู่อันดับ [I, V]' },
        },
      },
      Measurement: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          deviceId: { type: 'string', format: 'uuid' },
          label: { type: 'string', nullable: true },
          dataPoints: {
            type: 'array',
            description: 'array ของคู่อันดับ [I (กระแส), V (แรงดัน)]',
            items: {
              type: 'array',
              items: { type: 'number' },
              minItems: 2,
              maxItems: 2,
            },
            example: [[0.001, 0.1], [0.002, 0.2], [0.003, 0.35]],
          },
          recordedAt: { type: 'string', format: 'date-time' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: { error: { type: 'string' } },
      },
    },
  },
  paths: {
    // ── Auth ──────────────────────────────────────────────────────────────────
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register user ใหม่',
        description: 'ถ้า email อยู่ใน ADMIN_EMAILS จะได้ role = admin',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'name', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'admin@example.com' },
                  name: { type: 'string', example: 'Admin User' },
                  password: { type: 'string', minLength: 8, example: 'secret123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Register สำเร็จ',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string' },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          400: { description: 'Missing fields or password too short', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          409: { description: 'Email already registered', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login และรับ JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'admin@example.com' },
                  password: { type: 'string', example: 'secret123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login สำเร็จ',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string', description: 'JWT token ใช้เป็น Bearer token' },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          401: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },

    // ── Users ─────────────────────────────────────────────────────────────────
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'ดูข้อมูล user ปัจจุบัน',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'User info', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          401: { description: 'Unauthorized' },
        },
      },
    },

    // ── Measurements ──────────────────────────────────────────────────────────
    '/measurements': {
      get: {
        tags: ['Measurements'],
        summary: 'List measurements ของ user ที่ login อยู่',
        description: 'ไม่รวม data_points เพื่อประหยัด bandwidth',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'List of measurements',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/MeasurementSummary' } },
              },
            },
          },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        tags: ['Measurements'],
        summary: 'บันทึก measurement ใหม่ (จากเครื่องวัด)',
        description: 'ใช้ X-Device-Key header แทน JWT — เครื่องวัดเรียก endpoint นี้',
        security: [{ deviceKey: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['data_points', 'recorded_at'],
                properties: {
                  data_points: {
                    type: 'array',
                    description: 'array ของ [I, V] pairs',
                    items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
                    example: [[0.001, 0.05], [0.002, 0.18], [0.003, 0.35]],
                  },
                  recorded_at: { type: 'string', format: 'date-time', example: '2026-04-16T10:00:00Z' },
                  label: { type: 'string', example: 'Sample A', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Measurement created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', format: 'uuid' },
                    recordedAt: { type: 'string', format: 'date-time' },
                    createdAt: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          400: { description: 'Invalid data_points or missing recorded_at' },
          401: { description: 'Invalid or missing device key' },
        },
      },
    },
    '/measurements/{id}': {
      get: {
        tags: ['Measurements'],
        summary: 'ดู measurement พร้อม data_points ครบ',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Full measurement', content: { 'application/json': { schema: { $ref: '#/components/schemas/Measurement' } } } },
          401: { description: 'Unauthorized' },
          404: { description: 'Not found' },
        },
      },
      delete: {
        tags: ['Measurements'],
        summary: 'ลบ measurement',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          204: { description: 'Deleted' },
          401: { description: 'Unauthorized' },
          404: { description: 'Not found' },
        },
      },
    },

    // ── Admin: Devices ────────────────────────────────────────────────────────
    '/admin/devices': {
      get: {
        tags: ['Admin — Devices'],
        summary: 'List ทุก device',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of devices', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Device' } } } } },
          401: { description: 'Unauthorized' },
          403: { description: 'Admin only' },
        },
      },
      post: {
        tags: ['Admin — Devices'],
        summary: 'Register device ใหม่ — ได้รับ API key ครั้งเดียว',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'ownerId'],
                properties: {
                  name: { type: 'string', example: 'Lab Device 1' },
                  ownerId: { type: 'string', format: 'uuid', description: 'UUID ของ user ที่เป็นเจ้าของ measurement' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Device registered — **save apiKey now, not shown again**',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/Device' },
                    { type: 'object', properties: { apiKey: { type: 'string', example: 'hv_a1b2c3d4e5f6...' } } },
                  ],
                },
              },
            },
          },
          400: { description: 'Missing name or ownerId' },
          404: { description: 'Owner user not found' },
        },
      },
    },
    '/admin/devices/{id}': {
      patch: {
        tags: ['Admin — Devices'],
        summary: 'Update device (name / owner / active status)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ownerId: { type: 'string', format: 'uuid' },
                  isActive: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/Device' } } } },
          404: { description: 'Not found' },
        },
      },
      delete: {
        tags: ['Admin — Devices'],
        summary: 'ลบ device',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          204: { description: 'Deleted' },
          404: { description: 'Not found' },
        },
      },
    },

    // ── Admin: Users ──────────────────────────────────────────────────────────
    '/admin/users': {
      get: {
        tags: ['Admin — Users'],
        summary: 'List ทุก user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of users', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/User' } } } } },
          401: { description: 'Unauthorized' },
          403: { description: 'Admin only' },
        },
      },
      post: {
        tags: ['Admin — Users'],
        summary: 'สร้าง user ใหม่ (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'name', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  name: { type: 'string' },
                  password: { type: 'string', minLength: 8 },
                  role: { type: 'string', enum: ['user', 'admin'], default: 'user' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User created', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          400: { description: 'Invalid input' },
          409: { description: 'Email already exists' },
        },
      },
    },
    // ── Settings (system-wide) ────────────────────────────────────────────────
    '/settings': {
      get: {
        tags: ['Settings'],
        summary: 'ดู system settings (measurement prefix)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Settings', content: { 'application/json': { schema: { $ref: '#/components/schemas/AppSettings' } } } },
        },
      },
      patch: {
        tags: ['Settings'],
        summary: 'แก้ไข system settings (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['measurementPrefix'],
                properties: {
                  measurementPrefix: { type: 'string', example: 'HV', description: 'A-Z0-9 only, max 20 chars' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/AppSettings' } } } },
          403: { description: 'Admin only' },
        },
      },
    },
    '/admin/users/{id}': {
      delete: {
        tags: ['Admin — Users'],
        summary: 'ลบ user',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          204: { description: 'Deleted' },
          400: { description: 'Cannot delete yourself' },
          404: { description: 'Not found' },
        },
      },
    },
  },
}
