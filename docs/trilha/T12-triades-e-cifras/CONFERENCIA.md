# T12 — Conferência documental

Verificações locais executadas em dados da candidata; não são testes do aplicativo.

| Verificação | Resultado |
|---|---|
| YAML | PyYAML interpretou um documento; round-trip idêntico à estrutura geradora; stage T12 |
| Partes/níveis/objetivos | 11/24/24 IDs únicos |
| Famílias | 69/69 aparecem na ficha, evidências e itens; todas usadas |
| Receitas | 26, todas somam 10, existe ordenação sem >3 iguais seguidas; cotas dos jogos longos ≤4 |
| D11/híbrido | 36/25 por soma das boas por nível; híbrido inativo |
| Revisão | A/B/C cada qual 10 origens, exatamente 2 escutas, ≥1 produção |
| Catálogo | 34 tríades grafadas, 4 vetores, acidentes simples; 2 exclusões por dobrado |
| Registro de pauta | 204 combinações cifra×estado×clave possuem ao menos uma realização fechada no alcance (enumeração de oitavas); renderização real não testada |
| CP | 44 por momento, ≥36 integrais, i 6 com ≥5; sem bloqueio |

Catálogo excluído: Si aumentada, Mi♭ diminuta. A enumeração calcula MIDI por letra, alteração e oitava; verifica vetores e permutação cíclica, não qualidade perceptiva.

## Receitas: uma ordenação viável

| Receita | Cotas | Ordem demonstrativa |
|---|---|---|
| T12.1.N1 | TR01×4, TR02×3, TR03×3 | TR01 TR01 TR02 TR03 TR01 TR02 TR03 TR01 TR02 TR03 |
| T12.1.N2 | TR04×4, TR05×3, TR06×3 | TR04 TR04 TR05 TR06 TR04 TR05 TR06 TR04 TR05 TR06 |
| T12.2.N1 | TR07×4, TR08×3, TR09×3 | TR07 TR07 TR08 TR09 TR07 TR08 TR09 TR07 TR08 TR09 |
| T12.2.N2 | TR10×4, TR11×3, TR12×3 | TR10 TR10 TR11 TR12 TR10 TR11 TR12 TR10 TR11 TR12 |
| T12.3.N1 | TR13×4, TR14×3, TR15×3 | TR13 TR13 TR14 TR15 TR13 TR14 TR15 TR13 TR14 TR15 |
| T12.3.N2 | TR16×4, TR17×3, TR18×3 | TR16 TR16 TR17 TR18 TR16 TR17 TR18 TR16 TR17 TR18 |
| T12.4.N1 | TR19×4, TR20×3, TR21×3 | TR19 TR19 TR20 TR21 TR19 TR20 TR21 TR19 TR20 TR21 |
| T12.4.N2 | TR22×4, TR23×3, TR24×3 | TR22 TR22 TR23 TR24 TR22 TR23 TR24 TR22 TR23 TR24 |
| T12.5.N1 | TR25×4, TR26×3, TR27×3 | TR25 TR25 TR26 TR27 TR25 TR26 TR27 TR25 TR26 TR27 |
| T12.5.N2 | TR28×4, TR29×3, TR30×3 | TR28 TR28 TR29 TR30 TR28 TR29 TR30 TR28 TR29 TR30 |
| T12.6.N1 | TR31×4, TR32×3, TR33×3 | TR31 TR31 TR32 TR33 TR31 TR32 TR33 TR31 TR32 TR33 |
| T12.6.N2 | TR34×4, TR35×3, TR36×3 | TR34 TR34 TR35 TR36 TR34 TR35 TR36 TR34 TR35 TR36 |
| T12.7.N1 | TR37×4, TR38×3, TR39×3 | TR37 TR37 TR38 TR39 TR37 TR38 TR39 TR37 TR38 TR39 |
| T12.7.N2 | TR40×4, TR41×3, TR42×3 | TR40 TR40 TR41 TR42 TR40 TR41 TR42 TR40 TR41 TR42 |
| T12.7.N3 | TR43×4, TR44×3, TR45×3 | TR43 TR43 TR44 TR45 TR43 TR44 TR45 TR43 TR44 TR45 |
| T12.8.N1 | TR46×4, TR47×3, TR48×3 | TR46 TR46 TR47 TR48 TR46 TR47 TR48 TR46 TR47 TR48 |
| T12.8.N2 | TR49×4, TR50×3, TR51×3 | TR49 TR49 TR50 TR51 TR49 TR50 TR51 TR49 TR50 TR51 |
| T12.8.N3 | TR52×4, TR53×3, TR54×3 | TR52 TR52 TR53 TR54 TR52 TR53 TR54 TR52 TR53 TR54 |
| T12.9.N1 | TR55×4, TR56×3, TR57×3 | TR55 TR55 TR56 TR57 TR55 TR56 TR57 TR55 TR56 TR57 |
| T12.9.N2 | TR58×4, TR59×3, TR60×3 | TR58 TR58 TR59 TR60 TR58 TR59 TR60 TR58 TR59 TR60 |
| T12.9.N3 | TR61×4, TR62×3, TR63×3 | TR61 TR61 TR62 TR63 TR61 TR62 TR63 TR61 TR62 TR63 |
| T12.10.N1 | TR64×4, TR65×3, TR66×3 | TR64 TR64 TR65 TR66 TR64 TR65 TR66 TR64 TR65 TR66 |
| T12.10.N2 | TR67×4, TR68×3, TR69×3 | TR67 TR67 TR68 TR69 TR67 TR68 TR69 TR67 TR68 TR69 |
| T12.11.N1/A | TR01×1, TR08×1, TR13×1, TR20×1, TR28×1, TR32×1, TR37×1, TR46×1, TR55×1, TR65×1 | TR01 TR08 TR13 TR20 TR28 TR32 TR37 TR46 TR55 TR65 |
| T12.11.N1/B | TR01×1, TR09×1, TR14×1, TR24×1, TR27×1, TR33×1, TR39×1, TR54×1, TR58×1, TR66×1 | TR01 TR09 TR14 TR24 TR27 TR33 TR39 TR54 TR58 TR66 |
| T12.11.N1/C | TR01×1, TR10×1, TR16×1, TR23×1, TR29×1, TR35×1, TR40×1, TR48×1, TR61×1, TR68×1 | TR01 TR10 TR16 TR23 TR29 TR35 TR40 TR48 TR61 TR68 |

Cotas de posição são requisitos de geração; não se testou sorteio real, distribuição de alvos, unicidade de todos os distratores, renderizador de acordes, áudio ou compatibilidade de consumidores. O gerador local é apenas de documentação; não integra código do produto. V2 obrigatório antes de implementação/ativação. Não afirmar publicação sem hash remoto.

## Verificação final do pacote

YAML relido com rejeição de chaves duplicadas; três SVGs analisados como XML e renderizados para inspeção visual. 31 links relativos da etapa verificados quanto aos destinos internos: nenhum ausente dentro da pasta T12; 10 referências a documentos externos à pasta dependem da estrutura do repositório, não do ZIP isolado. Main reconfirmada no mesmo commit. Arquivos novos acompanhados de manifesto SHA-256 e roteiro de atualização dos índices.
