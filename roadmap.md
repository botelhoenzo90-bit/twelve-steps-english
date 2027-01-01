# Gestão escolar — etapas de entrega

## Etapa 1 — frontend/local

- [x] Preservar a apresentação pública SchoolLanding e a separação entre `landing.css` e `school.css`.
- [x] Reduzir os menus administrativos e do aluno ao essencial.
- [x] Remover simuladores, integrações fictícias, comunicados, aulas separadas e histórico amplo.
- [x] Isolar os dados locais em um repositório substituível.
- [x] Implementar cadastro, busca, filtros, paginação, financeiro manual e links Classroom/Meet.
- [x] Implementar backup JSON, CSVs, restauração validada e data do último backup.
- [x] Remover identidade fictícia, CPF bloqueado e avisos de demonstração do fluxo visível.
- [x] Concluir verificação de build, testes e navegação desktop/mobile.

## Etapa 2 — backend real (pendente)

- [ ] Ativar Lovable Cloud no editor com aprovação do usuário.
- [ ] Criar autenticação real por e-mail/senha e provisionamento de perfis.
- [ ] Criar tabelas, migrations versionadas e RLS para admin, professor e aluno.
- [ ] Substituir o repositório local por Postgres, sem expor dados pessoais na inscrição pública.
- [ ] Implementar envio seguro da inscrição e testes de autorização.
- [ ] Fazer backup/restauração transacional no servidor, se necessário.
