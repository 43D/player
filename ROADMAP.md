# Anime Song Player · Plano de trabalho

Base da revisão de 17/12/2026 · `devs` em `ab4ffc6` · [Comparação com a main](./main-devs.md) · [Histórico de mudanças](./changelog.md)

Este plano reúne **92 itens**, entre correções, avaliações e melhorias opcionais. Os números identificam os itens da revisão original. Os itens **9, 10, 11, 23 e 53** ficaram fora do escopo e a numeração foi preservada.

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

- [ ] **1 · Alta** — Alinhar as validações de [exportação](./src/services/database/playlists.ts) e [importação](./src/services/database/backup.ts). No Edge, uma faixa sem áudio, MQ ou HQ gerou um backup que o próprio site recusou. Testar a ida e a volta de uma playlist válida e avisar sobre faixas incompatíveis antes de exportar.
- [ ] **2 · Alta** — Avaliar a migração de músicas e playlists do `SuperPlayer` v10 para o [ASP v1](./src/services/database/DexieDB.tsx). Testar com uma cópia do banco antigo, conferir `annSongId`, ordem e conflitos com dados atuais. Implementar a migração se for viável.
- [ ] **3 · Alta** — Se as músicas antigas puderem ser recuperadas, converter a fila do `localStorage` para o IndexedDB e conferir a sequência e a faixa selecionada.
- [ ] **4 · Alta** — Validar o acesso à Anime News Network na origem de produção e tratar bloqueios de CORS. O [proxy do Vite](./vite.config.ts) atende ao desenvolvimento. O build estático acessa o CDN diretamente.
- [ ] **5 · Alta** — Orientar o usuário quando o IndexedDB estiver indisponível ou o espaço de armazenamento acabar.
- [ ] **6 · Média** — Cancelar requisições obsoletas ao trocar a página ou a consulta, evitando processamento e gravações desnecessárias.
- [ ] **7 · Baixa** — Atualizar o ano do Top 10 da Home quando o site permanecer aberto na virada do ano. Preservar períodos escolhidos manualmente no Recap.

## Compatibilidade com a main

- [ ] **8 · A avaliar** — Consultar as quatro estações de um ano na [Season](./src/components/Season/index.tsx), respeitar os limites da API e eliminar duplicatas por ID.
- [ ] **12 · A avaliar** — Recuperar a busca no MyAnimeList por nome e ano quando a resposta do catálogo não trouxer o ID MAL.
- [ ] **13 · A avaliar** — Validar os candidatos do item 12 por títulos, sinônimos e ano antes de associar as informações ao perfil. Evitar associações ambíguas.

## Player e fila

- [ ] **14 · Alta** — Reordenar a fila arrastando as faixas com mouse ou toque. Salvar a ordem e manter a música atual.
- [ ] **15 · Média** — Oferecer controles de subir e descer e permitir a reordenação por teclado.
- [ ] **16 · Média** — Ao abrir a fila, rolar até a música em reprodução.
- [ ] **17 · Média** — Mostrar a duração de cada faixa na fila.
- [ ] **18 · Média** — Mostrar a duração total e o tempo restante da fila.
- [ ] **19 · Média** — Adicionar repetição de uma única música.
- [ ] **20 · Média** — Permitir desfazer a remoção de uma música ou a limpeza da fila.
- [ ] **21 · Média** — Retomar a reprodução no segundo em que o site foi fechado.
- [ ] **22 · Média** — Trocar a qualidade ou o servidor durante a reprodução, preservando a posição.
- [ ] **24 · Média** — Detalhar falhas de reprodução e indicar os servidores já tentados.
- [ ] **25 · Baixa** — Abrir o perfil do artista diretamente pela fila.
- [ ] **26 · Baixa** — Adicionar um temporizador para interromper a reprodução.

## Playlists e backups

- [ ] **27 · Alta** — Reordenar manualmente as músicas de uma playlist e preservar a sequência ao reabrir, reproduzir e exportar.
- [ ] **28 · Alta** — Exportar todas as playlists em um único arquivo.
- [ ] **29 · Alta** — Criar um backup completo com músicas, playlists, configurações, fila e histórico da versão nova.
- [ ] **30 · Alta** — Restaurar o backup completo. Conferir a recuperação em um navegador vazio e o tratamento de conflitos onde já houver dados.
- [ ] **31 · Média** — Duplicar uma playlist existente.
- [ ] **32 · Média** — Acrescentar uma playlist inteira à fila atual sem interromper a reprodução.
- [ ] **33 · Média** — Adicionar as músicas de uma playlist a outra.
- [ ] **34 · Média** — Selecionar várias músicas para adicionar ou remover em lote.
- [ ] **35 · Média** — Buscar músicas dentro de uma playlist.
- [ ] **36 · Média** — Mostrar a duração total de cada playlist.
- [ ] **37 · Média** — Ordenar playlists por nome, quantidade de músicas, reproduções e data de criação. A ordenação por data depende do item 38.
- [ ] **38 · Baixa** — Adicionar descrição e datas de criação e atualização.
- [ ] **39 · Alta** — Recuperar faixas ausentes ou atualizar seus dados pela API quando houver identificação suficiente.
- [ ] **40 · Baixa** — Permitir escolher uma imagem local como capa.
- [ ] **41 · Baixa** — Avaliar a inclusão de músicas favoritas.

