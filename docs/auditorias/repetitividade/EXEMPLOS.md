# Exemplos reais de rodadas geradas pelo aplicativo

Do diagnóstico, antes da Fase 11.1 (`main` em `4de5236`); `python scripts/examples.py` gera os de hoje.

Rodadas 1, 2 e 3 da primeira sequência de cada unidade, geradas por `drawEvidencedRound` (o mesmo sorteio de `plannedTrailRound` na API) com a semente indicada e `round` = rodadas já feitas no nível. Texto = forma K3 (estímulo e resposta certa, sem distratores nem arrumação). Marcas: **=R1** idêntica a uma anterior da rodada; **=R2** mesma questão, outra arrumação; **=R3** mesmo estímulo e resposta; **↺** a mesma forma K3 estava na rodada anterior. A validação manual está no RELATORIO.md, seção 4.3.


## T8.1 N2


**Rodada 1** (semente 725601778, round=0)

1. `EM04` sequence · scaleSequence:buildScale — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
2. `EM04` sequence · scaleSequence:buildScale **=R2** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
3. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 _ G4 F4 E4 D4 C4]} scale:C direction:down right:{name name:A}}
4. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:down slots:[{note:F} {note:E} {note:D} _] reusable:false answer:[{note:C}]}
5. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C4 D4 E4 F4 _ A4 B4 C5]} scale:C direction:up right:{name name:G}}
6. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C4 D4 E4 F4 G4 _ B4 C5]} scale:C direction:up right:{name name:A}}
7. `EM04` sequence · scaleSequence:buildScale **=R2** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
8. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:up slots:[{note:C} _ _] reusable:false answer:[{note:D} {note:E}]}
9. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 A4 _ F4 E4 D4 C4]} scale:C direction:down right:{name name:G}}
10. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:up slots:[{note:E} _ {note:G} _] reusable:false answer:[{note:F} {note:A}]}

**Rodada 2** (semente 1943024802, round=1)

1. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:up slots:[{note:D} _ _] reusable:false answer:[{note:E} {note:F}]}
2. `EM04` sequence · scaleSequence:buildScale **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
3. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C4 _ E4 F4 G4 A4 B4 C5]} scale:C direction:up right:{name name:D}}
4. `EM04` sequence · scaleSequence:buildScale **=R2** **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
5. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 A4 G4 F4 E4 _ C4]} scale:C direction:down right:{name name:D}}
6. `EM04` sequence · scaleSequence:buildScale **=R2** **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
7. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:down slots:[{note:C} {note:B} {note:A} _] reusable:false answer:[{note:G}]}
8. `EM06` lightning · pitch:missingInScale **↺** — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 A4 _ F4 E4 D4 C4]} scale:C direction:down right:{name name:G}}
9. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:down slots:[{note:B} _ {note:G}] reusable:false answer:[{note:A}]}
10. `EM06` lightning · pitch:missingInScale **↺** — {pitch ask:missingInScale visual:{type:run notes:[C4 D4 E4 F4 _ A4 B4 C5]} scale:C direction:up right:{name name:G}}

**Rodada 3** (semente 1122142697, round=2)

1. `EM04` sequence · scaleSequence:buildScale **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
2. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 _ G4 F4 E4 D4 C4]} scale:C direction:down right:{name name:A}}
3. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:down slots:[{note:C} _ _ {note:G}] reusable:false answer:[{note:B} {note:A}]}
4. `EM04` sequence · scaleSequence:buildScale **=R2** **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
5. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C4 D4 E4 _ G4 A4 B4 C5]} scale:C direction:up right:{name name:F}}
6. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C5 B4 A4 G4 _ E4 D4 C4]} scale:C direction:down right:{name name:F}}
7. `EM04` sequence · scaleSequence:buildScale **=R2** **↺** — {scaleSequence ask:buildScale scale:C direction:up slots:[{note:C} _ _ _ _ _ _ _] reusable:false answer:[{note:D} {note:E} {note:F} {note:G} {note:A} {note:B} {note:C}]}
8. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:up slots:[{note:F} _ _] reusable:false answer:[{note:G} {note:A}]}
9. `EM06` lightning · pitch:missingInScale — {pitch ask:missingInScale visual:{type:run notes:[C4 D4 E4 F4 G4 A4 _ C5]} scale:C direction:up right:{name name:B}}
10. `EM05` sequence · scaleSequence:completeSegment — {scaleSequence ask:completeSegment scale:C direction:up slots:[{note:D} _ {note:F}] reusable:false answer:[{note:E}]}

## T8.1 N1


**Rodada 1** (semente 1778360843, round=0)

1. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 E4 F4 G4 B4 A4 C5]} {run notes:[C4 D4 E4 G4 F4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
2. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 E4] type:run}} {card visual:{notes:[B4 A4 G4 F4] type:run}} {card visual:{notes:[C5 B4 A4 G4] type:run}} {card visual:{notes:[F4 B4 D4 C4] type:run}}] spot:true scale:C
3. `EM02` lightning · pitch:whichDirection — {pitch ask:whichDirection visual:{type:run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} scale:C right:{word value:up}}
4. `EM02` lightning · pitch:whichDirection — {pitch ask:whichDirection visual:{type:run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} scale:C right:{word value:down}}
5. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C5 B4 A4 F4 G4 E4 D4 C4]} {run notes:[C5 B4 A4 G4 E4 F4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}
6. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C5 A4 B4 G4 F4 E4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} {run notes:[C5 B4 G4 A4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}
7. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 E4 F4 G4 B4 A4 C5]} {run notes:[C4 D4 F4 E4 G4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
8. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[C4 D4 E4 F4] type:run}} {card visual:{notes:[D4 E4 C4 G4] type:run}} {card visual:{notes:[E4 F4 G4 A4] type:run}} {card visual:{notes:[G4 A4 B4 C5] type:run}}] spot:true scale:C
9. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 E4] type:run}} {card visual:{notes:[B4 A4 G4 F4] type:run}} {card visual:{notes:[C5 B4 A4 E4] type:run}} {card visual:{notes:[F4 E4 D4 C4] type:run}}] spot:true scale:C
10. `EM02` lightning · pitch:whichDirection **=R1** — {pitch ask:whichDirection visual:{type:run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} scale:C right:{word value:up}}

**Rodada 2** (semente 2062882494, round=1)

