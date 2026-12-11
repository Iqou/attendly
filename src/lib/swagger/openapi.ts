export function buildOpenApiSpec() {
  return {
    openapi: "3.0.3",
    info: {
      title: "Attendance App API",
      version: "1.0.0",
      description:
        "Secure attendance backend with role-based access, rotating QR sessions, and Supabase persistence.",
    },
    servers: [{ url: "/" }],
    tags: [
      { name: "Auth" },
      { name: "Teacher" },
      { name: "Student" },
      { name: "Docs" },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "sb-<project-ref>-auth-token",
          description: "Session cookie set by browser sign-in. Its name varies by Supabase project.",
        },
      },
      schemas: {
        RegisterRequest: {
          type: "object",
          required: ["email", "password", "fullName"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 12 },
            fullName: { type: "string" },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string" },
            role: { type: "string", enum: ["student", "teacher"] },
          },
        },
        CreateClassRequest: {
          type: "object",
          required: ["courseCode", "title"],
          properties: {
            courseCode: { type: "string" },
            title: { type: "string" },
          },
        },
        CreateScheduleRequest: {
          type: "object",
          required: ["classId", "startsAt", "endsAt"],
          properties: {
            classId: { type: "string", format: "uuid" },
            startsAt: { type: "string", format: "date-time" },
            endsAt: { type: "string", format: "date-time" },
            location: { type: "string" },
          },
        },
        CreateSessionRequest: {
          type: "object",
          required: ["classId"],
          properties: {
            classId: { type: "string", format: "uuid" },
            sessionDurationMinutes: { type: "integer", minimum: 5, maximum: 240 },
            tokenTtlSeconds: { type: "integer", minimum: 15, maximum: 180 },
          },
        },
        RotateSessionRequest: {
          type: "object",
          properties: {
            tokenTtlSeconds: { type: "integer", minimum: 15, maximum: 180 },
          },
        },
        StudentCheckInRequest: {
          type: "object",
          required: ["sessionId", "token"],
          properties: {
            sessionId: { type: "string", format: "uuid" },
            token: { type: "string" },
          },
        },
      },
    },
    paths: {
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a student account in a deployment that allows signup",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RegisterRequest" },
              },
            },
          },
          responses: {
            202: { description: "Confirmation email requested" },
            400: { description: "Validation error" },
          },
        },
      },
      "/api/auth/demo": {
        post: {
          tags: ["Auth"],
          summary: "Sign in to a preset account when demo mode is enabled",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["role"],
                  additionalProperties: false,
                  properties: { role: { type: "string", enum: ["teacher", "student"] } },
                },
              },
            },
          },
          responses: {
            200: { description: "Demo session created" },
            400: { description: "Validation error" },
            404: { description: "Demo mode disabled" },
            429: { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and create secure session cookie",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginRequest" },
              },
            },
          },
          responses: {
            200: { description: "Logged in" },
            401: { description: "Invalid credentials" },
            403: { description: "Role mismatch" },
          },
        },
      },
      "/api/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Logout current user",
          responses: { 200: { description: "Logged out" } },
        },
      },
      "/api/auth/me": {
        get: {
          tags: ["Auth"],
          summary: "Get current authenticated user profile",
          responses: {
            200: { description: "Current profile" },
            401: { description: "Unauthenticated" },
          },
        },
      },
      "/api/teacher/classes": {
        get: {
          tags: ["Teacher"],
          summary: "List teacher classes",
          security: [{ cookieAuth: [] }],
          responses: { 200: { description: "Class list" } },
        },
        post: {
          tags: ["Teacher"],
          summary: "Create class",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateClassRequest" },
              },
            },
          },
          responses: { 201: { description: "Class created" } },
        },
      },
      "/api/teacher/schedules": {
        get: {
          tags: ["Teacher"],
          summary: "List schedules by classId query parameter",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              in: "query",
              name: "classId",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: { 200: { description: "Schedules list" } },
        },
        post: {
          tags: ["Teacher"],
          summary: "Create schedule",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateScheduleRequest" },
              },
            },
          },
          responses: { 201: { description: "Schedule created" } },
        },
      },
      "/api/teacher/sessions": {
        post: {
          tags: ["Teacher"],
          summary: "Create attendance session and QR payload",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateSessionRequest" },
              },
            },
          },
          responses: { 201: { description: "Session created" } },
        },
      },
      "/api/teacher/sessions/{sessionId}/rotate": {
        post: {
          tags: ["Teacher"],
          summary: "Rotate expiring QR token for active session",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "sessionId",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RotateSessionRequest" },
              },
            },
          },
          responses: { 200: { description: "Token rotated" } },
        },
      },
      "/api/teacher/sessions/{sessionId}/logs": {
        get: {
          tags: ["Teacher"],
          summary: "Get attendance logs for a session",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "sessionId",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: { 200: { description: "Session logs" } },
        },
      },
      "/api/teacher/classes/{classId}/logs": {
        get: {
          tags: ["Teacher"],
          summary: "Get attendance logs for all sessions in a class",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "classId",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          responses: { 200: { description: "Class logs" } },
        },
      },
      "/api/student/attendance/check-in": {
        post: {
          tags: ["Student"],
          summary: "Check in attendance using session and QR token",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/StudentCheckInRequest" },
              },
            },
          },
          responses: {
            201: { description: "Attendance recorded" },
            401: { description: "Invalid or expired token" },
            403: { description: "Not enrolled / forbidden" },
            409: { description: "Duplicate attendance" },
          },
        },
      },
    },
  };
}