## Recap e histórico

O [Recap atual](./src/services/recap.ts) estima o tempo pela duração das músicas. Os rankings abaixo somam reproduções por entidade. Os agrupamentos por artista, compositor e anime já existem.

- [ ] **42 · Alta** — Registrar o tempo efetivamente ouvido em cada reprodução, descontando pausas e saltos. Distinguir os registros medidos das estimativas anteriores.
- [ ] **43 · Média** — Definir se uma reprodução precisa de um tempo mínimo para entrar na contagem e aplicar a regra escolhida.
- [ ] **44 · Média** — Exibir o ranking dos artistas mais ouvidos.
- [ ] **45 · Média** — Exibir o ranking dos compositores mais ouvidos.
- [ ] **46 · Média** — Exibir o ranking dos animes mais ouvidos.
- [ ] **47 · Média** — Exibir o ranking das playlists mais reproduzidas.
- [ ] **48 · Baixa** — Adicionar resumos mensais e semanais.
- [ ] **49 · Média** — Adicionar um resumo de todo o histórico disponível.
- [ ] **50 · Média** — Exibir gráficos de reproduções por dia, mês e horário.
- [ ] **51 · Baixa** — Comparar dois períodos do Recap.
- [ ] **52 · Média** — Exibir as últimas músicas ouvidas em ordem cronológica.
- [ ] **54 · Baixa** — Exportar o resumo como imagem para compartilhamento.
- [ ] **55 · Média** — Medir e otimizar o processamento de históricos grandes no Recap e no Top 10 da Home.

## Busca, animes, artistas e temporadas

- [ ] **56 · Alta** — Implementar busca avançada por anime, música, artista e compositor.
- [ ] **57 · Média** — Ampliar os filtros de abertura, encerramento e música de cena para as demais páginas aplicáveis.
- [ ] **58 · Média** — Filtrar por ano, temporada e formato do anime.
- [ ] **59 · Baixa** — Adicionar histórico de pesquisas recentes.
- [ ] **60 · Média** — Sugerir resultados durante a digitação com uma espera após a última alteração.
- [ ] **61 · Média** — Ampliar o agrupamento por compositor e arranjador para as demais listas de músicas.
- [ ] **62 · Média** — Permitir inverter a ordenação alfabética nas demais páginas.
- [ ] **63 · Alta** — Reproduzir ou criar uma playlist a partir de um grupo de resultados, preservando a ordem exibida.
- [ ] **64 · Média** — Adicionar **Reproduzir tudo** à busca e à Season, respeitando os filtros ativos.
- [ ] **65 · Alta** — Criar playlists diretamente dos resultados filtrados de busca e da Season.
- [ ] **66 · Média** — Exibir a galeria de imagens do anime pelo [cliente Jikan](./src/services/infra/Jikan/JikanApi.tsx).
- [ ] **67 · Média** — Exibir estatísticas públicas do anime pelo Jikan. Nas duas telas, tratar ausência de ID MAL, falhas e limites de consultas.
- [ ] **68 · Baixa** — Exibir links para AniList, AniDB e Kitsu quando houver IDs disponíveis.
- [ ] **69 · Baixa** — Ampliar os perfis de artistas com informações disponíveis nas APIs.
- [ ] **70 · Média** — Adicionar navegação para a temporada anterior e a próxima.
- [ ] **71 · Média** — Destacar músicas que já estão na fila ou em alguma playlist.
- [ ] **72 · Alta** — Armazenar temporariamente resultados de buscas e temporadas para evitar consultas repetidas.

## Interface, configurações e idiomas

