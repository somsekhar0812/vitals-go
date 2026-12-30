/** Database tests run only against an explicit test database. */
export const integration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(process.env.TEST_DATABASE_URL);
if (integration) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

export const HOSPITAL_A = "10000000-0000-4000-8000-000000000001";
export const HOSPITAL_B = "10000000-0000-4000-8000-000000000002";
export const DOCTOR_A = "20000000-0000-4000-8000-000000000001";
export const uniqueEmail = (name: string) => `${name}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
