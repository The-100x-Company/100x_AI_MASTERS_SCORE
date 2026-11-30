# AI Score by The 100x Company

[English](README.md) · [Español](README.es.md) · **Português** · [Français](README.fr.md)

O AI Score é um mod do Claude Code que mede o quanto cada pessoa usa bem o Claude e mostra isso como uma pontuação, um nível e um mapa de pontos fortes. Tudo é calculado no computador da pessoa e enviado criptografado com uma chave que pertence à empresa dela; os prompts nunca saem.

Funciona dentro do Claude Code (terminal e aba **Code** do app de desktop). Não mexe na aba Chat, no Cowork nem no claude.ai.

![Meu nível: pontuação, nível real versus nível do momento, DNA de talento e Spiderweb Charts](docs/img/ai-score-my-level.png)

![Ranking da equipe com filtro por nível e colunas de nível real, nível do momento, DNA e perfil](docs/img/ai-score-ranking.png)

![Visão 100x: organizações comparadas com dados anônimos](docs/img/ai-score-100x-organizations.png)

## O que mede

- **41 métricas em 4 categorias**, cada uma avaliada numa escala de senioridade de «sem evidência» a «referência» e convertida em uma pontuação de 0 a 100. Pesos: uso da ferramenta 30 %, estruturação e elaboração 30 %, sistematização e recursividade 20 %, valor de negócio 20 %.
  - *Ferramenta:* quanto e com que profundidade você usa o Claude (frequência, jornada, profundidade, variedade, skills, conectores, desktop, celular, artefatos, nuvem).
  - *Estrutura:* como você formula e conduz o trabalho (objetivo, contexto, critérios de pronto, exceções, perguntas, verificação).
  - *Sistema:* se você transforma o que faz em sistema (memória, SOPs, comandos, loops, automações, agentes).
  - *Valor:* se você trabalha no que move o negócio (KPIs, metas, linha de base, retorno, prioridade, fechamento).
- **Quem avalia o quê.** O código conta o que dá para contar (20 métricas). O Haiku lê cada janela de 10 prompts e o Sonnet faz uma avaliação completa uma vez por dia e escreve as recomendações (as outras 21 métricas). Os dois rodam pela própria sessão do Claude da pessoa.
- **Dez níveis com nome** para a pontuação de 0 a 100.
- **Nível real versus nível do momento.** O *nível real* é o mais alto que você alcançou em pelo menos 10 dias dos últimos 60, com 3 deles dentro de 15 dias seguidos; ele fica por 180 dias, então umas férias não o rebaixam. O *nível do momento* acompanha sua atividade recente.
- **Áreas de negócio.** 8 áreas com 44 subáreas (growth e marketing, vendas e receita, produto e design, engenharia e dados, operações, talentos, finanças e jurídico, P&D). Cada subárea recebe duas leituras com todo o seu histórico: *Ocupação* (se você faz esse tipo de trabalho) e *Expertise* (se você pensa como alguém dessa área). Mostram se você é especialista ou generalista.
- **DNA de talento.** 11 arquétipos (10 mais Learner); seu DNA é o par que melhor descreve você, com um parceiro ideal e um mestre ideal da sua equipe.
- **Empurrões diários** escritos pelo Sonnet sobre o trabalho de ontem, voltados para os hábitos que mais movem a pontuação.

## Privacidade e criptografia

- **Os prompts nunca saem do computador.** Nem o texto, nem frases soltas. Um modelo do Claude, pela sua própria sessão, lê trechos para avaliá-los, como com qualquer mensagem que você envia ao Claude. Ninguém mais os recebe.
- **Tudo o que é enviado é criptografado no computador** com a chave da sua empresa (XChaCha20-Poly1305). O servidor guarda só texto cifrado. Quem tem acesso ao banco, a 100x inclusive, não consegue ler nomes, pontuações nem textos. Só abre quem tem a chave da empresa.
- **Os e-mails nunca saem.** O banco identifica a pessoa com um HMAC calculado com a chave da empresa: não dá para reverter nem recalcular a partir de um e-mail sem essa chave. O domínio fica em claro.
- **O que fica em claro:** id da empresa, o identificador HMAC da pessoa, ferramenta (`claude-code`), datas, versão do mod e id da chave.
- **Prova da chave no cadastro.** O banco só entrega um token de acesso a uma instalação que prova ter a chave da empresa (uma prova calculada com a chave; a chave nunca é enviada). A 100x carrega um verificador da chave de cada empresa (não é a chave e não abre nada). Enquanto o verificador de uma empresa não estiver carregado, ninguém dessa empresa consegue se cadastrar.
- **Uma chave por organização.** Um computador com contas de duas empresas cifra cada conta com a chave da própria organização, nunca com a da outra.
- **Cópia anônima para a 100x, sempre ativa e declarada na instalação.** Vai cifrada com a chave pública da 100x, então só a 100x a abre. Contém: nome da organização, um pseudônimo estável por pessoa, pontuação, nível, nível real, DNA de talento, expertise por área e a data. Não contém nome, e-mail, resumo, recomendações nem consumo. Serve para comparar organizações, não pessoas. Não dá para desligar.
- **O resumo, as recomendações e o consumo de tokens do próprio mod** viajam em um envelope separado que o servidor entrega apenas a quem declara papel de owner ou admin.

O contrato completo: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (em espanhol).

## Instalação

Um único prompt, o mesmo para todos. Cole no Claude Code; o agente lê a conta e pergunta o que precisa.

```text
Install the mod "AI Score by The 100x Co". Follow the instructions at:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md
```

