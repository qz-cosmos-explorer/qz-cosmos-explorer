# QZ Cosmos Explorer — atualização 2026

Aplicativo web estático instalável (PWA), preparado para publicação em GitHub Pages, Netlify ou qualquer hospedagem HTTPS. Não exige etapa de build nem variáveis de ambiente.

## Estrutura

- `index.html` — estrutura das telas, navegação, galerias e conteúdo editorial.
- `styles.css` — identidade visual, componentes e responsividade.
- `app.js` — navegação, PWA, NASA APOD, Open-Meteo, ephemeris, filtros e compartilhamento.
- `sw.js` — cache offline dos recursos essenciais e estratégia de atualização.
- `manifest.webmanifest` — metadados de instalação PWA.
- `assets/` — logotipos, ícones, fundos e fotografias QZ Cosmos/NASA.

## Funcionalidades preservadas

- Navegação por Início, Céu, Espaço, Galeria (atalho na página inicial), Universo e AstroTour.
- Galerias QZ Cosmos e NASA, incluindo lightbox, navegação por teclado e gesto de deslizar.
- NASA APOD com fallback para a publicação oficial.
- Links para NASA Eyes: Sistema Solar, Voyager 1, Asteroids, Earth e Exoplanets.
- Previsão meteorológica Open-Meteo e busca de cidades.
- Instalação PWA e cache de recursos essenciais.

## Novidades

### O Céu Agora

- Localização por GPS/navegador e busca manual de cidade (Open-Meteo Geocoding).
- Coordenadas topocêntricas e horizontais (altitude e azimute) para planetas, Lua e catálogo de estrelas/objetos.
- Filtros por classe de objeto e por equipamento (olho nu, binóculos e telescópio).
- Horários previstos de nascimento e ocaso; horário do fim do crepúsculo astronômico.
- Fase, fração iluminada, idade aproximada e distância da Lua.
- Magnitudes planetárias calculadas para o instante; magnitudes de estrelas/DSOs são valores catalogados aproximados.
- A previsão meteorológica também é consultada quando a localização GPS é autorizada.

Os cálculos são realizados no navegador com **Astronomy Engine 2.1.19** (MIT), carregada pelo CDN jsDelivr. A documentação e os exemplos oficiais estão em https://github.com/cosinekitty/astronomy e https://www.npmjs.com/package/astronomy-engine.

### Universo

- Nova aba editorial com Sistema Solar, estrelas, galáxias, nebulosas, fenômenos e exploração espacial.
- Busca textual por tema.
- Curiosidade do dia com conteúdo editorial rotativo, fontes institucionais e compartilhamento.
- Geração local de cartão PNG vertical 4:5 para publicação/compartilhamento.
- Escala didática do Universo.

### Meteorologia

- Classificação em Excelente, Muito bom, Bom, Regular e Ruim.
- Inclui nebulosidade, umidade, vento, precipitação atual e probabilidade horária de chuva.
- O índice é meteorológico/orientativo; não mede transparência atmosférica, seeing, obstáculos nem poluição luminosa.

## Precisão e limitações conhecidas

- Planetas e Lua usam efemérides da Astronomy Engine, com coordenadas topocêntricas e correção de refração normal para a conversão horizontal.
- Estrelas e objetos de céu profundo usam coordenadas equatoriais J2000 de catálogo, tratadas como pontos fixos. Movimento próprio, paralaxe individual, variabilidade e dimensões angulares não são modelados para cada alvo.
- Centros de constelações são aproximações para posicionamento; uma constelação ocupa uma área extensa e pode cruzar o horizonte mesmo quando seu centro não está acima dele.
- Os filtros por equipamento usam magnitude aparente catalogada como critério simplificado. Não substituem magnitude limite do local, abertura/qualidade do instrumento, adaptação visual, seeing, transparência ou poluição luminosa.
- “Acima do horizonte” e “acima da altitude mínima orientativa” não garantem visibilidade real.
- A biblioteca de efemérides é carregada do CDN. A primeira consulta astronômica exige conexão com a internet; sem a biblioteca disponível, o restante do aplicativo continua utilizável, mas o cálculo do céu é informado como indisponível.
- A Curiosidade do Dia alterna diariamente entre um conjunto editorial local; não é uma consulta dinâmica à NASA. As fontes são links institucionais associados a cada texto.
- A imagem do cartão 4:5 usa uma imagem local da galeria NASA; o texto é atualizado para a curiosidade corrente.

## Publicação e teste

1. Extraia o ZIP e publique a pasta `qz-cosmos-explorer-main` na raiz do site.
2. Para GPS e PWA, use HTTPS (Netlify e GitHub Pages oferecem HTTPS).
3. Abra `index.html` em um navegador moderno. Em desenvolvimento local, use um servidor HTTP; não abra o arquivo diretamente por `file://`.
4. Android/Chrome: menu do navegador → Instalar aplicativo / Adicionar à tela inicial.

## Serviços externos

- Open-Meteo Geocoding: https://open-meteo.com/en/docs/geocoding-api
- Open-Meteo Forecast: https://open-meteo.com/en/docs
- Astronomy Engine: https://github.com/cosinekitty/astronomy
- NASA APOD: https://science.nasa.gov/solar-system/skywatching/
- NASA Eyes: https://science.nasa.gov/eyes/

## Privacidade

A localização é solicitada apenas quando o usuário toca em “Usar minha localização”. As coordenadas são usadas no navegador para cálculos astronômicos e consulta meteorológica; o projeto não possui backend próprio nem envia coordenadas para um servidor QZ Cosmos.
