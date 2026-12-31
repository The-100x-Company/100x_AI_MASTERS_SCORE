# Tu AI Score by The 100x Co

[English](README.md) · [Español](README.es.md) · **Português** · [Français](README.fr.md)

O Tu AI Score é um mod do Claude Code que mede o quanto cada pessoa usa bem o Claude e mostra isso como uma pontuação, um nível e um mapa de pontos fortes. A pontuação é calculada no computador da pessoa. O que vai para o ranking é criptografado ali primeiro. Os prompts nunca são enviados.

Funciona dentro do Claude Code (terminal e aba **Code** do app de desktop). Também lê o Cowork no computador e, se você pedir, a exportação do seu chat do claude.ai.

> Esta página descreve a 0.12. A 0.12 está **em revisão, não publicada**.

![Meu nível: pontuação, nível real versus nível do momento, DNA de talento e Spiderweb Charts](docs/img/ai-score-my-level.png)

![Ranking da equipe com filtro por nível e colunas de nível real, nível do momento, DNA e perfil](docs/img/ai-score-ranking.png)

![Visão 100x: organizações comparadas](docs/img/ai-score-100x-organizations.png)

## Aberto a qualquer pessoa (desde a 0.9.0)

Não é preciso chave nem código para começar. Instale o plugin e você tem a sua própria pontuação. Uma empresa ativa o ranking na hora: um Owner ou Admin o cria em `/masters`. Uma pessoa sozinha envia a cópia para a 100x e um envelope que só ela pode abrir. Detalhes: [guia de instalação](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md) (em inglês).

## Novidades da 0.12 (em revisão, não publicada)

- **Evolução:** gráficos de áreas empilhadas ao longo do tempo em cada gráfico de Meu nível, do ranking da empresa e da 100x. Precisa de dois dias de dados.
- **Áreas de negócio no tempo:** Ocupação e Expertise, um gráfico cada. Um clique em uma área mostra as subáreas.
- **Sino:** uma superfície 3D no tempo.
- **Ranking:** um ícone por coluna, 15 linhas no início.
- **Impacto:** resultados de negócio comparados com o próprio valor inicial. Publicar um exige uma mudança no servidor (`0016`) que aguarda aprovação.
- **Todo o Claude:** contam o Claude Code, o Cowork e a exportação do chat do claude.ai.
- **Faixa:** uma mensagem nova a cada 20 minutos.
- **Artefato privado:** sua página abre pela nuvem ou pelo celular.

As semanas anteriores de outras pessoas na Evolução exigem uma mudança no servidor (`0017`) que aguarda aprovação.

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
- **Empurrões** que o Sonnet escreve uma vez por dia sobre o trabalho de ontem. A faixa acima do prompt troca de mensagem a cada 20 minutos.
- **Todo o Claude.** O Claude Code conta ao vivo. O Cowork conta uma vez por dia. O chat e os projetos contam se você adicionar sua exportação. Adicionar uma fonte nunca baixa um número. Claude in Chrome e Office não contam.

## Comandos

| Comando | O que faz |
|---|---|
| `/masters` | Abre seu painel. |
| `/masters report` | Abre a página completa no navegador. |
| `/masters chat [caminho do ZIP]` | Adiciona seu chat do claude.ai a partir da sua exportação. `/masters chat remove` o retira. |
| `/masters artefacto no` | Para o artefato privado. `/masters artefacto` liga de novo. |
| `/masters-empresa [all\|organization\|anonymous] [nome]` | Owner ou Admin: cria o ranking ou copia a linha da equipe. Também `managed` e `domains`. |
| `/masters-llave [chave] [todo\|organizacion\|anonimo]` | Guarda a chave da empresa. Sem nada: de onde a chave é lida. |
| `/masters-datos [100x anonimo\|todo]` | Mostra o último envio. Uma pessoa sozinha escolhe o que a 100x vê. |
| `/masters-pausa [estado]` | Para ou retoma os envios. |
| `/masters-enlazar [código\|salir\|oculto\|visible]` | Une suas contas, até 2. |
| `/masters-visores [e-mails]` | Owner ou Admin: quem mais vê a organização inteira. |

## Privacidade e criptografia