1. `EM02` lightning · pitch:whichDirection **↺** — {pitch ask:whichDirection visual:{type:run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} scale:C right:{word value:down}}
2. `EM01` lightning · pitch:scaleOrder **↺** — {pitch ask:scaleOrder options:[{run notes:[C5 B4 A4 F4 G4 E4 D4 C4]} {run notes:[C5 B4 A4 G4 E4 F4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}
3. `EM01` lightning · pitch:scaleOrder **↺** — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 E4 F4 G4 B4 A4 C5]} {run notes:[C4 D4 F4 E4 G4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
4. `EM02` lightning · pitch:whichDirection **=R1** **↺** — {pitch ask:whichDirection visual:{type:run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} scale:C right:{word value:down}}
5. `EM03` spot · pitch:breaksOrder:spot **↺** — {pitch ask:breaksOrder options:[{card visual:{notes:[C4 D4 E4 F4] type:run}} {card visual:{notes:[D4 E4 C4 G4] type:run}} {card visual:{notes:[E4 F4 G4 A4] type:run}} {card visual:{notes:[G4 A4 B4 C5] type:run}}] spot:true scale:C
6. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 D4] type:run}} {card visual:{notes:[C5 B4 A4 G4] type:run}} {card visual:{notes:[F4 E4 D4 C4] type:run}} {card visual:{notes:[G4 F4 E4 D4] type:run}}] spot:true scale:C
7. `EM02` lightning · pitch:whichDirection **↺** — {pitch ask:whichDirection visual:{type:run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} scale:C right:{word value:up}}
8. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 A4 G4 B4 C5]} {run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 E4 G4 F4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
9. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 E4] type:run}} {card visual:{notes:[B4 A4 G4 F4] type:run}} {card visual:{notes:[C5 B4 A4 G4] type:run}} {card visual:{notes:[F4 E4 D4 B4] type:run}}] spot:true scale:C
10. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C5 A4 B4 G4 F4 E4 D4 C4]} {run notes:[C5 B4 A4 F4 G4 E4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}

**Rodada 3** (semente 105420667, round=2)

1. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C5 B4 A4 G4 E4 F4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 D4 E4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}
2. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 E4 F4 G4 B4 A4 C5]} {run notes:[C4 E4 D4 F4 G4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
3. `EM02` lightning · pitch:whichDirection **↺** — {pitch ask:whichDirection visual:{type:run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} scale:C right:{word value:down}}
4. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 E4] type:run}} {card visual:{notes:[B4 A4 G4 F4] type:run}} {card visual:{notes:[C5 B4 A4 G4] type:run}} {card visual:{notes:[F4 E4 A4 C4] type:run}}] spot:true scale:C
5. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C5 A4 B4 G4 F4 E4 D4 C4]} {run notes:[C5 B4 A4 G4 E4 F4 D4 C4]} {run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}] scale:C direction:down right:{run notes:[C5 B4 A4 G4 F4 E4 D4 C4]}}
6. `EM02` lightning · pitch:whichDirection **=R1** **↺** — {pitch ask:whichDirection visual:{type:run notes:[C5 B4 A4 G4 F4 E4 D4 C4]} scale:C right:{word value:down}}
7. `EM02` lightning · pitch:whichDirection **↺** — {pitch ask:whichDirection visual:{type:run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} scale:C right:{word value:up}}
8. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[C4 D4 E4 F4] type:run}} {card visual:{notes:[D4 E4 F4 B4] type:run}} {card visual:{notes:[E4 F4 G4 A4] type:run}} {card visual:{notes:[G4 A4 B4 C5] type:run}}] spot:true scale:C
9. `EM01` lightning · pitch:scaleOrder — {pitch ask:scaleOrder options:[{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]} {run notes:[C4 D4 F4 E4 G4 A4 B4 C5]} {run notes:[C4 E4 D4 F4 G4 A4 B4 C5]}] scale:C direction:up right:{run notes:[C4 D4 E4 F4 G4 A4 B4 C5]}}
10. `EM03` spot · pitch:breaksOrder:spot — {pitch ask:breaksOrder options:[{card visual:{notes:[A4 G4 F4 E4] type:run}} {card visual:{notes:[B4 E4 G4 F4] type:run}} {card visual:{notes:[F4 E4 D4 C4] type:run}} {card visual:{notes:[G4 F4 E4 D4] type:run}}] spot:true scale:C

## T8.4 N1


**Rodada 1** (semente 478549585, round=0)

1. `EM25` sequence · scaleSequence:spellScale — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:G} _ _ _ _ _ _ _] reusable:true spelling:true answer:[{note:A} {note:B} {note:C} {note:D} {note:E} {note:F♯} {note:G}]}
2. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[B4 C5 D5] type:run}} {card visual:{notes:[C5 D♯5 E5] type:run}} {card visual:{notes:[D5 E5 F♯5] type:run}} {card visual:{notes:[E5 F♯5 G5] type:run}}] spot:true scale:G directio
3. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 D5 E5 _ G5]} scale:G degree:7 direction:up right:{name name:F♯}}
4. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 D5 _ F♯5 G5]} scale:G degree:6 direction:up right:{name name:E}}
5. `EM25` sequence · scaleSequence:spellScale — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:C} _ _ _] reusable:true spelling:true answer:[{note:D} {note:E} {note:F♯}]}
6. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 _ D5 E5 F♯5 G5]} scale:G degree:4 direction:up right:{name name:C}}
7. `EM27` find · find:scalePath — {find keyboard:{first:F4 whiteKeys:11 labels:false lit:[67]} prompt:{type:scalePath scale:G direction:up} taps:7 targets:[69 71 72 74 76 78 79]}
8. `EM26` find · find:path — {find keyboard:{first:C4 whiteKeys:8 labels:false lit:[67]} prompt:{type:path steps:[2 2] scale:G} taps:2 targets:[69 71]}
9. `EM26` find · find:path — {find keyboard:{first:B4 whiteKeys:8 labels:false lit:[72]} prompt:{type:path steps:[2 2 2] scale:G} taps:3 targets:[74 76 78]}
10. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[A4 B4 C5] type:run}} {card visual:{notes:[B4 C5 D♯5] type:run}} {card visual:{notes:[D5 E5 F♯5] type:run}} {card visual:{notes:[E5 F♯5 G5] type:run}}] spot:true scale:G directio

**Rodada 2** (semente 1612241810, round=1)

1. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[B4 C5 D5] type:run}} {card visual:{notes:[C5 D5 E♭5] type:run}} {card visual:{notes:[E5 F♯5 G5] type:run}} {card visual:{notes:[G4 A4 B4] type:run}}] spot:true scale:G direction
2. `EM26` find · find:path — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[67]} prompt:{type:path steps:[2 2] scale:G} taps:2 targets:[69 71]}
3. `EM25` sequence · scaleSequence:spellScale — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:D} _ _ _] reusable:true spelling:true answer:[{note:E} {note:F♯} {note:G}]}
4. `EM27` find · find:scalePath — {find keyboard:{first:E4 whiteKeys:12 labels:false lit:[67]} prompt:{type:scalePath scale:G direction:up} taps:7 targets:[69 71 72 74 76 78 79]}
5. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[B♭4 C5 D5] type:run}} {card visual:{notes:[A4 B4 C5] type:run}} {card visual:{notes:[E5 F♯5 G5] type:run}} {card visual:{notes:[G4 A4 B4] type:run}}] spot:true scale:G direction
6. `EM26` find · find:path — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[71]} prompt:{type:path steps:[1 2 2] scale:G} taps:3 targets:[72 74 76]}
7. `EM25` sequence · scaleSequence:spellScale **↺** — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:G} _ _ _ _ _ _ _] reusable:true spelling:true answer:[{note:A} {note:B} {note:C} {note:D} {note:E} {note:F♯} {note:G}]}
8. `EM24` lightning · pitch:spellDegree **↺** — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 D5 E5 _ G5]} scale:G degree:7 direction:up right:{name name:F♯}}
9. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 _ C5 D5 E5 F♯5 G5]} scale:G degree:3 direction:up right:{name name:B}}
10. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 _ E5 F♯5 G5]} scale:G degree:5 direction:up right:{name name:D}}

**Rodada 3** (semente 259219086, round=2)

1. `EM24` lightning · pitch:spellDegree — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 D5 _ F♯5 G5]} scale:G degree:6 direction:up right:{name name:E}}
2. `EM24` lightning · pitch:spellDegree **↺** — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 _ C5 D5 E5 F♯5 G5]} scale:G degree:3 direction:up right:{name name:B}}
3. `EM27` find · find:scalePath **↺** — {find keyboard:{first:E4 whiteKeys:12 labels:false lit:[67]} prompt:{type:scalePath scale:G direction:up} taps:7 targets:[69 71 72 74 76 78 79]}
4. `EM24` lightning · pitch:spellDegree **↺** — {pitch ask:spellDegree visual:{type:run notes:[G4 A4 B4 C5 D5 E5 _ G5]} scale:G degree:7 direction:up right:{name name:F♯}}
5. `EM25` sequence · scaleSequence:spellScale **↺** — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:G} _ _ _ _ _ _ _] reusable:true spelling:true answer:[{note:A} {note:B} {note:C} {note:D} {note:E} {note:F♯} {note:G}]}
6. `EM25` sequence · scaleSequence:spellScale **↺** — {scaleSequence ask:spellScale scale:G direction:up slots:[{note:D} _ _ _] reusable:true spelling:true answer:[{note:E} {note:F♯} {note:G}]}
7. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[B♭4 C5 D5] type:run}} {card visual:{notes:[A4 B4 C5] type:run}} {card visual:{notes:[C5 D5 E5] type:run}} {card visual:{notes:[D5 E5 F♯5] type:run}}] spot:true scale:G direction
8. `EM26` find · find:path — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[69]} prompt:{type:path steps:[2 1] scale:G} taps:2 targets:[71 72]}
9. `EM28` spot · pitch:breaksScale:spot — {pitch ask:breaksScale options:[{card visual:{notes:[B4 C5 D5] type:run}} {card visual:{notes:[D5 E5 F5] type:run}} {card visual:{notes:[E5 F♯5 G5] type:run}} {card visual:{notes:[G4 A4 B4] type:run}}] spot:true scale:G direction:
10. `EM26` find · find:path — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[69]} prompt:{type:path steps:[2 1 2] scale:G} taps:3 targets:[71 72 74]}

## T6.2 N1


**Rodada 1** (semente 1817876841, round=0)

1. `A3` lightning · meter:startsStrong — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
2. `A3` lightning · meter:startsStrong **=R2** — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
3. `A2` listen · listen:t6Louder — {listen prompt:t6Louder sounds:[] options:[{sound:♪(G5)} {sound:♪(G5)}] compared:true right:{sound:♪(G5)}}
4. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(E6,E6)} {sound:♪(E6,E6)}] compared:true right:{sound:♪(E6,E6)}}
5. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(G5)} {sound:♪(G5)}] compared:true right:{sound:♪(G5)}}
6. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:1}}
7. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:4}}
8. `A2` listen · listen:t6Louder — {listen prompt:t6Louder sounds:[] options:[{sound:♪(G5,G5)} {sound:♪(G5,G5)}] compared:true right:{sound:♪(G5,G5)}}
9. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(G5,G5,G5,G5)] right:{number value:2}}
10. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:3}}

**Rodada 2** (semente 217753977, round=1)

1. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(G5,G5)} {sound:♪(G5,G5)}] compared:true right:{sound:♪(G5,G5)}}
2. `A2` listen · listen:t6Louder — {listen prompt:t6Louder sounds:[] options:[{sound:♪(E6)} {sound:♪(E6)}] compared:true right:{sound:♪(E6)}}
3. `A1` listen · listen:t6LoudestBeat **↺** — {listen prompt:t6LoudestBeat sounds:[♪(G5,G5,G5,G5)] right:{number value:2}}
4. `A1` listen · listen:t6LoudestBeat **↺** — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:3}}
5. `A2` listen · listen:t6Louder — {listen prompt:t6Louder sounds:[] options:[{sound:♪(E6)} {sound:♪(E6)}] compared:true right:{sound:♪(E6)}}
6. `A3` lightning · meter:startsStrong **↺** — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
7. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(G5,G5,G5,G5)] right:{number value:4}}
8. `A3` lightning · meter:startsStrong **=R2** **↺** — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
9. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(G5,G5,G5)} {sound:♪(G5,G5,G5)}] compared:true right:{sound:♪(G5,G5,G5)}}
10. `A1` listen · listen:t6LoudestBeat **↺** — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:1}}

**Rodada 3** (semente 2134790310, round=2)

