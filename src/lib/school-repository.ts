import { schoolDataSchema } from './school-backup';

export type SchoolSettings = {
  name: string;
  cnpj: string;
  email: string;
  phone: string;
  address: string;
  logo: string;
  primary: string;
  gold: string;
  govUrl: string;
  classroomUrl: string;
  meetUrl: string;
  whatsappMessage: string;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  googleEmail: string;
  phone: string;
  city: string;
  state: string;
  address: string;
  guardian: string;
  birthDate: string;
  course: string;
  plan: string;
  classId: string;
  level: string;
  status: string;
  payment: string;
  contract: string;
  access: string;
  joined: string;
  cpf: string;
  notes: string;
};

export type Course = { id: string; name: string; description: string; duration: string; level: string; status: string };
export type Plan = { id: string; name: string; course: string; price: number; fee: number; duration: string; benefits: string; checkout: string };
export type SchoolClass = { id: string; name: string; course: string; teacher: string; capacity: number; days: string; time: string; start: string; classroom: string; meet: string; status: string };
export type Teacher = { id: string; name: string; email: string; phone: string };
export type Payment = { id: string; studentId: string; amount: number; date: string; due: string; status: string; source: string; type: string };

export type SchoolData = {
  school: SchoolSettings;
  students: Student[];
  courses: Course[];
  plans: Plan[];
  classes: SchoolClass[];
  teachers: Teacher[];
  payments: Payment[];
  contractTemplate: string;
};

export interface SchoolRepository {
  load(): SchoolData;
  save(data: SchoolData): void;
}

export const SCHOOL_STORAGE_KEY = 'school-management-local-v2';

export function createEmptySchoolData(): SchoolData {
  return {
    school: {
      name: 'Escola de Inglês',
      cnpj: '',
      email: '',
      phone: '',
      address: '',
      logo: '',
      primary: '#183765',
      gold: '#c9a45c',
      govUrl: 'https://www.gov.br/governodigital/pt-br/assinatura-eletronica',
      classroomUrl: 'https://classroom.google.com',
      meetUrl: 'https://meet.google.com',
      whatsappMessage: 'Olá! Gostaria de falar sobre minha matrícula.',
    },
    students: [],
    courses: [{
      id: 'CUR-INICIAL',
      name: 'Curso de Inglês',
      description: 'Configure a descrição, a duração e os níveis do curso.',
      duration: '',
      level: '',
      status: 'Ativo',
    }],
    plans: [{
      id: 'PL-INICIAL',
      name: 'Plano padrão',
      course: 'Curso de Inglês',
      price: 0,
      fee: 0,
      duration: '',
      benefits: 'Configure o valor, a duração e os benefícios deste plano.',
      checkout: '',
    }],
    classes: [],
    teachers: [],
    payments: [],
    contractTemplate: 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS\n\nCONTRATADA: {{nome_escola}}, CNPJ {{cnpj_escola}}.\nCONTRATANTE: {{nome_aluno}}, CPF {{cpf}}, e-mail {{email}}, telefone {{telefone}}.\nRESPONSÁVEL (quando aplicável): {{nome_responsavel}}.\nENDEREÇO: {{endereco}}.\n\nOBJETO: prestação de serviços educacionais no curso {{curso}}, turma {{turma}}, no plano com valor mensal de {{valor_mensalidade}}.\n\nAs condições comerciais, o calendário, a duração e as demais cláusulas devem ser completados e validados pela escola antes do uso deste modelo.\n\nData da matrícula: {{data_matricula}}.\n\n________________________________    ________________________________\nAssinatura do aluno/responsável              Assinatura da escola',
  };
}

export const initialSchoolData = createEmptySchoolData();

export const localSchoolRepository: SchoolRepository = {
  load() {
    if (typeof window === 'undefined') return createEmptySchoolData();
    const raw = window.localStorage.getItem(SCHOOL_STORAGE_KEY);
    if (!raw) return createEmptySchoolData();

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Os dados locais não puderam ser lidos. Restaure um backup válido.');
    }

    const result = schoolDataSchema.safeParse(parsed);
    if (!result.success) throw new Error('Os dados locais estão em um formato incompatível. Restaure um backup válido.');
    return result.data as SchoolData;
  },
  save(data) {
    if (typeof window !== 'undefined') window.localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(data));
  },
};

export function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function contractText(data: SchoolData, student: Student) {
  const plan = data.plans.find((item) => item.name === student.plan);
  const schoolClass = data.classes.find((item) => item.id === student.classId);
  const replacements: Record<string, string> = {
    '{{nome_aluno}}': student.name,
    '{{cpf}}': student.cpf,
    '{{email}}': student.email,
    '{{telefone}}': student.phone,
    '{{nome_responsavel}}': student.guardian || 'Não se aplica',
    '{{endereco}}': student.address || 'Não informado',
    '{{curso}}': student.course,
    '{{turma}}': schoolClass?.name || 'A definir',
    '{{valor_mensalidade}}': Number(plan?.price || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
    '{{data_matricula}}': student.joined,
    '{{nome_escola}}': data.school.name,
    '{{cnpj_escola}}': data.school.cnpj,
  };

  return Object.entries(replacements).reduce(
    (text, [placeholder, value]) => text.replaceAll(placeholder, value),
    data.contractTemplate,
  );
}
