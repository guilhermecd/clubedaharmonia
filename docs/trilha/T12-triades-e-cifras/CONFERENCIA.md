# Conferência documental T12 v2.1 candidata

30/12/2026 — base main `42b85aece929a1ddfc28e91104ef632b6a675923` (PR #91 integrado). Conferência desta revisão, sem execução do aplicativo.

- YAML completo da base e da candidata lido com js-yaml 4.1.0 (rejeição padrão de chaves duplicadas); comparação estrutural independente do texto: apenas versão/base, cartões T12.3–7, níveis N3/N4, famílias indicadas, origem TR71 e exceção de cotas diferem do objeto esperado.
- 11 partes, 25 níveis e objetivos únicos, 73 famílias únicas, todas referenciadas nas receitas, ficha, evidências e itens; 25 cartões com objetivo e nível correspondentes. Catálogo de 34 acordes, progressão e CP idênticos à base.
- 27 receitas, todas com 10 itens; ordem viável sem mais de três famílias iguais consecutivas. Revisões A/B/C: dez origens, duas auditivas e ao menos uma produção; origem B/TR71 = T12.7.N3.
- D11 37, híbrido inativo 26 (370/260 itens); totais transversais inalterados (111 partes, 252 níveis, 255 objetivos, 576/575 famílias declaradas/usadas, 268 receitas, 375/264 rodadas, 24 competências condicionais). Nenhuma alteração a outras etapas.
- O25/T12.7.N3: uma boa, TR70×3, TR71×3, TR72×2, TR73×2; O15/T12.7.N4: duas boas, TR43×4, TR44×3, TR45×3; híbrido uma boa em ambos. Geração, gabarito, exemplos, feedback e cartões cruzados conforme o papel de cada documento.

| Receita | Cotas | Ordenação testemunho |
|---|---|---|
| T12.1.N1 | TR01×4, TR02×3, TR03×3 | TR01 TR01 TR02 TR03 TR03 TR02 TR01 TR01 TR02 TR03 |
| T12.1.N2 | TR04×4, TR05×3, TR06×3 | TR04 TR04 TR05 TR06 TR06 TR05 TR04 TR04 TR05 TR06 |
| T12.2.N1 | TR07×4, TR08×3, TR09×3 | TR07 TR07 TR08 TR09 TR09 TR08 TR07 TR07 TR08 TR09 |
| T12.2.N2 | TR10×4, TR11×3, TR12×3 | TR10 TR10 TR11 TR12 TR12 TR11 TR10 TR10 TR11 TR12 |
| T12.3.N1 | TR13×4, TR14×3, TR15×3 | TR13 TR13 TR14 TR15 TR15 TR14 TR13 TR13 TR14 TR15 |
| T12.3.N2 | TR16×4, TR17×3, TR18×3 | TR16 TR16 TR17 TR18 TR18 TR17 TR16 TR16 TR17 TR18 |
| T12.4.N1 | TR19×4, TR20×3, TR21×3 | TR19 TR19 TR20 TR21 TR21 TR20 TR19 TR19 TR20 TR21 |
| T12.4.N2 | TR22×4, TR23×3, TR24×3 | TR22 TR22 TR23 TR24 TR24 TR23 TR22 TR22 TR23 TR24 |
| T12.5.N1 | TR25×4, TR26×3, TR27×3 | TR25 TR25 TR26 TR27 TR27 TR26 TR25 TR25 TR26 TR27 |
| T12.5.N2 | TR28×4, TR29×3, TR30×3 | TR28 TR28 TR29 TR30 TR30 TR29 TR28 TR28 TR29 TR30 |
| T12.6.N1 | TR31×4, TR32×3, TR33×3 | TR31 TR31 TR32 TR33 TR33 TR32 TR31 TR31 TR32 TR33 |
| T12.6.N2 | TR34×4, TR35×3, TR36×3 | TR34 TR34 TR35 TR36 TR36 TR35 TR34 TR34 TR35 TR36 |
| T12.7.N1 | TR37×4, TR38×3, TR39×3 | TR37 TR37 TR38 TR39 TR39 TR38 TR37 TR37 TR38 TR39 |
| T12.7.N2 | TR40×4, TR41×3, TR42×3 | TR40 TR40 TR41 TR42 TR42 TR41 TR40 TR40 TR41 TR42 |
| T12.7.N3 | TR70×3, TR71×3, TR72×2, TR73×2 | TR70 TR71 TR71 TR70 TR72 TR73 TR73 TR72 TR70 TR71 |
| T12.7.N4 | TR43×4, TR44×3, TR45×3 | TR43 TR43 TR44 TR45 TR45 TR44 TR43 TR43 TR44 TR45 |
| T12.8.N1 | TR46×4, TR47×3, TR48×3 | TR46 TR46 TR47 TR48 TR48 TR47 TR46 TR46 TR47 TR48 |
| T12.8.N2 | TR49×4, TR50×3, TR51×3 | TR49 TR49 TR50 TR51 TR51 TR50 TR49 TR49 TR50 TR51 |
| T12.8.N3 | TR52×4, TR53×3, TR54×3 | TR52 TR52 TR53 TR54 TR54 TR53 TR52 TR52 TR53 TR54 |
| T12.9.N1 | TR55×4, TR56×3, TR57×3 | TR55 TR55 TR56 TR57 TR57 TR56 TR55 TR55 TR56 TR57 |
| T12.9.N2 | TR58×4, TR59×3, TR60×3 | TR58 TR58 TR59 TR60 TR60 TR59 TR58 TR58 TR59 TR60 |
| T12.9.N3 | TR61×4, TR62×3, TR63×3 | TR61 TR61 TR62 TR63 TR63 TR62 TR61 TR61 TR62 TR63 |
| T12.10.N1 | TR64×4, TR65×3, TR66×3 | TR64 TR64 TR65 TR66 TR66 TR65 TR64 TR64 TR65 TR66 |
| T12.10.N2 | TR67×4, TR68×3, TR69×3 | TR67 TR67 TR68 TR69 TR69 TR68 TR67 TR67 TR68 TR69 |
| T12.11.N1/A | TR01×1, TR08×1, TR13×1, TR20×1, TR28×1, TR32×1, TR37×1, TR46×1, TR55×1, TR65×1 | TR01 TR08 TR13 TR20 TR28 TR32 TR37 TR46 TR55 TR65 |
| T12.11.N1/B | TR01×1, TR09×1, TR14×1, TR24×1, TR27×1, TR33×1, TR71×1, TR54×1, TR58×1, TR66×1 | TR01 TR09 TR14 TR24 TR27 TR33 TR71 TR54 TR58 TR66 |
| T12.11.N1/C | TR01×1, TR10×1, TR16×1, TR23×1, TR29×1, TR35×1, TR40×1, TR48×1, TR61×1, TR68×1 | TR01 TR10 TR16 TR23 TR29 TR35 TR40 TR48 TR61 TR68 |

## Limites

Não foi possível executar `node tools/ci/src/links.ts $(git ls-files '*.md')` nem `pnpm format:check`: o ambiente não tem checkout do repositório (falha de resolução DNS do GitHub em git ls-remote) nem pnpm disponível. A leitura e edição ocorreram via integração GitHub. Não executados geradores, UI, áudio, V1–V5 ou testes de diversidade efetiva; T12 fora de BUILT. O catálogo permanece idêntico ao conferido na v2.0; não se afirma nova enumeração de todos os registros/inversões. O CI remoto não é substituído por esta conferência.