1. `A1` listen · listen:t6LoudestBeat **↺** — {listen prompt:t6LoudestBeat sounds:[♪(G5,G5,G5,G5)] right:{number value:4}}
2. `A3` lightning · meter:startsStrong **↺** — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
3. `A2` listen · listen:t6Louder **↺** — {listen prompt:t6Louder sounds:[] options:[{sound:♪(E6)} {sound:♪(E6)}] compared:true right:{sound:♪(E6)}}
4. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(E6)} {sound:♪(E6)}] compared:true right:{sound:♪(E6)}}
5. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(G5,G5,G5,G5)] right:{number value:3}}
6. `A1` listen · listen:t6LoudestBeat — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:2}}
7. `A2` listen · listen:t6Softer — {listen prompt:t6Softer sounds:[] options:[{sound:♪(G5)} {sound:♪(G5)}] compared:true right:{sound:♪(G5)}}
8. `A1` listen · listen:t6LoudestBeat **↺** — {listen prompt:t6LoudestBeat sounds:[♪(E6,E6,E6,E6)] right:{number value:1}}
9. `A3` lightning · meter:startsStrong **=R2** **↺** — {meter ask:startsStrong options:[{diagram:{marks:[plain plain plain strong]} pulses} {diagram:{marks:[plain plain strong plain]} pulses} {diagram:{marks:[plain strong plain plain]} pulses} {diagram:{marks:[strong plain plain plain
10. `A2` listen · listen:t6Louder — {listen prompt:t6Louder sounds:[] options:[{sound:♪(G5)} {sound:♪(G5)}] compared:true right:{sound:♪(G5)}}

## T9.2 N2


**Rodada 1** (semente 676889514, round=0)

1. `AC09` lightning · pitch:whichSharps — {pitch ask:whichSharps visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8} {sign:sharp step:5}] notes:[]} right:{run notes:[F♯4 C♯4]}}
2. `AC15` spot · pitch:wrongKey:spot — {pitch ask:wrongKey options:[{card visual:{clef:bass notes:[] signs:[{sign:sharp step:-1}] type:keyStaff}} {card visual:{clef:bass notes:[] signs:[{sign:sharp step:6} {sign:sharp step:3}] type:keyStaff}} {card visual:{clef:bass no
3. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8}] notes:[]} note:F♯4 right:{word value:line5}}
4. `AC11` pairs · keyPairs:keyCount — {keyPairs ask:keyCount pairs:[[{clef:bass key signs:[{sign:sharp step:6} {sign:sharp step:3}]} {count value:2}] [{clef:bass key signs:[{sign:sharp step:6}]} {count value:1}] [{clef:treble key signs:[]} {count value:0}]]}
5. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6} {sign:sharp step:3}] notes:[]} note:C♯4 right:{word value:space2}}
6. `AC13` sequence · scaleSequence:signOrder — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}
7. `AC13` sequence · scaleSequence:signOrder **=R2** — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}
8. `AC12` lightning · pitch:sameKeyOtherClef — {pitch ask:sameKeyOtherClef visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6}] notes:[]} right:{key clef:treble signs:[{sign:sharp step:8}]}}
9. `AC09` lightning · pitch:whichSharps — {pitch ask:whichSharps visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6}] notes:[]} right:{run notes:[F♯4]}}
10. `AC14` lightning · pitch:orderGap — {pitch ask:orderGap visual:{type:run notes:[F♯4 _ G♯4 D♯4 A♯4 E♯4 B♯4]} sign:sharp right:{name name:C♯}}

**Rodada 2** (semente 2018093454, round=1)

1. `AC15` spot · pitch:wrongKey:spot — {pitch ask:wrongKey options:[{card visual:{clef:bass notes:[] signs:[{sign:sharp step:3}] type:keyStaff}} {card visual:{clef:bass notes:[] signs:[{sign:sharp step:6}] type:keyStaff}} {card visual:{clef:treble notes:[] signs:[{sign
2. `AC09` lightning · pitch:whichSharps — {pitch ask:whichSharps visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6} {sign:sharp step:3}] notes:[]} right:{run notes:[F♯4 C♯4]}}
3. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6}] notes:[]} note:F♯4 right:{word value:line4}}
4. `AC13` sequence · scaleSequence:signOrder **↺** — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}
5. `AC12` lightning · pitch:sameKeyOtherClef — {pitch ask:sameKeyOtherClef visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8}] notes:[]} right:{key clef:bass signs:[{sign:sharp step:6}]}}
6. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8} {sign:sharp step:5}] notes:[]} note:F♯4 right:{word value:line5}}
7. `AC14` lightning · pitch:orderGap **↺** — {pitch ask:orderGap visual:{type:run notes:[F♯4 _ G♯4 D♯4 A♯4 E♯4 B♯4]} sign:sharp right:{name name:C♯}}
8. `AC09` lightning · pitch:whichSharps — {pitch ask:whichSharps visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8}] notes:[]} right:{run notes:[F♯4]}}
9. `AC11` pairs · keyPairs:keyCount **↺** — {keyPairs ask:keyCount pairs:[[{clef:bass key signs:[{sign:sharp step:6} {sign:sharp step:3}]} {count value:2}] [{clef:bass key signs:[{sign:sharp step:6}]} {count value:1}] [{clef:treble key signs:[]} {count value:0}]]}
10. `AC13` sequence · scaleSequence:signOrder **=R2** **↺** — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}

**Rodada 3** (semente 2012264610, round=2)

1. `AC13` sequence · scaleSequence:signOrder **↺** — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}
2. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8}] notes:[]} note:F♯4 right:{word value:line5}}
3. `AC15` spot · pitch:wrongKey:spot — {pitch ask:wrongKey options:[{card visual:{clef:bass notes:[] signs:[{sign:sharp step:6} {sign:sharp step:3}] type:keyStaff}} {card visual:{clef:bass notes:[] signs:[{sign:sharp step:6}] type:keyStaff}} {card visual:{clef:treble n
4. `AC14` lightning · pitch:orderGap — {pitch ask:orderGap visual:{type:run notes:[_ C♯4 G♯4 D♯4 A♯4 E♯4 B♯4]} sign:sharp right:{name name:F♯}}
5. `AC11` pairs · keyPairs:keyCount — {keyPairs ask:keyCount pairs:[[{clef:bass key signs:[{sign:sharp step:6} {sign:sharp step:3}]} {count value:2}] [{clef:treble key signs:[]} {count value:0}] [{clef:treble key signs:[{sign:sharp step:8}]} {count value:1}]]}
6. `AC12` lightning · pitch:sameKeyOtherClef — {pitch ask:sameKeyOtherClef visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8} {sign:sharp step:5}] notes:[]} right:{key clef:bass signs:[{sign:sharp step:6} {sign:sharp step:3}]}}
7. `AC09` lightning · pitch:whichSharps **↺** — {pitch ask:whichSharps visual:{type:keyStaff clef:treble signs:[{sign:sharp step:8}] notes:[]} right:{run notes:[F♯4]}}
8. `AC10` lightning · pitch:signPlace — {pitch ask:signPlace visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6} {sign:sharp step:3}] notes:[]} note:F♯4 right:{word value:line4}}
9. `AC13` sequence · scaleSequence:signOrder **=R2** **↺** — {scaleSequence ask:signOrder direction:up slots:[_ _] reusable:false answer:[{note:F♯} {note:C♯}]}
10. `AC09` lightning · pitch:whichSharps **↺** — {pitch ask:whichSharps visual:{type:keyStaff clef:bass signs:[{sign:sharp step:6} {sign:sharp step:3}] notes:[]} right:{run notes:[F♯4 C♯4]}}

## T5.3 N1


**Rodada 1** (semente 1501407324, round=0)