- **Os prompts nunca são enviados.** Nem o texto, nem frases soltas. Um modelo do Claude, pela sua própria sessão, lê trechos para avaliá-los, como com qualquer mensagem que você envia ao Claude.
- **O Cowork é lido uma vez por dia** no seu computador.
- **O chat do Claude só é lido se você pedir.** `/masters chat` lê a exportação oficial do claude.ai que você baixa. Ela é lida no seu computador e a cópia descompactada é apagada. Seu ZIP fica.
- **Sua página é publicada como seu artefato privado.** Uma vez por dia seu computador a publica na sua conta do claude.ai. Só você pode abri-lo, até compartilhar. Ele não é criptografado com a chave da empresa.
  - Leva a sua própria visão: seus conselhos e os resultados de negócio que você publicou. Não leva as notas da radiografia.
  - Leva o ranking que você já vê, sem os dados só de admins e sem a aba 100x.
  - Desligue com `/masters artefacto no`. Um artefato que já existe fica até você apagá-lo no claude.ai.
  - Não verificado em uma conta real.
- **O que vai para o servidor é criptografado no seu computador** (XChaCha20-Poly1305). Uma empresa usa a chave da empresa. Uma pessoa sozinha usa uma chave pessoal. O servidor guarda texto cifrado.
- **A 100x recebe a própria cópia**, cifrada com a chave pública da 100x. Não dá para desligar a cópia. `/masters-pausa` para todos os envios.
  - `todo` (padrão): organização, seu nome (depois do aviso) e pontuações.
  - `organizacion`: organização e pontuações, sem nome.
  - `anonimo`: pontuações, sem organização e sem nome.
  - Pontuações quer dizer: um pseudônimo estável, pontuação, nível, métricas, categorias, nível real, DNA de talento, expertise por área, o histórico deles (pontuação, nível real, categorias), a pontuação combinada de contas vinculadas e a data.
  - Nunca leva e-mail, resumo, conselhos, consumo, ocupação nem frases.
  - Uma empresa: quem a cria escolhe por todos. Uma pessoa sozinha: `/masters-datos 100x anonimo` ou `/masters-datos 100x todo`.
- **O resumo e os conselhos não são enviados ao servidor.** Owners e admins recebem só o consumo de tokens do mod e o papel.
- **Os resultados de negócio** chegam à empresa só quando você os publica, cifrados com a chave da empresa.
- **Os e-mails nunca saem.** O banco identifica a pessoa com um HMAC calculado com a chave. Não dá para reverter sem essa chave. O domínio do e-mail fica em claro.
- **Em claro:** id e nome da empresa, o identificador HMAC da pessoa, ferramenta (`claude-code`), datas, versão do mod e id da chave.
- **Prova da chave no cadastro.** O banco guarda um verificador da chave da empresa, enviado quando a empresa é criada. Não é a chave e não abre nada. Só uma instalação que prova ter a chave recebe um token de acesso.
- **Uma chave por organização.** Um computador com contas de duas empresas cifra cada conta com a chave da própria organização.

O contrato: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (em espanhol).

## Instalação

Precisa do Claude Code 2.1.275 ou posterior (a versão que o `claude plugin validate` indica para este tipo de instalação).

**Antes de colar:** se a sua organização já entrega o mod por Managed settings, não cole a linha. Você teria o mod duas vezes.

**Uma pessoa.** Cole esta linha no Claude Code (terminal ou aba Code do app). Não precisa de `git`.

```text
Install Tu AI Score: run claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json (instead of "claude" use the executable in the CLAUDE_CODE_EXECPATH variable, if it is set) and then tell me to open a new session and type /masters.
```

Você pode ignorar o aviso «1 userConfig option not yet set».

**Sua empresa.** Um Owner ou Admin instala com a linha acima, digita `/masters` e escolhe o que a 100x vê. O mod cria a chave nesse computador e copia a linha da equipe. Cada pessoa cola essa linha e entra no ranking.

**Sem ninguém colar nada** (Team ou Enterprise). O Owner clica em "Copy the JSON for claude.ai" e o adiciona em **Organization settings > Claude Code > Managed settings**. Não apague as configurações que já estão lá.

- A linha da equipe leva a chave da empresa. Envie por um canal privado e guarde no seu gerenciador de senhas.
- A linha fica no histórico da conversa onde é colada. Apague essa conversa depois.
- Uma conta pessoal não entra sozinha no ranking da empresa: a pessoa clica em "Join with this account".
- Versão nova: o mod avisa e atualiza com um clique. Com Managed settings ela chega sozinha.

Versões anteriores foram testadas com Claude Code 2.1.332 e 2.1.358 no Windows. Não verificado: macOS, a instalação de uma linha a partir do ramo publicado, o artefato em uma conta real.

## Idiomas

