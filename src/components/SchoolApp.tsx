import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Pencil,
  Plus,
  School,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { SchoolLanding } from './SchoolLanding';
import { Button, DataTable, EmptyState, Field, Pagination, Status } from './SchoolControls';
import { SchoolSettingsPage } from './SchoolSettings';
import { deliverBlob } from '@/lib/browser-download';
import { buildCsv, createSchoolBackup, getLastBackupAt, setLastBackupAt as persistLastBackupAt, type CsvExportKind } from '@/lib/school-backup';
import { isValidCpf, isValidEmail, isValidHttpUrl, onlyDigits } from '@/lib/school-validation';
import {
  contractText,
  createEmptySchoolData,
  initialSchoolData,
  localSchoolRepository,
  makeId,
  type SchoolData,
  type Student,
} from '@/lib/school-repository';
import '../school.css';

const adminNav = [
  ['Visão geral', 'dashboard'],
  ['Alunos', 'students'],
  ['Matrículas', 'enrollments'],
  ['Contratos', 'contracts'],
  ['Financeiro', 'finance'],
  ['Cursos e planos', 'plans'],
  ['Turmas', 'classes'],
  ['Professores', 'teachers'],
  ['Configurações', 'settings'],
] as const;

const studentNav = [
  ['Início', 'home'],
  ['Meu contrato', 'my-contract'],
  ['Mensalidades', 'my-payments'],
  ['Minha turma / Acessar aulas', 'my-class'],
  ['Suporte', 'support'],
] as const;

const adminIcons: Record<string, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  students: Users,
  enrollments: ClipboardList,
  contracts: FileText,
  finance: Wallet,
  plans: CreditCard,
  classes: School,
  teachers: GraduationCap,
  settings: Settings,
};
const studentIcons: Record<string, typeof LayoutDashboard> = {
  home: LayoutDashboard,
  'my-contract': FileText,
  'my-payments': Wallet,
  'my-class': School,
  support: MessageCircle,
};

const enrollmentStatuses = ['Nova inscrição', 'Aguardando pagamento', 'Aguardando contrato', 'Ativa', 'Cancelada'];
const paymentStatuses = ['Pago', 'Pendente', 'Atrasado', 'Cancelado'];
const contractStatuses = ['Pendente', 'Enviado', 'Assinado recebido', 'Aguardando validação', 'Aprovado', 'Rejeitado'];
const accessStatuses = ['Aguardando aprovação', 'Apto para receber convite', 'Convite enviado', 'Acesso confirmado', 'Acesso suspenso'];
const pageSize = 8;

type Role = 'admin' | 'student' | 'enroll' | 'login' | null;
type CollectionKey = 'students' | 'courses' | 'plans' | 'classes' | 'teachers' | 'payments';
type EditorState = { key: CollectionKey; record: Record<string, unknown>; fields: string[]; edit: boolean };
type Notice = { text: string; tone: 'success' | 'error' };
type EnrollmentDraft = {
  name: string;
  cpf: string;
  birthDate: string;
  email: string;
  googleEmail: string;
  phone: string;
  city: string;
  state: string;
  address: string;
  guardian: string;
  level: string;
  course: string;
  classId: string;
  plan: string;
  notes: string;
  accepted: boolean;
};

const money = (value: number) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const date = (value: string) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const today = () => new Date().toISOString().slice(0, 10);

function createEmptyDraft(data: SchoolData): EnrollmentDraft {
  return {
    name: '',
    cpf: '',
    birthDate: '',
    email: '',
    googleEmail: '',
    phone: '',
    city: '',
    state: '',
    address: '',
    guardian: '',
    level: 'Iniciante',
    course: data.courses[0]?.name || '',
    classId: '',
    plan: '',
    notes: '',
    accepted: false,
  };
}

