import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export function Status({ value }: { value: string }) {
  const tone = /Ativa|Ativo|Aprovado|Pago|confirmado|enviado|apta|apto/i.test(value)
    ? 'good'
    : /Atrasado|Cancelad|rejeitado|Recusado|suspenso/i.test(value)
      ? 'bad'
      : 'warn';
  return <span className={`status ${tone}`}>{value || 'Não informado'}</span>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="sf-field"><span>{label}</span>{children}</label>;
}

export function Button({ children, onClick, kind = 'primary', disabled = false, type = 'button' }: {
  children: ReactNode;
  onClick?: () => void;
  kind?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`sf-btn ${kind}`}>{children}</button>;
}

export function DataTable({ headers, rows, emptyMessage = 'Nenhum registro encontrado.' }: {
  headers: string[];
  rows: ReactNode[];
  emptyMessage?: string;
}) {
  return <div className="sf-table-wrap"><table className="sf-table"><thead><tr>{headers.map((header, index) => <th key={`${header}-${index}`}>{header}</th>)}</tr></thead><tbody>{rows.length ? rows : <tr><td colSpan={headers.length} className="sf-no-data">{emptyMessage}</td></tr>}</tbody></table></div>;
}

export function Pagination({ page, total, pageSize, onPageChange }: {
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const safePage = Math.min(page, pages);
  return <div className="sf-pagination" aria-label="Paginação">
    <span>Página {safePage} de {pages} · {total} registro(s)</span>
    <div>
      <button type="button" aria-label="Página anterior" disabled={safePage <= 1} onClick={() => onPageChange(safePage - 1)}><ArrowLeft size={15} /> Anterior</button>
      <button type="button" aria-label="Próxima página" disabled={safePage >= pages} onClick={() => onPageChange(safePage + 1)}>Próxima <ArrowRight size={15} /></button>
    </div>
  </div>;
}

export function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="sf-empty-state"><h3>{title}</h3><p>{description}</p>{children}</div>;
}
