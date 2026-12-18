# Anime Song Player

Ouça aberturas, encerramentos e músicas de cena de animes. Descubra faixas por temporada, monte playlists e acompanhe o que você mais ouviu.

[Abrir o site publicado](https://player.43d.dev.br/) · [Novidades](./docs/changelog.md) · [Roadmap da candidata](./docs/ROADMAP-RC.md)

> **Candidata à produção em revisão.** O site publicado pode estar em uma versão anterior. Na [execução de 18/12/2026](https://github.com/43D/player/actions/runs/50293187110/job/155128243439), 17 dos 18 testes de interface passaram. O teste de retomada após perda de conexão falhou no Firefox. A publicação no GitHub Pages é manual.

## Como usar

| Para | No player |
|---|---|
| Encontrar músicas | Pesquise por anime, faixa, artista ou compositor. Em **Temporada**, escolha uma estação ou o ano inteiro. |
| Montar uma playlist | Adicione as faixas à **Fila**, arraste para ordenar e escolha **Salvar como playlist**. Também é possível criar uma playlist a partir de um grupo de resultados. |
| Rever as músicas que você mais ouviu | Na página inicial, escolha **Abrir resumo**. Selecione um período, compare escutas ou crie uma playlist na ordem exibida. |
| Personalizar a interface | Em **Configurações**, escolha idioma, tema, cor de destaque, filtros padrão e a ordem das seções da página inicial. |

A interface está disponível em português brasileiro, inglês e espanhol. Na primeira visita, o player usa as preferências de idioma do navegador.

## Seus dados e backups

**Mudança de domínio** · Os links antigos redirecionam para [player.43d.dev.br](https://player.43d.dev.br/), mantendo a página selecionada. O navegador armazena os dados de cada origem separadamente. Para trazer sua biblioteca do endereço anterior, restaure no novo domínio um backup exportado na origem antiga.

O player guarda playlists, fila, preferências e histórico neste navegador. **Antes de limpar os dados do site ou trocar de dispositivo**, abra **Configurações → Dados e backups → Backup completo** e guarde o arquivo JSON.

- **Restaurar backup** mescla músicas, playlists e histórico. Ao restaurar uma cópia completa, a fila e as configurações salvas no arquivo substituem as atuais após a confirmação.
- **Importar do SuperPlayer** recupera músicas e playlists da versão antiga no mesmo perfil de navegador e endereço do site. A fila antiga só é importada se a atual estiver vazia. O histórico de contagens antigo fica de fora.
- Para transferir apenas uma playlist, use **Exportar cópia** nos detalhes dela e **Importar playlist** na página **Playlists**.

Após o primeiro carregamento e a instalação do Service Worker, você pode reabrir a interface e consultar playlists e histórico sem conexão. A reprodução depende da internet. Os backups guardam as referências aos arquivos de áudio e vídeo.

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