1. `VC` lightning · rhythm:compare — {rhythm prompt:{type:compare which:shorter rest:false} right:{symbol figure:half rest:false}}
2. `VC` lightning · rhythm:compare — {rhythm prompt:{type:compare which:longer rest:false} right:{symbol figure:half rest:false}}
3. `FV` lightning · rhythm:value — {rhythm prompt:{type:value shown:{figure:quarter rest:false count:1} stem:up} right:{units value:4}}
4. `VF` lightning · rhythm:valueSymbol — {rhythm prompt:{type:valueSymbol units:16 rest:false} right:{symbol figure:whole rest:false}}
5. `FV` lightning · rhythm:value — {rhythm prompt:{type:value shown:{figure:half rest:false count:1} stem:up} right:{units value:8}}
6. `VF` lightning · rhythm:valueSymbol — {rhythm prompt:{type:valueSymbol units:8 rest:false} right:{symbol figure:half rest:false}}
7. `VC` lightning · rhythm:compare — {rhythm prompt:{type:compare which:longer rest:false} right:{symbol figure:whole rest:false}}
8. `FV` lightning · rhythm:value **=R1** — {rhythm prompt:{type:value shown:{figure:half rest:false count:1} stem:up} right:{units value:8}}
9. `FV` lightning · rhythm:value — {rhythm prompt:{type:value shown:{figure:whole rest:false count:1} stem:up} right:{units value:16}}
10. `VF` lightning · rhythm:valueSymbol — {rhythm prompt:{type:valueSymbol units:4 rest:false} right:{symbol figure:quarter rest:false}}

**Rodada 2** (semente 1976963505, round=1)

1. `VC` lightning · rhythm:compare — {rhythm prompt:{type:compare which:shorter rest:false} right:{symbol figure:quarter rest:false}}
2. `VF` lightning · rhythm:valueSymbol **↺** — {rhythm prompt:{type:valueSymbol units:4 rest:false} right:{symbol figure:quarter rest:false}}
3. `VC` lightning · rhythm:compare **↺** — {rhythm prompt:{type:compare which:shorter rest:false} right:{symbol figure:half rest:false}}
4. `VF` lightning · rhythm:valueSymbol **↺** — {rhythm prompt:{type:valueSymbol units:16 rest:false} right:{symbol figure:whole rest:false}}
5. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:quarter rest:false count:1} stem:up} right:{units value:4}}
6. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:whole rest:false count:1} stem:up} right:{units value:16}}
7. `FV` lightning · rhythm:value **=R1** **↺** — {rhythm prompt:{type:value shown:{figure:quarter rest:false count:1} stem:up} right:{units value:4}}
8. `VF` lightning · rhythm:valueSymbol **↺** — {rhythm prompt:{type:valueSymbol units:8 rest:false} right:{symbol figure:half rest:false}}
9. `VC` lightning · rhythm:compare **↺** — {rhythm prompt:{type:compare which:longer rest:false} right:{symbol figure:whole rest:false}}
10. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:half rest:false count:1} stem:up} right:{units value:8}}

**Rodada 3** (semente 444179515, round=2)

1. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:whole rest:false count:1} stem:up} right:{units value:16}}
2. `VF` lightning · rhythm:valueSymbol **↺** — {rhythm prompt:{type:valueSymbol units:16 rest:false} right:{symbol figure:whole rest:false}}
3. `VC` lightning · rhythm:compare **↺** — {rhythm prompt:{type:compare which:shorter rest:false} right:{symbol figure:quarter rest:false}}
4. `VC` lightning · rhythm:compare — {rhythm prompt:{type:compare which:longer rest:false} right:{symbol figure:half rest:false}}
5. `VC` lightning · rhythm:compare **↺** — {rhythm prompt:{type:compare which:shorter rest:false} right:{symbol figure:half rest:false}}
6. `VF` lightning · rhythm:valueSymbol **=R1** **↺** — {rhythm prompt:{type:valueSymbol units:16 rest:false} right:{symbol figure:whole rest:false}}
7. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:quarter rest:false count:1} stem:up} right:{units value:4}}
8. `FV` lightning · rhythm:value **↺** — {rhythm prompt:{type:value shown:{figure:half rest:false count:1} stem:up} right:{units value:8}}
9. `VF` lightning · rhythm:valueSymbol **↺** — {rhythm prompt:{type:valueSymbol units:8 rest:false} right:{symbol figure:half rest:false}}
10. `FV` lightning · rhythm:value **=R1** **↺** — {rhythm prompt:{type:value shown:{figure:quarter rest:false count:1} stem:up} right:{units value:4}}

## T3.4 N1


**Rodada 1** (semente 1777052823, round=0)

1. `NM` lightning · staff — {staff note:C5 right:C}
2. `NM` lightning · staff — {staff note:F4 right:F}
3. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[A4 D5] letter:D options:[{note:A4} {note:D5}] compared:true right:{note:D5}}
4. `NM` lightning · staff **=R3** — {staff note:C5 right:C}
5. `NM` lightning · staff — {staff note:A4 right:A}
6. `PN` place · place:note — {place prompt:{type:note letter:A} targets:[3]}
7. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[C5 D5] letter:D options:[{note:C5} {note:D5}] compared:true right:{note:D5}}
8. `PN` place · place:note — {place prompt:{type:note letter:E} targets:[0]}
9. `NM` lightning · staff **=R3** — {staff note:F4 right:F}
10. `NM` lightning · staff **=R3** — {staff note:C5 right:C}

**Rodada 2** (semente 1618145843, round=1)

1. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[E4 F4] letter:E options:[{note:E4} {note:F4}] compared:true right:{note:E4}}
2. `NM` lightning · staff — {staff note:E4 right:E}
3. `NM` lightning · staff — {staff note:G4 right:G}
4. `NM` lightning · staff — {staff note:D5 right:D}
5. `PN` place · place:note **↺** — {place prompt:{type:note letter:E} targets:[0]}
6. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[F4 G4] letter:F options:[{note:F4} {note:G4}] compared:true right:{note:F4}}
7. `NM` lightning · staff — {staff note:B4 right:B}
8. `NM` lightning · staff **=R3** — {staff note:E4 right:E}
9. `PN` place · place:note — {place prompt:{type:note letter:G} targets:[2]}
10. `NM` lightning · staff **=R3** — {staff note:B4 right:B}

**Rodada 3** (semente 1462764180, round=2)

1. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[C5 D5] letter:D options:[{note:C5} {note:D5}] compared:true right:{note:D5}}
2. `NM` lightning · staff **↺** — {staff note:G4 right:G}
3. `NM` lightning · staff — {staff note:F4 right:F}
4. `NM` lightning · staff **↺** — {staff note:D5 right:D}
5. `PN` place · place:note — {place prompt:{type:note letter:A} targets:[3]}
6. `NM` lightning · staff **=R3** **↺** — {staff note:D5 right:D}
7. `SP` lightning · staffText:whichNote — {staffText ask:whichNote clef:true notes:[A4 D5] letter:D options:[{note:A4} {note:D5}] compared:true right:{note:D5}}
8. `NM` lightning · staff **=R3** **↺** — {staff note:G4 right:G}
9. `NM` lightning · staff **↺** — {staff note:B4 right:B}
10. `PN` place · place:note **↺** — {place prompt:{type:note letter:G} targets:[2]}

