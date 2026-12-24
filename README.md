# EJA | Precificação
Protótipo estático navegável para avaliação visual e de fluxo. A identidade visual e o minerador foram extraídos dos arquivos de identidade visual fornecidos. Tipografia Manrope local como alternativa às fontes oficiais não disponíveis no ambiente.

## Executar localmente

Com Python 3 instalado, a partir da pasta do repositório:

```bash
python3 -m http.server 8000 --directory dist
```

Acesse http://localhost:8000. Use o servidor a partir da raiz do domínio para que os caminhos dos arquivos funcionem.

## Uso
Abra a página, escolha Administrador ou Consultor e clique em "Preencher dados de demonstração". Não insira dados reais. A senha não é persistida nem verificada por um servidor. O tutorial é apresentado por usuário/perfil fictício. Modelos, projetos e simulações são armazenados localmente por CNPJ demonstrativo.

## Decisões do protótipo
- Administrador cria e altera os modelos; consultor consulta e usa os modelos nos projetos.
- O projeto guarda uma cópia dos dados e da versão do modelo. Cada simulação salva guarda um instantâneo dos parâmetros; as 5 mais recentes aparecem no histórico.
- A planilha indica 100 dias de escopo e 420 horas de precificação (10 dias na última etapa, enquanto o escopo tem 5). O mockup usa os 100 dias do escopo e 400 horas; o fator de porte foi inicializado em LTDA para exemplo. Percentual de acréscimo de 12%, fator de porte, taxa de marcação, desconto e fundo social são parâmetros. O resultado não é uma demonstração contábil.
- Para produção: autenticação com provedor de identidade, cadastro seguro de EJs e usuários, RBAC no servidor, isolamento multi-tenant, persistência em banco relacional, auditoria e validação das fórmulas com responsáveis da EJA.

## Identidade e tutorial
A identidade utiliza o slogan “Ninguém tem um problema como o seu, ninguém tem uma solução como a nossa”. A abertura utiliza o símbolo oficial da EJA, animação CSS de cerca de seis segundos e suporte à preferência por movimento reduzido. O mascote gerado se inspira na fotografia de amigurumi fornecida. O tutorial usa os controles reais da interface e um estado temporário de demonstração: nenhuma alteração da visita guiada é persistida na área da EJ.

## Movimento e navegação
A área Sobre nós utiliza parallax em três planos, com movimento proporcional à rolagem e animação de entrada das seções. Os botões têm feedback de pressão e onda de clique, sem atrasar ações. Efeitos ornamentais são suspensos durante o tutorial e para usuários que preferem movimento reduzido; os campos de precificação mantêm sua posição.

## Experiência audiovisual
A abertura usa o símbolo oficial e um feixe de luz em CSS, sincronizados com uma edição de efeitos cristalinos gerados pelo Sound de 2,9 segundos. A tentativa de reprodução automática não bloqueia a entrada; o som é tentado automaticamente, sem seletor; o menu inclui preferência de movimento e uma opção para rever a abertura por gesto do usuário. O filme de 17 segundos foi montado a partir de quatro tomadas em stop motion geradas com a identidade do mascote, edição em 24 fps, balão de estimativas demonstrativas, dissolvências e transição final para o primeiro quadro. Usa WebM prioritário, MP4 de fallback, carregamento sob demanda e pausa quando fora de vista. A imagem estática permanece como alternativa ao vídeo, no tutorial ou com movimento reduzido.

## Datas, contratos e início
Cada projeto recebe uma data de calendário editável (os projetos anteriores usam a data de criação como referência). As etiquetas de orçamento fechado e fechado com desconto habilitam a aba Contrato e registram a data do fechamento para novas classificações. Arquivos PDF ou DOCX fictícios de até 10 MB são vinculados ao projeto via IndexedDB local; anexos anteriores são preservados. Trata-se de demonstração no navegador, sem armazenamento compartilhado, autenticação real, backup ou proteção adequada a contratos reais.
A abertura dura seis segundos. O som existente teve o nível ajustado e é iniciado automaticamente quando permitido. Se o navegador bloquear autoplay audível, uma única ação de entrada habilita o gesto necessário; o sistema não oferece seleção de som. O slogan permanece visível até a dissolvência.
