# Gerações — modelagem e mapa do produto

## 1. Modelagem do banco (Supabase/PostgreSQL)

### Identidade e escopo
- **profiles**: espelha `auth.users`; guarda nome, foto, perfil de acesso (`admin`, `lider_geracao`, `lider_celula`, `discipulo`), geração/célula de atuação e estado de aprovação.
- **invites**: convites e solicitações de acesso, com perfil pretendido, escopo, validade e situação.
- **generations**: nome, foto, líder principal e limite de discípulos (80 por padrão).
- **cells**: nome, foto, geração, líder, dia/horário/local e limite próprio (80 por padrão).

### Pessoas e liderança
- **disciples**: dados pessoais, vínculo opcional com `profiles`, célula, geração, líder direto (`leader_id → disciples.id`), entrada, situações de participação e nível de participação.
- A autorreferência permite níveis ilimitados. Uma função e uma *trigger* impedem autorreferência e ciclos ao criar ou trocar o líder.
- *Triggers* validam coerência entre célula/geração e os limites, inclusive durante mudanças de vínculo.

### Caminhada
- **track_steps**: etapas configuráveis e ordenáveis do trilho.
- **disciple_track_progress**: situação (`nao_iniciado`, `em_andamento`, `concluido`) e data de cada etapa por discípulo.
- **disciple_notes**: observações em tabela separada, com SELECT restrito à liderança. Assim, a observação não é exposta acidentalmente ao discípulo.

### LGPD e arquivos
- **consents**: versão do termo, aceite, data, responsável (quando menor), revogação e finalidade.
- Exclusão e correção são feitas no cadastro; dados pessoais não aparecem em logs.
- Bucket **fotos** privado, com políticas de Storage e URLs assinadas de curta duração.

### Segurança
- RLS habilitado em todas as tabelas de domínio.
- Funções `security definer`, com `search_path` fixo, resolvem perfil e ancestralidade sem recursão infinita nas policies.
- Administrador: escopo global; líder de geração: sua geração; líder de célula: sua célula e descendentes; discípulo: próprio cadastro.
- Uma *trigger* impede que o discípulo altere vínculos, situação, trilho ou permissões ao editar o próprio perfil.
- Convite/aprovação e funções administrativas são verificados novamente no banco.

## 2. Mapa de telas

```text
/entrar ─────────────── /recuperar-senha
   │                           │
   └────────── acesso aprovado ┘
                    │
                    ▼
               /painel
               ├── /geracoes
               ├── /celulas
               ├── /discipulos ─── /discipulos/[id]
               ├── /arvore
               └── /configuracoes
                    ├── Aparência e limites
                    ├── Etapas do trilho
                    └── Convites, acessos e privacidade

/privacidade (termo e direitos LGPD)
```

Navegação inferior no celular; barra lateral no desktop. Busca e filtros ficam na própria lista de discípulos. O perfil reúne dados, caminho de liderança, trilho, acompanhamento, consentimentos e observações restritas.

## 3. Etapas de implementação
1. Base, autenticação, perfis, migrações, RLS e consentimento.
2. Cadastros de gerações, células e discípulos, com fotos e limites.
3. Árvore, caminho de liderança e troca de líder sem ciclos.
4. Situações, participação, trilho configurável e observações.
5. Painel, aniversariantes, filtros, PWA, testes e revisão responsiva.

## 4. Direção visual
- **Base clara:** `#F6F8F5`; **superfície:** `#FFFFFF`; **texto:** `#17221C`.
- **Base escura:** `#050605`; **superfície escura:** `#111512`; **texto:** `#F3F7F4`.
- **Verde principal:** `#256B4B`; **verde claro:** `#DDF2E6`.
- **Manrope** para interface; **Lora** para títulos de página e números em destaque.
- Cartões com bordas suaves e pouca sombra. O verde identifica ações e vida da rede; âmbar e vermelho são reservados a atenção e erro.
- Conteúdo alinhado à esquerda, largura máxima de leitura, alvos de toque confortáveis e navegação previsível.