## T2.2 N1


**Rodada 1** (semente 1577109012, round=0)

1. `D2` find · find:step — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[74] naturalOnly:true}
2. `D1` find · find:note — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
3. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:E4 whiteKeys:8 labels:false lit:[74]} letter:C right:no}
4. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:B3 whiteKeys:8 labels:false lit:[60]} letter:C right:yes}
5. `D2` find · find:step — {find keyboard:{first:E3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[59] naturalOnly:true}
6. `D2` find · find:step — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[59] naturalOnly:true}
7. `D1` find · find:note — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}
8. `D1` find · find:note — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}
9. `D1` find · find:note — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
10. `D2` find · find:step — {find keyboard:{first:B4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[74] naturalOnly:true}

**Rodada 2** (semente 132834205, round=1)

1. `D1` find · find:note **↺** — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
2. `D1` find · find:note — {find keyboard:{first:E3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}
3. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:B4 whiteKeys:8 labels:false lit:[72]} letter:C right:yes}
4. `D2` find · find:step — {find keyboard:{first:E3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[62] naturalOnly:true}
5. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:F3 whiteKeys:8 labels:false lit:[62]} letter:C right:no}
6. `D2` find · find:step — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[71] naturalOnly:true}
7. `D1` find · find:note — {find keyboard:{first:B4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
8. `D2` find · find:step — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[62] naturalOnly:true}
9. `D2` find · find:step — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[71] naturalOnly:true}
10. `D1` find · find:note **↺** — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}

**Rodada 3** (semente 1984643533, round=2)

1. `D1` find · find:note — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
2. `D1` find · find:note **↺** — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}
3. `D2` find · find:step — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[62] naturalOnly:true}
4. `D2` find · find:step **↺** — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[71] naturalOnly:true}
5. `D2` find · find:step — {find keyboard:{first:B4 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:down} taps:1 targets:[71] naturalOnly:true}
6. `D1` find · find:note — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[60] naturalOnly:true}
7. `D1` find · find:note **↺** — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[]} prompt:{type:note letter:C} taps:1 targets:[72] naturalOnly:true}
8. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:B3 whiteKeys:8 labels:false lit:[62]} letter:C right:no}
9. `D3` lightning · keyChoice:isKey — {keyChoice ask:isKey keyboard:{first:F4 whiteKeys:8 labels:false lit:[72]} letter:C right:yes}
10. `D2` find · find:step **↺** — {find keyboard:{first:E3 whiteKeys:8 labels:false lit:[]} prompt:{type:step letter:C direction:up} taps:1 targets:[62] naturalOnly:true}

## T9.5 N1


**Rodada 1** (semente 1647921240, round=0)

1. `AC32` place · keySignature:complete — {keySignature ask:complete clef:treble scale:D given:[{sign:sharp step:8}] answer:[{sign:sharp step:8} {sign:sharp step:5}]}
2. `AC33` place · keySignature:build — {keySignature ask:build clef:bass scale:D answer:[{sign:sharp step:6} {sign:sharp step:3}]}
3. `AC33` place · keySignature:build — {keySignature ask:build clef:bass scale:F answer:[{sign:flat step:2}]}
4. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:B♭ answer:[{sign:flat step:4} {sign:flat step:7}]}
5. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:F answer:[{sign:flat step:4}]}
6. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:G answer:[{sign:sharp step:8}]}
7. `AC33` place · keySignature:build — {keySignature ask:build clef:bass scale:C answer:[]}
8. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:D answer:[{sign:sharp step:8} {sign:sharp step:5}]}
9. `AC34` place · keySignature:complete — {keySignature ask:complete clef:bass scale:B♭ given:[{sign:flat step:2}] answer:[{sign:flat step:2} {sign:flat step:5}]}
10. `AC33` place · keySignature:build — {keySignature ask:build clef:bass scale:G answer:[{sign:sharp step:6}]}

**Rodada 2** (semente 1535018489, round=1)

1. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:B♭ answer:[{sign:flat step:4} {sign:flat step:7}]}
2. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:C answer:[]}
3. `AC32` place · keySignature:complete — {keySignature ask:complete clef:treble scale:B♭ given:[{sign:flat step:4}] answer:[{sign:flat step:4} {sign:flat step:7}]}
4. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:F answer:[{sign:flat step:2}]}
5. `AC34` place · keySignature:complete **↺** — {keySignature ask:complete clef:bass scale:B♭ given:[{sign:flat step:2}] answer:[{sign:flat step:2} {sign:flat step:5}]}
6. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:G answer:[{sign:sharp step:6}]}
7. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:C answer:[]}
8. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:G answer:[{sign:sharp step:8}]}
9. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:D answer:[{sign:sharp step:6} {sign:sharp step:3}]}
10. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:F answer:[{sign:flat step:4}]}

**Rodada 3** (semente 1735319117, round=2)

1. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:D answer:[{sign:sharp step:6} {sign:sharp step:3}]}
2. `AC32` place · keySignature:complete **↺** — {keySignature ask:complete clef:treble scale:B♭ given:[{sign:flat step:4}] answer:[{sign:flat step:4} {sign:flat step:7}]}
3. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:F answer:[{sign:flat step:4}]}
4. `AC31` place · keySignature:build — {keySignature ask:build clef:treble scale:D answer:[{sign:sharp step:8} {sign:sharp step:5}]}
5. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:B♭ answer:[{sign:flat step:4} {sign:flat step:7}]}
6. `AC34` place · keySignature:complete **↺** — {keySignature ask:complete clef:bass scale:B♭ given:[{sign:flat step:2}] answer:[{sign:flat step:2} {sign:flat step:5}]}
7. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:G answer:[{sign:sharp step:6}]}
8. `AC31` place · keySignature:build **↺** — {keySignature ask:build clef:treble scale:C answer:[]}
9. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:F answer:[{sign:flat step:2}]}
10. `AC33` place · keySignature:build **↺** — {keySignature ask:build clef:bass scale:C answer:[]}

## T6.7 N1


**Rodada 1** (semente 672135916, round=0)

1. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,E6,A4,E6)} {sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
2. `P3` lightning · meter:sameSoundWriting — {meter ask:sameSoundWriting visual:{type:score score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none}} right:{score score:{notes:[{figure:half rest:false pitch:A4 tie:true} {figure:quarter rest:false pitch:
3. `P2` lightning · meter:dottedLength — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:6}}
4. `P2` lightning · meter:dottedLength — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:12}}
5. `P1` lightning · meter:dotAdds — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:2}}
6. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,G5,A5)} {sound:♪(A5,A5,G5,A4,G5,G5,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,A5,
7. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,G5,A5)} {sound:♪(A5,A5,G5,A4,G5,G5,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,A5,
8. `P1` lightning · meter:dotAdds — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:4}}
9. `P3` lightning · meter:sameSoundFigure — {meter ask:sameSoundFigure visual:{type:score score:{notes:[{figure:quarter rest:false pitch:A4 tie:true} {figure:eighth rest:false pitch:A4}] bars:[] end:none}} right:{symbol symbol:{figure:quarter rest:false dotted:true}}}
10. `P4` listen · listen:t6DottedSound **=R2** — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,E6,A4,E6)} {sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,

**Rodada 2** (semente 402416092, round=1)

1. `P2` lightning · meter:dottedLength **↺** — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:6}}
2. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)} {sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
3. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,A4,G5,A5)} {sound:♪(A5,A5,G5,A4,G5,G5,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
4. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,G5,G5,G5)} {sound:♪(A5,A5,G5,A4,G5,G5,G5,G5)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
5. `P3` lightning · meter:sameSoundWriting **↺** — {meter ask:sameSoundWriting visual:{type:score score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none}} right:{score score:{notes:[{figure:half rest:false pitch:A4 tie:true} {figure:quarter rest:false pitch:
6. `P1` lightning · meter:dotAdds **↺** — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:4}}
7. `P3` lightning · meter:sameSoundFigure **↺** — {meter ask:sameSoundFigure visual:{type:score score:{notes:[{figure:quarter rest:false pitch:A4 tie:true} {figure:eighth rest:false pitch:A4}] bars:[] end:none}} right:{symbol symbol:{figure:quarter rest:false dotted:true}}}
8. `P1` lightning · meter:dotAdds **↺** — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:2}}
9. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,A4,E6,A5)} {sound:♪(A5,A5,E6,A4,E6,E6,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
10. `P2` lightning · meter:dottedLength **↺** — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:12}}

**Rodada 3** (semente 1246138266, round=2)

1. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)} {sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
2. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,G5,A5)} {sound:♪(A5,A5,G5,A4,G5,G5,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,A5,
3. `P2` lightning · meter:dottedLength **↺** — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:12}}
4. `P2` lightning · meter:dottedLength **↺** — {meter ask:dottedLength visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:6}}
5. `P3` lightning · meter:sameSoundFigure — {meter ask:sameSoundFigure visual:{type:score score:{notes:[{figure:half rest:false pitch:A4 tie:true} {figure:quarter rest:false pitch:A4}] bars:[] end:none}} right:{symbol symbol:{figure:half rest:false dotted:true}}}
6. `P4` listen · listen:t6DottedSound **↺** — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,G5,A4,G5,A4,G5,A5)} {sound:♪(A5,A5,G5,A4,G5,G5,A5)}] score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
7. `P4` listen · listen:t6DottedSound — {listen prompt:t6DottedSound sounds:[] options:[{sound:♪(A5,A5,E6,A4,E6,E6,A4,E6)} {sound:♪(A5,A5,E6,A4,E6,E6,E6,E6)}] score:{notes:[{figure:half rest:false dotted:true pitch:A4}] bars:[] end:none} compared:true right:{sound:♪(A5,
8. `P1` lightning · meter:dotAdds **↺** — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true}] bars:[] end:none}} right:{units value:2}}
9. `P3` lightning · meter:sameSoundWriting — {meter ask:sameSoundWriting visual:{type:score score:{notes:[{figure:quarter rest:false dotted:true pitch:A4}] bars:[] end:none}} right:{score score:{notes:[{figure:quarter rest:false pitch:A4 tie:true} {figure:eighth rest:false p
10. `P1` lightning · meter:dotAdds **↺** — {meter ask:dotAdds visual:{type:score score:{notes:[{figure:half rest:false dotted:true}] bars:[] end:none}} right:{units value:4}}

## T4.7 N1


**Rodada 1** (semente 308534003, round=0)

1. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:D3 clefSign:bass} taps:1 targets:[50] octaveIsPartial:true}
2. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[B2 E3] direction:down clefSign:bass} taps:1 targets:[47] octaveIsPartial:true}
3. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:C3 clefSign:bass} taps:1 targets:[48] octaveIsPartial:true}
4. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:G2 clefSign:bass} taps:1 targets:[43] octaveIsPartial:true}
5. `LOC` find · find:staff **=R1** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:C3 clefSign:bass} taps:1 targets:[48] octaveIsPartial:true}
6. `SEQ` sequence · sequence — {sequence clefSign:bass notes:[E3 E3 F3] answer:[E E F] partialFromOne:true}
7. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[D3 C3 C3 D3] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[50 48 48 50]}
8. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[A2 B2 C3] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[45 47 48]}
9. `LOC` find · find:staff **=R1** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:C3 clefSign:bass} taps:1 targets:[48] octaveIsPartial:true}
10. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[B2 E3] direction:up clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}

**Rodada 2** (semente 135866771, round=1)

1. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:F3 clefSign:bass} taps:1 targets:[53] octaveIsPartial:true}
2. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:E3 clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}
3. `LOC` find · find:staff **=R1** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:E3 clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}
4. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[C3 D3 E3 F3] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[48 50 52 53]}
5. `SEQ` sequence · sequence — {sequence clefSign:bass notes:[B2 A2 G2] answer:[B A G] partialFromOne:true}
6. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[C3 B2 B2] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[48 47 47]}
7. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[C3 B2] direction:down clefSign:bass} taps:1 targets:[47] octaveIsPartial:true}
8. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[E3 G2] direction:up clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}
9. `LOC` find · find:staff **↺** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:C3 clefSign:bass} taps:1 targets:[48] octaveIsPartial:true}
10. `LOC` find · find:staff **↺** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:G2 clefSign:bass} taps:1 targets:[43] octaveIsPartial:true}

**Rodada 3** (semente 232850571, round=2)

1. `LOC` find · find:staff **↺** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:C3 clefSign:bass} taps:1 targets:[48] octaveIsPartial:true}
2. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:A2 clefSign:bass} taps:1 targets:[45] octaveIsPartial:true}
3. `LOC` find · find:staff **↺** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:E3 clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}
4. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[A2 F3] direction:down clefSign:bass} taps:1 targets:[45] octaveIsPartial:true}
5. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[D3 E3 E3] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[50 52 52]}
6. `CMP-I` find · find:staffPair — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staffPair notes:[D3 E3] direction:up clefSign:bass} taps:1 targets:[52] octaveIsPartial:true}
7. `LOC` find · find:staff **↺** — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:G2 clefSign:bass} taps:1 targets:[43] octaveIsPartial:true}
8. `SEQ` sequence · keySequence — {keySequence clefSign:bass notes:[A2 B2 C3 C3] keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} targets:[45 47 48 48]}
9. `LOC` find · find:staff — {find keyboard:{first:F2 whiteKeys:8 labels:false lit:[] minimap:true} prompt:{type:staff note:D3 clefSign:bass} taps:1 targets:[50] octaveIsPartial:true}
10. `SEQ` sequence · sequence — {sequence clefSign:bass notes:[B2 A2 G2 A2] answer:[B A G A] partialFromOne:true}

