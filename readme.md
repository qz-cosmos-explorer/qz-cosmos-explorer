# QZ Cosmos Explorer — primeira versão

Aplicativo web instalável (PWA), com interface responsiva e identidade visual futurista.

## O que já está implementado
- Navegação por Início, Céu, Espaço, Galeria e AstroTour.
- Busca de cidades com geocodificação Open-Meteo.
- Previsão atual e horária, nuvens, umidade, vento e precipitação.
- Índice orientativo de potencial meteorológico para observação.
- Integração com a publicação APOD atual da NASA (com fallback).
- Atalhos para NASA Eyes, incluindo Voyager 1.
- Galeria QZ Cosmos com 20 fotos (`assets/galeria`): `nome.webp` é a foto ampliada e `nome-mini.webp` a miniatura 4:5. Títulos e datas ficam em `index.html`.
- Galeria NASA com 18 imagens reais dos telescópios James Webb, Nancy Grace Roman e Hubble (`assets/nasa`), no mesmo padrão de arquivos. Crédito e página de origem ficam em `data-credit` e `data-source`, em `index.html`.
- Fundo espacial em todas as telas (`assets/fundo`): uma imagem para telas verticais e outra para horizontais, com película escura e vinheta aplicadas em `styles.css` (`.stars`).
- Atalho para Instagram @qzcosmos.
- Manifest, service worker e fluxo de instalação PWA.

## Como testar
1. Extraia o ZIP.
2. Publique a pasta em um host HTTPS (por exemplo, GitHub Pages, Netlify ou Cloudflare Pages).
3. Abra o endereço no Android/Chrome ou iPhone/Safari.
4. Android: menu do navegador → Instalar aplicativo / Adicionar à tela inicial.
5. iPhone: Compartilhar → Adicionar à Tela de Início.

Para testar localmente, sirva a pasta por um servidor HTTP. Abrir `index.html` diretamente como arquivo não habilita service worker nem instalação PWA.

## Próximas etapas para produção
- Adicionar painel administrativo seguro para cadastrar fotografias autorais do QZ Cosmos.
- Validar o schema e a disponibilidade da API APOD da NASA em produção; o endpoint pode mudar.
- Revisar links e experiência dos simuladores em diferentes dispositivos.
- Adicionar ícones PNG finais e identidade oficial em vetor.
- Configurar domínio, hospedagem HTTPS, analytics com consentimento e política de privacidade.
- Melhorar o índice de observação com previsão horária, fase/iluminação lunar, altitude, poluição luminosa e transparência quando houver fontes de dados confiáveis.

## Fontes externas
- NASA Eyes: https://science.nasa.gov/eyes/
- NASA APOD: https://science.nasa.gov/wp-json/wp/v2/apod-basic
- Open-Meteo Geocoding: https://open-meteo.com/en/docs/geocoding-api
- Open-Meteo Forecast: https://open-meteo.com/en/docs

## Observação importante
O índice de observação é uma estimativa didática baseada em variáveis meteorológicas; não é uma medição astronômica certificada. O app ainda é um protótipo funcional e precisa ser publicado em HTTPS para ser instalado como PWA.
