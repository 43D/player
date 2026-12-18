# Anime Song Player · Roadmap da candidata à produção

Revisão de 18/12/2026 · Base [`3e610a3`](https://github.com/43D/player/commit/3e610a3) · [README](../README.md) · [Changelog](./changelog.md) · [Roadmap anterior](./ROADMAP.md)

Este plano reúne **67 itens** com numeração própria. As 92 tarefas da refatoração e os sete ajustes complementares permanecem no roadmap anterior. As cinco validações que ficaram abertas foram incorporadas aqui nos itens 17 a 21.

**Ordem sugerida** · Comece pelos itens 1 a 14. Registre as evidências de cada correção antes de marcar a caixa. Os itens 30 a 55 são propostas para versões futuras. Os itens 56 a 63 dependem de uma avaliação de viabilidade. A publicação permanece manual.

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

A retomada no Firefox falhou no [primeiro job](https://github.com/43D/player/actions/runs/50285844279/job/155103462638) e no [segundo job](https://github.com/43D/player/actions/runs/50293187110/job/155128243439). Após clicar em Play, o [teste de reconexão](../tests/browser/player.spec.mjs#L137-L152) esperou cinco segundos e o áudio permaneceu em zero. O mesmo cenário passou em oito repetições locais no Firefox do Ubuntu. A causa continua em investigação.

Os comportamentos dos itens 2 a 7 foram reproduzidos localmente. Os itens 8 a 10 precisam de verificações adicionais.

- [ ] **1 · Alta** — Isolar a falha de reconexão no Firefox do GitHub Actions. Conferir a volta da rede, as requisições de mídia e os eventos do player. Confirmar que o relógio avança após a nova tentativa.
- [ ] **2 · Alta** — Impedir que a perda de internet esgote a fila. Ao tentar abrir a segunda de três músicas sem conexão, a nova tentativa deve continuar na segunda faixa. Preservar o avanço quando apenas uma mídia estiver indisponível.
- [ ] **3 · Alta** — Sincronizar a [fila](../src/services/player.ts) entre abas. Testar inclusão, remoção, reordenação e limpeza sem que uma aba antiga sobrescreva a sequência mais recente.
- [ ] **4 · Alta** — Sincronizar o volume efetivo entre abas. Conferir o controle visual, o volume do elemento de mídia e o estado de mudo na aba que está reproduzindo.
- [ ] **5 · Alta** — Eliminar reproduções duplicadas no próprio [arquivo importado](../src/services/database/archive.ts). Importar duas linhas idênticas e confirmar uma única escuta no Recap, inclusive após repetir a importação.
- [ ] **6 · Alta** — Definir como mesclar registros da mesma reprodução com tempos diferentes. Testar cópias antigas e recentes nas duas ordens, sem somar a mesma escuta duas vezes nem perder a medição mais completa.
- [ ] **7 · Média** — Ao desfazer a limpeza da fila, restaurar a faixa, a posição e o estado anterior de reprodução ou pausa.
- [ ] **8 · Média** — Reduzir a perda de progresso quando o navegador é encerrado inesperadamente. Medir a diferença entre a última posição ouvida e a restaurada sem depender do evento de saída da página.
- [ ] **9 · Média** — Revisar a [recuperação de faixas](../src/components/playlist/playlist-edit/index.tsx) quando faltam todas as músicas locais de uma playlist. Verificar quais IDs a API aceita e explicar quais referências não puderam ser recuperadas.
- [ ] **10 · Média** — Cancelar as chamadas pendentes de atualização de faixas ao sair da playlist. Evitar gravações e avisos de conclusão de uma consulta abandonada.

## 2. Testes e GitHub Actions

Na revisão local, os 32 testes de lógica, o lint, o build e os 18 testes de interface passaram no Windows e no Ubuntu. No segundo job do GitHub, 17 dos 18 testes de interface passaram. O aviso sobre a versão do Node.js usada pelas Actions é independente da falha do Firefox.

- [ ] **11 · Alta** — Obter uma execução completa do [workflow de verificação](../.github/workflows/checks.yml) com sucesso na candidata. Registrar o commit e o link da execução.
- [ ] **12 · Média** — Atualizar `actions/checkout` e `actions/setup-node` para versões compatíveis com o ambiente do runner e confirmar que o aviso de descontinuação do Node.js 20 desapareceu.
- [ ] **13 · Média** — Guardar traces, capturas de tela e relatórios do Playwright como artefatos das execuções com falha. Confirmar que podem ser baixados e abertos.
- [ ] **14 · Média** — Adicionar testes de regressão para os itens 1 a 10, incluindo a faixa retomada, o estado entre abas, os conflitos de histórico e o cancelamento de requisições.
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

- [ ] **22 · Média** — Otimizar o Recap para históricos grandes. Comparar tempo e memória com a medição anterior de aproximadamente 6,9 segundos para 200.009 reproduções no Edge.
- [ ] **23 · Média** — Evitar que atualizações de progresso provoquem releituras completas do [histórico](../src/services/useRecap.ts). Medir as consultas com a Home e o Recap abertos durante a reprodução.
- [ ] **24 · Média** — Atualizar as estatísticas do Recap de forma incremental. Comparar os totais com um recálculo completo após escutas, importações e limpeza do histórico.
- [ ] **25 · Média** — Permitir remover músicas locais sem vínculo com playlists, favoritos, fila ou histórico. Mostrar o que será removido antes da confirmação.
- [ ] **26 · Baixa** — Exibir o consumo de armazenamento por categoria, identificando valores estimados.
- [ ] **27 · Baixa** — Avaliar os índices e estruturas sem uso do IndexedDB para uma futura versão do esquema. Validar a migração sobre uma cópia do banco antes de remover estruturas.
- [ ] **28 · Baixa** — Conferir se há consumidores de arquivos auxiliares antigos, como [buildPath.cjs](../buildPath.cjs), e remover os que estiverem obsoletos.
- [ ] **29 · Baixa** — Manter a documentação alinhada ao resultado das correções e das próximas execuções da CI. Atualizar as limitações conhecidas quando houver evidência de resolução.

## 5. Melhorias funcionais propostas

### Player e fila

- [ ] **30** — Permitir escolher o comportamento ao encontrar uma música indisponível.
- [ ] **31** — Oferecer retomada automática quando a conexão voltar, respeitando uma pausa intencional do usuário.
- [ ] **32** — Exibir a contagem regressiva do temporizador de desligamento.
- [ ] **33** — Permitir encerrar a reprodução ao terminar a faixa atual ou a fila.
- [ ] **34** — Pesquisar músicas dentro da fila sem alterar a sequência.
- [ ] **35** — Mostrar o histórico de músicas reproduzidas na sessão atual.
- [ ] **36** — Selecionar e remover várias músicas da fila de uma vez.

### Playlists e biblioteca

- [ ] **37** — Criar uma página dedicada às músicas favoritas.
- [ ] **38** — Permitir fixar playlists no início da Home.
- [ ] **39** — Organizar playlists em pastas ou categorias.
- [ ] **40** — Permitir definir e salvar a ordem manual das próprias playlists.
- [ ] **41** — Gerar capas de playlist com imagens dos animes das faixas, quando o uso das imagens for permitido.
- [ ] **42** — Exibir um relatório de músicas indisponíveis ou sem mídia válida.
- [ ] **43** — Mostrar uma prévia do conteúdo e dos conflitos de um backup antes da importação.

### Recap

- [ ] **44** — Permitir excluir reproduções individuais do histórico.
- [ ] **45** — Permitir pausar temporariamente o registro de escutas.
- [ ] **46** — Comparar automaticamente o resumo atual com o período anterior.
- [ ] **47** — Exibir a evolução das posições das músicas nos rankings.
- [ ] **48** — Exibir estatísticas de gêneros e tipos de música conforme os metadados disponíveis.
- [ ] **49** — Exportar estatísticas em CSV.
- [ ] **50** — Criar uma retrospectiva visual anual com os destaques do usuário.

### Busca e Descobertas

- [ ] **51** — Recomendar músicas com base no histórico local.
- [ ] **52** — Permitir ocultar músicas já ouvidas nas recomendações.
- [ ] **53** — Filtrar as recomendações por temporada, formato do anime e tipo de música.
- [ ] **54** — Salvar pesquisas favoritas.
- [ ] **55** — Compartilhar a pesquisa com os filtros selecionados na URL.

## 6. Recursos condicionados a serviços externos ou permissões

Avaliar cada proposta separadamente, preservando o funcionamento do site estático.

- [ ] **56** — Sincronizar dados entre dispositivos. Depende de identidade e armazenamento compartilhado.
- [ ] **57** — Oferecer playlists públicas atualizáveis por link. Depende de armazenamento e controle de edição.
- [ ] **58** — Criar um ranking global de músicas. Depende de um serviço que receba e consolide as escutas.
- [ ] **59** — Fazer backup automático na nuvem. Depende da integração com um provedor e da autorização do usuário.
- [ ] **60** — Avaliar um proxy próprio para APIs com restrições de CORS. O proxy do Vite atende apenas ao desenvolvimento.
- [ ] **61** — Permitir reprodução offline de músicas. Verificar permissões de uso, acesso aos arquivos e espaço disponível.
- [ ] **62** — Gerar prévias dinâmicas de links no Discord e em redes sociais. Verificar como esses serviços obtêm os metadados de cada página.
- [ ] **63** — Traduzir sinopses automaticamente. Depende de um catálogo multilíngue ou serviço de tradução.

## 7. Publicação

- [ ] **64** — Validar o commit escolhido para produção. Conferir testes, lint, build, reprodução, backups, atualizações do PWA e pendências conhecidas. Registrar a decisão de lançamento.
- [ ] **65** — Executar o [deploy manual](./main-devs.md#publicação-manual) no GitHub Pages quando autorizado. Registrar o commit publicado.
- [ ] **66** — Conferir o [site publicado](https://player.43d.dev.br/) na origem real. Testar links diretos, redirecionamento do endereço antigo, catálogo, ANN, Jikan, reprodução e persistência da biblioteca no domínio novo.
- [ ] **67** — Testar o redirecionamento de uma instalação antiga e a restauração por backup no novo domínio. Verificar a instalação do PWA na raiz, a reabertura offline e a preservação dos dados em atualizações na mesma origem.