- [ ] **73 · Média** — Revisar visualmente todas as telas em português, inglês e espanhol.
- [ ] **74 · Média** — Revisar textos que permanecem em inglês, incluindo rótulos de dados externos. Preservar títulos e créditos originais.
- [ ] **75 · Baixa** — Permitir restaurar a detecção automática do idioma.
- [ ] **76 · Média** — Restaurar as configurações padrão sem apagar playlists ou histórico.
- [ ] **77 · Alta** — Separar a limpeza de dados por categoria e indicar o que será apagado antes da confirmação.
- [ ] **78 · Média** — Mostrar quanto espaço o aplicativo ocupa no navegador.
- [ ] **79 · Média** — Permitir configurar a ordem e a visibilidade das seções da Home.
- [ ] **80 · Baixa** — Permitir escolher a quantidade de músicas exibidas no Discovery.
- [ ] **81 · Média** — Adicionar atualização manual das recomendações do Discovery.
- [ ] **82 · Média** — Permitir escolher entre títulos japoneses e ingleses dos animes.
- [ ] **83 · Baixa** — Permitir personalizar os atalhos de teclado.
- [ ] **84 · Alta** — Revisar contraste, foco, nomes acessíveis e navegação por teclado.
- [ ] **85 · Média** — Ajustar a interface para telas pequenas e orientação horizontal.
- [ ] **86 · Baixa** — Tornar as notificações de sucesso e erro mais informativas.

## PWA, desempenho e manutenção

- [ ] **87 · Alta** — Implementar um Service Worker para armazenar a interface localmente.
- [ ] **88 · Alta** — Permitir reabrir o site sem internet e consultar playlists e histórico locais.
- [ ] **89 · Média** — Indicar quando o dispositivo estiver sem conexão.
- [ ] **90 · Média** — Avisar quando houver uma nova versão do aplicativo disponível.
- [ ] **91 · Média** — Virtualizar listas grandes para reduzir o consumo de memória.
- [ ] **92 · Média** — Evitar consultas e gravações repetidas de dados que não mudaram.
- [ ] **93 · Média** — Definir quando atualizar e limpar o cache de capas.
- [ ] **94 · Média** — Revisar índices do IndexedDB e métodos de banco sem uso.
- [ ] **95 · Alta** — Adicionar tratamento global para erros de renderização do React.
- [ ] **96 · Alta** — Criar testes automatizados de interface com Playwright para os principais fluxos.
- [ ] **97 · Média** — Configurar GitHub Actions para executar testes, lint e build sem publicação automática.

## Validações

Para alterações de código, use `npm test`, `npm run lint` e `npm run build`. Os [testes de regressão](./main-devs.md#testes-de-regressão) registram os cenários já verificados. Execute as validações abaixo conforme cada recurso ficar disponível.

- [ ] Testar em Android físico.
- [ ] Testar em iPhone com Safari.
- [ ] Testar no Firefox.
- [ ] Testar os controles de fones Bluetooth.
- [ ] Testar a reprodução com a tela bloqueada.
- [ ] Testar a reprodução prolongada em segundo plano.
- [ ] Instalar e abrir o PWA em um dispositivo.
- [ ] Testar o aplicativo dentro do Discord real.
- [ ] Conferir as APIs na origem de produção, incluindo o acesso à ANN.
- [ ] Executar o build no Linux e validar a capitalização dos caminhos.
- [ ] Testar playlists com milhares de músicas.
- [ ] Testar históricos com centenas de milhares de reproduções.
- [ ] Simular perda de conexão durante a reprodução.
- [ ] Testar com armazenamento cheio ou indisponível.
- [ ] Testar o uso simultâneo em várias abas.
- [ ] Testar a migração com uma cópia real do banco antigo.

## Recursos condicionados a serviços externos ou permissões

Avaliar caso a caso, mantendo o site estático. Estas possibilidades ficam separadas da sequência de implementação.

| Recurso | Dependência |
|---|---|
| Sincronização entre dispositivos | Armazenamento compartilhado e identificação do usuário. |
| Playlists públicas atualizáveis por link | Armazenamento compartilhado. |
| Ranking global de músicas | Serviço para receber e consolidar reproduções. |
| Backup automático na nuvem | Integração com um serviço de armazenamento. |
| Proxy permanente para APIs com CORS | Serviço intermediário ou alteração na API externa. |
| Reprodução offline de músicas | Permissões de uso, acesso aos arquivos e espaço local. |
| Prévias de links no Discord e em redes sociais | Metadados acessíveis aos serviços que geram as prévias. |
| Tradução automática de sinopses | Serviço de tradução ou catálogo multilíngue. |

## Decisões preservadas

As [decisões de escopo](./main-devs.md#decisões-de-escopo) continuam válidas. A recuperação do histórico da versão antiga foi dispensada. As preferências antigas já são convertidas. Os catálogos retirados, anúncios temporários e arquivos JSON locais de temporadas permanecem fora do plano.

As cinco etapas da refatoração, os sete itens do README original, o Recap com Top 10 anual e a interface em três idiomas já estão implementados. A publicação continua suspensa durante a revisão.
