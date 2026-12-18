# Anime Song Player · Diferenças entre main e devs

**Atualizado em 18/12/2026** · [Comparação inicial até `f463fb1`](https://github.com/43D/player/compare/b27a770...f463fb1) · [Pendências](#pendências) · [Testes de regressão](#testes-de-regressão) · [Desenvolvimento local](#desenvolvimento-local)

O Anime Song Player é um site estático para ouvir aberturas, encerramentos e músicas de cena de animes. O catálogo vem do [AniSong Database](https://anisongdb.com/). A fila, as playlists e as preferências ficam no navegador.

## Implementações de 18/12/2026

O [plano de trabalho](./ROADMAP.md) registra as 92 tarefas e as validações em dispositivos e navegadores. O deploy manual está disponível. A versão continua em revisão.

- Em **Configurações → Dados e backups**, importe músicas, playlists e a fila do `SuperPlayer` na mesma origem. A [migração](../src/services/database/transfer.ts) lê o banco antigo sem alterá-lo, preserva os dados locais e só importa a fila se a atual estiver vazia.
- O [backup completo](../src/services/database/archive.ts) inclui os dados locais de músicas, playlists, histórico da versão nova, fila e configurações. A restauração mescla os registros e substitui a fila e as preferências após confirmação. A mídia continua nos servidores externos.
- A fila permite arrastar, mover pelo teclado, desfazer remoções, repetir uma faixa e usar o temporizador. Playlists ganharam favoritos, busca, seleção em lote, duplicação e atualização dos dados por anime conhecido.
- Busca e Season permitem filtrar a lista, reproduzir grupos e criar playlists na ordem exibida. A opção anual consulta as quatro estações em sequência e elimina repetições pelo ID da música.
- A Home mantém o espaçamento ao ordenar e ocultar seções. O título das dez músicas mais ouvidas identifica o ranking pessoal. Os atalhos são personalizáveis. As configurações também mostram o uso estimado do armazenamento e permitem limpar os dados por categoria.
- O [Service Worker](../public/sw.js) instala a interface no build de produção, permite consultar dados locais offline e avisa sobre atualizações. O [fluxo de CI](../.github/workflows/checks.yml) executa os testes, o lint e o build sem publicar o site.
- A barra de reprodução destaca a música em negrito e identifica o artista com um microfone. Em **Configurações → Reprodução → Nome do anime na barra de reprodução**, a opção padrão é **Ocultar em telas pequenas**. É possível escolher **Sempre mostrar** ou **Sempre ocultar**. O título segue a preferência de idioma dos animes.
- Os controles do player permanecem circulares em telas estreitas. Os menus de faixa têm ícones alinhados e o volume exibe a porcentagem em uma linha.

## O que mudou em 17/12/2026

As cinco etapas da refatoração estão implementadas na [`devs` em `f463fb1`](https://github.com/43D/player/tree/f463fb1). A publicação depende de uma ação manual.

| Etapa | Resultado |
|---|---|
| 1. Reprodução e fila | O player tenta outras qualidades e servidores quando uma faixa falha. A fila conserva a ordem e a música atual ao recarregar. |
| 2. Playlists | É possível editar nome e capa, remover faixas, excluir playlists e importar ou exportar backups em JSON. |
| 3. Controles | Atalhos, Media Session, tela cheia, picture-in-picture e cópia do link da mídia estão conectados ao player. |
| 4. Perfis, busca e temporadas | Perfis sem músicas exibem informações. O Play all respeita o filtro de artista. A busca aceita caracteres especiais e a temporada acompanha a URL. |
| 5. Preferências e interface | As configurações antigas são convertidas. A Home voltou a mostrar playlists e ganhou opções de tema, títulos e Discovery. A navegação móvel foi corrigida. |

### Atualizações após as cinco etapas

- **Configurações → Aparência e idioma → Idioma** permite alternar entre português, inglês e espanhol sem recarregar a página ou interromper o áudio. Na primeira visita sem idioma salvo, o player usa o primeiro idioma compatível da lista do navegador. Se não houver nenhum, usa inglês. A preferência fica em `configs.language`.
- Os textos da interface ficam em [inglês](../src/i18n/en.ts), [português](../src/i18n/pt.ts) e [espanhol](../src/i18n/es.ts). As opções dos filtros e os nomes das temporadas mantêm seus valores originais nas configurações, URLs e consultas. Títulos, créditos, sinopses e nomes de playlists preservam o conteúdo original.
- **Recap** entrou no menu. A página permite criar playlists pela ordem do resumo, conforme a seção 2.9.
- **Settings** oferece seis cores de destaque, independentes do tema claro, escuro ou do sistema. Ações principais usam fundo sólido, abas usam sublinhado e filtros usam botões arredondados.
- **Default filters** define os agrupamentos por página, a função no perfil de artista e a ordenação do Recap. **Reset filters** restaura os padrões da refatoração. Anime abre em **Type**, Season em **Anime Name**, Recap em **Most played** e os demais em **All**.
- A janela **Create playlist** usa o mesmo mecanismo Bootstrap das configurações. O atalho **Create your first playlist** abre o formulário na Home e na página de playlists. Também é possível criar diretamente pelo menu de uma faixa ou usar **Save as playlist** na fila. A ordem da fila é preservada e as faixas ausentes são sinalizadas e excluídas da cópia.
- O painel de vídeo ocupa a área entre o menu e os controles. Ao fechá-lo, a página volta a permitir rolagem.
- No desenvolvimento, o [Vite](../vite.config.ts) encaminha as consultas XML da ANN por `/ann-api` na mesma origem, inclusive ao acessar o servidor por túnel. O build estático mantém o acesso direto ao CDN. O Discord continua usando a rota própria `/ann`.

### Referências da revisão

- O [diff salvo na raiz](../main-devs.diff) preserva a comparação inicial dos 132 arquivos entre [`main` em `b27a770`](https://github.com/43D/player/tree/b27a770) e [`devs` em `3921d00`](https://github.com/43D/player/tree/3921d00).
- As [alterações desde a comparação inicial](https://github.com/43D/player/compare/3921d00...f463fb1) incluem a [correção do CSS e o registro da análise](https://github.com/43D/player/commit/2b31f22), a [remoção dos JSON de temporadas](https://github.com/43D/player/commit/b842ce3), a [refatoração dos componentes e serviços](https://github.com/43D/player/commit/5a5617d) e os [ajustes finais e testes](https://github.com/43D/player/commit/f463fb1).
- O [changelog](./changelog.md) resume as mudanças da versão em desenvolvimento.

## Pendências

- [ ] **Testar em dispositivos físicos.** Conferir os controles de fones, a reprodução em segundo plano e a navegação por toque. Os testes de interface móvel usaram uma janela do Edge com dimensões de celular.
- [ ] **Validar o Discord no ambiente real.** Os testes simularam as rotas de API e mídia do proxy.

As evidências de migração, instalação do PWA e build no Linux estão nas [validações do plano](./ROADMAP.md#validações).

## Decisões de escopo

| Área | Decisão |
|---|---|
| Dados antigos | A migração das preferências está pronta. A importação manual de playlists continua disponível junto com a recuperação do banco antigo. A perda do histórico antigo foi aceita. |
| Publicação | O script `predeploy` gera o build. O script `deploy` envia o conteúdo de `dist/` para a branch `gh-pages` somente quando solicitado. |
| Catálogos | My Songs, animes encontrados, artistas encontrados e o catálogo de compositores e arranjadores foram retirados do escopo. Os perfis e créditos permanecem disponíveis. |
| Home | O vídeo do YouTube e o destaque de Maaya Sakamoto eram anúncios temporários e foram encerrados. |
| Temporadas | A consulta passou para a API. Os 372 arquivos de `public/json` foram removidos. |
| Infraestrutura | O site continua estático. A seção 5 registra quais melhorias dependem de APIs externas ou de um serviço próprio. |

## 1. Ajustes prioritários

### 1.1. Build, configurações e dados

- [x] **Corrigir o build.** Removido o ponto e vírgula isolado em [index.css](../src/styles/index.css). A importação de [Season](../src/components/Season/index.tsx) nas [rotas](../src/route/RoutesApp.tsx) usa a mesma capitalização registrada no Git.
- [x] **Migrar as preferências na mesma origem.** A [inicialização](../src/services/preferences.ts) lê `config` e `configs`, preserva as escolhas válidas da versão nova e aplica os [valores padrão](../src/services/settings.ts) quando necessário.
- [x] **Proteger a limpeza de dados.** [Clear data](../src/components/modals/ConfigsModal.tsx) pede confirmação, aguarda a exclusão do banco `ASP` e remove apenas as chaves `config`, `configs` e `bottomMenuHeight` antes de recarregar.

| Preferência | Valor antigo | Valor em `devs` |
|---|---|---|
| Volume | 0 a 1 | 0 a 100, inclusive zero |
| Qualidade | `0`, `480`, `720` | `AQ`, `MQ`, `HQ`, respectivamente |
| Servidor | `NA1`, `NA2`, `EU1` | `ANW`, `ANE`, `EU1`, respectivamente |
| Tema e repetição | `theme` e `loop` | Valores válidos preservados |

### 1.2. Reprodução, fila e registros da versão nova

- [x] **Selecionar a mídia disponível.** A [seleção de fontes](../src/services/mediaSources.ts) extrai o nome do arquivo de URLs antigas, ignora valores inválidos e evita tentativas duplicadas. O player tenta os servidores de cada qualidade antes de passar à próxima.
- [x] **Recuperar falhas.** O [player](../src/services/player.ts) pula uma faixa indisponível quando há outra para tocar. Se todas falharem, encerra as tentativas e oferece nova tentativa manual, inclusive com repetição ligada.
- [x] **Retomar a fila.** Com autoplay desligado, a música volta em pausa. Se o navegador bloquear o autoplay, o player avisa e permite iniciar manualmente. Uma coleção vazia preserva a fila atual.
- [x] **Sincronizar fila e mídia.** [Embaralhar](../src/services/queue/UniqueNumberList.ts) preserva a faixa em reprodução e salva a ordem. Remover a última faixa ou limpar a fila interrompe a mídia e limpa o relógio, os metadados e a seleção salva.
- [x] **Registrar apenas reproduções iniciadas.** O evento `playing` inicia o registro. As [consultas de playlists](../src/services/database/useDexieDB.tsx) usam `listenedPlaylist`. O Recap agrupa esses registros por faixa e data de reprodução.
- [x] **Preservar a ordem das playlists.** O cartão e a página de detalhes usam a sequência de `songsCollections`. A página sinaliza faixas ausentes e permite remover essas referências.

## 2. Diferenças funcionais em relação à main

### 2.1. Páginas e navegação

As [rotas atuais](../src/route/RoutesApp.tsx) mantêm os perfis individuais. A tabela registra o destino das páginas que existiam nas [rotas da main](https://github.com/43D/player/blob/b27a770/src/routes/routes.tsx).

| Rota antiga | Situação na `devs` |
|---|---|
| `/song` | My Songs foi removida. |
| `/anime` | O catálogo saiu. O perfil continua em `/anime/:idAnime`. |
| `/artist` | O catálogo saiu. O perfil continua em `/artist/:idArtist`. |
| `/creator` | Os créditos e links de compositores e arranjadores ficam nas informações das músicas. |
| `/listened` | Redireciona para o novo Recap em `/recap`. |

### 2.2. Home

- [x] O [resumo pessoal do ano](../src/components/home/FeedRecap.tsx) mostra as dez músicas disponíveis mais ouvidas no ano atual, com posição, artista, anime e número de reproduções. A lista se atualiza a cada escuta e permanece visível com o Discovery desativado. **Open Recap** abre o resumo completo do ano.
- [x] A [Home](../src/components/index.tsx) mostra até nove [playlists](../src/components/home/FeedPlaylist.tsx), um atalho para a lista completa e uma orientação para quem ainda não criou nenhuma.
- [x] O [Discovery](../src/components/home/FeedDiscovery.tsx) busca 50 músicas e exibe sete inicialmente por padrão. É possível configurar a quantidade e atualizar a seleção. Ao desativá-lo, a Home mantém as playlists e deixa de fazer essa consulta.

### 2.3. Fila de reprodução

- [x] A [fila](../src/components/player/QueueList.tsx) exibe posição, faixa, artista e anime. Destaca a faixa atual e permite escolher outra posição, remover músicas e abrir o perfil do anime.
- [x] **Adicionar à playlist** abre o formulário para a faixa escolhida, inclusive a que está tocando. A janela permite escolher uma playlist ou criar uma nova. **Fechar fila** volta para a página sem remover faixas.
- [x] **Play next** move uma faixa já presente para depois da atual sem duplicá-la. **Clear queue** esvazia a fila.
- [x] Ao mudar de página, a [interface](../src/template/MainTemplate.tsx) fecha o painel de fila ou vídeo e mantém a reprodução.

### 2.4. Playlists e arquivos

- [x] Criar e editar nome e capa. O [serviço de playlists](../src/services/database/playlists.ts) valida nomes vazios ou repetidos e aceita URL HTTPS, imagem local de até 1 MiB ou capa em branco.
- [x] Adicionar e remover faixas em qualquer agrupamento. A interface confirma a inclusão depois da gravação.
- [x] Excluir uma playlist com confirmação. A operação também remove os registros de reprodução daquela playlist.
- [x] Exportar `.playlist.json` com `playlist` e `songs`, na ordem salva. Se houver faixas ausentes, o backup fica bloqueado até resolver as referências.
- [x] [Importar arquivos antigos e novos](../src/components/modals/PlaylistImportModal.tsx). A [validação](../src/services/database/backup.ts) aceita backups antigos sem capa, duração ou IDs externos e confere se as faixas correspondem à lista de IDs.

Em caso de nome repetido, **Create under another name** cria uma cópia com sufixo numérico. **Merge without duplicates** mantém a ordem local e acrescenta apenas as faixas novas. **Replace playlist** pede confirmação antes de substituir as faixas e a capa.

**Antes de limpar os dados ou trocar de dispositivo, exporte as playlists.** O arquivo contém metadados e referências às mídias. A reprodução sem conexão requer uma cópia salva localmente em **Mídias offline**, na barra de navegação.

### 2.5. Controles externos

- [x] A [Media Session](../src/components/player/controls.ts) registra ações de reproduzir, pausar, trocar de faixa e buscar uma posição nos navegadores compatíveis. O player fornece título, artista, anime e capa.

### 2.6. Atalhos de teclado

- [x] A [ajuda de teclado](../src/components/modals/KeysModal.tsx) reflete os controles disponíveis. Os atalhos ficam suspensos durante a digitação e com diálogos abertos. Por padrão, Espaço pausa ou retoma a música após um clique. Ao navegar com Tab, Espaço aciona o botão em foco.

| Teclas | Ação |
|---|---|
| Espaço, `M` | Reproduzir ou pausar, ativar ou desativar o mudo |
| `,` ou `<`, `.` ou `>` | Faixa anterior e próxima faixa |
| ↑ e ↓, ← e → | Ajustar o volume em 5 pontos percentuais, voltar ou avançar 5 segundos |
| `L`, `S`, `Q` | Repetir, embaralhar, abrir ou fechar a fila |
| `V`, `P`, `F` | Exibir vídeo, usar picture-in-picture, alternar tela cheia |
| `Z`, `X`, `C` | Copiar o link da mídia, abrir o anime, abrir o artista principal |
| `E`, `R`, `T` | Selecionar áudio, 480p ou 720p mantendo a posição da faixa atual |

### 2.7. Animes, artistas e busca

- [x] O [perfil do anime](../src/components/anime/index.tsx) abre a ficha automaticamente quando não há faixas. Usa dados da Anime News Network (ANN) e consulta o Jikan quando há um ID do MyAnimeList (MAL). Se faltar o ID, o [validador](../src/services/infra/Jikan/match.ts) exige um candidato único com o ano e um título ou sinônimo correspondente.
- [x] As [obras relacionadas](../src/components/anime/AnimeInformation.tsx) permanecem separadas em anteriores e próximas, inclusive quando não têm músicas. Mangás identificados abrem na ANN. Quando a API não retorna o nome, a interface exibe o ID.
- [x] O perfil atualiza o título da aba, a descrição e os metadados de Open Graph e Twitter. O cabeçalho mostra temporada e ano quando disponíveis.
- [x] As listas completas de anime e artista aparecem em ordem alfabética. No [perfil do artista](../src/components/artist/index.tsx), **Play all** respeita os filtros de intérprete, compositor e arranjador. Os créditos incluem links para integrantes dos grupos.
- [x] A [busca](../src/components/modals/SearchModal.tsx) preserva `/`, `?` e `#` na URL e sincroniza o campo com a rota. Os [agrupamentos](../src/components/card/GroupedSongs.tsx) distinguem animes de mesmo título pelo ID e tratam faixas sem artista principal.
- [x] A interface distingue carregamento, erro com opção de tentar novamente e lista vazia. Respostas atrasadas de outra rota deixam de substituir o perfil atual.

### 2.8. Season

- [x] A [consulta de temporadas](../src/services/infra/AniSong/AniSongApi.tsx) usa `/season_request` com ano e estação. A navegação foi testada após a remoção dos JSON locais.
- [x] A [página Season](../src/components/Season/index.tsx) grava a seleção na URL, inclusive ao abrir a estação atual. Voltar, avançar e compartilhar usam essa seleção. Anos fora do intervalo de 1900 a 2100 exibem orientação e encerram o carregamento.
- [x] O ano e a estação aguardam 450 ms após a última alteração antes de atualizar a URL e consultar a API. Voltar à seleção original durante essa espera evita uma chamada repetida. **Compartilhar** permanece visível e desativado enquanto a seleção diverge da URL ou o ano é inválido.

### 2.9. Recap

O [Recap](../src/components/recap/index.tsx) usa as escutas locais registradas pelo player. A data da reprodução determina o período, independentemente de quando o anime foi lançado.

| Período | Datas incluídas no horário local |
|---|---|
| Year | Janeiro a dezembro do ano escolhido |
| Winter | Janeiro a março |
| Spring | Abril a junho |
| Summer | Julho a setembro |
| Fall | Outubro a dezembro |
| Custom | Do início do primeiro dia ao fim do último, inclusive entre anos |

Cada resumo mostra reproduções, músicas distintas e tempo ouvido. O player registra uma escuta ao iniciar a reprodução e mede o tempo sem contar pausas nem saltos. Registros sem medição aparecem como estimativas pela duração conhecida. Também há períodos semanais, mensais e de todo o histórico, rankings, gráficos, comparação entre períodos, escutas recentes e exportação de imagem.

O resumo pode ser ordenado por número de reproduções, anime, artista, compositor, nome da música, tempo acumulado, duração ou última reprodução. As opções **Anime**, **Artista** e **Compositor** separam as músicas em listas com títulos. A seta inverte a ordem dos grupos. As músicas dentro de cada grupo ficam em ordem alfabética. Colaborações usam o crédito conjunto e as faixas sem crédito identificado aparecem no fim.

**Reproduzir tudo** e **Criar playlist** seguem a ordem exibida, com uma entrada por música. A criação sugere o nome do período no idioma atual e acrescenta um número se o nome já existir.

## 3. Situação dos sete itens do README original

Os sete itens do [README da main](https://github.com/43D/player/blob/b27a770/README.md) estão concluídos.

| Item | Situação | Comportamento atual |
|---|---|---|
| Tema claro | Implementado | Temas claro, escuro e do sistema. O último acompanha as mudanças do dispositivo. |
| Paginação das mais ouvidas | Concluída | A Home mostra as dez faixas mais ouvidas pelo usuário no ano e dá acesso à lista completa do período no Recap. |
| Desativar Discovery | Implementado | A alteração tem efeito imediato e evita a consulta das 50 músicas ao voltar para a Home. |
| Teclado e navegação | Implementado | Atalhos de reprodução, navegação, avanço e retorno de 5 segundos, vídeo e tela cheia. |
| Copiar o link da mídia | Implementado | **Copy media link** e `Z` copiam a fonte ativa. A troca de servidor ou qualidade mantém a posição de reprodução. |
| Guardar URLs das capas | Implementado | O player consulta o IndexedDB e busca a capa ausente na ANN mesmo sem visita prévia ao perfil. Usa o logotipo local se a consulta falhar. |
| Carregamento discreto | Implementado | Indicadores, ações desativadas enquanto faltam dados e nova tentativa após erros. |

## 4. Ajustes técnicos e de interface

- [x] A [barra do player](../src/components/player/PlayerController.tsx) preserva volume zero, começa em `00:00`, permite alternar tempo total e restante e usa a duração da mídia quando disponível. Os controles de vídeo acompanham a fonte ativa.
- [x] As [configurações](../src/components/modals/ConfigsModal.tsx) permitem ocultar títulos sem recarregar, escolher o tema e controlar o autoplay.
- [x] **Share** compartilha a URL da página. Se o navegador não oferecer a Web Share API, o [serviço de compartilhamento](../src/services/feedback.ts) oferece a cópia do link.
- [x] O menu dá acesso à [página About](../src/components/about/index.tsx). A busca e o menu móvel fecham ao navegar. Botões de ícone receberam nomes acessíveis.
- [x] As páginas reutilizam [estados de requisição](../src/components/RequestStatus.tsx), [consultas](../src/services/resources.ts), [cabeçalhos](../src/components/PageHeader.tsx) e o [aviso de partidas ranqueadas](../src/components/RankedAlert.tsx). As rotas de anime, artista, playlists, Recap e Season carregam sob demanda.
- [x] O [manifesto do PWA](../public/manifest.json) aponta para `/img/cover.jpg` com tipo `image/jpeg`. A validação do Edge passou em perfil temporário comum.
- [x] Os 55 avisos de lint da revisão inicial foram resolvidos. O build e os testes passaram também em uma instalação limpa.

## 5. Viabilidade das melhorias no site estático

A tabela distingue as melhorias implementadas das que ainda dependem de serviços externos.

| Recurso | Viabilidade e limites |
|---|---|
| Reordenar a fila e as playlists por toque ou teclado | Implementado com arraste e controles de posição. Em playlists, use a ordem original em **All**. |
| Compartilhar playlists | O compartilhamento por arquivo já funciona. Um link público para uma playlist atualizável exigiria armazenamento compartilhado. |
| Consultar playlists sem internet | Disponível após a primeira instalação do Service Worker no build de produção. |
| Reproduzir sem internet | Os dois modos salvam apenas áudio. Downloads automáticos têm limite configurável de 500 MiB por padrão. Os manuais e protegidos dependem da cota do navegador e ficam fora da limpeza automática. Veja o [guia de uso](../README.md#ouvir-sem-conexão). |
| Galeria e estatísticas públicas do anime | O [cliente Jikan](../src/services/infra/Jikan/JikanApi.tsx) já tem as duas consultas. As telas tratam ausência de ID, falhas e limites de requisições. As estatísticas da API descrevem o anime e são independentes das escutas locais. |
| Consultar um ano inteiro | Implementado na Season com uma pausa entre as chamadas e cache temporário. |
| Consultar todos os anos ou obras sem data ou músicas | A consulta de Season cobre músicas de uma estação. É preciso verificar se outro serviço cobre os casos restantes. |
| Prévias de links compartilhados | O perfil atualiza as metatags no navegador. A prévia externa depende de como cada serviço interpreta JavaScript e URLs com `#`. |
| Recap local | Implementado com os registros de reprodução e as músicas salvas no IndexedDB. |
| Sincronização entre dispositivos ou ranking global | Exige um serviço compartilhado ou API própria. |

Na verificação de 17/12/2026, as consultas a `/v1/anime/1/pictures` e `/v1/anime/1/statistics` em `jikan.lucashdo.com` responderam com HTTP 200 e `Access-Control-Allow-Origin: *`. A galeria retornou 14 registros. A amostra usou apenas o anime de ID MAL 1 e a origem anterior do GitHub Pages.

## Testes de regressão

Na revisão anterior à execução do roadmap da candidata, os [32 testes automatizados](../tests/core.test.mjs) e os [nove cenários de interface](../tests/browser/player.spec.mjs) passaram em 18/12/2026. Os cenários usam perfis temporários, catálogo de teste e áudio gerado em memória no Edge e Firefox no Windows e no Chromium e Firefox no Ubuntu. A tabela preserva os testes da revisão anterior.

| Cenário | Problema inicial | Resultado após a correção |
|---|---|---|
| Adicionar duas faixas pela fila | A fila só permitia salvar a sequência completa. | A faixa atual criou uma playlist. A outra foi adicionada à mesma playlist. Fechar a fila preservou a sequência original. |
| Trocar o idioma durante a reprodução | A interface só estava disponível em inglês. | O áudio continuou tocando e os filtros foram mantidos. O idioma escolhido persistiu após recarregar. |
| Ordenar o Recap por compositor e inverter os grupos | Faltavam os agrupamentos por crédito. | A fila e a playlist criada seguiram a sequência das faixas exibidas. |
| Abrir a fila e navegar para a Home | A fila aparecia vazia e escondia a nova página. | A fila exibiu as faixas e fechou ao navegar. A música continuou tocando. |
| Recarregar com autoplay desligado | Os IDs voltavam sem uma fonte de mídia. | A faixa voltou em pausa e o botão Play iniciou a reprodução. |
| Selecionar 480p e tocar a faixa 25 de `/anime/13` | A ausência de MQ gerava uma requisição a `/null` e uma escuta indevida. | O player abriu o arquivo HQ disponível e registrou uma única escuta. |
| Tocar uma playlist com as faixas 26 e 25 | A página de detalhes invertia a ordem do cartão. | Cartão, detalhes e backup preservaram 26 → 25. |
| Escolher Composer em `/artist/261` e usar Play all | O filtro mostrava 7 faixas e a fila recebia 79. | A fila recebeu as mesmas 7 faixas exibidas. |
| Buscar `Fate/stay night` | A barra criava um segmento de rota extra e causava erro 404. | A busca abriu os resultados no desktop e na tela móvel. |
| Navegar de `/anime/13` para `/anime/5358` | A ficha mantinha dados de Cowboy Bebop e consultava relacionados sem IDs. | Namakura Gatana abriu com os dados da ANN e o aviso de que não havia músicas. |
| Mudar Winter para Spring em `/season/2024/Winter` | O compartilhamento mantinha o link de Winter. | A chamada interceptada incluiu o título e a URL de Spring. Voltar restaurou a seleção anterior. |
| Informar o ano 1880 em Season | O carregamento continuava após o aviso. | A orientação apareceu e a consulta foi suspensa até a correção do ano. |
| Desativar Discovery e recarregar a Home | A página ficava vazia e ainda consultava 50 músicas. | O bloco sumiu imediatamente, as playlists continuaram acessíveis e não houve nova consulta. |

Também passaram a importação nos três modos, a confirmação da limpeza de dados, a cópia do link ativo, a tela cheia e o picture-in-picture. Os testes com falhas simuladas verificaram a troca de servidor, o avanço para a faixa seguinte e o encerramento das tentativas com repetição ligada. Foram exercitados os controles da Media Session no navegador e os dois casos de autoplay, permitido e bloqueado.

## Desenvolvimento local

A revisão usou Node.js 26 e npm. Na raiz do projeto, execute `npm ci` e depois `npm run dev`. O Vite serve o site na raiz `/`.

| Comando | Finalidade |
|---|---|
| `npm test` | Executar os testes de regressão automatizados |
| `npm run lint` | Verificar o código com Oxlint |
| `npm run build` | Verificar os tipos e gerar o site estático em `dist/` |
| `npm run test:browser` | Testar o último build com Playwright |
| `npm run preview` | Conferir o build de produção localmente |

Antes dos testes de navegador, use `npx playwright install firefox` no Windows com Edge ou `npx playwright install --with-deps chromium firefox` no Linux. Execute `npm run build` antes de `npm run test:browser`. O Playwright inicia o preview na porta 4189.

## Publicação manual

O comando `npm run deploy` dispara `npm run build` pelo `predeploy` e publica `dist/` no GitHub Pages. O Vite usa a base `/`, gera o Service Worker e copia o [CNAME](../public/CNAME) para preservar o domínio [player.43d.dev.br](https://player.43d.dev.br/). Esse comando fica fora do fluxo de validação e do GitHub Actions.

[Site publicado](https://player.43d.dev.br/) · [Licença CC BY-NC-SA 4.0](../LICENSE)
