# Anime Song Player · Plano de trabalho

Base da revisão de 17/12/2026 · `devs` em `ab4ffc6` · [Comparação com a main](./main-devs.md) · [Histórico de mudanças](./changelog.md)

Este plano reúne **92 itens**, entre correções, avaliações e melhorias opcionais. Os números identificam os itens da revisão original. Os itens **9, 10, 11, 23 e 53** ficaram fora do escopo e a numeração foi preservada.

**Revisão de 18/12/2026** · 92 de 92 tarefas numeradas concluídas e 11 de 16 [validações](#validações) executadas. Restam cinco verificações em dispositivos físicos ou no Discord.

## Ajustes complementares de 18/12/2026

- [x] Manter 24 px entre as seções da Home em qualquer ordem, inclusive com playlists acima de Descobertas.
- [x] Preservar os controles circulares, alinhar os ícones das ações da faixa e manter o volume em uma linha.
- [x] Identificar as dez músicas mais ouvidas como um resumo pessoal do ano nos três idiomas.
- [x] Diferenciar o título da música e os créditos do artista na barra de reprodução.
- [x] Tornar a exibição do anime configurável e ocultá-lo por padrão em telas pequenas.
- [x] Restaurar o deploy manual do GitHub Pages. Nenhuma publicação foi executada.
- [x] Reunir a documentação em `docs/` e atualizar o índice no README.

## Ordem de execução

Comece pelas dez etapas abaixo. Marque cada item na lista detalhada depois de verificar o resultado. Em seguida, percorra os itens ainda abertos em ordem numérica. Se uma tarefa depender de uma API ou de um dispositivo indisponível, registre o impedimento e avance para a próxima tarefa independente.

| Etapa | Objetivo | Itens da lista |
|---|---|---|
| 1 | Garantir que o site consiga restaurar os backups que gera | [1](#dados-e-confiabilidade) |
| 2 | Avaliar a migração das músicas, playlists e fila antigas | [2, 3](#dados-e-confiabilidade) |
| 3 | Exportar e restaurar os dados do aplicativo | [28, 29, 30](#playlists-e-backups) |
| 4 | Reordenar as faixas da fila e das playlists | [14, 15](#player-e-fila) e [27](#playlists-e-backups) |
| 5 | Reproduzir e criar playlists a partir de grupos de músicas | [63, 64, 65](#busca-animes-artistas-e-temporadas) |
| 6 | Evitar consultas repetidas e cancelar buscas obsoletas | [6](#dados-e-confiabilidade) e [72](#busca-animes-artistas-e-temporadas) |
| 7 | Ampliar a busca e os filtros | [56, 57, 58](#busca-animes-artistas-e-temporadas) |
| 8 | Consultar um ano inteiro na página Season | [8](#compatibilidade-com-a-main) |
| 9 | Medir o tempo efetivamente ouvido | [42](#recap-e-histórico) |
| 10 | Exibir galeria e estatísticas do anime | [66, 67](#busca-animes-artistas-e-temporadas) |

## Dados e confiabilidade

- [x] **1 · Alta** — Alinhar as validações de [exportação](../src/services/database/playlists.ts) e [importação](../src/services/database/backup.ts). No Edge, uma faixa sem áudio, MQ ou HQ gerou um backup que o próprio site recusou. Testar a ida e a volta de uma playlist válida e avisar sobre faixas incompatíveis antes de exportar.
- [x] **2 · Alta** — Avaliar a migração de músicas e playlists do `SuperPlayer` v10 para o [ASP v1](../src/services/database/DexieDB.tsx). Testar com uma cópia do banco antigo, conferir `annSongId`, ordem e conflitos com dados atuais. Implementar a migração se for viável.
- [x] **3 · Alta** — Se as músicas antigas puderem ser recuperadas, converter a fila do `localStorage` para o IndexedDB e conferir a sequência e a faixa selecionada.
- [x] **4 · Alta** — Validar o acesso à Anime News Network na origem de produção e tratar bloqueios de CORS. O [proxy do Vite](../vite.config.ts) atende ao desenvolvimento. O build estático acessa o CDN diretamente.
- [x] **5 · Alta** — Orientar o usuário quando o IndexedDB estiver indisponível ou o espaço de armazenamento acabar.
- [x] **6 · Média** — Cancelar requisições obsoletas ao trocar a página ou a consulta, evitando processamento e gravações desnecessárias.
- [x] **7 · Baixa** — Atualizar o ano do Top 10 da Home quando o site permanecer aberto na virada do ano. Preservar períodos escolhidos manualmente no Recap.

## Compatibilidade com a main

- [x] **8 · A avaliar** — Consultar as quatro estações de um ano na [Season](../src/components/Season/index.tsx), respeitar os limites da API e eliminar duplicatas por ID.
- [x] **12 · A avaliar** — Recuperar a busca no MyAnimeList por nome e ano quando a resposta do catálogo não trouxer o ID MAL.
- [x] **13 · A avaliar** — Validar os candidatos do item 12 por títulos, sinônimos e ano antes de associar as informações ao perfil. Evitar associações ambíguas.

## Player e fila

- [x] **14 · Alta** — Reordenar a fila arrastando as faixas com mouse ou toque. Salvar a ordem e manter a música atual.
- [x] **15 · Média** — Oferecer controles de subir e descer e permitir a reordenação por teclado.
- [x] **16 · Média** — Ao abrir a fila, rolar até a música em reprodução.
- [x] **17 · Média** — Mostrar a duração de cada faixa na fila.
- [x] **18 · Média** — Mostrar a duração total e o tempo restante da fila.
- [x] **19 · Média** — Adicionar repetição de uma única música.
- [x] **20 · Média** — Permitir desfazer a remoção de uma música ou a limpeza da fila.
- [x] **21 · Média** — Retomar a reprodução no segundo em que o site foi fechado.
- [x] **22 · Média** — Trocar a qualidade ou o servidor durante a reprodução, preservando a posição.
- [x] **24 · Média** — Detalhar falhas de reprodução e indicar os servidores já tentados.
- [x] **25 · Baixa** — Abrir o perfil do artista diretamente pela fila.
- [x] **26 · Baixa** — Adicionar um temporizador para interromper a reprodução.

## Playlists e backups

- [x] **27 · Alta** — Reordenar manualmente as músicas de uma playlist e preservar a sequência ao reabrir, reproduzir e exportar.
- [x] **28 · Alta** — Exportar todas as playlists em um único arquivo.
- [x] **29 · Alta** — Criar um backup completo com músicas, playlists, configurações, fila e histórico da versão nova.
- [x] **30 · Alta** — Restaurar o backup completo. Conferir a recuperação em um navegador vazio e o tratamento de conflitos onde já houver dados.
- [x] **31 · Média** — Duplicar uma playlist existente.
- [x] **32 · Média** — Acrescentar uma playlist inteira à fila atual sem interromper a reprodução.
- [x] **33 · Média** — Adicionar as músicas de uma playlist a outra.
- [x] **34 · Média** — Selecionar várias músicas para adicionar ou remover em lote.
- [x] **35 · Média** — Buscar músicas dentro de uma playlist.
- [x] **36 · Média** — Mostrar a duração total de cada playlist.
- [x] **37 · Média** — Ordenar playlists por nome, quantidade de músicas, reproduções e data de criação. A ordenação por data depende do item 38.
- [x] **38 · Baixa** — Adicionar descrição e datas de criação e atualização.
- [x] **39 · Alta** — Recuperar faixas ausentes ou atualizar seus dados pela API quando houver identificação suficiente.
- [x] **40 · Baixa** — Permitir escolher uma imagem local como capa.
- [x] **41 · Baixa** — Avaliar a inclusão de músicas favoritas.

## Recap e histórico

O [Recap](../src/services/recap.ts) conta uma reprodução quando a mídia começa a tocar, sem tempo mínimo. Pausas e saltos não somam tempo. Para registros anteriores sem tempo medido, o resumo identifica as estimativas feitas com a duração da faixa. Cada participante identificado recebe uma reprodução nos rankings de colaborações.

- [x] **42 · Alta** — Registrar o tempo efetivamente ouvido em cada reprodução, descontando pausas e saltos. Distinguir os registros medidos das estimativas anteriores.
- [x] **43 · Média** — Definir se uma reprodução precisa de um tempo mínimo para entrar na contagem e aplicar a regra escolhida.
- [x] **44 · Média** — Exibir o ranking dos artistas mais ouvidos.
- [x] **45 · Média** — Exibir o ranking dos compositores mais ouvidos.
- [x] **46 · Média** — Exibir o ranking dos animes mais ouvidos.
- [x] **47 · Média** — Exibir o ranking das playlists mais reproduzidas.
- [x] **48 · Baixa** — Adicionar resumos mensais e semanais.
- [x] **49 · Média** — Adicionar um resumo de todo o histórico disponível.
- [x] **50 · Média** — Exibir gráficos de reproduções por dia, mês e horário.
- [x] **51 · Baixa** — Comparar dois períodos do Recap.
- [x] **52 · Média** — Exibir as últimas músicas ouvidas em ordem cronológica.
- [x] **54 · Baixa** — Exportar o resumo como imagem para compartilhamento.
- [x] **55 · Média** — Medir e otimizar o processamento de históricos grandes no Recap e no Top 10 da Home.

## Busca, animes, artistas e temporadas

- [x] **56 · Alta** — Implementar busca avançada por anime, música, artista e compositor.
- [x] **57 · Média** — Ampliar os filtros de abertura, encerramento e música de cena para as demais páginas aplicáveis.
- [x] **58 · Média** — Filtrar por ano, temporada e formato do anime.
- [x] **59 · Baixa** — Adicionar histórico de pesquisas recentes.
- [x] **60 · Média** — Sugerir resultados durante a digitação com uma espera após a última alteração.
- [x] **61 · Média** — Ampliar o agrupamento por compositor e arranjador para as demais listas de músicas.
- [x] **62 · Média** — Permitir inverter a ordenação alfabética nas demais páginas.
- [x] **63 · Alta** — Reproduzir ou criar uma playlist a partir de um grupo de resultados, preservando a ordem exibida.
- [x] **64 · Média** — Adicionar **Reproduzir tudo** à busca e à Season, respeitando os filtros ativos.
- [x] **65 · Alta** — Criar playlists diretamente dos resultados filtrados de busca e da Season.
- [x] **66 · Média** — Exibir a galeria de imagens do anime pelo [cliente Jikan](../src/services/infra/Jikan/JikanApi.tsx).
- [x] **67 · Média** — Exibir estatísticas públicas do anime pelo Jikan. Nas duas telas, tratar ausência de ID MAL, falhas e limites de consultas.
- [x] **68 · Baixa** — Exibir links para AniList, AniDB e Kitsu quando houver IDs disponíveis.
- [x] **69 · Baixa** — Ampliar os perfis de artistas com informações disponíveis nas APIs.
- [x] **70 · Média** — Adicionar navegação para a temporada anterior e a próxima.
- [x] **71 · Média** — Destacar músicas que já estão na fila ou em alguma playlist.
- [x] **72 · Alta** — Armazenar temporariamente resultados de buscas e temporadas para evitar consultas repetidas.

## Interface, configurações e idiomas

- [x] **73 · Média** — Revisar visualmente todas as telas em português, inglês e espanhol.
- [x] **74 · Média** — Revisar textos que permanecem em inglês, incluindo rótulos de dados externos. Preservar títulos e créditos originais.
- [x] **75 · Baixa** — Permitir restaurar a detecção automática do idioma.
- [x] **76 · Média** — Restaurar as configurações padrão sem apagar playlists ou histórico.
- [x] **77 · Alta** — Separar a limpeza de dados por categoria e indicar o que será apagado antes da confirmação.
- [x] **78 · Média** — Mostrar quanto espaço o aplicativo ocupa no navegador.
- [x] **79 · Média** — Permitir configurar a ordem e a visibilidade das seções da Home.
- [x] **80 · Baixa** — Permitir escolher a quantidade de músicas exibidas no Discovery.
- [x] **81 · Média** — Adicionar atualização manual das recomendações do Discovery.
- [x] **82 · Média** — Permitir escolher entre títulos japoneses e ingleses dos animes.
- [x] **83 · Baixa** — Permitir personalizar os atalhos de teclado.
- [x] **84 · Alta** — Revisar contraste, foco, nomes acessíveis e navegação por teclado.
- [x] **85 · Média** — Ajustar a interface para telas pequenas e orientação horizontal.
- [x] **86 · Baixa** — Tornar as notificações de sucesso e erro mais informativas.

## PWA, desempenho e manutenção

- [x] **87 · Alta** — Implementar um Service Worker para armazenar a interface localmente.
- [x] **88 · Alta** — Permitir reabrir o site sem internet e consultar playlists e histórico locais.
- [x] **89 · Média** — Indicar quando o dispositivo estiver sem conexão.
- [x] **90 · Média** — Avisar quando houver uma nova versão do aplicativo disponível.
- [x] **91 · Média** — Virtualizar listas grandes para reduzir o consumo de memória.
- [x] **92 · Média** — Evitar consultas e gravações repetidas de dados que não mudaram.
- [x] **93 · Média** — Definir quando atualizar e limpar o cache de capas.
- [x] **94 · Média** — Revisar índices do IndexedDB e métodos de banco sem uso.
- [x] **95 · Alta** — Adicionar tratamento global para erros de renderização do React.
- [x] **96 · Alta** — Criar testes automatizados de interface com Playwright para os principais fluxos.
- [x] **97 · Média** — Configurar GitHub Actions para executar testes, lint e build sem publicação automática.

## Validações

Para alterações de código, use `npm test`, `npm run lint` e `npm run build`. Os [testes de regressão](./main-devs.md#testes-de-regressão) registram os cenários já verificados. Execute as validações abaixo conforme cada recurso ficar disponível.

- [ ] Testar em Android físico.
- [ ] Testar em iPhone com Safari.
- [x] Testar no Firefox.
- [ ] Testar os controles de fones Bluetooth.
- [ ] Testar a reprodução com a tela bloqueada.
- [x] Testar a reprodução prolongada em segundo plano.
- [x] Instalar e abrir o PWA em um dispositivo.
- [ ] Testar o aplicativo dentro do Discord real.
- [x] Conferir as APIs na origem de produção, incluindo o acesso à ANN.
- [x] Executar o build no Linux e validar a capitalização dos caminhos.
- [x] Testar playlists com milhares de músicas.
- [x] Testar históricos com centenas de milhares de reproduções.
- [x] Simular perda de conexão durante a reprodução.
- [x] Testar com armazenamento cheio ou indisponível.
- [x] Testar o uso simultâneo em várias abas.
- [x] Testar a migração com uma cópia real do banco antigo.

### Resultados de 18/12/2026

- **Migração** · O código da [main em `b27a770`](https://github.com/43D/player/tree/b27a770/src/db) criou um `SuperPlayer` v10 em um perfil isolado com quatro músicas reais de Cowboy Bebop. Uma cópia desse banco foi importada duas vezes. A playlist, a fila 20270 → 27 → 26 → 25 e a seleção da faixa 27 foram preservadas. O banco antigo permaneceu intacto. A biblioteca pessoal do usuário não foi acessada.
- **APIs** · No Edge, um documento de teste servido localmente com a origem anterior do GitHub Pages consultou os serviços reais, sem publicar a versão de desenvolvimento. ANN para o anime 24062, Jikan para as imagens do anime 1 e AniSongDB para o anime 13 responderam com HTTP 200. A disponibilidade e as regras de CORS dependem de cada serviço.
- **Carga** · Uma playlist de 3.000 músicas manteve 40 linhas renderizadas no início e 80 no fim. O Recap contou as 200.009 reproduções de teste. A abertura do resumo levou cerca de 6,9 segundos no Edge, uma oportunidade de otimização para bibliotecas desse tamanho.
- **Armazenamento** · A interface orientou o usuário com o IndexedDB indisponível. A classificação de erros cobre falta de espaço. O esquema ASP v1 foi preservado para manter compatibilidade. As consultas usam as chaves primárias e os índices de data e de referência do histórico. A revisão removeu métodos sem uso e evitou regravar músicas, fila e capas iguais.
- **Cache** · A busca e a Season reutilizam até 16 resultados recentes por cinco minutos. Capas remotas expiram em 30 dias. A primeira gravação de capa da sessão remove as vencidas e repete a limpeza após 24 horas se houver nova gravação. Também é possível limpar o cache nas configurações. Capas escolhidas para playlists ficam fora dessa limpeza.
- **PWA** · Instalação e abertura verificadas no Chromium do Ubuntu em perfil temporário, inclusive com a preferência de janela independente. O build reabriu offline com playlists e histórico locais. O teste de atualização detectou uma nova versão. Na versão testada nessa etapa, áudio e vídeo dependiam da rede. A [candidata](./ROADMAP-RC.md) acrescentou o salvamento opcional de mídias.
- **Segundo plano** · Em uma janela do Chromium no Ubuntu, outra aba permaneceu em primeiro plano por 5 minutos e 10 segundos. Com a aba do player oculta e áudio de teste, dez faixas de 30 segundos terminaram e a 11ª iniciou. Cada faixa concluída registrou 30 segundos. A tela bloqueada e o comportamento em celulares continuam pendentes.
- **Automação** · Os 32 testes de lógica, o lint e o build passaram no Windows e no Ubuntu. Os nove cenários de navegador passaram em 18 execuções por sistema, com Edge e Firefox no Windows e Chromium e Firefox no Ubuntu em WSL. Os [cenários Playwright](../tests/browser/player.spec.mjs) exercitam playlists, sincronização entre abas, Season, fila, Recap, backups, migração e recuperação de rede. O [GitHub Actions](../.github/workflows/checks.yml) foi configurado sem etapa de publicação. A execução no GitHub depende do envio ao repositório.

As validações físicas exigem celulares e fones disponíveis para teste. A execução dentro do Discord requer o ambiente real da atividade. Emulação de tela e respostas simuladas de API não substituem essas verificações.

## Recursos condicionados a serviços externos ou permissões

Avaliar caso a caso, mantendo o site estático. Estas possibilidades ficam separadas da sequência de implementação.

| Recurso | Dependência |
|---|---|
| Sincronização entre dispositivos | Armazenamento compartilhado e identificação do usuário. |
| Playlists públicas atualizáveis por link | Armazenamento compartilhado. |
| Ranking global de músicas | Serviço para receber e consolidar reproduções. |
| Backup automático na nuvem | Integração com um serviço de armazenamento. |
| Proxy permanente para APIs com CORS | Serviço intermediário ou alteração na API externa. |
| Reprodução offline de músicas | Implementada no item 61 da candidata, sujeita a permissões de uso, acesso aos arquivos e espaço local. |
| Prévias de links no Discord e em redes sociais | Metadados acessíveis aos serviços que geram as prévias. |
| Tradução automática de sinopses | Serviço de tradução ou catálogo multilíngue. |

## Decisões preservadas

As [decisões de escopo](./main-devs.md#decisões-de-escopo) continuam válidas. A recuperação do histórico da versão antiga foi dispensada. As preferências antigas já são convertidas. Os catálogos retirados, anúncios temporários e arquivos JSON locais de temporadas permanecem fora do plano.

As cinco etapas da refatoração, os sete itens do README original, o Recap com Top 10 anual e a interface em três idiomas já estão implementados. O deploy permanece manual e separado dos testes.
