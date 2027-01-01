# Gestão escolar de inglês — etapa local

Sistema frontend para organizar inscrições, alunos, matrículas, contratos, mensalidades, cursos, planos, turmas e professores. A apresentação pública da More Chances continua em `SchoolLanding`, com estilos próprios em `src/landing.css`.

## O que funciona nesta etapa

- Painel administrativo enxuto, com indicadores, cadastros, busca, filtros e paginação.
- Painel do aluno com contrato, mensalidades, turma, Classroom, Meet e suporte por WhatsApp.
- Inscrição com consentimento de privacidade, validação de e-mail, WhatsApp e CPF.
- Contrato em PDF gerado no navegador.
- Backup JSON completo, CSVs com UTF-8 BOM e separador `;`, e restauração com validação e confirmação explícita.
- Dados locais isolados em `src/lib/school-repository.ts`, para substituição futura por um repositório Cloud.

## Limites desta etapa

Esta versão é somente frontend/local. Não há Lovable Cloud, autenticação real, autorização por papel, RLS ou envio da inscrição para a escola. Os dados ficam no navegador e não devem ser tratados como armazenamento seguro de produção. Não há cobrança automática: o financeiro usa lançamentos manuais e links externos opcionais.

As aulas e atividades permanecem no Google Classroom e no Google Meet; o sistema guarda apenas seus links. Não há hospedagem de vídeos, arquivos de aula, polling ou integrações automáticas.

Antes do uso real, a escola precisa configurar sua identidade, contatos, cores, cursos, planos, turmas e modelo de contrato, além de revisar juridicamente o contrato e as regras de privacidade.

## Desenvolvimento

```sh
bun install
bun run dev
bun run build
bun run lint
bun run test
```

A próxima etapa de backend deve ativar o Lovable Cloud no editor, criar autenticação e perfis, migrar o repositório local para Postgres, aplicar RLS e proteger a inscrição pública com validação no servidor.
