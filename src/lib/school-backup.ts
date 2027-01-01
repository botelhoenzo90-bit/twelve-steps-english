import { z } from 'zod';
import type { SchoolData } from './school-repository';
import { isValidHttpUrl } from './school-validation';

const shortText = z.string().max(500);
const longText = z.string().max(20_000);
const id = z.string().min(1).max(100);
const optionalUrl = z.string().max(2048).refine(isValidHttpUrl, 'Use uma URL http(s) válida ou deixe o campo vazio.');

const schoolSchema = z.object({
  name: shortText,
  cnpj: z.string().max(30),
  email: z.string().max(320),
  phone: z.string().max(40),
  address: z.string().max(500),
  logo: optionalUrl,
  primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  gold: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  govUrl: optionalUrl,
  classroomUrl: optionalUrl,
  meetUrl: optionalUrl,
  whatsappMessage: z.string().max(2000),
}).strict();

const studentSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  email: z.string().max(320),
  googleEmail: z.string().max(320),
  phone: z.string().max(40),
  city: z.string().max(120),
  state: z.string().max(2),
  address: z.string().max(500),
  guardian: z.string().max(200),
  birthDate: z.string().max(10),
  course: z.string().max(200),
  plan: z.string().max(200),
  classId: z.string().max(100),
  level: z.string().max(100),
  status: z.string().max(60),
  payment: z.string().max(60),
  contract: z.string().max(60),
  access: z.string().max(80),
  joined: z.string().max(10),
  cpf: z.string().max(14),
  notes: z.string().max(5000),
}).strict();

const courseSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  description: z.string().max(3000),
  duration: z.string().max(100),
  level: z.string().max(100),
  status: z.string().max(40),
}).strict();

const planSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  course: z.string().max(200),
  price: z.number().finite().nonnegative(),
  fee: z.number().finite().nonnegative(),
  duration: z.string().max(100),
  benefits: z.string().max(5000),
  checkout: optionalUrl,
}).strict();

const classSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  course: z.string().max(200),
  teacher: z.string().max(100),
  capacity: z.number().int().nonnegative().max(100000),
  days: z.string().max(200),
  time: z.string().max(30),
  start: z.string().max(10),
  classroom: optionalUrl,
  meet: optionalUrl,
  status: z.string().max(40),
}).strict();

const teacherSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  email: z.string().max(320),
  phone: z.string().max(40),
}).strict();

const paymentSchema = z.object({
  id,
  studentId: id,
  amount: z.number().finite().nonnegative(),
  date: z.string().max(10),
  due: z.string().max(10),
  status: z.string().max(40),
  source: z.string().max(200),
  type: z.string().max(100),
}).strict();

export const schoolDataSchema = z.object({
  school: schoolSchema,
  students: z.array(studentSchema).max(20_000),
  courses: z.array(courseSchema).max(1000),
  plans: z.array(planSchema).max(1000),
  classes: z.array(classSchema).max(2000),
  teachers: z.array(teacherSchema).max(2000),
  payments: z.array(paymentSchema).max(100_000),
  contractTemplate: longText,
}).strict();

const backupSchema = z.object({
  format: z.literal('school-management-backup'),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  data: schoolDataSchema,
}).strict();

export type SchoolBackup = z.infer<typeof backupSchema>;
export type CsvExportKind = 'alunos' | 'matriculas' | 'financeiro';

export function createSchoolBackup(data: SchoolData, exportedAt = new Date()): SchoolBackup {
  return {
    format: 'school-management-backup',
    version: 1,
    exportedAt: exportedAt.toISOString(),
    data,
  };
}

export function parseSchoolBackup(text: string): SchoolBackup {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('O arquivo não contém um JSON válido.');
  }

  const result = backupSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join('.') || 'arquivo';
    throw new Error(`Backup inválido em ${path}: ${issue?.message || 'estrutura não reconhecida'}.`);
  }
  return result.data;
}

export function buildCsv(headers: readonly string[], rows: readonly (readonly (string | number | null | undefined)[])[]) {
  const escape = (value: string | number | null | undefined) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return `\uFEFF${[headers, ...rows].map((row) => row.map(escape).join(';')).join('\r\n')}`;
}

const LAST_BACKUP_KEY = 'school-last-backup-at';

export function getLastBackupAt() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(LAST_BACKUP_KEY) || '';
}

export function setLastBackupAt(value: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem(LAST_BACKUP_KEY, value);
}
