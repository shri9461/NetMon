
import { z } from 'zod';
import { insertUserSchema, insertDeviceSchema, devices, users } from './schema.js';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  auth: {
    register: {
      method: 'POST',
      path: '/api/register',
      input: insertUserSchema,
      responses: {
        201: z.any(),
        400: errorSchemas.validation,
        409: z.object({ message: z.string() }),
      },
    },
    login: {
      method: 'POST',
      path: '/api/login',
      input: insertUserSchema,
      responses: {
        200: z.any(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST',
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET',
      path: '/api/user',
      responses: {
        200: z.any(),
        401: errorSchemas.unauthorized,
      },
    }
  },
  devices: {
    list: {
      method: 'GET',
      path: '/api/devices',
      input: z.object({
        search: z.string().optional(),
        status: z.enum(['online', 'offline', 'warning']).optional(),
      }).optional(),
      responses: {
        200: z.array(z.any()),
      },
    },
    get: {
      method: 'GET',
      path: '/api/devices/:id',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST',
      path: '/api/devices',
      input: insertDeviceSchema,
      responses: {
        201: z.any(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT',
      path: '/api/devices/:id',
      input: insertDeviceSchema.partial(),
      responses: {
        200: z.any(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE',
      path: '/api/devices/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    scan: {
      method: 'POST',
      path: '/api/devices/scan',
      input: z.object({ range: z.string().optional() }),
      responses: {
        200: z.object({ message: z.string(), devicesFound: z.number() }),
      },
    }
  },
  stats: {
    get: {
      method: 'GET',
      path: '/api/stats',
      responses: {
        200: z.object({
          total: z.number(),
          online: z.number(),
          offline: z.number(),
          warnings: z.number(),
        }),
      },
    },
  },
};

export function buildUrl(path, params) {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
