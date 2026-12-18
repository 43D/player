# Anime Song Player

Ouça aberturas, encerramentos e músicas de cena de animes. Descubra faixas por temporada, monte playlists e acompanhe o que você mais ouviu.

[Abrir o site publicado](https://player.43d.dev.br/) · [Novidades](./docs/changelog.md) · [Roadmap da candidata](./docs/ROADMAP-RC.md)

> **Candidata à produção em revisão.** A retomada no Firefox foi corrigida e testada localmente após a [falha anterior no GitHub Actions](https://github.com/43D/player/actions/runs/50293187110/job/155128243439). A confirmação na CI continua pendente. A publicação é manual.

## Como usar

| Para | No player |
|---|---|
| Encontrar músicas | Pesquise por anime, faixa, artista ou compositor. Em **Temporada**, escolha uma estação ou o ano inteiro. |
| Montar uma playlist | Adicione as faixas à **Fila**, arraste para ordenar e escolha **Salvar como playlist**. Também é possível criar uma playlist a partir de um grupo de resultados. |
| Rever as músicas que você mais ouviu | Na página inicial, escolha **Abrir resumo**. Selecione um período, compare escutas ou crie uma playlist na ordem exibida. |
| Organizar a biblioteca | Acesse **Favoritas** e **Mídias offline** na barra de navegação. Ao editar uma playlist, escolha uma categoria ou fixe a lista na página inicial. Use as setas para mudar a ordem manual. |
| Encontrar novas músicas | Em **Descobertas**, ative **Com base no que ouvi** para receber até 50 sugestões e, se quiser, oculte as faixas já ouvidas. Na busca, salve uma pesquisa com a estrela ou compartilhe os filtros pelo link. |
| Controlar a reprodução | Em **Configurações → Reprodução**, escolha se o player deve pular faixas indisponíveis, retomar ao recuperar a conexão ou pausar o histórico. O temporizador também pode parar ao fim da faixa ou da fila. |
| Usar o teclado | Por padrão, **Espaço** pausa ou retoma a música após um clique. Se usar **Tab** para chegar a um botão, **Espaço** aciona esse botão. |
| Personalizar a interface | Em **Configurações → Aparência e idioma**, escolha o tema, a cor de destaque e o idioma. Os blocos **Filtros padrão** e **Seções da página inicial** permitem ajustar cada página. |

A interface está disponível em português brasileiro, inglês e espanhol. Na primeira visita, o player usa as preferências de idioma do navegador.

## Seus dados e backups

**Mudança de domínio** · Os links antigos redirecionam para [player.43d.dev.br](https://player.43d.dev.br/), mantendo a página selecionada. O navegador armazena os dados de cada origem separadamente. Para trazer sua biblioteca do endereço anterior, restaure no novo domínio um backup exportado na origem antiga.

O player guarda playlists, fila, preferências e histórico neste navegador. **Antes de limpar os dados do site ou trocar de dispositivo**, abra **Configurações → Dados e backups → Backup completo** e guarde o arquivo JSON.

- **Restaurar backup** mostra uma prévia das listas, músicas e conflitos antes de mesclar os dados. Escutas da mesma música no mesmo instante mantêm a medição mais longa. Uma cópia completa substitui a fila e as configurações após a confirmação, preservando a opção local de salvar mídia.
- **Importar do SuperPlayer** recupera músicas e playlists da versão antiga no mesmo perfil de navegador e endereço do site. A fila antiga só é importada se a atual estiver vazia. O histórico de contagens antigo fica de fora.
- Para transferir apenas uma playlist, use **Exportar cópia** nos detalhes dela e **Importar playlist** na página **Playlists**.

Em **Configurações → Dados e backups → Revisar armazenamento e faixas**, confira o tamanho estimado das categorias, as referências ausentes e as falhas de mídia. Revise as músicas sem vínculo antes de excluí-las. O player preserva músicas em playlists, favoritas, fila, histórico e cópias offline.

## Ouvir sem conexão

1. Abra o site enquanto estiver online para instalar a interface. Use o botão **Baixar áudio para ouvir offline** ao lado de uma música, na fila ou na barra de reprodução. Você pode salvar uma faixa sem iniciar a reprodução.
2. Em **Configurações → Mídias offline**, ative **Baixar áudio automaticamente ao reproduzir músicas ou vídeos**. Se já houver uma faixa tocando, o download começa na hora. Guarde apenas conteúdo que você tem permissão para armazenar.
3. Confira as faixas salvas em **Mídias offline** na navegação principal. Uma marca de verificação indica que a faixa está disponível neste navegador. Mesmo durante a exibição de vídeos, o player baixa apenas o arquivo de áudio separado. Se ele estiver ausente, o botão fica desativado.
4. Para manter uma faixa baixada automaticamente, toque na nuvem ao lado dela. O player protege a cópia existente sem baixar o áudio de novo.

### Espaço para downloads

- **Downloads automáticos** têm limite inicial de **500 MiB**. Em **Configurações → Mídias offline**, informe o novo valor em MiB e escolha **Aplicar limite**. Quando uma nova faixa precisa de espaço ou você reduz o limite, o player remove primeiro os downloads automáticos mais antigos. Desativar o salvamento automático interrompe os downloads automáticos em andamento e preserva os anteriores.
- **Downloads manuais e protegidos** dependem do espaço disponível no navegador. O player não impõe um limite a eles nem os remove na limpeza automática. As faixas salvas antes desta atualização ficam protegidas porque a versão anterior não registrava como tinham sido baixadas.
- **Mídias offline** e **Configurações** mostram quanto resta do limite automático e, quando o navegador informa a cota, uma estimativa do espaço livre para o site. A cota pode ser diferente do espaço livre no dispositivo. Use a seta circular para atualizar a estimativa.
- Para liberar espaço em **Configurações → Dados e backups**, selecione **Downloads automáticos** ou **Todos os downloads** e confirme a exclusão. A segunda opção inclui as faixas protegidas.

O salvamento pode consumir dados adicionais e depende de o servidor permitir a leitura e o armazenamento da mídia. Uma resposta parcial, bloqueada ou com `no-store` fica de fora. O navegador pode descartar dados locais. Os backups JSON guardam as referências às mídias e não incluem os arquivos de áudio ou vídeo.

## Desenvolvimento local

O projeto usa React, TypeScript, Vite, Bootstrap e Dexie sobre IndexedDB. A validação usa Node.js 26 e npm.

```sh
npm ci
npm run dev
```

Abra [localhost:5173/](http://localhost:5173/) ou a URL indicada pelo Vite. Para testar o modo offline, gere o build com `npm run build` e abra a versão servida por `npm run preview`.

### Verificações

```sh
npm test
npm run lint
npm run build
```

Para rodar os testes de interface, prepare os navegadores uma vez e execute `npm run test:browser` após o build. O Playwright inicia o servidor local na porta 4189.

| Ambiente | Preparação |
|---|---|
| Windows com Edge instalado | `npx playwright install firefox` |
| Linux | `npx playwright install --with-deps chromium firefox` |

O [GitHub Actions](./.github/workflows/checks.yml) executa as verificações em pushes e pull requests. O [deploy manual](./docs/main-devs.md#publicação-manual) é uma etapa separada.

## Documentação e créditos

- [Roadmap da candidata à produção](./docs/ROADMAP-RC.md) · Correções, validações e propostas futuras.
- [Histórico de mudanças](./docs/changelog.md) · Novidades da candidata e versões anteriores.
- [Comparação entre main e devs](./docs/main-devs.md) e [roadmap da refatoração](./docs/ROADMAP.md) · Decisões técnicas e testes anteriores.

O catálogo musical vem do [AniSong Database](https://anisongdb.com/). Os perfis de anime usam dados da [Anime News Network](https://www.animenewsnetwork.com/encyclopedia/) e do [Jikan](https://jikan.moe/).

© 2023 43D · [Licença CC BY-NC-SA 4.0](./LICENSE)
