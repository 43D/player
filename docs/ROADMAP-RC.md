# Anime Song Player · Roadmap da candidata à produção

Revisão de 18/12/2026 · Base [`1b1feea`](https://github.com/43D/player/commit/1b1feea) + alterações locais · [README](../README.md) · [Changelog](./changelog.md) · [Roadmap anterior](./ROADMAP.md)

Este plano reúne **67 itens** com numeração própria. As 92 tarefas da refatoração e os sete ajustes complementares permanecem no roadmap anterior. As cinco validações que ficaram abertas foram incorporadas aqui nos itens 17 a 21.

**Progresso** · Foram implementados os 44 itens das seções 1, 4 e 5 e o salvamento de mídia do item 61. Os testes das correções também cobrem o item 14. Restam 21 itens. Comece pela confirmação na CI, item 11. A publicação permanece manual.

| Itens | Área | Quantidade |
|---|---|---:|
| [1 a 10](#1-correções-prioritárias) | Reprodução, dados e playlists | 10 |
| [11 a 16](#2-testes-e-github-actions) | Testes e GitHub Actions | 6 |
| [17 a 21](#3-validações-em-ambiente-real) | Dispositivos e Discord | 5 |
| [22 a 29](#4-desempenho-e-manutenção) | Desempenho e manutenção | 8 |
| [30 a 55](#5-melhorias-funcionais-propostas) | Melhorias funcionais propostas | 26 |
| [56 a 63](#6-recursos-condicionados-a-serviços-externos-ou-permissões) | Serviços externos e permissões | 8 |
| [64 a 67](#7-publicação) | Publicação e acompanhamento | 4 |

## 1. Correções prioritárias

A retomada no Firefox falhou no [primeiro job](https://github.com/43D/player/actions/runs/50285844279/job/155103462638) e no [segundo job](https://github.com/43D/player/actions/runs/50293187110/job/155128243439). As execuções anteriores registraram o relógio parado após a nova tentativa. O [teste de reconexão](../tests/browser/player.spec.mjs) agora aguarda a mudança de conectividade, libera a interceptação antes de reconectar, identifica a resposta da segunda mídia, observa o evento `playing` e exige avanço do relógio. Passou também em seis repetições adicionais no Firefox do Ubuntu. A causa exata das duas falhas remotas não foi confirmada. A próxima execução do workflow permanece no item 11.

**Evidências locais**

- Ao perder a rede na segunda de três faixas, o player manteve a seleção. Com a rede ativa, uma falha isolada seguiu a preferência de pular ou parar. A retomada automática pôde ser cancelada.
- Duas abas compartilharam a sequência, o volume de 31% e o estado de mudo. O teste verificou os valores do elemento de áudio. Desfazer a limpeza preservou posição e estado, tocando ou em pausa.
- O player salva a posição a cada cinco segundos de avanço. Em uma medição no Edge, aos 8,009 s a posição salva era 5,203 s. Uma segunda página restaurou 5,203 s sem evento de saída da primeira. A diferença foi de 2,806 s.
- Cópias da mesma faixa no mesmo instante de reprodução são mescladas pelo maior tempo medido, inclusive se o outro registro tiver apenas uma estimativa. Reimportar a mesma cópia preservou os totais.
- A [API da AniSongDB](https://anisongdb.com/docs) aceita até 500 IDs de música por chamada a `ann_song_ids_request`. A consulta real com `annSongId` 25 retornou 25. Em teste controlado, os IDs 1 e 2 foram recuperados e o 99 ficou identificado na tela. Sair durante a consulta impediu a gravação da resposta abandonada.

- [x] **1 · Alta** — Isolar a falha de reconexão no Firefox do GitHub Actions. Conferir a volta da rede, as requisições de mídia e os eventos do player. Confirmar que o relógio avança após a nova tentativa.
- [x] **2 · Alta** — Impedir que a perda de internet esgote a fila. Ao tentar abrir a segunda de três músicas sem conexão, a nova tentativa deve continuar na segunda faixa. Preservar o avanço quando apenas uma mídia estiver indisponível.
- [x] **3 · Alta** — Sincronizar a [fila](../src/services/player.ts) entre abas. Testar inclusão, remoção, reordenação e limpeza sem que uma aba antiga sobrescreva a sequência mais recente.
- [x] **4 · Alta** — Sincronizar o volume efetivo entre abas. Conferir o controle visual, o volume do elemento de mídia e o estado de mudo na aba que está reproduzindo.
- [x] **5 · Alta** — Eliminar reproduções duplicadas no próprio [arquivo importado](../src/services/database/archive.ts). Importar duas linhas idênticas e confirmar uma única escuta no Recap, inclusive após repetir a importação.
- [x] **6 · Alta** — Definir como mesclar registros da mesma reprodução com tempos diferentes. Testar cópias antigas e recentes nas duas ordens, sem somar a mesma escuta duas vezes nem perder a medição mais completa.
- [x] **7 · Média** — Ao desfazer a limpeza da fila, restaurar a faixa, a posição e o estado anterior de reprodução ou pausa.
- [x] **8 · Média** — Reduzir a perda de progresso quando o navegador é encerrado inesperadamente. Medir a diferença entre a última posição ouvida e a restaurada sem depender do evento de saída da página.
- [x] **9 · Média** — Revisar a [recuperação de faixas](../src/components/playlist/playlist-edit/index.tsx) quando faltam todas as músicas locais de uma playlist. Verificar quais IDs a API aceita e explicar quais referências não puderam ser recuperadas.
- [x] **10 · Média** — Cancelar as chamadas pendentes de atualização de faixas ao sair da playlist. Evitar gravações e avisos de conclusão de uma consulta abandonada.

## 2. Testes e GitHub Actions

Em 18/12/2026 passaram os [39 testes de lógica](../tests/core.test.mjs), o lint, o build e 82 verificações de navegador em cada ambiente. Os [39 cenários do player](../tests/browser/player.spec.mjs) e os [dois de domínio](../tests/browser/domain.spec.mjs) rodaram no Edge e Firefox no Windows e no Chromium e Firefox no Ubuntu via WSL. Foram usados perfis descartáveis, APIs simuladas e áudio sintetizado. No último job remoto analisado, 17 de 18 verificações passaram. O aviso do Node.js é independente da falha no Firefox.

- [ ] **11 · Alta** — Obter uma execução completa do [workflow de verificação](../.github/workflows/checks.yml) com sucesso na candidata. Registrar o commit e o link da execução.
- [ ] **12 · Média** — Atualizar `actions/checkout` e `actions/setup-node` para versões compatíveis com o ambiente do runner e confirmar que o aviso de descontinuação do Node.js 20 desapareceu.
- [ ] **13 · Média** — Guardar traces, capturas de tela e relatórios do Playwright como artefatos das execuções com falha. Confirmar que podem ser baixados e abertos.
- [x] **14 · Média** — Adicionar testes de regressão para os itens 1 a 10, incluindo a faixa retomada, o estado entre abas, os conflitos de histórico e o cancelamento de requisições.
- [ ] **15 · Média** — Adicionar WebKit aos projetos do [Playwright](../playwright.config.mjs) e ao fluxo de CI. Manter o teste no Safari de um iPhone físico no item 18.
- [ ] **16 · Baixa** — Automatizar a comparação visual em diferentes resoluções e nos três idiomas. Cobrir pelo menos a página inicial, a barra de reprodução, a fila e os modais.

## 3. Validações em ambiente real

Anotar dispositivo, versão do sistema, navegador, commit testado e resultado. O teste anterior em segundo plano usou Chromium no Ubuntu com uma aba oculta.

- [ ] **17** — Testar em Android físico. Conferir reprodução, navegação por toque, arraste de faixas, rotação e retorno ao app.
- [ ] **18** — Testar em iPhone com Safari. Conferir reprodução, controles, orientação da tela, armazenamento local e retorno do segundo plano.
- [ ] **19** — Verificar com fones Bluetooth os comandos de reproduzir, pausar e mudar de faixa, incluindo desconexão e reconexão.
- [ ] **20** — Testar a reprodução com a tela bloqueada. Conferir os controles do sistema, a transição entre faixas e o tempo registrado no histórico.
- [ ] **21** — Abrir a atividade dentro do Discord real e validar as rotas de catálogo, metadados e mídia, além dos controles do player.

## 4. Desempenho e manutenção

Medição local no Edge com 200.009 reproduções sintéticas de cinco músicas. O tempo inclui abrir o Recap, escolher 2025 e esperar a primeira linha. O pico de memória é uma amostra do heap JavaScript a cada 100 ms, sem incluir a memória total do navegador.

| Cenário | Tempo observado | Pico observado |
|---|---:|---:|
| Antes desta revisão | 7,304 s | 42,1 MiB |
| Primeira abertura com geração dos resumos diários | 7,264 s | 17,5 MiB |
| Reabertura com resumos prontos | 0,207 s | Sem medição de pico |

- A primeira geração percorre blocos de 5.000 registros. Os [resumos diários](../src/services/database/history.ts) incluem tempo medido e estimativas separadas. O histórico original permanece em UTC. Uma mudança de fuso ou importação completa pode exigir novo cálculo.
- Com Home e Recap abertos em abas separadas, o teste registrou zero chamadas de `getAll` ou `openCursor` no histórico individual durante o avanço da reprodução. Foram conferidos os totais após inclusão, progresso, importação repetida, exclusão e limpeza.
- O esquema v2 preservou os dados de uma cópia de teste do esquema v1, inclusive `songsData`, e retirou índices secundários sem consultas em músicas, playlists, fila e miniaturas. A limpeza manual verifica os vínculos novamente na transação. O painel estima os tamanhos por categoria, sem contar índices.
- A busca de referências ao antigo `buildPath.cjs` encontrou apenas material histórico e este roteiro. O build usa a raiz do domínio e o script obsoleto foi removido.

- [x] **22 · Média** — Otimizar o Recap para históricos grandes. Comparar tempo e memória com a medição anterior de aproximadamente 6,9 segundos para 200.009 reproduções no Edge.
- [x] **23 · Média** — Evitar que atualizações de progresso provoquem releituras completas do [histórico](../src/services/useRecap.ts). Medir as consultas com a Home e o Recap abertos durante a reprodução.
- [x] **24 · Média** — Atualizar as estatísticas do Recap de forma incremental. Comparar os totais com um recálculo completo após escutas, importações e limpeza do histórico.
- [x] **25 · Média** — Permitir remover músicas locais sem vínculo com playlists, favoritos, fila ou histórico. Mostrar o que será removido antes da confirmação.
- [x] **26 · Baixa** — Exibir o consumo de armazenamento por categoria, identificando valores estimados.
- [x] **27 · Baixa** — Avaliar os índices e estruturas sem uso do IndexedDB para uma futura versão do esquema. Validar a migração sobre uma cópia do banco antes de remover estruturas.
- [x] **28 · Baixa** — Conferir se há consumidores de arquivos auxiliares antigos, como `buildPath.cjs`, e remover os que estiverem obsoletos.
- [x] **29 · Baixa** — Manter a documentação alinhada ao resultado das correções e das próximas execuções da CI. Atualizar as limitações conhecidas quando houver evidência de resolução.

## 5. Melhorias funcionais propostas

**Como revisar** · As opções de reprodução ficam nas configurações e no menu de três pontos do player. Favoritas e Mídias offline têm acesso direto na navegação. A ordem manual fica em Playlists. É possível fixar, categorizar e gerar capas na edição da playlist. A capa gerada usa até quatro imagens disponíveis e aparece na prévia antes de salvar.

No Recap, a comparação sugere o período anterior do calendário ou o mesmo número de dias para um intervalo personalizado. O ranking compara posições por número de reproduções. Os gêneros dependem dos metadados disponíveis das páginas de anime consultadas. O CSV segue a ordenação da tela. Em Descobertas, a personalização opcional usa afinidade por artista, compositor e anime no navegador.

### Player e fila

- [x] **30** — Permitir escolher o comportamento ao encontrar uma música indisponível.
- [x] **31** — Oferecer retomada automática quando a conexão voltar, respeitando uma pausa intencional do usuário.
- [x] **32** — Exibir a contagem regressiva do temporizador de desligamento.
- [x] **33** — Permitir encerrar a reprodução ao terminar a faixa atual ou a fila.
- [x] **34** — Pesquisar músicas dentro da fila sem alterar a sequência.
- [x] **35** — Mostrar o histórico de músicas reproduzidas na sessão atual.
- [x] **36** — Selecionar e remover várias músicas da fila de uma vez.

### Playlists e biblioteca

- [x] **37** — Criar uma página dedicada às músicas favoritas.
- [x] **38** — Permitir fixar playlists no início da Home.
- [x] **39** — Organizar playlists em pastas ou categorias.
- [x] **40** — Permitir definir e salvar a ordem manual das próprias playlists.
- [x] **41** — Gerar capas de playlist com imagens dos animes das faixas, quando o uso das imagens for permitido.
- [x] **42** — Exibir um relatório de músicas indisponíveis ou sem mídia válida.
- [x] **43** — Mostrar uma prévia do conteúdo e dos conflitos de um backup antes da importação.

### Recap

- [x] **44** — Permitir excluir reproduções individuais do histórico.
- [x] **45** — Permitir pausar temporariamente o registro de escutas.
- [x] **46** — Comparar automaticamente o resumo atual com o período anterior.
- [x] **47** — Exibir a evolução das posições das músicas nos rankings.
- [x] **48** — Exibir estatísticas de gêneros e tipos de música conforme os metadados disponíveis.
- [x] **49** — Exportar estatísticas em CSV.
- [x] **50** — Criar uma retrospectiva visual anual com os destaques do usuário.

### Busca e Descobertas

Ao ativar **Com base no que ouvi**, a Home classifica as músicas da biblioteca local e seleciona até 50 para o contador, os filtros e **Mostrar mais**. Ao abrir a página, a Home pede à AniSongDB apenas a quantidade que falta para completar a seleção. A conta considera a opção de ocultar faixas já ouvidas. **Atualizar** pede um novo lote de 50. Os testes cobrem uma biblioteca com 2.239 músicas e outra com 48, das quais uma já foi ouvida.

- [x] **51** — Recomendar músicas com base no histórico local.
- [x] **52** — Permitir ocultar músicas já ouvidas nas recomendações.
- [x] **53** — Filtrar as recomendações por temporada, formato do anime e tipo de música.
- [x] **54** — Salvar pesquisas favoritas.
- [x] **55** — Compartilhar a pesquisa com os filtros selecionados na URL.

## 6. Recursos condicionados a serviços externos ou permissões

Avaliar cada proposta separadamente, preservando o funcionamento do site estático.

- [ ] **56** — Sincronizar dados entre dispositivos. Depende de identidade e armazenamento compartilhado.
- [ ] **57** — Oferecer playlists públicas atualizáveis por link. Depende de armazenamento e controle de edição.
- [ ] **58** — Criar um ranking global de músicas. Depende de um serviço que receba e consolide as escutas.
- [ ] **59** — Fazer backup automático na nuvem. Depende da integração com um provedor e da autorização do usuário.
- [ ] **60** — Avaliar um proxy próprio para APIs com restrições de CORS. O proxy do Vite atende apenas ao desenvolvimento.
- [x] **61** — Permitir reprodução offline de músicas. Verificar permissões de uso, acesso aos arquivos e espaço disponível.
  - O botão de download salva o áudio da faixa independentemente da opção **Configurações → Mídias offline → Baixar áudio automaticamente ao reproduzir músicas ou vídeos**, que começa desligada. Mesmo durante um vídeo, os dois modos usam apenas o arquivo de áudio separado. Ative apenas para conteúdo com permissão de armazenamento. O acesso técnico por CORS é independente da autorização de uso. Consulte os [termos do serviço de mídia](https://animemusicquiz.com/legal/tos).
  - Um áudio consultado respondeu HTTP 200, tipo `audio/mpeg` e CORS aberto. Outros arquivos podem ter regras diferentes. O teste ativou a opção durante a reprodução, salvou um áudio sintético, recarregou o site sem rede e verificou o avanço do relógio pela cópia local. Os testes de download manual e automático verificaram que o modo de vídeo solicita o áudio separado e que uma resposta com tipo de vídeo é recusada. Em ensaio separado no Edge, respostas com `no-store` e HTTP 206 ficaram de fora. Limpar as mídias preservou a fila.
  - O limite configurável de 500 MiB vale apenas para downloads automáticos. O player libera espaço começando pelos mais antigos e protege os manuais e as cópias da versão anterior. Toque na nuvem para proteger uma faixa sem baixá-la novamente. A limpeza em **Dados e backups** permite apagar só os automáticos ou todos os downloads.
  - **Mídias offline** e **Configurações** mostram o saldo do limite automático e a estimativa de espaço livre para o site quando o navegador fornece a cota. Os testes cobrem a atualização do banco, a redução do limite, a proteção dos manuais, a estimativa indisponível e a recuperação após uma gravação recusada. [Instruções e limitações](../README.md#ouvir-sem-conexão).
- [ ] **62** — Gerar prévias dinâmicas de links no Discord e em redes sociais. Verificar como esses serviços obtêm os metadados de cada página.
- [ ] **63** — Traduzir sinopses automaticamente. Depende de um catálogo multilíngue ou serviço de tradução.

## 7. Publicação

- [ ] **64** — Validar o commit escolhido para produção. Conferir testes, lint, build, reprodução, backups, atualizações do PWA e pendências conhecidas. Registrar a decisão de lançamento.
- [ ] **65** — Executar o [deploy manual](./main-devs.md#publicação-manual) no GitHub Pages quando autorizado. Registrar o commit publicado.
- [ ] **66** — Conferir o [site publicado](https://player.43d.dev.br/) na origem real. Testar links diretos, redirecionamento do endereço antigo, catálogo, ANN, Jikan, reprodução e persistência da biblioteca no domínio novo.
- [ ] **67** — Testar o redirecionamento de uma instalação antiga e a restauração por backup no novo domínio. Verificar a instalação do PWA na raiz, a reabertura offline e a preservação dos dados em atualizações na mesma origem.
