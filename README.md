# Twelve Steps English — Gestão Escolar

Protótipo navegável de um sistema de matrículas e gestão para uma escola de inglês EAD.

## Ambiente demonstrativo

- Acesso rápido como administrador ou aluno fictício.
- Jornada de matrícula em etapas, escolha de plano e checkout simulado.
- Área administrativa com alunos, matrículas, contratos, financeiro, cursos, planos, turmas, professores, aulas, comunicados, integrações e configurações.
- Área do aluno com matrícula, contrato, mensalidades, turma, aulas e suporte.
- Geração de contrato demonstrativo em PDF no navegador.
- Simulador de eventos Kiwify e liberação manual simulada do convite ao Classroom.
- Exportação CSV, filtros de alunos, matrículas e financeiro, e persistência local para testes.
- Opção para restaurar os dados fictícios originais.

## Segurança e limites

Esta versão não conecta Supabase, Kiwify, Google Classroom, Google Meet ou Gov.br por API. Os eventos de pagamento e o envio do contrato são simulados; nenhuma cobrança ou mensagem é enviada. Os links oficiais de Gov.br e do validador ITI são apenas atalhos externos.

Use somente dados fictícios. O CPF de demonstração é bloqueado no formulário para evitar inserir dados reais. O LocalStorage é usado exclusivamente para estado fictício do protótipo e não é uma solução de armazenamento ou autenticação para produção.

A geração do contrato usa um modelo fictício, que precisa ser substituído e validado juridicamente pela escola. O recebimento de um PDF não comprova a validade da assinatura.

## Arquitetura

Os dados de demonstração e as operações de persistência estão centralizados em `src/lib/school-demo.ts`. A camada pode ser substituída futuramente por repositórios conectados ao Supabase, sem acoplar as telas diretamente ao banco.

A versão de produção ainda exigirá autenticação real, autorização por escola e perfil, validação no servidor, RLS, armazenamento privado, integração autenticada de webhooks e políticas de privacidade.

## Desenvolvimento

```sh
bun install
bun run dev
bun run build
bun run lint
```



## Ajustes de usabilidade

- O botão de nova matrícula no painel administrativo abre o fluxo completo de inscrição.
- O formulário oferece preenchimento de exemplo, valida e-mail e WhatsApp e mantém o CPF demonstrativo somente leitura.
- Botões internos têm tipo explícito para não submeter formulários acidentalmente.
- Os eventos de cancelamento e reembolso atualizam também a situação da matrícula.
- Os formulários receberam estados de foco e dimensões maiores para facilitar digitação em desktop e celular.

A validação automatizada de build de produção e testes unitários é executada pelo workflow `Validate school management prototype` em cada novo push na branch principal.