export function SchoolApp() {
  const [data, setData] = useState<SchoolData>(() => createEmptySchoolData());
  const [ready, setReady] = useState(false);
  const [canPersist, setCanPersist] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [role, setRole] = useState<Role>(null);
  const [page, setPage] = useState('dashboard');
  const [studentId, setStudentId] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [studentClass, setStudentClass] = useState('Todas');
  const [studentPage, setStudentPage] = useState(1);
  const [enrollmentFilter, setEnrollmentFilter] = useState('Todos');
  const [financeQuery, setFinanceQuery] = useState('');
  const [financeStatus, setFinanceStatus] = useState('Todos');
  const [financeClass, setFinanceClass] = useState('Todas');
  const [financePage, setFinancePage] = useState(1);
  const [modal, setModal] = useState<EditorState | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [enrollStep, setEnrollStep] = useState(0);
  const [enrollOrigin, setEnrollOrigin] = useState<'admin' | 'public'>('public');
  const [draft, setDraft] = useState<EnrollmentDraft>(() => createEmptyDraft(initialSchoolData));
  const [lastBackupAt, setLastBackupAt] = useState('');

  const notify = (text: string, tone: 'success' | 'error' = 'success') => {
    setNotice({ text, tone });
    window.setTimeout(() => setNotice(null), 4500);
  };

  useEffect(() => {
    try {
      const stored = localSchoolRepository.load();
      setData(stored);
      setStudentId(stored.students[0]?.id || '');
      setCanPersist(true);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar os dados locais.');
    } finally {
      setLastBackupAt(getLastBackupAt());
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready || !canPersist) return;
    try {
      localSchoolRepository.save(data);
    } catch {
      setLoadError('Não foi possível salvar neste navegador. Baixe um backup antes de continuar.');
    }
  }, [data, ready, canPersist]);

  const activeStudent = data.students.find((student) => student.id === studentId) || data.students[0];
  const plan = data.plans.find((item) => item.name === activeStudent?.plan);
  const turma = data.classes.find((item) => item.id === activeStudent?.classId);
  const studentPayments = activeStudent ? data.payments.filter((payment) => payment.studentId === activeStudent.id) : [];
  const paid = data.payments.filter((payment) => payment.status === 'Pago').reduce((total, payment) => total + Number(payment.amount), 0);
  const pending = data.payments.filter((payment) => payment.status === 'Pendente' || payment.status === 'Atrasado').length;
  const pendingEnrollments = data.students.filter((student) => student.status !== 'Ativa' && student.status !== 'Cancelada').length;
  const contractsWaiting = data.students.filter((student) => student.contract === 'Aguardando validação' || student.contract === 'Assinado recebido').length;

  const normalizedQuery = query.trim().toLowerCase();
  const filteredStudents = data.students.filter((student) => (
    (filter === 'Todos' || student.status === filter)
    && (studentClass === 'Todas' || student.classId === studentClass)
    && (!normalizedQuery || [student.name, student.email, student.phone].join(' ').toLowerCase().includes(normalizedQuery))
  ));
  const studentPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safeStudentPage = Math.min(studentPage, studentPages);
  const pagedStudents = filteredStudents.slice((safeStudentPage - 1) * pageSize, safeStudentPage * pageSize);

  const filteredPayments = data.payments.filter((payment) => {
    const student = data.students.find((item) => item.id === payment.studentId);
    const matchesQuery = !financeQuery.trim() || [student?.name || '', student?.email || ''].join(' ').toLowerCase().includes(financeQuery.trim().toLowerCase());
    return matchesQuery
      && (financeStatus === 'Todos' || payment.status === financeStatus)
      && (financeClass === 'Todas' || student?.classId === financeClass);
  });
  const financePages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const safeFinancePage = Math.min(financePage, financePages);
  const pagedPayments = filteredPayments.slice((safeFinancePage - 1) * pageSize, safeFinancePage * pageSize);

  const updateStudent = (id: string, patch: Partial<Student>) => {
    setData((current) => ({ ...current, students: current.students.map((student) => student.id === id ? { ...student, ...patch } : student) }));
  };

  const openExternal = (url: string) => {
    if (!url) {
      notify('Este link ainda não foi configurado.', 'error');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openWhatsApp = () => {
    const phone = onlyDigits(data.school.phone);
    if (phone.length < 10) {
      notify('Configure um WhatsApp válido nas configurações da escola.', 'error');
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(data.school.whatsappMessage)}`, '_blank', 'noopener,noreferrer');
  };

  const openEditor = (key: CollectionKey, record: object, fields: string[]) => {
    setModal({ key, record: { ...record } as Record<string, unknown>, fields, edit: true });
  };

  const openNewEditor = (key: CollectionKey, fields: string[], defaults: Record<string, unknown> = {}) => {
    setModal({ key, record: { ...Object.fromEntries(fields.map((field) => [field, ''])), ...defaults }, fields, edit: false });
  };

  const deleteStudent = (id: string) => {
    if (!window.confirm('Excluir este aluno e todos os lançamentos financeiros vinculados?')) return;
    setData((current) => ({
      ...current,
      students: current.students.filter((student) => student.id !== id),
      payments: current.payments.filter((payment) => payment.studentId !== id),
    }));
    if (studentId === id) setStudentId('');
    notify('Aluno e lançamentos vinculados excluídos.');
  };

  const editorOptions = (field: string): { value: string; label: string }[] | null => {
    const options: Record<string, { value: string; label: string }[] | null> = {
      classId: data.classes.map((item) => ({ value: item.id, label: item.name })),
      teacher: data.teachers.map((item) => ({ value: item.id, label: item.name })),
      course: modal?.key === 'courses' ? null : data.courses.map((item) => ({ value: item.name, label: item.name })),
      plan: data.plans.map((item) => ({ value: item.name, label: item.name })),
      studentId: data.students.map((item) => ({ value: item.id, label: `${item.name} · ${item.id}` })),
      status: modal?.key === 'payments'
        ? paymentStatuses.map((value) => ({ value, label: value }))
        : modal?.key === 'courses'
          ? ['Ativo', 'Inativo'].map((value) => ({ value, label: value }))
          : modal?.key === 'classes'
            ? ['Ativa', 'Inativa'].map((value) => ({ value, label: value }))
            : enrollmentStatuses.map((value) => ({ value, label: value })),
      payment: paymentStatuses.map((value) => ({ value, label: value })),
      contract: contractStatuses.map((value) => ({ value, label: value })),
      access: accessStatuses.map((value) => ({ value, label: value })),
    };
    return options[field] || null;
  };

  const saveModal = () => {
    if (!modal) return;
    const { key } = modal;
    const record: Record<string, unknown> = { ...modal.record };
    const name = String(record['name'] || '').trim();

    if (key !== 'payments' && !name) {
      notify('Informe o nome para salvar o registro.', 'error');
      return;
    }
    if (key === 'students') {
      if (!isValidEmail(String(record['email'] || '')) || !isValidEmail(String(record['googleEmail'] || ''))) {
        notify('Confira o e-mail e o e-mail da conta Google.', 'error');
        return;
      }
      if (!isValidCpf(String(record['cpf'] || ''))) {
        notify('Informe um CPF válido com 11 dígitos.', 'error');
        return;
      }
      record['status'] = record['status'] || 'Nova inscrição';
      record['payment'] = record['payment'] || 'Pendente';
      record['contract'] = record['contract'] || 'Pendente';
      record['access'] = record['access'] || 'Aguardando aprovação';
      record['joined'] = record['joined'] || today();
      record['notes'] = record['notes'] || '';
    }
    if (key === 'teachers' && record['email'] && !isValidEmail(String(record['email']))) {
      notify('Confira o e-mail do professor.', 'error');
      return;
    }
    if (key === 'payments') {
      if (!record['studentId'] || !data.students.some((student) => student.id === record['studentId'])) {
        notify('Selecione um aluno para o lançamento.', 'error');
        return;
      }
      if (!Number.isFinite(Number(record['amount'])) || Number(record['amount']) < 0) {
        notify('Informe um valor válido para o lançamento.', 'error');
        return;
      }
      record['amount'] = Number(record['amount']);
      record['date'] = record['date'] || today();
      record['due'] = record['due'] || today();
      record['status'] = record['status'] || 'Pendente';
      record['type'] = record['type'] || 'Mensalidade';
      record['source'] = record['source'] || 'Registro manual';
    }
    if (key === 'plans') {
      record['price'] = Number(record['price'] || 0);
      record['fee'] = Number(record['fee'] || 0);
    }
    if (key === 'classes') record['capacity'] = Number(record['capacity'] || 0);

    for (const field of ['classroom', 'meet', 'checkout']) {
      if (record[field] && !isValidHttpUrl(String(record[field]))) {
        notify(`Confira o link informado em ${field}. Use uma URL http(s) válida.`, 'error');
        return;
      }
    }

    record['id'] = String(record['id'] || makeId(key.slice(0, 3).toUpperCase()));
    setData((current) => {
      const list = current[key] as unknown as Record<string, unknown>[];
      const nextList = modal.edit ? list.map((item) => item['id'] === record['id'] ? record : item) : [record, ...list];
      let next = { ...current, [key]: nextList } as SchoolData;
      if (key === 'payments') {
        next = {
          ...next,
          students: next.students.map((student) => student.id === record['studentId'] ? { ...student, payment: String(record['status'] || 'Pendente') } : student),
        };
      }
      return next;
    });
    setModal(null);
    notify(modal.edit ? 'Registro atualizado.' : 'Registro cadastrado.');
  };

  const exportCsv = (kind: CsvExportKind) => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    if (kind === 'alunos') {
      headers = ['ID', 'Nome', 'CPF', 'E-mail', 'E-mail Google', 'WhatsApp', 'Cidade', 'Estado', 'Curso', 'Plano', 'Turma', 'Situação', 'Pagamento', 'Contrato', 'Acesso', 'Inscrição'];
      rows = data.students.map((student) => [student.id, student.name, student.cpf, student.email, student.googleEmail, student.phone, student.city, student.state, student.course, student.plan, data.classes.find((item) => item.id === student.classId)?.name || '', student.status, student.payment, student.contract, student.access, student.joined]);
    } else if (kind === 'matriculas') {
      headers = ['Matrícula', 'Aluno', 'Curso', 'Plano', 'Turma', 'Etapa', 'Pagamento', 'Contrato', 'Data'];
      rows = data.students.map((student) => [student.id, student.name, student.course, student.plan, data.classes.find((item) => item.id === student.classId)?.name || '', student.status, student.payment, student.contract, student.joined]);
    } else {
      headers = ['ID', 'Aluno', 'Tipo', 'Valor', 'Data', 'Vencimento', 'Situação', 'Origem'];
      rows = data.payments.map((payment) => [payment.id, data.students.find((student) => student.id === payment.studentId)?.name || '', payment.type, payment.amount, payment.date, payment.due, payment.status, payment.source]);
    }
    const blob = new Blob([buildCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
    void deliverBlob(blob, `${kind}-${today()}.csv`).then(() => notify(`CSV de ${kind} gerado.`)).catch(() => notify('Não foi possível gerar o CSV.', 'error'));
  };

  const downloadBackup = () => {
    const now = new Date();
    const backup = createSchoolBackup(data, now);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    void deliverBlob(blob, `backup-escola-${today()}.json`).then(() => {
      persistLastBackupAt(now.toISOString());
      setLastBackupAt(now.toISOString());
      notify('Backup completo gerado neste navegador.');
    }).catch(() => notify('Não foi possível gerar o backup.', 'error'));
  };

  const restoreBackup = (restored: SchoolData) => {
    setData(restored);
    setStudentId(restored.students[0]?.id || '');
    setCanPersist(true);
    setLoadError('');
    setPage('dashboard');
    setRole('admin');
    notify('Backup validado e dados locais restaurados.');
  };

  const buildContractPdf = (student: Student) => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const lines = doc.splitTextToSize(contractText(data, student), 170) as string[];
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(25, 37, 58);
    lines.forEach((line, index) => {
      if (index > 0 && index % 48 === 0) {
        doc.addPage();
      }
      if (index % 48 === 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(data.school.name || 'Escola', 20, 20);
        doc.setDrawColor(201, 164, 92);
        doc.line(20, 26, 190, 26);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
      }
      doc.text(line, 20, 38 + (index % 48) * 5);
    });
    for (let pageNumber = 1; pageNumber <= doc.getNumberOfPages(); pageNumber += 1) {
      doc.setPage(pageNumber);
      doc.setFontSize(8);
      doc.setTextColor(130, 140, 150);
      doc.text(`Página ${pageNumber} de ${doc.getNumberOfPages()}`, 20, 287);
    }
    return doc;
  };

  const downloadContract = (student: Student) => {
    const blob = buildContractPdf(student).output('blob');
    void deliverBlob(blob, `contrato-${student.id.toLowerCase()}.pdf`).then(() => notify('PDF do contrato gerado.')).catch(() => notify('Não foi possível gerar o PDF.', 'error'));
  };

  const previewContract = (student: Student) => {
    const url = URL.createObjectURL(buildContractPdf(student).output('blob'));
    const opened = window.open(url, '_blank');
    if (!opened) notify('O navegador bloqueou a visualização. Use o botão de download.', 'error');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const updateDraft = (field: keyof EnrollmentDraft, value: string | boolean) => {
    setDraft((current) => ({ ...current, [field]: value } as EnrollmentDraft));
  };

  const startEnrollment = (origin: 'admin' | 'public') => {
    setEnrollOrigin(origin);
    setDraft(createEmptyDraft(data));
    setEnrollStep(0);
    setRole('enroll');
  };

  const leaveEnrollment = () => {
    if (enrollOrigin === 'admin') {
      setRole('admin');
      setPage('enrollments');
    } else {
      setRole(null);
    }
  };

  const validateDraft = () => {
    if (!draft.name.trim() || !draft.email.trim() || !draft.googleEmail.trim() || !draft.phone.trim() || !draft.course) {
      notify('Preencha os campos obrigatórios para continuar.', 'error');
      return false;
    }
    if (!isValidCpf(draft.cpf)) {
      notify('Informe um CPF válido com 11 dígitos.', 'error');
      return false;
    }
    if (!isValidEmail(draft.email) || !isValidEmail(draft.googleEmail)) {
      notify('Confira os dois endereços de e-mail.', 'error');
      return false;
    }
    if (onlyDigits(draft.phone).length < 10) {
      notify('Informe um WhatsApp com DDD.', 'error');
      return false;
    }
    if (!draft.accepted) {
      notify('É necessário aceitar o consentimento de privacidade.', 'error');
      return false;
    }
    return true;
  };

  const continueEnrollment = () => {
    if (!validateDraft()) return;
    if (!data.plans.some((item) => !item.course || item.course === draft.course)) {
      notify('A escola ainda não configurou um plano para este curso.', 'error');
      return;
    }
    setEnrollStep(1);
    if (!role) setRole('enroll');
  };

  const completeEnrollment = () => {
    if (!draft.plan) {
      notify('Escolha um plano antes de concluir.', 'error');
      return;
    }
    const student: Student = {
      id: makeId('ALU'),
      name: draft.name.trim(),
      email: draft.email.trim(),
      googleEmail: draft.googleEmail.trim(),
      phone: draft.phone.trim(),
      city: draft.city.trim(),
      state: draft.state.trim(),
      address: draft.address.trim(),
      guardian: draft.guardian.trim(),
      birthDate: draft.birthDate,
      course: draft.course,
      plan: draft.plan,
      classId: draft.classId,
      level: draft.level,
      status: 'Nova inscrição',
      payment: 'Pendente',
      contract: 'Pendente',
      access: 'Aguardando aprovação',
      joined: today(),
      cpf: draft.cpf,
      notes: draft.notes.trim(),
    };
    setData((current) => ({ ...current, students: [student, ...current.students] }));
    setStudentId(student.id);
    setEnrollStep(3);
    notify('Inscrição salva neste navegador.');
  };

  const enrollmentForm = <section className="sf-panel">
    <h3>Ficha de inscrição</h3>
    <p className="sf-muted">Preencha os dados abaixo. Nesta etapa, o cadastro fica somente neste navegador.</p>
    <div className="sf-form-grid">
      {([
        ['name', 'Nome completo', 'text'],
        ['cpf', 'CPF', 'text'],
        ['birthDate', 'Data de nascimento', 'date'],
        ['email', 'E-mail', 'email'],
        ['googleEmail', 'E-mail da conta Google', 'email'],
        ['phone', 'WhatsApp', 'tel'],
        ['city', 'Cidade', 'text'],
        ['state', 'Estado', 'text'],
        ['address', 'Endereço', 'text'],
        ['guardian', 'Responsável (se aplicável)', 'text'],
        ['level', 'Nível de inglês', 'text'],
      ] as [keyof EnrollmentDraft, string, string][]).map(([field, label, type]) => <Field key={field} label={label}>
        <input autoComplete="off" type={type} inputMode={field === 'cpf' ? 'numeric' : undefined} required={['name', 'cpf', 'email', 'googleEmail', 'phone'].includes(field)} value={String(draft[field] || '')} onChange={(event) => updateDraft(field, event.target.value)} />
      </Field>)}
    </div>
    <div className="sf-form-grid">
      <Field label="Curso"><select required value={draft.course} onChange={(event) => { updateDraft('course', event.target.value); updateDraft('classId', ''); updateDraft('plan', ''); }}><option value="">Selecione um curso</option>{data.courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}</select></Field>
      <Field label="Turma (opcional)"><select value={draft.classId} onChange={(event) => updateDraft('classId', event.target.value)}><option value="">A escola definirá a turma</option>{data.classes.filter((item) => !item.course || item.course === draft.course).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    </div>
    <Field label="Observações"><textarea value={draft.notes} onChange={(event) => updateDraft('notes', event.target.value)} /></Field>
    <label className="sf-consent"><input type="checkbox" checked={draft.accepted} onChange={(event) => updateDraft('accepted', event.target.checked)} /> Li e aceito a política de privacidade e autorizo o uso dos dados para contato e gestão da minha inscrição.</label>
    <div className="sf-modal-actions"><Button onClick={continueEnrollment}>Continuar <ArrowRight size={16} /></Button></div>
  </section>;

  if (!ready) return <div className="sf-loading"><div className="sf-spinner" />Carregando dados locais…</div>;

  if (!role) return <>
    <SchoolLanding
      form={enrollmentForm}
      onStudent={() => {
        setLoginEmail('');
        setRole('login');
      }}
      onTeacher={(target) => { setRole('admin'); setPage(target); }}
      onAdmin={() => { setRole('admin'); setPage('dashboard'); }}
    />
    {notice && <div className={`sf-toast ${notice.tone}`}>{notice.tone === 'error' ? <AlertCircle size={17} /> : <Check size={17} />}{notice.text}</div>}
  </>;

  if (role === 'login') {
    const submitStudentLogin = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const email = loginEmail.trim().toLowerCase();
      let found = data.students.find((student) =>
        student.email.trim().toLowerCase() === email || student.googleEmail.trim().toLowerCase() === email
      );

      // Acesso temporário de demonstração solicitado pela escola.
      if (!found && email === 'teste@gmail.com') {
        found = {
          id: 'ALU-TESTE',
          name: 'Aluno de Teste',
          email: 'teste@gmail.com',
          googleEmail: 'teste@gmail.com',
          phone: '',
          city: '',
          state: '',
          address: '',
          guardian: '',
          birthDate: '',
          course: data.courses[0]?.name || 'Curso de Inglês',
          plan: '',
          classId: '',
          level: 'Iniciante',
          status: 'Ativa',
          payment: 'Pago',
          contract: 'Aprovado',
          access: 'Acesso confirmado',
          joined: today(),
          cpf: '',
          notes: 'Conta temporária de demonstração.',
        };
        setData((current) => ({
          ...current,
          students: current.students.some((student) => student.id === 'ALU-TESTE')
            ? current.students
            : [found!, ...current.students],
        }));
      }

      if (!found) {
        notify('Este e-mail ainda não aparece nas matrículas salvas da escola. Confira o e-mail usado na compra ou peça à escola para cadastrar sua matrícula.', 'error');
        return;
      }
      setStudentId(found.id);
      setPage('home');
      setRole('student');
    };
    return <div className="sf-login-shell" style={{ '--navy': data.school.primary, '--navy2': data.school.primary, '--gold': data.school.gold } as CSSProperties}>
      <button type="button" className="sf-login-back" onClick={() => setRole(null)}><ArrowLeft size={17}/> Voltar ao site</button>
      <main className="sf-login-card">
        <div className="sf-login-mark"><School size={27}/></div>
        <span className="sf-kicker">PORTAL DO ALUNO</span>
        <h1>Que bom ter você <em>de volta.</em></h1>
        <p>Informe o mesmo e-mail utilizado na compra para acessar sua área de aluno. Não precisa de senha.</p>
        <form onSubmit={submitStudentLogin}>
          <label>E-mail cadastrado<input type="email" autoComplete="email" required value={loginEmail} onChange={event => setLoginEmail(event.target.value)} placeholder="seuemail@exemplo.com"/></label>
          <button type="submit" className="sf-login-submit">Acessar minha área <ArrowRight size={18}/></button>
        </form>
        <div className="sf-login-note"><ShieldCheck size={17}/><span>A entrada é feita somente pelo e-mail da compra. O e-mail precisa estar cadastrado nos dados locais da escola neste navegador.</span></div>
        <button type="button" className="sf-login-enroll" onClick={() => startEnrollment('public')}>Ainda não fez sua inscrição? <b>Comece por aqui.</b></button>
      </main>
    </div>;
  }

  if (role === 'enroll') {
    const selectedPlan = data.plans.find((item) => item.name === draft.plan);
    return <div className="sf-enroll-shell" style={{ '--navy': data.school.primary, '--navy2': data.school.primary, '--gold': data.school.gold } as CSSProperties}>
      <header><button type="button" onClick={leaveEnrollment}><ArrowLeft size={17} /> Voltar ao início</button><b><School size={20} /> {data.school.name}</b><span>INSCRIÇÃO LOCAL</span></header>
      <main><span className="sf-kicker">SUA NOVA JORNADA COMEÇA AQUI</span><h1>Vamos começar sua <em>matrícula?</em></h1><p>Preencha seus dados e acompanhe as etapas de inscrição.</p>
        <div className="sf-enroll-progress">{['Seus dados', 'Escolha do plano', 'Revisão', 'Concluído'].map((label, index) => <div key={label} className={enrollStep >= index ? 'done' : ''}><span>{enrollStep > index ? '✓' : index + 1}</span><small>{label}</small></div>)}</div>
        {enrollStep === 0 && enrollmentForm}
        {enrollStep === 1 && <section className="sf-panel"><h3>Escolha seu plano</h3>{data.plans.filter((item) => !item.course || item.course === draft.course).length ? <div className="sf-enroll-plans">{data.plans.filter((item) => !item.course || item.course === draft.course).map((item) => <button type="button" key={item.id} className={draft.plan === item.name ? 'selected' : ''} onClick={() => updateDraft('plan', item.name)}><b>{item.name}</b><strong>{item.price > 0 ? money(item.price) : 'Valor a definir'}<small>{item.price > 0 ? '/mês' : ''}</small></strong><span>{item.benefits}</span><small>Taxa de matrícula: {item.fee > 0 ? money(item.fee) : 'A definir'}</small></button>)}</div> : <EmptyState title="Nenhum plano disponível" description="A escola precisa configurar um plano para este curso antes de concluir a inscrição." />}<div className="sf-modal-actions"><Button kind="outline" onClick={() => setEnrollStep(0)}>Voltar</Button><Button disabled={!draft.plan} onClick={() => setEnrollStep(2)}>Continuar <ArrowRight size={16} /></Button></div></section>}
        {enrollStep === 2 && <section className="sf-panel"><h3>Resumo da matrícula</h3><div className="sf-detail-grid"><div><small>Aluno</small><b>{draft.name}</b></div><div><small>Plano</small><b>{draft.plan}</b></div><div><small>Mensalidade</small><b>{selectedPlan?.price ? money(selectedPlan.price) : 'A definir'}</b></div></div><p className="sf-muted">Revise os dados e conclua a inscrição. O sistema não realiza cobranças; o pagamento será registrado pela escola.</p>{selectedPlan?.checkout && <button type="button" className="sf-link-btn" onClick={() => openExternal(selectedPlan.checkout)}>Abrir link externo de pagamento <ExternalLink size={15} /></button>}<div className="sf-modal-actions"><Button kind="outline" onClick={() => setEnrollStep(1)}>Voltar aos planos</Button><Button onClick={completeEnrollment}><Check size={16} /> Concluir inscrição</Button></div></section>}
        {enrollStep === 3 && <section className="sf-panel sf-enroll-success"><span><Check size={30} /></span><h2>Sua inscrição foi registrada.</h2><p>Os dados foram salvos somente neste navegador. O envio direto para a escola será conectado na etapa de backend.</p><div className="sf-contract-steps">{['Inscrição realizada', 'Pagamento e contrato acompanhados pela escola', 'Turma e acessos definidos', 'Aulas e atividades no Classroom'].map((label, index) => <div key={label}><span>{index + 1}</span>{label}</div>)}</div><Button onClick={() => { setRole('student'); setPage('home'); }}>Acessar minha área do aluno <ArrowRight size={16} /></Button></section>}
      </main><footer>Dados locais · Nenhuma cobrança ou envio automático nesta etapa.</footer>
    </div>;
  }

  const currentNav: readonly (readonly [string, string])[] = role === 'admin' ? adminNav : studentNav;
  const sectionTitle = currentNav.find((item) => item[1] === page)?.[0] || 'Painel';

  return <div className="sf-app" style={{ '--navy': data.school.primary, '--navy2': data.school.primary, '--gold': data.school.gold } as CSSProperties}>
    <aside className={`sf-sidebar ${mobile ? 'open' : ''}`}>
      <div className="sf-sidebar-brand"><span className="sf-logo-mark">{data.school.logo ? <img src={data.school.logo} alt={data.school.name} /> : <School size={21} />}</span><span><b>{data.school.name}</b><small>PAINEL {role === 'admin' ? 'ADMINISTRATIVO' : 'DO ALUNO'}</small></span><button type="button" className="sf-close-mobile" aria-label="Fechar menu" onClick={() => setMobile(false)}><X /></button></div>
      <div className="sf-side-label">MENU PRINCIPAL</div>
      <nav>{currentNav.map(([name, id]) => { const Icon = role === 'admin' ? adminIcons[id] : studentIcons[id]; return <button type="button" key={id} className={page === id ? 'active' : ''} onClick={() => { setPage(id); setMobile(false); }}>{Icon && <Icon size={18} />}{name}{page === id && <span className="sf-nav-dot" />}</button>; })}</nav>
      <div className="sf-sidebar-bottom"><div className="sf-profile-mini"><span>{role === 'admin' ? 'AD' : activeStudent?.name?.slice(0, 1) || 'A'}</span><div><b>{role === 'admin' ? 'Administrador' : activeStudent?.name || 'Aluno'}</b><small>{role === 'admin' ? 'Gestão da escola' : 'Aluno'}</small></div></div><button type="button" onClick={() => setRole(null)}><LogOut size={17} /> Sair do painel</button></div>
    </aside>
    <main className="sf-main">
      <header className="sf-topbar"><button type="button" className="sf-mobile-toggle" aria-label="Abrir menu" onClick={() => setMobile(true)}><Menu /></button><div><span className="sf-breadcrumb">{data.school.name} <b>/</b> {sectionTitle}</span><h1>{sectionTitle}</h1></div><div className="sf-top-actions"><span className="sf-local-label">DADOS LOCAIS</span><button type="button" className="sf-user-chip" onClick={() => setRole(null)}><span>{role === 'admin' ? 'AD' : activeStudent?.name?.[0] || 'A'}</span><b>{role === 'admin' ? 'Administrador' : activeStudent?.name}</b><ChevronDown size={15} /></button></div></header>
      {role === 'admin' ? <div className="sf-content">
        {loadError && <div className="sf-local-alert" role="alert"><AlertCircle size={17} />{loadError}</div>}
        {page === 'dashboard' && <>
          <div className="sf-welcome"><div><span className="sf-kicker">RESUMO DA OPERAÇÃO</span><h2>Acompanhe sua escola.</h2><p>Os indicadores abaixo usam apenas os dados salvos neste navegador.</p></div><Button kind="outline" onClick={() => setPage('students')}><Users size={16} /> Ver alunos</Button></div>
          <div className="sf-metrics">{([
            ['Alunos ativos', data.students.filter((student) => student.status === 'Ativa').length, Users, 'green'],
            ['Matrículas pendentes', pendingEnrollments, ClipboardList, 'gold'],
            ['Pagamentos pendentes', pending, Wallet, 'orange'],
            ['Contratos aguardando validação', contractsWaiting, FileText, 'blue'],
          ] as [string, number, typeof Users, string][]).map(([label, value, Icon, tone]) => <article className="sf-metric" key={label}><span className={`sf-metric-icon ${tone}`}><Icon size={19} /></span><small>{label}</small><strong>{value}</strong><span className="sf-metric-foot">Atualização sob demanda</span></article>)}</div>
          <div className="sf-dashboard-grid"><section className="sf-panel"><div className="sf-panel-head"><div><h3>Matrículas por etapa</h3><p>Distribuição atual das inscrições</p></div></div>{enrollmentStatuses.map((status) => { const count = data.students.filter((student) => student.status === status).length; return <div className="sf-progress-row" key={status}><div><span>{status}</span><b>{count}</b></div><div className="sf-progress"><i style={{ width: `${(count / Math.max(1, data.students.length)) * 100}%` }} /></div></div>; })}</section><section className="sf-panel"><div className="sf-panel-head"><div><h3>Resumo financeiro</h3><p>Lançamentos registrados manualmente</p></div></div><div className="sf-detail-grid"><div><small>Receita recebida</small><b>{money(paid)}</b></div><div><small>Em aberto</small><b>{pending} lançamento(s)</b></div><div><small>Total de alunos</small><b>{data.students.length}</b></div></div><Button kind="outline" onClick={() => setPage('finance')}>Abrir financeiro <ArrowRight size={15} /></Button></section></div>
          {!data.students.length && <EmptyState title="Comece pelo cadastro" description="Cadastre um aluno ou restaure um backup para acompanhar matrículas, contratos e mensalidades."><Button onClick={() => setPage('students')}><Plus size={16} /> Cadastrar primeiro aluno</Button></EmptyState>}
        </>}
        {page === 'students' && <>
          <div className="sf-page-tools"><div className="sf-search"><Search size={17} /><input aria-label="Buscar alunos" value={query} onChange={(event) => { setQuery(event.target.value); setStudentPage(1); }} placeholder="Buscar por nome, e-mail ou WhatsApp…" /></div><select aria-label="Filtrar alunos por situação" value={filter} onChange={(event) => { setFilter(event.target.value); setStudentPage(1); }}><option>Todos</option>{enrollmentStatuses.map((status) => <option key={status}>{status}</option>)}</select><select aria-label="Filtrar alunos por turma" value={studentClass} onChange={(event) => { setStudentClass(event.target.value); setStudentPage(1); }}><option value="Todas">Todas as turmas</option>{data.classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button kind="outline" onClick={() => exportCsv('alunos')}><Download size={16} /> Exportar CSV</Button><Button onClick={() => openNewEditor('students', ['name', 'email', 'googleEmail', 'phone', 'city', 'state', 'address', 'guardian', 'birthDate', 'cpf', 'course', 'plan', 'classId', 'level', 'status', 'payment', 'contract', 'access', 'joined', 'notes'], { course: data.courses[0]?.name || '', status: 'Nova inscrição', payment: 'Pendente', contract: 'Pendente', access: 'Aguardando aprovação', joined: today() })}><Plus size={17} /> Novo aluno</Button></div>
          <DataTable headers={['Aluno', 'Contato', 'Turma / plano', 'Financeiro', 'Contrato', 'Matrícula', 'Ações']} rows={pagedStudents.map((student) => <tr key={student.id}><td><b>{student.name}</b><small>{student.id} · {student.email}</small></td><td>{student.phone}<small>{student.googleEmail}</small></td><td>{data.classes.find((item) => item.id === student.classId)?.name || 'A definir'}<small>{student.plan}</small></td><td><Status value={student.payment} /></td><td><Status value={student.contract} /></td><td><Status value={student.status} /></td><td><button type="button" className="sf-row-action" title="Editar aluno" aria-label="Editar aluno" onClick={() => openEditor('students', student, Object.keys(student))}><Pencil size={16} /></button><button type="button" className="sf-row-action" title="Excluir aluno" aria-label="Excluir aluno" onClick={() => deleteStudent(student.id)}><Trash2 size={16} /></button></td></tr>)} emptyMessage="Nenhum aluno encontrado. Cadastre um aluno ou ajuste os filtros." />
          <Pagination page={safeStudentPage} total={filteredStudents.length} pageSize={pageSize} onPageChange={setStudentPage} />
        </>}
        {page === 'enrollments' && <>
          <div className="sf-page-tools"><p className="sf-muted">Acompanhe cada etapa da jornada de matrícula.</p><select aria-label="Filtrar matrículas" value={enrollmentFilter} onChange={(event) => setEnrollmentFilter(event.target.value)}><option>Todos</option>{enrollmentStatuses.map((status) => <option key={status}>{status}</option>)}</select><Button onClick={() => startEnrollment('admin')}><Plus size={16} /> Iniciar nova matrícula</Button></div>
          <DataTable headers={['Matrícula', 'Aluno', 'Etapa', 'Pagamento', 'Contrato', 'Acesso', 'Ações']} rows={data.students.filter((student) => enrollmentFilter === 'Todos' || student.status === enrollmentFilter).map((student) => <tr key={student.id}><td><b>{student.id}</b><small>{date(student.joined)}</small></td><td>{student.name}<small>{student.email}</small></td><td><select className="sf-inline-select" aria-label={`Etapa da matrícula de ${student.name}`} value={student.status} onChange={(event) => updateStudent(student.id, { status: event.target.value })}>{enrollmentStatuses.map((status) => <option key={status}>{status}</option>)}</select></td><td><Status value={student.payment} /></td><td><Status value={student.contract} /></td><td><Status value={student.access} /></td><td><button type="button" className="sf-row-action" title="Editar matrícula" aria-label="Editar matrícula" onClick={() => openEditor('students', student, Object.keys(student))}><Pencil size={16} /></button></td></tr>)} emptyMessage="Nenhuma matrícula nesta etapa." />
        </>}
        {page === 'contracts' && <>
          <div className="sf-page-tools"><p className="sf-muted">Valide manualmente os documentos e gere o PDF no navegador.</p><Button kind="outline" onClick={() => setPage('settings')}><Pencil size={16} /> Editar modelo</Button></div>
          <DataTable headers={['Aluno', 'Curso / turma', 'Situação', 'Observações', 'Ações']} rows={data.students.map((student) => <tr key={student.id}><td><b>{student.name}</b><small>{student.id}</small></td><td>{student.course}<small>{data.classes.find((item) => item.id === student.classId)?.name || 'A definir'}</small></td><td><select className="sf-inline-select" aria-label={`Situação do contrato de ${student.name}`} value={student.contract} onChange={(event) => updateStudent(student.id, { contract: event.target.value })}>{contractStatuses.map((status) => <option key={status}>{status}</option>)}</select></td><td>{student.notes || '—'}</td><td><button type="button" className="sf-row-action" title="Visualizar contrato" aria-label="Visualizar contrato" onClick={() => previewContract(student)}><Eye size={16} /></button><button type="button" className="sf-row-action" title="Baixar contrato" aria-label="Baixar contrato" onClick={() => downloadContract(student)}><Download size={16} /></button><button type="button" className="sf-row-action" title="Aprovar contrato" aria-label="Aprovar contrato" onClick={() => { updateStudent(student.id, { contract: 'Aprovado', status: student.payment === 'Pago' ? 'Ativa' : student.status, access: student.payment === 'Pago' ? 'Apto para receber convite' : student.access }); notify('Contrato aprovado.'); }}><Check size={16} /></button><button type="button" className="sf-row-action" title="Rejeitar contrato" aria-label="Rejeitar contrato" onClick={() => { updateStudent(student.id, { contract: 'Rejeitado' }); notify('Contrato rejeitado.'); }}><X size={16} /></button></td></tr>)} emptyMessage="Nenhum contrato para revisar." />
        </>}
        {page === 'finance' && <>
          <div className="sf-metrics compact"><article className="sf-metric"><small>Receita recebida</small><strong>{money(paid)}</strong></article><article className="sf-metric"><small>Pagamentos pendentes</small><strong>{pending}</strong></article><article className="sf-metric"><small>Alunos ativos</small><strong>{data.students.filter((student) => student.status === 'Ativa').length}</strong></article><article className="sf-metric"><small>Lançamentos</small><strong>{data.payments.length}</strong></article></div>
          <div className="sf-page-tools"><div className="sf-search"><Search size={17} /><input aria-label="Buscar pagamentos" value={financeQuery} onChange={(event) => { setFinanceQuery(event.target.value); setFinancePage(1); }} placeholder="Buscar por aluno ou e-mail…" /></div><select aria-label="Filtrar pagamentos por situação" value={financeStatus} onChange={(event) => { setFinanceStatus(event.target.value); setFinancePage(1); }}><option>Todos</option>{paymentStatuses.map((status) => <option key={status}>{status}</option>)}</select><select aria-label="Filtrar pagamentos por turma" value={financeClass} onChange={(event) => { setFinanceClass(event.target.value); setFinancePage(1); }}><option value="Todas">Todas as turmas</option>{data.classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button disabled={!data.students.length} onClick={() => openNewEditor('payments', ['studentId', 'type', 'amount', 'date', 'due', 'status', 'source'], { studentId: data.students[0]?.id || '', type: 'Mensalidade', amount: 0, date: today(), due: today(), status: 'Pendente', source: 'Registro manual' })}><Plus size={16} /> Novo lançamento</Button></div>
          <DataTable headers={['Aluno', 'Tipo', 'Valor', 'Vencimento', 'Situação', 'Origem', 'Ações']} rows={pagedPayments.map((payment) => <tr key={payment.id}><td>{data.students.find((student) => student.id === payment.studentId)?.name || 'Aluno removido'}</td><td>{payment.type}</td><td><b>{money(payment.amount)}</b></td><td>{date(payment.due)}</td><td><Status value={payment.status} /></td><td><small>{payment.source}</small></td><td><button type="button" className="sf-row-action" title="Editar lançamento" aria-label="Editar lançamento" onClick={() => openEditor('payments', payment, Object.keys(payment))}><Pencil size={16} /></button></td></tr>)} emptyMessage="Nenhum lançamento encontrado. Cadastre um aluno e registre a primeira mensalidade." />
          <Pagination page={safeFinancePage} total={filteredPayments.length} pageSize={pageSize} onPageChange={setFinancePage} />
        </>}
        {page === 'plans' && <>
          <div className="sf-page-tools"><span className="sf-muted">Valores, benefícios e links externos são configuráveis.</span><Button onClick={() => openNewEditor('plans', ['name', 'course', 'price', 'fee', 'duration', 'benefits', 'checkout'], { course: data.courses[0]?.name || '', price: 0, fee: 0 })}><Plus size={16} /> Novo plano</Button></div>
          <div className="sf-card-grid">{data.plans.map((item) => <article className="sf-plan-card" key={item.id}><span className="sf-plan-icon"><CreditCard /></span><h3>{item.name}</h3><p>{item.course}</p><strong>{item.price > 0 ? money(item.price) : 'A definir'}<small>{item.price > 0 ? '/mês' : ''}</small></strong><p>{item.benefits}</p><div>Taxa de matrícula: {item.fee > 0 ? money(item.fee) : 'A definir'}</div>{item.checkout && <a className="sf-plan-link" href={item.checkout} target="_blank" rel="noreferrer">Abrir link de pagamento <ExternalLink size={14} /></a>}<button type="button" onClick={() => openEditor('plans', item, Object.keys(item))}><Pencil size={15} /> Editar plano</button></article>)}</div>
          {!data.plans.length && <EmptyState title="Nenhum plano cadastrado" description="Crie um plano para disponibilizar a inscrição." />}
          <div className="sf-page-tools sf-courses-tools"><Button kind="outline" onClick={() => openNewEditor('courses', ['name', 'description', 'duration', 'level', 'status'], { status: 'Ativo' })}><Plus size={16} /> Cadastrar curso</Button></div>
          <DataTable headers={['Curso', 'Descrição', 'Duração', 'Situação', 'Ações']} rows={data.courses.map((course) => <tr key={course.id}><td>{course.name}</td><td>{course.description}</td><td>{course.duration || 'A definir'}</td><td><Status value={course.status} /></td><td><button type="button" className="sf-row-action" title="Editar curso" aria-label="Editar curso" onClick={() => openEditor('courses', course, Object.keys(course))}><Pencil size={16} /></button></td></tr>)} />
        </>}
        {page === 'classes' && <>
          <div className="sf-page-tools"><span className="sf-muted">Cadastre apenas os links do Classroom e do Meet; as aulas ficam no Google.</span><Button onClick={() => openNewEditor('classes', ['name', 'course', 'teacher', 'capacity', 'days', 'time', 'start', 'classroom', 'meet', 'status'], { course: data.courses[0]?.name || '', capacity: 0, status: 'Ativa' })}><Plus size={16} /> Nova turma</Button></div>
          <DataTable headers={['Turma', 'Professor', 'Agenda', 'Alunos', 'Classroom / Meet', 'Situação', 'Ações']} rows={data.classes.map((item) => <tr key={item.id}><td><b>{item.name}</b><small>{item.course}</small></td><td>{data.teachers.find((teacher) => teacher.id === item.teacher)?.name || 'A definir'}</td><td>{item.days || 'A definir'}<small>{item.time || ''} · início {date(item.start)}</small></td><td>{data.students.filter((student) => student.classId === item.id).length} / {item.capacity || '—'}</td><td>{item.classroom ? <a href={item.classroom} target="_blank" rel="noreferrer">Classroom</a> : '—'} · {item.meet ? <a href={item.meet} target="_blank" rel="noreferrer">Meet</a> : '—'}</td><td><Status value={item.status} /></td><td><button type="button" className="sf-row-action" title="Editar turma" aria-label="Editar turma" onClick={() => openEditor('classes', item, Object.keys(item))}><Pencil size={16} /></button></td></tr>)} emptyMessage="Nenhuma turma cadastrada. Crie uma turma e adicione os links do Classroom e do Meet." />
        </>}
        {page === 'teachers' && <>
          <div className="sf-page-tools"><span className="sf-muted">Cadastre a equipe e vincule os professores às turmas.</span><Button onClick={() => openNewEditor('teachers', ['name', 'email', 'phone'])}><Plus size={16} /> Novo professor</Button></div>
          <DataTable headers={['Professor', 'E-mail', 'WhatsApp', 'Turmas', 'Ações']} rows={data.teachers.map((teacher) => <tr key={teacher.id}><td><b>{teacher.name}</b></td><td>{teacher.email || '—'}</td><td>{teacher.phone || '—'}</td><td>{data.classes.filter((item) => item.teacher === teacher.id).length}</td><td><button type="button" className="sf-row-action" title="Editar professor" aria-label="Editar professor" onClick={() => openEditor('teachers', teacher, Object.keys(teacher))}><Pencil size={16} /></button></td></tr>)} emptyMessage="Nenhum professor cadastrado." />
        </>}
        {page === 'settings' && <SchoolSettingsPage data={data} lastBackupAt={lastBackupAt} onSave={(school, contractTemplate) => { setData((current) => ({ ...current, school, contractTemplate })); setCanPersist(true); notify('Configurações salvas neste navegador.'); }} onBackup={downloadBackup} onExportCsv={exportCsv} onRestore={restoreBackup} notify={notify} />}
      </div> : activeStudent ? <div className="sf-content sf-student-content">
        {page === 'home' && <>
          <div className="sf-student-hero"><div><span className="sf-kicker">SUA JORNADA COMEÇA AQUI</span><h2>Olá, {activeStudent.name.split(' ')[0]}!</h2><p>Acompanhe sua matrícula e acesse sua turma.</p></div><span className="sf-student-hero-icon"><GraduationCap size={44} /></span></div>
          <div className="sf-metrics student-metrics"><article className="sf-metric"><small>Minha matrícula</small><strong><Status value={activeStudent.status} /></strong></article><article className="sf-metric"><small>Pagamento</small><strong><Status value={activeStudent.payment} /></strong></article><article className="sf-metric"><small>Contrato</small><strong><Status value={activeStudent.contract} /></strong></article><article className="sf-metric"><small>Minha turma</small><strong className="sf-student-value">{turma?.name || 'A definir'}</strong></article></div>
          <div className="sf-student-grid"><section className="sf-panel"><h3>Minha turma e aulas</h3><p>Aulas ao vivo, atividades e materiais ficam no Google Classroom e no Meet.</p><Button onClick={() => setPage('my-class')}>Abrir minha turma <ArrowRight size={16} /></Button></section><section className="sf-panel"><h3>Contrato e próximos passos</h3><p>Confira o status do contrato e mantenha seus dados e pagamentos em dia.</p><Button kind="outline" onClick={() => setPage('my-contract')}>Acompanhar contrato <ArrowRight size={16} /></Button></section></div>
          <section className="sf-classroom-banner"><BookOpen size={28} /><div><b>Seu espaço de aprendizagem</b><small>Acesse atividades, materiais e orientações no Google Classroom.</small></div><Button onClick={() => openExternal(turma?.classroom || data.school.classroomUrl)}>Acessar Classroom <ExternalLink size={15} /></Button></section>
        </>}
        {page === 'my-contract' && <div className="sf-panel sf-detail-panel"><span className="sf-contract-icon"><FileCheck2 /></span><h2>Seu contrato de matrícula</h2><p>Consulte o status e siga as etapas para formalizar sua matrícula.</p><Status value={activeStudent.contract} /><div className="sf-contract-steps">{['Baixe seu contrato em PDF', 'Acesse o portal oficial Gov.br', 'Envie o documento para assinatura', 'Baixe o PDF assinado', 'Encaminhe à escola pelo WhatsApp'].map((label, index) => <div key={label}><span>{index + 1}</span>{label}</div>)}</div><div className="sf-action-row"><Button kind="outline" onClick={() => previewContract(activeStudent)}><Eye size={16} /> Visualizar contrato</Button><Button onClick={() => downloadContract(activeStudent)}><Download size={16} /> Baixar contrato em PDF</Button><Button kind="outline" onClick={() => openExternal(data.school.govUrl)}><ExternalLink size={16} /> Portal Gov.br</Button><Button kind="outline" onClick={() => openExternal('https://validar.iti.gov.br/')}><ShieldCheck size={16} /> Validador ITI</Button><Button kind="whatsapp" onClick={openWhatsApp}><MessageCircle size={16} /> Abrir WhatsApp</Button></div><small className="sf-privacy-note">O WhatsApp abre uma conversa para você anexar manualmente o PDF. O status de assinatura é validado pela escola.</small></div>}
        {page === 'my-payments' && <><div className="sf-metrics compact"><article className="sf-metric"><small>Plano mensal</small><strong>{plan?.price ? money(plan.price) : 'A definir'}</strong></article><article className="sf-metric"><small>Situação</small><strong><Status value={activeStudent.payment} /></strong></article><article className="sf-metric"><small>Próximo vencimento</small><strong>{date(studentPayments.find((payment) => payment.status === 'Pendente' || payment.status === 'Atrasado')?.due || '')}</strong></article></div><div className="sf-panel"><h3>Histórico de mensalidades</h3><DataTable headers={['Data', 'Descrição', 'Valor', 'Vencimento', 'Situação']} rows={studentPayments.map((payment) => <tr key={payment.id}><td>{date(payment.date)}</td><td>{payment.type}</td><td>{money(payment.amount)}</td><td>{date(payment.due)}</td><td><Status value={payment.status} /></td></tr>)} emptyMessage="Nenhuma mensalidade registrada." />{plan?.checkout && <Button onClick={() => openExternal(plan.checkout)}>Abrir pagamento externo <ExternalLink size={16} /></Button>}</div></>}
        {page === 'my-class' && <div className="sf-panel sf-detail-panel"><h3>{turma?.name || 'Turma a definir'}</h3><div className="sf-detail-grid">{[['Curso', activeStudent.course], ['Professor', data.teachers.find((teacher) => teacher.id === turma?.teacher)?.name || 'A definir'], ['Dias', turma?.days || 'A definir'], ['Horário', turma?.time || 'A definir'], ['Início', date(turma?.start || '')], ['E-mail Google', activeStudent.googleEmail]].map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div><div className="sf-action-row"><Button onClick={() => openExternal(turma?.classroom || data.school.classroomUrl)}>Acessar Classroom <ExternalLink size={16} /></Button><Button kind="outline" onClick={() => openExternal(turma?.meet || data.school.meetUrl)}>Abrir Meet <ExternalLink size={16} /></Button></div><p className="sf-muted">As aulas e atividades são realizadas no Google Classroom e no Google Meet.</p><div className="sf-access-status">Status do convite: <Status value={activeStudent.access} /></div></div>}
        {page === 'support' && <div className="sf-panel sf-support"><MessageCircle size={36} /><h2>Como podemos ajudar?</h2><p>Fale com a equipe da escola pelo WhatsApp.</p><Button kind="whatsapp" onClick={openWhatsApp}>Conversar com a escola <ArrowRight size={16} /></Button></div>}
      </div> : <div className="sf-content"><EmptyState title="Nenhum aluno selecionado" description="Volte à página inicial e faça uma inscrição ou restaure um backup no painel administrativo."><Button onClick={() => setRole(null)}>Voltar ao início</Button></EmptyState></div>}
      <footer className="sf-footer"><span>© {new Date().getFullYear()} {data.school.name}</span><span>Dados locais · Sem autenticação ou envio ao servidor nesta etapa</span></footer>
    </main>
    {notice && <div className={`sf-toast ${notice.tone}`} role="status">{notice.tone === 'error' ? <AlertCircle size={17} /> : <Check size={17} />}{notice.text}</div>}
    {modal && <div className="sf-modal-backdrop" onClick={() => setModal(null)}><form className="sf-modal sf-editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-title" onSubmit={(event) => { event.preventDefault(); saveModal(); }} onClick={(event) => event.stopPropagation()}><button type="button" className="sf-modal-close" aria-label="Fechar edição" onClick={() => setModal(null)}><X /></button><span className="sf-kicker">{modal.edit ? 'EDITAR REGISTRO' : 'NOVO REGISTRO'}</span><h2 id="editor-title">{modal.edit ? 'Atualizar informações' : 'Cadastrar registro'}</h2><div className="sf-form-grid">{modal.fields.filter((field) => field !== 'id').map((field) => { const options = editorOptions(field); const numeric = ['price', 'fee', 'capacity', 'amount'].includes(field); const value = String(modal.record[field] ?? ''); const update = (next: string) => setModal((current) => current ? { ...current, record: { ...current.record, [field]: numeric ? (next === '' ? '' : Number(next)) : next } } : current); return <Field key={field} label={({ name: 'Nome', email: 'E-mail', googleEmail: 'E-mail Google / Classroom', phone: 'WhatsApp', city: 'Cidade', state: 'Estado', address: 'Endereço', guardian: 'Responsável', birthDate: 'Data de nascimento', cpf: 'CPF', level: 'Nível de inglês', notes: 'Observações', course: 'Curso', plan: 'Plano', classId: 'Turma', price: 'Mensalidade', fee: 'Taxa de matrícula', duration: 'Duração', benefits: 'Benefícios', checkout: 'Link externo de pagamento (opcional)', description: 'Descrição', capacity: 'Limite de alunos', days: 'Dias da semana', time: 'Horário', start: 'Início', classroom: 'URL do Classroom', meet: 'URL do Meet', teacher: 'Professor', date: 'Data', due: 'Vencimento', amount: 'Valor', type: 'Tipo', source: 'Origem', status: 'Situação', payment: 'Pagamento', contract: 'Contrato', access: 'Acesso', studentId: 'Aluno' } as Record<string, string>)[field] || field}>{options ? <select required={field === 'studentId'} value={value} onChange={(event) => update(event.target.value)}><option value="">Selecione</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : ['notes', 'benefits', 'description'].includes(field) ? <textarea value={value} onChange={(event) => update(event.target.value)} /> : <input required={['name', 'email', 'studentId', 'amount', 'due'].includes(field)} type={numeric ? 'number' : ['date', 'start', 'joined', 'birthDate', 'due'].includes(field) ? 'date' : field === 'email' ? 'email' : ['checkout', 'classroom', 'meet'].includes(field) ? 'url' : 'text'} inputMode={field === 'cpf' ? 'numeric' : undefined} value={value} onChange={(event) => update(event.target.value)} />}</Field>; })}</div><div className="sf-modal-actions"><Button kind="outline" onClick={() => setModal(null)}>Cancelar</Button><Button type="submit"><Check size={16} /> Salvar alterações</Button></div></form></div>}
  </div>;
}