## T7.10 N2


**Rodada 1** (semente 563474450, round=0)

1. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[C♯4 D4 C4] start:D4 steps:[-1 1 -2] type:path}} {card visual:{names:[F♯4 A♭4 A♯4] start:A♭4 steps:[-2 2 2] type:path}} {card visual:{names:[G♯4 A4 G♯4] start:G4 steps:[1 1 -1] typ
2. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[G♭4 G4 G♭4] start:G4 steps:[-1 1 -1] type:path}} {card visual:{names:[B4 B♭4 C5] start:A4 steps:[2 -1 1] type:path}} {card visual:{names:[E4 F4 G4] start:G♭4 steps:[-2 1 2] type:p
3. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[D♭5 C5 D♭5] start:B4 steps:[2 -1 1] type:path}} {card visual:{names:[D4 E4 F♯4] start:D♯4 steps:[-1 2 2] type:path}} {card visual:{names:[E4 F4 F♯4] start:F♯4 steps:[-2 1 1] type:
4. `Q4` find · find:path — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[67]} prompt:{type:path steps:[1 -1 -1]} taps:3 targets:[68 67 66]}
5. `Q5` sequence · pathSequence — {pathSequence start:A4 steps:[-2 -2 1] answer:[G4 F4 F♯4]}
6. `Q4` find · find:path — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[60]} prompt:{type:path steps:[-2 2 -1]} taps:3 targets:[58 60 59]}
7. `Q5` sequence · pathSequence — {pathSequence start:C5 steps:[1 -2 -1] answer:[C♯5 B4 A♯4]}
8. `Q4` find · find:path — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[67]} prompt:{type:path steps:[1 2 -2]} taps:3 targets:[68 70 68]}
9. `Q4` find · find:path — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[62]} prompt:{type:path steps:[-2 2 -1]} taps:3 targets:[60 62 61]}
10. `Q5` sequence · pathSequence — {pathSequence start:G4 steps:[1 -2 -1] answer:[G♯4 G♭4 F4]}

**Rodada 2** (semente 1998452366, round=1)

1. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[A4 B4 A4] start:A♭4 steps:[1 2 -2] type:path}} {card visual:{names:[E4 F♯4 G4] start:F4 steps:[-1 2 1] type:path}} {card visual:{names:[G4 A4 G♭4] start:G♯4 steps:[-1 2 -2] type:p
2. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[A♭4 B♭4 G4] start:A4 steps:[-1 2 -2] type:path}} {card visual:{names:[C5 B4 A4] start:B4 steps:[1 -1 -2] type:path}} {card visual:{names:[F4 E4 F♯4] start:G4 steps:[-2 -1 2] type:
3. `Q5` sequence · pathSequence — {pathSequence start:F4 steps:[-2 -2 1] answer:[E♭4 C♯4 D4]}
4. `Q4` find · find:path — {find keyboard:{first:F4 whiteKeys:8 labels:false lit:[71]} prompt:{type:path steps:[1 -1 2]} taps:3 targets:[72 71 73]}
5. `Q4` find · find:path — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[57]} prompt:{type:path steps:[1 1 -1]} taps:3 targets:[58 59 58]}
6. `Q4` find · find:path — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[66]} prompt:{type:path steps:[2 -1 -2]} taps:3 targets:[68 67 65]}
7. `Q5` sequence · pathSequence — {pathSequence start:B4 steps:[-1 -2 1] answer:[B♭4 G♯4 A4]}
8. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[G♭4 E4 D4] start:E4 steps:[2 -2 -2] type:path}} {card visual:{names:[A4 G4 G♭4] start:A♭4 steps:[1 -2 -1] type:path}} {card visual:{names:[E4 D4 E4] start:D4 steps:[2 -2 2] type:p
9. `Q4` find · find:path — {find keyboard:{first:E3 whiteKeys:8 labels:false lit:[54]} prompt:{type:path steps:[2 -2 1]} taps:3 targets:[56 54 55]}
10. `Q5` sequence · pathSequence — {pathSequence start:E4 steps:[2 1 -2] answer:[F♯4 G4 F4]}

**Rodada 3** (semente 1369574591, round=2)

1. `Q4` find · find:path — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[67]} prompt:{type:path steps:[-1 -2 2]} taps:3 targets:[66 64 66]}
2. `Q5` sequence · pathSequence — {pathSequence start:G4 steps:[-2 1 -2] answer:[F4 G♭4 E4]}
3. `Q4` find · find:path — {find keyboard:{first:E4 whiteKeys:8 labels:false lit:[74]} prompt:{type:path steps:[-1 -1 2]} taps:3 targets:[73 72 74]}
4. `Q5` sequence · pathSequence **↺** — {pathSequence start:E4 steps:[2 1 -2] answer:[F♯4 G4 F4]}
5. `Q4` find · find:path — {find keyboard:{first:B3 whiteKeys:8 labels:false lit:[66]} prompt:{type:path steps:[-1 -1 1]} taps:3 targets:[65 64 65]}
6. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[B3 C4 B3] start:C4 steps:[-1 1 -1] type:path}} {card visual:{names:[B4 D♭5 C5] start:A♯4 steps:[1 2 -2] type:path}} {card visual:{names:[B4 C5 B♭4] start:A4 steps:[2 1 -2] type:pa
7. `Q4` find · find:path — {find keyboard:{first:F3 whiteKeys:8 labels:false lit:[56]} prompt:{type:path steps:[1 -2 2]} taps:3 targets:[57 55 57]}
8. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[A♭4 G4 F4] start:G♭4 steps:[2 -1 -2] type:path}} {card visual:{names:[A4 G♯4 A4] start:G♯4 steps:[1 -1 1] type:path}} {card visual:{names:[B3 A♯3 C4] start:C♯4 steps:[-2 -1 1] typ
9. `Q5` sequence · pathSequence — {pathSequence start:D4 steps:[-2 -2 1] answer:[C4 B♭3 B3]}
10. `Q6` spot · pitch:wrongPath:spot — {pitch ask:wrongPath options:[{card visual:{names:[D4 D♭4 D4] start:D♯4 steps:[-1 -1 1] type:path}} {card visual:{names:[D4 D♭4 E4] start:C4 steps:[2 -1 2] type:path}} {card visual:{names:[G4 A♭4 G4] start:F4 steps:[2 1 -1] type:p