**Organização** (um Owner da organização do Claude, uma vez). Cole o prompt no Claude e responda algumas perguntas (domínios da empresa, pessoas fora desses domínios que devem entrar). O agente cria a chave da empresa nesse computador e deixa um JSON pronto. O admin guarda a chave no gerenciador de senhas, cola o JSON no claude.ai em **Organization settings > Claude Code > Managed settings** e envia à 100x uma mensagem de cadastro com o verificador da chave (não é a chave) e sem e-mails. Depois disso, cada pessoa da empresa recebe o mod sozinha.

**Indivíduo** (conta pessoal, membro sem papel de owner). Uma linha: cole o mesmo prompt. O agente instala o plugin e você cola, você mesmo, a linha `/masters-llave …` que seu admin deu, numa sessão nova, e depois digita `/clear`. O agente nunca pede a chave no chat nem a grava em arquivo.

Requisitos: Claude Code 2.1.286 ou posterior e `git` (o agente instala se faltar).

Guias (em inglês): [docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md) (o que cada pessoa faz, rotação e recuperação da chave) e [docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md) (os passos do agente).

## Idiomas

Nesta versão o mod fala espanhol e inglês. Escolhe o idioma pela configuração de idioma do Claude e pelo do sistema, com espanhol como reserva. O painel, o portal, a faixa acima do prompt e os empurrões o seguem. Português e francês: em breve, sem data. Quem usa o sistema em outro idioma vê o mod em espanhol.

## Limites conhecidos

- Mede apenas o Claude Code: terminal e aba Code do app de desktop.
- Celular e nuvem aparecem só por rastro local: dias com sessões conduzidas por Remote Control, e sessões cloud, rotinas e tarefas agendadas iniciadas ou gerenciadas a partir deste computador. O que acontece inteiramente fora do computador não aparece. Sem rastro, a métrica mostra «não medido» e fica fora da média.
- O domínio e o papel de owner ou admin são declarados pelo mod; o banco não consegue verificá-los junto à Anthropic. Quem se cadastra sem a chave da empresa recebe envelopes que não consegue abrir.
- Quem tem a chave da empresa lê tudo dessa empresa. Ela só deve circular por canal privado.
- As listas que a 100x carrega (indivíduos aceitos, admins, perfis vinculados) usam o SHA-256 simples de cada e-mail, então quem conhece um e-mail pode verificar se ele está nessas listas. A cada cadastro o servidor recebe esse hash simples só para consultá-lo e não o guarda. Em todo o resto a pessoa é o identificador HMAC.
- `claude --safe-mode` desliga todos os mods.

## Perguntas frequentes

**Meu chefe vê meus prompts?** Não. Os prompts nunca saem do seu computador. Seu chefe vê o que qualquer pessoa vê no ranking da empresa: pontuação, níveis, DNA e perfil. Owners e admins também veem os gráficos da equipe e o detalhe de cada pessoa (com resumo e recomendações).

**E se perdermos a chave?** Os dados já enviados ficam ilegíveis para sempre, para a empresa e para a 100x: não há cópia nem recuperação na 100x. Um Owner pode ler a chave de novo em Managed settings. Se ela não está mais em lugar nenhum, o admin cria uma chave nova (`k2`), ela é distribuída como de costume e cada computador reenvia seu histórico local. O histórico que estava no servidor se perde. Detalhes no guia 0C, seção «Recuperar a chave».

**A 100x vê a minha empresa?** A 100x vê a cópia anônima: nome da organização, um pseudônimo por pessoa, pontuações e níveis. Não consegue ler nomes, e-mails, resumos, recomendações nem consumo, e não sabe quem está por trás de um pseudônimo.

**Funciona com várias contas ou organizações no mesmo computador?** Sim. Cada conta usa a chave da própria organização; elas nunca se misturam. Se uma pessoa tem contas em várias empresas, a 100x pode vinculá-las em um perfil combinado (veja abaixo). O ranking de cada empresa então mostra o resultado combinado com um ícone pequeno.

**O que implica vincular contas?** Somam-se os contadores de uso dessas contas e fica o melhor nível de texto. Das pessoas vinculadas, a 100x também vê os contadores de atividade, nunca prompts.

**Como desinstalar?** Indivíduo: `claude plugin uninstall x100-masters@ism-mods`, e apague `~/.claude/x100-score-keys.json` se quiser remover a chave guardada. Organização: um Owner remove a entrada `x100-masters@ism-mods` (e `X100_SCORE_KEY`) de Managed settings; um plugin ativado por Managed settings não pode ser desativado pelo computador.

## Development

Use o CLI que vem com o app de desktop (o `claude` do terminal deve ser 2.1.286 ou posterior):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publicar uma versão: aumente `version` em `plugins/<mod>/.claude-plugin/plugin.json`, faça commit em `main` e rode `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Ele verifica, envia `main`, move `release` e cria a tag `<mod>-v<version>`. Os computadores a recebem na próxima sessão ou com `/reload-plugins`. Sem versão nova ninguém atualiza. `release` é produção: proteja-a no GitHub.

O JSON de Managed settings não leva versão e nunca muda: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) é o genérico, e os da [100x](deploy/managed-settings.100x.json) e da [ISMO](deploy/managed-settings.ismo.json) ficam prontos para colar depois de copiar a chave do Bitwarden.

<sub>Outros mods deste repositório</sub>

| <sub>Mod</sub> | <sub>O que faz</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Mostra `ISMO` na faixa acima do prompt e entre as etiquetas de modo.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Respostas em quatro partes (passos, resultados, alertas, próximas ações) e o fio sem passos. `/solo-resultado` desliga por sessão.</sub> |
