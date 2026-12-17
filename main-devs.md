# Anime Song Player · Diferenças entre main e devs

Revisão de 17/12/2026 · [main em b27a770](https://github.com/43D/player/tree/b27a770a3fb4453ca3f7e7f4c1d11baf18327e21) · [devs em 3921d00](https://github.com/43D/player/tree/3921d009243af6f702fbe3d3091d7d4e6b43eed1) · [Diferenças](https://github.com/43D/player/compare/b27a770...3921d00)

O [diff completo](./main-devs.diff) registra as mudanças nos 132 arquivos entre os commits acima. Alterações locais posteriores aparecem nesta análise quando identificadas. A comparação usa o [README](https://github.com/43D/player/blob/b27a770/README.md), o [changelog](https://github.com/43D/player/blob/b27a770/changelog.md), a leitura do código e os testes locais da `devs`.

## Decisões de escopo

| Área | Decisão | Consequência para a refatoração |
|---|---|---|
| Banco de dados | Viabilidade em aberto | Avaliar a conversão de `SuperPlayer` para `ASP` separadamente. A mudança de estrutura impede assumir que todos os dados são compatíveis. |
| Configurações | Migração aprovada | Converter preferências locais independentemente da decisão sobre o banco. |
| Histórico antigo | Perda aceita | O sistema de contagem vai mudar. As escutas antigas podem ficar de fora e a nova contagem pode começar do zero. |
| Publicação | Suspensa durante os testes | Os scripts `predeploy` e `deploy` foram removidos temporariamente por segurança. Manter a publicação desativada nesta fase. |
| Catálogos locais | Remoção intencional | My Songs, animes encontrados, artistas encontrados, compositores e arranjadores saem do produto, junto com seus menus e paginação. |
| Recap | Aguardar instruções | Será redesenhado do zero. Adiar a página, a paginação, os rankings, os filtros e a definição de como apresentar as escutas na Home. |
| Destaques da Home | Encerrados | O vídeo do YouTube e o destaque de Maaya Sakamoto eram anúncios temporários. |
| Season | Usar a API | Os JSON locais de temporadas serão excluídos. A cobertura depende dos dados disponíveis nas APIs externas. |
| Infraestrutura | Site estático | Analisar cada melhoria considerando o navegador e as APIs externas disponíveis. Qualquer dependência de backend próprio requer uma decisão separada. |

As caixas abaixo indicam trabalho em aberto. A seção 5 avalia ideias opcionais e seus limites técnicos.

## 1. Ajustes prioritários

### 1.1. Build, configurações e dados

O commit `3921d00` continha um `;` isolado em [index.css](https://github.com/43D/player/blob/3921d00/src/styles/index.css#L14). A correção já está no arquivo local. Os dois projetos TypeScript e o build de produção do Vite em memória passaram com essa alteração. O arquivo `main-devs.diff` reflete apenas os commits.

- [ ] **Uniformizar a pasta de temporadas.** O Git registra `src/components/Season/index.tsx`, enquanto [RoutesApp](https://github.com/43D/player/blob/3921d00/src/route/RoutesApp.tsx#L8) importa `season`. Registrar a mudança de caixa no Git e verificar o build em sistema que distingue maiúsculas de minúsculas.
- [ ] **Migrar as configurações.** Ler [`config` na main](https://github.com/43D/player/blob/b27a770/src/db/StorageLocal.tsx) ao inicializar [`configs` na devs](https://github.com/43D/player/blob/3921d00/src/main.tsx). Preservar preferências já válidas da versão nova, manter tema e repetição, converter volume de 0–1 para 0–100, `streaming` de `0/480/720` para `AQ/MQ/HQ` e servidores de `NA1/NA2/EU1` para `ANW/ANE/EU1`. Aplicar os padrões atuais aos campos ausentes ou inválidos.
- [ ] **Proteger a limpeza de dados.** Em [ConfigsModal](https://github.com/43D/player/blob/3921d00/src/components/modals/ConfigsModal.tsx#L30-L44), pedir confirmação, limitar a limpeza às chaves do player e aguardar o IndexedDB antes de recarregar. Hoje `localStorage.clear()` também afeta outros dados da mesma origem.

**Avaliação pendente da migração do banco.** Comparar [SuperPlayer v10](https://github.com/43D/player/blob/b27a770/src/db/DBConfig.tsx) com [ASP v1](https://github.com/43D/player/blob/3921d00/src/services/database/DexieDB.tsx). Verificar se é possível recuperar músicas e playlists com os IDs e a ordem originais. A fila antiga está no `localStorage` e sua recuperação depende da disponibilidade das músicas referenciadas. O histórico agregado e os quatro catálogos removidos ficam fora dessa avaliação. A importação manual de backups de playlists continua independente dessa decisão.

### 1.2. Reprodução, fila e registros da versão nova

- [ ] **Restaurar a escolha de uma qualidade disponível.** [A main](https://github.com/43D/player/blob/b27a770/src/components/Media/DisplayMedia.tsx#L69-L103) tenta outra fonte quando falta áudio, 480p ou 720p. Na [devs](https://github.com/43D/player/blob/3921d00/src/components/player/Player.tsx#L74-L97), tratar arquivos nulos e URLs completas de backups antigos. Nunca requisitar `/null`, `/undefined` ou `invalid_asp`.
- [ ] **Recuperar falhas de reprodução.** Tentar outros servidores disponíveis, informar o problema e avançar se todos falharem. Tratar rejeições de `play()`, inclusive bloqueio de autoplay. Prevenir tentativas infinitas com fila em repetição.
- [ ] **Corrigir a retomada da fila.** Com autoplay desligado, restaurar a faixa e os metadados em pausa e permitir Play manual. Com autoplay ligado, tratar a restrição do navegador. Não apagar a fila ao tentar tocar uma coleção vazia ou ainda em carregamento.
- [ ] **Sincronizar a fila e o player.** Em [UniqueNumberList](https://github.com/43D/player/blob/3921d00/src/services/queue/UniqueNumberList.tsx#L81-L100), manter a faixa atual ao embaralhar inclusive nas posições 0 e 1. Persistir a nova ordem sem reiniciar a música. Ao remover a última ou limpar, parar a mídia, zerar a barra e limpar metadados e faixa salva.
- [ ] **Corrigir registros inválidos na versão nova.** Hoje uma tentativa de reprodução com erro pode gerar uma escuta. Evitar registros de falhas e listas vazias. As [consultas agregadas de playlists](https://github.com/43D/player/blob/3921d00/src/services/database/useDexieDB.tsx#L78-L100) leem `listened` em vez de `listenedPlaylist`. A regra definitiva de contagem fica para a próxima especificação.
- [ ] **Unificar a ordem das playlists.** O cartão usa `songsCollections`, enquanto a tela de detalhes usa o resultado de `anyOf`. Reconstituir a sequência original, sinalizar músicas ausentes e usar a mesma ordem nos dois botões Play.

## 2. Diferenças funcionais em relação à main

### 2.1. Páginas e navegação

Comparação entre as [rotas da main](https://github.com/43D/player/blob/b27a770/src/routes/routes.tsx) e as [rotas da devs](https://github.com/43D/player/blob/3921d00/src/route/RoutesApp.tsx#L29-L44). As cinco rotas abaixo exibiram 404 durante o teste. A tabela registra a decisão para cada uma.

| Rota | Situação |
|---|---|
| `/song` | My Songs removida. |
| `/anime` | Catálogo removido. Manter o perfil `/anime/:idAnime`. |
| `/artist` | Catálogo removido. Manter o perfil `/artist/:idArtist`. |
| `/creator` | Catálogo de compositores e arranjadores removido. Manter os créditos e links nas faixas. |
| `/listened` | Recap em espera. O menu ainda leva ao 404. Aguardar as instruções para a nova versão. |

### 2.2. Home

- [ ] **Recuperar o bloco de playlists.** A [Home anterior](https://github.com/43D/player/blob/b27a770/src/components/Home.tsx#L43-L64) mostrava até nove playlists e um atalho para a lista completa. A [Home nova](https://github.com/43D/player/blob/3921d00/src/components/index.tsx) monta apenas o Discovery. Conectar `FeedPlaylist` aos dados de playlists e tratar a lista vazia.

O antigo Top 10 fica em espera junto com o Recap. O vídeo e o atalho promocional de Maaya Sakamoto encerraram seu período de exibição.

### 2.3. Fila de reprodução

- [ ] **Construir a tela da fila.** [QueueList](https://github.com/43D/player/blob/3921d00/src/components/player/QueueList.tsx) está vazio. Trazer de volta faixa, artista, anime, destaque da atual, toque por posição preservando o restante, remoção e acesso ao perfil do anime. Mostrar estado vazio e refletir as alterações imediatamente.
- [ ] **Fechar a fila ou vídeo ao navegar.** Hoje uma nova rota pode carregar atrás do painel aberto e ficar invisível. Manter a reprodução ativa ao mudar de página.
- [ ] **Expor ações da fila já previstas.** Ligar “Tocar a seguir” e “Limpar fila” aos eventos `addAfterCurrent` e `clearQueue`. Conferir o estado quando a música já está na fila.

### 2.4. Playlists e arquivos

- [ ] **Excluir playlist com confirmação.** Repor a ação do cartão, atualizar a listagem e definir o tratamento do histórico da playlist removida.
- [ ] **Remover música da playlist.** Conectar `removeSongFromPlaylist` ao menu da faixa na tela de detalhes em todos os agrupamentos. Atualizar a lista e a contagem.
- [ ] **Exportar `.playlist.json`.** Ligar o botão [Backup](https://github.com/43D/player/blob/3921d00/src/components/playlist/playlist-edit/index.tsx#L155-L161) e manter o [formato anterior](https://github.com/43D/player/blob/b27a770/src/components/Playlist.tsx#L139-L157) com `playlist` e `songs`, ordem e metadados.
- [ ] **Importar backups antigos e novos.** Ligar [Import Playlist](https://github.com/43D/player/blob/3921d00/src/components/playlist/index.tsx#L60-L67), validar arquivo, exibir título e quantidade, preservar as [três opções de conflito](https://github.com/43D/player/blob/b27a770/src/components/Home/HomePlaylist.tsx#L86-L184) de criar com outro nome, mesclar sem duplicar e substituir. Tolerar ausência de `songLength`, `linked_ids` e capa em arquivos anteriores.
- [ ] **Editar playlist.** O lápis ainda não executa ação. Definir a edição de nome e capa, validar título vazio, avisar sobre duplicatas e só confirmar a inclusão de música após a gravação.

### 2.5. Controles externos

- [ ] **Restaurar os controles do sistema e de fones.** Repor as ações [Play, Pause, Previous Track e Next Track](https://github.com/43D/player/blob/b27a770/src/App.tsx#L221-L237) da Media Session. A `devs` preenche metadados, mas não registra essas ações.

### 2.6. Atalhos de teclado

- [ ] **Restaurar os atalhos já conectados na main.** Espaço, vírgula, ponto, ↑, ↓, M, L, S, V, Q, Z, X, C, E, R e T. Cobrem reprodução, troca de faixa, volume, mudo, repetição, embaralhamento, vídeo, fila, link, perfis e qualidade. Evitar disparos em campos editáveis. Reconciliar `,` e `.` com `<` e `>` exibidos na ajuda.

### 2.7. Animes, artistas e busca

- [ ] **Restaurar a ficha de anime sem faixas.** Abrir as informações automaticamente quando a busca retornar vazia. Usar o nome, ano, tipo, episódios e demais dados disponíveis na ANN quando não houver ID do MyAnimeList. A [main](https://github.com/43D/player/blob/b27a770/src/components/Anime.tsx#L52-L112) também procurava por nome e ano. Manter o uso do ID direto quando disponível.
- [ ] **Manter todos os relacionados.** A [devs](https://github.com/43D/player/blob/3921d00/src/components/anime/index.tsx#L149-L167) descarta relacionados sem músicas no AniSongDB. Resolver esses nomes pela ANN, pular consultas com lista vazia e preservar a separação entre anteriores e próximos.
- [ ] **Restaurar os metadados do perfil.** Título da aba, descrição, imagem, URL, Open Graph e Twitter eram atualizados por anime na [main](https://github.com/43D/player/blob/b27a770/src/components/Anime.tsx#L281-L303). Repor também a temporada no cabeçalho quando houver informação.
- [ ] **Restaurar a ordenação por nome.** As listas completas e o Play All de anime e artista tinham ordem alfabética. Tornar a ordem visível e a ordem de reprodução consistentes.
- [ ] **Recuperar membros de grupos musicais.** A [main](https://github.com/43D/player/blob/b27a770/src/components/Artist.tsx#L78-L99) procurava o nome também em `members`. Verificar nomes, filtros e links para integrantes. Tratar músicas sem artista principal.
- [ ] **Restaurar a mensagem de busca sem resultados.** Diferenciar lista vazia, erro de rede e busca ainda em andamento. Estender a mesma distinção aos filtros de artista e temporada.

### 2.8. Season

A [main](https://github.com/43D/player/blob/b27a770/src/components/Season/index.tsx) lia arquivos locais. A [devs](https://github.com/43D/player/blob/3921d00/src/services/infra/AniSong/AniSongApi.tsx#L74-L83) consulta `/season_request` com uma estação e um ano.

- [ ] **Remover os 372 arquivos de temporadas em `public/json`.** A revisão do código não encontrou leituras dessa pasta em `src`. Verificar a navegação por temporada após a exclusão. Os arquivos JSON de backup de playlists, o manifesto e os dados da página 404 têm outras finalidades.
- [ ] **Sincronizar temporada e URL.** Atualizar o endereço ao mudar ano ou estação, respeitar voltar e avançar e compartilhar a seleção correta. Um ano inválido deve encerrar o carregamento e exibir orientação.

Consultas de todos os anos, ano inteiro, títulos sem estação ou sem data e animes sem faixas são diferenças históricas. A viabilidade de cada consulta depende das APIs, conforme a seção 5.

## 3. Situação dos sete itens do README original

| Item | Situação na devs | Critério para concluir |
|---|---|---|
| Tema claro | Pendente | Oferecer tema claro, escuro e preferência do sistema. Persistir a escolha e adaptar as cores fixas. |
| Paginação das mais ouvidas | Em espera | Reavaliar após receber a especificação do novo Recap. |
| Desativar Discovery | Parcial | A opção é salva. Aplicar a mudança imediatamente, evitar a chamada das 50 músicas quando desativada e manter conteúdo útil na Home. |
| Teclado e navegação | Pendente | Repor os atalhos antigos e completar ← e → para voltar ou avançar 5 segundos, P para picture-in-picture e F para tela cheia. Validar a [ajuda de teclado](https://github.com/43D/player/blob/3921d00/src/components/modals/KeysModal.tsx) e remover percentuais antigos. |
| Copiar o link da mídia | Caso básico implementado | [Get link](https://github.com/43D/player/blob/3921d00/src/components/player/Player.tsx#L157-L160) já lê a fonte ativa. Impedir cópia vazia ou inválida, dar retorno e conferir o endereço após troca de servidor ou qualidade. A preferência é para a próxima música. |
| Guardar URLs das capas | Parcial | O perfil grava e o player consulta o Dexie. Cobrir faixas cujo perfil nunca foi aberto, evitar buscas redundantes e impedir que uma URL vazia sobrescreva uma capa válida. |
| Carregamento discreto | Parcial | Há indicadores em várias telas. Proteger Play e outras ações dependentes de dados, mostrar erro e nova tentativa no Discovery e ignorar respostas antigas após mudança de rota. |

## 4. Finalizar e corrigir a refatoração da devs

- [ ] **Evitar dados de outro perfil.** Limpar título, links, resultados, relacionados e dados de Jikan na troca de ID. Validar parâmetros, tratar XML sem `Vintage` e impedir que uma resposta atrasada substitua a atual.
- [ ] **Corrigir busca e agrupamentos.** Codificar termos com `/`, `?` e `#`, tratar entrada vazia e sincronizar o campo com a URL. Preservar grupos com o mesmo nome em inglês usando o ID do anime. Evitar acessar `artists[0].id` sem verificar se há artistas.
- [ ] **Alinhar o Play All com o filtro de artista.** Tocar a seleção visível ou explicitar a ação de tocar a discografia inteira. Os filtros de intérprete, compositor e arranjador já existem.
- [ ] **Revisar compartilhamento.** Oferecer cópia do link da página quando a Web Share API não estiver disponível. Diferenciar o link de navegação do link direto de mídia do player.
- [ ] **Finalizar configurações e barra.** Aplicar “ocultar títulos” sem recarregar, preservar volume zero, iniciar o relógio em 00:00, usar a duração da mídia quando disponível e proteger a barra contra duração zero. Vincular controles de vídeo à fonte em reprodução e tratar navegadores sem suporte a PiP ou tela cheia.
- [ ] **Resolver `/about`.** A rota mostra somente `AbaoutIndex`. Publicar conteúdo e acesso pelo menu ou retirar a rota até que seja útil.
- [ ] **Revisar o layout móvel e a acessibilidade.** Conferir espaço ocupado pelas barras fixas, foco nos modais, nomes acessíveis nos botões de ícone, navegação por teclado e consistência do idioma.
- [ ] **Consolidar código repetido.** Reutilizar agrupamentos, compartilhamento, carregamento e alerta de partidas ranqueadas do AMQ. Limpar intervalos ao mudar de página e evitar gravações concorrentes e eventos perdidos ao abrir o Dexie.
- [ ] **Revalidar integrações.** Testar os novos caminhos de proxy do Discord, em especial `/anisong` e `/jikan`. Conferir instalação do PWA e corrigir o caminho e o tipo de arquivo da captura no [manifesto](https://github.com/43D/player/blob/3921d00/public/manifest.json). O arquivo `sw.js` está comentado nas duas versões.
- [ ] **Preparar os testes da refatoração.** Revisar os 55 avisos apontados pelo lint, incluir testes de regressão e verificar o build em ambiente limpo. Atualizar README e changelog com as decisões de escopo. Manter os scripts de publicação suspensos.

## 5. Viabilidade das melhorias no site estático

O projeto usa arquivos estáticos, APIs externas e armazenamento no navegador. As avaliações abaixo separam o que pode ser feito localmente do que depende de um serviço externo. São possibilidades para avaliar, sem compromisso de implementação.

| Recurso | Viabilidade | Dependências e limites |
|---|---|---|
| Reordenar fila e playlists por toque ou teclado | Viável no navegador | Regravar a sequência de IDs no Dexie e manter a faixa em reprodução. |
| Compartilhar playlists por arquivo | Viável no navegador | Gerar e ler o JSON localmente. Um link público persistente para uma playlist mutável exigiria armazenamento compartilhado. |
| Consulta de playlists sem internet | Viável para dados já salvos | O IndexedDB preserva os dados locais. Para reabrir o aplicativo offline, é preciso garantir que a interface também esteja disponível em cache. |
| Reprodução sem internet | Depende das fontes de mídia | Avaliar permissão de armazenamento, acesso aos arquivos, espaço disponível e suporte do navegador. Guardar URLs de capas e músicas não armazena os arquivos. |
| Galeria de anime | Viável com a API externa testada | [getAnimePictures](https://github.com/43D/player/blob/3921d00/src/services/infra/Jikan/JikanApi.tsx#L34) retornou URLs de imagens para o ID MAL 1. Tratar ausência de ID, falhas e limites de requisições. |
| Estatísticas públicas do anime | Viável com a API externa testada | [getAnimeStatistics](https://github.com/43D/player/blob/3921d00/src/services/infra/Jikan/JikanApi.tsx#L32) retornou dados de status e notas. Esses dados descrevem o anime e são independentes das escutas do player. |
| Season de um ano inteiro | Possível com os resultados das quatro estações | Avaliar volume, limites e deduplicação por ID. A união pode deixar de fora títulos sem estação. |
| Todos os anos, obras sem data ou sem músicas | Depende de cobertura externa | O endpoint atual retorna músicas de uma estação. Verificar se outro endpoint permite essas consultas antes de propor a interface. Evitar baixar o histórico temporada por temporada. |
| Título e imagem da página compartilhada | Parcialmente viável | O navegador pode atualizar o título e as metatags. As prévias externas por anime dependem de como o serviço lê URLs com `#` e JavaScript. Se necessário, avaliar páginas HTML geradas no build para URLs próprias. |
| Recap local | Em espera | Consultas por data podem usar os eventos locais do Dexie. O escopo e a regra de contagem dependem de instruções futuras. |
| Sincronização automática entre dispositivos ou ranking global | Exige serviço compartilhado | Os dados do navegador ficam no dispositivo. Uma funcionalidade entre usuários ou dispositivos precisaria de um serviço externo compatível ou de uma API própria. |

Em 17/12/2026, as consultas HTTP a `/v1/anime/1/pictures` e `/v1/anime/1/statistics` no host configurado `jikan.lucashdo.com` responderam com status 200 e `Access-Control-Allow-Origin: *`. A galeria retornou 14 registros. A verificação usou a origem `https://43d.github.io` e uma amostra de um anime. A disponibilidade dos serviços pode mudar.

## Evidências para testes de regressão

Os casos foram executados no Edge com perfil temporário, em uma cópia de teste da `devs` gerada sem minificação de CSS. O código da aplicação e os dados reais do usuário foram preservados. Os resultados de APIs externas podem mudar.

| Como reproduzir | Resultado observado |
|---|---|
| Tocar uma faixa, abrir Queue e navegar para Home | A fila não mostra as músicas e a nova página fica escondida até fechar o painel. |
| Tocar uma música, recarregar com autoplay desligado e apertar Play | O Dexie conserva os IDs, mas áudio e vídeo permanecem sem fonte. |
| Selecionar 480p e tocar a faixa 25 de `/anime/13` | O arquivo MQ estava ausente. O player requisitou `/null`, a reprodução falhou e uma escuta foi gravada. |
| Criar uma playlist e inserir as faixas 26 e 25 nessa ordem | O cartão tocou 26 → 25 e a página interna tocou 25 → 26. |
| Abrir `/artist/261`, escolher Composer e pressionar Play All | A tela mostrou 7 músicas e o player recebeu 79. |
| Pesquisar `Fate/stay night` pela barra | A barra criou um segmento extra na rota e o site mostrou 404. |
| Ir de `/anime/13` para `/anime/5358` sem recarregar | A ficha de Namakura Gatana manteve o título e o MAL de Cowboy Bebop. A consulta de relacionados sem IDs retornou HTTP 422. |
| Abrir `/season/2024/Winter`, mudar para Spring e compartilhar | A chamada de compartilhamento recebeu o título de Spring e o link de Winter. O teste interceptou a chamada sem enviar nada. |
| Abrir `/season/1880/Winter` | O aviso de ano inválido aparece com o indicador de carregamento permanente. |
| Desativar Discovery e recarregar a Home | O bloco continuou visível até recarregar. Depois a Home ficou vazia e ainda requisitou 50 músicas. |

### O que já funciona no fluxo básico

O Discovery retornou 50 músicas. Foi possível ouvir áudio, buscar Cowboy Bebop, abrir o perfil e os relacionados, consultar músicas por temporada, filtrar a página de artista, criar uma playlist e adicionar músicas. O projeto já possui seleção de servidor e qualidade, controles de vídeo, persistência local, metadados de mídia e opções de configuração.

A verificação não cobriu todos os navegadores, dispositivos físicos, servidores, instalação do PWA, ambiente do Discord ou uma publicação real.