Nesta versão o mod fala espanhol e inglês. Escolhe o idioma pela configuração de idioma do Claude e pelo do sistema, com espanhol como reserva. O painel, o portal, a faixa acima do prompt e os empurrões o seguem. Português e francês: em breve, sem data. Quem usa o sistema em outro idioma vê o mod em espanhol.

## Limites conhecidos

- Lê o Claude Code, o Cowork e a exportação do chat. Não consegue ler o claude.ai sozinho. Claude in Chrome e Office não contam.
- Os formatos do Cowork e da exportação do chat não são documentados. Não verificado com uma sessão real nem com uma exportação real.
- Celular e nuvem aparecem só por rastro local: dias com sessões conduzidas por Remote Control, e sessões cloud, rotinas e tarefas agendadas iniciadas ou gerenciadas a partir deste computador. Sem rastro, a métrica mostra «não medido» e fica fora da média.
- O domínio e o papel de owner ou admin são declarados pelo mod. O banco não consegue verificá-los junto à Anthropic. Quem se cadastra sem a chave da empresa recebe envelopes que não consegue abrir.
- Quem tem a chave da empresa lê tudo dessa empresa. Ela só circula por canal privado.
- As listas que a 100x carrega (indivíduos aceitos, admins, perfis vinculados) usam o SHA-256 simples de cada e-mail, então quem conhece um e-mail pode verificar se ele está nessas listas. A cada cadastro o servidor recebe esse hash simples só para consultá-lo e não o guarda.
- `claude --safe-mode` desliga todos os mods.

## Perguntas frequentes

**Meu chefe vê meus prompts?** Não. Os prompts nunca são enviados. Seu chefe vê o que qualquer pessoa vê no ranking da empresa: pontuação, níveis, DNA e perfil. Owners e admins também veem os gráficos da equipe e o detalhe de cada pessoa. Não recebem seu resumo nem seus conselhos.

**O que a 100x vê?** A própria cópia, no nível escolhido: `todo` (padrão, com seu nome), `organizacion` ou `anonimo`. Veja Privacidade.

**E se perdermos a chave?** Os dados já enviados ficam ilegíveis para sempre. Um Owner pode ler a chave de novo em Managed settings. Se ela não está mais em lugar nenhum, o admin cria uma chave nova (`k2`), ela é compartilhada como de costume e cada computador reenvia o histórico local. O histórico do servidor se perde. Exceção: se a 100x cadastrou sua empresa pela via do zip, a 100x criou a chave e guarda uma cópia. Detalhes no guia 0C, seção «Recovering the key».

**Funciona com várias contas ou organizações no mesmo computador?** Sim. Cada conta usa a chave da própria organização.

**O que faz vincular contas?** `/masters-enlazar` une até 2 contas de uma pessoa em uma pontuação combinada. Seus computadores a calculam. Sua empresa a vê, a menos que você digite `/masters-enlazar oculto`.

**Como desinstalar?**

- Instalado com a linha: `claude plugin uninstall x100-masters@ai-score`.
- Entregue por Managed settings: um Owner remove `x100-masters@ai-score` (ou `x100-masters@ism-mods` em configurações antigas) e `X100_SCORE_KEY`. Não dá para desligar pelo seu computador.
- Enviado como zip no claude.ai (`x100-masters@synced`): um Owner remove o plugin lá.
- Para remover a chave guardada, apague `~/.claude/x100-score-keys.json`. Para remover o artefato, apague-o no claude.ai.

## Development

Use o CLI que vem com o app de desktop (o `claude` do terminal deve ser 2.1.286 ou posterior):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publicar uma versão: aumente `version` em `plugins/<mod>/.claude-plugin/plugin.json`, faça commit em `main` e rode `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Ele verifica, envia `main`, move `release` e cria a tag `<mod>-v<version>`. Os computadores a recebem na próxima sessão ou com `/reload-plugins`. Sem versão nova ninguém atualiza. `release` é produção: proteja-a no GitHub.

O JSON de Managed settings não leva versão e nunca muda: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) é o genérico, e os da [100x](deploy/managed-settings.100x.json) e da [ISMO](deploy/managed-settings.ismo.json) ficam prontos para somar ao Managed settings depois de copiar a chave do Bitwarden. Some-os; não apague o que já está lá.

<sub>Outros mods deste repositório</sub>

| <sub>Mod</sub> | <sub>O que faz</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Mostra `ISMO` na faixa acima do prompt e entre as etiquetas de modo.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Respostas em quatro partes (passos, resultados, alertas, próximas ações) e o fio sem passos. `/solo-resultado` desliga por sessão.</sub> |
