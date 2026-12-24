<p align="center"><img src="docs/icon.png" width="96" alt="AMTV"></p>

# AMTV para TVs com Android TV e Google TV

[English](README.md) · **Português**

App **não oficial** para ouvir Apple Music na TV usando o controle remoto. Esta é uma versão modificada do
[AMTV, de megarohas](https://github.com/megarohas/apple-music-android-tv), testada numa TCL 65C6K (Google TV, Android 14).

> Projeto independente, sem vínculo com a Apple. É preciso ter assinatura do Apple Music. A música toca pelo player
> oficial da Apple na web (music.apple.com), sem burlar proteção nenhuma.

## O que muda em relação ao original

- Menu lateral com as seções da biblioteca, no lugar das abas de cima
- "Quem está ouvindo?": até quatro contas da Apple, cada uma com seus dados separados
- A música continua tocando quando você abre outro app
- Fila de músicas, letras maiores e busca com teclado próprio
- Ajustes de aleatório, repetição, qualidade do som, reprodução automática, timer e letras
- Telas que abrem mais rápido

A aba Rádio foi retirada. Os textos novos podem aparecer em inglês em alguns idiomas.

## Instalar

Você precisa de uma TV com **Android TV ou Google TV, Android 10 ou mais novo**. TVs com Roku não servem, e
as com Fire TV não foram testadas. Para conferir: Configurações → Sistema → Sobre.

1. No computador ou celular, baixe o **[amtv.apk](../../releases/latest/download/amtv.apk)**.
2. Passe o arquivo para a TV com um app como **LocalSend** ou **Send Files to TV**, ou com um pen drive.
3. Abra o arquivo na TV com um gerenciador de arquivos e escolha **Instalar**. Se a TV pedir, permita "fontes desconhecidas"
   para esse gerenciador (o caminho muda de uma TV para outra; procure por "fontes desconhecidas" nas configurações).
4. Abra o **AMTV** e entre com o seu ID Apple. A senha é digitada na página da própria Apple.

Se o AMTV original já estiver instalado, desinstale antes: os dois usam o mesmo identificador e assinaturas diferentes.

**Pelo computador (ADB):** `adb connect IP-DA-TV:5555` e depois `adb install amtv.apk`.

## Controle remoto

| Botão | O que faz |
|---|---|
| Setas | Andam pela tela. À esquerda da primeira coluna abre o menu lateral |
| OK | Toca ou abre |
| Segurar OK | Opções da música, do álbum ou da playlist |
| Voltar | Volta uma tela |
| OK na barra de progresso | Começa a avançar ou voltar com ← e → |

## Limites

- Qualidade de som da versão web da Apple: sem Lossless e sem Dolby Atmos.
- Não há atualização automática: para atualizar, instale o APK novo por cima.

## Licença

[MIT](LICENSE), a mesma do projeto original. Copyright (c) 2026 megarohas. Veja também o [NOTICE](NOTICE).
Apple e Apple Music são marcas da Apple Inc.
