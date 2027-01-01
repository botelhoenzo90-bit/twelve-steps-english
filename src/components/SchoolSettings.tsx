import { useEffect, useState } from 'react';
import { AlertCircle, Check, Database, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Button, Field } from './SchoolControls';
import { getLastBackupAt, parseSchoolBackup, type CsvExportKind, type SchoolBackup } from '@/lib/school-backup';
import { isValidEmail, isValidHttpUrl } from '@/lib/school-validation';
import type { SchoolData, SchoolSettings } from '@/lib/school-repository';

const tabs = [
  ['school', 'Identidade da escola'],
  ['education', 'Educacional'],
  ['contract', 'Contrato'],
  ['commercial', 'Comercial'],
  ['backup', 'Backup'],
] as const;

type Props = {
  data: SchoolData;
  lastBackupAt: string;
  onSave: (school: SchoolSettings, contractTemplate: string) => void;
  onBackup: () => void;
  onExportCsv: (kind: CsvExportKind) => void;
  onRestore: (data: SchoolData) => void;
  notify: (message: string, tone?: 'success' | 'error') => void;
};

export function SchoolSettingsPage({ data, lastBackupAt, onSave, onBackup, onExportCsv, onRestore, notify }: Props) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('school');
  const [school, setSchool] = useState(data.school);
  const [template, setTemplate] = useState(data.contractTemplate);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [candidate, setCandidate] = useState<SchoolBackup | null>(null);
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    setSchool(data.school);
    setTemplate(data.contractTemplate);
  }, [data]);

  const updateSchool = (field: keyof SchoolSettings, value: string) => {
    setSchool((current) => ({ ...current, [field]: value }));
  };

  const save = () => {
    if (!school.name.trim()) {
      notify('Informe o nome da escola.', 'error');
      return;
    }
    if (school.email && !isValidEmail(school.email)) {
      notify('Confira o e-mail da escola.', 'error');
      return;
    }
    const urlFields: [keyof SchoolSettings, string][] = [
      ['logo', 'logo'],
      ['govUrl', 'portal Gov.br'],
      ['classroomUrl', 'Classroom'],
      ['meetUrl', 'Meet'],
    ];
    const invalid = urlFields.find(([field]) => !isValidHttpUrl(school[field]));
    if (invalid) {
      notify(`Confira o endereço de ${invalid[1]}. Use uma URL http(s) válida.`, 'error');
      return;
    }
    if (!template.trim()) {
      notify('O modelo de contrato não pode ficar vazio.', 'error');
      return;
    }
    onSave(school, template);
  };

  const readBackup = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setRestoreError('O arquivo excede o limite de 5 MB para restauração local.');
      return;
    }
    setRestoreBusy(true);
    setRestoreError('');
    try {
      const backup = parseSchoolBackup(await file.text());
      setCandidate(backup);
      setConfirmation('');
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : 'Não foi possível validar o backup.');
    } finally {
      setRestoreBusy(false);
    }
  };

  const confirmRestore = () => {
    if (!candidate || confirmation !== 'RESTAURAR') return;
    onRestore(candidate.data);
    setCandidate(null);
    setConfirmation('');
    setRestoreError('');
  };

  return <>
    <div className="sf-settings-tabs">
      {tabs.map(([id, label]) => <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
    </div>
    <section className="sf-panel sf-settings-panel">
      {tab === 'school' && <>
        <h3>Identidade da escola</h3>
        <p className="sf-muted">Preencha os dados da escola. Nada é enviado para um servidor nesta etapa.</p>
        <div className="sf-form-grid">
          {([
            ['name', 'Nome da escola'],
            ['cnpj', 'CNPJ'],
            ['email', 'E-mail'],
            ['phone', 'WhatsApp'],
            ['address', 'Endereço'],
            ['primary', 'Cor principal'],
            ['gold', 'Cor de destaque'],
            ['logo', 'URL da logomarca'],
          ] as [keyof SchoolSettings, string][]).map(([field, label]) => <Field key={field} label={label}>
            <input type={field === 'primary' || field === 'gold' ? 'color' : field === 'email' ? 'email' : 'text'} value={school[field]} onChange={(event) => updateSchool(field, event.target.value)} />
          </Field>)}
        </div>
      </>}
      {tab === 'education' && <>
        <h3>Configurações educacionais</h3>
        <p className="sf-muted">As aulas e atividades permanecem no Classroom e no Meet; aqui ficam apenas os links.</p>
        {(['classroomUrl', 'meetUrl'] as const).map((field) => <Field key={field} label={field === 'classroomUrl' ? 'Google Classroom' : 'Google Meet'}>
          <input type="url" value={school[field]} onChange={(event) => updateSchool(field, event.target.value)} />
        </Field>)}
      </>}
      {tab === 'contract' && <>
        <h3>Modelo padrão de contrato</h3>
        <p className="sf-muted">Revise juridicamente o modelo antes de utilizar. Campos disponíveis: {'{{nome_aluno}}'}, {'{{cpf}}'}, {'{{email}}'}, {'{{telefone}}'}, {'{{nome_responsavel}}'}, {'{{endereco}}'}, {'{{curso}}'}, {'{{turma}}'}, {'{{valor_mensalidade}}'}, {'{{data_matricula}}'}, {'{{nome_escola}}'} e {'{{cnpj_escola}}'}.</p>
        <textarea className="sf-contract-editor" value={template} onChange={(event) => setTemplate(event.target.value)} />
      </>}
      {tab === 'commercial' && <>
        <h3>Mensagens e assinatura</h3>
        <Field label="Portal Gov.br"><input type="url" value={school.govUrl} onChange={(event) => updateSchool('govUrl', event.target.value)} /></Field>
        <Field label="Mensagem padrão do WhatsApp"><textarea value={school.whatsappMessage} onChange={(event) => updateSchool('whatsappMessage', event.target.value)} /></Field>
      </>}
      {tab === 'backup' && <>
        <div className="sf-backup-heading"><div><h3>Backup e exportação</h3><p className="sf-muted">Arquivos gerados no navegador. Guarde uma cópia em local seguro.</p></div><Database size={28} /></div>
        <div className="sf-backup-card">
          <div><strong>Backup completo</strong><p>Inclui configurações, contrato, cursos, planos, turmas, professores, alunos, matrículas e pagamentos.</p></div>
          <Button onClick={onBackup}><Download size={16} /> Baixar backup completo (JSON)</Button>
        </div>
        <div className="sf-backup-meta">Último backup baixado: <strong>{lastBackupAt ? new Date(lastBackupAt).toLocaleString('pt-BR') : 'Nenhum backup baixado nesta etapa.'}</strong></div>
        <h4 className="sf-backup-subtitle">Planilhas CSV</h4>
        <div className="sf-backup-csv-grid">
          {([
            ['alunos', 'Alunos'],
            ['matriculas', 'Matrículas'],
            ['financeiro', 'Financeiro'],
          ] as [CsvExportKind, string][]).map(([kind, label]) => <button key={kind} type="button" onClick={() => onExportCsv(kind)}><FileSpreadsheet size={19} /><span>Exportar {label.toLowerCase()} (CSV)</span><Download size={14} /></button>)}
        </div>
        <div className="sf-restore-box">
          <h4>Restaurar backup JSON</h4>
          <p>O arquivo será validado antes de qualquer alteração. A substituição local só acontece após sua confirmação.</p>
          <label className="sf-file-picker"><Upload size={17} /><span>{restoreBusy ? 'Validando backup…' : 'Selecionar backup JSON'}</span><input type="file" accept="application/json,.json" disabled={restoreBusy} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void readBackup(file); event.currentTarget.value = ''; }} /></label>
          {restoreError && <div className="sf-inline-error" role="alert"><AlertCircle size={16} />{restoreError}</div>}
        </div>
      </>}
      {tab !== 'backup' && <div className="sf-modal-actions"><Button onClick={save}><Check size={16} /> Salvar configurações</Button></div>}
    </section>
    {candidate && <div className="sf-modal-backdrop" onClick={() => setCandidate(null)}>
      <div className="sf-modal" role="dialog" aria-modal="true" aria-labelledby="restore-title" onClick={(event) => event.stopPropagation()}>
        <h2 id="restore-title">Confirmar restauração</h2>
        <p>O backup de {new Date(candidate.exportedAt).toLocaleString('pt-BR')} contém {candidate.data.students.length} aluno(s) e {candidate.data.payments.length} pagamento(s). Os dados locais atuais serão substituídos.</p>
        <Field label="Digite RESTAURAR para confirmar"><input autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></Field>
        <div className="sf-modal-actions"><Button kind="outline" onClick={() => setCandidate(null)}>Cancelar</Button><Button kind="danger" disabled={confirmation !== 'RESTAURAR'} onClick={confirmRestore}>Restaurar dados</Button></div>
      </div>
    </div>}
  </>;
}

export { getLastBackupAt };
